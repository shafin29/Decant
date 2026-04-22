'use client';

import { useState } from 'react';

const EXAMPLES = [
  'Find all leads open to work in New York',
  'Show senior VPs in financial services',
  'Find people who worked at Google but are no longer there',
  'List leads with MBA degrees currently in marketing roles',
];

interface SearchResult {
  query: string;
  sql: string;
  count: number;
  results: Record<string, unknown>[];
}

export default function SearchPage() {
  const [query, setQuery] = useState('');
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<SearchResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showSql, setShowSql] = useState(false);

  async function handleSearch() {
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);

    const res = await fetch('/api/search', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query }),
    });
    const json = await res.json();
    setLoading(false);

    if (json.error) { setError(json.error); return; }
    setResult(json);
    setShowSql(false);
  }

  const columns = result?.results.length
    ? Object.keys(result.results[0])
    : [];

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">AI Search</h1>
        <p className="text-gray-500 mt-1">Ask questions in plain English — Claude converts them to SQL</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-5 mb-6">
        <textarea
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => { if (e.key === 'Enter' && e.metaKey) handleSearch(); }}
          placeholder="e.g. Find people who worked at JPMorgan between 2022 and 2024 but are not currently there"
          className="w-full border border-gray-200 rounded-lg px-4 py-3 text-sm resize-none h-24 focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
        <div className="flex items-center justify-between mt-3">
          <p className="text-xs text-gray-400">⌘ + Enter to search</p>
          <button
            onClick={handleSearch}
            disabled={loading || !query.trim()}
            className="bg-blue-600 text-white px-5 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Thinking...' : '✦ Search'}
          </button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 mb-6">
        {EXAMPLES.map((ex) => (
          <button
            key={ex}
            onClick={() => setQuery(ex)}
            className="text-xs bg-gray-100 hover:bg-gray-200 text-gray-600 px-3 py-1.5 rounded-full transition-colors"
          >
            {ex}
          </button>
        ))}
      </div>

      {error && (
        <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-4 text-sm mb-6">
          {error}
        </div>
      )}

      {result && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <p className="text-sm text-gray-600">
              <span className="font-semibold text-gray-900">{result.count}</span> result{result.count !== 1 ? 's' : ''} found
            </p>
            <button
              onClick={() => setShowSql((s) => !s)}
              className="text-xs text-blue-600 hover:underline"
            >
              {showSql ? 'Hide SQL' : 'Show SQL'}
            </button>
          </div>

          {showSql && (
            <div className="bg-gray-900 rounded-xl p-4 mb-4 overflow-x-auto">
              <pre className="text-green-400 text-xs font-mono whitespace-pre-wrap">{result.sql}</pre>
            </div>
          )}

          {result.results.length > 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      {columns.map((col) => (
                        <th key={col} className="text-left px-4 py-3 text-xs font-semibold text-gray-500 uppercase tracking-wide whitespace-nowrap">
                          {col.replace(/_/g, ' ')}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {result.results.map((row, i) => (
                      <tr key={i} className="hover:bg-gray-50">
                        {columns.map((col) => (
                          <td key={col} className="px-4 py-3 text-gray-700 max-w-xs truncate">
                            {row[col] == null ? '—' : String(row[col])}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-xl border border-gray-200 p-10 text-center text-gray-400">
              No results matched your query.
            </div>
          )}
        </div>
      )}
    </div>
  );
}
