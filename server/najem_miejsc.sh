#!/usr/bin/env bash
# Test: miejscowość oferty w wycenie najmu (Kraków i okolice). Tylko czyta dane; kilka minut. Wynik: /root/najem_miejsc_wynik.txt
set -euo pipefail
B="${OPERAT_BASE:-https://raw.githubusercontent.com/lewym90/operatszacunkowy/najem-miejsc}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js; do curl -fsSL "$B/$f" -o "$T/$f"; done; curl -fsSL "$B/tools/najem_miejsc.mjs" -o "$T/najem_miejsc.mjs"
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
PY
cd "$T"; nice -n 10 node najem_miejsc.mjs oferty.json | tee /root/najem_miejsc_wynik.txt
