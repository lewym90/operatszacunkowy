#!/usr/bin/env bash
# Test: rok budowy z ogłoszeń w wycenie sprzedaży mieszkań (Kraków i okolice). Tylko czyta dane. Ok. 30–60 minut.
# Postęp: cat /root/rok_postep.txt   Wynik: cat /root/rok_wynik.txt (kończy się linią KONIEC)
set -euo pipefail
B="${OPERAT_BASE:-https://lewym90.github.io/operatszacunkowy}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"; RCN="${OPERAT_RCN_OUT:-/var/www/operat-data}/krakow/rcn_lokale.json"
[ -r "$RCN" ] || { echo "Brak $RCN"; exit 1; }
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js" "$T/tools"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js; do curl -fsSL "$B/$f" -o "$T/$f"; done; curl -fsSL "$B/tools/rok_eksp.mjs" -o "$T/tools/rok_eksp.mjs"
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
PY
cd "$T"; : > /root/rok_postep.txt
{ POSTEP=/root/rok_postep.txt nice -n 10 node --max-old-space-size=4000 tools/rok_eksp.mjs --lokale "$RCN" --oferty oferty.json --n 600; echo; echo KONIEC; } > /root/rok_wynik.txt 2>&1
