// Generated from schema.sql - single source of truth for the SQLite schema.
export const SCHEMA_SQL = String.raw`
PRAGMA journal_mode = WAL;
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS brands (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  name_ar TEXT,
  accent TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS laptop_series (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id INTEGER NOT NULL REFERENCES brands(id) ON DELETE CASCADE,
  slug TEXT NOT NULL,
  name TEXT NOT NULL,
  sort INTEGER NOT NULL DEFAULT 0,
  UNIQUE (brand_id, slug)
);

CREATE TABLE IF NOT EXISTS laptop_models (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand_id INTEGER NOT NULL REFERENCES brands(id),
  series_id INTEGER REFERENCES laptop_series(id),
  slug TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  product_number TEXT,
  model_identifier TEXT,
  generation TEXT,
  release_year INTEGER,
  screen_size TEXT,
  aliases TEXT NOT NULL DEFAULT '[]',
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verification_source TEXT,
  verification_date TEXT,
  notes TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS device_templates (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  model_id INTEGER NOT NULL REFERENCES laptop_models(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  version TEXT NOT NULL DEFAULT '1',
  lid_width_mm REAL,
  lid_height_mm REAL,
  deck_width_mm REAL,
  deck_height_mm REAL,
  trackpad_width_mm REAL,
  trackpad_height_mm REAL,
  corner_radius_mm REAL,
  logo_position TEXT,
  camera_position TEXT,
  ports TEXT NOT NULL DEFAULT '[]',
  vents TEXT NOT NULL DEFAULT '[]',
  cut_path_svg TEXT,
  verification_status TEXT NOT NULL DEFAULT 'pending',
  verification_source TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS template_coverages (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  template_id INTEGER NOT NULL REFERENCES device_templates(id) ON DELETE CASCADE,
  coverage TEXT NOT NULL,
  is_available INTEGER NOT NULL DEFAULT 0,
  artwork_width_mm REAL,
  artwork_height_mm REAL,
  bleed_mm REAL NOT NULL DEFAULT 2,
  safe_margin_mm REAL NOT NULL DEFAULT 3,
  tolerance_mm REAL NOT NULL DEFAULT 0.5,
  UNIQUE (template_id, coverage)
);

CREATE TABLE IF NOT EXISTS designs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  title_fr TEXT NOT NULL,
  title_ar TEXT NOT NULL,
  title_en TEXT NOT NULL,
  category TEXT NOT NULL,
  palette TEXT NOT NULL DEFAULT '[]',
  tags TEXT NOT NULL DEFAULT '[]',
  svg TEXT NOT NULL,
  artist TEXT,
  license TEXT NOT NULL DEFAULT 'original',
  is_original INTEGER NOT NULL DEFAULT 1,
  popularity INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  description_fr TEXT,
  description_ar TEXT,
  description_en TEXT,
  image_source TEXT,
  license_note TEXT,
  updated_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS design_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  design_id INTEGER NOT NULL REFERENCES designs(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'mockup',
  angle TEXT NOT NULL DEFAULT 'three_quarter',
  path TEXT NOT NULL,
  thumb_path TEXT,
  width INTEGER,
  height INTEGER,
  bytes INTEGER,
  alt TEXT,
  alt_ar TEXT,
  alt_fr TEXT,
  alt_en TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS model_images (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  model_id INTEGER NOT NULL REFERENCES laptop_models(id) ON DELETE CASCADE,
  kind TEXT NOT NULL DEFAULT 'photo',
  angle TEXT NOT NULL DEFAULT 'three_quarter',
  path TEXT NOT NULL,
  thumb_path TEXT,
  width INTEGER,
  height INTEGER,
  bytes INTEGER,
  alt TEXT,
  alt_ar TEXT,
  alt_fr TEXT,
  alt_en TEXT,
  sort INTEGER NOT NULL DEFAULT 0,
  is_primary INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS materials (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT UNIQUE NOT NULL,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  name_en TEXT NOT NULL,
  finish TEXT NOT NULL,
  description_fr TEXT,
  description_ar TEXT,
  description_en TEXT,
  price_delta INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS products (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  design_id INTEGER NOT NULL UNIQUE REFERENCES designs(id) ON DELETE CASCADE,
  base_price INTEGER NOT NULL,
  compare_at_price INTEGER,
  badge TEXT,
  is_featured INTEGER NOT NULL DEFAULT 0,
  is_active INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS coverage_prices (
  coverage TEXT PRIMARY KEY,
  price_delta INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS promo_codes (
  code TEXT PRIMARY KEY,
  percent INTEGER NOT NULL,
  is_active INTEGER NOT NULL DEFAULT 1,
  expires_at TEXT
);

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reference TEXT UNIQUE NOT NULL,
  access_token TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'received',
  payment_method TEXT NOT NULL,
  payment_status TEXT NOT NULL DEFAULT 'unpaid',
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  phone2 TEXT,
  email TEXT,
  wilaya_code INTEGER NOT NULL REFERENCES wilayas(code),
  commune TEXT NOT NULL,
  address TEXT NOT NULL,
  delivery_method TEXT NOT NULL,
  delivery_note TEXT,
  subtotal INTEGER NOT NULL,
  discount INTEGER NOT NULL DEFAULT 0,
  delivery_fee INTEGER NOT NULL,
  total INTEGER NOT NULL,
  currency TEXT NOT NULL DEFAULT 'DZD',
  locale TEXT NOT NULL DEFAULT 'ar',
  promo_code TEXT,
  tracking_number TEXT,
  shipping_provider TEXT,
  admin_note TEXT,
  account_id INTEGER REFERENCES accounts(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS order_items (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id),
  design_id INTEGER,
  design_title TEXT NOT NULL,
  design_svg TEXT,
  model_id INTEGER,
  model_label TEXT NOT NULL,
  template_id INTEGER,
  coverage TEXT NOT NULL,
  material_id INTEGER,
  material_name TEXT NOT NULL,
  unit_price INTEGER NOT NULL,
  quantity INTEGER NOT NULL DEFAULT 1,
  custom_text TEXT,
  artwork_path TEXT,
  print_spec TEXT,
  line_total INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS order_events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  status TEXT NOT NULL,
  note TEXT,
  actor TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  method TEXT NOT NULL,
  amount INTEGER NOT NULL,
  status TEXT NOT NULL,
  reference TEXT,
  receipt_path TEXT,
  note TEXT,
  verified_by TEXT,
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS print_jobs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_item_id INTEGER NOT NULL REFERENCES order_items(id) ON DELETE CASCADE,
  status TEXT NOT NULL DEFAULT 'queued',
  template_id INTEGER,
  coverage TEXT,
  artwork_path TEXT,
  print_spec TEXT,
  qc_status TEXT,
  qc_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS wilayas (
  code INTEGER PRIMARY KEY,
  name_fr TEXT NOT NULL,
  name_ar TEXT NOT NULL,
  home_fee INTEGER,
  office_fee INTEGER,
  eta_min INTEGER NOT NULL DEFAULT 2,
  eta_max INTEGER NOT NULL DEFAULT 5,
  has_home INTEGER NOT NULL DEFAULT 1,
  has_office INTEGER NOT NULL DEFAULT 1,
  is_active INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE IF NOT EXISTS communes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  wilaya_code INTEGER NOT NULL REFERENCES wilayas(code),
  name_fr TEXT NOT NULL,
  name_ar TEXT,
  UNIQUE (wilaya_code, name_fr)
);

CREATE TABLE IF NOT EXISTS accounts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT UNIQUE NOT NULL,
  email TEXT,
  password_hash TEXT NOT NULL,
  locale TEXT NOT NULL DEFAULT 'ar',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS admin_audit (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER,
  admin_name TEXT,
  action TEXT NOT NULL,
  entity TEXT,
  entity_id TEXT,
  details TEXT,
  ip TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS model_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  brand TEXT,
  model TEXT,
  product_number TEXT,
  phone TEXT,
  email TEXT,
  message TEXT,
  photo_path TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS support_requests (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  brand TEXT,
  model TEXT,
  order_reference TEXT,
  message TEXT NOT NULL,
  image_path TEXT,
  status TEXT NOT NULL DEFAULT 'new',
  admin_note TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS reviews (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  product_id INTEGER REFERENCES products(id),
  order_id INTEGER,
  author TEXT NOT NULL,
  rating INTEGER NOT NULL,
  body TEXT,
  is_verified INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS announcements (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  message_fr TEXT NOT NULL,
  message_ar TEXT NOT NULL,
  message_en TEXT,
  is_active INTEGER NOT NULL DEFAULT 1,
  sort INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS newsletter (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT UNIQUE NOT NULL,
  locale TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_models_brand ON laptop_models(brand_id);
CREATE INDEX IF NOT EXISTS idx_models_series ON laptop_models(series_id);
CREATE INDEX IF NOT EXISTS idx_templates_model ON device_templates(model_id);
CREATE INDEX IF NOT EXISTS idx_products_design ON products(design_id);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);
CREATE INDEX IF NOT EXISTS idx_orders_phone ON orders(phone);
CREATE INDEX IF NOT EXISTS idx_orders_ref ON orders(reference);
CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_events_order ON order_events(order_id);
CREATE INDEX IF NOT EXISTS idx_reviews_product ON reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_communes_wilaya ON communes(wilaya_code);
CREATE UNIQUE INDEX IF NOT EXISTS idx_design_images_path ON design_images(path);
CREATE INDEX IF NOT EXISTS idx_design_images_design ON design_images(design_id, is_active, sort);
CREATE UNIQUE INDEX IF NOT EXISTS idx_model_images_path ON model_images(path);
CREATE INDEX IF NOT EXISTS idx_model_images_model ON model_images(model_id, is_active, sort);
`;
