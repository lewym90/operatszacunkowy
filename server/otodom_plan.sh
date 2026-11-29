#!/usr/bin/env bash
# Zbieranie według planu (timery systemd): otodom_plan.sh krakow | lublin.
# Gdy trwa inne zbieranie (np. z przycisku albo nocne krakowskie), czeka na jego koniec najwyżej 6 godzin.
set -euo pipefail
B=https://lewym90.github.io/operatszacunkowy; D=/opt/operat-otodom
case "${1:-}" in krakow) WOJ=malopolskie;; lublin) WOJ=lubelskie;; *) echo "Użycie: otodom_plan.sh krakow|lublin"; exit 1;; esac
for _ in $(seq 1 72); do
  systemctl is-active --quiet operat-otodom 2>/dev/null || [ -e /var/lib/operat-sync/zbieraj.req ] || break
  sleep 300
done
systemctl is-active --quiet operat-otodom 2>/dev/null && { echo "Poprzednie zbieranie trwa ponad 6 godzin, pomijam $1"; exit 0; }
mkdir -p "$D"; curl -fsSL "$B/server/otodom_zbieraj.sh" -o "$D/plan_$1.sh"
exec bash "$D/plan_$1.sh" --woj "$WOJ"
