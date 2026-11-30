'use client';

import { useCallback, useEffect, useState } from 'react';
import { api, ApiError, clearAdminToken, getAdminProfile } from '@/lib/api';

type Country = { code: string; name: string; currency: string; timezone: string; isActive: boolean };
type Overview = { country: Country; metrics: { merchants: number; pendingReviews: number; orders: number; openFraudCases: number; auditEventsLast24Hours: number } };
type Merchant = { id: string; name: string; email: string; phone?: string; merchantAccountType: string; verificationStatus: string; createdAt: string };
type FraudCase = { id: string; caseReference: string; category: string; severity: string; status: string; summary: string; createdAt: string; assignedTo?: string };
type AdminOrder = { id: string; orderNumber: string; status: string; total: string | number; createdAt: string; business: { name: string; currency: string }; customer: { name: string; phone: string }; payments: { status: string; method: string; amount: string | number }[] };

function Stat({ label, value, hint }: { label: string; value: number; hint: string }) {
  return <div className="rounded-xl border border-border bg-surface p-5">
    <p className="text-sm text-text-muted">{label}</p>
    <p className="mt-2 font-display text-3xl font-semibold text-text">{value.toLocaleString()}</p>
    <p className="mt-1 text-xs text-text-faint">{hint}</p>
  </div>;
}

export default function AdminPortalPage() {
  const [countryCode, setCountryCode] = useState('TG');
  const [markets, setMarkets] = useState<Country[]>([{ code: 'TG', name: 'Togo', currency: 'XOF', timezone: 'Africa/Lome', isActive: true }, { code: 'NG', name: 'Nigeria', currency: 'NGN', timezone: 'Africa/Lagos', isActive: true }]);
  const [overview, setOverview] = useState<Overview | null>(null);
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [fraudCases, setFraudCases] = useState<FraudCase[]>([]);
  const [orders, setOrders] = useState<AdminOrder[]>([]);
  const [tab, setTab] = useState<'merchants' | 'orders' | 'fraud'>('merchants');
  const [role, setRole] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true); setError('');
    try {
      const profile = getAdminProfile();
      if (!profile) { clearAdminToken(); window.location.href = '/admin/login'; return; }
      const currentRole = profile.role;
      setRole(currentRole);
      if (currentRole === 'AUDITOR') { window.location.href = '/admin/audit'; return; }
      if (currentRole === 'MERCHANT_REVIEWER') { window.location.href = '/admin/verification'; return; }
      const canOverview = ['SUPER_ADMIN', 'COUNTRY_ADMIN', 'OPERATIONS_OFFICER', 'FINANCE_OFFICER', 'FRAUD_ANALYST'].includes(currentRole);
      const canMerchants = ['SUPER_ADMIN', 'COUNTRY_ADMIN', 'OPERATIONS_OFFICER', 'CUSTOMER_SUPPORT'].includes(currentRole);
      const canFraud = ['SUPER_ADMIN', 'COUNTRY_ADMIN', 'FRAUD_ANALYST'].includes(currentRole);
      const canOrders = ['SUPER_ADMIN', 'COUNTRY_ADMIN', 'FINANCE_OFFICER', 'OPERATIONS_OFFICER', 'CUSTOMER_SUPPORT'].includes(currentRole);
      const marketRows = await api.get<Country[]>('/admin/markets');
      setMarkets(marketRows);
      const selectedCountry = marketRows.some((market) => market.code === countryCode) ? countryCode : marketRows[0]?.code;
      if (!selectedCountry) throw new Error('No active markets are assigned to this administrator.');
      if (selectedCountry !== countryCode) setCountryCode(selectedCountry);
      const prefix = `/admin/countries/${selectedCountry}`;
      const [o, m, f, orderRows] = await Promise.all([
        canOverview ? api.get<Overview>(`${prefix}/overview`) : Promise.resolve(null),
        canMerchants ? api.get<Merchant[]>(`${prefix}/merchants`) : Promise.resolve([]),
        canFraud ? api.get<FraudCase[]>(`${prefix}/fraud-cases`) : Promise.resolve([]),
        canOrders ? api.get<AdminOrder[]>(`${prefix}/orders`) : Promise.resolve([]),
      ]);
      setOverview(o); setMerchants(m); setFraudCases(f); setOrders(orderRows);
      if (!canMerchants && canOrders) setTab('orders');
      else if (!canMerchants && !canOrders && canFraud) setTab('fraud');
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) { clearAdminToken(); window.location.href = '/admin/login'; return; }
      setError(e instanceof ApiError ? e.message : 'Unable to load the administration workspace.');
    } finally { setLoading(false); }
  }, [countryCode]);

  useEffect(() => { void load(); }, [load]);

  return <main className="min-h-screen bg-canvas">
    <header className="border-b border-border bg-surface">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-gold">OmniCommerce · Platform operations</p>
          <h1 className="mt-1 font-display text-2xl font-bold text-text">Administration centre</h1>
          <p className="mt-1 text-sm text-text-muted">Central oversight for country operations, merchants and risk.</p><nav className="mt-3 flex flex-wrap gap-3 text-xs font-medium text-gold"><a href="/admin/verification" className="hover:underline">Merchant verification queue</a><a href="/admin/audit" className="hover:underline">Audit trail</a></nav>
        </div>
        <div className="flex items-center gap-2">
          <label htmlFor="market" className="text-sm text-text-muted">Market</label>
          <select id="market" value={countryCode} onChange={(e) => setCountryCode(e.target.value)} className="input w-36">
            {markets.map((m) => <option key={m.code} value={m.code}>{m.name}</option>)}
          </select>
          <button className="btn-ghost" onClick={() => void load()}>Refresh</button>
          <button className="btn-ghost" onClick={() => { clearAdminToken(); window.location.href = '/admin/login'; }}>Sign out</button>
        </div>
      </div>
    </header>
    <div className="mx-auto max-w-7xl space-y-6 px-5 py-7">
      {error && <div className="rounded-lg border border-danger/30 bg-danger-light p-4 text-sm text-danger">
        <p className="font-semibold">Access or loading issue</p><p className="mt-1">{error}</p>
        <p className="mt-2 text-xs">Sign in with an authorised platform administrator account. Country administrators must be assigned access to this market.</p>
        <button className="mt-3 underline" onClick={() => { clearAdminToken(); window.location.href = '/admin/login'; }}>Sign in again</button>
      </div>}
      {loading ? <div className="rounded-xl border border-border bg-surface p-8 text-sm text-text-muted">Loading market operations…</div> : <>
        {overview ? <>
        <section className="flex flex-wrap items-end justify-between gap-3">
          <div><h2 className="font-display text-xl font-semibold text-text">{overview.country.name} operations</h2>
            <p className="text-sm text-text-muted">{overview.country.code} · {overview.country.currency} · {overview.country.timezone}</p></div>
          <span className={overview.country.isActive ? 'rounded-full bg-ok-light px-3 py-1 text-xs font-semibold text-ok' : 'rounded-full bg-warn-light px-3 py-1 text-xs font-semibold text-warn'}>{overview.country.isActive ? 'Market active' : 'Market inactive'}</span>
        </section>
        <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <Stat label="Merchants" value={overview.metrics.merchants} hint="Total registered operators"/>
          <Stat label="Pending reviews" value={overview.metrics.pendingReviews} hint="Awaiting verification"/>
          <Stat label="Orders" value={overview.metrics.orders} hint="Orders recorded"/>
          <Stat label="Open fraud cases" value={overview.metrics.openFraudCases} hint="Require investigation"/>
          <Stat label="Audit events" value={overview.metrics.auditEventsLast24Hours} hint="Last 24 hours"/>
        </section>
        </> : <section><h2 className="font-display text-xl font-semibold text-text">{markets.find((market) => market.code === countryCode)?.name ?? 'Market'} operations</h2><p className="text-sm text-text-muted">Your assigned operational workspace</p></section>}
        <section className="overflow-hidden rounded-xl border border-border bg-surface">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-5 py-4">
            <div className="flex gap-2">
              {['SUPER_ADMIN', 'COUNTRY_ADMIN', 'OPERATIONS_OFFICER', 'CUSTOMER_SUPPORT'].includes(role) && <button onClick={() => setTab('merchants')} className={tab === 'merchants' ? 'rounded-md bg-text px-3 py-2 text-sm font-medium text-surface' : 'rounded-md px-3 py-2 text-sm text-text-muted hover:bg-canvas'}>Merchants</button>}
              {['SUPER_ADMIN', 'COUNTRY_ADMIN', 'FINANCE_OFFICER', 'OPERATIONS_OFFICER', 'CUSTOMER_SUPPORT'].includes(role) && <button onClick={() => setTab('orders')} className={tab === 'orders' ? 'rounded-md bg-text px-3 py-2 text-sm font-medium text-surface' : 'rounded-md px-3 py-2 text-sm text-text-muted hover:bg-canvas'}>Transactions</button>}
              {['SUPER_ADMIN', 'COUNTRY_ADMIN', 'FRAUD_ANALYST'].includes(role) && <button onClick={() => setTab('fraud')} className={tab === 'fraud' ? 'rounded-md bg-text px-3 py-2 text-sm font-medium text-surface' : 'rounded-md px-3 py-2 text-sm text-text-muted hover:bg-canvas'}>Fraud queue</button>}
            </div>
            <span className="text-xs text-text-faint">Showing latest 100 records</span>
          </div>
          {tab === 'merchants' ? <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-canvas text-xs uppercase tracking-wide text-text-muted"><tr><th className="px-5 py-3">Merchant</th><th className="px-5 py-3">Type</th><th className="px-5 py-3">Verification</th><th className="px-5 py-3">Joined</th></tr></thead>
              <tbody>{merchants.map((m) => <tr key={m.id} className="border-t border-border"><td className="px-5 py-4"><p className="font-medium text-text">{m.name}</p><p className="text-xs text-text-muted">{m.email} {m.phone ? '· ' + m.phone : ''}</p></td><td className="px-5 py-4 text-text-muted">{m.merchantAccountType.replaceAll('_', ' ')}</td><td className="px-5 py-4"><span className="rounded-full bg-canvas px-2.5 py-1 text-xs">{m.verificationStatus.replaceAll('_', ' ')}</span></td><td className="px-5 py-4 text-text-muted">{new Date(m.createdAt).toLocaleDateString()}</td></tr>)}
                {!merchants.length && <tr><td colSpan={4} className="px-5 py-10 text-center text-text-muted">No merchants found for this market.</td></tr>}</tbody>
            </table>
          </div> : tab === 'orders' ? <div className="overflow-x-auto">
            <table className="w-full min-w-[850px] text-left text-sm">
              <thead className="bg-canvas text-xs uppercase tracking-wide text-text-muted"><tr><th className="px-5 py-3">Order</th><th className="px-5 py-3">Merchant</th><th className="px-5 py-3">Customer</th><th className="px-5 py-3">Amount</th><th className="px-5 py-3">Payment</th><th className="px-5 py-3">Status</th></tr></thead>
              <tbody>{orders.map((o) => <tr key={o.id} className="border-t border-border"><td className="px-5 py-4"><p className="font-medium text-text">{o.orderNumber}</p><p className="text-xs text-text-muted">{new Date(o.createdAt).toLocaleDateString()}</p></td><td className="px-5 py-4 text-text-muted">{o.business.name}</td><td className="px-5 py-4"><p className="text-text">{o.customer.name}</p><p className="text-xs text-text-muted">{o.customer.phone}</p></td><td className="px-5 py-4 font-medium text-text">{o.business.currency} {Number(o.total).toLocaleString()}</td><td className="px-5 py-4 text-text-muted">{o.payments.map(p => p.status).join(', ') || 'No payment'}</td><td className="px-5 py-4 text-text-muted">{o.status.replaceAll('_', ' ')}</td></tr>)}
                {!orders.length && <tr><td colSpan={6} className="px-5 py-10 text-center text-text-muted">No transactions found for this market.</td></tr>}</tbody>
            </table>
          </div> : <div className="overflow-x-auto">
            <table className="w-full min-w-[700px] text-left text-sm">
              <thead className="bg-canvas text-xs uppercase tracking-wide text-text-muted"><tr><th className="px-5 py-3">Case</th><th className="px-5 py-3">Category</th><th className="px-5 py-3">Severity</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Opened</th></tr></thead>
              <tbody>{fraudCases.map((c) => <tr key={c.id} className="border-t border-border"><td className="px-5 py-4"><p className="font-medium text-text">{c.caseReference}</p><p className="max-w-sm truncate text-xs text-text-muted">{c.summary}</p></td><td className="px-5 py-4 text-text-muted">{c.category}</td><td className="px-5 py-4"><span className="rounded-full bg-warn-light px-2.5 py-1 text-xs">{c.severity}</span></td><td className="px-5 py-4 text-text-muted">{c.status.replaceAll('_', ' ')}</td><td className="px-5 py-4 text-text-muted">{new Date(c.createdAt).toLocaleDateString()}</td></tr>)}
                {!fraudCases.length && <tr><td colSpan={5} className="px-5 py-10 text-center text-text-muted">No fraud cases recorded for this market.</td></tr>}</tbody>
            </table>
          </div>}
        </section>
        <section className="rounded-xl border border-border bg-surface p-5">
          <h3 className="font-semibold text-text">Operational controls in this release</h3>
          <p className="mt-2 text-sm leading-6 text-text-muted">Country-scoped overview, merchant visibility, order visibility, fraud case tracking and read-only audit history. Merchant approval actions, payment execution, payout approvals, document review and granular action permissions require their dedicated workflows before live operations.</p>
        </section>
      </>}
    </div>
  </main>;
}
