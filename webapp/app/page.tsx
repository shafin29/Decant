import { supabase } from '@/lib/supabase';
import Link from 'next/link';

async function getStats() {
  const [{ count: total }, { count: enriched }, { count: pending }, { count: failed }] =
    await Promise.all([
      supabase.from('leads').select('*', { count: 'exact', head: true }),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('enrichment_status', 'enriched'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('enrichment_status', 'pending'),
      supabase.from('leads').select('*', { count: 'exact', head: true }).eq('enrichment_status', 'failed'),
    ]);
  return { total: total ?? 0, enriched: enriched ?? 0, pending: pending ?? 0, failed: failed ?? 0 };
}

async function getRecentLeads() {
  const { data } = await supabase
    .from('leads')
    .select('id, full_name, email, enrichment_status, enriched_at, lead_profiles(headline, current_company, location_city)')
    .eq('enrichment_status', 'enriched')
    .order('enriched_at', { ascending: false })
    .limit(8);
  return data ?? [];
}

const cards = [
  { label: 'Total Leads',    key: 'total',    color: 'bg-blue-50 border-blue-200 text-blue-700' },
  { label: 'Enriched',       key: 'enriched', color: 'bg-green-50 border-green-200 text-green-700' },
  { label: 'Pending',        key: 'pending',  color: 'bg-yellow-50 border-yellow-200 text-yellow-700' },
  { label: 'Failed',         key: 'failed',   color: 'bg-red-50 border-red-200 text-red-700' },
] as const;

export default async function Dashboard() {
  const [stats, recent] = await Promise.all([getStats(), getRecentLeads()]);

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
        <p className="text-gray-500 mt-1">Overview of your lead enrichment pipeline</p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-10">
        {cards.map(({ label, key, color }) => (
          <div key={key} className={`rounded-xl border p-5 ${color}`}>
            <p className="text-sm font-medium opacity-75">{label}</p>
            <p className="text-3xl font-bold mt-1">{stats[key].toLocaleString()}</p>
          </div>
        ))}
      </div>

      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold text-gray-800">Recently Enriched</h2>
        <Link href="/leads" className="text-sm text-blue-600 hover:underline">View all →</Link>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 border-b border-gray-200">
            <tr>
              {['Name', 'Email', 'Headline', 'Company', 'Location'].map((h) => (
                <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide">{h}</th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {recent.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-gray-400">
                  No enriched leads yet.{' '}
                  <Link href="/upload" className="text-blue-600 hover:underline">Upload a CSV</Link> to get started.
                </td>
              </tr>
            )}
            {recent.map((lead: any) => {
              const p = Array.isArray(lead.lead_profiles) ? lead.lead_profiles[0] : lead.lead_profiles;
              return (
                <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-4 py-3 font-medium text-gray-900">{lead.full_name ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{lead.email}</td>
                  <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{p?.headline ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-600">{p?.current_company ?? '—'}</td>
                  <td className="px-4 py-3 text-gray-500">{p?.location_city ?? '—'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
