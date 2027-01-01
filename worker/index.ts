export interface Env {
  ASSETS: Fetcher;
  DB: D1Database;
  RESUMES: R2Bucket;
  SITE_URL: string;
  ADMIN_NOTIFY_EMAIL: string;
  TURNSTILE_SITE_KEY?: string;
  TURNSTILE_SECRET_KEY?: string;
  RESEND_API_KEY?: string;
  RESEND_FROM_EMAIL?: string;
  DEPLOY_HOOK_URL?: string;
}

interface AdminUser {
  id: number;
  email: string;
  name: string;
  role: 'owner' | 'editor';
}

const SESSION_COOKIE = 'rds_admin_session';
const SESSION_TTL_DAYS = 7;
const PBKDF2_ITERATIONS = 50000; // Safe inside Cloudflare Workers Free 10 ms CPU ceiling
const MAX_LOGIN_ATTEMPTS = 5;
const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const MAX_MEDIA_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_RESUME_EXTS = ['.pdf', '.doc', '.docx'];
const ALLOWED_MEDIA_TYPES = new Set([
  'image/webp',
  'image/png',
  'image/jpeg',
  'image/svg+xml',
  'image/gif',
]);

/* =========================================================
   HELPERS: JSON, HTML, VALIDATION, SLUGIFY
   ========================================================= */

function jsonResponse(data: unknown, status = 200, extraHeaders?: Record<string, string>): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
      ...(extraHeaders || {}),
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 96);
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function safeJsonStr(value: unknown, fallback = '[]'): string {
  if (typeof value === 'string') {
    try {
      JSON.parse(value);
      return value;
    } catch {
      return fallback;
    }
  }
  return JSON.stringify(value ?? JSON.parse(fallback));
}

function toBase64(bytes: Uint8Array): string {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function fromBase64(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function timingSafeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a[i] ^ b[i];
  return diff === 0;
}

async function sha256Hex(input: string): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(input));
  return Array.from(new Uint8Array(buf))
    .map((x) => x.toString(16).padStart(2, '0'))
    .join('');
}

async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(16);
  crypto.getRandomValues(salt);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${PBKDF2_ITERATIONS}$${toBase64(salt)}$${toBase64(new Uint8Array(derived))}`;
}

async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const parts = stored.split('$');
  if (parts.length !== 4 || parts[0] !== 'pbkdf2') return false;
  const iterations = Number(parts[1]);
  const salt = fromBase64(parts[2]);
  const expected = fromBase64(parts[3]);
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations, hash: 'SHA-256' },
    key,
    256
  );
  return timingSafeEqual(new Uint8Array(derived), expected);
}

function getCookie(request: Request, name: string): string | null {
  const cookieHeader = request.headers.get('Cookie') || '';
  for (const part of cookieHeader.split(';')) {
    const [k, ...rest] = part.trim().split('=');
    if (k === name) return decodeURIComponent(rest.join('='));
  }
  return null;
}

function buildSessionCookie(token: string, request: Request, maxAgeSec: number): string {
  const isHttps = new URL(request.url).protocol === 'https:';
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSec}${isHttps ? '; Secure' : ''}`;
}

async function createSession(env: Env, adminId: number, request: Request): Promise<string> {
  const rand = new Uint8Array(32);
  crypto.getRandomValues(rand);
  const token = toBase64(rand).replaceAll('+', '-').replaceAll('/', '_').replaceAll('=', '');
  const tokenHash = await sha256Hex(token);
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString();
  const ip = request.headers.get('CF-Connecting-IP') || '';
  const ua = (request.headers.get('User-Agent') || '').slice(0, 200);

  await env.DB.prepare(
    `INSERT INTO admin_sessions (admin_id, token_hash, ip, user_agent, expires_at) VALUES (?, ?, ?, ?, ?)`
  )
    .bind(adminId, tokenHash, ip, ua, expiresAt)
    .run();

  return token;
}

async function getAuthenticatedAdmin(request: Request, env: Env): Promise<AdminUser | null> {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT a.id, a.email, a.name, a.role, s.expires_at
     FROM admin_sessions s
     JOIN admins a ON a.id = s.admin_id
     WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first<{ id: number; email: string; name: string; role: 'owner' | 'editor'; expires_at: string }>();

  if (!row) return null;
  if (new Date(row.expires_at).getTime() < Date.now()) {
    await env.DB.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }
  return { id: row.id, email: row.email, name: row.name, role: row.role };
}

async function isRateLimited(env: Env, key: string): Promise<boolean> {
  const row = await env.DB.prepare(
    `SELECT COUNT(*) AS cnt FROM login_attempts WHERE key = ? AND created_at > datetime('now', '-15 minutes')`
  )
    .bind(key)
    .first<{ cnt: number }>();
  return (row?.cnt ?? 0) >= MAX_LOGIN_ATTEMPTS;
}

async function logAudit(env: Env, email: string, action: string, target = ''): Promise<void> {
  try {
    await env.DB.prepare(`INSERT INTO audit_logs (admin_email, action, target) VALUES (?, ?, ?)`)
      .bind(email, action, target.slice(0, 200))
      .run();
  } catch {
    // non-fatal
  }
}

async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true;
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET_KEY);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body: form });
  const outcome = (await res.json()) as { success?: boolean };
  return Boolean(outcome.success);
}

async function sendAdminEmail(env: Env, subject: string, html: string): Promise<void> {
  if (!env.RESEND_API_KEY || !env.ADMIN_NOTIFY_EMAIL) return;
  try {
    await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL || 'RDS Group Website <noreply@rdsgrouporg.com>',
        to: [env.ADMIN_NOTIFY_EMAIL],
        subject,
        html,
      }),
    });
  } catch {
    // non-blocking
  }
}

/* =========================================================
   MAIN WORKER ROUTER
   ========================================================= */

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    if (!path.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const ip = request.headers.get('CF-Connecting-IP') || 'unknown';

    try {
      /* =======================================================
         PUBLIC MEDIA SERVING FROM R2 (/api/media/<key>)
         ======================================================= */
      if (path.startsWith('/api/media/') && request.method === 'GET') {
        const key = decodeURIComponent(path.slice('/api/media/'.length));
        if (!key.startsWith('uploads/')) return jsonResponse({ status: 'error', message: 'Invalid media key' }, 400);
        const obj = await env.RESUMES.get(key);
        if (!obj) return new Response('Not found', { status: 404 });
        return new Response(obj.body, {
          headers: {
            'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
            'Cache-Control': 'public, max-age=31536000, immutable',
          },
        });
      }

      /* =======================================================
         PUBLIC FORM SUBMISSIONS
         ======================================================= */
      if (path === '/api/contact' && request.method === 'POST') {
        const body = (await request.json()) as Record<string, string>;
        if (body.website) return jsonResponse({ status: 'ok', message: 'Message received.' });

        const name = (body.name || '').trim().slice(0, 120);
        const email = (body.email || '').trim().slice(0, 160);
        const phone = (body.phone || '').trim().slice(0, 32);
        const service = (body.service || '').trim().slice(0, 100);
        const message = (body.message || '').trim().slice(0, 4000);
        const sourcePage = (body.source_page || '/contact/').trim().slice(0, 200);

        if (!name || !isValidEmail(email) || message.length < 5) {
          return jsonResponse({ status: 'error', message: 'Please provide a valid name, email, and message.' }, 400);
        }

        const ok = await verifyTurnstile(env, body.turnstile_token || '', ip);
        if (!ok) return jsonResponse({ status: 'error', message: 'Spam check failed. Please retry.' }, 403);

        await env.DB.prepare(
          `INSERT INTO contacts (name, email, phone, service, message, source_page) VALUES (?, ?, ?, ?, ?, ?)`
        )
          .bind(name, email, phone, service, message, sourcePage)
          .run();

        ctx.waitUntil(
          sendAdminEmail(
            env,
            `New Lead: ${name} (${service || 'General Inquiry'})`,
            `<h2>New Contact Inquiry — RDS Group</h2>
             <p><strong>Name:</strong> ${escapeHtml(name)}</p>
             <p><strong>Email:</strong> ${escapeHtml(email)}</p>
             <p><strong>Phone:</strong> ${escapeHtml(phone || 'N/A')}</p>
             <p><strong>Service:</strong> ${escapeHtml(service || 'General')}</p>
             <p><strong>Message:</strong><br/>${escapeHtml(message).replaceAll('\n', '<br/>')}</p>`
          )
        );
        return jsonResponse({ status: 'ok', message: 'Thank you! Our team will respond within 24 hours.' });
      }

      if (path === '/api/newsletter' && request.method === 'POST') {
        const body = (await request.json()) as Record<string, string>;
        const email = (body.email || '').trim().toLowerCase().slice(0, 160);
        const sourcePage = (body.source_page || '/').trim().slice(0, 200);
        if (!isValidEmail(email)) return jsonResponse({ status: 'error', message: 'Please enter a valid email address.' }, 400);
        await env.DB.prepare(
          `INSERT INTO subscribers (email, source_page, status) VALUES (?, ?, 'active')
           ON CONFLICT(email) DO UPDATE SET status = 'active'`
        )
          .bind(email, sourcePage)
          .run();
        return jsonResponse({ status: 'ok', message: 'Subscribed! Weekly growth insights coming your way.' });
      }

      if (path === '/api/apply' && request.method === 'POST') {
        const formData = await request.formData();
        if (formData.get('website')) return jsonResponse({ status: 'ok', message: 'Application received.' });

        const jobSlug = String(formData.get('job_slug') || '').trim().slice(0, 100);
        const jobRole = String(formData.get('job_role') || '').trim().slice(0, 140);
        const name = String(formData.get('name') || '').trim().slice(0, 120);
        const email = String(formData.get('email') || '').trim().slice(0, 160);
        const phone = String(formData.get('phone') || '').trim().slice(0, 32);
        const message = String(formData.get('message') || '').trim().slice(0, 3000);
        const token = String(formData.get('turnstile_token') || '');
        const resumeEntry: unknown = formData.get('resume');
        const file = resumeEntry instanceof File ? resumeEntry : null;

        if (!jobSlug || !name || !isValidEmail(email) || !phone || !file) {
          return jsonResponse({ status: 'error', message: 'All required fields and a resume file are mandatory.' }, 400);
        }
        const ok = await verifyTurnstile(env, token, ip);
        if (!ok) return jsonResponse({ status: 'error', message: 'Spam check failed. Please retry.' }, 403);

        const ext = file.name.slice(file.name.lastIndexOf('.')).toLowerCase();
        if (!ALLOWED_RESUME_EXTS.includes(ext)) return jsonResponse({ status: 'error', message: 'Resume must be PDF, DOC, or DOCX.' }, 400);
        if (file.size > MAX_RESUME_BYTES) return jsonResponse({ status: 'error', message: 'Resume must be 5 MB or smaller.' }, 400);

        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const resumeKey = `resumes/${jobSlug}/${Date.now()}-${safeName}`;
        await env.RESUMES.put(resumeKey, await file.arrayBuffer(), {
          httpMetadata: { contentType: file.type || 'application/octet-stream' },
        });
        await env.DB.prepare(
          `INSERT INTO applications (job_slug, job_role, name, email, phone, message, resume_key, resume_filename, resume_size)
           VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
        )
          .bind(jobSlug, jobRole, name, email, phone, message, resumeKey, safeName, file.size)
          .run();

        ctx.waitUntil(
          sendAdminEmail(
            env,
            `New Job Application: ${jobRole} — ${name}`,
            `<h2>New Career Application</h2>
             <p><strong>Role:</strong> ${escapeHtml(jobRole)}</p>
             <p><strong>Name:</strong> ${escapeHtml(name)}</p>
             <p><strong>Email:</strong> ${escapeHtml(email)}</p>
             <p><strong>Phone:</strong> ${escapeHtml(phone)}</p>
             <p><strong>Resume:</strong> ${escapeHtml(safeName)} (${Math.round(file.size / 1024)} KB)</p>`
          )
        );
        return jsonResponse({ status: 'ok', message: 'Application submitted! Our hiring team will reach out soon.' });
      }

      /* =======================================================
         AUTHENTICATION (/api/auth/*)
         ======================================================= */
      if (path === '/api/auth/me' && request.method === 'GET') {
        const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admins`).first<{ cnt: number }>();
        const needsSetup = (countRow?.cnt ?? 0) === 0;
        const admin = await getAuthenticatedAdmin(request, env);
        if (!admin) return jsonResponse({ status: 'unauthenticated', needsSetup }, 401);
        return jsonResponse({ status: 'ok', needsSetup: false, admin, hasDeployHook: Boolean(env.DEPLOY_HOOK_URL) });
      }

      if (path === '/api/auth/setup' && request.method === 'POST') {
        // Strictly one-time owner creation when admins table is empty
        const countRow = await env.DB.prepare(`SELECT COUNT(*) AS cnt FROM admins`).first<{ cnt: number }>();
        if ((countRow?.cnt ?? 0) > 0) {
          return jsonResponse({ status: 'error', message: 'Admin account already initialized. Please sign in.' }, 403);
        }
        const body = (await request.json()) as Record<string, string>;
        const name = (body.name || '').trim().slice(0, 100);
        const email = (body.email || '').trim().toLowerCase().slice(0, 160);
        const password = body.password || '';
        if (!name || !isValidEmail(email) || password.length < 10) {
          return jsonResponse({ status: 'error', message: 'Provide a name, valid email, and a password of at least 10 characters.' }, 400);
        }
        const hash = await hashPassword(password);
        const res = await env.DB.prepare(`INSERT INTO admins (email, name, password_hash, role) VALUES (?, ?, ?, 'owner')`)
          .bind(email, name, hash)
          .run();
        const adminId = Number(res.meta.last_row_id);
        const token = await createSession(env, adminId, request);
        await logAudit(env, email, 'SETUP_OWNER', email);
        return jsonResponse(
          { status: 'ok', admin: { id: adminId, email, name, role: 'owner' } },
          200,
          { 'Set-Cookie': buildSessionCookie(token, request, SESSION_TTL_DAYS * 86400) }
        );
      }

      if (path === '/api/auth/login' && request.method === 'POST') {
        const body = (await request.json()) as Record<string, string>;
        const email = (body.email || '').trim().toLowerCase().slice(0, 160);
        const password = body.password || '';
        if (!isValidEmail(email) || !password) {
          return jsonResponse({ status: 'error', message: 'Email and password are required.' }, 400);
        }
        if ((await isRateLimited(env, ip)) || (await isRateLimited(env, email))) {
          return jsonResponse({ status: 'error', message: 'Too many failed attempts. Please wait 15 minutes.' }, 429);
        }
        const row = await env.DB.prepare(
          `SELECT id, email, name, password_hash, role FROM admins WHERE email = ?`
        )
          .bind(email)
          .first<{ id: number; email: string; name: string; password_hash: string; role: 'owner' | 'editor' }>();

        const valid = row ? await verifyPassword(password, row.password_hash) : false;
        if (!row || !valid) {
          await env.DB.prepare(`INSERT INTO login_attempts (key) VALUES (?), (?)`).bind(ip, email).run();
          return jsonResponse({ status: 'error', message: 'Invalid email or password.' }, 401);
        }

        // Clear recent failed attempts and update login timestamp
        await env.DB.prepare(`DELETE FROM login_attempts WHERE key = ? OR key = ?`).bind(ip, email).run();
        await env.DB.prepare(`UPDATE admins SET last_login_at = datetime('now') WHERE id = ?`).bind(row.id).run();
        await env.DB.prepare(`DELETE FROM admin_sessions WHERE expires_at < datetime('now')`).run();

        const token = await createSession(env, row.id, request);
        await logAudit(env, row.email, 'LOGIN', ip);
        return jsonResponse(
          { status: 'ok', admin: { id: row.id, email: row.email, name: row.name, role: row.role } },
          200,
          { 'Set-Cookie': buildSessionCookie(token, request, SESSION_TTL_DAYS * 86400) }
        );
      }

      if (path === '/api/auth/logout' && request.method === 'POST') {
        const token = getCookie(request, SESSION_COOKIE);
        if (token) {
          const tokenHash = await sha256Hex(token);
          await env.DB.prepare(`DELETE FROM admin_sessions WHERE token_hash = ?`).bind(tokenHash).run();
        }
        return jsonResponse({ status: 'ok' }, 200, { 'Set-Cookie': buildSessionCookie('', request, 0) });
      }

      /* =======================================================
         PROTECTED ADMIN ROUTES (/api/admin/*) — SESSION REQUIRED
         ======================================================= */
      if (path.startsWith('/api/admin/')) {
        const admin = await getAuthenticatedAdmin(request, env);
        if (!admin) {
          return jsonResponse({ status: 'error', message: 'Authentication required. Please sign in.' }, 401);
        }

        // ---- Summary Dashboard ----
        if (path === '/api/admin/summary' && request.method === 'GET') {
          const [blogs, services, careers, cases, contacts, apps, subs, audit] = await Promise.all([
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN draft = 0 THEN 1 ELSE 0 END) AS live FROM blogs`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active FROM services`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN active = 1 THEN 1 ELSE 0 END) AS active FROM careers`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total FROM case_studies`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread FROM contacts`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread FROM applications`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total FROM subscribers WHERE status = 'active'`).first(),
            env.DB.prepare(`SELECT admin_email, action, target, created_at FROM audit_logs ORDER BY created_at DESC LIMIT 12`).all(),
          ]);
          return jsonResponse({
            status: 'ok',
            blogs,
            services,
            careers,
            caseStudies: cases,
            contacts,
            applications: apps,
            subscribers: subs,
            audit: audit.results,
          });
        }

        // ---- Site Settings ----
        if (path === '/api/admin/settings' && request.method === 'GET') {
          const row = await env.DB.prepare(`SELECT value_json, updated_at, updated_by FROM site_settings WHERE key = 'global'`).first<{
            value_json: string;
            updated_at: string;
            updated_by: string;
          }>();
          return jsonResponse({
            status: 'ok',
            settings: row ? JSON.parse(row.value_json) : null,
            updatedAt: row?.updated_at || null,
            updatedBy: row?.updated_by || null,
          });
        }

        if (path === '/api/admin/settings' && request.method === 'PUT') {
          const body = await request.json();
          await env.DB.prepare(
            `INSERT INTO site_settings (key, value_json, updated_at, updated_by)
             VALUES ('global', ?, datetime('now'), ?)
             ON CONFLICT(key) DO UPDATE SET value_json = excluded.value_json, updated_at = datetime('now'), updated_by = excluded.updated_by`
          )
            .bind(JSON.stringify(body), admin.email)
            .run();
          await logAudit(env, admin.email, 'UPDATE_SETTINGS', 'global');
          return jsonResponse({ status: 'ok', message: 'Site settings saved.' });
        }

        // ---- Blogs Full CRUD ----
        if (path === '/api/admin/blogs' && request.method === 'GET') {
          const q = (url.searchParams.get('q') || '').trim().toLowerCase();
          const pillar = (url.searchParams.get('pillar') || '').trim();
          const status = (url.searchParams.get('status') || '').trim();
          let sql = `SELECT slug, title, description, pillar, tags_json, author, publish_date, read_time, featured, draft, hero_image, thumbnail, banner_mid, banner_cta, cta_service, cta_headline, cta_subtext, updated_at FROM blogs WHERE 1=1`;
          const binds: unknown[] = [];
          if (pillar && pillar !== 'All') {
            sql += ` AND pillar = ?`;
            binds.push(pillar);
          }
          if (status === 'live') sql += ` AND draft = 0`;
          if (status === 'draft') sql += ` AND draft = 1`;
          if (q) {
            sql += ` AND (LOWER(title) LIKE ? OR LOWER(slug) LIKE ?)`;
            binds.push(`%${q}%`, `%${q}%`);
          }
          sql += ` ORDER BY publish_date DESC LIMIT 300`;
          const stmt = binds.length ? env.DB.prepare(sql).bind(...binds) : env.DB.prepare(sql);
          const { results } = await stmt.all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path.startsWith('/api/admin/blogs/') && request.method === 'GET') {
          const slug = decodeURIComponent(path.slice('/api/admin/blogs/'.length));
          const row = await env.DB.prepare(`SELECT * FROM blogs WHERE slug = ?`).bind(slug).first();
          if (!row) return jsonResponse({ status: 'error', message: 'Blog not found' }, 404);
          return jsonResponse({ status: 'ok', item: row });
        }

        if (path === '/api/admin/blogs' && request.method === 'POST') {
          const b = (await request.json()) as Record<string, unknown>;
          const title = String(b.title || '').trim();
          const slug = slugify(String(b.slug || title));
          if (!title || !slug) return jsonResponse({ status: 'error', message: 'Title and slug are required.' }, 400);

          await env.DB.prepare(
            `INSERT INTO blogs (slug, title, description, pillar, tags_json, author, publish_date, read_time, featured, draft, hero_image, thumbnail, banner_mid, banner_cta, cta_service, cta_headline, cta_subtext, faqs_json, body_md, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(slug) DO UPDATE SET
               title = excluded.title, description = excluded.description, pillar = excluded.pillar,
               tags_json = excluded.tags_json, author = excluded.author, publish_date = excluded.publish_date,
               read_time = excluded.read_time, featured = excluded.featured, draft = excluded.draft,
               hero_image = excluded.hero_image, thumbnail = excluded.thumbnail, banner_mid = excluded.banner_mid,
               banner_cta = excluded.banner_cta, cta_service = excluded.cta_service, cta_headline = excluded.cta_headline,
               cta_subtext = excluded.cta_subtext, faqs_json = excluded.faqs_json, body_md = excluded.body_md,
               updated_at = datetime('now')`
          )
            .bind(
              slug,
              title,
              String(b.description || ''),
              String(b.pillar || 'Web Development & E-Commerce'),
              safeJsonStr(b.tags_json ?? b.tags, '[]'),
              String(b.author || 'RDS Group Editorial Team'),
              String(b.publish_date || new Date().toISOString().split('T')[0]),
              String(b.read_time || '6 min read'),
              b.featured ? 1 : 0,
              b.draft ? 1 : 0,
              String(b.hero_image || ''),
              String(b.thumbnail || ''),
              String(b.banner_mid || ''),
              String(b.banner_cta || ''),
              String(b.cta_service || 'web-development'),
              String(b.cta_headline || ''),
              String(b.cta_subtext || ''),
              safeJsonStr(b.faqs_json ?? b.faqs, '[]'),
              String(b.body_md || '')
            )
            .run();
          await logAudit(env, admin.email, 'SAVE_BLOG', slug);
          return jsonResponse({ status: 'ok', slug, message: 'Blog saved.' });
        }

        if (path.startsWith('/api/admin/blogs/') && request.method === 'DELETE') {
          const slug = decodeURIComponent(path.slice('/api/admin/blogs/'.length));
          await env.DB.prepare(`DELETE FROM blogs WHERE slug = ?`).bind(slug).run();
          await logAudit(env, admin.email, 'DELETE_BLOG', slug);
          return jsonResponse({ status: 'ok', message: 'Blog deleted.' });
        }

        // ---- Services Full CRUD ----
        if (path === '/api/admin/services' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM services ORDER BY sort_order ASC`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/services' && request.method === 'POST') {
          const s = (await request.json()) as Record<string, unknown>;
          const title = String(s.title || '').trim();
          const slug = slugify(String(s.slug || title));
          if (!title || !slug) return jsonResponse({ status: 'error', message: 'Title and slug required.' }, 400);

          await env.DB.prepare(
            `INSERT INTO services (slug, title, seo_title, description, category, badge, hero_heading, hero_highlight, hero_subheading, lottie, icon, sort_order, active, related_pillar, highlights_json, deliverables_json, process_json, faqs_json, body_md, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(slug) DO UPDATE SET
               title = excluded.title, seo_title = excluded.seo_title, description = excluded.description,
               category = excluded.category, badge = excluded.badge, hero_heading = excluded.hero_heading,
               hero_highlight = excluded.hero_highlight, hero_subheading = excluded.hero_subheading,
               lottie = excluded.lottie, icon = excluded.icon, sort_order = excluded.sort_order,
               active = excluded.active, related_pillar = excluded.related_pillar,
               highlights_json = excluded.highlights_json, deliverables_json = excluded.deliverables_json,
               process_json = excluded.process_json, faqs_json = excluded.faqs_json, body_md = excluded.body_md,
               updated_at = datetime('now')`
          )
            .bind(
              slug,
              title,
              String(s.seo_title || title),
              String(s.description || ''),
              String(s.category || 'Tech Services'),
              String(s.badge || ''),
              String(s.hero_heading || ''),
              String(s.hero_highlight || ''),
              String(s.hero_subheading || ''),
              String(s.lottie || '/animations/dev.json'),
              String(s.icon || '⚙️'),
              Number(s.sort_order || 1),
              s.active ? 1 : 0,
              String(s.related_pillar || ''),
              safeJsonStr(s.highlights_json ?? s.highlights, '[]'),
              safeJsonStr(s.deliverables_json ?? s.deliverables, '[]'),
              safeJsonStr(s.process_json ?? s.process, '[]'),
              safeJsonStr(s.faqs_json ?? s.faqs, '[]'),
              String(s.body_md || '')
            )
            .run();
          await logAudit(env, admin.email, 'SAVE_SERVICE', slug);
          return jsonResponse({ status: 'ok', slug, message: 'Service saved.' });
        }

        if (path.startsWith('/api/admin/services/') && request.method === 'DELETE') {
          const slug = decodeURIComponent(path.slice('/api/admin/services/'.length));
          await env.DB.prepare(`DELETE FROM services WHERE slug = ?`).bind(slug).run();
          await logAudit(env, admin.email, 'DELETE_SERVICE', slug);
          return jsonResponse({ status: 'ok', message: 'Service deleted.' });
        }

        // ---- Careers Full CRUD ----
        if (path === '/api/admin/careers' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM careers ORDER BY posted_date DESC`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/careers' && request.method === 'POST') {
          const c = (await request.json()) as Record<string, unknown>;
          const role = String(c.role || '').trim();
          const slug = slugify(String(c.slug || role));
          if (!role || !slug) return jsonResponse({ status: 'error', message: 'Role and slug required.' }, 400);

          await env.DB.prepare(
            `INSERT INTO careers (slug, role, location, type, experience, department, active, posted_date, summary, requirements_json, body_md, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(slug) DO UPDATE SET
               role = excluded.role, location = excluded.location, type = excluded.type,
               experience = excluded.experience, department = excluded.department, active = excluded.active,
               posted_date = excluded.posted_date, summary = excluded.summary,
               requirements_json = excluded.requirements_json, body_md = excluded.body_md,
               updated_at = datetime('now')`
          )
            .bind(
              slug,
              role,
              String(c.location || 'Lucknow'),
              String(c.type || 'Full-Time'),
              String(c.experience || ''),
              String(c.department || 'Engineering'),
              c.active ? 1 : 0,
              String(c.posted_date || new Date().toISOString().split('T')[0]),
              String(c.summary || ''),
              safeJsonStr(c.requirements_json ?? c.requirements, '[]'),
              String(c.body_md || '')
            )
            .run();
          await logAudit(env, admin.email, 'SAVE_CAREER', slug);
          return jsonResponse({ status: 'ok', slug, message: 'Job opening saved.' });
        }

        if (path.startsWith('/api/admin/careers/') && request.method === 'DELETE') {
          const slug = decodeURIComponent(path.slice('/api/admin/careers/'.length));
          await env.DB.prepare(`DELETE FROM careers WHERE slug = ?`).bind(slug).run();
          await logAudit(env, admin.email, 'DELETE_CAREER', slug);
          return jsonResponse({ status: 'ok', message: 'Job opening deleted.' });
        }

        // ---- Case Studies Full CRUD ----
        if (path === '/api/admin/case-studies' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM case_studies ORDER BY sort_order ASC`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/case-studies' && request.method === 'POST') {
          const cs = (await request.json()) as Record<string, unknown>;
          const title = String(cs.title || '').trim();
          const slug = slugify(String(cs.slug || `${cs.client || ''}-${title}`));
          if (!title || !slug) return jsonResponse({ status: 'error', message: 'Title and slug required.' }, 400);

          await env.DB.prepare(
            `INSERT INTO case_studies (slug, title, client, industry, service, summary, metrics_json, stack_json, lottie, sort_order, body_md, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, datetime('now'))
             ON CONFLICT(slug) DO UPDATE SET
               title = excluded.title, client = excluded.client, industry = excluded.industry,
               service = excluded.service, summary = excluded.summary, metrics_json = excluded.metrics_json,
               stack_json = excluded.stack_json, lottie = excluded.lottie, sort_order = excluded.sort_order,
               body_md = excluded.body_md, updated_at = datetime('now')`
          )
            .bind(
              slug,
              title,
              String(cs.client || ''),
              String(cs.industry || ''),
              String(cs.service || ''),
              String(cs.summary || ''),
              safeJsonStr(cs.metrics_json ?? cs.metrics, '[]'),
              safeJsonStr(cs.stack_json ?? cs.stack, '[]'),
              String(cs.lottie || '/animations/dev.json'),
              Number(cs.sort_order || 1),
              String(cs.body_md || '')
            )
            .run();
          await logAudit(env, admin.email, 'SAVE_CASE_STUDY', slug);
          return jsonResponse({ status: 'ok', slug, message: 'Case study saved.' });
        }

        if (path.startsWith('/api/admin/case-studies/') && request.method === 'DELETE') {
          const slug = decodeURIComponent(path.slice('/api/admin/case-studies/'.length));
          await env.DB.prepare(`DELETE FROM case_studies WHERE slug = ?`).bind(slug).run();
          await logAudit(env, admin.email, 'DELETE_CASE_STUDY', slug);
          return jsonResponse({ status: 'ok', message: 'Case study deleted.' });
        }

        // ---- Media Library (R2) ----
        if (path === '/api/admin/media' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM media ORDER BY created_at DESC LIMIT 200`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/media' && request.method === 'POST') {
          const formData = await request.formData();
          const entry: unknown = formData.get('file');
          const file = entry instanceof File ? entry : null;
          if (!file) return jsonResponse({ status: 'error', message: 'File required.' }, 400);
          if (!ALLOWED_MEDIA_TYPES.has(file.type)) {
            return jsonResponse({ status: 'error', message: 'Allowed types: WebP, PNG, JPG, SVG, GIF.' }, 400);
          }
          if (file.size > MAX_MEDIA_BYTES) return jsonResponse({ status: 'error', message: 'Max file size is 5 MB.' }, 400);

          const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
          const key = `uploads/${Date.now()}-${safeName}`;
          await env.RESUMES.put(key, await file.arrayBuffer(), { httpMetadata: { contentType: file.type } });
          await env.DB.prepare(`INSERT INTO media (key, filename, content_type, size, uploaded_by) VALUES (?, ?, ?, ?, ?)`)
            .bind(key, safeName, file.type, file.size, admin.email)
            .run();
          await logAudit(env, admin.email, 'UPLOAD_MEDIA', key);
          return jsonResponse({ status: 'ok', key, url: `/api/media/${encodeURIComponent(key)}`, filename: safeName });
        }

        if (path === '/api/admin/media' && request.method === 'DELETE') {
          const key = url.searchParams.get('key') || '';
          if (!key.startsWith('uploads/')) return jsonResponse({ status: 'error', message: 'Invalid key.' }, 400);
          await env.RESUMES.delete(key);
          await env.DB.prepare(`DELETE FROM media WHERE key = ?`).bind(key).run();
          await logAudit(env, admin.email, 'DELETE_MEDIA', key);
          return jsonResponse({ status: 'ok' });
        }

        // ---- Leads / Contact Enquiries ----
        if (path === '/api/admin/contacts' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM contacts ORDER BY created_at DESC LIMIT 300`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/contacts/status' && request.method === 'POST') {
          const { id, status, notes } = (await request.json()) as { id: number; status: string; notes?: string };
          const valid = ['new', 'contacted', 'qualified', 'won', 'closed'];
          if (!id || !valid.includes(status)) return jsonResponse({ status: 'error', message: 'Invalid status' }, 400);
          await env.DB.prepare(`UPDATE contacts SET status = ?, notes = COALESCE(?, notes), updated_at = datetime('now') WHERE id = ?`)
            .bind(status, notes ?? null, id)
            .run();
          await logAudit(env, admin.email, 'UPDATE_LEAD', `#${id} -> ${status}`);
          return jsonResponse({ status: 'ok' });
        }

        if (path.startsWith('/api/admin/contacts/') && request.method === 'DELETE') {
          const id = Number(path.slice('/api/admin/contacts/'.length));
          if (!id) return jsonResponse({ status: 'error', message: 'Invalid id' }, 400);
          await env.DB.prepare(`DELETE FROM contacts WHERE id = ?`).bind(id).run();
          await logAudit(env, admin.email, 'DELETE_LEAD', `#${id}`);
          return jsonResponse({ status: 'ok' });
        }

        // ---- Job Applications ----
        if (path === '/api/admin/applications' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM applications ORDER BY created_at DESC LIMIT 300`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/applications/status' && request.method === 'POST') {
          const { id, status, notes } = (await request.json()) as { id: number; status: string; notes?: string };
          const valid = ['new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired'];
          if (!id || !valid.includes(status)) return jsonResponse({ status: 'error', message: 'Invalid status' }, 400);
          await env.DB.prepare(`UPDATE applications SET status = ?, notes = COALESCE(?, notes), updated_at = datetime('now') WHERE id = ?`)
            .bind(status, notes ?? null, id)
            .run();
          await logAudit(env, admin.email, 'UPDATE_APPLICATION', `#${id} -> ${status}`);
          return jsonResponse({ status: 'ok' });
        }

        if (path === '/api/admin/resume' && request.method === 'GET') {
          const key = url.searchParams.get('key') || '';
          if (!key.startsWith('resumes/')) return jsonResponse({ status: 'error', message: 'Invalid key' }, 400);
          const obj = await env.RESUMES.get(key);
          if (!obj) return jsonResponse({ status: 'error', message: 'Resume not found' }, 404);
          return new Response(obj.body, {
            headers: {
              'Content-Type': obj.httpMetadata?.contentType || 'application/octet-stream',
              'Content-Disposition': `attachment; filename="${key.split('/').pop()}"`,
            },
          });
        }

        // ---- Newsletter Subscribers ----
        if (path === '/api/admin/subscribers' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 1000`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path.startsWith('/api/admin/subscribers/') && request.method === 'DELETE') {
          const id = Number(path.slice('/api/admin/subscribers/'.length));
          await env.DB.prepare(`DELETE FROM subscribers WHERE id = ?`).bind(id).run();
          return jsonResponse({ status: 'ok' });
        }

        // ---- Admin Users & Password Management ----
        if (path === '/api/admin/users' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT id, email, name, role, created_at, last_login_at FROM admins ORDER BY id ASC`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/users' && request.method === 'POST') {
          if (admin.role !== 'owner') return jsonResponse({ status: 'error', message: 'Only owners can add admin users.' }, 403);
          const b = (await request.json()) as Record<string, string>;
          const name = (b.name || '').trim();
          const email = (b.email || '').trim().toLowerCase();
          const password = b.password || '';
          const role = b.role === 'owner' ? 'owner' : 'editor';
          if (!name || !isValidEmail(email) || password.length < 10) {
            return jsonResponse({ status: 'error', message: 'Provide name, valid email, and password (10+ chars).' }, 400);
          }
          const hash = await hashPassword(password);
          await env.DB.prepare(`INSERT INTO admins (email, name, password_hash, role) VALUES (?, ?, ?, ?)`)
            .bind(email, name, hash, role)
            .run();
          await logAudit(env, admin.email, 'CREATE_ADMIN', `${email} (${role})`);
          return jsonResponse({ status: 'ok', message: 'Admin user created.' });
        }

        if (path.startsWith('/api/admin/users/') && request.method === 'DELETE') {
          if (admin.role !== 'owner') return jsonResponse({ status: 'error', message: 'Only owners can remove admins.' }, 403);
          const id = Number(path.slice('/api/admin/users/'.length));
          if (id === admin.id) return jsonResponse({ status: 'error', message: 'Cannot delete your own active account.' }, 400);
          await env.DB.prepare(`DELETE FROM admins WHERE id = ?`).bind(id).run();
          await logAudit(env, admin.email, 'DELETE_ADMIN', `#${id}`);
          return jsonResponse({ status: 'ok' });
        }

        if (path === '/api/admin/password' && request.method === 'POST') {
          const { currentPassword, newPassword } = (await request.json()) as { currentPassword: string; newPassword: string };
          if (!currentPassword || !newPassword || newPassword.length < 10) {
            return jsonResponse({ status: 'error', message: 'New password must be at least 10 characters.' }, 400);
          }
          const row = await env.DB.prepare(`SELECT password_hash FROM admins WHERE id = ?`).bind(admin.id).first<{ password_hash: string }>();
          if (!row || !(await verifyPassword(currentPassword, row.password_hash))) {
            return jsonResponse({ status: 'error', message: 'Current password is incorrect.' }, 403);
          }
          const newHash = await hashPassword(newPassword);
          await env.DB.prepare(`UPDATE admins SET password_hash = ? WHERE id = ?`).bind(newHash, admin.id).run();
          // Revoke all other sessions for security
          const curToken = getCookie(request, SESSION_COOKIE);
          const curHash = curToken ? await sha256Hex(curToken) : '';
          await env.DB.prepare(`DELETE FROM admin_sessions WHERE admin_id = ? AND token_hash != ?`).bind(admin.id, curHash).run();
          await logAudit(env, admin.email, 'CHANGE_PASSWORD', admin.email);
          return jsonResponse({ status: 'ok', message: 'Password updated and other sessions signed out.' });
        }

        // ---- Trigger Static Rebuild (Optional Cloudflare Deploy Hook) ----
        if (path === '/api/admin/deploy' && request.method === 'POST') {
          if (!env.DEPLOY_HOOK_URL) {
            return jsonResponse({
              status: 'error',
              message: 'Set DEPLOY_HOOK_URL secret in Cloudflare Workers to enable one-click static rebuilds.',
            }, 400);
          }
          const r = await fetch(env.DEPLOY_HOOK_URL, { method: 'POST' });
          await logAudit(env, admin.email, 'TRIGGER_DEPLOY', `HTTP ${r.status}`);
          return jsonResponse({ status: 'ok', message: `Rebuild triggered (HTTP ${r.status}).` });
        }

        // ---- Export Full Site Backup JSON ----
        if (path === '/api/admin/export' && request.method === 'GET') {
          const [settings, blogs, services, careers, caseStudies, contacts, applications, subscribers] = await Promise.all([
            env.DB.prepare(`SELECT * FROM site_settings`).all(),
            env.DB.prepare(`SELECT * FROM blogs`).all(),
            env.DB.prepare(`SELECT * FROM services`).all(),
            env.DB.prepare(`SELECT * FROM careers`).all(),
            env.DB.prepare(`SELECT * FROM case_studies`).all(),
            env.DB.prepare(`SELECT * FROM contacts`).all(),
            env.DB.prepare(`SELECT * FROM applications`).all(),
            env.DB.prepare(`SELECT * FROM subscribers`).all(),
          ]);
          await logAudit(env, admin.email, 'EXPORT_BACKUP', 'full-json');
          return new Response(
            JSON.stringify(
              {
                exportedAt: new Date().toISOString(),
                settings: settings.results,
                blogs: blogs.results,
                services: services.results,
                careers: careers.results,
                caseStudies: caseStudies.results,
                contacts: contacts.results,
                applications: applications.results,
                subscribers: subscribers.results,
              },
              null,
              2
            ),
            {
              headers: {
                'Content-Type': 'application/json',
                'Content-Disposition': `attachment; filename="rds-group-backup-${new Date().toISOString().split('T')[0]}.json"`,
              },
            }
          );
        }

        return jsonResponse({ status: 'error', message: 'Admin endpoint not found' }, 404);
      }

      return jsonResponse({ status: 'error', message: 'Not found' }, 404);
    } catch (err) {
      console.error('Worker API error:', err);
      return jsonResponse({ status: 'error', message: 'Internal server error' }, 500);
    }
  },
};
