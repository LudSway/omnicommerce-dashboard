'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Order } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { StatusChip } from '@/components/status-chip';
import { PaymentTimingBadge } from '@/components/payment-badge';

function formatMoney(amount: number, currency = 'GHS') {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency, maximumFractionDigits: 2 }).format(
    amount,
  );
}

export default function OverviewPage() {
  const { businessId } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!businessId) return;
    api
      .get<Order[]>(`/businesses/${businessId}/orders`)
      .then(setOrders)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load orders'));
  }, [businessId]);

  const stats = useMemo(() => {
    if (!orders) return null;
    const pending = orders.filter((o) => !['DELIVERED', 'CANCELLED', 'REFUNDED'].includes(o.status)).length;
    const revenue = orders
      .filter((o) => ['PAID', 'DELIVERED'].includes(o.status))
      .reduce((sum, o) => sum + Number(o.total), 0);
    const codCount = orders.filter((o) => o.paymentTiming === 'CASH_ON_DELIVERY').length;
    return { total: orders.length, pending, revenue, codCount };
  }, [orders]);

  return (
    <>
      <PageHeader title="Overview" subtitle="What's moving across your store right now" />

      <div className="p-8 space-y-6">
        {error && <div className="rounded-sm bg-danger-light text-danger text-sm px-4 py-3">{error}</div>}

        <div className="grid grid-cols-4 gap-4">
          <StatCard label="Total orders" value={stats ? String(stats.total) : '—'} />
          <StatCard label="In progress" value={stats ? String(stats.pending) : '—'} accent="warn" />
          <StatCard
            label="Revenue (paid + delivered)"
            value={stats ? formatMoney(stats.revenue) : '—'}
            accent="ok"
          />
          <StatCard label="Pay-on-delivery orders" value={stats ? String(stats.codCount) : '—'} />
        </div>

        <div className="card">
          <div className="px-5 py-4 border-b border-border flex items-center justify-between">
            <h2 className="font-display font-semibold text-text">Recent orders</h2>
            <Link href="/orders" className="text-sm text-gold-dark font-medium hover:underline">
              View all
            </Link>
          </div>
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-muted border-b border-border">
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
              </tr>
            </thead>
            <tbody>
              {orders === null && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    Loading…
                  </td>
                </tr>
              )}
              {orders?.length === 0 && (
                <tr>
                  <td colSpan={4} className="px-5 py-8 text-center text-text-muted">
                    No orders yet. They'll show up here the moment your first customer checks out.
                  </td>
                </tr>
              )}
              {orders?.slice(0, 8).map((order) => (
                <tr key={order.id} className="border-b border-border last:border-0">
                  <td className="px-5 py-3 font-mono text-xs text-text">{order.orderNumber}</td>
                  <td className="px-5 py-3">
                    <StatusChip status={order.status} />
                  </td>
                  <td className="px-5 py-3">
                    <PaymentTimingBadge timing={order.paymentTiming} />
                  </td>
                  <td className="px-5 py-3 text-right font-mono">{formatMoney(Number(order.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function StatCard({
  label,
  value,
  accent,
}: {
  label: string;
  value: string;
  accent?: 'ok' | 'warn';
}) {
  return (
    <div className="card p-5">
      <p className="text-xs uppercase tracking-wide text-text-muted font-medium mb-2">{label}</p>
      <p
        className={`font-display font-semibold text-2xl ${
          accent === 'ok' ? 'text-ok' : accent === 'warn' ? 'text-warn' : 'text-text'
        }`}
      >
        {value}
      </p>
    </div>
  );
}
