#!/usr/bin/env bash
# Counts different browsers in data/visits.log and writes data/visits.json. Cron runs it every minute.
set -euo pipefail
cd "$(dirname "$0")/../data"
[ ! -f visits.json ] || [ visits.log -nt visits.json ] || exit 0
N=$(awk '$2 ~ /^[a-f0-9]+$/ && length($2) == 16 {seen[$2]} END {print length(seen)}' visits.log)
printf '{"unique":%d}\n' "$N" > visits.json.tmp
chmod 644 visits.json.tmp
mv visits.json.tmp visits.json
