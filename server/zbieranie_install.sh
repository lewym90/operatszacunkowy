#!/usr/bin/env bash
# Zbieranie ofert z Otodom na serwerze:
#  - przycisk „Zbierz oferty teraz” w aplikacji zbiera obszar wybrany w aplikacji (Lublin albo Kraków i okolice),
#  - samo co noc: Kraków i okolice o 1:30, Lublin w niedzielę o 4:30 (gdy coś jeszcze się zbiera, czeka na koniec).
# Aktualizuje serwer synchronizacji (z kopią i powrotem, gdyby nie wstał). Nie rusza innych aplikacji na serwerze ani Caddy.
set -euo pipefail
B=https://lewym90.github.io/operatszacunkowy
F=/opt/operat-sync/sync_server.py; T=$(mktemp)
curl -fsSL "$B/server/sync_server.py" -o "$T"; python3 -m py_compile "$T"; grep -q "ZB_WOJ" "$T"
cp -p "$F" "$F.bak"; cp "$T" "$F"; rm -f "$T"; systemctl restart operat-sync; sleep 2
systemctl is-active --quiet operat-sync || { cp -p "$F.bak" "$F"; systemctl restart operat-sync; echo "BŁĄD: serwer synchronizacji nie wstał, przywrócono poprzednią wersję"; exit 1; }
mkdir -p /var/lib/operat-otodom /opt/operat-otodom
cat > /etc/systemd/system/operat-otodom-start.service <<'U'
[Unit]
Description=Operat: start zbierania ofert na prośbę z aplikacji
[Service]
Type=oneshot
ExecStart=/bin/bash -c 'curl -fsSL https://lewym90.github.io/operatszacunkowy/server/otodom_start.sh -o /opt/operat-otodom/otodom_start.sh && bash /opt/operat-otodom/otodom_start.sh'
U
cat > /etc/systemd/system/operat-otodom-start.path <<'U'
[Unit]
Description=Operat: prośba o zbieranie ofert z aplikacji
[Path]
PathExists=/var/lib/operat-sync/zbieraj.req
[Install]
WantedBy=multi-user.target
U
for o in krakow lublin; do
cat > /etc/systemd/system/operat-otodom-$o.service <<U
[Unit]
Description=Operat: zbieranie ofert według planu ($o)
[Service]
Type=oneshot
TimeoutStartSec=8h
ExecStart=/bin/bash -c 'curl -fsSL https://lewym90.github.io/operatszacunkowy/server/otodom_plan.sh -o /opt/operat-otodom/otodom_plan.sh && bash /opt/operat-otodom/otodom_plan.sh $o'
U
done
printf '[Unit]\nDescription=Operat: Kraków i okolice co noc\n[Timer]\nOnCalendar=*-*-* 01:30\nRandomizedDelaySec=10min\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/operat-otodom-krakow.timer
printf '[Unit]\nDescription=Operat: Lublin raz w tygodniu\n[Timer]\nOnCalendar=Sun *-*-* 04:30\nRandomizedDelaySec=10min\n[Install]\nWantedBy=timers.target\n' > /etc/systemd/system/operat-otodom-lublin.timer
echo '{"krakow":"codziennie ok. 1:30","lublin":"w niedzielę ok. 4:30"}' > /var/lib/operat-otodom/plan.json; chmod 644 /var/lib/operat-otodom/plan.json
systemctl daemon-reload
systemctl enable --now operat-otodom-start.path operat-otodom-krakow.timer operat-otodom-lublin.timer >/dev/null 2>&1
ok=1; for u in operat-otodom-start.path operat-otodom-krakow.timer operat-otodom-lublin.timer; do systemctl is-active --quiet $u || { echo "BŁĄD: $u nie działa"; ok=0; }; done
[ $ok = 1 ] || exit 1
echo "OK: przycisk zbiera wybrany obszar, plan zbierania włączony. Najbliższe terminy:"
systemctl list-timers 'operat-otodom-*' --no-pager | sed -n '1,3p'
