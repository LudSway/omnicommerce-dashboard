'use client';

import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Product } from '@/lib/types';
import { PageHeader } from '@/components/page-header';

function formatMoney(amount: number) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 2 }).format(
    amount,
  );
}

export default function ProductsPage() {
  const { businessId } = useAuth();
  const [products, setProducts] = useState<Product[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  function load() {
    if (!businessId) return;
    api
      .get<Product[]>(`/businesses/${businessId}/products`)
      .then(setProducts)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load products'));
  }

  useEffect(load, [businessId]);

  return (
    <>
      <PageHeader
        title="Products"
        subtitle="What's in your catalog and what's left in stock"
        action={
          <button className="btn-gold" onClick={() => setShowForm((s) => !s)}>
            {showForm ? 'Cancel' : '+ Add product'}
          </button>
        }
      />

      <div className="p-8 space-y-6">
        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-4 py-3">{error}</div>}

        {showForm && businessId && (
          <NewProductForm
            businessId={businessId}
            onCreated={() => {
              setShowForm(false);
              load();
            }}
          />
        )}

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-muted border-b border-border">
                <th className="px-5 py-3 font-medium">Product</th>
                <th className="px-5 py-3 font-medium">SKU</th>
                <th className="px-5 py-3 font-medium text-right">Price</th>
                <th className="px-5 py-3 font-medium text-right">Stock</th>
                <th className="px-5 py-3 font-medium">Status</th>
              </tr>
            </thead>
            <tbody>
              {products === null && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                    Loading…
                  </td>
                </tr>
              )}
              {products?.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                    No products yet. Add your first one to start taking orders.
                  </td>
                </tr>
              )}
              {products?.map((p) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3">
                    <p className="font-medium text-text">{p.name}</p>
                    {p.category && <p className="text-xs text-text-muted">{p.category.name}</p>}
                  </td>
                  <td className="px-5 py-3 font-mono text-xs text-text-muted">{p.sku}</td>
                  <td className="px-5 py-3 text-right font-mono">{formatMoney(Number(p.basePrice))}</td>
                  <td className="px-5 py-3 text-right font-mono">
                    <span className={Number(p.stockQty) === 0 ? 'text-danger' : 'text-text'}>
                      {p.stockQty}
                    </span>
                  </td>
                  <td className="px-5 py-3">
                    <span
                      className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ${
                        p.isActive ? 'bg-ok-light text-ok' : 'bg-border text-text-muted'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function NewProductForm({ businessId, onCreated }: { businessId: string; onCreated: () => void }) {
  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [basePrice, setBasePrice] = useState('');
  const [stockQty, setStockQty] = useState('0');
  const [description, setDescription] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      await api.post(`/businesses/${businessId}/products`, {
        name,
        sku: sku || undefined,
        basePrice: Number(basePrice),
        stockQty: Number(stockQty),
        description: description || undefined,
      });
      onCreated();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not create product');
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="card p-6 space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <label className="label" htmlFor="p-name">
            Name
          </label>
          <input
            id="p-name"
            className="input"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="p-sku">
            SKU (optional - auto-generated if left blank)
          </label>
          <input id="p-sku" className="input" value={sku} onChange={(e) => setSku(e.target.value)} />
        </div>
        <div>
          <label className="label" htmlFor="p-price">
            Price (GHS)
          </label>
          <input
            id="p-price"
            type="number"
            step="0.01"
            min="0"
            className="input"
            value={basePrice}
            onChange={(e) => setBasePrice(e.target.value)}
            required
          />
        </div>
        <div>
          <label className="label" htmlFor="p-stock">
            Stock quantity
          </label>
          <input
            id="p-stock"
            type="number"
            min="0"
            className="input"
            value={stockQty}
            onChange={(e) => setStockQty(e.target.value)}
          />
        </div>
      </div>
      <div>
        <label className="label" htmlFor="p-desc">
          Description (optional)
        </label>
        <textarea
          id="p-desc"
          className="input"
          rows={2}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>

      {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-3 py-2">{error}</div>}

      <button type="submit" className="btn-gold" disabled={isSubmitting}>
        {isSubmitting ? 'Saving…' : 'Save product'}
      </button>
    </form>
  );
}
