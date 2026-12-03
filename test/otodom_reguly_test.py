# Reguły odczytu ogłoszeń Otodom (parking, rok budowy, meble) i zamiana rekordu listy. Bez sieci.
import os, sys
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'tools'))
import otodom_zbieraj as Z
T = [('Miejsce parkingowe w hali garażowej dodatkowo 250 zł/mc.', 'dodatkowo', 250), ('Czynsz 2500 zł + opłaty. Miejsce postojowe w cenie najmu.', 'wliczony', None),
     ('Parking ogólnodostępny przed blokiem.', 'brak', None), ('Możliwość wynajęcia garażu.', 'nieznany', None), ('Ładne mieszkanie, 2500 zł.', None, None),
     ('Garaż podziemny wliczony w czynsz 300 zł', 'wliczony', None), ('Miejsce parkingowe + 150 PLN', 'dodatkowo', 150), ('Parking osiedlowy 100 zł', 'nieznany', None)]
for t, s, k in T:
    p = Z.parking(t); assert (p or {}).get('stan') == s and (p or {}).get('kwota') == k, (t, p)
assert Z.meble('Mieszkanie w pełni umeblowane') and not Z.meble('Mieszkanie nieumeblowane') and not Z.meble('lokal bez mebli')
assert Z.rok_z({'target': {'Build_year': '2016'}}, '') == 2016 and Z.rok_z({}, 'apartamentowca z 2016 roku przy') == 2016 and Z.rok_z({}, 'cena z 2024 r.') is None and Z.rok_z({'target': {'Build_year': '3016'}}, '') is None
i = {'id': 5, 'slug': 'ladne-ID4abc', 'totalPrice': {'value': 2500}, 'rentPrice': {'value': 400}, 'roomsNumber': 'TWO', 'areaInSquareMeters': 45, 'floorNumber': 'GROUND', 'isPrivateOwner': True, 'title': ' Ładne ',
     'location': {'address': {'street': {'name': 'ul. Lipowa', 'number': '5'}}, 'reverseGeocoding': {'locations': [{'locationLevel': 'voivodeship', 'name': 'lubelskie'}, {'locationLevel': 'city_or_village', 'name': 'Lublin'}, {'locationLevel': 'district', 'name': 'Śródmieście'}]}}}
assert Z.rekord(i) == {'portalId': 'ID4abc', 'url': 'https://www.otodom.pl/pl/oferta/ladne-ID4abc', 'cena': 2500, 'czynsz': 400, 'pokoje': 2, 'm2': 45, 'pietro': 0, 'ulica': 'Lipowa', 'dzielnica': 'Śródmieście', 'miasto': 'Lublin', 'tytul': 'Ładne', 'sprzedawca': 'prywatna'}
assert Z.rekord({**i, 'images': [{'small': 'https://x.olxcdn.com/a.jpg'}]})['foto'] == 'https://x.olxcdn.com/a.jpg' and 'foto' not in Z.rekord({**i, 'images': [{'small': 'javascript:x'}]})
assert Z.rekord({**i, 'hidePrice': True}) is None and Z.rekord({**i, 'estate': 'INVESTMENT'}) is None
assert Z.czynsz_ad({'target': {'Rent': 500}}) == 500 and Z.czynsz_ad({'target': {'Rent': '450.0'}}) == 450 and Z.czynsz_ad({'target': {}}) is None and Z.czynsz_ad({'target': {'Rent': 'x'}}) is None
U = 'https://ireland.apollo.olxcdn.com/v1/files/eyJabc.def/image'
assert Z.zdjecie({'images': [{'url': U}, {'url': U + '2'}]}) == U + ';s=320x240', 'zdjęcie z pola url (format portalu od 11.2026)'
assert Z.zdjecie({'images': [{'small': 'https://x/s.jpg', 'url': U}]}) == 'https://x/s.jpg', 'stary format: small'
assert Z.zdjecie({'images': []}) is None and Z.zdjecie({}) is None, 'bez zdjęcia'
print('otodom_reguly: OK')
# Dodatkowe pola z ogłoszenia (2.12.2026): kaucja, dostępne od, piętra budynku, budynek, ogrzewanie, udogodnienia, zwierzęta
ad = {'target': {'Deposit': '15000', 'Free_from': '2026-12-01', 'Building_floors_num': '4', 'Building_type': ['block'], 'Heating': ['urban'],
                 'Extras_types': ['balcony', 'lift', 'garage', 'terrace', 'two_storey', 'nieznane']}}
assert Z.dodatki(ad, 'Zwierzęta mile widziane.') == {'kaucja': 15000, 'odKiedy': '2026-12-01', 'pieter': 4, 'budynek': 'blok', 'ogrzewanie': 'miejskie',
                                                     'attrs': {'balkon': 1, 'winda': 1, 'garaz': 1, 'taras': 1, 'dwupoziomowe': 1}, 'zwierzeta': 1}
assert Z.dodatki({'characteristics': [{'key': 'deposit', 'value': '3000'}, {'key': 'building_floors_num', 'value': 'floor_10'}]}) == {'kaucja': 3000, 'pieter': 10}
assert Z.dodatki({'target': {'Deposit': 'brak', 'Free_from': 'od zaraz', 'Heating': 'gas'}}) == {'ogrzewanie': 'gazowe'}
assert Z.dodatki({}) == {}
assert Z.zwierzeta('Mieszkanie bez zwierząt.') is False and Z.zwierzeta('Nie akceptujemy zwierząt') is False and Z.zwierzeta('Pet friendly!') is True
assert Z.zwierzeta('Zwierzęta akceptowane') is True and Z.zwierzeta('Blisko park.') is None
r = {'attrs': {'meble': 1}}; Z.dopisz_dodatki(r, {'target': {'Extras_types': ['lift'], 'Deposit': 2000}}); assert r == {'attrs': {'meble': 1, 'winda': 1}, 'kaucja': 2000}
print('otodom_dodatki: OK')
# Rozszerzenie 2.12.2026: nowe grupy, działki/lokale, rynek pierwotny
assert ('sprzedaz/garaz', 'sprzedaz', 'garaz') in Z.GRUPY and ('wynajem/dzialka', 'najem', 'dzialka') in Z.GRUPY and ('sprzedaz/haleimagazyny', 'sprzedaz', 'obiekt') in Z.GRUPY
assert Z.DOLOZONE <= {g[0] for g in Z.GRUPY}
d = Z.dodatki({'target': {'Type': ['building'], 'Media_types': ['water', 'electricity', 'gas', 'xyz'], 'Access_types': ['asphalt']}})
assert d == {'rodzajDzialki': 'budowlana', 'media': ['woda', 'prąd', 'gaz'], 'dojazd': ['asfaltowy']}, d
assert Z.dodatki({'target': {'Use_types': ['office', 'service'], 'Extras_types': ['shop_window']}}) == {'przeznaczenie': ['biurowe', 'usługowe'], 'attrs': {'witryna': 1}}
loc = {'address': {'street': {'name': 'ul. Zmyślona'}}, 'reverseGeocoding': {'locations': [{'locationLevel': 'county', 'name': 'Kraków'}, {'locationLevel': 'city_or_village', 'name': 'Kraków'}, {'locationLevel': 'district', 'name': 'Prądnik Biały'}]}}
kafel = {'id': 9, 'slug': 'osiedle-zmyslone-ID4inw', 'estate': 'INVESTMENT', 'title': 'Osiedle Zmyślone', 'location': loc, 'images': [{'url': U}]}
strona = {'props': {'pageProps': {'ad': {'title': 'Osiedle Zmyślone', 'units': {'items': [
    {'slug': 'm1-osiedle-zmyslone-ID4u1', 'totalPrice': {'value': 650000}, 'areaInSquareMeters': 41.5, 'roomsNumber': 'TWO', 'floorNumber': 'THIRD', 'title': 'M1'},
    {'slug': 'm2-osiedle-zmyslone-ID4u2', 'price': 900000, 'area': 63, 'roomsNumber': 3, 'floorNumber': 1},
    {'slug': 'ukryta-ID4u3', 'hidePrice': True, 'totalPrice': {'value': 1}, 'areaInSquareMeters': 50},
    {'slug': 'osiedle-zmyslone-ID4inw', 'estate': 'INVESTMENT', 'totalPrice': {'value': 500000}, 'areaInSquareMeters': 30},
    {'slug': 'bez-ceny-ID4u4', 'areaInSquareMeters': 50}]}}}}}
lok = sorted((x for x in (Z.rekord_lokalu(u, kafel) for u in Z.lokale_inwestycji(strona)) if x), key=lambda x: x['cena'])
assert [x['portalId'] for x in lok] == ['ID4u1', 'ID4u2'], lok
assert lok[0] == {'ulica': 'Zmyślona', 'dzielnica': 'Prądnik Biały', 'miasto': 'Kraków', 'powiat': 'krakow', 'foto': U + ';s=320x240', 'portalId': 'ID4u1',
                  'url': 'https://www.otodom.pl/pl/oferta/m1-osiedle-zmyslone-ID4u1', 'cena': 650000, 'm2': 41.5, 'pokoje': 2, 'pietro': 3, 'tytul': 'M1',
                  'typ': 'sprzedaz', 'rynek': 'pierwotny', 'inwestycja': 'Osiedle Zmyślone'}, lok[0]
assert lok[1]['pokoje'] == 3 and lok[1]['pietro'] == 1 and lok[1]['tytul'] == 'Osiedle Zmyślone'
k1, k2, k3 = {'slug': 'a'}, {'slug': 'b'}, {'slug': 'c'}
T = 20 * 86400
assert Z.do_otwarcia_inwestycje([k1, k2, k3], {'a': T - 86400, 'b': 5}, T, 5) == [k3, k2], 'nigdy nieotwierane najpierw, potem najstarsze; świeże pomijane'
assert len(Z.do_otwarcia_inwestycje([k1, k2, k3], {}, T, 2)) == 2, 'limit na noc'
print('otodom_rozszerzenie: OK')
# Poprawki po sprawdzeniu na serwerze (2.12.2026): kody lokali, adres lokalu w polu url, piętro/pokoje w innych formatach
assert Z.dodatki({'target': {'Use_types': ['services', 'office', 'retail', 'gastronomy', 'hotel'], 'Extras_types': ['parking', 'asphalt_access', 'heating', 'shop_window', 'elevator']}}) == \
    {'przeznaczenie': ['usługowe', 'biurowe', 'handlowe', 'gastronomiczne', 'hotelowe'], 'attrs': {'garaz': 1, 'witryna': 1, 'winda': 1}}
strona2 = {'props': {'pageProps': {'ad': {'paginatedUnits': {'items': [
    {'url': 'https://www.otodom.pl/pl/oferta/m5-destino-ID4u5', 'price': {'value': 720000}, 'area': 48.2, 'rooms': '2', 'floor': 'floor_4'},
    {'href': '/pl/oferta/m6-destino-ID4u6', 'totalPrice': 810000, 'areaInSquareMeters': 55, 'roomsNumber': 3, 'floorNumber': 'ground_floor'}]}}}}}
lok2 = sorted((x for x in (Z.rekord_lokalu(u, kafel) for u in Z.lokale_inwestycji(strona2)) if x), key=lambda x: x['cena'])
assert [(x['portalId'], x['cena'], x['pokoje'], x['pietro']) for x in lok2] == [('ID4u5', 720000, 2, 4), ('ID4u6', 810000, 3, 0)], lok2
assert Z._pietro('THIRD') == 3 and Z._pietro('floor_10') == 10 and Z._pokoje('MORE') == 10 and Z._pokoje(True) is None
strona3 = {'props': {'pageProps': {'ad': {'paginatedUnits': {'items': [
    {'id': 1, 'slug': '', 'title': '', 'url': 'https://www.otodom.pl/pl/oferta/3-pok-zmyslone-ID4u7', 'characteristics': [
        {'key': 'price', 'value': '650 000 zł'}, {'key': 'm', 'value': '52.03'}, {'key': 'rooms_num', 'value': '3'}, {'key': 'floor_no', 'value': 'floor_2'}]},
    {'id': 2, 'slug': '', 'url': 'https://www.otodom.pl/pl/oferta/2-pok-zmyslone-ID4u8', 'characteristics': [{'key': 'm', 'value': '40'}]}]}}}}}
lok3 = [x for x in (Z.rekord_lokalu(u, kafel) for u in Z.lokale_inwestycji(strona3)) if x]
assert [(x['portalId'], x['cena'], x['m2'], x['pokoje'], x['pietro'], x['tytul']) for x in lok3] == [('ID4u7', 650000, 52.03, 3, 2, 'Osiedle Zmyślone')], lok3
print('otodom_poprawki: OK')
# Kolejne strony lokali z inwestycji (3.12.2026)
def _str(nr, ile, stron=None):
    it = [{'url': f'https://www.otodom.pl/pl/oferta/m-ID4p{nr}x{i}', 'characteristics': [{'key': 'price', 'value': str(500000 + i)}, {'key': 'm', 'value': '50'}]} for i in range(ile)]
    pu = {'items': it, 'pagination': {'totalPages': stron} if stron else {}}
    return {'props': {'pageProps': {'ad': {'paginatedUnits': pu}}}}
assert Z.liczba_stron(_str(1, 10, 4)) == 4 and Z.liczba_stron(_str(1, 10)) is None
assert Z.liczba_stron({'x': {'paginatedUnits': {'items': [], 'pagination': {'totalItems': 32, 'itemsPerPage': 10}}}}) == 4
class _Odp:
    def __init__(s, j, q='PaginatedInvestmentUnits'): s.url, s._j = f'https://www.otodom.pl/api/query?operationName={q}&variables=x', j
    def json(s): return s._j
class _El:
    def __init__(s, pg, ok): s.pg, s.ok = pg, ok
    @property
    def first(s): return s
    def count(s): return 1 if s.ok else 0
    def is_enabled(s, timeout=0): return True
    def scroll_into_view_if_needed(s, timeout=0): pass
    def click(s, timeout=0): s.pg.nr += 1; s.pg.czeka = True
class _Pg:
    def __init__(s, strony, numery=True, start=None): s.strony, s.nr, s.czeka, s.numery, s.sl, s.start = strony, 1, False, numery, [], start
    def on(s, ev, f): s.sl.append(f)
    def remove_listener(s, ev, f): s.sl.remove(f)
    def click(s, sel, timeout=0): raise Exception('brak okna zgody')
    def get_by_role(s, rola, name='', exact=False): return _El(s, rola == 'button' and (name == 'Następna strona' or (s.numery and name.isdigit())))
    def wait_for_timeout(s, ms):
        if s.czeka:  # strona po kliknięciu: najpierw inne zapytanie i (czasem) powtórka strony 1, potem właściwa odpowiedź
            s.czeka = False
            for f in list(s.sl):
                f(_Odp({}, 'GetUser'))
                if s.start: f(_Odp(s.strony[1]))
                if s.nr in s.strony: f(_Odp(s.strony[s.nr]))
Z.next_data, _stare, Z.time.sleep = (lambda pg, url: (200, pg.strony[1])), Z.next_data, (lambda s: None)
pg = _Pg({1: _str(1, 10, 4), 2: _str(2, 10, 4), 3: _str(3, 10, 4), 4: _str(4, 2, 4)}); slad = []
assert len(Z.inwestycja(pg, kafel, slad=slad)) == 32 and pg.nr == 4, slad
assert slad == ['strona 2: numer 2, odpowiedzi 1, nowe lokale 10', 'strona 3: numer 3, odpowiedzi 1, nowe lokale 10', 'strona 4: numer 4, odpowiedzi 1, nowe lokale 2'] and not pg.sl, slad
pg = _Pg({1: _str(1, 10, 4), 2: _str(2, 10, 4), 3: _str(3, 10, 4)}, numery=False)
assert len(Z.inwestycja(pg, kafel)) == 30, 'bez numerów: przycisk „Następna strona”; strona 4 bez odpowiedzi kończy na zebranym'
pg = _Pg({1: _str(1, 10, 4), 2: _str(1, 10, 4)})
assert len(Z.inwestycja(pg, kafel)) == 10 and pg.nr == 2, 'koniec, gdy kolejna strona nie daje nowych lokali'
pg = _Pg({1: _str(1, 10, 50), **{n: _str(n, 10, 50) for n in range(2, 51)}})
assert len(Z.inwestycja(pg, kafel)) == 10 * Z.INW_STRON, 'limit stron'
pg = _Pg({1: _str(1, 10)})
assert len(Z.inwestycja(pg, kafel)) == 10 and pg.nr == 1, 'jedna strona: bez klikania'
pg = _Pg({1: _str(1, 10, 4)}); slad = []
assert len(Z.inwestycja(pg, kafel, slad=slad)) == 10 and slad == ['strona 2: numer 2, odpowiedzi 0, nowe lokale 0'] and not pg.sl, 'brak odpowiedzi strony: zostaje pierwsza strona'
pg = _Pg({1: _str(1, 10, 3), 2: _str(2, 10, 3), 3: _str(3, 5, 3)}, start=True)
assert len(Z.inwestycja(pg, kafel)) == 25, 'powtórzona odpowiedź strony 1 nie przerywa zbierania'
Z.next_data = _stare
print('otodom_strony_inwestycji: OK')
