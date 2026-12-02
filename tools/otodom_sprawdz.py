#!/usr/bin/env python3
"""Krótkie sprawdzenie nocnego zbierania na kilku ogłoszeniach (2.12.2026). NIC nie zapisuje do bazy ani na serwer synchronizacji.
Uruchamiać na serwerze w środowisku zbieracza, obok pobranego otodom_zbieraj.py:
    /opt/operat-otodom/venv/bin/python otodom_sprawdz.py
Wypisuje tylko pola techniczne i nazwy kluczy danych portalu (bez tytułów, opisów i danych ogłoszeniodawców). Ok. 2–3 minuty, ok. 15 stron."""
import json, os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import otodom_zbieraj as Z

LISTA = Z.LISTA.replace('{woj}', 'malopolskie')
PRZERWA = 5


def strona_listy(pg, sciezka):
    st, d = Z.next_data(pg, LISTA % (sciezka, 1)); time.sleep(PRZERWA)
    sa = (((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') if d else None
    return sa or {}


def ogloszenie(pg, slug):
    st, d = Z.next_data(pg, 'https://www.otodom.pl/pl/oferta/' + slug); time.sleep(PRZERWA)
    return (((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') if d else None


def pokaz_ogloszenie(pg, nazwa, sciezka, ile=1):
    sa = strona_listy(pg, sciezka)
    items = [i for i in sa.get('items') or [] if i.get('estate') != 'INVESTMENT' and i.get('slug')]
    print(f'\n== {nazwa}: na liście {(sa.get("pagination") or {}).get("totalItems")} ogłoszeń')
    for i in items[:ile]:
        ad = ogloszenie(pg, i['slug'])
        if not ad: print('   nie udało się otworzyć ogłoszenia'); continue
        t = ad.get('target') or {}
        ch = [c.get('key') for c in ad.get('characteristics') or [] if isinstance(c, dict)]
        print('   pola target:', ', '.join(sorted(k for k in t if not k.lower().startswith(('user', 'contact', 'phone', 'seller', 'agency', 'owner')))))
        print('   pola characteristics:', ', '.join(sorted(map(str, ch))))
        print('   ODCZYTANE:', json.dumps(Z.dodatki(ad, Z.tekst(ad.get('description'))), ensure_ascii=False))


def sciezki_lokali(d, sciezka='', wynik=None):
    """Gdzie w danych strony są słowniki z adresem -ID… (pomaga poprawić odczyt, gdy lokali nie znaleziono)."""
    wynik = [] if wynik is None else wynik
    if len(wynik) >= 8: return wynik
    if isinstance(d, dict):
        if isinstance(d.get('slug'), str) and Z.kod(d['slug']):
            wynik.append((sciezka, sorted(k for k in d.keys() if not k.lower().startswith(('user', 'contact', 'phone', 'seller', 'agency', 'owner')))))
        for k, v in d.items(): sciezki_lokali(v, f'{sciezka}.{k}', wynik)
    elif isinstance(d, list):
        for n, v in enumerate(d[:3]): sciezki_lokali(v, f'{sciezka}[{n}]', wynik)
    return wynik


def main():
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        pg = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=Z.UA).new_page()
        print('SPRAWDZENIE ZBIERANIA (nic nie zapisuję)')
        for sc in sorted(Z.DOLOZONE):
            sa = strona_listy(pg, sc)
            print(f'nowa grupa {sc}: {"OK, " + str((sa.get("pagination") or {}).get("totalItems")) + " ogłoszeń" if sa else "BRAK LISTY"}')
        pokaz_ogloszenie(pg, 'najem mieszkań (kaucja, budynek, udogodnienia)', 'wynajem/mieszkanie', 2)
        pokaz_ogloszenie(pg, 'sprzedaż działek (rodzaj, media, dojazd)', 'sprzedaz/dzialka')
        pokaz_ogloszenie(pg, 'sprzedaż lokali (przeznaczenie)', 'sprzedaz/lokal')
        kafle = []
        for n in (1, 2, 3):
            st, d = Z.next_data(pg, LISTA % ('sprzedaz/mieszkanie', n)); time.sleep(PRZERWA)
            sa = (((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') if d else None
            kafle += [i for i in (sa or {}).get('items') or [] if i.get('estate') == 'INVESTMENT' and i.get('slug')]
            if len(kafle) >= 2: break
        print(f'\n== rynek pierwotny: kafelków inwestycji na pierwszych stronach {len(kafle)}')
        for k in kafle[:2]:
            st, d = Z.next_data(pg, 'https://www.otodom.pl/pl/oferta/' + k['slug']); time.sleep(PRZERWA)
            if not d: print('   nie udało się otworzyć inwestycji'); continue
            lok = [x for x in (Z.rekord_lokalu(u, k) for u in Z.lokale_inwestycji(d)) if x]
            print(f'   inwestycja: rozpoznane lokale {len(lok)}' + (f'; przykład: cena {lok[0]["cena"]}, m2 {lok[0]["m2"]}, pokoje {lok[0].get("pokoje")}, piętro {lok[0].get("pietro")}' if lok else ''))
            if not lok:
                for s, klucze in sciezki_lokali(d): print('   gdzie są adresy -ID:', s[:160], '| klucze:', ', '.join(klucze)[:300])
        b.close()
        print('\nKONIEC SPRAWDZENIA')


if __name__ == '__main__':
    main()
