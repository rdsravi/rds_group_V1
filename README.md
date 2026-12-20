# RDS Group Website

Responsive corporate website and JSON-backed admin CMS for RDS Group.

## Technology
- HTML5
- CSS3
- Vanilla JavaScript
- PHP 8.1+ (8.2 recommended)
- JSON file storage
- Hostinger or another PHP-enabled Apache hosting environment

No framework, database, Firebase, Node.js runtime or build step is required.

## Public pages
- `index.html` — Home
- `about.html` — About
- `services.html` — Services directory
- `services/*.html` — 11 individual service pages
- `blogs.html` — Blog listing and article details
- `career.html` — Careers and job details
- `contact.html` — Contact form

## Admin
- First-time setup: `/admin/setup.php`
- Login: `/admin/login.php`
- Dashboard: `/admin/index.php`

The first administrator creates a User ID and a password of at least 12 characters. Setup disables after the first account has been created. Admin authentication uses PHP sessions and password hashing. Never share the password or place it in source code.

## CMS data
JSON collections are stored under `assets/data/cms/`. Admin modules cover website settings, services, blogs, careers, portfolio, clients, testimonials, page content, navigation, media, enquiries and applications. Existing legacy blog, career and contact JSON files are retained. Blog and career edits synchronize with their legacy JSON files.

## Page content overrides
The Page Content module accepts a CSS selector and replacement value. Example: `.home-about-content h2`. For trusted HTML content, use the advanced JSON editor and set `html: true`. For meta tags, set `attribute: "content"` and use a selector such as `meta[name="description"]`.

## Deployment
See `README-DEPLOYMENT.md` for the full Hostinger upload, permissions, security, backup and first-login checklist.
