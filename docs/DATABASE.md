# Rozana Kart database and API

Requires Node 24.13 or newer. Local persistence uses `node:sqlite`, a relational database with foreign keys, WAL journaling, FULL synchronization, a 10-second busy timeout, and real `BEGIN IMMEDIATE` transactions. Each connection queues reads and writes to prevent interleaving while a transaction awaits work. Separate processes coordinate through SQLite's database locks. Catalogue, images, variants, users, sessions, order snapshots, coupon redemptions, addresses, wishlist, returns, verified reviews, payments, audit, settings, rate guards and integration cache use relational tables. Only audit metadata uses JSON.

## Explicit local setup

Run these from the repository after the final seed catalogue is ready:

```powershell
npm.cmd run db:setup
npm.cmd run backend:test
npm.cmd run db:check
```

The parent owns package.json. Required script mappings are `db:setup`: `node --import tsx scripts/db-setup.ts`, `backend:test`: `node --import tsx --test tests/backend.test.ts`, and `db:check`: `node --import tsx scripts/db-check.ts`. Direct invocation of those commands also works. Nothing loads or writes `.env` automatically; configure the process environment using your existing environment workflow.

`SQLITE_PATH` optionally overrides `.app-data/commerce.sqlite`. Keep `.app-data/` ignored by Git. Runtime creates `.app-data/.gitignore` containing `*` before local state, and setup creates an ignored `local-owner.json` if credentials were not supplied. That local file contains the generated development credentials; it is never returned by an API or printed. Protect its filesystem permissions on shared machines. An explicit setup can instead receive both `ADMIN_EMAIL` and `ADMIN_PASSWORD` (at least 10 characters). Passwords are stored as salted scrypt hashes. Production setup refuses an implicit/generated owner. Requests migrate the schema only; they never seed products or bootstrap owners. Do not invoke setup against a production database without separate authorization.

Setup inserts only missing seed product IDs and every size/color combination. It never overwrites a changed product or current stock. Initial development stock is 12 per in-stock variant, 2 per low-stock variant, and 0 per unavailable variant. An admin must set actual inventory before operational use. Seed ratings and counts are discarded: only persisted reviews from delivered purchases contribute to catalogue ratings. Rerunning setup preserves existing owner credentials rather than resetting or promoting customers.

## Optional PostgreSQL / Neon

Dependencies: `pg`, `@types/pg`, `tsx`, and `zod`. Set `DB_DRIVER=postgres` and `DATABASE_URL` using a protected process environment. For Neon, use its supplied PostgreSQL URL with verified TLS (`sslmode=verify-full`); never disable certificate verification. This adapter uses the same portable SQL schema, converts bound placeholders to PostgreSQL parameters, and checks out one client for each SERIALIZABLE transaction. It retries serialization failures, deadlocks, and transactional unique races with a fresh transaction. Migration and order idempotency use advisory transaction locks. A configured PostgreSQL schema must grant table/index creation to the setup identity. No cloud database is connected or provisioned by this source; verify setup, application queries, rollback, and concurrent checkout against your own authorized disposable PostgreSQL database before relying on it. SQLite verification does not prove PostgreSQL behavior.

SQLite is for a server with durable local disk. Ephemeral/serverless filesystems do not provide reliable local persistence. Use the PostgreSQL adapter on an authorized persistent database for such hosts. Changing drivers does not migrate data; no automatic production connection or deployment occurs.

The SQLite adapter refuses to initialize when `VERCEL` is set, requiring an explicit PostgreSQL configuration. Bank instructions start empty; bank-transfer checkout is refused until an admin configures them. Runtime-only filesystem arguments carry Turbopack ignore annotations so the bundler does not infer the entire project as a database asset. Keep `.app-data/**`, `.env*`, tests, docs and scripts excluded from Next output tracing. After a build, run `node scripts/db-verify-trace.mjs` to fail if a server trace references local state, environment files, database files or credential files. Do not ship runtime data with application artifacts.

## Shared frontend contracts

Import shared types from `@/lib/commerce/types`. Import server catalogue reads from `@/lib/server`: `getProducts`, `getProductById`, `getProductBySlug`, `getAllProductSlugs`, `getRelatedProducts`, `listProductReviews(productId)`, and `listFeaturedReviews(limit = 6)`. Do not import server code into client components. Public products preserve the existing catalogue shape plus `variants: {id,size,color,stock}[]` and `stockTotal`; acquisition prices and supplier IDs appear only in admin projections. All monetary fields are whole PKR. All successful JSON responses are direct objects; errors are `{error: string}`.

| Endpoint | Contract |
| --- | --- |
| GET `/api/auth/me` | `{user: null \| User}` |
| POST `/api/auth/register` | `{name,email,password}` -> `{user}` and cookie |
| POST `/api/auth/login` | `{email,password}` -> `{user}` and cookie |
| POST `/api/auth/logout` | revoke cookie session -> `{ok:true}` |
| GET `/api/products` | `{products}`; optional category/subcategory/search/sort/limit/excludeId/featured/trending/discounted |
| GET `/api/products/[slug]` | `{product,reviews}` for an active product |
| GET `/api/store` | `{settings:{storeName,supportEmail,bankInstructions}}` only |
| POST `/api/checkout/quote` | same-origin JSON `{items:[{productId,size,color,quantity}],coupon?:string}` -> `{subtotal,discount,deliveryFee,total,coupon}`; no reservation/usage changes |
| GET `/api/account` | `{user,orders,wishlist,addresses,returns}` for current account |
| POST `/api/account` | wishlist toggle `{action:'wishlist',productId}` or address `{action:'address',name,phone,city,address}` -> full account; review `{action:'review',productId,rating,title,body}` -> `{review}` |
| POST `/api/orders` | `CreateOrderInput` -> `{order}`; authenticated |
| GET `/api/orders` | `{orders}` belonging to current account |
| GET `/api/orders/[id]` | `{order}`, account owner or admin |
| POST `/api/orders/[id]` | `{action:'cancel'}` -> `{order}` or `{action:'return',reason}` -> `{order,return}` |
| GET `/api/orders/[id]/invoice` | sanitized printable HTML; `?format=json` -> `{order}`, account owner or admin |
| GET `/api/admin?section=...` | `AdminResponseMap[section]` |
| POST `/api/admin` | `AdminAction` -> `AdminMutationResponse` |
| GET `/api/admin/export?type=orders\|products\|customers\|audit` | formula-safe CSV |
| GET `/api/admin/backup` | sensitive operational JSON export, excludes auth secrets |
| GET `/api/health` | `{status:'ok',driver,schemaVersion}`; no paths or connection strings |
| GET `/api/integrations/rates` | admin only; `RatesResponse`, validated USD/PKR, persistent 24-hour cache |

## Stock, payments, coupons and lifecycle

Checkout rejects unexpected client prices and totals with strict validation. It fetches active variants and prices on the server, merges duplicate basket lines, reserves stock conditionally, consumes coupon usage, and stores order/item price snapshots within the same transaction. Failures roll back everything. Merchandise subtotal at least 3000 receives free delivery; otherwise delivery is 199, evaluated before coupon discount. Coupons validate activation, date range, minimum subtotal, global/per-account usage, percentage/fixed value and maximum discount. Coupon redemptions remain consumed after cancellation to prevent reuse abuse. Deleting a coupon archives it.

Quotation and order creation call the same `priceBasket` function. Quotes permit unsigned visitors, require same-origin JSON, validate current variant stock and global coupon limits, and also check per-account coupon limits when signed in. Quotes return a normalized uppercase coupon or `null`; they never reserve stock or consume coupon usage, and the final authenticated order recalculates everything transactionally. A quote is not a stock or price guarantee.

An idempotency key is scoped to the account. Retrying the same normalized order returns the same order without additional reservations or coupon consumption. Reusing it for a different basket/customer/coupon/payment method fails with 409. The client must retain the same key through retries and generate a fresh key for a new purchase.

Orders begin `confirmed` and follow `packed -> shipped -> delivered`; shipping requires tracking. Bank transfer shipping additionally requires an explicit manually recorded payment. A customer or admin can cancel only before shipping; cancellation restores stock once, and replaying a cancellation does not restore it again. Customer order lookup uses a 404 for inaccessible orders. Admins record payment with a reference; this does not move money. Delivered orders can request a full-order return once. Admin approval/rejection is one-time; optional restocking occurs once at approval. Manual refund requires an approved return and a recorded payment, or a cancelled paid order (supply order ID to `refundManual`). It records a full refund once, with a reference; this does not issue a bank refund or call a payment provider. Operational staff must actually receive returned goods and perform payment/refund externally before recording these actions.

Reviews require an item in a delivered order owned by the account. One review per account/product; no fake seeded reviews, and no anonymous review writes. Public review author/city reflect the buyer's saved purchase.

## Security and operational export limits

Writes require exact same-origin `Origin` plus JSON content type; cross-site Fetch Metadata is refused. Set `APP_ORIGIN` to the exact browser-facing origin (scheme, host and port) whenever Next's internal request URL differs. This includes a browser at `http://127.0.0.1:3000` when Next internally uses `http://localhost:3000`. A reverse proxy must preserve the correct request URL or the runtime must explicitly configure this origin. Non-browser clients must send this header explicitly. The server does not trust user-supplied forwarding headers for rate-limit identities. Body streaming is bounded to 64 KiB and strict Zod schemas bound strings, enums, prices, quantities and variant counts. Route/account guards and per-email login/register guards persist hashed identities in the database. Anonymous route limits share an anonymous bucket; a trusted edge IP limiter is recommended before a public high-traffic deployment.

For a local production server accessed through the following browser URL, set the origin in the same process environment before starting Next:

```powershell
$env:APP_ORIGIN = 'http://127.0.0.1:3000'
npm.cmd run start -- --hostname 127.0.0.1 --port 3000
```

Match the actual browser port. For a deployed HTTPS host, set its HTTPS origin instead. An origin mismatch returns 403; do not weaken or remove the origin check to fix it.

Sessions use a random 32-byte opaque token; only SHA-256 token hashes are stored. Cookies are `rk_session`, HttpOnly, SameSite=Lax, Path=/, and Secure for HTTPS or production. Successful login/register replaces the browser's old session. Logout removes the stored hash. Email is normalized before account lookup. Registration always creates a customer; client role injection is rejected. Every admin route requires an authenticated admin. Password/hash/token/connection-string/path details are not returned, including on service errors.

Exports are authenticated, no-store and attachment downloads. CSV guards formula prefixes even with leading whitespace. The operational backup is a consistent relational snapshot; it excludes passwords, password hashes, sessions, rate-guard identifiers, request hashes and idempotency keys. It is intentionally unencrypted, contains customer/order/business information, and is **not** an auth-complete recovery backup. Store it privately. Use a separate protected filesystem/database backup process if full disaster recovery is required. No raw SQLite download, password-inclusive backup, webhook, gateway, email delivery, or live cloud connection is claimed.

Rates use a fixed HTTPS URL, a 10-second timeout, bounded/validated provider JSON, and a persisted 24-hour cache. Failures return a graceful 502; no product price changes occur. Any page using the rate must show [Rates By Exchange Rate API](https://www.exchangerate-api.com), as required by the provider's [official open-access documentation](https://www.exchangerate-api.com/docs/free). Rates are for internal admin reference, not public redistribution.

## Verification

`tests/backend.test.ts` runs real isolated SQLite databases and directly exercises API route handlers with Request/Response objects. Multi-process checkout tests share a disposable database file. These tests do not initialize the actual local catalogue, deploy anything, authenticate a browser/device, or connect PostgreSQL/Neon. See the final implementation report for checks actually executed; test source alone is not proof.
