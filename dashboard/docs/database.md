# Databases

The dashboard talks to two MySQL servers. There are no cross-database queries.

| | Dashboard DB | Kimai DB |
|---|---|---|
| Env | `DB_HOST/PORT/USER/PASSWORD/NAME` | `KIMAI_DB_HOST/PORT/USER/PASSWORD/NAME` |
| Knex handle | `db` (`src/db/knex.ts`), plus `mysqlPool` for Better Auth | `kimaiDb` (`src/db/kimai-knex.ts`), read-only |
| Owner | this app | Kimai (we only add `staff` and one view) |
| Knexfile | `knexfile.ts` | `knexfile.kimai.ts` |
| Migrations / seeds | `src/db/migrations`, `src/db/seeds` | `src/db/kimai-migrations`, `src/db/kimai-seeds` |
| Knex history table | `knex_migrations` | `knex_migrations_dashboard` (never collides with Kimai's tables) |

Both load `.env` from the working directory (`dashboard/`). The app user on the Kimai DB needs
`SELECT` only. The Kimai migrations need `CREATE` and `CREATE VIEW`: either give `KIMAI_DB_USER`
those rights, or set `KIMAI_DB_MIGRATE_USER` / `KIMAI_DB_MIGRATE_PASSWORD`, which only the
`*:kimai:*` scripts use.

## Dashboard DB

Migrations (run in this order):

1. `20261207000001_create_auth_tables` - Better Auth tables: `user`, `session`, `account`, `verification`.
2. `20261207000002_create_org_and_staff_profiles` - `divisions`, `departments`, `staff_profiles`, `user_roles`.
3. `20261208000001_org_units_from_kimai` - drops `divisions`/`departments`; re-points unit ids in `user_roles`/`staff_profiles` to Kimai team ids. **Reads Kimai (`kimai2_teams`) only if some row references a unit**, so a fresh install does not need Kimai.
4. `20261215000001_org_units_from_staff` - widens the unit columns to `varchar(150)` and re-points team ids to unit names from Kimai's `staff` table. Same rule: Kimai is read only if rows reference a unit; otherwise skipped.

Both Kimai-reading migrations open their own short-lived connection from `KIMAI_DB_*` and close it.
Migrations 3 and 4 are irreversible (`down` throws): restore from backup to roll back.

Seeds:

- `02_admin_users` - creates the admin and two lead users (password `DEFAULT_TEMP_PASSWORD`, forced change on first login). Idempotent. Admin needs no Kimai. The leads need their division/department from the Kimai `staff` table; if that table is missing or the unit is not found, the lead is skipped with a warning. Re-run `seed:run` after the Kimai migrations and the staff import.

## Kimai DB

Kimai creates its own schema (`kimai2_*`) on first boot. We never touch it. Our migrations add:

1. `20261216000001_create_staff_table` - the `staff` directory (columns match the staff spreadsheet for a 1:1 CSV import). `CREATE TABLE IF NOT EXISTS`, so existing data is kept. `down` refuses to drop a non-empty table. **Does not need Kimai's tables**, but the database must exist.
2. `20261216000002_create_v_timesheet_export` - `CREATE OR REPLACE VIEW v_timesheet_export` (timesheet plus staff columns), from `src/db/sql/v_timesheet_export.sql`. In Docker the dashboard runs it on every start. **Needs Kimai to have completed its first boot**: it checks that `kimai2_timesheet`, `kimai2_users`, etc. exist and fails with a clear message otherwise. Just re-run once Kimai is up.

`staff` rows come from the Kimai DB seed, not from Knex: in Docker, `kimai-db/init/01-staff.sql` (a gitignored dump of the
local `staff` table) loads on first init, along with the sanitized Kimai data and the view. See the root `README.md`
("Kimai DB seed"). Against an existing Kimai DB both migrations are no-ops for data. The app reads `staff` for divisions
and departments. `src/db/sql/org_units.sql` holds reference queries for the same data. `src/db/kimai-seeds` is empty.

## Commands

Run from `dashboard/`:

```bash
bun run migrate:latest          # dashboard DB: migrate
bun run seed:run                # dashboard DB: seed users
bun run migrate:status | migrate:rollback | migrate:make <name>

bun run migrate:kimai:latest    # Kimai DB: staff table + export view
bun run seed:kimai:run
bun run migrate:kimai:status | migrate:kimai:rollback | migrate:kimai:make <name>

bun run db:setup                # migrate:latest, seed:run, then migrate:kimai:latest
```

First-time order: start both DB servers, let Kimai finish its first boot, then `bun run db:setup`.
`db:setup` runs the dashboard side first and works without Kimai up until the final step; if that
step fails because Kimai is not ready, re-run `bun run migrate:kimai:latest` later, then `bun run seed:run` for the lead users.

Inside the container (the service is `dashboard`):

```bash
docker compose exec dashboard bun run migrate:latest
docker compose exec dashboard bun run seed:run
docker compose exec dashboard bun run migrate:kimai:latest
docker compose exec dashboard bun run migrate:kimai:status
docker compose exec dashboard bun run db:setup
```

The container needs the `DB_*` and `KIMAI_DB_*` variables (and `KIMAI_DB_MIGRATE_*` if used) in its environment.
