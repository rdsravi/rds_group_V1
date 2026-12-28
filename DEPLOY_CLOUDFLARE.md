# Deploying RDS Group V2 on Cloudflare Free ($0/month)

This project is a **100% static Astro website** served via **Cloudflare Workers with Static Assets**, paired with a lightweight serverless Worker API (`worker/index.ts`) for Contact leads, Job Applications (+ resume uploads), Newsletter signups, and the Admin Panel.

---

## 1. Local Development

```bash
npm install
npm run dev      # Astro dev server at http://localhost:4321
npm run build    # Builds 100% static HTML into ./dist
```

---

## 2. Create Free Cloudflare Resources (One-Time Setup)

1. Install/login with Wrangler:
   ```bash
   npx wrangler login
   ```
2. Create **D1 SQLite Database** (Free: 5 GB, 5M reads/day, 100K writes/day):
   ```bash
   npx wrangler d1 create rds-group-db
   ```
   Copy the returned `database_id` into `wrangler.jsonc`.
3. Initialize D1 tables:
   ```bash
   npm run cf:d1:init
   ```
4. Create **R2 Bucket** for resume PDFs (Free: 10 GB, zero egress):
   ```bash
   npx wrangler r2 bucket create rds-group-resumes
   ```
5. *(Recommended)* Set secrets for **Turnstile anti-spam** and **Resend email notifications**:
   ```bash
   npx wrangler secret put TURNSTILE_SECRET_KEY
   npx wrangler secret put RESEND_API_KEY
   ```

---

## 3. Deploy to Cloudflare Workers Builds

### Option A: CLI Deploy
```bash
npm run cf:deploy
```

### Option B: Auto-Deploy From GitHub (Recommended for Admin CMS)
1. Go to **Cloudflare Dashboard → Workers & Pages → Create → Workers → Import GitHub Repo** (`v2` branch or merged `main`).
2. Build command: `npm run build`
3. Deploy command: `npx wrangler deploy`
4. Attach your custom domain: `rdsgrouporg.com` & `www.rdsgrouporg.com`.

---

## 4. Protect `/admin` With Cloudflare Access (Zero Passwords!)

1. Open **Cloudflare Zero Trust Dashboard → Access → Applications → Add an application (Self-hosted)**.
2. Protect paths:
   - `rdsgrouporg.com/admin/*`
   - `rdsgrouporg.com/api/admin/*`
3. Policy: **Allow** → Email equals your admin email(s). Users sign in via a one-time email code (free up to 50 users).

---

## 5. Connect the Content Admin Panel (Pages CMS)

This repo ships with `.pages.yml` configured for **100% of site content** (Site Settings, Hero, Stats, 11 Services, 100+ Blogs + Banners/Thumbnails, Careers, Case Studies).

1. Go to [pagescms.org](https://pagescms.org) and sign in with GitHub.
2. Select this repository.
3. Edit any page/blog/image in the browser → saves commit → Cloudflare auto-rebuilds in ~60 seconds!

---

## 6. Post-Launch SEO Checklist

1. Enable **Cloudflare Web Analytics** (free, cookieless) in your Cloudflare dashboard.
2. Verify `rdsgrouporg.com` in **Google Search Console** & **Bing Webmaster Tools**.
3. Submit sitemap: `https://rdsgrouporg.com/sitemap-index.xml`.
4. To publish the remaining 80 scheduled blogs gradually, flip `draft: false` in Pages CMS (4–5 posts/week recommended for healthy organic indexing).
