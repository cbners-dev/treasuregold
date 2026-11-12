# Treasure-Gold Academy Website & Admin CMS

A complete, production-ready website and content-management system for **Treasure-Gold Academy**, Igoba, Akure North, Ondo State, Nigeria.

The public site presents the school honestly and beautifully. The private admin dashboard lets authorised staff edit every word, photo and programme, manage admission enquiries, and publish school notices — without a developer or a redeploy.

---

## Contents

1. [What is included](#what-is-included)
2. [Content authenticity policy](#content-authenticity-policy)
3. [Tech stack](#tech-stack)
4. [Quick start (local)](#quick-start-local)
5. [Environment variables](#environment-variables)
6. [Available scripts](#available-scripts)
7. [Admin dashboard guide](#admin-dashboard-guide)
8. [Roles and permissions](#roles-and-permissions)
9. [Writing content](#writing-content)
10. [Data model](#data-model)
11. [Media storage](#media-storage)
12. [Email notifications](#email-notifications)
13. [Going to production](#going-to-production)
14. [Backups](#backups)
15. [Security notes](#security-notes)
16. [Accessibility and SEO](#accessibility-and-seo)
17. [Known limitations](#known-limitations)
18. [Troubleshooting](#troubleshooting)

---

## What is included

### Public website

| Page | Route | Purpose |
| --- | --- | --- |
| Home | `/` | Hero, promises, welcome, programmes, reasons to choose the school, motto, gallery preview, latest news, admission call-to-action |
| About | `/about` | Overview, vision, mission, core values, approach to learning |
| Academics | `/academics` | All three stages with individual programme pages at `/academics/[slug]` |
| Admissions | `/admissions` | Enquiry process, stages, FAQs, validated admission form, direct contact options |
| Apply online | `/apply` | Full admission application with parent/child details, reference number and optional document uploads |
| Events | `/events` | Upcoming and past school events, event detail pages and "add to calendar" downloads |
| Life at School | `/life-at-school` | Photo gallery with category filters and an accessible lightbox |
| News | `/news` | Published updates with article pages, share links and related posts |
| Contact | `/contact` | Contact cards, validated message form, optional map, privacy note |
| Privacy | `/privacy` | School-reviewed privacy policy |
| Media | `/media/[id]` | Controlled serving of uploaded images |

Also included:

- Responsive header and footer driven by school settings
- A single site-wide announcement banner (with optional schedule)
- WhatsApp floating action button and click-to-call links
- `sitemap.xml`, `robots.txt`, canonical URLs, Open Graph metadata and `School` structured data
- Custom 404 page
- Security headers and a Content Security Policy
- Accessible focus states, skip link, reduced-motion support and semantic landmarks

### Admin dashboard (`/admin`)

- Secure email/password sign-in (JWT in an httpOnly cookie, bcrypt password hashes)
- Dashboard with enquiry, news, gallery and programme statistics plus recent activity
- Admission enquiry inbox: search, filter, paginate, assign, update status, add internal notes, export CSV
- Online application pipeline: full family details, private document downloads, statuses from Submitted through Offered/Accepted, internal notes and CSV export
- Contact message inbox
- Event manager with draft/publish states, dates, venues and automatic calendar downloads
- Page content editor with repeatable section items (add, edit, reorder, hide, delete)
- Programme manager with SEO fields and its own public page
- News editor with drafts, scheduling, categories and a plain-text article renderer
- Gallery manager with direct upload, categories, featured images and publish/hide
- Media library with server-verified uploads, alt-text editing, copyable URLs and a delete guard
- Announcement manager (only one live banner at a time)
- School settings: identity, contact details, map, social links, logo, favicon, default SEO
- Staff account management with role-based access
- Append-only audit log that never stores parent data, messages or passwords
- Optional email notification for new enquiries (Resend)

---

## Content authenticity policy

This website is deliberately built **without invented school facts**.

- The only source material used was the school's own admission flyer and the details the school supplied: name, motto, address, phone numbers, and the three stages offered.
- No founding date, history, fees, results, awards, staff names, testimonials or fake news articles were invented.
- Unconfirmed details (opening hours, official email, social accounts, map location) are left blank in the database. The website hides empty optional fields automatically.
- Photographs were cropped from the school's admission flyer and are stored in `public/images/`. The crest is a **temporary low-resolution crop** — replace it with an official high-resolution file when the school provides one.
- The privacy policy describes exactly what the website actually does and avoids legal claims the school has not approved. It should still be reviewed by the school before launch.

When editing content, keep the same standard: publish only what the school has approved. The admin interface repeats this guidance where it matters.

---

## Tech stack

- **Next.js 15.1.6** (App Router, React Server Components, Server Actions)
- **React 19** and **TypeScript**
- **Tailwind CSS 3.4** with a custom navy / gold / cream design system
- **Prisma ORM** with **SQLite** in development and a provider-portable schema for **PostgreSQL** in production
- **jose** for signed JWT session cookies; **bcryptjs** for password hashing
- **Zod** for server-side validation
- **lucide-react** for icons; **framer-motion** for restrained page reveals
- No external CMS, no third-party analytics, no tracking scripts

---

## Quick start (local)

### Prerequisites

- Node.js 20 or newer (tested on Node 26)
- npm 10 or newer

### 1. Install dependencies

```bash
npm install
```

### 2. Create your environment file

```bash
cp .env.example .env
```

Then edit `.env` and set at least:

- `AUTH_SECRET` — a long random string. Generate one with:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` — the first super-admin account (use a strong password, at least 10 characters)

`.env` is gitignored and must never be committed.

### 3. Create the database and seed content

```bash
npm run db:push
npm run db:seed
```

This creates `prisma/dev.db`, seeds the eight pages, three programmes, four gallery photos, school settings and the first admin account.

### 4. Start the development server

```bash
npm run dev
```

- Public website: <http://localhost:3000>
- Admin dashboard: <http://localhost:3000/admin> (redirects to `/admin/login`)

Sign in with the `ADMIN_EMAIL` and `ADMIN_PASSWORD` from `.env`, then change the password by creating a new staff account or updating your own.

### 5. Verify before shipping

```bash
npm run typecheck
npm run lint
npm run build
```

---

## Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `DATABASE_URL` | Yes | SQLite file URL locally (`file:./dev.db`) or a PostgreSQL connection string in production |
| `NEXT_PUBLIC_SITE_URL` | Yes | Canonical site origin, used in metadata, share links and structured data |
| `AUTH_SECRET` | Yes | Signs session JWTs. Use a long random value; changing it signs everyone out |
| `SESSION_HOURS` | No | Session lifetime in hours (default `8`) |
| `ADMIN_NAME` | No | Display name for the first seeded admin |
| `ADMIN_EMAIL` | No | Email for the first seeded admin |
| `ADMIN_PASSWORD` | No | Password for the first seeded admin (minimum 10 characters) |
| `UPLOAD_DIR` | No | Local folder for uploaded images and documents (default `./uploads`) |
| `MAX_UPLOAD_MB` | No | Maximum upload size per image (default `5`) |
| `MAX_APPLICATION_FILE_MB` | No | Maximum size per application document (default `4`, three files per application) |
| `BLOB_READ_WRITE_TOKEN` | On Vercel | Private Vercel Blob token, required for browser-direct document uploads |
| `BLOB_STORE_ID` | On Vercel | Vercel Blob store id used by the server SDK |
| `RESEND_API_KEY` | No | Enables email notifications for new enquiries and applications |
| `EMAIL_FROM` | No | Verified sender for notification email |
| `SCHOOL_NOTIFY_EMAIL` | No | Recipient for new-enquiry and new-application notifications |

---

## Available scripts

| Script | What it does |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Generate the Prisma client and build for production |
| `npm run build:prod` | Generate the **PostgreSQL** Prisma client and build (used by Docker) |
| `npm start` | Start the production server |
| `npm run lint` | Run Next.js / ESLint checks |
| `npm run typecheck` | Run the TypeScript compiler with no emit |
| `npm run db:push` | Sync the Prisma schema to the local SQLite database (no migration history) |
| `npm run db:generate` | Regenerate the local (SQLite) Prisma client |
| `npm run db:generate:pg` | Generate the PostgreSQL schema copy and client |
| `npm run db:migrate:pg` | Apply PostgreSQL migrations (used by the Docker `migrate` container and Vercel setup) |
| `npm run db:setup:pg` | Generate the Postgres client, migrate and seed a hosted database (first Vercel deploy) |
| `npm run db:seed` | Seed pages, programmes, gallery, settings and the first admin |
| `npm run setup` | Install, generate, push and seed in one command |

The seed is **idempotent**: re-running it never overwrites pages, sections, items, programmes, gallery entries, settings or existing admin passwords.

---

## Admin dashboard guide

### Signing in

Go to `/admin/login`. Sessions last `SESSION_HOURS` and use a signed, httpOnly cookie. Five failed attempts from one connection or six against one account within 15 minutes trigger a temporary lockout.

### Dashboard

Shows new applications, new and total enquiries, upcoming events, published updates, visible gallery photos, published programmes, common tasks, recent enquiries and recent activity (for users allowed to see them).

### Online applications

- Applications arrive from `/apply` with a unique reference (e.g. `TGA-2026-7K2M9Q`)
- Search by reference, parent, phone, email or child's name; filter by status and programme
- Uploaded birth certificates and report cards are stored privately and can only be downloaded by signed-in staff; downloads are audited
- Update status (Submitted → Under review → Shortlisted → Offered → Accepted / Declined / Withdrawn), assign a staff member and add internal notes
- Export a filtered CSV; deleting an application and its files is restricted to super admins
- Applications are never published and no public status lookup is exposed

### Events

- Draft, publish or archive events with start/end times, venue, category, image and optional "all day" flag
- Published events appear at `/events` (upcoming and past tabs) and, when upcoming, on the home page
- Each event page offers an `.ics` calendar download for parents
- The home-page events section stays hidden until at least one upcoming event is published
- Event detail pages include `Event` structured data for search engines

### Admission enquiries

- Search by parent, phone, email or child's name
- Filter by status or programme, and paginate
- Open an enquiry to change status, assign it to a staff member and add internal notes
- Enquiries marked `SPAM` by the form's simple link heuristic are separated from `NEW`
- Users with the export capability can download a filtered CSV
- Enquiries are private and never appear on the public site

### Messages

Contact-form messages with statuses: New, Read, Replied, Archived, Spam.

### Page content

Choose a page, then edit each section:

- Eyebrow, heading, subheading, body
- Image URL and alt text
- Up to two buttons (label + URL)
- Visibility and display order
- Repeatable items (values, promises, steps, FAQs, benefits)

Section and item changes publish immediately for `PUBLISHED` pages. Use the "View site" link to check the result in another tab. Hiding a section keeps its content for later.

### Programmes

Create a stage with a name, grade range, short card description, full page description, image, display order and status. Published programmes appear on the home page, academics page, admissions page and at `/academics/<slug>`.

### News & updates

- Draft, publish or archive articles
- Schedule a future publication date (published articles with a future `publishedAt` stay hidden until that time)
- Add a category, author display name, excerpt, featured image and SEO metadata
- Slugs are generated automatically and de-duplicated
- The home-page news section stays hidden until at least one article is published

### Gallery

- Upload directly, or add an existing image by URL
- Set category, caption, alt text, display order, featured status and visibility
- Featured photos appear on the home page; published photos appear on Life at School
- Unpublish rather than delete when a parent asks for a photo to be removed, then confirm with the family

### Media library

- Upload JPEG, PNG, WebP or GIF up to `MAX_UPLOAD_MB`
- File contents are verified by magic bytes on the server, not just the filename or MIME header
- Files are stored outside `public/` and served through `/media/[id]`
- Copy an image URL to use in a page section, programme, article or gallery entry
- Alt text can be edited inline
- An image used by a gallery entry cannot be deleted until the gallery entry is removed

### Announcements

One banner can be live at a time. Enable it, optionally set a start and end time, and add an optional link. Saving a new banner as enabled automatically switches off the previous one.

### School settings

Edit school name, motto, address, phones, WhatsApp number, official email, opening hours, map embed URL, social links, logo/favicon URLs and default SEO. Empty optional fields are hidden on the public site.

### Staff accounts

Create individual accounts and assign one of three roles. The last active super admin cannot be deactivated, and you cannot remove your own super-admin access or deactivate yourself.

### Audit log

Every privileged action is recorded with the staff member, action, entity and safe metadata. Search by action, entity type or staff name. The log never stores parent phone numbers, enquiry messages, passwords or cookies.

---

## Roles and permissions

| Capability | Super Admin | Content Editor | Admissions Staff |
| --- | :---: | :---: | :---: |
| View and edit page content | ✅ | ✅ | — |
| Manage programmes, news, events, gallery, announcements | ✅ | ✅ | — |
| Manage media library | ✅ | ✅ | — |
| View enquiries, applications and messages | ✅ | ✅ | ✅ |
| Update enquiries / applications / notes | ✅ | — | ✅ |
| Export enquiries and applications | ✅ | — | ✅ |
| Delete applications and their documents | ✅ | — | — |
| Change school settings | ✅ | — | — |
| Manage staff accounts | ✅ | — | — |
| Read audit log | ✅ | — | — |

Permissions are enforced on the server in every action, not only by hiding menu items.

---

## Writing content

Bodies are plain text rendered safely — raw HTML is never injected. The renderer supports:

| Syntax | Result |
| --- | --- |
| Blank line | New paragraph |
| `## Heading` | Section heading |
| `### Heading` | Smaller heading |
| `- Item` | Bullet list |
| `1. Item` | Numbered list |
| `> Quote` | Pull quote |
| `**bold**` | Bold text |
| `*italic*` | Italic text |

Links are not auto-generated from body text; use the section's button fields for calls to action.

---

## Data model

Prisma models in `prisma/schema.prisma`:

- `User` — staff accounts, roles, last sign-in
- `Page` → `PageSection` → `SectionItem` — editable page content
- `Programme` — academic stages
- `NewsPost` — articles with draft/published/archived status
- `Event` — school diary entries with dates, venue and publish status
- `GalleryImage` — gallery entries, optionally linked to a `MediaAsset`
- `MediaAsset` — uploaded file metadata
- `Announcement` — site-wide banner
- `AdmissionEnquiry` → `EnquiryNote` — private admission pipeline
- `AdmissionApplication` → `ApplicationDocument`, `ApplicationNote` — full online applications and private uploads
- `ContactMessage` — private contact inbox
- `SchoolSettings` — single row (`id = "default"`)
- `AuditLog` — append-only activity trail

The schema intentionally avoids native enums, arrays and JSON columns so the same models work on SQLite and PostgreSQL. Status and role values are validated in `src/lib/constants.ts` and `src/lib/validation.ts`.

---

## Media storage

Local development stores uploads in `UPLOAD_DIR` (default `./uploads`), which is gitignored and **not** publicly listable. Images are served by `src/app/media/[id]/route.ts` after looking up the asset and reading the file.

Before launch, choose one:

1. **Persistent volume (simplest):** deploy on a host with a persistent disk and set `UPLOAD_DIR` to a mounted path outside the build output. Keep it backed up with the database.
2. **Object storage (recommended for serverless):** store files in S3, Cloudinary or similar, set `MediaAsset.url` to the public CDN URL and leave `storageKey` for the object key. `next.config.ts` already allows `res.cloudinary.com` for remote images; add your own host to `images.remotePatterns`.

Uploaded files are not virus-scanned. Only staff with media permissions can upload, and accepted types are limited to common image formats.

Online-application documents use the same `UPLOAD_DIR` but live under `applications/<application-id>/` and are never added to the media library. They are served by an authenticated admin route, not by `/media/[id]`, and are deleted with the application.

---

## Email notifications

Enquiries and applications are always saved to the database and visible in the dashboard, even without email.

If `RESEND_API_KEY` is set, `src/lib/email.ts` sends a short notification to `SCHOOL_NOTIFY_EMAIL` when a genuine enquiry or application arrives. Email failure never blocks the record from being stored. Application emails include the reference number but never attach the uploaded documents. Configure a verified sender in `EMAIL_FROM`.

---

## Going to production

The recommended deployment is a single Linux VPS running Docker Compose with PostgreSQL and Caddy for automatic HTTPS. Full step-by-step instructions are in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

Short version:

```bash
cp .env.production.example .env   # fill in domain, secrets and admin account
docker compose build
docker compose run --rm seed      # applies migrations, then seeds content and the first admin
docker compose up -d              # starts the site and HTTPS
```

How it works:

- `prisma/schema.prisma` stays on SQLite for local development.
- `npm run build:prod` generates `prisma/schema.postgres.prisma` and a PostgreSQL Prisma client, so production builds never touch the laptop database.
- `prisma/migrations/` contains the PostgreSQL migration history; the `migrate` container applies it on every deploy.
- Uploaded images and application documents live in the `uploads` volume, outside the build output.
- `src/lib/env.ts` refuses to start production with a missing `DATABASE_URL` or a weak/missing `AUTH_SECRET`.

### Deploying to Vercel

Vercel is supported with two managed services: **Neon/Postgres** and a **private Vercel Blob** store. See **[VERCEL.md](VERCEL.md)** for the full walkthrough.

Two constraints shape the Vercel setup:

- Vercel functions do not have a persistent disk, so uploads go to Blob (the storage adapter falls back to local disk only when Blob is not configured).
- Vercel rejects request bodies over 4.5 MB. Application documents therefore upload **directly from the browser to Blob**; the form submits only metadata, and the server verifies each blob before attaching it. Admin image uploads must stay at or below 4 MB.

Migrations and the first seed are run once from your computer against the hosted database (`npm run db:setup:pg`); they are not part of the Vercel build.

`prisma db push` is convenient locally but does not keep migration history. Production always uses migrations.

### Post-launch checks

- Sign in and change the seeded admin password
- Replace the temporary crest in School settings
- Confirm phones, WhatsApp number and address
- Add only school-approved photographs, news and events
- Test the enquiry, application (with documents) and contact forms end to end
- Confirm a real application appears in the dashboard, its documents download, and (if configured) the email arrives
- Check the site on a phone, with a keyboard, and with reduced motion enabled
- Submit the sitemap in Google Search Console
- Review the privacy policy with the school

---

## Backups

Back up **both** the database and uploaded media:

- **Docker deployment:** run `bash scripts/backup.sh` (database dump + uploads archive), schedule it with cron, and copy the files off-site.
- **SQLite:** copy `prisma/dev.db` while the app is stopped, or use `sqlite3 dev.db ".backup backup.db"`.
- **PostgreSQL directly:** use your provider's automated backups or `pg_dump`.
- **Media:** snapshot the `UPLOAD_DIR` volume (or rely on object-storage versioning).
- Keep several generations, store at least one copy off-site, and test restoring.

---

## Security notes

- Passwords are hashed with bcrypt (cost 12); plaintext passwords are never stored or logged.
- Sessions are signed JWTs in `httpOnly`, `sameSite=lax`, `secure` (in production) cookies.
- Every server action re-checks the signed-in user and capability; hidden UI is not a security control.
- Next.js Server Actions provide built-in CSRF protections for same-origin form submissions.
- Public forms use Zod validation, a honeypot field and IP-based rate limiting.
- Uploads are limited by size and verified by file signature; they are stored outside `public/`.
- Application documents are stored outside `public/`, restricted to admissions staff and served only through an authenticated route; every download is audited.
- Admin routes send `X-Robots-Tag: noindex` and are protected by middleware plus server-side checks.
- Security headers include CSP, `X-Frame-Options`, `X-Content-Type-Options`, `Referrer-Policy`, `Permissions-Policy` and HSTS.
- The audit log excludes sensitive parent and message data.
- `.env` and local uploads are gitignored.

### Known security limitation

Rate limiting is held in process memory. It resets on restart and is not shared between multiple server instances. For a multi-instance deployment, move the limiter to Redis or your platform's edge rate-limiting. This is documented rather than hidden.

---

## Accessibility and SEO

- Semantic landmarks, a skip link, visible focus styles and labelled form fields
- Keyboard-operable gallery lightbox, mobile menu, application form and FAQ accordions
- `prefers-reduced-motion` respected globally
- Descriptive alt text is required for gallery entries and encouraged everywhere else
- Per-page, per-programme, per-article and per-event SEO titles and descriptions
- Dynamic `sitemap.xml` and `robots.txt` including events and the application page
- Canonical URLs, Open Graph metadata plus `School` and `Event` JSON-LD
- Admin pages are excluded from indexing

---

## Known limitations

- The crest is a low-resolution crop of the admission flyer and should be replaced.
- The bundled photographs are small flyer crops (~321 px wide). They look acceptable at card size but the school should supply full-resolution originals before launch.
- No automated test suite is included; verification is typecheck, lint, build and manual form testing.
- Uploads are stored on local disk; the Docker deployment mounts a persistent volume. Object storage would be needed for multiple app instances.
- Sign-in and public-form rate limiting is in-memory (see above).
- No payment processing — applications are a conversation, not a paid transaction.
- No newsletter, parent portal or results checker was requested or invented.
- Application documents are stored and access-controlled, but not virus-scanned. Staff should open them with normal caution.
- The optional map appears only after the school supplies a Google Maps embed URL.

---

## Troubleshooting

| Problem | Likely cause / fix |
| --- | --- |
| `@prisma/client did not initialize yet` | Run `npm run db:generate` |
| `The table ... does not exist` | Run `npm run db:push` (local) or `npm run db:migrate:pg` / the Docker `migrate` container (production) |
| Admin login fails | Confirm the seeded email/password, or re-run `npm run db:seed` only if the account was never created. Re-seeding does not reset an existing password |
| Upload fails | Check `MAX_UPLOAD_MB` / `MAX_APPLICATION_FILE_MB`, the file type, and that `UPLOAD_DIR` exists and is writable |
| Application document fails | Check the total is under 10 MB, each file under 4 MB, and the type is PDF/JPEG/PNG/WebP |
| Image URL 404s | Confirm the `MediaAsset` row exists and the file is still in `UPLOAD_DIR` |
| Changes do not appear | Public pages are dynamic, but confirm the section/entity is visible and published; then refresh |
| Build fails on Prisma | Ensure `npm run build` (local) or `npm run build:prod` (Docker) is used, and that `DATABASE_URL` is set |
| Docker site shows 502 | Check `docker compose logs web`; production refuses to start with missing `DATABASE_URL` or `AUTH_SECRET` |

---

## Project structure

```text
prisma/
  schema.prisma        Provider-portable data model (SQLite for local dev)
  migrations/          PostgreSQL migration history used by Docker
  seed.mjs             Idempotent content + admin seed
scripts/
  build-postgres-schema.mjs   Derives prisma/schema.postgres.prisma for production
  backup.sh                   Database + uploads backup for the Docker deployment
Dockerfile             Multi-stage web / migrator images
docker-compose.yml     web + PostgreSQL + Caddy + one-shot migrate
Caddyfile              Automatic HTTPS reverse proxy
DEPLOYMENT.md          VPS deployment, updates, backups and restore
VERCEL.md              Vercel + Neon + private Vercel Blob deployment
vercel.json            Vercel build command (PostgreSQL client)
public/images/         Authentic crops from the school admission flyer
src/
  app/
    (site)/            Public pages (including /apply and /events)
    admin/             Protected dashboard
    actions/           Server actions (public, auth, content, events, applications, settings, ops)
    api/blob/          Browser-direct upload token exchange (Vercel Blob)
    api/health/        Docker readiness probe
    media/[id]/        Controlled image serving (disk or Blob)
  components/          Public and admin UI
  lib/                 Auth, content, validation, media, storage, applications, audit, utilities
uploads/               Local uploads (gitignored)
```

---

## Image credit

All photographs in `public/images/` were cropped from the school's own admission flyer and are used with the school's authority. The crest is a temporary crop pending an official high-resolution file. Replace images only with material the school has approved for publication.
