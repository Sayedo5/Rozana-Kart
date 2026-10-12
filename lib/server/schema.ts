export const SCHEMA_VERSION = 1
// Portable relational schema. JSON is used only for audit metadata, never entity storage.
export const schemaSQL = `
CREATE TABLE IF NOT EXISTS schema_versions (version INTEGER PRIMARY KEY, applied_at TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE, password_hash TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role IN ('customer','admin')), created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS sessions_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, category TEXT NOT NULL,
  subcategory TEXT NOT NULL, gender TEXT NOT NULL, description TEXT NOT NULL, material TEXT NOT NULL,
  selling_price INTEGER NOT NULL CHECK(selling_price > 0), compare_at_price INTEGER,
  purchase_price INTEGER, supplier_id TEXT, featured INTEGER NOT NULL DEFAULT 0,
  trending INTEGER NOT NULL DEFAULT 0, rating REAL NOT NULL DEFAULT 0, review_count INTEGER NOT NULL DEFAULT 0,
  delivery_min INTEGER NOT NULL, delivery_max INTEGER NOT NULL,
  status TEXT NOT NULL CHECK(status IN ('active','draft')), created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS product_images (
  product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE, position INTEGER NOT NULL, url TEXT NOT NULL,
  PRIMARY KEY(product_id,position)
);
CREATE TABLE IF NOT EXISTS variants (
  id TEXT PRIMARY KEY, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  size TEXT NOT NULL, color TEXT NOT NULL, stock INTEGER NOT NULL CHECK(stock >= 0),
  enabled INTEGER NOT NULL DEFAULT 1, UNIQUE(product_id,size,color)
);
CREATE INDEX IF NOT EXISTS variants_product ON variants(product_id);
CREATE TABLE IF NOT EXISTS coupons (
  id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, type TEXT NOT NULL CHECK(type IN ('percent','fixed')),
  value INTEGER NOT NULL CHECK(value > 0), min_subtotal INTEGER NOT NULL DEFAULT 0, max_discount INTEGER,
  usage_limit INTEGER, per_user_limit INTEGER NOT NULL, used_count INTEGER NOT NULL DEFAULT 0,
  active INTEGER NOT NULL DEFAULT 1, starts_at TEXT, expires_at TEXT, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS orders (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), idempotency_key TEXT NOT NULL,
  request_hash TEXT NOT NULL, customer_name TEXT NOT NULL, customer_phone TEXT NOT NULL,
  customer_city TEXT NOT NULL, customer_address TEXT NOT NULL, subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL, delivery_fee INTEGER NOT NULL, total INTEGER NOT NULL,
  coupon_code TEXT, status TEXT NOT NULL CHECK(status IN ('confirmed','packed','shipped','delivered','cancelled')),
  payment_method TEXT NOT NULL CHECK(payment_method IN ('cod','bank_transfer')),
  payment_status TEXT NOT NULL DEFAULT 'pending' CHECK(payment_status IN ('pending','paid','refunded')),
  tracking TEXT, estimated_from TEXT NOT NULL, estimated_to TEXT NOT NULL,
  placed_at TEXT NOT NULL, updated_at TEXT NOT NULL, UNIQUE(user_id,idempotency_key)
);
CREATE INDEX IF NOT EXISTS orders_user ON orders(user_id);
CREATE TABLE IF NOT EXISTS order_items (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), product_id TEXT NOT NULL REFERENCES products(id),
  variant_id TEXT NOT NULL REFERENCES variants(id), slug TEXT NOT NULL, name TEXT NOT NULL, image TEXT NOT NULL,
  size TEXT NOT NULL, color TEXT NOT NULL, quantity INTEGER NOT NULL CHECK(quantity > 0),
  unit_price INTEGER NOT NULL, line_total INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS order_items_order ON order_items(order_id);
CREATE TABLE IF NOT EXISTS coupon_redemptions (
  coupon_id TEXT NOT NULL REFERENCES coupons(id), user_id TEXT NOT NULL REFERENCES users(id),
  order_id TEXT NOT NULL UNIQUE REFERENCES orders(id), PRIMARY KEY(coupon_id,order_id)
);
CREATE TABLE IF NOT EXISTS wishlist (
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, product_id TEXT NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL, PRIMARY KEY(user_id,product_id)
);
CREATE TABLE IF NOT EXISTS addresses (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL, phone TEXT NOT NULL, city TEXT NOT NULL, address TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS returns (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL UNIQUE REFERENCES orders(id), user_id TEXT NOT NULL REFERENCES users(id),
  reason TEXT NOT NULL, status TEXT NOT NULL CHECK(status IN ('requested','approved','rejected','refunded')),
  restocked INTEGER NOT NULL DEFAULT 0, refund_amount INTEGER NOT NULL DEFAULT 0,
  decision_note TEXT, created_at TEXT NOT NULL, updated_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS payment_records (
  id TEXT PRIMARY KEY, order_id TEXT NOT NULL REFERENCES orders(id), actor_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK(kind IN ('payment','refund')), amount INTEGER NOT NULL,
  reference TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(order_id,kind)
);
CREATE TABLE IF NOT EXISTS reviews (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), product_id TEXT NOT NULL REFERENCES products(id),
  order_id TEXT NOT NULL REFERENCES orders(id), rating INTEGER NOT NULL CHECK(rating BETWEEN 1 AND 5),
  title TEXT NOT NULL, body TEXT NOT NULL, city TEXT NOT NULL, created_at TEXT NOT NULL, UNIQUE(user_id,product_id)
);
CREATE TABLE IF NOT EXISTS audit (
  id TEXT PRIMARY KEY, actor_id TEXT REFERENCES users(id), action TEXT NOT NULL, entity_type TEXT NOT NULL,
  entity_id TEXT, details TEXT NOT NULL, created_at TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS settings (
  id TEXT PRIMARY KEY, store_name TEXT NOT NULL, support_email TEXT NOT NULL, bank_instructions TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS rate_guards (
  key_hash TEXT PRIMARY KEY, window_start INTEGER NOT NULL, hits INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS integration_rates (
  base TEXT PRIMARY KEY, quote TEXT NOT NULL, rate REAL NOT NULL,
  updated_at TEXT NOT NULL, fetched_at TEXT NOT NULL
);
`
