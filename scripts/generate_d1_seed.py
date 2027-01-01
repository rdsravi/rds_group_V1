#!/usr/bin/env python3
"""
Generate db/seed_content.sql from src/content/* so all Site Settings,
11 Services, 100 Blogs, 3 Careers, and 3 Case Studies load instantly
into the login-protected Cloudflare D1 Admin Dashboard.
"""
import os, json, re

def sql_str(s):
    if s is None:
        return "NULL"
    return "'" + str(s).replace("'", "''") + "'"

def parse_md(path):
    raw = open(path, "r", encoding="utf-8").read()
    m = re.match(r"^---\n(.*?)\n---\n(.*)$", raw, re.S)
    if not m:
        raise ValueError(f"Invalid frontmatter in {path}")
    fm = {}
    for line in m.group(1).splitlines():
        if not line.strip() or ":" not in line:
            continue
        k, v = line.split(":", 1)
        k = k.strip()
        v = v.strip()
        try:
            fm[k] = json.loads(v)
        except Exception:
            fm[k] = v.strip('"').strip("'")
    body = m.group(2).strip()
    return fm, body

lines = [
    "-- Auto-generated seed data from src/content/* for RDS Group V2 Admin Dashboard",
    "-- Run locally:  npm run cf:d1:seed:local",
    "-- Run remotely: npm run cf:d1:seed",
    "",
]

# 1. Site settings
site = json.load(open("src/content/settings/site.json", "r", encoding="utf-8"))
lines.append(
    f"INSERT OR IGNORE INTO site_settings (key, value_json, updated_by) "
    f"VALUES ('global', {sql_str(json.dumps(site, ensure_ascii=False))}, 'seed');"
)
lines.append("")

# 2. Services
for f in sorted(os.listdir("src/content/services")):
    if not f.endswith(".md"): continue
    slug = f[:-3]
    fm, body = parse_md(os.path.join("src/content/services", f))
    lines.append(
        "INSERT OR IGNORE INTO services "
        "(slug, title, seo_title, description, category, badge, hero_heading, hero_highlight, hero_subheading, lottie, icon, sort_order, active, related_pillar, highlights_json, deliverables_json, process_json, faqs_json, body_md) "
        f"VALUES ({sql_str(slug)}, {sql_str(fm.get('title',''))}, {sql_str(fm.get('seoTitle',''))}, {sql_str(fm.get('description',''))}, "
        f"{sql_str(fm.get('category','Tech Services'))}, {sql_str(fm.get('badge',''))}, {sql_str(fm.get('heroHeading',''))}, "
        f"{sql_str(fm.get('heroHighlight',''))}, {sql_str(fm.get('heroSubheading',''))}, {sql_str(fm.get('lottie',''))}, "
        f"{sql_str(fm.get('icon',''))}, {int(fm.get('order',1))}, {1 if fm.get('active',True) else 0}, {sql_str(fm.get('relatedPillar',''))}, "
        f"{sql_str(json.dumps(fm.get('highlights',[]), ensure_ascii=False))}, "
        f"{sql_str(json.dumps(fm.get('deliverables',[]), ensure_ascii=False))}, "
        f"{sql_str(json.dumps(fm.get('process',[]), ensure_ascii=False))}, "
        f"{sql_str(json.dumps(fm.get('faqs',[]), ensure_ascii=False))}, {sql_str(body)});"
    )
lines.append("")

# 3. Careers
for f in sorted(os.listdir("src/content/careers")):
    if not f.endswith(".md"): continue
    slug = f[:-3]
    fm, body = parse_md(os.path.join("src/content/careers", f))
    lines.append(
        "INSERT OR IGNORE INTO careers "
        "(slug, role, location, type, experience, department, active, posted_date, summary, requirements_json, body_md) "
        f"VALUES ({sql_str(slug)}, {sql_str(fm.get('role',''))}, {sql_str(fm.get('location',''))}, {sql_str(fm.get('type','Full-Time'))}, "
        f"{sql_str(fm.get('experience',''))}, {sql_str(fm.get('department','Engineering'))}, {1 if fm.get('active',True) else 0}, "
        f"{sql_str(fm.get('postedDate','2026-12-01'))}, {sql_str(fm.get('summary',''))}, "
        f"{sql_str(json.dumps(fm.get('requirements',[]), ensure_ascii=False))}, {sql_str(body)});"
    )
lines.append("")

# 4. Case Studies
for f in sorted(os.listdir("src/content/case-studies")):
    if not f.endswith(".md"): continue
    slug = f[:-3]
    fm, body = parse_md(os.path.join("src/content/case-studies", f))
    lines.append(
        "INSERT OR IGNORE INTO case_studies "
        "(slug, title, client, industry, service, summary, metrics_json, stack_json, lottie, sort_order, body_md) "
        f"VALUES ({sql_str(slug)}, {sql_str(fm.get('title',''))}, {sql_str(fm.get('client',''))}, {sql_str(fm.get('industry',''))}, "
        f"{sql_str(fm.get('service',''))}, {sql_str(fm.get('summary',''))}, "
        f"{sql_str(json.dumps(fm.get('metrics',[]), ensure_ascii=False))}, "
        f"{sql_str(json.dumps(fm.get('stack',[]), ensure_ascii=False))}, "
        f"{sql_str(fm.get('lottie','/animations/dev.json'))}, {int(fm.get('order',1))}, {sql_str(body)});"
    )
lines.append("")

# 5. Blogs (all 100!)
for f in sorted(os.listdir("src/content/blogs")):
    if not f.endswith(".md"): continue
    slug = f[:-3]
    fm, body = parse_md(os.path.join("src/content/blogs", f))
    lines.append(
        "INSERT OR IGNORE INTO blogs "
        "(slug, title, description, pillar, tags_json, author, publish_date, read_time, featured, draft, hero_image, thumbnail, banner_mid, banner_cta, cta_service, cta_headline, cta_subtext, faqs_json, body_md) "
        f"VALUES ({sql_str(slug)}, {sql_str(fm.get('title',''))}, {sql_str(fm.get('description',''))}, {sql_str(fm.get('pillar',''))}, "
        f"{sql_str(json.dumps(fm.get('tags',[]), ensure_ascii=False))}, {sql_str(fm.get('author','RDS Group Editorial Team'))}, "
        f"{sql_str(fm.get('publishDate','2026-12-28'))}, {sql_str(fm.get('readTime','6 min read'))}, "
        f"{1 if fm.get('featured',False) else 0}, {1 if fm.get('draft',False) else 0}, "
        f"{sql_str(fm.get('heroImage',''))}, {sql_str(fm.get('thumbnail',''))}, {sql_str(fm.get('bannerMid',''))}, {sql_str(fm.get('bannerCta',''))}, "
        f"{sql_str(fm.get('ctaService','web-development'))}, {sql_str(fm.get('ctaHeadline',''))}, {sql_str(fm.get('ctaSubtext',''))}, "
        f"{sql_str(json.dumps(fm.get('faqs',[]), ensure_ascii=False))}, {sql_str(body)});"
    )

with open("db/seed_content.sql", "w", encoding="utf-8") as fh:
    fh.write("\n".join(lines) + "\n")

print(f"Generated db/seed_content.sql ({os.path.getsize('db/seed_content.sql') // 1024} KB)")
