# Rozana Kart verification handover

Recorded on **11 October 2026 (Asia/Karachi)** for `D:\Project\Rozana-Kart`.

The implemented storefront, customer account, admin and SQLite backend have passed the local checks below. The application runs from a completed Next.js production build at **http://127.0.0.1:5341**, with runtime `APP_ORIGIN=http://127.0.0.1:5341`. This is a local production-mode server using sample inventory and QA records; it is not a public deployment or evidence of real commercial transactions.

## Confirmed results and evidence

| Verification | Result | Evidence and scope |
| --- | --- | --- |
| Backend | **PASS — 25/25 tests** | `tests/backend.test.ts`; executed and independently confirmed during implementation. Real isolated SQLite files, not a mock database. |
| Storefront browser flow | **PASS — 39 checks; 0 recorded browser exceptions** | `.browser-evidence/storefront-report.json`, recorded at `2026-10-10T21:13:58.555Z`, against port 5341. Actual browser and authenticated local APIs. |
| Customer account browser QA | **PASS at 390 / 768 / 1440 px** | Customer worker completion report: registration, login/logout, wishlist, addresses, orders, invoices, cancellation, permissions and navigation. |
| Delivered customer review/return | **PASS — final 7/7 checks; 0 runtime errors** | Customer worker's later completion report supersedes its earlier pending-fixture result. Used a fresh local QA fixture after the server restart. |
| Admin live browser QA | **PASS — 58 checks and 19 mutations** | `components/admin/QA.md`; actual authenticated local APIs/SQLite at 1440 / 834 / 390 px, with 0 browser runtime errors and 0 unexpected API failures. |
| Admin fixture QA | **PASS — 47 checks, 13 simulated mutations and 2 download controls** | Separate fixture run in `components/admin/QA.md`; useful for error/conflict states, but not live persistence evidence. |
| Final production build | **PASS — parent-completed build** | Parent's final `npm.cmd run build` completed successfully; current `.next/BUILD_ID` was written at 02:22:21 PKT on 11 October. |
| Lint and TypeScript | **PASS — recorded implementation/final integration checks** | Scoped worker lint/typecheck checks and the parent's final `npm.cmd run lint` / `npm.cmd run typecheck` passed. Not rerun for this documentation-only edit. |
| Database check | **PASS — rerun for this handover** | `npm.cmd run db:check` exited 0: SQLite, schema version 1, integrity and foreign-key checks passed. |
| Server artifact tracing | **PASS — rerun after the final build** | `npm.cmd run db:verify-trace` exited 0: **36 server traces, 6,712 references**, plus standalone filenames, contain no runtime database, environment or owner credential files. |
| Running server health | **PASS — read-only handover request** | GET `/api/health` at port 5341 returned `{ "status": "ok", "driver": "sqlite", "schemaVersion": 1 }`. |
| Exchange-rate integration | **PASS — actual HTTP 200, validated USD/PKR response** | `.browser-evidence/live-api-report.json` records a cached valid response. The backend also completed a live fixed-provider request using an isolated in-memory database. |
| Final responsive sweep | **PASS — 50 route/viewport combinations** | `scripts/check-responsive.mjs http://127.0.0.1:5341` passed home, category, product, cart, checkout, search, delivery help and 404 layouts at 320, 390, 834, 1440 and 1920 CSS pixels. This checks document overflow, not full accessibility or physical devices. |
| Final portfolio captures | **PASS — 6 actual screens** | Desktop storefront, tablet/phone catalogue, collection, product and authenticated Published-products admin. All visible images loaded; no document overflow. These captures follow the final build and include the corrected mobile logo and separate admin frame. |

These are overlapping suites; their counts must not be added and presented as a count of distinct scenarios. Recorded browser suites span the implementation builds. The parent completed a subsequent final build, and the final customer review/return checks ran after its restart. This handover reran database, artifact and health checks; it did not repeat every browser mutation against the final build.

Ignored `.browser-evidence` files are local evidence and may be absent from a clean clone. Private admin screenshots/reports were retained in the QA worker's temporary directory. Customer QA did not publish private screenshots or credentials. See [admin QA](../components/admin/QA.md), [database/API documentation](DATABASE.md), and [merchant handover](HANDOVER.md).

## What the checks establish

### Backend persistence and security

The 25-test suite covers close/reopen persistence, foreign keys, reseeding without overwriting stock, salted scrypt password hashing, email normalization, SHA-only opaque sessions, expiry/logout, sanitized auth responses, cookie attributes, customer/admin access restrictions, account isolation, same-origin enforcement, bounded JSON bodies, strict request validation and persisted rate guards.

Checkout tests cover authoritative PKR pricing, invalid variants/quantities, rejected price tampering, shared quote/order calculation, quotes without stock/coupon consumption, immutable order snapshots, coupon activation/date/minimum/cap/global/per-account limits, and account-scoped idempotency. Separate OS processes execute order route handlers against the same disposable SQLite file to verify no overselling and no duplicate reservation/redemption. These process tests use Request/Response route handlers; the browser suites supply the separate live HTTP evidence.

An injected persistence failure after reservation verifies rollback of stock, coupon usage and order rows. Lifecycle tests cover valid fulfilment transitions, tracking, bank-payment eligibility, cancellation/restocking once before shipment, delivered-only returns, one-time decisions/restocking/refunds, and delivered-owner verified reviews with duplicate rejection. Public catalogue projections exclude supplier/acquisition fields. Tests also verify formula-safe CSV, escaped printable invoices, operational exports excluding auth secrets, validated/persisted 24-hour FX caching with graceful failure, explicit owner setup and refusal of SQLite on Vercel.

### Storefront and customer browser workflows

The 39-check report covers home/category layouts at 390, 768 and 1440 px, real-catalogue search, product variant selection, cart, account-required checkout, cart preservation through registration, admin denial for a customer, coupons, authoritative order persistence and reload, anonymous order denial, fulfilment/payment/return/refund flows, drawer keyboard focus/Escape, and safe handling of invalid local cart data.

Earlier customer browser QA separately confirms wishlist add/remove persistence and photos, saved-address addition, order status/totals/details and filtering, invoice access, confirmed cancellation, unknown orders/confirmations, account isolation, and navigation without stale order data at 390, 768 and 1440 px.

The later **7/7** customer result confirms a review submitted through the customer UI with `verifiedPurchase: true`, duplicate review rejection with 409, and a return submitted through the UI whose Requested status survives reload in account/order views at all three widths. Eligibility/permission checks received their expected 400/401/403/409 responses. Earlier return/review tests were pending a delivered fixture; they are resolved by this final run.

### Admin browser workflows

Live admin QA confirms all eight sections, responsive dialogs/drawer focus, draft product creation/editing and publication, four stock combinations, inventory adjustment, manual payment recording, bank shipment eligibility, packing/tracking/shipping/delivery, COD cancellation with stock restoration, return approval/restock/manual refund, coupon create/edit/deactivation, settings persistence/restoration, FX attribution and PKR-price preservation, and backup/CSV downloads.

The admin QA report's earlier shared storefront header/footer note was subsequently addressed in the parent's `StoreFrame`/layout integration. Current source excludes those elements on `/admin`, and the final parent build passed. This source/build confirmation is separate from the recorded 58-check live run.

QA left labelled local accounts, orders, returns, audit records, draft products and inactive coupons. The admin report also identifies an unpaid order from an interrupted run and an expected 429 login throttle. Normal admin cancellation after the guard window is the supported follow-up; no guard or database state was reset to bypass it. These records are sample QA data and must not become merchant production data. This handover did not run cleanup, setup or new order/account/admin mutations.

## Runtime origin and artifact requirements

Keep **`APP_ORIGIN` explicitly set to the exact browser-facing origin**, including scheme, host and port, when Next's internal request URL differs. At this server, the browser uses `127.0.0.1:5341` while Next can internally use `localhost`. Leaving that mismatch unconfigured causes correct same-origin writes to return 403. Use the merchant's actual HTTPS origin for a future deployment; do not remove the CSRF check.

The parent confirms `.env` was untouched. This handover edited only this document and did not read/print credentials or modify `.env`. Owner credentials and local database state remain ignored and excluded from server artifacts. The trace checker verifies filenames/references, not a comprehensive secret scan or penetration test. An operational JSON export excludes password hashes/sessions but still contains private customer/business data; it is unencrypted and is not an auth-complete recovery backup. Backup restoration has not been demonstrated.

## Dependency audit at handover

- **Production dependency audit: 0 findings**, as recorded by the parent (`npm audit --omit=dev`). This is an audit snapshot, not a guarantee that the application has no vulnerabilities.
- **Full audit: 5 high-severity package findings; 0 critical**, confirmed in `.browser-evidence/npm-audit-all.json`. They belong to the development lint chain: `eslint-config-next` → `@next/eslint-plugin-next` → `fast-glob` → `micromatch` → `braces`.
- The full audit remains an acknowledged development-tooling issue. No forced fix or downgrade to the suggested older lint configuration was performed. Dependencies should be reassessed for a compatible upstream fix; production-only audit results do not erase the full-audit findings.

## Not integrated or not verified

| Capability | Handover status |
| --- | --- |
| Cloud PostgreSQL / Neon | Adapter and dependencies exist; no cloud database connected. PostgreSQL setup/migrations, concurrent checkout, rollback, TLS, backup and restore remain **UNVERIFIED** against a live authorized database. SQLite results do not prove them. |
| Public hosting / deployment | **UNVERIFIED / not deployed by this work.** Local `next start` does not prove a public domain, HTTPS, hosting persistence or deployed auth/CSRF behavior. Vercel requires an explicitly configured PostgreSQL driver; local SQLite is refused there. |
| Live payments / refunds | **Not integrated.** COD and bank transfer are manual bookkeeping workflows. QA payment/refund references did not charge cards, transfer money, issue payouts or contact a gateway. |
| Email / SMS / mailbox delivery | **Not integrated or delivery-verified.** No receipt mailer, SMTP/provider delivery, email verification or SMS service is connected. |
| Self-service password reset | **Not integrated.** No password-reset token/mail/recovery flow was exercised. |
| Courier tracking / signed order webhooks | **Not integrated.** Tracking is manually entered; no courier status API or signed delivery outbox is claimed. |
| Real merchant inventory/customers | Sample photographic catalogue and local QA records only. Actual merchandise, stock, merchant bank/support details, fulfilment and policies need merchant confirmation before real sales. |
| Broader quality/security coverage | No full accessibility certification, cross-browser/device certification, load/stress test, penetration test or disaster-recovery drill is claimed. Passing recorded widths and keyboard checks is limited to the tested cases. |

## Rechecking

Run from the repository with Node 24.13+ and the intended **local** database configuration:

```powershell
npm.cmd run db:check
npm.cmd run db:verify-trace
npm.cmd run backend:test
npm.cmd run lint
npm.cmd run typecheck
```

`db:verify-trace` requires a completed build. Backend tests use disposable SQLite databases. Browser/admin verification scripts create persistent QA records: rerun them only against an authorized disposable local environment, not a merchant database. Read [DATABASE.md](DATABASE.md) for explicit setup/origin configuration and [HANDOVER.md](HANDOVER.md) for merchant preparation.
