import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import type { CsvRow } from '@/lib/types';

function parseCsv(text: string): CsvRow[] {
  const lines = text.trim().split(/\r?\n/);
  if (lines.length < 2) return [];

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase().replace(/"/g, ''));

  return lines.slice(1).map((line) => {
    const values = line.split(',').map((v) => v.trim().replace(/"/g, ''));
    const row: Record<string, string> = {};
    headers.forEach((h, i) => { row[h] = values[i] ?? ''; });
    return {
      email: row['email'] ?? '',
      linkedin_url: row['linkedin_url'] ?? row['linkedin'] ?? '',
      first_name: row['first_name'] ?? row['firstname'] ?? '',
      last_name: row['last_name'] ?? row['lastname'] ?? '',
      job_title: row['job_title'] ?? row['title'] ?? '',
      company: row['company'] ?? '',
    } satisfies CsvRow;
  }).filter((r) => r.email && r.linkedin_url);
}

export async function POST(req: NextRequest) {
  try {
    const formData = await req.formData();
    const file = formData.get('file') as File | null;
    if (!file) return NextResponse.json({ error: 'No file provided' }, { status: 400 });

    const text = await file.text();
    const rows = parseCsv(text);
    if (rows.length === 0) return NextResponse.json({ error: 'No valid rows found' }, { status: 400 });

    const { data: existing } = await supabase
      .from('leads')
      .select('email, enrichment_status')
      .in('email', rows.map((r) => r.email));

    const enrichedEmails = new Set(
      (existing ?? [])
        .filter((e) => e.enrichment_status === 'enriched')
        .map((e) => e.email)
    );

    const toUpsert = rows
      .filter((r) => !enrichedEmails.has(r.email))
      .map((r) => ({
        email: r.email,
        linkedin_url: r.linkedin_url,
        first_name: r.first_name || null,
        last_name: r.last_name || null,
        full_name: [r.first_name, r.last_name].filter(Boolean).join(' ') || null,
        original_job_title: r.job_title || null,
        original_company: r.company || null,
        enrichment_status: 'pending',
      }));

    if (toUpsert.length > 0) {
      const { error } = await supabase
        .from('leads')
        .upsert(toUpsert, { onConflict: 'email', ignoreDuplicates: false });
      if (error) throw error;
    }

    const { data: pendingLeads } = await supabase
      .from('leads')
      .select('id, email, linkedin_url, full_name, enrichment_status')
      .in('email', rows.map((r) => r.email))
      .eq('enrichment_status', 'pending');

    return NextResponse.json({
      total: rows.length,
      skipped: enrichedEmails.size,
      pending: pendingLeads?.length ?? 0,
      leads: pendingLeads ?? [],
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
