'use client';

import { ReactNode, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/lib/auth-context';

const NAV = [
  { href: '/', label: 'Overview', icon: 'grid' },
  { href: '/inbox', label: 'Inbox', icon: 'chat' },
  { href: '/orders', label: 'Orders', icon: 'receipt' },
  { href: '/products', label: 'Products', icon: 'box' },
  { href: '/customers', label: 'Customers', icon: 'users' },
  { href: '/notifications', label: 'Notifications', icon: 'chat' },
  { href: '/settings', label: 'Settings', icon: 'gear' },
  { href: '/verification', label: 'Verification', icon: 'gear' },
] as const;

function Icon({ name }: { name: string }) {
  const common = { width: 17, height: 17, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 2 };
  switch (name) {
    case 'grid':
      return (
        <svg {...common}>
          <rect x="3" y="3" width="7" height="7" rx="1" />
          <rect x="14" y="3" width="7" height="7" rx="1" />
          <rect x="3" y="14" width="7" height="7" rx="1" />
          <rect x="14" y="14" width="7" height="7" rx="1" />
        </svg>
      );
    case 'receipt':
      return (
        <svg {...common}>
          <path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" />
          <path d="M9 8h6M9 12h6" />
        </svg>
      );
    case 'box':
      return (
        <svg {...common}>
          <path d="M21 8l-9-5-9 5 9 5 9-5z" />
          <path d="M3 8v8l9 5 9-5V8" />
          <path d="M12 13v8" />
        </svg>
      );
    case 'users':
      return (
        <svg {...common}>
          <circle cx="9" cy="8" r="3.5" />
          <path d="M2 20c0-3.5 3-6 7-6s7 2.5 7 6" />
          <path d="M17 8.5a3.5 3.5 0 1 1 0-7" />
          <path d="M22 20c0-2.8-1.8-5-4.5-5.7" />
        </svg>
      );
    case 'chat':
      return (
        <svg {...common}>
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
      );
    case 'gear':
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="3" />
          <path d="M12 2v3M12 19v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M2 12h3M19 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1" />
        </svg>
      );
    default:
      return null;
  }
}

export default function DashboardLayout({ children }: { children: ReactNode }) {
  const { businessId, staff, isReady, logout } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (isReady && !businessId) router.replace('/login');
  }, [isReady, businessId, router]);

  if (!isReady) {
    return <div className="min-h-screen bg-paper" />;
  }

  if (!businessId) return null; // redirect effect will fire

  return (
    <div className="min-h-screen flex bg-paper">
      <aside className="w-60 shrink-0 bg-ink text-white flex flex-col">
        <div className="px-5 py-5 flex items-center gap-2 border-b border-ink-border">
          <div className="w-7 h-7 rounded-sm bg-gold flex items-center justify-center shrink-0">
            <span className="font-display font-bold text-ink text-xs">O</span>
          </div>
          <span className="font-display font-semibold text-sm">OmniCommerce</span>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-0.5">
          {NAV.map((item) => {
            const active = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-2.5 px-3 py-2 rounded-sm text-sm font-medium transition-colors ${
                  active ? 'bg-gold text-ink' : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
              >
                <Icon name={item.icon} />
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="px-3 py-4 border-t border-ink-border">
          <div className="px-3 mb-2">
            <p className="text-sm font-medium truncate">{staff?.name}</p>
            <p className="text-xs text-white/40 truncate">{staff?.role.replace('_', ' ').toLowerCase()}</p>
          </div>
          <button
            onClick={logout}
            className="w-full text-left px-3 py-2 rounded-sm text-sm text-white/60 hover:text-white hover:bg-white/5 transition-colors"
          >
            Sign out
          </button>
        </div>
      </aside>

      <main className="flex-1 min-w-0">{children}</main>
    </div>
  );
}
