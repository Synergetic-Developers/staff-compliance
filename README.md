# Staff Compliance

| Folder | What |
|---|---|
| `dashboard/` | The Staff Compliance app (Next.js, Bun, Knex). See `dashboard/docs/database.md` for both databases, every migration and seed. |
| `kimai/` | Official Kimai Docker reference files and notes (image tag, env vars). |
| `kimai-db/init/` | Runs once on a fresh Kimai DB volume: creates the dashboard's SELECT-only user. |
| `docker-compose.yml` | Kimai + its MySQL, the dashboard + its MySQL. |

## Run everything

```bash
cp .env.example .env   # fill every blank value (openssl rand -hex 32)
docker compose up -d --build
```

- Kimai: http://localhost:8001, username **`admin`**, password `KIMAI_ADMIN_PASSWORD`. On every start compose resets
  `admin`'s password to that value (the seeded dump's own `admin` has a scrubbed password).
- Dashboard: http://localhost:3000

Both host ports bind to `127.0.0.1` only. Public access goes through Caddy: `kimai` and `dashboard` join the
external `internet-facing` network (`PROXY_NETWORK`), which must exist first (`docker network create internet-facing`).
Caddyfile, using the unique network aliases:

```caddy
mytime.synergetic-consulting.co.ke {
	reverse_proxy staff-compliance-kimai:8001
}
compliance.example.com {
	reverse_proxy staff-compliance-dashboard:3000
}
```

Then set `APP_URL=https://compliance.example.com` (rebuild: it is baked into the client bundle) and add the Kimai
domain to `KIMAI_TRUSTED_HOSTS`, keeping `localhost` and `127.0.0.1`, e.g.
`^(localhost|127\.0\.0\.1|mytime\.synergetic-consulting\.co\.ke)$$` (in `.env`, `$$` is a literal `$`).

Start order is handled by healthchecks: `kimai-db` → `kimai` (creates its schema) → `dashboard`, whose entrypoint runs
the dashboard DB migrations, then the Kimai migrations (`staff` table, `v_timesheet_export` view), then starts the server.
Seeds run only with `RUN_SEEDS=true`.

## Migrations and seeds by hand

```bash
docker compose exec dashboard bun run migrate:status
docker compose exec dashboard bun run migrate:kimai:status
docker compose exec dashboard bun run seed:run
```

Locally (outside Docker), run the same `bun run …` scripts from `dashboard/` against `dashboard/.env`.

## Kimai DB seed

The stack needs only `docker-compose.yml` and `.env`. Seed data is optional: on a **fresh** `kimai-db` volume,
MySQL loads whatever dumps are in `kimai-db/init/` (next to the compose file), in order:

| File | What |
|---|---|
| `00-kimai-seed.sql` | Kimai data dump, **sanitized** (below). Gitignored |
| `01-staff.sql` | `staff` table + rows, dumped from the local Kimai DB. Gitignored |

Kimai then migrates the dump forward to its image version. The dashboard's Kimai migrations, which run on every
dashboard start, create the `v_timesheet_export` view and an empty `staff` table if no dump provided one. Without the
dumps Kimai simply starts empty.

Also on **every** `kimai-db` start, a hook in the compose file creates the dashboard's SELECT-only user
(`KIMAI_DB_RO_USER`) or resets its password from `.env`, so changing that password in `.env` just needs a restart.

Init scripts run only once per volume. To re-seed: `docker compose down`, `docker volume rm staff-compliance_kimai-db-data`,
then `up` again (this deletes the Kimai DB).

**Sanitizing a new Kimai dump** (load it into a scratch MySQL, run this, then `mysqldump` it to `00-kimai-seed.sql`):

```sql
UPDATE kimai2_users SET password='!', api_token=NULL, totp_secret=NULL, totp_enabled=0,
  confirmation_token=NULL, password_requested_at=NULL;
TRUNCATE kimai2_access_token;
TRUNCATE kimai2_sessions;
DELETE FROM kimai2_user_preferences WHERE name='__pw_reset__';
```

Every Kimai password is scrubbed, so users must reset theirs, or an admin sets them via
`docker compose exec -u www-data kimai /opt/kimai/bin/console kimai:user:password <username>`. `admin` is reset
from `KIMAI_ADMIN_PASSWORD` automatically.

**Refreshing the staff seed** from the local DB (credentials from `dashboard/.env`):

```bash
mysqldump -h "$KIMAI_DB_HOST" -u "$KIMAI_DB_USER" -p --no-tablespaces --skip-triggers "$KIMAI_DB_NAME" staff > kimai-db/init/01-staff.sql
```

## Deployment (GitHub Actions)

`.github/workflows/deploy.yml` runs **only when a pull request into `main` is merged**:

1. **Tests**: `test.yml` (typecheck, lint, vitest), which also runs on every pull request.
2. **Build & push**: builds `dashboard/` and pushes `<DOCKERHUB_USERNAME>/synergetic-staff-compliance:latest` and `:<merge sha>` to Docker Hub.
3. **Deploy**: copies `docker-compose.yml` to the server and SSHes in with the private key, then
   `docker compose pull` → `docker compose up -d --wait`, with the dashboard pinned to the merge sha. There is no `down`:
   only containers whose image or config changed are recreated (normally just the dashboard), so Kimai stays up.
   The dashboard runs its migrations on start, so there is no separate migrate step.

**Repository secrets** (Settings → Secrets and variables → Actions):

| Secret | Value |
|---|---|
| `DOCKERHUB_USERNAME`, `DOCKERHUB_TOKEN` | Docker Hub account and access token (read/write) |
| `VPS_HOST`, `VPS_USERNAME`, `VPS_SSH_KEY` | Server address, SSH user, private key (its public key in the user's `~/.ssh/authorized_keys`) |
| `VPS_SSH_PORT` | Optional, default `22` |
| `VPS_APP_DIR` | Optional, default `/root/www/staff-compliance` |
| `APP_URL` | Public dashboard URL, e.g. `https://compliance.example.com` (baked into the image) |

**One-time server setup** in `VPS_APP_DIR` (no repo checkout needed): create `.env` from `.env.example` (same
`APP_URL`), optionally copy the seed dumps into `kimai-db/init/` **before the first start**, and make sure the
`internet-facing` network exists. Each deploy overwrites `docker-compose.yml` only; it never touches `.env`, the dumps or
the volumes.
