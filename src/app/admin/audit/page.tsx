'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, clearAdminToken } from '@/lib/api';

type Event = { id:string; actorEmail:string; actorRole:string; countryCode?:string; action:string; resourceType:string; resourceId:string; reason?:string; before?:unknown; after?:unknown; createdAt:string };

export default function AuditTrailPage() {
  const [country,setCountry]=useState('TG'); const [events,setEvents]=useState<Event[]>([]); const [markets,setMarkets]=useState<{code:string;name:string}[]>([{code:'TG',name:'Togo'},{code:'NG',name:'Nigeria'}]);
  const [error,setError]=useState(''); const [loading,setLoading]=useState(true);
  const load=useCallback(async()=>{setLoading(true);setError('');try{const available=await api.get<{code:string;name:string}[]>('/admin/markets');setMarkets(available);const selected=available.some(m=>m.code===country)?country:available[0]?.code;if(!selected)throw new Error('No active markets assigned to this administrator');if(selected!==country)setCountry(selected);setEvents(await api.get<Event[]>(`/admin/countries/${selected}/audit-events?limit=100`));}catch(e){if(e instanceof ApiError && e.status===401){clearAdminToken();window.location.href='/admin/login';return;}setError(e instanceof ApiError?e.message:'Unable to load audit events');}finally{setLoading(false);}},[country]);
  useEffect(()=>{void load();},[load]);
  return <main className="min-h-screen bg-canvas"><header className="border-b border-border bg-surface px-5 py-5"><div className="mx-auto flex max-w-6xl items-center justify-between gap-3"><div><a href="/admin" className="text-xs text-gold hover:underline">← Administration centre</a><h1 className="mt-2 font-display text-2xl font-bold text-text">Administrator audit trail</h1><p className="mt-1 text-sm text-text-muted">Read-only record of privileged actions.</p></div><select className="input w-36" value={country} onChange={e=>setCountry(e.target.value)}>{markets.map(m=><option key={m.code} value={m.code}>{m.name}</option>)}</select></div></header>
  <div className="mx-auto max-w-6xl px-5 py-7">{error&&<p className="mb-4 rounded-lg bg-danger-light p-3 text-sm text-danger">{error}</p>}
  <div className="overflow-x-auto rounded-xl border border-border bg-surface"><table className="w-full min-w-[850px] text-left text-sm"><thead className="bg-canvas text-xs uppercase text-text-muted"><tr><th className="px-4 py-3">Time</th><th className="px-4 py-3">Administrator</th><th className="px-4 py-3">Action</th><th className="px-4 py-3">Resource</th><th className="px-4 py-3">Reason</th></tr></thead><tbody>{events.map(e=><tr key={e.id} className="border-t border-border"><td className="px-4 py-3 text-text-muted">{new Date(e.createdAt).toLocaleString()}</td><td className="px-4 py-3"><p className="font-medium text-text">{e.actorEmail}</p><p className="text-xs text-text-muted">{e.actorRole}</p></td><td className="px-4 py-3 text-text">{e.action}</td><td className="px-4 py-3 text-text-muted">{e.resourceType} · {e.resourceId}</td><td className="max-w-xs px-4 py-3 text-text-muted">{e.reason ?? '—'}</td></tr>)}{!events.length&&!loading&&<tr><td colSpan={5} className="px-4 py-10 text-center text-text-muted">No audit events recorded yet.</td>}</tbody></table></div>
  {loading&&<p className="mt-3 text-sm text-text-muted">Loading audit records…</p>}</div></main>;
}
