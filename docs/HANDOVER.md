# Merchant handover — Rozana Kart

## What is implemented

A customer storefront and private store admin using real server authentication, relational records, transaction-safe inventory, checkout quotes, coupons, immutable PKR orders, invoices, fulfilment statuses, account favourites/addresses, cancellation, returns, reviewed refunds, verified-purchase reviews, exports, audit history and an exchange-rate API. Browser captures depict actual running interfaces with sample inventory.

## Local owner access

Run `npm.cmd run db:setup` once. Open `.app-data/local-owner.json` privately and sign in at `/account/login`; then visit `/admin`. Setup never resets an existing admin password. A production setup requires explicit ADMIN_EMAIL and ADMIN_PASSWORD supplied securely to that process; local credentials must not become production credentials.

## Admin daily workflow

1. Products: create a product, its slug/category, description, specifications and price; add real image paths or HTTPS image URLs. Create every size/colour stock combination, preview the record, then publish it. Draft products cannot be purchased.
2. Inventory: adjust the exact variant's quantity and record the reason. Editing product text without supplying variants preserves existing stock. Supplying replacement variants intentionally sets their stock; review this carefully.
3. Orders: inspect the saved delivery details and payment method. Confirm receipt of a bank transfer before shipping it. Move valid orders from confirmed to packed, shipped and delivered; add the dispatch reference when applicable.
4. Payments: record actual money received with a reference. This is bookkeeping; clicking it does not charge or refund a bank account.
5. Returns: review the reason, approve or reject, and restock only after receiving suitable goods. Record the refund only after actually paying it back. Repeated actions cannot duplicate the restock/refund.
6. Coupons: set amount/percentage, minimum order, cap, date range, global and per-customer limits. Quotes do not use up coupon redemptions.
7. Settings: enter the merchant's real support email and bank instructions. Missing bank instructions hide that payment choice and the API rejects it.
8. Exports: customer and order CSV files contain personal information. Keep downloaded operational backups private. They exclude password hashes and sessions and are not a replacement for a full database backup.

## Before accepting real customers

- Use the merchant's own brand/contact details, stock, exact product photographs/specifications, delivery coverage, prices and privacy/returns terms. Sample inventory is not verified merchandise for sale.
- Provision a NEW isolated Neon/PostgreSQL database for this store if deploying on Vercel. Set DB_DRIVER=postgres and DATABASE_URL in that app only. Set APP_ORIGIN and SITE_URL to the store's actual HTTPS domain.
- Initialize an explicit owner with a strong unique password. Do not run setup against an unidentified/shared database. Existing portfolio .env and production databases are outside this setup.
- Verify the PostgreSQL adapter on an authorized disposable database: real concurrent checkout, rollback, coupon limits, authentication, exports and restore. Current automated database tests prove SQLite behaviour; cloud PostgreSQL is unverified.
- Install dependencies from the lockfile, build, inspect server traces, deploy this store separately, and verify all protected/customer routes over HTTPS.
- Arrange durable backups and a restore drill. For SQLite, stop the app before copying the database and its WAL/SHM files, or use a consistent SQLite backup. For Neon use the project's own managed backups and branching workflow.
- COD and bank transfers are manual workflows. No card gateway, bank payout, courier tracking API, SMS, mailbox delivery, email verification or self-service password recovery is connected. Configure and test the appropriate providers if the merchant needs them.
- Do not migrate local QA accounts/orders or generated local owner credentials into a live merchant database. Production setup can seed sample catalog data; review/remove sample inventory through the admin before enabling real purchases.

## Validation at handover

See `docs/VERIFICATION.md` for tested routes, browsers, widths and limitations. A passing local build is not a verified public deployment. Do not represent this sample store as an existing commercial client or as handling live customer traffic.
