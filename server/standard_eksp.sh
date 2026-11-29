#!/usr/bin/env bash
# Pomiar: ile rynek dopłaca za stan mieszkania/domu (krakowskie ogłoszenia sprzedaży). Tylko czyta dane, ok. 1–3 minut. Wynik: /root/standard_wynik.txt
set -euo pipefail
B="${OPERAT_BASE:-https://lewym90.github.io/operatszacunkowy}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js" "$T/tools"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js; do curl -fsSL "$B/$f" -o "$T/$f"; done; curl -fsSL "$B/tools/standard_eksp.mjs" -o "$T/tools/standard_eksp.mjs"
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
PY
cd "$T"; nice -n 10 node tools/standard_eksp.mjs oferty.json | tee /root/standard_wynik.txt
