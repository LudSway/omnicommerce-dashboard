'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Customer } from '@/lib/types';
import { PageHeader } from '@/components/page-header';

export default function CustomersPage() {
  const { businessId } = useAuth();
  const [customers, setCustomers] = useState<Customer[] | null>(null);
  const [search, setSearch] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  function load() {
    if (!businessId) return;
    const query = search ? `?search=${encodeURIComponent(search)}` : '';
    api
      .get<Customer[]>(`/businesses/${businessId}/customers${query}`)
      .then(setCustomers)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load customers'));
  }

  useEffect(load, [businessId, search]);

  return (
    <>
      <PageHeader
        title="Customers"
        subtitle="Everyone who's bought from you, across every channel"
        action={
          <button className="btn-gold" onClick={() => setShowForm((s) => !s)}>
            {showForm ? 'Cancel' : '+ Add customer'}
          </button>
        }
      />

      <div className="p-8 space-y-6">
        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-4 py-3">{error}</div>}

        {showForm && businessId && (
          <NewCustomerForm
            businessId={businessId}
            onCreated={() => {
              setShowForm(false);
              load();
            }}
          />
        )}

        <input
          className="input max-w-xs"
          placeholder="Search by name or phone…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-muted border-b border-border">
                <th className="px-5 py-3 font-medium">Name</th>
                <th className="px-5 py-3 font-medium">Phone</th>
                <th className="px-5 py-3 font-medium">Email</th>
                <th className="px-5 py-3 font-medium">Address</th>
              </tr>
            </thead>
            <tbody>
              {customers === null && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    Loading…
                  </td>
                </tr>
              )}
              {customers?.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    {search ? 'No customers match that search.' : 'No customers yet.'}
                  </td>
                </tr>
              )}
              {customers?.map((c) => (
                <tr key={c.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-medium text-text">{c.name}</td>
                  <td className="px-5 py-3 font-mono text-xs text-text-muted">{c.phone}</td>
                  <td className="px-5 py-3 text-text-muted">{c.email || '—'}</td>
                  <td className="px-5 py-3 text-text-muted">{c.address || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function NewCustomerForm({ businessId, onCreated }: { businessId: string; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await api.post(`/businesses/${businessId}/customers`, {
        name,
        phone,
        email: email || undefined,
        address: address || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create customer');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="c-name">
            Name
          </label>
          <input
            id="c-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="c-phone">
            Phone
          </label>
          <input
            id="c-phone"
            className="input"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="c-email">
            Email (optional)
          </label>
          <input
            id="c-email"
            type="email"
            className="input"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </div>
        <div>
          <label className="label" htmlFor="c-address">
            Address (optional)
          </label>
          <input
            id="c-address"
            className="input"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
          />
        </div>
      </div>

      {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-3 py-2">{error}</div>}

      <button type="submit" className="btn-gold" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save customer'}
      </button>
    </form>
  );
}
