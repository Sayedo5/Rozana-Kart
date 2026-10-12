# Admin implementation and independent QA

Admin code is confined to `app/admin/` and `components/admin/`. It consumes the shared `lib/commerce/types.ts` contracts directly. No backend, shared types, package files, global styles, public pages, environment files, database bootstrap, commits or deployments were changed by this worker.

## Live local production build

Tested against the parent's server at `http://127.0.0.1:5341` with real authenticated APIs, not interception. The final combined run passed **58 checks and 19 admin mutations**, with **zero browser runtime errors and zero unexpected API failures**.

- All eight sections loaded without page overflow at 1440, 834 and 390 pixels. Phone product, order, coupon and return dialogs fit; drawer Escape closes and restores focus.
- Product draft creation, four variant combinations, draft editing, publication, live change review, stock adjustment, editable image paths, and return-to-draft persisted.
- Customer role was denied. Bank payment was recorded manually; unpaid bank shipment was disabled. Packing, tracking, shipping and delivery persisted.
- Return approval, one-time restocking and manual full refund persisted. COD cancellation restored stock. The completed run reconciled its QA product to 18 units.
- Coupon create/edit/deactivate and settings updates persisted. Temporary store name and bank instructions were restored.
- FX returned HTTP 200. The reference panel links to https://www.exchangerate-api.com and does not change PKR pricing.
- Backup and products/orders/customers/audit CSV download controls returned HTTP 200. Backup JSON excluded password hashes and sessions.
- Reduced motion, sign-out and anonymous `/account/login?next=/admin` redirect passed.

Only labelled local QA products/accounts/orders/returns/coupons/audit records were created. Products were left as drafts and completed test coupons inactive. These are retained relational records because there are no supported destructive cleanup APIs. An earlier interrupted harness run also left an unpaid QA order associated with product `e721e748-9d1f-4bd2-997e-e397a37ae91e`; an extra cleanup sign-in encountered the expected HTTP 429 login guard. It can be cancelled normally through Orders after the guard window expires. No authentication throttle or database records were reset to bypass that guard.

Cash on delivery and bank transfer are manual workflows. Payment/refund QA references represent local test records; no live gateway or actual transfer was exercised. This is local SQLite verification, not cloud PostgreSQL or deployed-production proof.

Private redacted screenshots and the final report are in the system temporary `rozana-admin-live-qa` directory. No private customer screenshots were copied into public assets or portfolio files.

## Fixture and static checks

The independent fixture run passed **47 checks, 13 simulated mutations and two download controls**, covering error/retry states, an inventory conflict visible inside the dialog, unavailable FX, role/anonymous guards and mobile dialogs. Fixture results are separate from the live database evidence.

Project TypeScript checking and scoped admin ESLint passed. No `any` types were introduced; `git diff --check` passed.

Run live QA only on a parent-authorized disposable local database:

```powershell
node components/admin/verify-admin-live.mjs http://127.0.0.1:5341
```

Existing owner credentials are read internally from the private ignored local owner file and never printed. The script does not seed, migrate, bootstrap, reset credentials or read `.env`.

For explicit fixture UI checks:

```powershell
node --import tsx components/admin/verify-admin.mjs http://127.0.0.1:5341
```

## Parent integration

No shared API contract changes are required. The earlier same-origin HTTP 403 was resolved by the parent setting runtime `APP_ORIGIN` to the actual browser origin.

The live build still renders the public Header and Footer around `/admin`. Please exclude them for admin in the parent-owned shared shell/layout. The admin already supplies its own navigation, role-aware topbar and mobile drawer. This remaining integration change is outside this worker's file ownership.

Owned files: `app/admin/page.tsx`, `app/admin/loading.tsx`; `components/admin/admin-app.tsx`, `admin-context.tsx`, `api.ts`, `ui.tsx`, `overview.tsx`, `products.tsx`, `orders.tsx`, `records.tsx`, `operations.tsx`, `settings.tsx`, `admin.module.css`, both verification scripts, and this report.
