-- ============================================================
-- LinkedIn Lead Enrichment Schema
-- Run this in: Supabase Dashboard → SQL Editor → New Query
-- ============================================================

-- ── leads ────────────────────────────────────────────────────
-- One row per person. Email and linkedin_url are the unique keys.
-- original_job_title / original_company are preserved from the
-- CSV upload and never overwritten by enrichment.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS leads (
  id                  uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  email               text        UNIQUE NOT NULL,
  linkedin_url        text        UNIQUE NOT NULL,
  first_name          text,
  last_name           text,
  full_name           text,
  original_job_title  text,
  original_company    text,
  enrichment_status   text        NOT NULL DEFAULT 'pending'
                                  CHECK (enrichment_status IN ('pending', 'enriched', 'failed')),
  enriched_at         timestamptz,
  created_at          timestamptz NOT NULL DEFAULT now(),
  raw_data            jsonb
);

CREATE INDEX IF NOT EXISTS idx_leads_enrichment_status ON leads (enrichment_status);
CREATE INDEX IF NOT EXISTS idx_leads_linkedin_url      ON leads (linkedin_url);


-- ── lead_profiles ─────────────────────────────────────────────
-- Enriched basic_info block, 1-to-1 with leads.
-- search_vector is auto-computed from headline + about + current_company.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lead_profiles (
  id                     uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id                uuid    UNIQUE NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  headline               text,
  public_identifier      text,
  profile_url            text,
  about                  text,
  profile_picture_url    text,
  background_picture_url text,
  location_city          text,
  location_country       text,
  location_country_code  text,
  is_premium             boolean,
  is_creator             boolean,
  open_to_work           boolean,
  follower_count         integer,
  connection_count       integer,
  current_company        text,
  current_company_urn    text,
  current_company_url    text,
  urn                    text,
  top_skills             text[],
  search_vector          tsvector GENERATED ALWAYS AS (
    to_tsvector('english',
      coalesce(headline,        '') || ' ' ||
      coalesce(about,           '') || ' ' ||
      coalesce(current_company, '')
    )
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_lead_profiles_lead_id         ON lead_profiles (lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_profiles_current_company ON lead_profiles (lower(current_company));
CREATE INDEX IF NOT EXISTS idx_lead_profiles_open_to_work    ON lead_profiles (open_to_work);
CREATE INDEX IF NOT EXISTS idx_lead_profiles_search_vector   ON lead_profiles USING GIN (search_vector);


-- ── lead_experience ───────────────────────────────────────────
-- One row per job entry. Indexed for company-name and date-range
-- queries (e.g. "worked at X between 2022 and 2024, not current").
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lead_experience (
  id                   uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id              uuid    NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  title                text,
  company              text,
  company_id           text,
  company_linkedin_url text,
  company_logo_url     text,
  description          text,
  start_year           integer,
  start_month          text,
  end_year             integer,
  end_month            text,
  is_current           boolean NOT NULL DEFAULT false,
  duration_raw         text,
  search_vector        tsvector GENERATED ALWAYS AS (
    to_tsvector('english',
      coalesce(title,       '') || ' ' ||
      coalesce(company,     '') || ' ' ||
      coalesce(description, '')
    )
  ) STORED
);

CREATE INDEX IF NOT EXISTS idx_lead_experience_lead_id    ON lead_experience (lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_experience_company    ON lead_experience (lower(company));
CREATE INDEX IF NOT EXISTS idx_lead_experience_is_current ON lead_experience (is_current);
CREATE INDEX IF NOT EXISTS idx_lead_experience_years      ON lead_experience (start_year, end_year);
CREATE INDEX IF NOT EXISTS idx_lead_experience_search     ON lead_experience USING GIN (search_vector);


-- ── lead_education ────────────────────────────────────────────
-- One row per school entry.
-- ─────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS lead_education (
  id                  uuid    PRIMARY KEY DEFAULT gen_random_uuid(),
  lead_id             uuid    NOT NULL REFERENCES leads (id) ON DELETE CASCADE,
  school              text,
  school_id           text,
  degree_name         text,
  field_of_study      text,
  description         text,
  activities          text,
  start_year          integer,
  end_year            integer,
  school_linkedin_url text,
  school_logo_url     text
);

CREATE INDEX IF NOT EXISTS idx_lead_education_lead_id ON lead_education (lead_id);
CREATE INDEX IF NOT EXISTS idx_lead_education_school  ON lead_education (lower(school));


-- ── lead_full_view ────────────────────────────────────────────
-- Flattened view used by the natural-language query system.
-- Experience and education are aggregated into JSON arrays so
-- Claude can reference them in generated SQL without extra joins.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE VIEW lead_full_view AS
SELECT
  l.id,
  l.email,
  l.full_name,
  l.linkedin_url,
  l.enrichment_status,
  l.original_job_title,
  l.original_company,
  p.headline,
  p.current_company,
  p.location_city,
  p.location_country,
  p.open_to_work,
  p.follower_count,
  p.connection_count,
  p.about,
  (
    SELECT json_agg(json_build_object(
      'title',       e.title,
      'company',     e.company,
      'start_year',  e.start_year,
      'start_month', e.start_month,
      'end_year',    e.end_year,
      'is_current',  e.is_current,
      'description', e.description
    ) ORDER BY e.start_year DESC NULLS LAST)
    FROM lead_experience e
    WHERE e.lead_id = l.id
  ) AS experience,
  (
    SELECT json_agg(json_build_object(
      'school',        ed.school,
      'degree',        ed.degree_name,
      'field',         ed.field_of_study,
      'start_year',    ed.start_year,
      'end_year',      ed.end_year
    ) ORDER BY ed.start_year DESC NULLS LAST)
    FROM lead_education ed
    WHERE ed.lead_id = l.id
  ) AS education
FROM leads l
LEFT JOIN lead_profiles p ON p.lead_id = l.id;


-- ── run_query RPC ─────────────────────────────────────────────
-- Called by n8n after Claude generates a SQL string.
-- n8n posts: POST /rest/v1/rpc/run_query  { "sql_query": "..." }
--
-- SECURITY NOTE: This function is SECURITY DEFINER and executes
-- arbitrary SQL. Restrict access to your service-role key only —
-- never expose this RPC publicly without row-level-security.
-- ─────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION run_query(sql_query text)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  result json;
BEGIN
  EXECUTE format(
    'SELECT json_agg(row_to_json(q)) FROM (%s) q',
    sql_query
  ) INTO result;
  RETURN coalesce(result, '[]'::json);
END;
$$;

-- ── Example queries ───────────────────────────────────────────

-- Find all people open to work in the US:
-- SELECT l.full_name, l.email, p.headline, p.location_city
-- FROM leads l JOIN lead_profiles p ON p.lead_id = l.id
-- WHERE p.open_to_work = true AND p.location_country = 'United States';

-- Find people who worked at a company in a date range but left:
-- SELECT DISTINCT l.full_name, l.email
-- FROM leads l JOIN lead_experience e ON e.lead_id = l.id
-- WHERE e.company ILIKE '%JPMorgan%'
--   AND e.start_year <= 2025
--   AND (e.end_year >= 2024 OR e.is_current = true)
--   AND NOT EXISTS (
--     SELECT 1 FROM lead_experience e2
--     WHERE e2.lead_id = l.id
--       AND e2.company ILIKE '%JPMorgan%'
--       AND e2.is_current = true
--   );
