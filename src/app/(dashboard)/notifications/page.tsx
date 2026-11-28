'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { PageHeader } from '@/components/page-header';

type Channel = 'SMS' | 'EMAIL' | 'WHATSAPP' | 'PUSH';
type Preference = { stage: string; enabled: boolean; channels: Channel[]; template: string };

const LABELS: Record<string, string> = {
  NEW: 'Order received', CONFIRMED: 'Order confirmed', AWAITING_PAYMENT: 'Payment required',
  PAID: 'Payment confirmed', PROCESSING: 'Processing started', READY: 'Ready for dispatch',
  OUT_FOR_DELIVERY: 'Out for delivery', DELIVERED: 'Delivered', CANCELLED: 'Order cancelled',
  REFUNDED: 'Refund recorded',
};
const CHANNELS: { id: Channel; label: string; detail: string }[] = [
  { id: 'SMS', label: 'SMS', detail: 'Text message to customer phone' },
  { id: 'EMAIL', label: 'Email', detail: 'Email update to customer' },
  { id: 'WHATSAPP', label: 'WhatsApp', detail: 'WhatsApp Business message' },
  { id: 'PUSH', label: 'Push', detail: 'Browser or installed-app notification' },
];

export default function NotificationsPage() {
  const { businessId, staff } = useAuth();
  const [preferences, setPreferences] = useState<Preference[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');
  const canManage = staff?.role === 'OWNER' || staff?.role === 'ADMINISTRATOR';

  useEffect(() => {
    if (!businessId) return;
    api.get<Preference[]>(`/businesses/${businessId}/notifications/preferences`)
      .then(setPreferences)
      .catch((e) => setError(e instanceof ApiError ? e.message : 'Could not load notification settings'))
      .finally(() => setLoading(false));
  }, [businessId]);

  function update(index: number, patch: Partial<Preference>) {
    setPreferences((current) => current.map((p, i) => i === index ? { ...p, ...patch } : p));
  }

  function toggleChannel(index: number, channel: Channel) {
    const current = preferences[index];
    const channels = current.channels.includes(channel)
      ? current.channels.filter((c) => c !== channel)
      : [...current.channels, channel];
    update(index, { channels, enabled: channels.length ? current.enabled : false });
  }

  async function save() {
    if (!businessId || !canManage) return;
    setSaving(true); setError(''); setMessage('');
    try {
      const saved = await api.put<Preference[]>(`/businesses/${businessId}/notifications/preferences`, { preferences });
      setPreferences(saved);
      setMessage('Notification preferences saved.');
    } catch (e) {
      setError(e instanceof ApiError ? e.message : 'Could not save notification settings');
    } finally { setSaving(false); }
  }

  return <>
    <PageHeader title="Customer notifications" subtitle="Choose which order stages should trigger customer updates." />
    <div className="p-8 max-w-5xl space-y-5">
      <div className="rounded-sm border border-border bg-surface px-4 py-3 text-sm text-text-muted">
        Each business controls its own notification stages and channels. Disabled stages never create customer notification jobs.
        Message delivery requires the relevant SMS, email, WhatsApp or push provider to be connected.
      </div>
      {!canManage && <p className="text-sm text-warn bg-warn-light px-3 py-2">Only an owner or administrator can change these settings.</p>}
      {error && <p className="text-sm text-danger bg-danger-light px-3 py-2">{error}</p>}
      {message && <p className="text-sm text-ok bg-ok-light px-3 py-2">{message}</p>}
      {loading ? <p className="text-sm text-text-muted">Loading notification settings…</p> : (
        <div className="space-y-3">
          {preferences.map((p, index) => (
            <section key={p.stage} className="card p-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div>
                  <h2 className="font-display font-semibold text-text">{LABELS[p.stage] ?? p.stage}</h2>
                  <p className="text-xs text-text-muted mt-1">Triggered when an order moves to {p.stage.toLowerCase().replaceAll('_', ' ')}.</p>
                </div>
                <label className="flex items-center gap-2 text-sm font-medium text-text">
                  <input type="checkbox" checked={p.enabled} disabled={!canManage} onChange={(e) => update(index, { enabled: e.target.checked })} />
                  Send notification
                </label>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
                {CHANNELS.map((channel) => (
                  <label key={channel.id} className={`border rounded-sm p-3 text-sm ${p.channels.includes(channel.id) ? 'border-gold bg-gold-light' : 'border-border'}`}>
                    <span className="flex items-center gap-2 font-medium">
                      <input type="checkbox" checked={p.channels.includes(channel.id)} disabled={!canManage || !p.enabled} onChange={() => toggleChannel(index, channel.id)} />
                      {channel.label}
                    </span>
                    <span className="block text-xs text-text-muted mt-1">{channel.detail}</span>
                  </label>
                ))}
              </div>
              <div className="mt-4">
                <label className="label">Message template</label>
                <textarea className="input min-h-20" maxLength={500} disabled={!canManage || !p.enabled} value={p.template} onChange={(e) => update(index, { template: e.target.value })} />
                <p className="text-xs text-text-faint mt-1">Available variable: {'{{orderNumber}}'}. Maximum 500 characters.</p>
              </div>
            </section>
          ))}
        </div>
      )}
      <div className="flex justify-end">
        <button className="btn-gold" onClick={save} disabled={!canManage || loading || saving}>{saving ? 'Saving…' : 'Save notification settings'}</button>
      </div>
    </div>
  </>;
}
