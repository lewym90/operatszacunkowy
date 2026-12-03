#!/usr/bin/env python3
"""Sprawdzenie stron lokali z inwestycji (3.12.2026) tym samym kodem, który pójdzie do nocnego zbierania. NIC nie zapisuje.
    /opt/operat-otodom/venv/bin/python otodom_sprawdz6.py
Tylko liczby, adresy zapytań i napisy przycisków (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 2–3 minuty."""
import os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE STRON INWESTYCJI (nic nie zapisuję)')
        st, d = Z.next_data(pg, LISTA % ('sprzedaz/mieszkanie', 1) + '&market=PRIMARY'); time.sleep(5)
        kafle = [i for i in ((((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') or {}).get('items') or []
                 if i.get('estate') == 'INVESTMENT' and i.get('slug') and (i.get('investmentUnitsNumber') or 0) > 20][:2]
        dobrze = 0
        for k in kafle:
            slad = []; lok = Z.inwestycja(pg, k, slad=slad) or []
            cel = min(k['investmentUnitsNumber'], 10 * Z.INW_STRON)
            print(f'\ninwestycja: lokali wg portalu {k["investmentUnitsNumber"]}, zebrane {len(lok)} (oczekiwane ok. {cel})')
            for x in slad: print('   ', x)
            dobrze += len(lok) >= cel * 0.8
            if len(lok) <= 10:
                print('    przyciski przy liście lokali:', [re.sub(r'\s+', ' ', t)[:30] for t in pg.eval_on_selector_all(
                    'button[aria-label], a[aria-label], nav button, nav a', 'e => e.map(x => (x.getAttribute("aria-label") || x.textContent || "") + " [" + (x.getAttribute("data-cy") || x.getAttribute("data-testid") || "") + "]")')][:25])
                zap = []
                pg.on('request', lambda r: zap.append(r.method + ' ' + re.sub(r'^https://www\.otodom\.pl', '', r.url)[:160]) if r.resource_type in ('fetch', 'xhr') and 'otodom' in r.url else None)
                pg.goto('https://www.otodom.pl/pl/oferta/' + k['slug'], wait_until='domcontentloaded', timeout=60000); time.sleep(4)
                zap.clear(); Z._klik(pg, 2); time.sleep(5)
                print('    zapytania po kliknięciu:', zap[:10])
        print(f'\nWYNIK: {"DZIAŁA" if kafle and dobrze == len(kafle) else "NIE DZIAŁA"} ({dobrze}/{len(kafle)})')
        b.close()
        print('KONIEC SPRAWDZENIA')


if __name__ == '__main__':
    main()
