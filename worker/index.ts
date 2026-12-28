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
}

const MAX_RESUME_BYTES = 5 * 1024 * 1024; // 5 MB
const ALLOWED_RESUME_EXTS = ['.pdf', '.doc', '.docx'];

function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim());
}

async function verifyTurnstile(env: Env, token: string, ip: string): Promise<boolean> {
  if (!env.TURNSTILE_SECRET_KEY) return true; // Allows local dev before secret is set
  if (!token) return false;
  const form = new FormData();
  form.append('secret', env.TURNSTILE_SECRET_KEY);
  form.append('response', token);
  if (ip) form.append('remoteip', ip);
  const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST',
    body: form,
  });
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
    // Non-blocking: lead is already safely saved in D1
  }
}

function escapeHtml(input: string): string {
  return input
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isAdminAuthorized(request: Request): boolean {
  // In production, Cloudflare Access protects /admin/* and /api/admin/* and injects
  // Cf-Access-Authenticated-User-Email after verifying identity via OTP / Google SSO.
  const cfEmail = request.headers.get('Cf-Access-Authenticated-User-Email');
  if (cfEmail) return true;
  // Allow local wrangler dev requests on localhost/127.0.0.1 only
  const url = new URL(request.url);
  return url.hostname === 'localhost' || url.hostname === '127.0.0.1';
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const path = url.pathname;

    // Only intercept /api/* — everything else is served directly as 100% static assets
    if (!path.startsWith('/api/')) {
      return env.ASSETS.fetch(request);
    }

    const ip = request.headers.get('CF-Connecting-IP') || '';

    try {
      // ===== POST /api/contact =====
      if (path === '/api/contact' && request.method === 'POST') {
        const body = (await request.json()) as Record<string, string>;
        if (body.website) return jsonResponse({ status: 'ok', message: 'Message received.' }); // Honeypot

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
             <p><strong>Page:</strong> ${escapeHtml(sourcePage)}</p>
             <p><strong>Message:</strong><br/>${escapeHtml(message).replaceAll('\n', '<br/>')}</p>`
          )
        );

        return jsonResponse({ status: 'ok', message: 'Thank you! Our team will respond within 24 hours.' });
      }

      // ===== POST /api/newsletter =====
      if (path === '/api/newsletter' && request.method === 'POST') {
        const body = (await request.json()) as Record<string, string>;
        const email = (body.email || '').trim().toLowerCase().slice(0, 160);
        const sourcePage = (body.source_page || '/').trim().slice(0, 200);

        if (!isValidEmail(email)) {
          return jsonResponse({ status: 'error', message: 'Please enter a valid email address.' }, 400);
        }

        await env.DB.prepare(
          `INSERT INTO subscribers (email, source_page, status) VALUES (?, ?, 'active')
           ON CONFLICT(email) DO UPDATE SET status = 'active'`
        )
          .bind(email, sourcePage)
          .run();

        return jsonResponse({ status: 'ok', message: 'Subscribed! Weekly growth insights coming your way.' });
      }

      // ===== POST /api/apply (Job Applications + R2 Resume Upload) =====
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
        if (!ALLOWED_RESUME_EXTS.includes(ext)) {
          return jsonResponse({ status: 'error', message: 'Resume must be PDF, DOC, or DOCX.' }, 400);
        }
        if (file.size > MAX_RESUME_BYTES) {
          return jsonResponse({ status: 'error', message: 'Resume must be 5 MB or smaller.' }, 400);
        }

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
             <p><strong>Resume:</strong> ${escapeHtml(safeName)} (${Math.round(file.size / 1024)} KB) — available in /admin</p>
             <p><strong>Note:</strong><br/>${escapeHtml(message).replaceAll('\n', '<br/>')}</p>`
          )
        );

        return jsonResponse({ status: 'ok', message: 'Application submitted! Our hiring team will reach out soon.' });
      }

      // ===== PROTECTED ADMIN ENDPOINTS (/api/admin/*) =====
      if (path.startsWith('/api/admin/')) {
        if (!isAdminAuthorized(request)) {
          return jsonResponse({ status: 'error', message: 'Unauthorized. Protect /admin and /api/admin with Cloudflare Access.' }, 401);
        }

        if (path === '/api/admin/summary' && request.method === 'GET') {
          const [contacts, apps, subs] = await Promise.all([
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread FROM contacts`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total, SUM(CASE WHEN status = 'new' THEN 1 ELSE 0 END) AS unread FROM applications`).first(),
            env.DB.prepare(`SELECT COUNT(*) AS total FROM subscribers WHERE status = 'active'`).first(),
          ]);
          return jsonResponse({ status: 'ok', contacts, applications: apps, subscribers: subs });
        }

        if (path === '/api/admin/contacts' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM contacts ORDER BY created_at DESC LIMIT 200`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/contacts/status' && request.method === 'POST') {
          const { id, status, notes } = (await request.json()) as { id: number; status: string; notes?: string };
          const valid = ['new', 'contacted', 'qualified', 'won', 'closed'];
          if (!id || !valid.includes(status)) return jsonResponse({ status: 'error', message: 'Invalid status' }, 400);
          await env.DB.prepare(`UPDATE contacts SET status = ?, notes = COALESCE(?, notes), updated_at = datetime('now') WHERE id = ?`)
            .bind(status, notes ?? null, id)
            .run();
          return jsonResponse({ status: 'ok' });
        }

        if (path === '/api/admin/applications' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM applications ORDER BY created_at DESC LIMIT 200`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        if (path === '/api/admin/applications/status' && request.method === 'POST') {
          const { id, status } = (await request.json()) as { id: number; status: string };
          const valid = ['new', 'reviewing', 'shortlisted', 'interview', 'rejected', 'hired'];
          if (!id || !valid.includes(status)) return jsonResponse({ status: 'error', message: 'Invalid status' }, 400);
          await env.DB.prepare(`UPDATE applications SET status = ?, updated_at = datetime('now') WHERE id = ?`)
            .bind(status, id)
            .run();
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

        if (path === '/api/admin/subscribers' && request.method === 'GET') {
          const { results } = await env.DB.prepare(`SELECT * FROM subscribers ORDER BY created_at DESC LIMIT 1000`).all();
          return jsonResponse({ status: 'ok', items: results });
        }

        return jsonResponse({ status: 'error', message: 'Admin route not found' }, 404);
      }

      return jsonResponse({ status: 'error', message: 'Not found' }, 404);
    } catch (err) {
      console.error('Worker API error:', err);
      return jsonResponse({ status: 'error', message: 'Internal server error' }, 500);
    }
  },
};
