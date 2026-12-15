#!/bin/sh
# Run by compose (post_start) on EVERY kimai-db start: creates the dashboard's SELECT-only user, or resets its
# password, from the current .env. A one-time init script would keep the password from the first boot forever.
# Uses the socket, so it also works against the temporary server MySQL runs during first init.
set -u

# SQL string literal: double backslashes and single quotes.
sql_quote() { printf '%s' "$1" | sed -e 's/\\/\\\\/g' -e "s/'/''/g"; }

user=$(sql_quote "$DASHBOARD_RO_USER")
pass=$(sql_quote "$DASHBOARD_RO_PASSWORD")

sql="CREATE USER IF NOT EXISTS '$user'@'%' IDENTIFIED BY '$pass';
ALTER USER '$user'@'%' IDENTIFIED BY '$pass';
GRANT SELECT ON \`$MYSQL_DATABASE\`.* TO '$user'@'%';"

# Root may not accept its password yet (server still starting or initialising): retry for up to ~3 minutes.
i=0
until MYSQL_PWD="$MYSQL_ROOT_PASSWORD" mysql -uroot -e "$sql" 2>/dev/null; do
  i=$((i + 1))
  if [ "$i" -ge 90 ]; then
    echo "ensure-dashboard-user: could not set up $DASHBOARD_RO_USER" >&2
    exit 1
  fi
  sleep 2
done
echo "ensure-dashboard-user: $DASHBOARD_RO_USER ready (SELECT on $MYSQL_DATABASE)"
