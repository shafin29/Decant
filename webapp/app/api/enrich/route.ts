import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { enrichLinkedInProfile } from '@/lib/apify';

export const maxDuration = 300;

export async function POST(req: NextRequest) {
  try {
    const { leadId } = await req.json();
    if (!leadId) return NextResponse.json({ error: 'leadId required' }, { status: 400 });

    const { data: lead, error: fetchErr } = await supabase
      .from('leads')
      .select('id, linkedin_url')
      .eq('id', leadId)
      .single();

    if (fetchErr || !lead) return NextResponse.json({ error: 'Lead not found' }, { status: 404 });

    const raw = await enrichLinkedInProfile(lead.linkedin_url);
    const basic = raw.basic_info as Record<string, unknown>;
    const loc = (basic.location ?? {}) as Record<string, string>;

    await supabase.from('leads').update({ raw_data: raw }).eq('id', leadId);

    await supabase.from('lead_profiles').upsert({
      lead_id: leadId,
      headline: basic.headline ?? null,
      public_identifier: basic.public_identifier ?? null,
      profile_url: basic.profile_url ?? null,
      about: basic.about ?? null,
      profile_picture_url: basic.profile_picture_url ?? null,
      background_picture_url: basic.background_picture_url ?? null,
      location_city: loc.city ?? null,
      location_country: loc.country ?? null,
      location_country_code: loc.country_code ?? null,
      is_premium: basic.is_premium ?? null,
      is_creator: basic.is_creator ?? null,
      open_to_work: basic.open_to_work ?? null,
      follower_count: basic.follower_count ?? null,
      connection_count: basic.connection_count ?? null,
      current_company: basic.current_company ?? null,
      current_company_urn: basic.current_company_urn ?? null,
      current_company_url: basic.current_company_url ?? null,
      urn: basic.urn ?? null,
      top_skills: basic.top_skills ?? [],
    }, { onConflict: 'lead_id' });

    await supabase.from('lead_experience').delete().eq('lead_id', leadId);
    const experience = (raw.experience ?? []) as Record<string, unknown>[];
    if (experience.length > 0) {
      await supabase.from('lead_experience').insert(
        experience.map((e) => {
          const sd = (e.start_date ?? {}) as Record<string, unknown>;
          const ed = (e.end_date ?? {}) as Record<string, unknown>;
          return {
            lead_id: leadId,
            title: e.title ?? null,
            company: e.company ?? null,
            company_id: e.company_id ?? null,
            company_linkedin_url: e.company_linkedin_url ?? null,
            company_logo_url: e.company_logo_url ?? null,
            description: e.description ?? null,
            start_year: sd.year ?? null,
            start_month: sd.month ?? null,
            end_year: ed.year ?? null,
            end_month: ed.month ?? null,
            is_current: e.is_current ?? false,
            duration_raw: e.duration ?? null,
          };
        })
      );
    }

    await supabase.from('lead_education').delete().eq('lead_id', leadId);
    const education = (raw.education ?? []) as Record<string, unknown>[];
    if (education.length > 0) {
      await supabase.from('lead_education').insert(
        education.map((e) => {
          const sd = (e.start_date ?? {}) as Record<string, unknown>;
          const ed = (e.end_date ?? {}) as Record<string, unknown>;
          return {
            lead_id: leadId,
            school: e.school ?? null,
            school_id: e.school_id ?? null,
            degree_name: e.degree_name ?? null,
            field_of_study: e.field_of_study ?? null,
            description: e.description ?? null,
            activities: e.activities ?? null,
            start_year: sd.year ?? null,
            end_year: ed.year ?? null,
            school_linkedin_url: e.school_linkedin_url ?? null,
            school_logo_url: e.school_logo_url ?? null,
          };
        })
      );
    }

    await supabase
      .from('leads')
      .update({ enrichment_status: 'enriched', enriched_at: new Date().toISOString() })
      .eq('id', leadId);

    return NextResponse.json({ success: true, leadId });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
