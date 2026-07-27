# OmniCommerce Dashboard

The staff-facing web dashboard for OmniCommerce — Next.js 14 (App Router) + TypeScript + Tailwind CSS.

## Design system

- **Palette**: deep ink-navy sidebar (`#14161F`), warm off-white canvas (`#FAFAF8`), kente-gold accent (`#C8961E`) used sparingly for primary actions and active states. Semantic colors for order/payment status (ok/warn/danger/info).
- **Type**: Space Grotesk for headings, Inter for body/UI text, IBM Plex Mono for order numbers, SKUs, and money figures — deliberately picked over the generic AI-default cream+serif+terracotta combo.
- **Signature element**: the order status chip on the Orders page renders the fulfillment pipeline as a dot-progress bar (`●●●○○○○○ 3/8`) instead of a plain badge, so status *is* progress, not just a label.

## Requirements

- Node.js 18+
- The OmniCommerce backend running (see the backend README) and reachable — defaults to `http://localhost:3000/api/v1`

## Setup

```bash
npm install
cp .env.local.example .env.local   # adjust NEXT_PUBLIC_API_URL if your backend isn't on localhost:3000
npm run dev
```

Visit http://localhost:3001 (or whatever port Next prints — 3000 is likely taken by the backend).

## Signing in

The dashboard expects a **business ID** (not slug), staff **email**, and **password** on the login screen. Get your business ID from the response when you created the business via the API, or from `GET /api/v1/businesses`.

The very first staff account for a business is created without a token (the bootstrap step) by calling:

```
POST /api/v1/businesses/:businessId/auth/register
{ "name": "...", "email": "...", "password": "..." }
```

That account automatically becomes `OWNER`. Every account after that must be added from the dashboard's Settings page (or the same endpoint with a valid owner/admin token) — there's no public sign-up form, by design, since this is an internal staff tool.

## Pages

| Route | What it does |
|---|---|
| `/login` | Business ID + email/password sign-in |
| `/` | Overview — order counts, revenue, recent orders |
| `/orders` | Full order list, filter by status, expand for line items, advance status |
| `/products` | Product catalog, add new products |
| `/customers` | Customer list, search, add new customers |
| `/settings` | Payment timing policy (prepaid/COD/customer's choice), add staff members |

## Notes

- Auth token + business ID are stored in `localStorage` (`omnicommerce_token`, `omnicommerce_business_id`, `omnicommerce_staff`) and rehydrated on page load — a refresh won't log you out.
- Every dashboard route is client-rendered behind `(dashboard)/layout.tsx`, which redirects to `/login` if there's no active session.
- Role-gating: only `OWNER`/`ADMINISTRATOR` can change the payment policy or add staff — the buttons are disabled (not hidden) for other roles, with an explanation, so staff understand why rather than wondering where the control went.
