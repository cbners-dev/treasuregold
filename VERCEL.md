# Deploying to Vercel

The app runs on Vercel with three managed pieces:

| Piece | Service |
| --- | --- |
| App hosting | Vercel (Next.js) |
| Database | Neon Postgres (or Vercel Postgres / Supabase) |
| File storage | Vercel Blob — **private** store |

The Docker/VPS deployment in [DEPLOYMENT.md](DEPLOYMENT.md) keeps working; the storage adapter uses disk when Blob is not configured.

> **Important:** Vercel functions accept at most **4.5 MB** per request. Application documents therefore upload **directly from the browser to Blob**; they never pass through a function. Admin image uploads must stay at or below 4 MB (`MAX_UPLOAD_MB=4`).

---

## 1. Create the database (Neon)

1. Create a project at [neon.tech](https://neon.tech) (free tier is fine to start).
2. Copy **two** connection strings from the dashboard:
   - **Pooled** connection — used by the deployed app. Add `?sslmode=require&pgbouncer=true` if it is not already present.
   - **Direct** connection — used once for migrations and the seed.
3. Keep both secret.

## 2. Create the Blob store

1. In Vercel, open the project → **Storage** → **Create Database/Store** → **Blob**.
2. Choose **Private** access. This is required: application documents must not be publicly readable.
3. Select **Add a read-write token env var to this connection**. Browser uploads need `BLOB_READ_WRITE_TOKEN`.
4. Connect the store to **Production**, **Preview** and **Development**, so `vercel env pull` also gives you the variables locally.
5. Note the generated variables:
   - `BLOB_STORE_ID` — used by the server SDK
   - `BLOB_READ_WRITE_TOKEN` — used for browser upload tokens
   - `VERCEL_OIDC_TOKEN` — issued automatically on Vercel

## 3. Set environment variables in Vercel

Project → **Settings** → **Environment Variables**:

| Variable | Value |
| --- | --- |
| `DATABASE_URL` | Neon **pooled** connection string |
| `AUTH_SECRET` | fresh random value (32+ bytes) |
| `NEXT_PUBLIC_SITE_URL` | `https://your-project.vercel.app` or your domain |
| `SESSION_HOURS` | `8` (optional) |
| `UPLOAD_DIR` | not used on Vercel; omit |
| `MAX_UPLOAD_MB` | `4` |
| `MAX_APPLICATION_FILE_MB` | `4` |
| `RESEND_API_KEY` | optional |
| `EMAIL_FROM` | optional verified sender |
| `SCHOOL_NOTIFY_EMAIL` | optional alert recipient |

`BLOB_STORE_ID`, `BLOB_READ_WRITE_TOKEN` and `VERCEL_OIDC_TOKEN` are added by the Blob connection.

`NEXT_PUBLIC_SITE_URL` is baked into the build — set it **before** the first deploy. Changing it later requires a redeploy.

## 4. Create the schema and first admin (once, from your computer)

Use the **direct** Neon URL for this step:

```bash
export DATABASE_URL="postgresql://...direct.../neondb?sslmode=require"
export ADMIN_NAME="School Administrator"
export ADMIN_EMAIL="admin@your-domain.com"
export ADMIN_PASSWORD="a-strong-password"

npm ci
npm run db:setup:pg     # generate Postgres client, migrate, seed
npm run db:generate     # restore the SQLite client for local development
```

`db:setup:pg` is idempotent for content, but it does not reset an existing admin password.

If you prefer to run the steps separately:

```bash
npm run db:generate:pg
npm run db:migrate:pg
npm run db:seed
```

## 5. Deploy

### Option A — Git integration (recommended)

1. Push the repository to GitHub/GitLab/Bitbucket.
2. In Vercel: **Add New → Project**, import the repository.
3. Framework preset: **Next.js**. Leave the build command alone — `vercel.json` sets it to `npm run build:prod` so the PostgreSQL Prisma client is generated.
4. Add the environment variables from step 3, then deploy.

### Option B — Vercel CLI

```bash
npm i -g vercel
vercel link
vercel env pull .env.local   # optional: use the same Blob/DB locally
vercel --prod
```

## 6. Verify

- `https://YOUR_SITE/api/health` returns `{"status":"ok","database":"ok"}`
- Public pages, `/events`, `/apply` load
- Sign in at `/admin/login` with the seeded admin, then change the password
- Submit a test application **with a document**; confirm it appears in **Admin → Online applications** and the document downloads
- Upload an image in **Admin → Media library** (keep it under 4 MB)
- Publish an event and confirm `/events` updates

## 7. How uploads work on Vercel

- **Admin images:** the browser posts to a server action (≤4 MB); the server writes the file to the private Blob store. Images are served through `/media/[id]` from Blob.
- **Application documents:** the browser asks `/api/blob/application-upload` for a short-lived token, then uploads directly to Blob. On submit, the server verifies every blob with `head()` (existence, type, size, per-form session folder) before attaching it to the application.
- **Downloads:** staff-only route streams private blobs and writes an audit entry.
- **Abandoned uploads:** if a family uploads a document and never submits the form, that blob remains in storage. Review storage occasionally; a scheduled cleanup can be added later.

## 8. Caveats

- **Rate limiting is in memory.** On Vercel it applies per function instance. That is weaker than a single VPS. For stronger protection, move `src/lib/rate-limit.ts` to Upstash Redis.
- **No cron/background jobs.** Migrations and seeding are manual, by design.
- **Blob and Neon have usage-based limits.** Check current free-tier allowances before launch.
- **The database is not backed up by Vercel.** Enable Neon's point-in-time restore or schedule `pg_dump` from your machine/CI.
- **Admin uploads must be ≤4 MB** because of Vercel's request-body limit. Resize large photographs before uploading.
- **Image serving goes through a function** (private store). Fine for a school site; for heavy traffic consider a public Blob store for images and keep documents private.

## 9. Updating the database schema later

Generate migrations against a real Postgres database (see DEPLOYMENT.md section 7), commit the new folder under `prisma/migrations/`, then before/after deploying run:

```bash
DATABASE_URL="postgresql://...direct..." npm run db:migrate:pg
```

Migrations are not run automatically during a Vercel build.

## 10. Local development with Vercel services (optional)

```bash
vercel link
vercel env pull .env.local
npm run dev
```

With `BLOB_READ_WRITE_TOKEN` present, local `/apply` uses browser-direct uploads and local admin uploads go to Blob. Remove the Blob variables to fall back to local disk.
