#!/usr/bin/env bash
# Counts different browsers in data/visits.log and writes data/visits.json. Cron runs it every minute.
#   unique: opened the page. loaded: the city started. failed: it could not start on that device.
# Until December 2026 a browser was counted only after the city had started, so everything
# before the first a0ad or fa11 line counts as loaded.
set -euo pipefail
cd "$(dirname "$0")/../data"
[ ! -f visits.json ] || [ visits.log -nt visits.json ] || [ "$0" -nt visits.json ] || exit 0
awk '
  $2 !~ /^[a-f0-9]+$/ || length($2) != 16 { next }
  { start = substr($2, 1, 4); rest = substr($2, 5) }
  start == "a0ad" { new = 1; loaded[rest]; next }
  start == "fa11" { new = 1; failed[rest]; next }
  { seen[$2]; if (!new) old[rest] }
  END {
    for (r in old) loaded[r]
    for (r in loaded) delete failed[r]
    printf "{\"unique\":%d,\"loaded\":%d,\"failed\":%d}\n", length(seen), length(loaded), length(failed)
  }' visits.log > visits.json.tmp
chmod 644 visits.json.tmp
mv visits.json.tmp visits.json
