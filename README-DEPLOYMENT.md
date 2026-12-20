# RDS Group Website — Redesigned Build (continued)

## Technology retained
Static HTML pages, CSS, vanilla JavaScript, PHP endpoints and JSON storage. No framework, database, Firebase or Node runtime is required.

## Before deployment
1. Back up the live website and all existing JSON files.
2. Upload the contents of this package into `public_html`.
3. Use PHP 8.1+ (8.2 recommended) with Fileinfo enabled.
4. Confirm HTTPS is active.
5. Confirm PHP can write to `private/admin_users.json`, `assets/data/cms/*.json` and `uploads/`. Use the least permissive writable permissions supported by Hostinger; never use 777.
6. Confirm `/private/`, `/assets/data/` and `/_legacy_backup/` are denied over HTTP. If `.htaccess` is not honored, move private storage outside the document root and update `api/bootstrap.php`.
7. This package contains a pre-created Super Admin account. Use the credentials supplied separately in the handoff message. Change the password immediately after the first login. The first-time setup page is locked once the account exists.
8. Sign in at `/admin/login.php`.

## Admin capabilities
Dashboard, website settings, services, blogs, careers, portfolio, clients, testimonials, page-content key/value records, navigation, enquiry/application review, image upload (JPG/PNG/WebP/GIF; max 8 MB), publish/unpublish, and password change. Collections are stored as JSON under `assets/data/cms/`.

## Data preservation
Original `assets/data/blogs.json`, `careers.json` and `contacts.json` remain in the package. The CMS copies are the active admin-managed data. Blog and career saves are synchronized back to the legacy JSON files. Keep a backup before the first CMS edit.

## Important production notes
- The admin can manage all CMS collections, but not every existing hard-coded sentence/section in the original HTML/JavaScript has been converted to an editable CMS field yet. The `pages` collection supports page/key/value content overrides where a matching `data-cms-key` is placed in markup.
- Image upload supports image assets only. Resume file upload is not enabled; the career application form currently records applicant details without accepting a resume attachment.
- SVG uploads are screened for common active-content patterns, but only upload trusted SVG files.
- JSON storage is suitable for a modest brochure website. For high traffic or many simultaneous edits, use file backups and avoid concurrent editing of the same collection.
- Test every page, form, admin workflow, theme, mobile navigation and all existing service URLs on the actual Hostinger account before replacing the live site.


## Initial administrator
The initial Super Admin is pre-provisioned in `private/admin_users.json` with a PHP password hash. The plaintext password is not stored in the project. Use the separately supplied credential, then change it from Dashboard → Change administrator password immediately. If the credentials are lost, use the documented secure recovery procedure rather than editing public files.

## Page content editing
Use Admin → Page content. The page slug is `home`, `about`, `services`, or another page filename without `.html`. The selector must match an element on that page. Plain text is the default. Keep markup out of content fields unless you fully trust and review it.
