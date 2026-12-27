#!/usr/bin/env bash
# One-time setup of the unique visitor count. Safe to run again.
# Nginx writes one short line per new browser (time and a random number, no IP address, no name).
# A cron job turns those lines into data/visits.json once a minute. No app stays running, so it uses no memory.
set -euo pipefail

SITE=bareilly.prahladsingh.in
APP=/var/www/projects/my-hometown-bareilly
CONF=/etc/nginx/sites-available/$SITE

[ "$(id -u)" -ne 0 ] || { echo "Run this as your normal user, not with sudo. It asks for the password when needed."; exit 1; }
[ -f "$CONF" ] || { echo "$CONF is missing. Finish steps 3 to 5 in DEPLOY.md first."; exit 1; }
grep -qF "root $APP/site;" "$CONF" || { echo "Did not find 'root $APP/site;' in $CONF, so nothing was changed."; exit 1; }

mkdir -p "$APP/data"
touch "$APP/data/visits.log"
bash "$APP/deploy/count-visits.sh"

FMT=/etc/nginx/conf.d/bareilly-visits.conf
SNIP=/etc/nginx/snippets/bareilly-visits.conf
BACKUP=$(mktemp -d)
for f in "$CONF" "$FMT" "$SNIP"; do
  if [ -f "$f" ]; then mkdir -p "$BACKUP$(dirname "$f")"; cp "$f" "$BACKUP$f"; fi
done

undo() {
  for f in "$CONF" "$FMT" "$SNIP"; do
    if [ -f "$BACKUP$f" ]; then sudo cp "$BACKUP$f" "$f"; else sudo rm -f "$f"; fi
  done
  echo "Nginx did not accept the change, so it was undone. Your sites were not touched."
  exit 1
}

sudo mkdir -p /etc/nginx/snippets
sudo tee "$FMT" >/dev/null <<'NGINX'
log_format bareilly_visit '$time_iso8601 $visit_id';
NGINX
sudo tee "$SNIP" >/dev/null <<NGINX
location ~ "^/visit/(?<visit_id>[a-f0-9]{16})\$" {
    access_log $APP/data/visits.log bareilly_visit;
    return 204;
}
location = /visits.json {
    alias $APP/data/visits.json;
    expires -1;
}
NGINX
grep -qF "snippets/bareilly-visits.conf" "$CONF" || sudo sed -i "s|^\( *\)root $APP/site;|&\n\1include snippets/bareilly-visits.conf;|" "$CONF"
# also allows the live weather address, if that step was not done yet
sudo sed -i "s|connect-src 'self';|connect-src 'self' https://api.open-meteo.com;|" "$CONF"

sudo nginx -t || undo
sudo systemctl reload nginx

LINE="* * * * * bash $APP/deploy/count-visits.sh"
{ crontab -l 2>/dev/null | grep -vF "deploy/count-visits.sh" || true; echo "$LINE"; } | crontab -

# Nginx needs a moment to finish the reload, so ask for up to 20 seconds
OK=no
for _ in $(seq 20); do
  if curl -fsS --max-time 15 --resolve "$SITE:443:127.0.0.1" "https://$SITE/visits.json" 2>/dev/null; then OK=yes; break; fi
  sleep 1
done
if [ "$OK" = yes ]; then
  echo
  echo "== The visitor count works. Open https://$SITE and look at the bottom line."
else
  echo "Nginx was changed, but https://$SITE/visits.json does not answer. Check: sudo tail -20 /var/log/nginx/error.log"
  exit 1
fi
