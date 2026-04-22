import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';
import { naturalLanguageToSQL } from '@/lib/claude';

export async function POST(req: NextRequest) {
  try {
    const { query } = await req.json();
    if (!query?.trim()) return NextResponse.json({ error: 'query required' }, { status: 400 });

    const sql = await naturalLanguageToSQL(query);

    const { data, error } = await supabase.rpc('run_query', { sql_query: sql });
    if (error) return NextResponse.json({ error: error.message, sql }, { status: 500 });

    return NextResponse.json({
      query,
      sql,
      count: Array.isArray(data) ? data.length : 0,
      results: data ?? [],
    });
  } catch (err) {
    return NextResponse.json({ error: String(err) }, { status: 500 });
  }
}
