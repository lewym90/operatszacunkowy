#!/usr/bin/env python3
"""Drugie sprawdzenie (2.12.2026): kody przeznaczenia lokali i gdzie Otodom trzyma mieszkania inwestycji. NIC nie zapisuje.
    /opt/operat-otodom/venv/bin/python otodom_sprawdz2.py
Wypisuje tylko kody pól, nazwy kluczy i liczby (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 2–3 minuty, ok. 12 stron."""
import json, os, re, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')
PRZERWA = 5
PRYWATNE = ('user', 'contact', 'phone', 'seller', 'agency', 'owner', 'email', 'name')


def dane(pg, url):
    st, d = Z.next_data(pg, url); time.sleep(PRZERWA)
    return d


def sa_z(d):
    return (((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') if d else None


def opis_listy(nazwa, d):
    sa = sa_z(d) or {}
    it = sa.get('items') or []
    inw = [i for i in it if i.get('estate') == 'INVESTMENT']
    zw = [i for i in it if i.get('estate') != 'INVESTMENT']
    print(f'   {nazwa}: razem wg portalu {(sa.get("pagination") or {}).get("totalItems")}, na 1. stronie {len(it)}, kafelki inwestycji {len(inw)}, zwykłe {len(zw)}')
    return inw, zw


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE 2 (nic nie zapisuję)')
        print('\n== lokale: kody przeznaczenia i udogodnień')
        d = dane(pg, LISTA % ('sprzedaz/lokal', 1))
        for i in [i for i in (sa_z(d) or {}).get('items') or [] if i.get('slug') and i.get('estate') != 'INVESTMENT'][:3]:
            ad = ((dane(pg, 'https://www.otodom.pl/pl/oferta/' + i['slug']) or {}).get('props', {}).get('pageProps') or {}).get('ad') or {}
            t = ad.get('target') or {}
            print('   Use_types =', json.dumps(t.get('Use_types'), ensure_ascii=False), '| Extras_types =', json.dumps(t.get('Extras_types'), ensure_ascii=False))

        print('\n== rynek pierwotny: kafelek inwestycji na liście')
        d = dane(pg, LISTA % ('sprzedaz/mieszkanie', 1))
        inw, zw = opis_listy('sprzedaż mieszkań', d)
        if not inw:
            d = dane(pg, LISTA % ('sprzedaz/mieszkanie', 2)); inw, _ = opis_listy('strona 2', d)
        if zw: print('   klucze zwykłego ogłoszenia:', ', '.join(sorted(k for k in zw[0] if not k.lower().startswith(PRYWATNE))))
        if not inw: print('   brak kafelków inwestycji'); b.close(); return
        k = inw[0]
        print('   klucze kafelka inwestycji:', ', '.join(sorted(x for x in k if not x.lower().startswith(PRYWATNE))))
        for x in sorted(k):
            if re.search(r'invest|unit|develop|room|area|price', x, re.I): print(f'     {x} = {json.dumps(k[x], ensure_ascii=False)[:200]}')

        print('\n== strona inwestycji')
        d = dane(pg, 'https://www.otodom.pl/pl/oferta/' + k['slug'])
        pp = ((d or {}).get('props') or {}).get('pageProps') or {}
        ad = pp.get('ad') or {}
        print('   klucze pageProps:', ', '.join(sorted(pp)))
        print('   klucze ad:', ', '.join(sorted(x for x in ad if not x.lower().startswith(PRYWATNE))))
        for x in ('developmentId', 'developmentUrl', 'developmentTitle', 'activeUnitsCount', 'awaitingUnitsCount', 'completedUnitsCount', 'advertType', 'adCategory', 'id', 'url'):
            if x in ad: print(f'     ad.{x} = {json.dumps(ad[x], ensure_ascii=False)[:200]}')
        surowe = json.dumps(d or {}, ensure_ascii=False)
        print('   adresy w danych strony z „unit” / „inwestycj” / „development”:', sorted(set(re.findall(r'https?://[^"\\]*(?:unit|inwestycj|investment|development)[^"\\]*', surowe, re.I)))[:8])
        dev = ad.get('developmentId')

        print('\n== próby listy samych mieszkań z inwestycji')
        proby = [('market=PRIMARY', '&market=PRIMARY'), ('viewType=listing', '&viewType=listing'), ('market=PRIMARY + viewType=listing', '&market=PRIMARY&viewType=listing')]
        if dev: proby += [(f'investmentId={dev}', f'&investmentId={dev}'), (f'developmentId={dev}', f'&developmentId={dev}')]
        for nazwa, extra in proby:
            d = dane(pg, LISTA % ('sprzedaz/mieszkanie', 1) + extra)
            inw2, zw2 = opis_listy(nazwa, d)
            if zw2:
                pr = zw2[0]
                print('     pierwsze zwykłe:', ', '.join(f'{x}={json.dumps(pr.get(x), ensure_ascii=False)[:60]}' for x in ('estate', 'transaction', 'isExclusiveOffer', 'investmentId', 'developmentId') if x in pr) or '(brak pól inwestycji)')
        b.close()
        print('\nKONIEC SPRAWDZENIA 2')


if __name__ == '__main__':
    main()
