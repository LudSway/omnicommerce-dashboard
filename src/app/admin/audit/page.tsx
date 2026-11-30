'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, clearAdminToken } from '@/lib/api';

type Market = { code: string; name: string };
type AuditEvent = {
  id: string;
  actorEmail: string;
  actorRole: string;
  countryCode?: string;
  action: string;
  resourceType: string;
  resourceId: string;
  reason?: string;
  createdAt: string;
};

export default function AuditTrailPage() {
  const [country, setCountry] = useState('TG');
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [markets, setMarkets] = useState<Market[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const available = await api.get<Market[]>('/admin/markets');
      setMarkets(available);
      const selected = available.some((market) => market.code === country)
        ? country
        : available[0]?.code;
      if (!selected) throw new Error('No active markets are assigned to this administrator.');
      if (selected !== country) setCountry(selected);
      const rows = await api.get<AuditEvent[]>(
        `/admin/countries/${selected}/audit-events?limit=100`,
      );
      setEvents(rows);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        clearAdminToken();
        window.location.href = '/admin/login';
        return;
      }
      setError(err instanceof ApiError ? err.message : 'Unable to load audit events.');
    } finally {
      setLoading(false);
    }
  }, [country]);

  useEffect(() => { void load(); }, [load]);

  return (
    <main className="min-h-screen bg-canvas">
      <header className="border-b border-border bg-surface px-5 py-5">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          <div>
            <a href="/admin" className="text-xs text-gold hover:underline">← Administration centre</a>
            <h1 className="mt-2 font-display text-2xl font-bold text-text">Administrator audit trail</h1>
            <p className="mt-1 text-sm text-text-muted">Read-only record of privileged actions.</p>
          </div>
          <div className="flex items-center gap-2">
            <select className="input w-36" value={country} onChange={(event) => setCountry(event.target.value)}>
              {markets.map((market) => <option key={market.code} value={market.code}>{market.name}</option>)}
            </select>
            <button className="btn-ghost" onClick={() => { clearAdminToken(); window.location.href = '/admin/login'; }}>Sign out</button>
          </div>
        </div>
      </header>
      <div className="mx-auto max-w-6xl px-5 py-7">
        {error && <p className="mb-4 rounded-lg bg-danger-light p-3 text-sm text-danger">{error}</p>}
        {loading ? (
          <p className="text-sm text-text-muted">Loading audit records…</p>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-canvas text-xs uppercase text-text-muted">
                <tr>
                  <th className="px-4 py-3">Time</th>
                  <th className="px-4 py-3">Administrator</th>
                  <th className="px-4 py-3">Action</th>
                  <th className="px-4 py-3">Resource</th>
                  <th className="px-4 py-3">Reason</th>
                </tr>
              </thead>
              <tbody>
                {events.map((event) => (
                  <tr key={event.id} className="border-t border-border">
                    <td className="px-4 py-3 text-text-muted">{new Date(event.createdAt).toLocaleString()}</td>
                    <td className="px-4 py-3">
                      <p className="font-medium text-text">{event.actorEmail}</p>
                      <p className="text-xs text-text-muted">{event.actorRole}</p>
                    </td>
                    <td className="px-4 py-3 text-text">{event.action}</td>
                    <td className="px-4 py-3 text-text-muted">{event.resourceType} · {event.resourceId}</td>
                    <td className="max-w-xs px-4 py-3 text-text-muted">{event.reason ?? '—'}</td>
                  </tr>
                ))}
                {!events.length && <tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">No audit events recorded yet.</td></tr>}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
