#!/usr/bin/env bash
# Test czystości ofert najmu domów, lokali, hal i garaży (Kraków i Lublin). Tylko czyta dane; kilka minut. Wynik: /root/najem_czystosc_wynik.txt
set -euo pipefail
B="${OPERAT_BASE:-https://lewym90.github.io/operatszacunkowy}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js; do curl -fsSL "$B/$f" -o "$T/$f"; done; curl -fsSL "$B/tools/najem_czystosc.mjs" -o "$T/najem_czystosc.mjs"
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
PY
cd "$T"; { OBSZAR=krakow nice -n 10 node najem_czystosc.mjs oferty.json; echo; OBSZAR=lublin nice -n 10 node najem_czystosc.mjs oferty.json; echo; echo KONIEC; } | tee /root/najem_czystosc_wynik.txt
