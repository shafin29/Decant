'use client';

import { useEffect, useState, useCallback } from 'react';
import StatusBadge from '@/components/StatusBadge';

interface Lead {
  id: string;
  full_name: string | null;
  email: string;
  enrichment_status: string;
  enriched_at: string | null;
  lead_profiles: {
    headline: string | null;
    current_company: string | null;
    location_city: string | null;
    location_country: string | null;
    open_to_work: boolean | null;
  } | null;
}

const STATUSES = ['all', 'enriched', 'pending', 'failed'];

export default function LeadsPage() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState('all');
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const limit = 50;

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    const params = new URLSearchParams({ page: String(page), limit: String(limit) });
    if (status !== 'all') params.set('status', status);
    const res = await fetch(`/api/leads?${params}`);
    const json = await res.json();
    setLeads(json.leads ?? []);
    setTotal(json.total ?? 0);
    setLoading(false);
  }, [page, status]);

  useEffect(() => { fetchLeads(); }, [fetchLeads]);

  const filtered = leads.filter((l) => {
    if (!search) return true;
    const q = search.toLowerCase();
    const p = l.lead_profiles;
    return (
      l.full_name?.toLowerCase().includes(q) ||
      l.email.toLowerCase().includes(q) ||
      p?.current_company?.toLowerCase().includes(q) ||
      p?.headline?.toLowerCase().includes(q)
    );
  });

  const totalPages = Math.ceil(total / limit);

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Leads</h1>
          <p className="text-gray-500 mt-1">{total.toLocaleString()} total leads</p>
        </div>
        <a
          href="/upload"
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 transition-colors"
        >
          + Upload CSV
        </a>
      </div>

      <div className="flex flex-wrap gap-3 mb-5">
        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter by name, email, company..."
          className="border border-gray-200 rounded-lg px-3 py-2 text-sm w-72 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex gap-1 bg-gray-100 rounded-lg p-1">
          {STATUSES.map((s) => (
            <button
              key={s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3 py-1.5 rounded-md text-xs font-medium capitalize transition-colors ${
                status === s ? 'bg-white text-gray-900 shadow-sm' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {s}
            </button>
          ))}
        </div>
        <button onClick={fetchLeads} className="ml-auto text-sm text-gray-500 hover:text-gray-700 flex items-center gap-1">
          ↻ Refresh
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-gray-400">Loading...</div>
        ) : (
          <table className="w-full text-sm">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Name', 'Email', 'Headline', 'Company', 'Location', 'Status', 'Open to Work'].map((h) => (
                  <th key={h} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={7} className="px-4 py-10 text-center text-gray-400">No leads found.</td>
                </tr>
              )}
              {filtered.map((lead) => {
                const p = lead.lead_profiles;
                return (
                  <tr key={lead.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-3 font-medium text-gray-900 whitespace-nowrap">{lead.full_name ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-600">{lead.email}</td>
                    <td className="px-4 py-3 text-gray-600 max-w-xs truncate">{p?.headline ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-700 whitespace-nowrap">{p?.current_company ?? '—'}</td>
                    <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{p?.location_city ?? '—'}</td>
                    <td className="px-4 py-3"><StatusBadge status={lead.enrichment_status} /></td>
                    <td className="px-4 py-3">
                      {p?.open_to_work === true ? (
                        <span className="text-green-600 font-medium text-xs">✓ Yes</span>
                      ) : p?.open_to_work === false ? (
                        <span className="text-gray-400 text-xs">No</span>
                      ) : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {totalPages > 1 && (
        <div className="flex items-center justify-between mt-4 text-sm text-gray-600">
          <span>Page {page} of {totalPages}</span>
          <div className="flex gap-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              ← Prev
            </button>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="px-3 py-1.5 rounded-lg border border-gray-200 hover:bg-gray-50 disabled:opacity-40"
            >
              Next →
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
