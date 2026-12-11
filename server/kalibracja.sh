#!/usr/bin/env bash
# Kalibracja na ofertach z nocnych zebrań (Kraków i okolice): najem wszystkich rodzajów, cechy w cenach sprzedaży, oferty a akty notarialne.
# Tylko czyta dane, niczego nie zmienia. Ok. 30–90 minut. Uruchomienie w tle (przeżyje zamknięcie Termiusa): systemd-run --unit=operat-kalibracja --collect /bin/bash /root/k.sh
# Postęp: cat /root/kalibracja_postep.txt   Wynik: /root/kalibracja_wynik.txt (koniec: KONIEC)
set -euo pipefail
B="${OPERAT_BASE:-https://raw.githubusercontent.com/lewym90/operatszacunkowy/main}"; DB="${OPERAT_SYNC_DB:-/var/lib/operat-sync/sync.db}"; RCN="${OPERAT_RCN_OUT:-/var/www/operat-data}/krakow/rcn_lokale.json"
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT; mkdir "$T/js" "$T/tools"; echo '{"type":"module"}' > "$T/package.json"
for f in js/engine.js js/rcn.js tools/kalibracja.mjs; do curl -fsSL "$B/$f" -o "$T/$f"; done
python3 - "$DB" "$T" <<'PY'
import json, sqlite3, sys
c = sqlite3.connect('file:' + sys.argv[1] + '?mode=ro', uri=True)
json.dump([json.loads(r[0]) for r in c.execute("SELECT d FROM rec WHERE c='offers' AND del=0 AND d IS NOT NULL")], open(sys.argv[2] + '/oferty.json', 'w'))
u = c.execute("SELECT d FROM rec WHERE c='ust' AND del=0 AND d IS NOT NULL").fetchone()
json.dump(json.loads(u[0]) if u else {}, open(sys.argv[2] + '/ust.json', 'w'))
PY
cd "$T"; : > /root/kalibracja_postep.txt
{ POSTEP=/root/kalibracja_postep.txt nice -n 10 node --max-old-space-size=4000 tools/kalibracja.mjs oferty.json ust.json "$RCN"; echo; echo KONIEC; } > /root/kalibracja_wynik.txt 2>&1
