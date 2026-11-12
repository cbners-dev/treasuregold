# Deployment guide — Treasure-Gold Academy website

This guide deploys the site to a single Linux VPS with **Docker Compose**, **PostgreSQL** for data and **Caddy** for automatic HTTPS.

> Prefer managed hosting? A Vercel + Neon + Vercel Blob setup is documented in **[VERCEL.md](VERCEL.md)**. It keeps this Docker deployment working unchanged.

Everything runs in three containers:

| Container | Role |
| --- | --- |
| `web` | Next.js production server (standalone build) |
| `db` | PostgreSQL 16 with a named volume |
| `caddy` | Reverse proxy and TLS certificates |
| `migrate` | One-shot container that applies database migrations |
| `seed` | Optional one-shot container that creates the first content and admin account |

Local development is unchanged: SQLite, `npm run dev`. The Postgres schema is generated at build time from `prisma/schema.prisma` by `scripts/build-postgres-schema.mjs`, so model definitions are never duplicated by hand.

---

## 1. Prerequisites

- A Linux VPS (Ubuntu 22.04/24.04, 2 GB RAM is enough).
- Docker Engine 24+ and the Docker Compose plugin.
- A domain name pointing at the server (an `A` record for `@` and `www`).
- Ports 80 and 443 open in the firewall.

Install Docker (Ubuntu):

```bash
curl -fsSL https://get.docker.com | sh
sudo usermod -aG docker "$USER"
```

Sign out and back in so the group change applies.

---

## 2. Put the code on the server

```bash
sudo mkdir -p /srv/treasure-gold && sudo chown "$USER" /srv/treasure-gold
git clone <your-repository-url> /srv/treasure-gold
cd /srv/treasure-gold
```

If you are not using Git, copy the project folder with `rsync`/`scp` instead. Do **not** copy `node_modules`, `.next`, `uploads`, `backups` or `.env`.

---

## 3. Configure environment

```bash
cp .env.production.example .env
nano .env
```

Set at least:

- `DOMAIN` and `NEXT_PUBLIC_SITE_URL` — the real hostname, with `https://` in the URL.
- `POSTGRES_PASSWORD` — a long password using letters and numbers only (special characters must be URL-encoded inside the database URL).
- `AUTH_SECRET` — generate a fresh one:
  ```bash
  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
  ```
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` — the first super-admin account. Use a strong password and change it after signing in.

`NEXT_PUBLIC_SITE_URL` is baked into the browser bundle at build time. If it changes later, rebuild the image (`docker compose build web`).

`.env` is gitignored and must never be committed.

---

## 4. First deployment

```bash
docker compose build
docker compose run --rm seed      # starts db + migrations, then seeds content and the first admin
docker compose up -d              # starts web and Caddy
```

Check:

```bash
docker compose ps
docker compose logs -f web
curl -fsS https://YOUR_DOMAIN/api/health
```

Open `https://YOUR_DOMAIN/admin/login` and sign in with the seeded admin account. Change the password and create accounts for staff.

Caddy obtains a certificate automatically once DNS points at the server. If it fails, check that ports 80/443 are reachable and inspect `docker compose logs caddy`.

---

## 5. How the containers fit together

- `web` listens on port 3000 only inside the Compose network; Caddy is the only public entry point.
- Uploaded media and application documents live in the `uploads` volume mounted at `/app/uploads`.
- PostgreSQL data lives in the `db-data` volume.
- `migrate` runs before `web` on every `docker compose up` and applies pending migrations. It exits when done.
- Seeds are idempotent but are not run automatically, so a restart never overwrites edited content or passwords.

---

## 6. Routine updates

```bash
cd /srv/treasure-gold
bash scripts/backup.sh          # always take a backup first
git pull
docker compose build web
docker compose up -d            # migrate runs, then the new web container starts
docker image prune -f
```

If a release adds database changes, add a migration as described below before deploying.

---

## 7. Changing the database schema later

Generate migrations against a real PostgreSQL database (the initial migration is already committed):

```bash
# Start a throwaway Postgres to generate SQL from
docker run --rm -d --name tga-migrate-db \
  -e POSTGRES_PASSWORD=postgres -e POSTGRES_USER=postgres -e POSTGRES_DB=tga \
  -p 55432:5432 postgres:16-alpine

export DATABASE_URL="postgresql://postgres:postgres@localhost:55432/tga?schema=public"
node scripts/build-postgres-schema.mjs
npx prisma migrate dev --schema prisma/schema.postgres.prisma --name describe_the_change
npx prisma migrate deploy --schema prisma/schema.postgres.prisma

docker stop tga-migrate-db
```

Commit both the schema change and the new folder under `prisma/migrations/`.

Never edit a migration that has already run on the server. Add a new one.

---

## 8. Backups

`scripts/backup.sh` dumps the database in PostgreSQL custom format and archives the uploads volume into `backups/`:

```bash
bash scripts/backup.sh
```

Schedule it with cron (daily at 02:15, keep 30 days):

```cron
15 2 * * * cd /srv/treasure-gold && BACKUP_RETENTION_DAYS=30 bash scripts/backup.sh >> /var/log/tga-backup.log 2>&1
```

Copy backups off the server regularly, for example:

```bash
rsync -av /srv/treasure-gold/backups/ backup-host:/backups/treasure-gold/
```

### Restore a database backup

```bash
docker compose stop web
docker compose exec -T db pg_restore -U treasuregold -d treasuregold --clean --if-exists < backups/db-YYYYMMDD-HHMMSS.dump
docker compose start web
```

### Restore uploads

```bash
docker compose exec -T web tar xzf - -C /app/uploads < backups/uploads-YYYYMMDD-HHMMSS.tar.gz
```

Test a restore at least once before launch day.

---

## 9. Logs and troubleshooting

```bash
docker compose ps
docker compose logs -f web
docker compose logs -f caddy
docker compose logs migrate
docker compose exec db psql -U treasuregold -d treasuregold
```

| Symptom | Check |
| --- | --- |
| Site shows a 502 from Caddy | `docker compose logs web`; the app may be restarting after an env error |
| `Invalid production configuration` at startup | A required variable is missing — the message lists it |
| Login says incorrect password | Use the seeded `ADMIN_EMAIL`/`ADMIN_PASSWORD`; re-seeding does not reset an existing password |
| Uploads disappear after redeploy | The `uploads` volume was not mounted; check `docker compose config` |
| Certificates not issued | DNS not pointing at the server, or ports 80/443 blocked |
| `api/health` returns 503 | The app is up but cannot reach PostgreSQL; check `db` logs |

The app refuses to start in production when `DATABASE_URL` or `AUTH_SECRET` is missing or too short, rather than failing quietly later.

---

## 10. Security checklist before launch

- [ ] Fresh `AUTH_SECRET`, not the development value.
- [ ] Strong, unique `ADMIN_PASSWORD`; changed again after first sign-in.
- [ ] Postgres is not published to the host (Compose exposes it only on the internal network).
- [ ] HTTPS works and HTTP redirects to HTTPS (Caddy does this).
- [ ] `NEXT_PUBLIC_SITE_URL` matches the real origin.
- [ ] Backups run and have been restored successfully once.
- [ ] Only school-approved photos, news and events are published.
- [ ] The privacy policy has been reviewed by the school.
- [ ] Staff accounts are individual — do not share the super-admin login.

Rate limiting is still stored in process memory. For a single `web` container that is acceptable; if you scale to multiple app instances, move the limiter to Redis.
