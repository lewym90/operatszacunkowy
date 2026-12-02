#!/usr/bin/env python3
"""Trzecie sprawdzenie (2.12.2026): poprawiony odczyt lokali użytkowych i mieszkań z inwestycji. NIC nie zapisuje.
    /opt/operat-otodom/venv/bin/python otodom_sprawdz3.py
Tylko kody, klucze i liczby (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 1–2 minuty, ok. 8 stron."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')
PRYWATNE = ('user', 'contact', 'phone', 'seller', 'agency', 'owner', 'email', 'name', 'advertiser')


def dane(pg, url):
    st, d = Z.next_data(pg, url); time.sleep(5)
    return d


def opis(x, gl=0):
    if isinstance(x, dict): return '{' + ', '.join(f'{k}: {opis(v, gl + 1) if gl < 1 else type(v).__name__}' for k, v in x.items() if not k.lower().startswith(PRYWATNE)) + '}'
    if isinstance(x, list): return f'lista[{len(x)}]' + (' z ' + opis(x[0], gl + 1) if x and gl < 1 else '')
    return json.dumps(x, ensure_ascii=False)[:60]


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE 3 (nic nie zapisuję)')
        d = dane(pg, LISTA % ('sprzedaz/lokal', 1))
        it = [i for i in ((((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') or {}).get('items') or [] if i.get('slug')]
        for i in it[:2]:
            ad = (((dane(pg, 'https://www.otodom.pl/pl/oferta/' + i['slug']) or {}).get('props') or {}).get('pageProps') or {}).get('ad') or {}
            print('lokal ODCZYTANE:', json.dumps(Z.dodatki(ad), ensure_ascii=False))
        kafle = []
        for n in (1, 2, 3, 4):
            d = dane(pg, LISTA % ('sprzedaz/mieszkanie', n) + '&market=PRIMARY')
            kafle += [i for i in ((((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') or {}).get('items') or [] if i.get('estate') == 'INVESTMENT' and i.get('slug')]
            if len(kafle) >= 2: break
        print(f'kafelki inwestycji: {len(kafle)}')
        for k in kafle[:2]:
            d = dane(pg, 'https://www.otodom.pl/pl/oferta/' + k['slug'])
            ad = (((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') or {}
            print(f'\ninwestycja: lokali wg kafelka {k.get("investmentUnitsNumber")}, totalUnitsCount {json.dumps(ad.get("totalUnitsCount"))}')
            print('   paginatedUnits =', opis(ad.get('paginatedUnits'))[:900])
            print('   unitGroups =', opis(ad.get('unitGroups'))[:600])
            lok = [x for x in (Z.rekord_lokalu(u, k) for u in Z.lokale_inwestycji(d)) if x] if d else []
            print(f'   ROZPOZNANE LOKALE: {len(lok)}' + (f'; przykład: cena {lok[0]["cena"]}, m2 {lok[0]["m2"]}, pokoje {lok[0].get("pokoje")}, piętro {lok[0].get("pietro")}, adres ok: {lok[0]["url"].startswith("https://www.otodom.pl/pl/oferta/")}' if lok else ''))
        b.close()
        print('\nKONIEC SPRAWDZENIA 3')


if __name__ == '__main__':
    main()
