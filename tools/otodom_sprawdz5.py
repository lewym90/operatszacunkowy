#!/usr/bin/env python3
"""Piąte sprawdzenie (3.12.2026): jak strona inwestycji przełącza strony lokali. NIC nie zapisuje.
    /opt/operat-otodom/venv/bin/python otodom_sprawdz5.py
Tylko adresy zapytań, nazwy parametrów i liczby (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 2 minuty."""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')


def strona_i_pierwszy(d):
    pu = ((((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') or {}).get('paginatedUnits') or {}
    it = pu.get('items') or []
    return (pu.get('pagination') or {}).get('page'), (it[0].get('id') if it else None)


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE 5 (nic nie zapisuję)')
        st, d = Z.next_data(pg, LISTA % ('sprzedaz/mieszkanie', 1) + '&market=PRIMARY'); time.sleep(5)
        k = next(i for i in ((((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') or {}).get('items') or []
                 if i.get('estate') == 'INVESTMENT' and i.get('slug') and (i.get('investmentUnitsNumber') or 0) > 20)
        adres = 'https://www.otodom.pl/pl/oferta/' + k['slug']
        st, d = Z.next_data(pg, adres); time.sleep(4)
        print('strona 1:', strona_i_pierwszy(d))
        for par in ('page', 'unitsPage', 'units_page', 'paginatedUnitsPage', 'pageNumber', 'p', 'unitPage'):
            st, d2 = Z.next_data(pg, f'{adres}?{par}=2'); time.sleep(4)
            print(f'   ?{par}=2 ->', strona_i_pierwszy(d2))
        print('\nklik w stronę 2 na stronie inwestycji:')
        pg.goto(adres, wait_until='domcontentloaded', timeout=60000); time.sleep(5)
        for sel in ('#onetrust-accept-btn-handler', 'button:has-text("Akceptuję")'):
            try: pg.click(sel, timeout=3000); break
            except Exception: pass
        zap = []
        pg.on('request', lambda r: zap.append((r.method, r.url, (r.post_data or '')[:400])) if r.resource_type in ('fetch', 'xhr', 'document') else None)
        trafione = None
        for sel in ('[data-cy*="pagination"] >> text="2"', 'nav[aria-label*="agin"] >> text="2"', 'button[aria-label*="następn"]', 'button[aria-label*="Następn"]',
                    'a[aria-label*="następn"]', '[data-cy*="next"]', 'li[title="2"]', 'button:has-text("2")'):
            try:
                el = pg.locator(sel).first
                if el.count():
                    el.scroll_into_view_if_needed(timeout=5000); el.click(timeout=5000); trafione = sel; break
            except Exception: pass
        time.sleep(6)
        print('   kliknięty element:', trafione, '| adres strony po kliknięciu:', re.sub(r'^https://www\.otodom\.pl', '', pg.url)[:200])
        for m, u, pd in zap:
            if 'otodom' not in u or re.search(r'\.(js|css|png|jpg|svg|woff2?)(\?|$)', u): continue
            op = re.search(r'"operationName"\s*:\s*"([^"]+)"', pd)
            print('  ', m, re.sub(r'^https://www\.otodom\.pl', '', u)[:220], ('operacja ' + op.group(1)) if op else '', ('zmienne ' + ','.join(re.findall(r'"(\w+)"\s*:', pd)[:15])) if pd and not op else '')
        b.close()
        print('\nKONIEC SPRAWDZENIA 5')


if __name__ == '__main__':
    main()
