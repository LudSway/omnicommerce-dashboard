'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError } from '@/lib/api';

type Event = { id:string; actorEmail:string; actorRole:string; countryCode?:string; action:string; resourceType:string; resourceId:string; reason?:string; before?:unknown; after?:unknown; createdAt:string };

export default function AuditTrailPage() {
  const [country,setCountry]=useState('TG'); const [events,setEvents]=useState<Event[]>([]);
  const [error,setError]=useState(''); const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{setLoading(true);setError('');try{setEvents(await api.get<Event[]>(`/admin/countries/${country}/audit-events?limit=100`));}catch(e){setError(e instanceof ApiError?e.message:'Unable to load audit events');}finally{setLoading(false);}},[country]);
  useEffect(()=>{void load();},[load]);
  return <main className="min-h-screen bg-canvas"><header className="border-b border-border bg-surface px-5 py-5"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3"><div><a href="/admin" className="text-xs text-gold hover:underline">← Administration centre</a><h1 className="mt-2 font-display text-2xl font-bold text-text">Administrator audit trail</h1><p className="mt-1 text-sm text-text-muted">Read-only record of privileged actions.</p></div><select className="input w-36" value={country} onChange={e=>setCountry(e.target.value)}><option value="TG">Togo</option><option value="NG">Nigeria</option></select></div></header>
  <div className="mx-auto max-w-6xl px-5 py-7">{error&&<p className="mb-4 rounded-lg bg-danger-light p-3 text-sm text-danger">{error}</p>}
  <div className="overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-canvas text-xs uppercase text-text-muted"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Administrator</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Resource</th><th className="px-4 py-3">Reason</th></tr></thead><tbody>{events.map(e=><tr key={e.id} className="border-t border-border"><td className="px-4 py-3 text-text-muted">{new Date(e.createdAt).toLocaleString()}</td><td className="px-4 py-3"><p className="font-medium text-text">{e.actorEmail}</p><p className="text-xs text-text-muted">{e.actorRole}</p></td><td className="px-4 py-3 text-text">{e.action}</td><td className="px-4 py-3 text-text-muted">{e.resourceType} · {e.resourceId}</td><td className="max-w-xs px-4 py-3 text-text-muted">{e.reason ?? '—'}</td></tr>)}{!events.length&&!loading&&<tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">No audit events recorded yet.</td>}</tbody></table></div>
  {loading&&<p className="mt-3 text-sm text-text-muted">Loading audit records…</p>}</div></main>;
}
