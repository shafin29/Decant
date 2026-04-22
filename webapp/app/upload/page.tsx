'use client';

import { useState, useRef } from 'react';
import StatusBadge from '@/components/StatusBadge';

interface PendingLead {
  id: string;
  email: string;
  linkedin_url: string;
  full_name: string | null;
  enrichment_status: string;
  enriching?: boolean;
  done?: boolean;
  error?: string;
}

export default function UploadPage() {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadResult, setUploadResult] = useState<{ total: number; skipped: number; pending: number } | null>(null);
  const [leads, setLeads] = useState<PendingLead[]>([]);
  const [enriching, setEnriching] = useState(false);
  const [enrichProgress, setEnrichProgress] = useState({ done: 0, total: 0 });
  const inputRef = useRef<HTMLInputElement>(null);

  async function handleUpload() {
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    const res = await fetch('/api/upload', { method: 'POST', body: form });
    const json = await res.json();
    setUploading(false);

    if (json.error) { alert(json.error); return; }
    setUploadResult({ total: json.total, skipped: json.skipped, pending: json.pending });
    setLeads(json.leads ?? []);
  }

  async function handleEnrichAll() {
    const pending = leads.filter((l) => l.enrichment_status === 'pending' && !l.done);
    if (pending.length === 0) return;
    setEnriching(true);
    setEnrichProgress({ done: 0, total: pending.length });

    for (let i = 0; i < pending.length; i++) {
      const lead = pending[i];
      setLeads((prev) => prev.map((l) => l.id === lead.id ? { ...l, enriching: true } : l));

      const res = await fetch('/api/enrich', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ leadId: lead.id }),
      });
      const json = await res.json();

      setLeads((prev) =>
        prev.map((l) =>
          l.id === lead.id
            ? { ...l, enriching: false, done: true, enrichment_status: json.success ? 'enriched' : 'failed', error: json.error }
            : l
        )
      );
      setEnrichProgress({ done: i + 1, total: pending.length });
    }
    setEnriching(false);
  }

  return (
    <div className="p-8 max-w-3xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">Upload CSV</h1>
        <p className="text-gray-500 mt-1">
          Upload a CSV with columns: <code className="bg-gray-100 px-1 rounded text-xs">email, linkedin_url, first_name, last_name, job_title, company</code>
        </p>
      </div>

      <div
        className="border-2 border-dashed border-gray-300 rounded-xl p-10 text-center hover:border-blue-400 transition-colors cursor-pointer bg-white"
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".csv"
          className="hidden"
          onChange={(e) => setFile(e.target.files?.[0] ?? null)}
        />
        {file ? (
          <div>
            <p className="text-2xl mb-2">📄</p>
            <p className="font-medium text-gray-800">{file.name}</p>
            <p className="text-sm text-gray-500">{(file.size / 1024).toFixed(1)} KB</p>
          </div>
        ) : (
          <div>
            <p className="text-4xl mb-3 text-gray-300">⬆</p>
            <p className="text-gray-600 font-medium">Click to select a CSV file</p>
            <p className="text-sm text-gray-400 mt-1">or drag and drop</p>
          </div>
        )}
      </div>

      {file && (
        <button
          onClick={handleUpload}
          disabled={uploading}
          className="mt-4 w-full bg-blue-600 text-white py-2.5 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {uploading ? 'Parsing CSV...' : 'Upload & Parse'}
        </button>
      )}

      {uploadResult && (
        <div className="mt-6 bg-white rounded-xl border border-gray-200 p-5">
          <div className="grid grid-cols-3 gap-4 text-center mb-5">
            <div className="bg-gray-50 rounded-lg p-3">
              <p className="text-2xl font-bold text-gray-800">{uploadResult.total}</p>
              <p className="text-xs text-gray-500 mt-0.5">Total rows</p>
            </div>
            <div className="bg-green-50 rounded-lg p-3">
              <p className="text-2xl font-bold text-green-700">{uploadResult.skipped}</p>
              <p className="text-xs text-gray-500 mt-0.5">Already enriched</p>
            </div>
            <div className="bg-yellow-50 rounded-lg p-3">
              <p className="text-2xl font-bold text-yellow-700">{uploadResult.pending}</p>
              <p className="text-xs text-gray-500 mt-0.5">Needs enrichment</p>
            </div>
          </div>

          {leads.length > 0 && (
            <>
              <button
                onClick={handleEnrichAll}
                disabled={enriching || leads.every((l) => l.done)}
                className="w-full bg-green-600 text-white py-2.5 rounded-lg font-medium hover:bg-green-700 disabled:opacity-50 transition-colors mb-4"
              >
                {enriching
                  ? `Enriching... (${enrichProgress.done}/${enrichProgress.total})`
                  : leads.every((l) => l.done)
                  ? '✓ All done'
                  : `Start Enrichment (${leads.filter((l) => !l.done).length} leads)`}
              </button>

              {enriching && (
                <div className="w-full bg-gray-100 rounded-full h-2 mb-4">
                  <div
                    className="bg-green-500 h-2 rounded-full transition-all"
                    style={{ width: `${(enrichProgress.done / enrichProgress.total) * 100}%` }}
                  />
                </div>
              )}

              <div className="divide-y divide-gray-100 max-h-72 overflow-y-auto">
                {leads.map((l) => (
                  <div key={l.id} className="flex items-center justify-between py-2.5 text-sm">
                    <div>
                      <span className="font-medium text-gray-800">{l.full_name ?? l.email}</span>
                      <span className="text-gray-400 ml-2 text-xs">{l.email}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {l.enriching && <span className="text-blue-500 text-xs animate-pulse">enriching…</span>}
                      {l.error && <span className="text-red-500 text-xs">{l.error}</span>}
                      <StatusBadge status={l.done ? (l.enrichment_status) : 'pending'} />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
}
