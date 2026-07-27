import { OrderStatus } from '@/lib/types';

const FLOW: OrderStatus[] = [
  'NEW',
  'CONFIRMED',
  'AWAITING_PAYMENT',
  'PAID',
  'PROCESSING',
  'READY',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
];

const TERMINAL: Record<string, { label: string; className: string }> = {
  CANCELLED: { label: 'Cancelled', className: 'bg-danger-light text-danger' },
  REFUNDED: { label: 'Refunded', className: 'bg-danger-light text-danger' },
};

const LABELS: Record<OrderStatus, string> = {
  NEW: 'New',
  CONFIRMED: 'Confirmed',
  AWAITING_PAYMENT: 'Awaiting payment',
  PAID: 'Paid',
  PROCESSING: 'Processing',
  READY: 'Ready',
  OUT_FOR_DELIVERY: 'Out for delivery',
  DELIVERED: 'Delivered',
  CANCELLED: 'Cancelled',
  REFUNDED: 'Refunded',
};

export function StatusChip({ status }: { status: OrderStatus }) {
  if (TERMINAL[status]) {
    const t = TERMINAL[status];
    return (
      <span className={`inline-flex items-center rounded-sm px-2 py-0.5 text-xs font-medium ${t.className}`}>
        {t.label}
      </span>
    );
  }

  const stepIndex = FLOW.indexOf(status);
  const total = FLOW.length;

  return (
    <span className="inline-flex items-center gap-1.5" title={LABELS[status]}>
      <span className="flex items-center gap-[3px]">
        {FLOW.map((step, i) => (
          <span
            key={step}
            className={`h-1.5 rounded-full transition-all ${
              i <= stepIndex ? 'bg-gold w-3' : 'bg-border w-1.5'
            }`}
          />
        ))}
      </span>
      <span className="text-xs font-medium text-text-muted whitespace-nowrap">
        {LABELS[status]}
        <span className="text-text-faint font-mono ml-1">
          {stepIndex + 1}/{total}
        </span>
      </span>
    </span>
  );
}
