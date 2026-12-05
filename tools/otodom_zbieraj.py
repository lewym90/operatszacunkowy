#!/usr/bin/env python3
"""Zebranie ofert z Otodom dla województwa (--woj lubelskie: całe województwo, jak dotąd; --woj malopolskie: tylko obszar Kraków i okolice = Kraków + 9 powiatów): najem mieszkań, domów, lokali, hal i garaży oraz sprzedaż mieszkań, domów, działek i lokali i import do aplikacji przez synchronizację.
Procedura jak w KONTYNUACJA.md, sekcja 7: lista (wszystkie oferty) + 6 filtrów cech + pełny odczyt TYLKO nowych ogłoszeń (rok budowy, parking, meble).
Import: aplikacja otwarta w tej samej przeglądarce (ta sama logika co na telefonie), podłączona do serwera synchronizacji.
    OPERAT_SYNC_KEY=... python3 otodom_zbieraj.py [--proba] [--app URL] [--sync URL]
--proba: wszystko oprócz zapisu (nic nie trafia do bazy). Zbierane są tylko pola techniczne; opisy służą wyłącznie do odczytu parkingu, roku i mebli i nie są zapisywane."""
import argparse, json, os, re, sys, time
LISTA = 'https://www.otodom.pl/pl/wyniki/%s/{woj}?limit=72&page=%d'   # {woj} wstawiane w main()
# Obszar Kraków i okolice (decyzja właściciela 24.11.2026): powiaty jak w js/obszary.js; nazwy z poziomu „county” portalu, bez „powiat”, bez polskich znaków
OBSZAR = {'malopolskie': {'krakow', 'krakowski', 'wielicki', 'myslenicki', 'bochenski', 'wadowicki', 'chrzanowski', 'miechowski', 'proszowicki', 'olkuski'}}
PL = str.maketrans('ąćęłńóśźżĄĆĘŁŃÓŚŹŻ', 'acelnoszzACELNOSZZ')
powiat_norm = lambda n: re.sub(r'^powiat\s+', '', (n or '').strip().lower()).translate(PL).replace(' ', '-') or None
# (ścieżka portalu, typ, kategoria aplikacji). Najem mieszkań jest pierwszy i ma pełną procedurę (filtry, ogłoszenia).
GRUPY = [('wynajem/mieszkanie', 'najem', 'mieszkanie'), ('wynajem/dom', 'najem', 'dom'), ('wynajem/lokal', 'najem', 'lokal'), ('wynajem/haleimagazyny', 'najem', 'obiekt'), ('wynajem/garaz', 'najem', 'garaz'),
         ('sprzedaz/mieszkanie', 'sprzedaz', 'mieszkanie'), ('sprzedaz/dom', 'sprzedaz', 'dom'), ('sprzedaz/dzialka', 'sprzedaz', 'dzialka'), ('sprzedaz/lokal', 'sprzedaz', 'lokal'),
         ('sprzedaz/garaz', 'sprzedaz', 'garaz'), ('sprzedaz/haleimagazyny', 'sprzedaz', 'obiekt'), ('wynajem/dzialka', 'najem', 'dzialka')]
# grupy dołożone 2.12.2026 (biuro obsługuje każdy rodzaj): niepełna lista takiej grupy nie przerywa zebrania, tylko jest pomijana tej nocy
DOLOZONE = {'sprzedaz/garaz', 'sprzedaz/haleimagazyny', 'wynajem/dzialka'}
STAN = {'ready_to_use': 'gotowe', 'to_renovation': 'do remontu', 'to_completion': 'do wykończenia'}
FILTRY = [('klima', 'AIR_CONDITIONING'), ('taras', 'TERRACE'), ('ogrod', 'GARDEN'), ('garaz', 'GARAGE'), ('winda', 'LIFT'), ('balkon', 'BALCONY')]
PIETRO = {'GROUND': 0, 'FIRST': 1, 'SECOND': 2, 'THIRD': 3, 'FOURTH': 4, 'FIFTH': 5, 'SIXTH': 6, 'SEVENTH': 7, 'EIGHTH': 8, 'NINTH': 9, 'TENTH': 10}
POKOJE = {'ONE': 1, 'TWO': 2, 'THREE': 3, 'FOUR': 4, 'FIVE': 5, 'SIX': 6, 'SEVEN': 7, 'EIGHT': 8, 'NINE': 9, 'TEN': 10, 'MORE': 10}
UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
log = lambda *a: print(*a, flush=True)
brak = lambda n, t: n < t - max(3, 0.1 * t)       # portal nie pokazuje na listach kilku procent ogłoszeń z licznika
kod = lambda s: (re.search(r'-(ID[0-9A-Za-z]+)$', s or '') or [None, None])[1]

# ---------- odczyt danych ----------
def ulica(a):
    s = (a or {}).get('street') or {}
    n = (s.get('name') if isinstance(s, dict) else s) or ''
    n = re.sub(r'^\s*(ul\.|ulica)\s+', '', n.strip(), flags=re.I).strip()
    return n or None

def miejsce(loc):
    """(miasto, dzielnica) z hierarchii lokalizacji portalu; dzielnica = najgłębszy poziom poniżej miejscowości."""
    L = ((loc or {}).get('reverseGeocoding') or {}).get('locations') or []
    m = next((x['name'] for x in L if x.get('locationLevel') == 'city_or_village'), None)
    d = [x['name'] for x in L if x.get('locationLevel') not in ('voivodeship', 'county', 'municipality', 'city_or_village', 'street', 'country')]
    return m, (d[-1] if d else None)

def powiat(loc):
    L = ((loc or {}).get('reverseGeocoding') or {}).get('locations') or []
    c = next((x for x in L if x.get('locationLevel') == 'county'), None)
    return powiat_norm(c.get('name')) if c else None

def zdjecie(i):
    """Adres miniatury zdjęcia głównego z portalu (sam link, plik nie jest pobierany). Tylko do rozpoznania oferty przez pośrednika."""
    im = (i.get('images') or [{}])[0] or {}
    u = im.get('small') or im.get('medium') or ''
    if not u and (im.get('url') or '').startswith('https://'):
        u = re.sub(r';s=[^/]*$', '', im['url']) + ';s=320x240'      # od 11.2026 portal podaje pełny obraz w polu url; miniatura przez parametr rozmiaru
    return u if u.startswith('https://') else None

def rekord(i, typ='najem', kat='mieszkanie'):
    if i.get('hidePrice') or not (i.get('totalPrice') or {}).get('value') or i.get('estate') == 'INVESTMENT' or not (i.get('areaInSquareMeters') or 0) > 0: return None
    m, d = miejsce(i.get('location')); slug = i.get('slug') or ''
    return {'portalId': kod(slug) or str(i.get('id')), 'url': 'https://www.otodom.pl/pl/oferta/' + slug, 'cena': int((i['totalPrice'])['value']),
            'czynsz': int(i['rentPrice']['value']) if (i.get('rentPrice') or {}).get('value') else None, 'pokoje': POKOJE.get(i.get('roomsNumber')),
            'm2': i.get('areaInSquareMeters'), 'pietro': PIETRO.get(i.get('floorNumber')), 'ulica': ulica(((i.get('location') or {}).get('address'))),
            'dzielnica': d, 'miasto': m, 'tytul': (i.get('title') or '').strip(), 'sprzedawca': 'prywatna' if i.get('isPrivateOwner') else 'biuro',
            **({'foto': f} if (f := zdjecie(i)) else {}), **({'powiat': pw} if (pw := powiat(i.get('location'))) else {}),
            **({'typ': typ} if typ != 'najem' else {}), **({'kat': kat} if kat != 'mieszkanie' else {})}

def tekst(html):
    return re.sub(r'\s+', ' ', re.sub(r'<[^>]+>', ' ', html or '')).strip()

KW = r'(?:parking\w*|miejsc\w* (?:parkingow\w*|postojow\w*)|stanowisk\w* (?:postojow\w*|garażow\w*)|garaż\w*|hal\w* garażow\w*)'
def parking(opis):
    """Reguły z procedury: kwota 30–800 zł przy parkingu = dodatkowo; w cenie/wliczone = wliczony; ogólnodostępne = brak; wzmianka niejasna = nieznany; brak wzmianki = nic."""
    t = opis.lower(); okna = [t[max(0, m.start() - 90): m.end() + 110] for m in re.finditer(KW, t)]
    if not okna: return None
    for o in okna:
        if re.search(r'osiedlow|promocj', o): continue
        for k in re.finditer(r'(\d[\d ]{0,4})(?:[,.]\d+)?\s*(?:zł|pln)', o):
            v = int(k.group(1).replace(' ', ''))
            if 30 <= v <= 800 and not re.search(r'wliczon|w cenie', o[max(0, k.start() - 40): k.end() + 40]): return {'stan': 'dodatkowo', 'kwota': v}
    for o in okna:
        if re.search(r'wliczon|w cen(ie|ę)|w czynsz|bez dodatkowych opłat|gratis|bezpłatn', o): return {'stan': 'wliczony'}
    for o in okna:
        if re.search(r'ogólnodostępn|ogolnodostepn|wzdłuż ulicy|przed blokiem bezpłatn', o): return {'stan': 'brak'}
    return {'stan': 'nieznany'}

def rok_z(ad, opis):
    t = (ad.get('target') or {}).get('Build_year'); y = int(t) if t and str(t).isdigit() else None
    if not y:
        m = re.search(r'(?:budyn\w*|blok\w*|apartamentow\w*|kamienic\w*|inwestycj\w*|osiedl\w*)[^.]{0,40}?z (1[89]\d\d|20[0-3]\d) ?r(?:oku|\.)', opis, re.I)
        y = int(m.group(1)) if m else None
    return y if y and 1800 <= y <= time.localtime().tm_year + 3 else None

def meble(opis):
    return bool(re.search(r'(?<!nie)(?<!nie )umeblowan|w pełni wyposażon\w* w meble', opis, re.I)) and not re.search(r'nieumeblowan|bez mebli', opis, re.I)

# Dodatkowe pola z pełnego odczytu ogłoszenia (2.12.2026, prośba właściciela): pomagają ocenić ogłoszenie dla szukającego klienta
# w Mojej Agencji. Tylko pola techniczne; nic o ogłoszeniodawcy. Portal podaje je w ad.target (klucze z wielkiej litery) albo w ad.characteristics.
EXTRAS = {'lift': 'winda', 'balcony': 'balkon', 'terrace': 'taras', 'garage': 'garaz', 'garden': 'ogrod', 'air_conditioning': 'klima',
          'basement': 'piwnica', 'separate_kitchen': 'kuchnia', 'two_storey': 'dwupoziomowe', 'shop_window': 'witryna',
          'elevator': 'winda', 'parking': 'garaz'}   # lokale: elevator, parking (sprawdzone na serwerze 2.12)
# działki i lokale (2.12.2026): rodzaj działki, media, dojazd, przeznaczenie lokalu; nieznane kody portalu są pomijane
RODZAJ_DZIALKI = {'building': 'budowlana', 'agricultural': 'rolna', 'agricultural_building': 'rolno-budowlana', 'recreational': 'rekreacyjna',
                  'forest': 'leśna', 'woodland': 'leśna', 'investment': 'inwestycyjna', 'habitat': 'siedliskowa', 'commercial': 'usługowa'}
MEDIA = {'water': 'woda', 'electricity': 'prąd', 'gas': 'gaz', 'sewage': 'kanalizacja', 'cesspool': 'szambo', 'telephone': 'telefon',
         'internet': 'internet', 'cable_television': 'telewizja kablowa', 'heating': 'ogrzewanie'}
DOJAZD = {'asphalt': 'asfaltowy', 'hard_surfaced': 'utwardzony', 'soft_surfaced': 'nieutwardzony', 'field': 'polny'}
PRZEZNACZENIE = {'office': 'biurowe', 'services': 'usługowe', 'service': 'usługowe', 'retail': 'handlowe', 'shop': 'handlowe', 'commercial': 'handlowe', 'gastronomy': 'gastronomiczne',
                 'stock': 'magazynowe', 'warehouse': 'magazynowe', 'industrial': 'przemysłowe', 'production': 'produkcyjne', 'hotel': 'hotelowe'}
BUDYNEK = {'block': 'blok', 'tenement': 'kamienica', 'apartment': 'apartamentowiec', 'house': 'dom', 'detached': 'dom wolnostojący',
           'semi_detached': 'bliźniak', 'ribbon': 'szeregowiec', 'loft': 'loft', 'infill': 'plomba'}
OGRZEWANIE = {'urban': 'miejskie', 'gas': 'gazowe', 'electrical': 'elektryczne', 'boiler_room': 'kotłownia', 'tiled_stove': 'piece kaflowe', 'other': 'inne'}

def pole_ad(ad, klucz):
    """Wartość pola ogłoszenia: ad.target['Klucz'] albo ad.characteristics[key=klucz]; lista → pierwszy element tylko tam, gdzie trzeba."""
    t = (ad.get('target') or {})
    for k in (klucz, klucz.lower(), klucz[:1].upper() + klucz[1:].lower()):
        if t.get(k) not in (None, '', []): return t[k]
    for c in ad.get('characteristics') or []:
        if isinstance(c, dict) and str(c.get('key', '')).lower() == klucz.lower() and c.get('value') not in (None, ''): return c['value']
    return None

def _int(v, lo, hi):
    try: v = int(float(str(v).replace(' ', '').replace(',', '.')))
    except (TypeError, ValueError): return None
    return v if lo <= v <= hi else None

def _lista(v):
    if isinstance(v, list): return [str(x) for x in v]
    return [x.strip() for x in str(v or '').strip('[]').replace('"', '').replace("'", '').split(',') if x.strip()]

def zwierzeta(opis):
    """True: zwierzęta mile widziane; False: bez zwierząt; None: opis nic nie mówi."""
    if re.search(r'bez zwierz|zwierz\w* (?:nie są |nie )?(?:akceptowan|dozwolon)\w*\s*(?:nie|-)|nie akceptujemy zwierz|zakaz\w* (?:posiadania |trzymania )?zwierz|nie dla (?:os[oó]b )?ze? zwierz|zwierz\w* nie (?:są )?(?:akceptowan|dozwolon|mile)', opis, re.I): return False
    if re.search(r'zwierz\w* (?:są |też |również )?(?:mile widzian|akceptowan|dozwolon|ok\b)|przyjazn\w* zwierz|pet[ -]?friendly|można (?:mieć |z )?(?:psa|kota|zwierz)', opis, re.I): return True
    return None

def dodatki(ad, opis=''):
    """Kaucja, dostępne od, liczba pięter budynku, rodzaj budynku, ogrzewanie, cechy z listy udogodnień, zwierzęta (z opisu)."""
    out = {}
    k = _int(pole_ad(ad, 'Deposit'), 1, 500000)
    if k: out['kaucja'] = k
    od = str(pole_ad(ad, 'Free_from') or '')
    if re.match(r'^\d{4}-\d{2}-\d{2}', od): out['odKiedy'] = od[:10]
    pt = _int(re.sub(r'\D', '', str(pole_ad(ad, 'Building_floors_num') or '')) or None, 0, 80)
    if pt is not None: out['pieter'] = pt
    b = next((BUDYNEK[x] for x in _lista(pole_ad(ad, 'Building_type')) if x in BUDYNEK), None)
    if b: out['budynek'] = b
    o = next((OGRZEWANIE[x] for x in _lista(pole_ad(ad, 'Heating')) if x in OGRZEWANIE), None)
    if o: out['ogrzewanie'] = o
    a = {EXTRAS[x]: 1 for x in _lista(pole_ad(ad, 'Extras_types')) if x in EXTRAS}
    if a: out['attrs'] = a
    z = zwierzeta(opis)
    if z is not None: out['zwierzeta'] = 1 if z else 0
    rd = next((RODZAJ_DZIALKI[x] for x in _lista(pole_ad(ad, 'Type')) if x in RODZAJ_DZIALKI), None)
    if rd: out['rodzajDzialki'] = rd
    for klucz, slownik, nazwa in (('Media_types', MEDIA, 'media'), ('Access_types', DOJAZD, 'dojazd'), ('Use_types', PRZEZNACZENIE, 'przeznaczenie')):
        w = list(dict.fromkeys(slownik[x] for x in _lista(pole_ad(ad, klucz)) if x in slownik))
        if w: out[nazwa] = w
    return out

POLA_DODATKOW = ('kaucja', 'odKiedy', 'pieter', 'budynek', 'ogrzewanie', 'zwierzeta', 'rodzajDzialki', 'media', 'dojazd', 'przeznaczenie', 'inwestycja')

def dopisz_dodatki(r, ad, opis=''):
    d = dodatki(ad, opis)
    if 'attrs' in d: r['attrs'] = {**(r.get('attrs') or {}), **d.pop('attrs')}
    r.update(d)

# ---------- przeglądarka ----------
def next_data(pg, url):
    for proba in range(3):
        try:
            r = pg.goto(url, wait_until='domcontentloaded', timeout=60000); time.sleep(2.5)
            m = re.search(r'<script id="__NEXT_DATA__"[^>]*>(.*?)</script>', pg.content(), re.S)
            if m: return (r.status if r else 0), json.loads(m.group(1))
            if r and r.status == 404: return 404, None
        except Exception as e: log('  błąd strony, ponawiam:', str(e)[:80])
        time.sleep(15 + 15 * proba)
    return 0, None

def lista(pg, extra='', sciezka='wynajem/mieszkanie', typ='najem', kat='mieszkanie'):
    """Wszystkie strony listy. Zwraca (rekordy, liczba ogłoszeń wg portalu) albo (None, ...) gdy czegoś brakuje."""
    out, tot, n, wid, inw = {}, None, 1, set(), {}
    while True:
        st, d = next_data(pg, LISTA % (sciezka, n) + extra)
        sa = (((d or {}).get('props') or {}).get('pageProps') or {}).get('data', {}).get('searchAds') if d else None
        if not sa: return None, tot
        pag = sa.get('pagination') or {}; tot = pag.get('totalItems', tot)
        if not sa.get('items') and n < (pag.get('totalPages') or 1): return None, tot     # pusta strona w środku listy = coś nie tak
        for i in sa.get('items') or []:
            wid.add(i.get('id'))
            if i.get('estate') == 'INVESTMENT' and i.get('slug'): inw[i['slug']] = i
            r = rekord(i, typ, kat)
            if r: out[r['portalId']] = r
        if n >= (pag.get('totalPages') or 1): break
        n += 1; time.sleep(6)
    lista.widziane = len(wid)                      # wszystkie pozycje listy, także pominięte (inwestycje, ukryta cena)
    lista.inwestycje = list(inw.values())          # kafelki inwestycji deweloperskich (rynek pierwotny): lokale czyta się z ich stron
    return list(out.values()), tot

def czynsz_ad(ad):
    """Czynsz administracyjny ze strony ogłoszenia (pole Rent), gdy lista go nie podała."""
    v = (ad.get('target') or {}).get('Rent')
    try: v = int(float(v))
    except (TypeError, ValueError): return None
    return v if 0 < v < 20000 else None

def naprzemian(lista, klucz):
    """Kolejność na zmianę z każdej grupy (zachowuje kolejność w grupie): przy limicie na noc każda grupa dostaje swoją część."""
    g = {}
    for r in lista: g.setdefault(klucz(r), []).append(r)
    out, kol = [], list(g.values())
    for i in range(max((len(x) for x in kol), default=0)):
        out += [x[i] for x in kol if i < len(x)]
    return out

def szczegoly_sprz(pg, r):
    """Oferta sprzedaży: rok budowy, stan wykończenia, rynek, powierzchnia działki domu. Tylko pola techniczne."""
    st, d = next_data(pg, r['url'])
    ad = (((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') if d else None
    if not ad: return 'brak'
    t = ad.get('target') or {}; y = rok_z(ad, '')
    dopisz_dodatki(r, ad, tekst(ad.get('description')))
    rc = czynsz_ad(ad)
    if rc and not r.get('czynsz'): r['czynsz'] = rc
    c = (t.get('Construction_status') or [None])[0]; mk = t.get('MarketType')
    if y: r['rok'] = y
    if STAN.get(c): r['stan'] = STAN[c]
    if mk in ('primary', 'secondary'): r['rynek'] = 'pierwotny' if mk == 'primary' else 'wtorny'
    try:
        if t.get('Terrain_area') and r.get('kat') == 'dom': r['dzm2'] = float(t['Terrain_area'])
    except ValueError: pass
    r['szcz'] = 1
    return 'ok'

def szczegoly_inne(pg, r):
    """Pozostałe rodzaje (2.12.2026): najem domów, lokali, hal, garaży, działek; sprzedaż działek, lokali, garaży, hal.
    Te same pola techniczne co sprzedaż (rok, stan, rynek, czynsz, działka domu) + dodatki (media, przeznaczenie, rodzaj działki…)."""
    return szczegoly_sprz(pg, r)

def szczegoly(pg, r):
    st, d = next_data(pg, r['url'])
    ad = (((d or {}).get('props') or {}).get('pageProps') or {}).get('ad') if d else None
    if not ad: return 'brak'
    opis = tekst(ad.get('description')); y = rok_z(ad, opis); p = parking(opis)
    rc = czynsz_ad(ad)
    if rc and not r.get('czynsz'): r['czynsz'] = rc
    if y: r['rok'] = y
    if p: r['parking'] = p
    if meble(opis): r['attrs'] = {'meble': 1}
    dopisz_dodatki(r, ad, opis)
    r['szcz'] = 1
    return 'ok'

# ---------- rynek pierwotny (2.12.2026) ----------
# Lista wyników pokazuje inwestycję jednym kafelkiem; lokale są na jej stronie. Ich dokładnego miejsca w danych strony portal nie opisuje,
# więc szukamy w całych danych słowników wyglądających jak lokal (adres -ID…, cena, metraż). Położenie bierzemy z kafelka inwestycji.
INW_STAN = os.path.join(os.environ.get('OPERAT_ZB_DIR', '/var/lib/operat-otodom'), 'inwestycje.json')
INW_CO_ILE_DNI = 7
LOKALI_NAJWYZEJ = 400

def _wartosc(v):
    if isinstance(v, dict): v = v.get('value')
    if isinstance(v, str): v = re.sub(r'[^\d.,]', '', v).replace(',', '.')
    try: return float(v)
    except (TypeError, ValueError): return None

def _pokoje(p):
    """'TWO' / 2 / '2' / 'more' → liczba pokoi."""
    if isinstance(p, bool): return None
    if isinstance(p, int): return p if 0 < p <= 20 else None
    if isinstance(p, str):
        if p.upper() in POKOJE: return POKOJE[p.upper()]
        return _int(p, 1, 20)
    return None

def _pietro(f):
    """'THIRD' / 3 / 'floor_3' / 'ground_floor' / 'GROUND' → numer piętra (parter 0)."""
    if isinstance(f, bool): return None
    if isinstance(f, int): return f if -2 <= f <= 80 else None
    if isinstance(f, str):
        if f.upper() in PIETRO: return PIETRO[f.upper()]
        if 'ground' in f.lower() or 'parter' in f.lower(): return 0
        m = re.search(r'(-?\d+)', f)
        return int(m.group(1)) if m and -2 <= int(m.group(1)) <= 80 else None
    return None

def slug_lokalu(x):
    """Adres lokalu: pole slug albo ostatni człon pola url/href (.../oferta/nazwa-ID…)."""
    if isinstance(x.get('slug'), str) and kod(x['slug']): return x['slug']
    for k in ('url', 'href', 'link'):
        v = x.get(k)
        if isinstance(v, str):
            m = re.search(r'/oferta/([\w\-]+-ID[0-9A-Za-z]+)', v)
            if m: return m.group(1)
    return ''

def cecha_lokalu(x, *klucze):
    """Wartość z listy characteristics lokalu (strona inwestycji podaje tam cenę, metraż, pokoje, piętro; sprawdzone 2.12)."""
    for c in x.get('characteristics') or []:
        if isinstance(c, dict) and str(c.get('key', '')).lower() in klucze and c.get('value') not in (None, ''): return c['value']
    return None

def cena_lokalu(x):
    return _wartosc(x.get('totalPrice')) or _wartosc(x.get('price')) or _wartosc(cecha_lokalu(x, 'price'))

def metraz_lokalu(x):
    return _wartosc(x.get('areaInSquareMeters')) or _wartosc(x.get('area')) or _wartosc(cecha_lokalu(x, 'm', 'area'))

def lokale_inwestycji(dane):
    """Słowniki lokali z danych strony inwestycji (rekurencyjnie, bez zgadywania struktury)."""
    wynik, widziane, stos = [], set(), [dane]
    while stos and len(wynik) < LOKALI_NAJWYZEJ:
        x = stos.pop()
        if isinstance(x, list): stos.extend(x); continue
        if not isinstance(x, dict): continue
        slug = slug_lokalu(x)
        cena, m2 = cena_lokalu(x), metraz_lokalu(x)
        if kod(slug) and cena and m2 and x.get('estate') != 'INVESTMENT' and slug not in widziane:
            widziane.add(slug); wynik.append(x); continue
        stos.extend(x.values())
    return wynik

def polozenie_kafla(k):
    """Położenie inwestycji z jej kafelka (ulica, dzielnica, miasto, powiat) i jej zdjęcie."""
    loc = k.get('location'); m, d = miejsce(loc)
    r = {'ulica': ulica((loc or {}).get('address')), 'dzielnica': d, 'miasto': m, 'powiat': powiat(loc), 'foto': zdjecie(k)}
    return {x: v for x, v in r.items() if v}

def rekord_lokalu(u, kafel):
    """Lokal z inwestycji → rekord jak z listy; położenie, powiat i zdjęcie (gdy lokal go nie ma) z kafelka inwestycji."""
    if u.get('hidePrice'): return None
    baza = polozenie_kafla(kafel)
    cena, m2 = cena_lokalu(u), metraz_lokalu(u)
    if not cena or not m2 or cena < 10000: return None
    pk = _pokoje(next((u[k] for k in ('roomsNumber', 'rooms', 'roomsNum') if u.get(k) is not None), cecha_lokalu(u, 'rooms_num')))
    pt = _pietro(next((u[k] for k in ('floorNumber', 'floor', 'floorNo') if u.get(k) is not None), cecha_lokalu(u, 'floor_no')))
    slug = slug_lokalu(u)
    r = {**baza,
         'portalId': kod(slug), 'url': 'https://www.otodom.pl/pl/oferta/' + slug, 'cena': int(cena), 'm2': m2, 'pokoje': pk, 'pietro': pt,
         'tytul': (u.get('title') or kafel.get('title') or '').strip(), 'typ': 'sprzedaz', 'rynek': 'pierwotny', 'inwestycja': (kafel.get('title') or '').strip()[:120]}
    if (f := zdjecie(u)): r['foto'] = f
    return {k: v for k, v in r.items() if v is not None}

INW_WERSJA = 2  # 3.12.2026: zbieramy wszystkie strony lokali — inwestycje otwarte wcześniej (tylko 1. strona) otwieramy ponownie

def stan_inwestycji():
    try: st = json.load(open(INW_STAN))
    except (OSError, ValueError): st = {}
    return st if isinstance(st, dict) and st.get('_wersja') == INW_WERSJA else {'_wersja': INW_WERSJA}

def zapisz_stan_inwestycji(st):
    try:
        with open(INW_STAN + '.tmp', 'w') as f: json.dump(st, f)
        os.replace(INW_STAN + '.tmp', INW_STAN)
    except OSError as e: log('    nie zapisano stanu inwestycji:', e)

def do_otwarcia_inwestycje(kafle, st, teraz, najwyzej):
    """Inwestycje nieotwierane od tygodnia (najpierw nigdy nieotwierane), najwyżej `najwyzej` w jednym przebiegu."""
    stare = [k for k in kafle if teraz - st.get(k['slug'], 0) >= INW_CO_ILE_DNI * 86400]
    stare.sort(key=lambda k: st.get(k['slug'], 0))
    return stare[:najwyzej]

INW_STRON = 8  # najwyżej tyle stron lokali jednej inwestycji (po 10 lokali)

def liczba_stron(d):
    """Liczba stron lokali z `paginatedUnits.pagination` (różne nazwy pól); None, gdy nie wiadomo."""
    stos = [d]
    while stos:
        x = stos.pop()
        if isinstance(x, list): stos.extend(x); continue
        if not isinstance(x, dict): continue
        p = (x.get('paginatedUnits') or {}).get('pagination') if isinstance(x.get('paginatedUnits'), dict) else None
        if isinstance(p, dict):
            for k in ('totalPages', 'pageCount', 'pages'):
                if isinstance(p.get(k), int) and p[k] > 0: return p[k]
            tot, na = p.get('totalItems') or p.get('total') or p.get('totalResults'), p.get('itemsPerPage') or p.get('limit') or p.get('perPage')
            if isinstance(tot, int) and isinstance(na, int) and na > 0: return -(-tot // na)
            return None
        stos.extend(x.values())
    return None

ZGODA = ('#onetrust-accept-btn-handler', 'button:has-text("Akceptuję")')
ZAPYTANIE_LOKALI = 'operationName=PaginatedInvestmentUnits'  # zapytanie, którym strona inwestycji sama pobiera kolejną stronę lokali (sprawdzone 3.12.2026)

def _klik(pg, nr):
    """Klika na stronie inwestycji numer strony `nr` albo „Następna strona”; zwraca, co kliknięto, albo None."""
    for opis, el in ((f'numer {nr}', lambda: pg.get_by_role('button', name=str(nr), exact=True)),
                     ('następna', lambda: pg.get_by_role('button', name='Następna strona'))):
        try:
            e = el().first
            if e.count() and e.is_enabled(timeout=2000):
                e.scroll_into_view_if_needed(timeout=5000); e.click(timeout=5000); return opis
        except Exception: pass
    return None

def inwestycja(pg, kafel, stron=INW_STRON, slad=None):
    """Lokale inwestycji ze wszystkich stron. Strona 1 z danych strony; kolejne tak, jak robi to człowiek:
    klik w numer strony i odczyt odpowiedzi, którą strona sama pobiera (ZAPYTANIE_LOKALI).
    Każdy kłopot kończy na tym, co już zebrane (co najmniej pierwsza strona). `slad` (lista) dostaje opis kroków."""
    adres = 'https://www.otodom.pl/pl/oferta/' + kafel['slug']
    st, d = next_data(pg, adres)
    if not d: return None
    wynik = {x['portalId']: x for x in (rekord_lokalu(u, kafel) for u in lokale_inwestycji(d)) if x}
    ile = min(liczba_stron(d) or 1, stron)
    if ile < 2: return list(wynik.values())
    odp = []; lap = lambda r: odp.append(r) if ZAPYTANIE_LOKALI in r.url else None  # w obsłudze zdarzenia tylko zapis (sync API)
    pg.on('response', lap)
    try:
        for sel in ZGODA:
            try: pg.click(sel, timeout=3000); break
            except Exception: pass
        pg.wait_for_timeout(2000)
        for nr in range(2, ile + 1):
            odp.clear(); co = _klik(pg, nr); nowe, czytane = {}, 0
            for _ in range(15 if co else 0):  # do 15 s na odpowiedź strony
                pg.wait_for_timeout(1000)
                for r in odp[czytane:]:
                    try: j = r.json()
                    except Exception: continue
                    for x in (rekord_lokalu(u, kafel) for u in lokale_inwestycji(j)):
                        if x and x['portalId'] not in wynik: nowe[x['portalId']] = x
                czytane = len(odp)
                if nowe: break
            if slad is not None: slad.append(f'strona {nr}: {co or "nie kliknięto"}, odpowiedzi {len(odp)}, nowe lokale {len(nowe)}')
            if not nowe: break
            wynik.update(nowe); pg.wait_for_timeout(2000)
    finally:
        pg.remove_listener('response', lap)
    return list(wynik.values())

# ---------- aplikacja ----------
def otworz_aplikacje(ctx, app, sync, key):
    pg = ctx.new_page(); pg.goto(app + '#/start', wait_until='load', timeout=90000)
    pg.wait_for_function('() => window.__am && window.__am.sync', timeout=90000)
    pg.evaluate('([u, k]) => window.__am.sync.connect(u, k)', [sync, key])
    for _ in range(60):
        st = pg.evaluate('() => window.__am.sync.status()')
        if st['state'] == 'ok': break
        if st['state'] in ('error', 'offline'): raise SystemExit('Synchronizacja nie działa: ' + str(st.get('error')))
        time.sleep(2)
    return pg

ZNANE_JS = '''() => { const S = window.__am.S, k = s => ((s || '').match(/-(ID[0-9A-Za-z]+)$/) || [])[1];
  const m = {}, sz = {}, all = S.offers.concat(S.poza, S.katy || [], S.sprz || []); for (const o of all) { const a = k(o.url) || (/^ID/.test(o.portalId || '') ? o.portalId : null); if (a) m[a] = o.portalId || null; if (o.portalId) { m['#' + o.portalId] = o.portalId; if (o.szcz) sz[o.portalId] = 1; } }
  const woj = {}; for (const o of all) { const w = o.woj || 'lubelskie'; woj[w] = (woj[w] || 0) + 1; }
  return { m, sz, n: S.offers.length, wszystkie: all.length, zebrania: (S.ust.zebrania || []).length, woj }; }'''

def main():
    ap = argparse.ArgumentParser(); ap.add_argument('--proba', action='store_true')
    ap.add_argument('--app', default='https://lewym90.github.io/operatszacunkowy/'); ap.add_argument('--sync', default='https://188-68-247-201.sslip.io/operat-sync')
    ap.add_argument('--woj', default='lubelskie', choices=['lubelskie', 'malopolskie']); ap.add_argument('--max-otwarc', type=int, default=600, help='najem: ile ogłoszeń otworzyć w jednym przebiegu (pierwsze zebranie obszaru: reszta w kolejnych)')
    ap.add_argument('--max-nowych', type=int, default=None); ap.add_argument('--max-sprzedaz', type=int, default=800, help='ile ogłoszeń sprzedaży otworzyć w jednym przebiegu (reszta w kolejnych)'); ap.add_argument('--test-szczegoly', type=int, help=argparse.SUPPRESS)
    ap.add_argument('--max-inne', type=int, default=400, help='pozostałe rodzaje (lokale, działki, hale, garaże, domy na wynajem): ile ogłoszeń otworzyć w jednym przebiegu')
    ap.add_argument('--max-inwestycji', type=int, default=80, help='rynek pierwotny: ile stron inwestycji otworzyć w jednym przebiegu (każda co tydzień)'); a = ap.parse_args()
    global LISTA; LISTA = LISTA.replace('{woj}', a.woj); obszar = OBSZAR.get(a.woj)
    # w obszarze (np. Kraków i okolice) tylko oferty z powiatów obszaru; Lublin: całe województwo jak dotąd
    wobszarze = (lambda r: (r.get('powiat') in obszar) or (not r.get('powiat') and (r.get('miasto') or '').lower() == 'kraków')) if obszar else (lambda r: True)
    key = os.environ.get('OPERAT_SYNC_KEY', '')
    if not key: raise SystemExit('Brak klucza synchronizacji (OPERAT_SYNC_KEY).')
    from playwright.sync_api import sync_playwright
    with sync_playwright() as p:
        b = p.chromium.launch(headless=True, args=['--disable-blink-features=AutomationControlled'])
        ctx = b.new_context(locale='pl-PL', timezone_id='Europe/Warsaw', viewport={'width': 1366, 'height': 900}, user_agent=UA)
        log('1/5 Aplikacja: pobieram bazę z serwera...')
        app = otworz_aplikacje(ctx, a.app, a.sync, key); zn = app.evaluate(ZNANE_JS)
        log(f'    w bazie {zn["wszystkie"]} ofert (najem mieszkań w obszarze aplikacji {zn["n"]}; wg województw {zn["woj"]}), zebrań {zn["zebrania"]}')
        pierwsze = zn['woj'].get(a.woj, 0) < 100                     # pierwsze zebranie tego województwa: wszystko jest nowe
        maxn0 = a.max_nowych
        # bezpiecznik: baza z serwera nie doszła (liczone wszystkie oferty, niezależnie od obszaru, który aplikacja pokazuje)
        if zn['wszystkie'] < 100: raise SystemExit('Baza wygląda na niepełną (mniej niż 100 ofert). Przerywam, nic nie zapisano.')
        pg = ctx.new_page()
        log(f'2/5 Lista ofert ({a.woj}{", obszar Kraków i okolice" if obszar else ", całe województwo"})...')
        wsz, tot = lista(pg)
        if wsz is None or not tot or brak(lista.widziane, tot): raise SystemExit(f'Lista niepełna ({len(wsz or [])} z {tot}). Przerywam, nic nie zapisano.')
        log(f'    {len(wsz)} ofert (portal podaje {tot}); w Lublinie {sum(1 for r in wsz if r["miasto"] == "Lublin")}; w Krakowie {sum(1 for r in wsz if r["miasto"] == "Kraków")}')
        if obszar:
            pw = {}; [pw.__setitem__(r.get('powiat') or 'brak powiatu', pw.get(r.get('powiat') or 'brak powiatu', 0) + 1) for r in wsz]
            log('    powiaty (najem mieszkań): ' + ', '.join(f'{k} {v}' for k, v in sorted(pw.items(), key=lambda x: -x[1])))
        filtry = {}; kafle_inw = []
        for k, f in FILTRY:
            time.sleep(8); rr, t = lista(pg, '&extras=%5B' + f + '%5D')
            if rr is None or t is None or brak(lista.widziane, t): log(f'    filtr {k}: niepełny, pomijam'); continue
            filtry[k] = rr; log(f'    filtr {k}: {len(rr)}')
        inne = []                                                    # pozostałe kategorie: wszystkie muszą przejść, inaczej przerwanie (pełne zebranie oznaczyłoby je jako nieaktualne)
        for sc, typ, kat in GRUPY[1:]:
            time.sleep(8); rr, t = lista(pg, '', sc, typ, kat)
            if sc in DOLOZONE and (rr is None or t is None): log(f'    {sc}: lista niepełna, pomijam tej nocy'); continue
            if sc == 'sprzedaz/mieszkanie': kafle_inw = list(lista.inwestycje)
            # sprzedaż: portal liczy osobno mieszkania w inwestycjach, które lista pokazuje jednym kafelkiem, więc tam wystarczą wszystkie strony
            if rr is None or t is None or (typ == 'najem' and brak(lista.widziane, t)): raise SystemExit(f'Lista {sc} niepełna ({len(rr or [])} z {t}). Przerywam, nic nie zapisano.')
            wid = lista.widziane
            if sc == 'sprzedaz/mieszkanie':
                time.sleep(8); wt, t2 = lista(pg, '&market=SECONDARY', sc, typ, kat)
                if wt is None or brak(lista.widziane, t2): raise SystemExit(f'Lista rynku wtórnego niepełna ({len(wt or [])} z {t2}). Przerywam, nic nie zapisano.')
                log(f'    w tym rynek wtórny: {len(wt)} (portal {t2})'); wt = {x['portalId'] for x in wt}
                for x in rr: x['rynek'] = 'wtorny' if x['portalId'] in wt else 'pierwotny'
            inne += rr; log(f'    {sc}: {len(rr)} (portal {t}, pozycji na liście {wid})')
        if obszar:
            przed = len(wsz) + len(inne); wsz = [r for r in wsz if wobszarze(r)]; inne = [r for r in inne if wobszarze(r)]; filtry = {k: [r for r in v if wobszarze(r)] for k, v in filtry.items()}
            log(f'    w obszarze: najem mieszkań {len(wsz)}, pozostałe {len(inne)} (odrzucone spoza obszaru: {przed - len(wsz) - len(inne)})')
            if not wsz: raise SystemExit('Żadnej oferty z obszaru (zła nazwa powiatu?). Przerywam, nic nie zapisano.')
        for r in wsz + inne + [x for v in filtry.values() for x in v]: r['woj'] = a.woj
        for r in wsz + inne + [x for v in filtry.values() for x in v]:      # numer ogłoszenia jak w bazie
            pid = zn['m'].get(r['portalId'])
            if pid: r['portalId'] = pid
        nowe = [r for r in wsz if r['portalId'] not in zn['m'] and ('#' + r['portalId']) not in zn['m']]
        log(f'3/5 Nowe ogłoszenia: {len(nowe)}{" (pierwsze zebranie tego województwa)" if pierwsze else ""}')
        # bezpiecznik: gdy prawie wszystko wygląda na nowe, coś jest nie tak z rozpoznawaniem ogłoszeń (po przerwie w zbieraniu nowych bywa więcej, więc próg względny)
        maxn = maxn0 if maxn0 is not None else (30000 if pierwsze else max(400, int(0.6 * len(wsz))))
        if len(nowe) > maxn: raise SystemExit(f'Podejrzanie dużo nowych ({len(nowe)}). Przerywam, nic nie zapisano.')
        # do otwarcia: nowe + (poza Lublinem) wcześniej zebrane, ale jeszcze nieotwarte; najwyżej --max-otwarc w jednym przebiegu, reszta w kolejnych
        dotw = nowe + ([r for r in wsz if r not in nowe and r['portalId'] not in zn['sz']] if a.woj != 'lubelskie' else [])
        otw = dotw[:a.max_otwarc]; log(f'    otwieram {len(otw)} ogłoszeń najmu (rok, parking, meble, czynsz, kaucja, budynek, udogodnienia){f"; pozostałe {len(dotw) - len(otw)} w kolejnych zebraniach" if len(dotw) > len(otw) else ""}')
        st = {'ok': 0, 'brak': 0}
        for i, r in enumerate(otw[:a.test_szczegoly] if a.test_szczegoly else otw, 1):
            st[szczegoly(pg, r)] += 1; time.sleep(4)
            if i % 20 == 0: log(f'    {i}/{len(otw)}')
        szcz = {x['portalId']: x for x in otw}
        for v in filtry.values():
            for r in v:
                if r['portalId'] in szcz: r.update({k: szcz[r['portalId']][k] for k in ('rok', 'parking', 'attrs', *POLA_DODATKOW) if k in szcz[r['portalId']]})
        pk = {}
        for r in otw: pk[(r.get('parking') or {}).get('stan', 'brak wzmianki')] = pk.get((r.get('parking') or {}).get('stan', 'brak wzmianki'), 0) + 1
        log(f'    kaucja {sum(1 for r in otw if r.get("kaucja"))}, dostępne od {sum(1 for r in otw if r.get("odKiedy"))}, zwierzęta w opisie {sum(1 for r in otw if "zwierzeta" in r)}')
        log(f'    odczytano {st["ok"]}, niedostępne {st["brak"]}; rok budowy {sum(1 for r in otw if r.get("rok"))}, umeblowane {sum(1 for r in otw if r.get("attrs"))}, parking {pk}')
        kol = [r for r in inne if r.get('typ') == 'sprzedaz' and r.get('kat') in (None, 'dom') and r['portalId'] not in zn['sz']]
        kol.sort(key=lambda r: r.get('rynek') != 'wtorny')
        kol = naprzemian(kol, lambda r: r.get('kat') or 'mieszkanie')[:a.max_sprzedaz];   # mieszkania i domy na zmianę: domy nie czekają, aż skończą się mieszkania log(f'    sprzedaż: otwieram {len(kol)} ogłoszeń (rok, stan, rynek; reszta w kolejnych zebraniach)'); ok2 = 0
        for i, r in enumerate(kol, 1):
            ok2 += szczegoly_sprz(pg, r) == 'ok'; time.sleep(4)
            if i % 50 == 0: log(f'    {i}/{len(kol)}')
        log(f'    odczytano {ok2}; stan: ' + str({k: sum(1 for r in kol if r.get('stan') == k) for k in STAN.values()}))
        pozost = [r for r in inne if r['portalId'] not in zn['sz'] and not (r.get('typ') == 'sprzedaz' and r.get('kat') in (None, 'dom'))]
        pozost = naprzemian(pozost, lambda r: (r.get('typ') or 'najem', r.get('kat') or 'mieszkanie'))[:a.max_inne];   # każdy rodzaj dostaje część nocy log(f'    pozostałe rodzaje: otwieram {len(pozost)} ogłoszeń (rok, stan, media, przeznaczenie, rodzaj działki, kaucja)'); ok3 = 0
        for i, r in enumerate(pozost, 1):
            ok3 += szczegoly_inne(pg, r) == 'ok'; time.sleep(4)
            if i % 50 == 0: log(f'    {i}/{len(pozost)}')
        log(f'    odczytano {ok3}; działki z rodzajem {sum(1 for r in pozost if r.get("rodzajDzialki"))}, z mediami {sum(1 for r in pozost if r.get("media"))}, lokale z przeznaczeniem {sum(1 for r in pozost if r.get("przeznaczenie"))}')
        st_inw = stan_inwestycji(); teraz = time.time()
        kafle_inw = [k for k in kafle_inw if not obszar or wobszarze(polozenie_kafla(k))]
        otw_inw = do_otwarcia_inwestycje(kafle_inw, st_inw, teraz, a.max_inwestycji)
        log(f'    rynek pierwotny: inwestycji na liście {len(kafle_inw)}, otwieram {len(otw_inw)} (każdą co {INW_CO_ILE_DNI} dni)'); lok, puste = [], 0
        dalsze = [0, 0]
        for i, k in enumerate(otw_inw, 1):
            slad = []; u = inwestycja(pg, k, slad=slad); time.sleep(4)
            if u is None: continue
            puste += not u; lok += u; st_inw[k['slug']] = teraz
            if slad: dalsze[0] += 1; dalsze[1] += sum(int(x.rsplit(' ', 1)[1]) for x in slad if 'nowe lokale' in x)
            if slad and dalsze[0] <= 3: log('      ' + ' | '.join(slad))
            if i % 20 == 0: log(f'    {i}/{len(otw_inw)}')
        log(f'    dalsze strony lokali: inwestycji z wieloma stronami {dalsze[0]}, dociągnięte lokale {dalsze[1]}')
        widz = {r['portalId'] for r in inne}; lok = [r for r in {x['portalId']: x for x in lok}.values() if r['portalId'] not in widz]
        for r in lok: r['woj'] = a.woj; r['portalId'] = zn['m'].get(r['portalId']) or r['portalId']
        inne += lok; log(f'    lokale z inwestycji: {len(lok)} (inwestycje bez rozpoznanych lokali: {puste})')
        if a.proba:
            log('4/5 PRÓBA: nic nie zapisuję.'); log('WYNIK: PRÓBA UDANA'); b.close(); return
        log('4/5 Import do aplikacji (jedno zebranie)...')
        w = app.evaluate('(x) => { const r = window.__am.importOffers(x[0], { pelne: true, woj: x[1] }); return { dodane: r.added, zaktualizowane: r.updated, zebranie: r.zebranie.id }; }', [wsz + inne, a.woj])
        for k, rr in filtry.items(): app.evaluate('([x, k, w]) => window.__am.importOffers(x, { attrs: [k], woj: w })', [rr, k, a.woj])
        pz = app.evaluate('() => { const S = window.__am.S, a = S.offers.concat(S.katy, S.sprz, S.poza), k = a.filter(o => o.woj === "malopolskie"); return [S.offers.length, S.katy.length, S.sprz.length, S.poza.length, k.length]; }')
        log(f'    nowe {w["dodane"]}, znane {w["zaktualizowane"]}, zebranie nr {w["zebranie"]}')
        log(f'    w bazie: najem mieszkań {pz[0]}, najem domów/lokali/hal/garaży {pz[1]}, sprzedaż {pz[2]} (obszar aplikacji), spoza obszaru {pz[3]}; razem Kraków i okolice {pz[4]}')
        log('5/5 Wysyłam na serwer...')
        app.evaluate('() => window.__am.sync.run()'); time.sleep(3)
        for _ in range(90):
            s = app.evaluate('() => window.__am.sync.status()')
            if s['state'] == 'ok': break
            if s['state'] in ('error', 'offline'): raise SystemExit('Wysyłka nie powiodła się: ' + str(s.get('error')))
            time.sleep(2)
        if otw_inw: zapisz_stan_inwestycji(st_inw)
        log('    zapisane na serwerze'); log('WYNIK: ZEBRANIE ZAPISANE. Otwórz aplikację na telefonie, pobierze zmiany sama.')
        b.close()

if __name__ == '__main__':
    main()
