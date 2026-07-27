'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Business, PaymentTimingPolicy, StaffRole } from '@/lib/types';
import { PageHeader } from '@/components/page-header';

const POLICY_INFO: Record<PaymentTimingPolicy, { label: string; description: string }> = {
  PREPAID_ONLY: {
    label: 'Prepaid only',
    description: 'Customers must pay before an order is fulfilled.',
  },
  COD_ONLY: {
    label: 'Cash on delivery only',
    description: 'Payment is collected only when the order is delivered.',
  },
  CUSTOMER_CHOICE: {
    label: "Customer's choice",
    description: 'Each order can be either prepaid or pay-on-delivery, chosen at checkout.',
  },
};

const ROLES: StaffRole[] = ['ADMINISTRATOR', 'MANAGER', 'SALES_AGENT', 'CUSTOMER_SERVICE', 'DELIVERY_OFFICER'];

export default function SettingsPage() {
  const { businessId, staff } = useAuth();
  const [business, setBusiness] = useState<Business | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [savingPolicy, setSavingPolicy] = useState(false);
  const [policyMessage, setPolicyMessage] = useState<string | null>(null);

  const canManage = staff?.role === 'OWNER' || staff?.role === 'ADMINISTRATOR';

  function load() {
    if (!businessId) return;
    api
      .get<Business>(`/businesses/${businessId}`)
      .then(setBusiness)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load business'));
  }

  useEffect(load, [businessId]);

  async function updatePolicy(policy: PaymentTimingPolicy) {
    if (!businessId) return;
    setSavingPolicy(true);
    setPolicyMessage(null);
    setError(null);
    try {
      const updated = await api.patch<Business>(`/businesses/${businessId}/payment-policy`, {
        paymentTimingPolicy: policy,
      });
      setBusiness(updated);
      setPolicyMessage(`Payment policy set to "${POLICY_INFO[policy].label}".`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update payment policy');
    } finally {
      setSavingPolicy(false);
    }
  }

  return (
    <>
      <PageHeader title="Settings" subtitle="Business rules and who's on your team" />

      <div className="p-8 space-y-6 max-w-3xl">
        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-4 py-3">{error}</div>}

        <section className="card p-6">
          <h2 className="font-display font-semibold text-text mb-1">Payment timing</h2>
          <p className="text-sm text-text-muted mb-5">
            Decide whether customers pay before delivery, after, or get to choose. This applies to both
            staff-entered orders and your storefront checkout.
          </p>

          {!canManage && (
            <p className="text-xs text-warn bg-warn-light rounded-sm px-3 py-2 mb-4">
              Only an owner or administrator can change this setting.
            </p>
          )}

          <div className="space-y-2">
            {(Object.keys(POLICY_INFO) as PaymentTimingPolicy[]).map((policy) => {
              const info = POLICY_INFO[policy];
              const active = business?.paymentTimingPolicy === policy;
              return (
                <button
                  key={policy}
                  disabled={!canManage || savingPolicy || !business}
                  onClick={() => updatePolicy(policy)}
                  className={`w-full text-left rounded-sm border px-4 py-3 transition-colors disabled:cursor-not-allowed disabled:opacity-60 ${
                    active ? 'border-gold bg-gold-light' : 'border-border bg-surface hover:bg-paper'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`w-3 h-3 rounded-full border-2 shrink-0 ${
                        active ? 'border-gold-dark bg-gold' : 'border-border'
                      }`}
                    />
                    <span className="font-medium text-sm text-text">{info.label}</span>
                  </div>
                  <p className="text-xs text-text-muted mt-1 ml-5">{info.description}</p>
                </button>
              );
            })}
          </div>

          {policyMessage && <p className="text-sm text-ok mt-4">{policyMessage}</p>}
        </section>

        <ChangePasswordForm businessId={businessId!} />

        {canManage && businessId && <TeamPanel businessId={businessId} />}
        {canManage && businessId && <InviteStaffForm businessId={businessId} />}
      </div>
    </>
  );
}

interface StaffListItem {
  id: string;
  name: string;
  email: string;
  role: StaffRole;
  isActive: boolean;
}

function TeamPanel({ businessId }: { businessId: string }) {
  const [staffList, setStaffList] = useState<StaffListItem[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [newPassword, setNewPassword] = useState('');

  function load() {
    api
      .get<StaffListItem[]>(`/businesses/${businessId}/auth/staff`)
      .then(setStaffList)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load team'));
  }

  useEffect(load, [businessId]);

  async function submitReset(staffId: string) {
    if (newPassword.length < 8) {
      setError('New password must be at least 8 characters.');
      return;
    }
    setError(null);
    setMessage(null);
    try {
      await api.patch(`/businesses/${businessId}/auth/staff/${staffId}/reset-password`, { newPassword });
      setMessage('Password reset. Share the new password with them directly.');
      setResettingId(null);
      setNewPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not reset password');
    }
  }

  return (
    <section className="card p-6">
      <h2 className="font-display font-semibold text-text mb-1">Team</h2>
      <p className="text-sm text-text-muted mb-5">
        Everyone with access to this business. If someone's locked out, reset their password here — no
        need for their old one.
      </p>

      {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-3 py-2 mb-3">{error}</div>}
      {message && <div className="rounded-sm bg-ok-light text-ok text-sm px-3 py-2 mb-3">{message}</div>}

      <div className="space-y-2">
        {staffList === null && <p className="text-sm text-text-muted">Loading…</p>}
        {staffList?.map((s) => (
          <div key={s.id} className="border border-border rounded-sm px-4 py-3">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-text">
                  {s.name} <span className="text-text-faint font-normal">· {s.email}</span>
                </p>
                <p className="text-xs text-text-muted">{s.role.replace('_', ' ').toLowerCase()}</p>
              </div>
              {resettingId !== s.id ? (
                <button className="btn-ghost text-xs" onClick={() => setResettingId(s.id)}>
                  Reset password
                </button>
              ) : null}
            </div>
            {resettingId === s.id && (
              <div className="flex items-center gap-2 mt-3">
                <input
                  type="password"
                  className="input text-xs py-1"
                  placeholder="New password (8+ characters)"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  autoFocus
                />
                <button className="btn-gold text-xs py-1.5 px-3" onClick={() => submitReset(s.id)}>
                  Save
                </button>
                <button
                  className="btn-ghost text-xs py-1.5 px-3"
                  onClick={() => {
                    setResettingId(null);
                    setNewPassword('');
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}

function ChangePasswordForm({ businessId }: { businessId: string }) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword !== confirmPassword) {
      setError("New password and confirmation don't match.");
      return;
    }

    setIsSubmitting(true);
    try {
      await api.patch(`/businesses/${businessId}/auth/change-password`, {
        currentPassword,
        newPassword,
      });
      setMessage('Password updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not change password');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card p-6">
      <h2 className="font-display font-semibold text-text mb-1">Change your password</h2>
      <p className="text-sm text-text-muted mb-5">
        You'll need your current password. Locked out entirely? Ask an owner or administrator to reset it
        for you from their own account.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4 max-w-sm">
        <div>
          <label className="label" htmlFor="cp-current">
            Current password
          </label>
          <input
            id="cp-current"
            type="password"
            className="input"
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="cp-new">
            New password
          </label>
          <input
            id="cp-new"
            type="password"
            className="input"
            minLength={8}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="cp-confirm">
            Confirm new password
          </label>
          <input
            id="cp-confirm"
            type="password"
            className="input"
            minLength={8}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />
        </div>

        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-3 py-2">{error}</div>}
        {message && <div className="rounded-sm bg-ok-light text-ok text-sm px-3 py-2">{message}</div>}

        <button type="submit" className="btn-gold" disabled={isSubmitting}>
          {isSubmitting ? 'Updating…' : 'Update password'}
        </button>
      </form>
    </section>
  );
}

function InviteStaffForm({ businessId }: { businessId: string }) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<StaffRole>('SALES_AGENT');
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setIsSubmitting(true);
    try {
      await api.post(`/businesses/${businessId}/auth/register`, { name, email, password, role });
      setMessage(`${name} can now sign in as a ${role.replace('_', ' ').toLowerCase()}.`);
      setName('');
      setEmail('');
      setPassword('');
      setRole('SALES_AGENT');
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not add staff member');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section className="card p-6">
      <h2 className="font-display font-semibold text-text mb-1">Add a staff member</h2>
      <p className="text-sm text-text-muted mb-5">
        They'll sign in with this email and password, scoped to this business only.
      </p>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <label className="label" htmlFor="s-name">
              Name
            </label>
            <input id="s-name" className="input" value={name} onChange={(e) => setName(e.target.value)} required />
          </div>
          <div>
            <label className="label" htmlFor="s-role">
              Role
            </label>
            <select
              id="s-role"
              className="input"
              value={role}
              onChange={(e) => setRole(e.target.value as StaffRole)}
            >
              {ROLES.map((r) => (
                <option key={r} value={r}>
                  {r.replace('_', ' ')}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="label" htmlFor="s-email">
              Email
            </label>
            <input
              id="s-email"
              type="email"
              className="input"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>
          <div>
            <label className="label" htmlFor="s-password">
              Temporary password
            </label>
            <input
              id="s-password"
              type="password"
              className="input"
              minLength={8}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>
        </div>

        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-3 py-2">{error}</div>}
        {message && <div className="rounded-sm bg-ok-light text-ok text-sm px-3 py-2">{message}</div>}

        <button type="submit" className="btn-gold" disabled={isSubmitting}>
          {isSubmitting ? 'Adding…' : 'Add staff member'}
        </button>
      </form>
    </section>
  );
}
