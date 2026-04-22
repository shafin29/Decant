import Anthropic from '@anthropic-ai/sdk';

const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! });

const SYSTEM_PROMPT = `You are a PostgreSQL expert. Convert natural language questions into SQL queries against this schema:

TABLE leads: id uuid, email text, linkedin_url text, full_name text, enrichment_status text, original_job_title text, original_company text
TABLE lead_profiles: lead_id uuid, headline text, current_company text, location_city text, location_country text, open_to_work boolean, follower_count integer, about text
TABLE lead_experience: lead_id uuid, title text, company text, start_year integer, start_month text, end_year integer, end_month text, is_current boolean, description text
TABLE lead_education: lead_id uuid, school text, degree_name text, field_of_study text, start_year integer, end_year integer

Rules:
- JOIN via lead_id
- Company/school matching: ILIKE '%name%'
- Date range: start_year <= END_YEAR AND (end_year >= START_YEAR OR is_current = true)
- "not currently there": NOT EXISTS (SELECT 1 FROM lead_experience e2 WHERE e2.lead_id = leads.id AND e2.company ILIKE '%name%' AND e2.is_current = true)
- Only enriched: WHERE leads.enrichment_status = 'enriched'
- Always SELECT leads.id, leads.full_name, leads.email as minimum columns
- Return ONLY the raw SQL query, no markdown, no explanation`;

export async function naturalLanguageToSQL(query: string): Promise<string> {
  const msg = await client.messages.create({
    model: 'claude-sonnet-4-6',
    max_tokens: 1024,
    system: SYSTEM_PROMPT,
    messages: [{ role: 'user', content: query }],
  });

  let sql = (msg.content[0] as { text: string }).text.trim();
  sql = sql.replace(/^```[a-zA-Z]*\n?/gm, '').replace(/```$/gm, '').trim();

  if (!sql.toLowerCase().startsWith('select')) {
    throw new Error('Claude did not return a SELECT query');
  }
  return sql;
}
