#!/usr/bin/env bash
# Pomiar szerokości przedziału wyceny NAJMU (Kraków i okolice): ile trzeba, żeby objąć ok. 8 na 10 cen z ogłoszeń. Tylko czyta dane.
# Ok. 20–40 minut. Postęp: cat /root/przedzial_postep.txt   Wynik: /root/przedzial_wynik.txt (kończy się linią KONIEC)
set -euo pipefail
B="${OPERAT_BASE:-https://lewym90.github.io/operatszacunkowy}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js" "$T/tools"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js; do curl -fsSL "$B/$f" -o "$T/$f"; done; curl -fsSL "$B/tools/przedzial_kal.mjs" -o "$T/tools/przedzial_kal.mjs"
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
PY
cd "$T"; : > /root/przedzial_postep.txt
{ OBSZAR=krakow POSTEP=/root/przedzial_postep.txt nice -n 10 node --max-old-space-size=3000 tools/przedzial_kal.mjs najem oferty.json --n 500; echo; echo KONIEC; } > /root/przedzial_wynik.txt 2>&1
echo "gotowe: cat /root/przedzial_wynik.txt"
