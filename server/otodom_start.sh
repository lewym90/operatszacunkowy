#!/usr/bin/env bash
# Podejmuje prośbę z aplikacji („Zbierz oferty teraz”): plik-prośba zawiera obszar (lubelskie albo malopolskie). Uruchamia usługa operat-otodom-start.
set -euo pipefail
REQ=/var/lib/operat-sync/zbieraj.req; B=https://lewym90.github.io/operatszacunkowy; D=/opt/operat-otodom
WOJ=$(tr -dc 'a-z' < "$REQ" 2>/dev/null || true); rm -f "$REQ"
case "$WOJ" in malopolskie) ;; *) WOJ=lubelskie;; esac       # stara wersja aplikacji zostawiała w prośbie godzinę: Lublin, jak dotąd
mkdir -p "$D"; curl -fsSL "$B/server/otodom_zbieraj.sh" -o "$D/start.sh"
exec bash "$D/start.sh" --woj "$WOJ"
