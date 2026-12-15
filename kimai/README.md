# Kimai (Docker)

Official Kimai Docker material, saved unmodified as reference. The running setup is the root `docker-compose.yml` (env template: root `.env.example`).

| File | Source |
|---|---|
| `docker-compose.official.yml` | Compose example from https://www.kimai.org/documentation/docker-compose.html |
| `official.docker-compose.env` | `.env` example from the same page |
| `kimai.env.dist.official` | `.env.dist` from https://github.com/kimai/kimai (main) |
| `entrypoint.official.sh` | `.docker/entrypoint.sh` from the same repo (reference only, not executed) |

There is no separate `kimai2-docker-compose` repo. The compose example lives only in the docs. Image build files are in `kimai/kimai`.

## Image to pin

`kimai/kimai2:2.75.0` (latest release on 2026-12-14; tag verified on Docker Hub, `kimai/kimai2`, same date). Official tag scheme: `<major>` (e.g. `:2`), `:stable`, or `:<version>`. The old `apache-<version>` tags are deprecated and `apache-2.x` stops at 2.57.0 on Docker Hub. Do not use `:apache`, `:latest` or `:fpm`. Pin `2.75.0` for reproducibility, or `:2` to get 2.x updates.

## kimai container

- Port: **8001** (Apache). Map e.g. `8001:8001`.
- Health: image has a built-in `HEALTHCHECK` = `curl -f http://127.0.0.1:8001 || exit 1` (every 20s, 10s timeout, 3 retries). Reuse it, or set the same in compose.
- Volumes: `/opt/kimai/var/data` (uploads, generated APP_SECRET file; must persist) and `/opt/kimai/var/plugins` (plugins, mounted read-only use). The image declares `VOLUME /opt/kimai/var`.
- Run commands with `docker exec -ti <container> /opt/kimai/bin/console ...`

| Variable | Notes |
|---|---|
| `DATABASE_URL` | `mysql://USER:PASS@HOST:3306/DB?charset=utf8mb4&serverVersion=8.4.0` (MariaDB: `serverVersion=11.4.2-MariaDB`). `serverVersion` and `charset` are required and must match the real server. URL-encode special characters in the password. In compose, `&` is fine inside quotes |
| `APP_SECRET` | Set to a long random string. If unset, the entrypoint generates one and stores it in `var/data/.appsecret` |
| `TRUSTED_HOSTS` | Regex of allowed hostnames, e.g. `^(localhost\|127\.0\.0\.1)$` |
| `ADMINMAIL`, `ADMINPASS` | First admin (username `admin`), created only if missing |
| `TRUSTED_PROXIES` | Default `127.0.0.1`; set when behind a reverse proxy |
| `MAILER_FROM`, `MAILER_URL` | Defaults `kimai@example.com`, `null://localhost` |
| `APP_ENV` | `prod` |
| `memory_limit`, `USER_ID`, `GROUP_ID` | Optional |

## Database

Kimai needs MySQL or MariaDB. The official compose uses `mysql:8.3`, and the docs' quick test uses MySQL `9.5.0`. The docs publish no minimum DB version. **Recommendation: `mysql:8.4` (LTS)**, which is our inference, not a documented value, so set `serverVersion` to what `SELECT VERSION();` returns. The official compose only passes `--default-storage-engine innodb`.

Charset is set by Kimai itself: its Doctrine config uses `utf8mb4` / `utf8mb4_unicode_ci`, and the database is created if missing. Setting `--character-set-server=utf8mb4 --collation-server=utf8mb4_unicode_ci` on the DB container is harmless and keeps defaults aligned (not required by the official docs).

DB healthcheck from the official page: `mysqladmin -uroot -p$$MYSQL_ROOT_PASSWORD ping -h 127.0.0.1 --silent`, with the kimai service `depends_on: sqldb: condition: service_healthy`.

## First boot

`entrypoint.sh` runs in order: wait for DB (`dbtest.php`, an unknown database is tolerated), resolve APP_SECRET, `bin/console -n kimai:install` (creates the database and schema via migrations, idempotent, runs on every start), create the admin if `ADMINMAIL`/`ADMINPASS` are set (`--ignore-existing`), `kimai:reload`, then start Apache. Apache only starts after install finishes, so once the container is healthy the tables exist.

## Version vs `synerget_kimai9`

Cannot be inferred. Kimai has no "9" major: current is 2.x (2.75.0), and "Kimai 1" is the legacy app. `kimai9` is most likely an instance or host name (the `synerget_` prefix looks like a cPanel account prefix). Check the running instance's About page or the `kimai2_migrations` table in that DB for the real version. If the dump is Kimai 2.x, `kimai:install` migrates it forward when the container starts against it. If it was Kimai 1, use the official 1-to-2 migration guide first. Back up before pointing 2.75.0 at an existing DB.
