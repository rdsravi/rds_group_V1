-- Cloudflare D1 Schema for RDS Group V2 (Full Auth + All-in-One CMS + Leads CRM)
-- Run locally:  npm run cf:d1:local
-- Run remotely: npm run cf:d1:init
-- Seed content: npm run cf:d1:seed

-- ===== AUTHENTICATION & SECURITY =====
CREATE TABLE IF NOT EXISTS admins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL, -- format: pbkdf2$<iterations>$<salt_b64>$<hash_b64>
  role TEXT NOT NULL DEFAULT 'owner' CHECK (role IN ('owner', 'editor')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT
);

CREATE TABLE IF NOT EXISTS admin_sessions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_id INTEGER NOT NULL,
  token_hash TEXT NOT NULL UNIQUE, -- SHA-256 of CSPRNG cookie token
  ip TEXT DEFAULT '',
  user_agent TEXT DEFAULT '',
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  FOREIGN KEY (admin_id) REFERENCES admins(id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_sessions_token ON admin_sessions(token_hash);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON admin_sessions(expires_at);

CREATE TABLE IF NOT EXISTS login_attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  key TEXT NOT NULL, -- ip or email
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_attempts_key_time ON login_attempts(key, created_at);

-- ===== SITE SETTINGS (SINGLETON JSON) =====
CREATE TABLE IF NOT EXISTS site_settings (
  key TEXT PRIMARY KEY,
  value_json TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_by TEXT DEFAULT ''
);

-- ===== BLOGS (100+ ARTICLES) =====
CREATE TABLE IF NOT EXISTS blogs (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  pillar TEXT NOT NULL,
  tags_json TEXT NOT NULL DEFAULT '[]',
  author TEXT NOT NULL DEFAULT 'RDS Group Editorial Team',
  publish_date TEXT NOT NULL,
  read_time TEXT NOT NULL DEFAULT '6 min read',
  featured INTEGER NOT NULL DEFAULT 0,
  draft INTEGER NOT NULL DEFAULT 0,
  hero_image TEXT DEFAULT '',
  thumbnail TEXT DEFAULT '',
  banner_mid TEXT DEFAULT '',
  banner_cta TEXT DEFAULT '',
  cta_service TEXT DEFAULT 'web-development',
  cta_headline TEXT DEFAULT '',
  cta_subtext TEXT DEFAULT '',
  faqs_json TEXT NOT NULL DEFAULT '[]',
  body_md TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_blogs_pillar_date ON blogs(pillar, publish_date DESC);
CREATE INDEX IF NOT EXISTS idx_blogs_draft ON blogs(draft, publish_date DESC);

-- ===== SERVICES (11+ PAGES) =====
CREATE TABLE IF NOT EXISTS services (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  seo_title TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  badge TEXT DEFAULT '',
  hero_heading TEXT DEFAULT '',
  hero_highlight TEXT DEFAULT '',
  hero_subheading TEXT DEFAULT '',
  lottie TEXT DEFAULT '',
  icon TEXT DEFAULT '⚙️',
  sort_order INTEGER NOT NULL DEFAULT 1,
  active INTEGER NOT NULL DEFAULT 1,
  related_pillar TEXT DEFAULT '',
  highlights_json TEXT NOT NULL DEFAULT '[]',
  deliverables_json TEXT NOT NULL DEFAULT '[]',
  process_json TEXT NOT NULL DEFAULT '[]',
  faqs_json TEXT NOT NULL DEFAULT '[]',
  body_md TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ===== CAREERS =====
CREATE TABLE IF NOT EXISTS careers (
  slug TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  location TEXT NOT NULL,
  type TEXT NOT NULL DEFAULT 'Full-Time',
  experience TEXT DEFAULT '',
  department TEXT DEFAULT 'Engineering',
  active INTEGER NOT NULL DEFAULT 1,
  posted_date TEXT NOT NULL,
  summary TEXT DEFAULT '',
  requirements_json TEXT NOT NULL DEFAULT '[]',
  body_md TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ===== CASE STUDIES =====
CREATE TABLE IF NOT EXISTS case_studies (
  slug TEXT PRIMARY KEY,
  title TEXT NOT NULL,
  client TEXT NOT NULL,
  industry TEXT NOT NULL,
  service TEXT NOT NULL,
  summary TEXT NOT NULL,
  metrics_json TEXT NOT NULL DEFAULT '[]',
  stack_json TEXT NOT NULL DEFAULT '[]',
  lottie TEXT DEFAULT '/animations/dev.json',
  sort_order INTEGER NOT NULL DEFAULT 1,
  body_md TEXT NOT NULL DEFAULT '',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ===== MEDIA LIBRARY (R2 METADATA) =====
CREATE TABLE IF NOT EXISTS media (
  key TEXT PRIMARY KEY,
  filename TEXT NOT NULL,
  content_type TEXT NOT NULL,
  size INTEGER NOT NULL DEFAULT 0,
  uploaded_by TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ===== INCOMING LEADS, APPLICATIONS & SUBSCRIBERS =====
CREATE TABLE IF NOT EXISTS contacts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT DEFAULT '',
  service TEXT DEFAULT '',
  message TEXT NOT NULL,
  source_page TEXT DEFAULT '/',
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'contacted', 'qualified', 'won', 'closed')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_contacts_status_created ON contacts(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contacts_email ON contacts(email);

CREATE TABLE IF NOT EXISTS applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  job_slug TEXT NOT NULL,
  job_role TEXT NOT NULL,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  phone TEXT NOT NULL,
  message TEXT DEFAULT '',
  resume_key TEXT NOT NULL,
  resume_filename TEXT NOT NULL,
  resume_size INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired')),
  notes TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_applications_status_created ON applications(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_applications_job ON applications(job_slug);

CREATE TABLE IF NOT EXISTS subscribers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email TEXT NOT NULL UNIQUE,
  source_page TEXT DEFAULT '/',
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'unsubscribed')),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_subscribers_status ON subscribers(status, created_at DESC);

-- ===== AUDIT LOG =====
CREATE TABLE IF NOT EXISTS audit_logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  admin_email TEXT NOT NULL,
  action TEXT NOT NULL,
  target TEXT DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_audit_created ON audit_logs(created_at DESC);
