#!/usr/bin/env python3
"""Czwarte sprawdzenie (3.12.2026): kolejne strony lokali z inwestycji. NIC nie zapisuje.
    /opt/operat-otodom/venv/bin/python otodom_sprawdz4.py
Tylko liczby i nazwy pól (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 2 minuty."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE 4 (nic nie zapisuję)')
        st, d = Z.next_data(pg, LISTA % ('sprzedaz/mieszkanie', 1) + '&market=PRIMARY'); time.sleep(5)
        kafle = [i for i in ((((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') or {}).get('items') or []
                 if i.get('estate') == 'INVESTMENT' and i.get('slug') and (i.get('investmentUnitsNumber') or 0) > 10]
        print(f'inwestycje z ponad 10 lokalami na 1. stronie listy: {len(kafle)}')
        for k in kafle[:2]:
            st, d = Z.next_data(pg, 'https://www.otodom.pl/pl/oferta/' + k['slug']); time.sleep(4)
            pag = ((((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') or {}).get('paginatedUnits', {}).get('pagination')
            print(f'\ninwestycja: lokali wg kafelka {k.get("investmentUnitsNumber")}')
            print('   pagination =', json.dumps(pag, ensure_ascii=False)[:300], '-> stron:', Z.liczba_stron(d) if d else None)
            lok = Z.inwestycja(pg, k)
            print(f'   ZEBRANE LOKALE ZE WSZYSTKICH STRON: {len(lok or [])}')
        b.close()
        print('\nKONIEC SPRAWDZENIA 4')


if __name__ == '__main__':
    main()
