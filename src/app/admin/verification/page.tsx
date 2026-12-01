'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, clearAdminToken } from '@/lib/api';

type Application = {
  id: string; name: string; email: string; phone?: string; verificationStatus: string;
  verificationSubmittedAt?: string; verificationDocuments?: { id: string; type: string; fileName: string; status: string }[]; verificationApplication?: {
    legalBusinessName: string; registrationNumber?: string; businessType: string; ownerFullName: string;
    ownerEmail: string; ownerPhone: string; country: string; operatingAddress: string;
    websiteOrSocialUrl?: string; identityDocumentRef: string; businessDocumentRef?: string;
    proofOfAddressRef?: string; settlementName?: string; settlementProvider?: string;
    settlementAccountLast4?: string; supplierCountries: string[]; logisticsProviders: string[];
  };
};

export default function MerchantReviewPage() {
  const [country, setCountry] = useState('TG');
  const [markets, setMarkets] = useState<{code:string;name:string}[]>([{code:'TG',name:'Togo'},{code:'NG',name:'Nigeria'}]);
  const [items, setItems] = useState<Application[]>([]);
  const [notes, setNotes] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const load = useCallback(async () => {
    setError('');
    try {
      const available = await api.get<{code:string;name:string}[]>('/admin/markets');
      setMarkets(available);
      const selected = available.some(m => m.code === country) ? country : available[0]?.code;
      if (!selected) throw new Error('No active markets assigned to this administrator');
      if (selected !== country) setCountry(selected);
      setItems(await api.get<Application[]>(`/platform/countries/${selected}/merchant-verifications`));
    }
    catch (e) { setError(e instanceof ApiError ? e.message : 'Could not load the verification queue'); }
  }, [country]);
  useEffect(() => { void load(); }, [load]);

  async function openDocument(businessId: string, documentId: string) {
    const tab = window.open('about:blank', '_blank');
    if (!tab) { setError('Allow pop-ups to open the secure document preview.'); return; }
    tab.opener = null;
    try {
      const result = await api.get<{ downloadUrl: string }>(`/platform/countries/${country}/merchant-verifications/${businessId}/documents/${documentId}/download-url`);
      tab.location.href = result.downloadUrl;
    } catch (e) {
      tab.close();
      setError(e instanceof ApiError ? e.message : 'Unable to open the private document');
    }
  }

  async function review(id: string, status: 'APPROVED' | 'NEEDS_MORE_INFORMATION' | 'REJECTED') {
    setBusy(id); setError(''); setMessage('');
    try {
      await api.patch(`/platform/countries/${country}/merchant-verifications/${id}`, { status, note: notes[id] ?? '' });
      setMessage(`Merchant review saved: ${status.replaceAll('_', ' ').toLowerCase()}.`);
      await load();
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Unable to save the review'); }
    finally { setBusy(''); }
  }

  return <main className="min-h-screen bg-canvas">
    <header className="border-b border-border bg-surface px-5 py-5"><div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
      <div><a href="/admin" className="text-xs text-gold hover:underline">← Administration centre</a><h1 className="mt-2 font-display text-2xl font-bold text-text">Merchant verification queue</h1><p className="mt-1 text-sm text-text-muted">Review informal and registered sellers using the same risk-based standard.</p></div>
      <select className="input w-36" value={country} onChange={e=>setCountry(e.target.value)}>{markets.map(m=><option key={m.code} value={m.code}>{m.name}</option>)}</select>
    </div></header>
    <div className="mx-auto max-w-5xl space-y-4 px-5 py-7">
      {error && <p className="rounded-lg bg-danger-light p-3 text-sm text-danger">{error}</p>}
      {message && <p className="rounded-lg bg-ok-light p-3 text-sm text-ok">{message}</p>}
      {items.map(item => {
        const a=item.verificationApplication;
        return <section key={item.id} className="rounded-xl border border-border bg-surface p-5">
          <div className="flex flex-wrap items-start justify-between gap-3"><div><h2 className="font-semibold text-text">{item.name}</h2><p className="text-xs text-text-muted">{item.email} · {item.phone ?? 'No phone'} · {item.verificationStatus.replaceAll('_',' ')}</p></div><span className="rounded-full bg-warn-light px-3 py-1 text-xs text-warn">Review required</span></div>
          {a ? <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div><p className="text-xs text-text-faint">Trading / legal name</p><p className="text-sm text-text">{a.legalBusinessName}</p></div>
            <div><p className="text-xs text-text-faint">Merchant category</p><p className="text-sm text-text">{a.businessType}</p></div>
            <div><p className="text-xs text-text-faint">Owner / representative</p><p className="text-sm text-text">{a.ownerFullName} · {a.ownerPhone}</p></div>
            <div><p className="text-xs text-text-faint">Operating address</p><p className="text-sm text-text">{a.operatingAddress}</p></div>
            <div><p className="text-xs text-text-faint">Social / storefront profile</p><p className="break-all text-sm text-text">{a.websiteOrSocialUrl ?? 'Not supplied'}</p></div>
            <div><p className="text-xs text-text-faint">Registration number</p><p className="text-sm text-text">{a.registrationNumber ?? 'Not supplied — assess under individual seller rules'}</p></div>
            <div><p className="text-xs text-text-faint">Settlement details</p><p className="text-sm text-text">{[a.settlementName,a.settlementProvider,a.settlementAccountLast4].filter(Boolean).join(' · ') || 'Not supplied'}</p></div>
            <div><p className="text-xs text-text-faint">Suppliers / logistics</p><p className="text-sm text-text">{[...a.supplierCountries,...a.logisticsProviders].join(' · ') || 'Not supplied'}</p></div>
            <div className="sm:col-span-2 rounded-lg bg-canvas p-3"><p className="text-xs font-semibold text-text">Verification documents</p><div className="mt-2 space-y-2">{(item.verificationDocuments ?? []).map(doc => <div key={doc.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border bg-surface px-3 py-2"><div><p className="text-sm text-text">{doc.fileName}</p><p className="text-xs text-text-muted">{doc.type.replaceAll('_',' ')} · {doc.status.replaceAll('_',' ')}</p></div><button className="btn-ghost text-xs" disabled={doc.status !== 'UPLOADED'} onClick={()=>void openDocument(item.id,doc.id)}>Open securely</button></div>)}{!(item.verificationDocuments ?? []).length && <p className="text-xs text-text-muted">No uploaded documents recorded.</p>}</div><p className="mt-2 text-xs text-warn">Document access is temporary and audited. Review the document itself before making a decision.</p></div>
          </div> : <p className="mt-4 text-sm text-text-muted">Application details are not available.</p>}
          <div className="mt-4"><label className="mb-1 block text-xs font-medium text-text-muted">Review note / reason</label><textarea className="input min-h-20" value={notes[item.id] ?? ''} onChange={e=>setNotes(v=>({...v,[item.id]:e.target.value}))} placeholder="Record what you checked, outstanding items or reason for decision…"/></div>
          <div className="mt-4 flex flex-wrap gap-2">
            <button className="btn-gold" disabled={busy===item.id || !a} onClick={()=>void review(item.id,'APPROVED')}>{busy===item.id?'Saving…':'Approve'}</button>
            <button className="btn-ghost" disabled={busy===item.id} onClick={()=>void review(item.id,'NEEDS_MORE_INFORMATION')}>Request information</button>
            <button className="btn-ghost" disabled={busy===item.id} onClick={()=>void review(item.id,'REJECTED')}>Reject</button>
          </div>
        </section>;
      })}
      {!items.length && !error && <div className="rounded-xl border border-border bg-surface p-10 text-center"><h2 className="font-semibold text-text">No pending applications</h2><p className="mt-1 text-sm text-text-muted">There are currently no merchant applications awaiting review in this market.</p></div>}
    </div>
  </main>;
}
