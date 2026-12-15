#!/bin/sh
# Runs once, on first init of the kimai-db volume. The dashboard reads Kimai through this SELECT-only user;
# GRANT works before Kimai creates its tables.
# No `set -eu`: the mysql entrypoint *sources* this file, and those options would break the entrypoint.
mysql -uroot -p"$MYSQL_ROOT_PASSWORD" <<SQL
CREATE USER IF NOT EXISTS '${DASHBOARD_RO_USER}'@'%' IDENTIFIED BY '${DASHBOARD_RO_PASSWORD}';
GRANT SELECT ON \`${MYSQL_DATABASE}\`.* TO '${DASHBOARD_RO_USER}'@'%';
FLUSH PRIVILEGES;
SQL
