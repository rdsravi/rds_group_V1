# Deploying RDS Group V2 on Cloudflare Free ($0/month)

This project ships a **100% static Astro website** on **Cloudflare Workers with Static Assets** plus a **built-in login-based Admin Dashboard (`/admin/`)** backed by **Cloudflare D1 + R2** (no PHP, no plaintext passwords, no external CMS required).

---

## 1. Local Full-Stack Test (Website + Login Admin Panel)

```bash
npm install
npm run build
npm run cf:d1:local          # Create auth, CMS & lead tables locally
npm run cf:d1:seed:local     # Load site settings, 11 services, 100 blogs, careers & case studies
npx wrangler dev             # Open http://localhost:8787/admin/
```

On first visit to `/admin/`, you will see the **First-Time Owner Setup** screen to create your secure admin email and password (hashed with **PBKDF2-SHA256 + 16-byte random salt**).

---

## 2. Create Free Cloudflare Resources (One-Time Production Setup)

1. Login with Wrangler:
   ```bash
   npx wrangler login
   ```
2. Create **D1 SQLite Database** (Free: 5 GB, 5M reads/day, 100K writes/day):
   ```bash
   npx wrangler d1 create rds-group-db
   ```
   Paste the returned `database_id` into `wrangler.jsonc`.
3. Create tables & seed all existing site content:
   ```bash
   npm run cf:d1:init
   npm run cf:d1:seed
   ```
4. Create **R2 Bucket** for resume PDFs & uploaded banners/thumbnails (Free: 10 GB, zero egress):
   ```bash
   npx wrangler r2 bucket create rds-group-resumes
   ```
5. *(Recommended)* Add optional secrets:
   ```bash
   npx wrangler secret put TURNSTILE_SECRET_KEY   # Anti-spam for public forms
   npx wrangler secret put RESEND_API_KEY         # Instant lead/application email alerts
   npx wrangler secret put DEPLOY_HOOK_URL        # Enables one-click "Rebuild Live Site" button in /admin
   ```

---

## 3. Deploy to Cloudflare

### CLI Deploy
```bash
npm run cf:deploy
```

### Auto-Deploy From GitHub
1. Cloudflare Dashboard → **Workers & Pages → Create → Workers → Import GitHub Repo**.
2. Build command: `npm run build`
3. Deploy command: `npx wrangler deploy`
4. Attach your custom domain: `rdsgrouporg.com`.

---

## 4. Built-in Admin Dashboard Security (`/admin/`)

- **Zero hardcoded passwords** anywhere in git or code.
- **One-time Owner Setup** locked immediately once the first admin account is created.
- **PBKDF2-SHA256 (50K iterations + random salt)** password hashing with timing-safe comparison.
- **HttpOnly, Secure, SameSite=Lax** cookie sessions stored as SHA-256 hashes in D1 (`7-day` TTL).
- **Brute-force protection:** 15-minute lockout after 5 failed login attempts per IP/email.
- **Role-based users:** Owners can add/remove `owner` and `editor` accounts and view the audit log.
- **Optional extra layer:** You can also enable **Cloudflare Access** in front of `/admin/*` for Zero Trust SSO/OTP on top of the built-in login.

### Everything Managed Inside `/admin/`
- **Dashboard:** Live KPIs + recent admin activity audit log
- **Site Settings:** Brand, tagline, contact info, WhatsApp, address, socials, hero slides, stats, testimonials
- **Blogs (100+):** Search, filter by pillar/status, full CRUD, R2 uploads for all 4 banners/thumbnails, FAQs, draft/live toggle
- **Services (11+):** Full CRUD for titles, SEO meta, hero copy, Lottie paths, highlights, deliverables, FAQs
- **Careers:** Full CRUD + active/closed toggle
- **Case Studies:** Full CRUD
- **Media Library (R2):** Upload WebP/PNG/JPG/SVG/GIF, copy URL, delete
- **Contact Leads CRM:** Status pipeline (`new → contacted → qualified → won → closed`), delete, CSV export
- **Job Applications:** Status tracking + secure R2 resume PDF downloads
- **Newsletter Subscribers:** View, remove, CSV export
- **Security & Users:** Change password (revokes other sessions), manage users, export full JSON backup, trigger static rebuild

---

## 5. Keeping Public Static HTML in Sync

Your public pages are **100% static HTML** for maximum Google SEO and speed. When you update content inside `/admin/`:
- Incoming **leads, job applications, subscribers, and media uploads** update **instantly** in D1/R2.
- To publish edits to **Settings / Blogs / Services / Careers / Case Studies** into the pre-rendered static HTML, either click **Backup JSON** → commit, or configure `DEPLOY_HOOK_URL` (Cloudflare Workers Builds hook) and/or connect `.pages.yml` on [pagescms.org](https://pagescms.org) for direct GitHub commits + auto-rebuilds.

---

## 6. Post-Launch SEO Checklist
1. Enable **Cloudflare Web Analytics** (free, cookieless).
2. Verify `rdsgrouporg.com` in **Google Search Console** & **Bing Webmaster Tools**.
3. Submit sitemap: `https://rdsgrouporg.com/sitemap-index.xml`.
