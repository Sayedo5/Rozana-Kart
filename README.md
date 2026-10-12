# Rozana Kart

A Pakistan-focused full-stack fashion store built with Next.js 16, React 19, TypeScript, Tailwind CSS 4 and Framer Motion. Prices, order snapshots and payment records use whole PKR. The original navy/teal Rozana identity is retained.

## Run locally (PowerShell, Node 24.13+)

```powershell
Set-Location D:\Project\Rozana-Kart
npm.cmd install
npm.cmd run db:setup
$env:APP_ORIGIN='http://127.0.0.1:5341'
npm.cmd run dev -- --hostname 127.0.0.1 --port 5341
```

Setup inserts missing sample products without overwriting stock or existing edits. It creates a development owner only when no admin exists. Open `.app-data/local-owner.json` privately for the generated local sign-in details; this ignored file must never be committed, shared in screenshots or deployed. Sign in through `/account/login`, then open `/admin`. Registration always creates a customer, never an administrator.

For a production build on a persistent local Node host:

```powershell
npm.cmd run build
$env:APP_ORIGIN='http://127.0.0.1:5341'
npm.cmd run start -- --hostname 127.0.0.1 --port 5341
```

The browser URL and APP_ORIGIN must match exactly. All real environment files are preserved. `.env.example` documents optional merchant configuration; do not copy it over an existing file blindly.

## Customer application

- Six catalog departments; database-backed search, sort and product variants.
- Real photographic references with local optimized WebP assets, responsive cards and full-image product galleries.
- Customer registration, salted scrypt passwords, opaque HTTP-only sessions and logout.
- Saved wishlist and delivery addresses scoped to each customer.
- Validated local cart, database-authoritative checkout quotes and coupon eligibility.
- Transactional order creation, inventory reservation, immutable PKR snapshots and idempotent retries.
- Order history, status, printable invoices, cancellation, returns and verified delivered-purchase reviews.
- COD and owner-configured bank transfer. Payments and refunds are recorded manually; no card processing is claimed.

## Store admin

Overview, product create/edit/draft/publish, product photos, per-size/colour stock adjustments, low-stock inventory, order fulfilment, dispatch references, manual payment records, coupons, customer records, return decisions, restocking, manual refunds, public support settings, audit logs, CSV export and a sensitive operational backup export. Access is enforced on the server.

A real USD/PKR exchange-rate integration is available in admin settings. It uses a validated REST response, a 24-hour persistent cache and an error state. Store prices remain PKR and are not silently converted. Provider attribution: [ExchangeRate-API](https://www.exchangerate-api.com).

## Data and deployment

Local persistence is a real relational SQLite database in `.app-data/commerce.sqlite`. A PostgreSQL adapter is provided for a separate Neon database; it is not connected or live-tested in this workspace. SQLite is refused on Vercel to prevent ephemeral data loss. Do not use the portfolio's database or copy its credentials.

Read [database/API/security documentation](docs/DATABASE.md) and [merchant handover](docs/HANDOVER.md) before launching. No production deployment was performed.

## Verification

```powershell
npm.cmd run typecheck
npm.cmd run lint
npm.cmd run backend:test
npm.cmd run build
npm.cmd run db:check
npm.cmd run db:verify-trace
npm.cmd run test:browser -- http://127.0.0.1:5341
```

Browser testing runs against a local server only, creates clearly fictional QA accounts/orders, and exercises actual APIs. It does not contact real customers or a payment gateway. Evidence is kept in ignored `.browser-evidence`.

## Photography and sample inventory

All product/collection photos are real Unsplash photographs, not AI-generated merchandise. Sources and license notes are in `public/photo-credits.json`. Inventory, prices and product specifications are sample data for demonstration and must be replaced/reviewed against the merchant's real stock before trading. Visible brand marks in illustrative photos do not imply an affiliation or a supply agreement. License: [Unsplash](https://unsplash.com/license).
