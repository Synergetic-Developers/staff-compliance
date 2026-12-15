# Sourced by the mysql entrypoint on first init (no `set -eu`: it would break the entrypoint).
# Creates the export view from the same SQL file the dashboard's Knex migration uses. Without a Kimai
# seed (00-*.sql) Kimai's tables don't exist yet, so skip: the dashboard's migrate:kimai:latest creates it later.
if mysql -uroot -p"$MYSQL_ROOT_PASSWORD" -N "$MYSQL_DATABASE" -e "SHOW TABLES LIKE 'kimai2_timesheet'" 2>/dev/null | grep -q kimai2_timesheet; then
  echo "[init] creating v_timesheet_export"
  mysql -uroot -p"$MYSQL_ROOT_PASSWORD" "$MYSQL_DATABASE" < /kimai-sql/v_timesheet_export.sql
else
  echo "[init] no Kimai tables yet; v_timesheet_export is left to the dashboard's Kimai migration"
fi
