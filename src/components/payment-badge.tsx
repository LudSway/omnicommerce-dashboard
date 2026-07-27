import { PaymentTiming } from '@/lib/types';

export function PaymentTimingBadge({ timing }: { timing: PaymentTiming }) {
  const isPrepaid = timing === 'PREPAID';
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm px-2 py-0.5 text-xs font-medium ${
        isPrepaid ? 'bg-info-light text-info' : 'bg-ok-light text-ok'
      }`}
    >
      {isPrepaid ? (
        // lock icon - pay before fulfillment
        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>
      ) : (
        // truck icon - pay on delivery
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
          <path d="M3 7h11v9H3z" />
          <path d="M14 10h4l3 3v3h-7z" />
          <circle cx="7" cy="18" r="1.5" />
          <circle cx="17" cy="18" r="1.5" />
        </svg>
      )}
      {isPrepaid ? 'Prepaid' : 'Pay on delivery'}
    </span>
  );
}
