export interface Lead {
  id: string;
  email: string;
  linkedin_url: string;
  first_name: string | null;
  last_name: string | null;
  full_name: string | null;
  original_job_title: string | null;
  original_company: string | null;
  enrichment_status: 'pending' | 'enriched' | 'failed';
  enriched_at: string | null;
  created_at: string;
}

export interface LeadProfile {
  id: string;
  lead_id: string;
  headline: string | null;
  about: string | null;
  profile_url: string | null;
  profile_picture_url: string | null;
  location_city: string | null;
  location_country: string | null;
  is_premium: boolean | null;
  open_to_work: boolean | null;
  follower_count: number | null;
  connection_count: number | null;
  current_company: string | null;
  current_company_url: string | null;
  top_skills: string[] | null;
}

export interface LeadExperience {
  id: string;
  lead_id: string;
  title: string | null;
  company: string | null;
  company_id: string | null;
  company_logo_url: string | null;
  description: string | null;
  start_year: number | null;
  start_month: string | null;
  end_year: number | null;
  end_month: string | null;
  is_current: boolean;
  duration_raw: string | null;
}

export interface LeadEducation {
  id: string;
  lead_id: string;
  school: string | null;
  degree_name: string | null;
  field_of_study: string | null;
  start_year: number | null;
  end_year: number | null;
}

export interface LeadWithProfile extends Lead {
  lead_profiles: LeadProfile | null;
}

export interface CsvRow {
  email: string;
  linkedin_url: string;
  first_name?: string;
  last_name?: string;
  job_title?: string;
  company?: string;
}
