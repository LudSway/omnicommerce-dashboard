'use client';

import { useEffect, useState, Fragment, FormEvent } from 'react';
import { useAuth } from '@/lib/auth-context';
import { api, ApiError } from '@/lib/api';
import { Order, OrderStatus, Payment, PaymentMethod } from '@/lib/types';
import { PageHeader } from '@/components/page-header';
import { StatusChip } from '@/components/status-chip';
import { PaymentTimingBadge } from '@/components/payment-badge';

const PAYMENT_METHODS: PaymentMethod[] = ['MOBILE_MONEY', 'BANK_TRANSFER', 'CASH', 'CARD'];

const ALL_STATUSES: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'AWAITING_PAYMENT',
  'PAID',
  'PROCESSING',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'REFUNDED',
];

function formatMoney(amount: number) {
  return new Intl.NumberFormat('en-GH', { style: 'currency', currency: 'GHS', maximumFractionDigits: 2 }).format(
    amount,
  );
}

export default function OrdersPage() {
  const { businessId } = useAuth();
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [filter, setFilter] = useState<OrderStatus | 'ALL'>('ALL');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  function load() {
    if (!businessId) return;
    const query = filter === 'ALL' ? '' : `?status=${filter}`;
    api
      .get<Order[]>(`/businesses/${businessId}/orders${query}`)
      .then(setOrders)
      .catch((err) => setError(err instanceof ApiError ? err.message : 'Failed to load orders'));
  }

  useEffect(load, [businessId, filter]);

  async function updateStatus(orderId: string, status: OrderStatus) {
    if (!businessId) return;
    setUpdatingId(orderId);
    setError(null);
    try {
      await api.patch(`/businesses/${businessId}/orders/${orderId}/status`, { status });
      load();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update status');
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <>
      <PageHeader
        title="Orders"
        subtitle="Every order across your storefront and staff-entered sales"
        action={
          <select
            className="input w-auto text-sm"
            value={filter}
            onChange={(e) => setFilter(e.target.value as OrderStatus | 'ALL')}
          >
            <option value="ALL">All statuses</option>
            {ALL_STATUSES.map((s) => (
              <option key={s} value={s}>
                {s.replace(/_/g, ' ')}
              </option>
            ))}
          </select>
        }
      />

      <div className="p-8">
        {error && (
          <div className="rounded-sm bg-danger-light text-danger text-sm px-4 py-3 mb-4">{error}</div>
        )}

        <div className="card overflow-hidden">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-text-muted border-b border-border">
                <th className="px-5 py-3 font-medium">Order</th>
                <th className="px-5 py-3 font-medium">Status</th>
                <th className="px-5 py-3 font-medium">Payment</th>
                <th className="px-5 py-3 font-medium text-right">Total</th>
                <th className="px-5 py-3 font-medium">Advance to</th>
              </tr>
            </thead>
            <tbody>
              {orders === null && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                    Loading…
                  </td>
                </tr>
              )}
              {orders?.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-8 text-center text-text-muted">
                    No orders match this filter.
                  </td>
                </tr>
              )}
              {orders?.map((order) => (
                <Fragment key={order.id}>
                  <tr
                    className="border-b border-border last:border-0 hover:bg-paper/60 cursor-pointer"
                    onClick={() => setExpandedId(expandedId === order.id ? null : order.id)}
                  >
                    <td className="px-5 py-3 font-mono text-xs text-text">{order.orderNumber}</td>
                    <td className="px-5 py-3">
                      <StatusChip status={order.status} />
                    </td>
                    <td className="px-5 py-3">
                      <PaymentTimingBadge timing={order.paymentTiming} />
                    </td>
                    <td className="px-5 py-3 text-right font-mono">{formatMoney(Number(order.total))}</td>
                    <td className="px-5 py-3" onClick={(e) => e.stopPropagation()}>
                      <select
                        className="input w-auto text-xs py-1"
                        value=""
                        disabled={updatingId === order.id}
                        onChange={(e) => {
                          if (e.target.value) updateStatus(order.id, e.target.value as OrderStatus);
                        }}
                      >
                        <option value="">
                          {updatingId === order.id ? 'Updating…' : 'Change status'}
                        </option>
                        {ALL_STATUSES.filter((s) => s !== order.status).map((s) => (
                          <option key={s} value={s}>
                            {s.replace(/_/g, ' ')}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                  {expandedId === order.id && (
                    <tr className="bg-paper/60 border-b border-border">
                      <td colSpan={5} className="px-5 py-4">
                        <div className="grid grid-cols-3 gap-6 text-xs">
                          <div>
                            <p className="text-text-muted uppercase tracking-wide font-medium mb-2">
                              Line items
                            </p>
                            <div className="space-y-1">
                              {order.items.map((item) => (
                                <div key={item.id} className="flex justify-between font-mono">
                                  <span className="text-text-muted">
                                    {item.quantity} × {item.product?.name ?? item.productId.slice(0, 8) + '…'}
                                  </span>
                                  <span>{formatMoney(Number(item.lineTotal))}</span>
                                </div>
                              ))}
                            </div>
                          </div>
                          <div>
                            <p className="text-text-muted uppercase tracking-wide font-medium mb-2">
                              Delivery
                            </p>
                            <p className="text-text">{order.deliveryAddress || '—'}</p>
                            {order.notes && <p className="text-text-muted mt-1">{order.notes}</p>}
                          </div>
                          <PaymentsPanel order={order} businessId={businessId!} onChange={load} />
                        </div>
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function PaymentsPanel({
  order,
  businessId,
  onChange,
}: {
  order: Order;
  businessId: string;
  onChange: () => void;
}) {
  const [method, setMethod] = useState<PaymentMethod>('MOBILE_MONEY');
  const [amount, setAmount] = useState('');
  const [reference, setReference] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const payments: Payment[] = order.payments ?? [];
  const paid = payments.filter((p) => p.status === 'PAID').reduce((sum, p) => sum + Number(p.amount), 0);
  const remaining = Math.max(0, Number(order.total) - paid);

  async function recordPayment(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy(true);
    try {
      await api.post(`/businesses/${businessId}/orders/${order.id}/payments`, {
        method,
        amount: Number(amount),
        transactionRef: reference || undefined,
      });
      setAmount('');
      setReference('');
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not record payment');
    } finally {
      setBusy(false);
    }
  }

  async function refund(paymentId: string) {
    setError(null);
    setBusy(true);
    try {
      await api.post(`/businesses/${businessId}/orders/${order.id}/payments/${paymentId}/refund`);
      onChange();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not refund payment');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div onClick={(e) => e.stopPropagation()}>
      <p className="text-text-muted uppercase tracking-wide font-medium mb-2">Payments</p>

      <div className="flex justify-between font-mono mb-2">
        <span className="text-text-muted">Paid so far</span>
        <span className={remaining === 0 ? 'text-ok' : 'text-text'}>{formatMoney(paid)}</span>
      </div>
      {remaining > 0 && (
        <div className="flex justify-between font-mono mb-3 text-danger">
          <span>Remaining</span>
          <span>{formatMoney(remaining)}</span>
        </div>
      )}

      {payments.length > 0 && (
        <div className="space-y-1 mb-3">
          {payments.map((p) => (
            <div key={p.id} className="flex items-center justify-between">
              <span className="font-mono text-text-muted">
                {p.method.replace('_', ' ')} · {formatMoney(Number(p.amount))}
              </span>
              <span className="flex items-center gap-2">
                <span
                  className={`text-[10px] uppercase font-medium px-1.5 py-0.5 rounded-sm ${
                    p.status === 'PAID'
                      ? 'bg-ok-light text-ok'
                      : p.status === 'REFUNDED'
                        ? 'bg-danger-light text-danger'
                        : 'bg-border text-text-muted'
                  }`}
                >
                  {p.status}
                </span>
                {p.status === 'PAID' && (
                  <button
                    className="text-text-faint hover:text-danger underline"
                    disabled={busy}
                    onClick={() => refund(p.id)}
                  >
                    Refund
                  </button>
                )}
              </span>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={recordPayment} className="space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <select
            className="input text-xs py-1"
            value={method}
            onChange={(e) => setMethod(e.target.value as PaymentMethod)}
          >
            {PAYMENT_METHODS.map((m) => (
              <option key={m} value={m}>
                {m.replace('_', ' ')}
              </option>
            ))}
          </select>
          <input
            className="input text-xs py-1"
            type="number"
            step="0.01"
            min="0.01"
            placeholder="Amount"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
        </div>
        <input
          className="input text-xs py-1"
          placeholder="Reference (optional)"
          value={reference}
          onChange={(e) => setReference(e.target.value)}
        />
        {error && <p className="text-danger">{error}</p>}
        <button type="submit" className="btn-gold text-xs py-1.5 w-full" disabled={busy}>
          {busy ? 'Recording…' : 'Record payment'}
        </button>
      </form>
    </div>
  );
}
