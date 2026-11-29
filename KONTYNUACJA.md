# KONTYNUACJA — OPERAT SZACUNKOWY (AM Nieruchomości)

Plik przekazania pracy między kontami/sesjami Claude. Stan na **2026-11-23, wersja aplikacji 1.27.4** (pełna analiza z teczki, IRR/NPV, jakość porównań, porównanie wycen, promienie, nowe raporty z numeracją, mapa rentowności).
Ten plik zawiera całą wiedzę potrzebną do kontynuacji: nie wymaga dostępu do poprzednich rozmów ani do poprzedniego projektu Claude.

> **UWAGA — repozytorium jest PUBLICZNE (GitHub Pages).** W tym pliku nie ma i nie wolno zapisywać haseł, kluczy, tokenów, kodu synchronizacji „AMSYNC1:…”, adresu IP serwera ani danych ofert/klientów. Nigdy nie wklejaj klucza synchronizacji do czatu ani na zrzut ekranu — właściciel wpisuje go sam.

---

## 0. PROMPT STARTOWY (dla nowego konta Claude)

Właściciel wkleja do nowej sesji (z podpiętym GitHubem i repo `lewym90/operatszacunkowy`):

> „Odczytaj plik KONTYNUACJA.md z repozytorium lewym90/operatszacunkowy i kontynuuj pracę nad aplikacją OPERAT SZACUNKOWY.”

**Co ma zrobić Claude, zaczynając sesję:**
1. Dołączyć repo do sesji (narzędzie dodawania repozytorium GitHub, jeśli jest) i sklonować je do katalogu roboczego; przeczytać ten plik w całości.
2. Przeczytać `README.md` i `server/README.md`, `git log --oneline | head -20`, uruchomić `bash test/all.sh` (oczekiwane: „WSZYSTKIE TESTY OK”; wymaga Node i Playwrighta z Chromium, Pythona 3; przy braku Node: `apt install -y nodejs`; jeśli w katalogu brak `package.json`, test silnika w tools/osm_silnik.mjs wymaga `{"type":"module"}`).
3. Odpowiedzieć właścicielowi jednym zdaniem, że wczytał stan, i podać krótko co jest otwarte (sekcja 11) — nie streszczać całego pliku.
4. Dalej pracować według zasad z sekcji 2 i 9.
5. Nie ma dostępu do starych dokumentów „Projects/APLIKACJE” z poprzedniego konta: ich istotną treść zawiera ten plik (sekcje 3–8). Jeśli nowe konto ma własny projekt, można tam zapisać kopię tego pliku i dokumentów z katalogu `docs/` (jeśli istnieją).
6. Właściciel nie jest programistą: odpowiedzi po polsku, krótko, najpierw odpowiedź; komendy dla serwera jako jedna linia do skopiowania (sekcja 9).

---

## 1. Idea i właściciel

- Właściciel: biuro **AM Nieruchomości** (Lublin). Biuro otwiera najwcześniej w **lutym 2027**. Marka: „Sprawdzone do końca.”, kolory onyx #0B0B0D + złoto #C8A44D, fonty Marcellus + Archivo.
- Aplikacja: PWA „OPERAT SZACUNKOWY” — orientacyjna ocena wartości **sprzedaży** (z cen transakcyjnych RCN) i **najmu** (z ofert Otodom oraz własnych umów). Nazwa aplikacji jest tylko dla właściciela; w raportach dla klienta jej nie ma (raport = „Orientacyjna analiza…”, wynik to „szacunkowa wartość”, nie wycena rzeczoznawcy).
- Repo: `lewym90/operatszacunkowy`, kod lokalnie zwykle w `/home/claude/operatszacunkowy`. Publikacja: GitHub Pages `https://lewym90.github.io/operatszacunkowy/` (wdrożenie po pushu trwa 1–3 min). Dane (oferty, historia, RCN) są tylko w telefonie (IndexedDB) i na prywatnym serwerze właściciela; repo zawiera sam kod.
- **Od 24.11.2026 (decyzja właściciela): głównym założeniem jest praca na komputerze; telefon i tablet to dodatek.** Układ ekranów projektujemy najpierw pod komputer (szeroki ekran), potem dopasowujemy do telefonu. Dotąd aplikacja powstawała pod iPhone'a (PWA z ekranu początkowego), więc zrzuty z telefonu nadal są cenne przy błędach.

## 2. Zasady ustalone z właścicielem (obowiązujące)

1. **Bez wymyślonych liczb** i korekt „z głowy”; za mało danych = brak wyniku.
2. **Zmian metody wyceny nie wdrażamy bez walidacji na prawdziwych danych** (walidacja wsteczna/krzyżowa, liczby w dokumencie).
3. **Raport dla klienta**: daje WYLICZONĄ kwotę, bez ostrzeżeń i gwiazdek; techniczne notatki są filtrowane z raportu.
4. **Nie zawężamy się do mieszkań**: wszystkie rodzaje nieruchomości (domy, grunty, lokale, hale, garaże) w wycenie, na mapach i w danych. Najem innych rodzajów tylko z ofert/własnych umów (RCN nie ma czynszów).
5. **Narzędzie ma być profesjonalne i nie może ośmieszyć pośrednika przed klientem.** Odległości do ważnych punktów (przystanki, szkoły…) liczymy WYŁĄCZNIE od dokładnego budynku znalezionego w urzędowym rejestrze adresów — **nigdy od środka ulicy, nigdy ze współrzędnych transakcji RCN**. Brak adresu w rejestrze = brak odległości (komunikat), bez zgadywania. Nie podstawiamy „podobnej” ulicy sami (błąd Rokickiego→Ruckiego) — tylko podpowiedź do potwierdzenia.
6. **Import danych w aplikacji, nie przez czat.** Przechowywane tylko pola techniczne ofert (cena, czynsz, metraż, pokoje, piętro, ulica, dzielnica, rok, znaczniki cech, link); bez opisów, zdjęć i danych osobowych.
7. Linki do ogłoszeń widoczne wszędzie, gdzie pokazują się oferty z bazy (poza raportem klienta: brak konkretnych ofert/linków z portali).
8. **Najpierw odpowiedź**, gdy właściciel pyta tylko o odpowiedź. Odpowiedzi po polsku, zwięźle, bez przechwałek; błędy przyznawać wprost i naprawiać.
9. **Klucz synchronizacji**: nigdy w czacie, na zrzutach, w plikach repo.
10. **Zbieranie ofert** (Otodom): tylko własny użytek, spokojne tempo, tylko pola techniczne. Od 18.11.2026 (decyzja właściciela) zbieranie może robić sam serwer, uruchamiane przez właściciela (docelowo przyciskiem w aplikacji); bez harmonogramu nocnego bez jego zgody. Sprawa regulaminu (sekcja 8, punkt 15) pozostaje otwarta.
11. **Jedna karta aplikacji naraz** (dwie karty doprowadziły do utraty ofert z serwera; od 1.11.2 jest zabezpieczenie, ale zasada zostaje).

## 3. Architektura aplikacji

PWA bez budowania i bez zależności (zwykłe pliki), ES-modules. Dane lokalnie: IndexedDB (`js/store.js`) + localStorage.

| Plik | Rola |
|---|---|
| `index.html`, `css/app.css`, `manifest.webmanifest`, `sw.template.js` → `sw.js` | powłoka PWA; **SW generowany** `python3 tools/mksw.py .` |
| `js/app.js` | główny interfejs: ekran Start (8 kafelków), na telefonie pasek Start/Wycena/Mapa/Rynek/Więcej (reszta w menu), na komputerze boczne menu ze wszystkim; widoki Wycena, Mapa, Rynek, Oferty, Dane, Historia, Raporty, Ustawienia; formularze, raport, teczki, CRM, kalkulator, okolica |
| `js/engine.js` | silnik wyceny: sprzedaż mieszkań (porównania RCN), sprzedaż pozostałych rodzajów (`estimateSaleKat`), najem (hybryda A+B, `estimateRentKat` dla innych rodzajów), pewność, przedziały |
| `js/rcn.js` | wczytanie i filtrowanie danych RCN z serwera |
| `js/geokod.js` | geokoder adresów (GUGiK UUG, PRG), dopasowanie nazw ulic, podpowiedzi, cache |
| `js/osm.js` | warstwy OSM (7), odległości (`nearest`, `okolica`) |
| `js/mapa.js` | mapa Leaflet i warstwy |
| `js/rynek.js` | zakładka Rynek (trendy, rentowność, czas ekspozycji, wykresy SVG) |
| `js/report.js` | raport PDF (3 warianty: krótki / pełny / z wykresami rynku), sekcja „Najbliższe okolice” |
| `js/invest.js` | kalkulator inwestycyjny (podatki orientacyjne, kredyt) |
| `js/parseOtodom.js`, `js/pdfimport.js` | odczyt ofert z tekstu/PDF |
| `js/sync.js` | synchronizacja z własnym serwerem (kod „AMSYNC1:…” = klucz; ochrona przed masowym usunięciem) |
| `js/ui.js` | pomocnicze elementy UI (uwaga: eksportuje m.in. `suggest` — dlatego w app.js geokoder importowany jako `suggestAddr`) |
| `server/*`, `tools/*` | skrypty serwerowe i narzędzia analityczne (sekcja 6) |
| `test/*` | testy (sekcja 9) |

**Wersjonowanie (obowiązkowe przy każdej zmianie kodu):** zwiększyć `const VERSION` w `js/app.js` **oraz** w `sw.template.js` (tam jako `am-wycena-vX.Y.Z`; muszą się zgadzać, pilnuje tego test w `test/all.sh`; `mksw.py` tylko wstawia listę plików, wersji nie zmienia), uruchomić `python3 tools/mksw.py .`, następnie `bash test/all.sh`, commit, push. Bez tego telefon trzyma starą wersję. Po pushu właściciel zamyka i ponownie otwiera aplikację.

Model ofert: `o.hc=[[idZebrania,cena],...]` (historia cen; pierwszy element = najstarsza, ostatni = obecna); statusy: nowe / aktualne / nieaktualne; zebrania `S.ust.zebrania=[{id,ts,pelne,n}]`; filtry listy Oferty (`S.of.status`): Wszystkie, Zmiany cen, Nowe ogłoszenia, Aktualne, Nieaktualne. Wyceny zapisywane w `wyceny` (wycena może mieć `e.geo` — wynik geokodowania budynku).

## 4. Silnik wyceny i walidacje (wyniki zmierzone)

### Sprzedaż (mieszkania)
Porównania z RCN (wolny rynek lub rynek pierwotny bezprzetargowo, pełna własność, cena samego lokalu), waga położenia, świeżości, podział ceny przy wielolokalowych, **korekta czasu** (zmiana rok do roku z ≥100 transakcji w oknie 12 mies., ograniczona −10%…+15%; od 1.15.1).
Walidacja na RCN (62 063 rekordów, 41 560 użytecznych mieszkań; wycena tylko z transakcji wcześniejszych):
- próbka A (300, ost. 6 mies.): bez korekty błąd 9,2% (obciążenie +5,7%), z korektą 7,9% (0,0%);
- próbka B (300, ost. 9 mies.): 9,9% → 7,6%; pokrycie przedziału ok. 50%.
- Ograniczenie: testowane w okresie rosnących cen; dolne ograniczenie −10% to założenie.
**Sprawdzone i NIEwdrożone:** model ridge na RCN (11,3% błędu vs 7,6% porównań; mieszanki 70/30 i 50/50 bez poprawy); standard przy sprzedaży (RCN go nie zawiera → tylko pytanie informacyjne).

### Sprzedaż (pozostałe rodzaje) — `estimateSaleKat`
Cena za m² powierzchni właściwej rodzajowi; wagi: położenie (do 12 km), powierzchnia (log), podtyp, wiek transakcji, okno 3→5→8 lat. Powierzchnia użytkowa budynku jest tylko dla ok. 1/3 domów.

### Najem (mieszkania) — metoda hybrydowa (1.12.0)
- Warstwa A: porównania (30 najlepszych) + premie cech (ridge + bootstrap, min. 15 ofert po każdej stronie cechy).
- Warstwa B: ridge na ln(cena/m²), min. 60 ofert; cechy: metraż, pokoje, parter, piętro ≥5, przedziały roku budowy (<1990, 1990–2007, 2008–2017, ≥2018, nieznany), „wysoki standard” w tytule, klimatyzacja, winda, balkon, taras, ogród, garaż, meble (tylko gdy ≥15 znanych po obu stronach), dzielnica (λ=10), ulica (≥2 oferty, λ=2).
- Wartość centralna = exp(0,6·ln B + 0,4·ln A). Przedział = środkowe 50% błędów z testu wstecznego, ×1,25 przy niezgodzie A i B (>0,15), pewność obniżana przy niezgodzie >0,2. „Standard: wysoki” w formularzu podnosi wynik (jedyny sposób, by wycena wiedziała o luksusie).
- Walidacja krzyżowa 10-krotna na 358 ofertach: MAPE hybryda 11,8% (obciążenie +0,3%); same porównania 13,4%; sam model 13,4%; nowe budynki 8,2% zamiast 10,6%; pokrycie przedziału 51% (66% nowe, 42% stare, 38% duże). Granica: szum cen ofertowych 12–14%.
- Punkt kontrolny Granata (52 m², 3 pok., 1. piętro, Wrotków, rok 2025): ok. 2619 zł (2334–2984); ze „standard wysoki” ok. 2858 (2547–3257). Wrotków ma tylko ok. 10 ofert (niższa pewność).
- Przedziały: wariant ważonych kwantyli (`RANGE_MODE='seg'`) poprawia pokrycie z 6,7 do 5,8 pkt (szum) → zostaje `'base'`. Wrócić, gdy będzie kilkaset ofert więcej (`test/cvrent.js`).
- Cena oferty = czynsz BEZ opłat administracyjnych (mediana opłat ok. 14 zł/m², ok. 600 zł/mies.); decyzja właściciela: nie pokazujemy czynszu łącznie z opłatami.
- Cechy z treści ogłoszeń (sprzęt, ogrzewanie) dają tylko ok. 0,7 pkt MAPE → niepolecane (punkt 7 listy).
- Rynek najmu jest prawie całkiem umeblowany (325 z 360), więc obniżki za brak mebli nie da się zmierzyć (<15 ofert).
- Najem pozostałych rodzajów: `estimateRentKat` (≥5 pozycji, niska pewność), źródło: własne umowy właściciela (waga ×2) i oferty.

### Normalizacja ulic
`streetKey`: „Ks. Wincentego Granata” = „Granata”; numer domu usuwany; „3 Maja”, „Lubelskiego Lipca 80” zachowane.

## 5. Dane zewnętrzne i ustalenia

### RCN (ceny transakcyjne; dane publiczne, bezpłatne od 13.02.2026)
- WFS GUGiK: warstwy `ms:lokale`, `ms:budynki`, `ms:dzialki`, `ms:powiaty`. Zapytanie działa BEZ `srsName`; geometria w EPSG:2180 (przeliczana na WGS84).
- Warstwy budynki i dzialki powtarzają też transakcje LOKALAMI, więc domy/grunty wyłuskuje się po `NIER_RODZAJ`; jeden wiersz = jedna transakcja.
- Lokale: `LOK_FUNKCJA` = mieszkalna, garaz, handlowoUslugowa, biurowa, produkcyjna, inna. Budynki: `BUD_RODZAJ` = mieszkalny, handlowoUslugowy, biurowy, przemyslowy, zbiornikiSilosyMagazyny, gospodarczy, transportuILacznosci, pozostaleNiemieszkalne, oswiatyISportu, szpitale. Działki: `DZI_PRZEZN_WMPZP`, `DZI_SPOSOB_UZYT`.
- **Jednostki:** powierzchnia gruntu bywa w m², a bywa w HEKTARACH — jednostkę ustala się po tym, czy cena za m² mieści się w rozsądnym przedziale; gdy niejednoznaczne, rekord pomijany.
- Daty bywają błędne (rok 0204) i z przyszłości; odrzucane, wtedy rok z numeru aktu. Transakcje wielu nieruchomości w jednym akcie i udziały pomijane. Rodzaj transakcji: wolnyRynek oraz sprzedazBezprzetargowa na rynku pierwotnym.
- Obszar: prostokąt Lublin + okolice. `LOK_NR_KOND` (piętro): numeracja NIEPOTWIERDZONA. Brak roku budowy w RCN i w EGiB Lublina.

### OpenStreetMap (punkty okolicy)
7 warstw: przystanki, szkoły, przedszkola, sklepy, parki, przychodnie/szpitale, uczelnie. Serwer pobiera je raz w tygodniu do `osm_lublin.json` (`tools/osm_export.py`, `server/osm_refresh.sh`, timer `operat-osm`, instalacja `server/install_osm.sh`). Aplikacja czyta plik, adres wyprowadza z `S.ust.rcnUrl` (podmiana nazwy pliku; `osmUrl`). Powód: publiczny Overpass z telefonu dawał HTTP 504; serwery Overpass bywają dławione (skrypt: limit 60 s, log, kilka serwerów).

**Wpływ otoczenia na cenę — zmierzony i odrzucony (1.11.2026):**
- Test 1 (prosty model, `tools/osm_analiza.py`, CV 5-krotna, 42 133 mieszkania): wszystkie warstwy razem +0,37 pkt (mediana 9,34→8,91%).
- Test 2 (prawdziwy silnik, `tools/osm_silnik.mjs`): bez poprawki mediana 8,65%, średni 12,64%; z poprawką z otoczenia średni błąd ROŚNIE o 0,33–0,44 pkt dla każdej warstwy i wszystkich razem → **NIE używamy otoczenia w wycenie**. Warstwy zostają jako informacja (mapa, panel, raport). Najem nie testowany (brak podstaw, by oczekiwać inaczej).

### Geokodowanie adresów (PRG/GUGiK UUG) — od 1.21.0
- Usługa: `https://services.gugik.gov.pl/uug/?request=GetAddress&address=Lublin, <ulica> <nr>` (JSON, CORS `*`; wyniki pod kluczami "1".., pola: city, street, number, ulic, code, x (easting), y (northing) w EPSG:2180, accuracy; parametr „only exact numbers”:1 → brak wyników, gdy numeru nie ma). Przeliczenie EPSG:2180→WGS84 w JS (`fromEpsg2180`), zgodne z Pythonem (Granata 1 → 51.19946, 22.55288).
- NIE nadają się: pełne pobranie PRG oraz WFS EMUiA/PRG (401 lub puste).
- Walidacja (`tools/geokod_test.py`, 300 adresów z RCN): znaleziono 300/300; odchyłka od punktu RCN: mediana 8 m, p90 29 m, p99 82 m; jedno fałszywe dopasowanie nazwy (Rokickiego→Ruckiego) → reguła dopasowania nazw.
- **Reguła nazw:** wszystkie wpisane człony muszą pasować do członów oficjalnej nazwy; tytuły (ul, al, ks, gen, płk…) pomijane; to samo słowo, gdy wspólny prefiks ≥5 znaków i ≥ (długość krótszego − 3). Niejednoznaczność → lista kandydatów. Kody błędów: `brak_ulicy`, `brak_numeru`, `siec`, `niejednoznaczne`, `nie_znaleziono`.
- **Podpowiedzi** (`suggest`, 1.21.1): po „nie ma takiego budynku” szuka ulic o niemal identycznej nazwie (UUG + znane ulice z aplikacji), sprawdza, że pod tym numerem jest budynek, pokazuje „Czy chodziło o: Ks. Wincentego Granata 1” — **użycie dopiero po kliknięciu użytkownika**. Przykład: „Granta 1” → podpowiedź „Granata 1”.
- Cache: klucz `geokod`, 180 dni, max 400 wpisów (też jako fallback offline). Pierwsze wyszukanie adresu wymaga sieci. Usługa GUGiK jest publiczna i żywa (może się zmienić/być niedostępna).
- Silnik wyceny sprzedaży nadal używa własnego położenia z RCN (osobny temat); dokładny punkt z PRG służy tylko do odległości.
- Miasto jest domyślnie „Lublin” (`geocode({ulica,nr,miasto='Lublin'})`); przy innych miastach trzeba je przekazać.

### Zachowanie w aplikacji (odległości)
- Najem (mieszkania): pole „Nr budynku” w jednej linii z „Ulica”; sprzedaż: pole „Nr” obok ulicy.
- Panel wyceny (najem i sprzedaż): karta „Najbliższe okolice” — oficjalny adres („Ks. Wincentego Granata 1, Lublin (20-489)”), źródło, kafelki odległości w metrach; „Zmień adres lub wskaż na mapie”.
- Nie znaleziono: komunikat, pola ulicy/numeru, „Szukaj budynku”, podpowiedzi, „Pokaż najbliższe numery w rejestrze”, „Wskaż budynek na mapie” (punkt ręczny, źródło `reczne`, wymaga potwierdzenia).
- Raport klienta (pełny i rynkowy, nie krótki): sekcja „Najbliższe okolice”, 2 kolumny, odległości zaokrąglone do 10 m („ok. 190 m”), podpis ze źródłem położenia („Państwowy Rejestr Granic, GUGiK” lub „wskazano ręcznie”) i danych punktów („© współtwórcy OpenStreetMap”). Bez adresu w rejestrze raport nie zawiera odległości (w aplikacji podpowiedź dla pośrednika).

## 6. Serwer właściciela (VPS „lewym90”) — bez sekretów

Adres IP i domena są znane właścicielowi (wpisane w ustawieniach aplikacji); nie zapisujemy ich tutaj. Serwer pracuje jako root; skrypty pobierane z GitHub Pages do `/opt/operat-*` (po pushu poczekać 1–3 min).

- **Synchronizacja:** usługa `operat-sync` (port 18795), `/opt/operat-sync`, klucz w `/etc/operat-sync.env`, baza `/var/lib/operat-sync`, Caddy: `handle_path /operat-sync/*`. Zapis: ostatni zapis wygrywa (per rekord). Kopie zapasowe: `server/backup_sync.sh` (zainstalowane 30.10, działają).
- **RCN:** timer `operat-rcn.timer` (03:40 ±15 min) → `/opt/operat-rcn/rcn_refresh.sh`: `rcn_export.py` (lokale → `/var/www/operat-data/rcn_lublin.json`) + `rcn_export_inne.py` (budynki + działki → `rcn_inne.json`); `rcn_meta.json` ma wersje obu plików. Awaria eksportu domów/gruntów nie blokuje mieszkań. Ręcznie: `systemctl start operat-rcn.service`, log: `journalctl -u operat-rcn`. Inne miasta: `server/rcn_miasto.sh` (po `bash install_rcn.sh`), np. `bash rcn_miasto.sh chelm 51.143 23.472`.
- **OSM:** timer `operat-osm` (tygodniowo), `osm_lublin.json` w `/var/www/operat-data`; zainstalowane przez właściciela 1.11.
- Pliki w `/var/www/operat-data` serwowane przez Caddy z `Access-Control-Allow-Origin: *`; adres wpisany w aplikacji: Dane → Adres pliku z serwera (`S.ust.rcnUrl`).
- **Termius skleja wklejone wieloliniowe polecenia** → dla właściciela zawsze jedna linia do skopiowania w osobnym polu (np. `curl -fsSL <URL skryptu z Pages> | bash`). Dłuższe skrypty udostępniamy jako pliki w repo i uruchamiamy jednolinijkowo, jako root.
- Instrukcja dla nowego urządzenia: plik `Operat-nowe-urzadzenie.txt` (poza repo; w razie potrzeby przygotować ponownie bez klucza).

## 7. Oferty Otodom — stan danych i procedura zbierania

### Stan
- 29.10: pierwszy pełny przegląd najmu mieszkań w Lublinie, 363 oferty (358 po scaleniu duplikatów). 31.10: drugie pełne zebranie: baza 368 ofert (340 aktualnych, 8 nowych, 20 nieaktualnych, 3 spadki cen w historii). Zsynchronizowane na serwer.
- **Kolejne pełne zebranie: po 5–7 listopada** (≥7 dni od pierwszego) — odblokuje kartę „Czas ekspozycji” (punkt 19).
- Baza ofert i umów domów/lokali/hal jest pusta (wyniki, gdy właściciel doda ≥5 pozycji danej kategorii).

### Procedura (wersja 1.18.0)
**Dla wszystkich aktualnych ofert (lista, 72 na stronę, ok. 6 stron, ok. 366 ogłoszeń):** cena, czynsz administracyjny, pokoje, m², piętro, ulica (bez „ul.”, „al.” zostaje), dzielnica, miasto, tytuł, sprzedawca, link, identyfikator portalu.
**Cechy z filtrów portalu** (6 przejść listy z parametrem `extras=%5B...%5D`): AIR_CONDITIONING, TERRACE, GARDEN, GARAGE, LIFT, BALCONY. Oferta ma 1, jeśli jest na liście filtra, inaczej 0.
**Tylko dla NOWYCH ofert — pełny odczyt ogłoszenia:** rok budowy (pole „Rok budowy” lub wyraźne „z 2026 roku”); parking: stan i kwota (30–800 zł przy słowie kluczowym = dodatkowo; „w cenie/wliczone” = wliczony; osiedlowe/promocyjne/niejasne = nieznany; „ogólnodostępne” = brak); meble = 1 tylko gdy ogłoszenie wyraźnie mówi „umeblowane” albo „w pełni wyposażone w meble”, inaczej nieznane.
**Czego NIE robić ponownie:** znanych ofert nadal widocznych (mają komplet danych); ofert, których już nie ma (dostają status nieaktualne). Z listy bierzemy tylko to, co się zmienia: cenę (historia) i czynsz.
**Historia cen:** gdy cena z listy różni się od zapisanej, aplikacja dopisuje zmianę do `o.hc`; lista Oferty pokazuje „aktualna zł (poprzednio X zł, Y zł)”.
**Statusy i zebrania:** import łączy się z ostatnim zebraniem, jeśli ma <12 h, inaczej tworzy nowe. Dopasowanie oferty: po `portalId`, potem po kluczu (cena, czynsz, pokoje, m², piętro, ulica, dzielnica, miasto); duplikaty tego samego mieszkania scalają się po kluczu. nieaktualne = ostatnio widziana przed ostatnim pełnym zebraniem (zostaje w bazie i liczy się w wycenach); nowe = pierwszy raz w ostatnim zebraniu (gdy zebrań >1); inaczej aktualne. Import pełnego przeglądu: `importOffers(found,{pelne:true,attrs})`.
**Zbieranie z serwera (od 18.11.2026, zalecane):** `curl -fsSL https://lewym90.github.io/operatszacunkowy/server/otodom_zbieraj.sh | bash -s -- --proba` (sprawdzenie bez zapisu), potem bez `--proba` (zapis). Działa w tle (systemd-run, jednostka `operat-otodom`), postęp `tail -f /var/lib/operat-otodom/log.txt`, środowisko `/opt/operat-otodom/venv` (Playwright, osobne od Trendo). `tools/otodom_zbieraj.py`: dane z `__NEXT_DATA__` listy całego województwa (72/stronę) i 6 filtrów `extras`, pełny odczyt tylko nowych ogłoszeń (rok z `target.Build_year` lub opisu, parking i meble wg reguł z opisu; opisu nie zapisujemy), import przez aplikację otwartą w przeglądarce serwera (`__am.sync.connect` z kluczem z `/etc/operat-sync.env`, potem `importOffers` pełny + 6 razy z `attrs:[k]`, `sync.run`). Dopasowanie do bazy po kodzie `ID…` z linku, więc stare numery ogłoszeń zostają. Bezpieczniki: baza <100 ofert, lista <90% licznika portalu, filtr <90% (pomijany), >400 nowych → przerwanie bez zapisu. Portal nie pokazuje na listach 3–6% ogłoszeń z licznika (inwestycje, ukryta cena), niezależnie od sortowania. Test 18.11 na lokalnej kopii serwera: 411 z 424 ofert, import poprawny (historia cen, brak duplikatów). Reguły: `test/otodom_reguly_test.py`.
**Od 1.26.0 zbieracz bierze też (decyzja właściciela 18.11):** najem domów, lokali, hal i magazynów (`kat: obiekt`), garaży oraz sprzedaż mieszkań, domów, działek i lokali (`typ: 'sprzedaz'`). Pule w aplikacji (`podziel`): `S.offers` najem mieszkań w Lublinie (jak dotąd), `S.katy` najem innych kategorii w Lublinie (tylko `estimateRentKat`), `S.sprz` sprzedaż w Lublinie (nigdzie w wycenach, czeka na funkcje), `S.poza` spoza Lublina. Synchronizacja i zapis obejmują wszystkie (kolekcja `offers`). Sprzedaż: ogłoszenia otwierane po kolei, najwyżej 800 na przebieg (`--max-sprzedaz`), najpierw rynek wtórny mieszkań, potem pierwotny, potem domy; pola `rok`, `stan` (gotowe / do remontu / do wykończenia), `rynek`, `dzm2` (domy), znacznik `szcz`. Wszystkie kategorie muszą wejść w jednym przebiegu (pełne zebranie oznacza brakujące jako nieaktualne); niepełna lista dowolnej kategorii = przerwanie bez zapisu. Kontrola sprzedaży: wszystkie strony bez pustych + liczba na rynku wtórnym (portal liczy mieszkania inwestycji osobno). Flagi sprzedaży i innych kategorii: zakresy z `KAT` (parseOtodom `flagsKat`). Funkcje na ofertach sprzedaży (luz negocjacyjny wobec RCN, typowa cena ofertowa, okazje, wpływ stanu) budujemy po pierwszym zebraniu, na zmierzonych danych, z podglądem dla właściciela.
**Pierwsze zebranie z serwera 20/21.11.2026 (z zapisem, kopia bazy przed: `/root/sync-przed-otodom.db`):** zebranie nr 3, nowe 6779, znane 279; w bazie: najem mieszkań Lublin 513, najem domów/lokali/hal/garaży 398, sprzedaż Lublin 2054, spoza Lublina 4201. Ogłoszenia sprzedaży: otwarte 800 (gotowe 578, do remontu 105, do wykończenia 46); reszta w kolejnych zebraniach. Następne: funkcje na ofertach sprzedaży (pomiar luzu negocjacyjnego wobec RCN itd., podgląd dla właściciela).
**Przycisk w aplikacji (1.27.0, zaakceptowany 21.11):** Dane → „Zbieranie ofert przez serwer”. `POST /v1/zbieranie` (klucz synchronizacji) zapisuje `/var/lib/operat-sync/zbieraj.req`; `operat-otodom-start.path` → `operat-otodom-start.service` (root, oneshot) pobiera `otodom_zbieraj.sh` i uruchamia go. `GET /v1/zbieranie` zwraca `/var/lib/operat-otodom/stan.json` (trwa / gotowe / blad, start, koniec, wynik) i ostatnie linie logu. Blokady: trwa → 409, start mniej niż godzinę temu → 429. Instalacja jednorazowa: `server/zbieranie_install.sh`.
**1.27.1 (21.11, zaakceptowane):** miniatura zdjęcia głównego (`foto`: sam link do miniatury z listy portalu, bez pobierania plików) tylko w Monitoringu ofert, nigdy w wycenach ani raportach; czynsz administracyjny osobną linią („+ czynsz adm. X zł” / „nie podano”), uzupełniany z ogłoszenia (`target.Rent`) przy otwieraniu; w wycenach nadal bez opłat. Przełącznik wycen jako mała ikona oka (`.otg`, wyłączona: `.wyl` + znaczek „wyłączona z wycen”).
**1.27.2 (23.11):** Operat działa też wewnątrz Mojej Agencji (kafelek „Wycena”, kopia przypiętej wersji wgrywana stamtąd poleceniem `aktualizuj_operat`; docelowo Operat będzie tylko tam). Nowe: dane nieruchomości w adresie — `#/wycena?tryb=sprzedaz|najem&kat=…&ulica=…&nr=…&dzielnica=…&m2=…&dzm2=…&pokoje=…&pietro=…&rok=…` wypełniają formularz wyceny od czysta (`js/adres.js`, test `test/adres.test.mjs`); przycisk „Wyceń w Operacie” na karcie oferty w Mojej Agencji. Tylko dane nieruchomości, bez osób. Usunięty przypadkowy katalog `undefined/` (zrzuty z testu uruchomionego bez argumentu) i wykluczony w `tools/mksw.py`.
**1.27.4 (23.11):** raport dla klienta z wyceny otwartej z Mojej Agencji (adres z `oferta=<nr>`) ma przycisk „Dołącz do oferty”: PDF trafia prosto do dokumentów oferty w programie biura. Przycisk pojawia się tylko, gdy strona udostępnia `window.amDolaczRaport` (robi to wbudowany Operat w Mojej Agencji); samodzielny Operat działa jak dotąd. Formularz wypełniany z teczki lub od zera zeruje powiązanie z ofertą.

**1.27.3 (23.11):** odświeżenie po nowej wersji tylko, gdy wcześniej stroną zarządzał service worker Operatu (w Mojej Agencji najpierw obsługuje ją service worker biura i niepotrzebne odświeżenie gubiło dane przekazane w adresie).
**Technika w przeglądarce (panel Claude), dawna:** lista `?page=N`; parser artykułów pomija śmieci karuzeli („…”, „1 / 14”) i startuje od pierwszej linii z ceną; identyfikatory per filtr: tylko artykuły zawierające „zł” i „lubelskie”; dane między kartami przez `window.name`, z domeny github.io do karty aplikacji przez BroadcastChannel („am-collect” oferty, „am-ids” identyfikatory filtrów); przed testem w panelu wyrejestrować service worker i wyczyścić cache; pętle `setTimeout` zatrzymują się między wywołaniami → wykonywać synchronicznie w jednym wywołaniu; ogłoszenie 404 pomijamy.
Ogłoszenie Otodom (dane strukturalne) zawiera: tytuł, rok budowy (`build_year`), wyposażenie (`equipment_types`), dodatki (`extras_types`), ogrzewanie, czynsz administracyjny (`rent`); odczyt ok. 3 s na ogłoszenie.

## 8. Prawo / ToS (punkt 15 — OTWARTY)

- Regulamin Otodom (użytkownicy indywidualni, wersja 2021): 2.3a zakaz „wykorzystywania” treści bez zgody; 2.3b zakaz agregowania danych „w celu ich dalszego udostępniania osobom trzecim”; 8.1a zakłócanie serwisu.
- Zasady pracy: tylko dane techniczne, spokojne tempo, nadzór właściciela, raport klienta bez konkretnych ofert/linków/opisów z portali.
- **Przed otwarciem biura (luty 2027) potrzebna zgoda OLX Group/Otodom albo opinia prawnika.** Pytania do prawnika (skrót): czy regulaminy zakazują zapisywania takich danych do użytku wewnętrznego; ochrona baz danych sui generis; czy zagregowane statystyki w raporcie są dozwolone; czy pojedyncze porównania w raporcie są dozwolone; czy potrzebna licencja/API partnerskie; deduplikacja z wielu portali; RODO (adres bez danych właściciela). Warianty zabezpieczenia niezależne od odpowiedzi: raport tylko ze statystykami (wariant „krótki” to już robi), zapis bez URL-i, zamiana ofert na własne umowy biura i RCN, wystąpienie do portali o zgodę.
- Decyzja i kontakt po stronie właściciela.

## 9. Sposób pracy (przepływ zmian)

1. Zmiana kodu → dopisać/zmienić test w `test/` → `VERSION` w `js/app.js` i `sw.template.js` → `python3 tools/mksw.py .` → `bash test/all.sh` (musi kończyć się „WSZYSTKIE TESTY OK”) → commit → `git push`.
2. Testy: `test/all.sh` uruchamia m.in. e2e (Playwright, rozmiar telefonu), offline, mapa, kategorie, rcn-auto, oferty, raport, kalkulator, osm, chips, osm_analiza_test.py, osm_silnik_test.py, geokod.test.mjs, silnik, sync. Działają też w GitHub Actions (`.github/workflows/tests.yml`). Testy sieciowe używają mocków tras (osm_lublin.json, UUG) — nie wywołują prawdziwych usług.
3. Commit: krótki opis wersji po polsku (np. „1.21.2: …”). Dodawać stopkę atrybucji zgodną z bieżącą konfiguracją sesji (system poda właściwą).
4. Do właściciela: po pushu napisać, że wdrożenie Pages trwa 1–3 min i że trzeba zamknąć/otworzyć aplikację, żeby pobrała nową wersję.
5. Gdy trzeba coś uruchomić na serwerze: jedna linia do skopiowania (sekcja 6), wynik właściciel wkleja z powrotem.
6. Zadania wieloetapowe: lista zadań, na końcu sprawdzenie (testy, otwarcie wyniku). Dokument/pamięć projektu aktualizować po większych zmianach.
7. Błędne wpisy właściciela traktować życzliwie (np. „Granta” zamiast „Granata”): aplikacja ma podpowiadać, nie zgadywać.

## 10. Historia wersji (skrót)

- 1.3–1.5: dzielnica z ulicy; własne umowy najmu (waga ×2); znaczniki cech z filtrów portalu, mierzone przy ≥15 ofertach z cechą i ≥15 bez.
- 1.6.0 układ responsywny. 1.7.0 synchronizacja przez własny serwer. 1.8.0 automatyczna aktualizacja RCN. 1.9.x zakładka Mapa i filtry. 1.10.0 kategorie nieruchomości. 1.10.1–1.11.0 zakładka OFERTY i ZEBRANIA. 1.11.1 linki w porównaniach, PARKING w wycenie najmu (parking osobno płatny jako dopłata z ofert). 1.11.2 ochrona synchronizacji przed masowym usunięciem. 1.11.3–1.11.4 środek przedziału, normalizacja ulic. 1.12.0 hybrydowa metoda najmu.
- 1.13.0 zakładka RYNEK (trend cen/m² z RCN, rentowność najmu w dzielnicach, wykresy SVG), TECZKI nieruchomości (zdjęcia tylko lokalnie), własne umowy (panel „na żywo”, kontrola trafności).
- 1.14.0 kalkulator inwestycyjny (ryczałt, skala, liniowy, PCC 2%, kredyt, wrażliwość), blokada jednej karty + dziennik błędów, kopie zapasowe serwera, testy w GitHub Actions.
- 1.15.0 CRM w teczkach (statusy, zadania, koniec umowy, przypomnienia, odznaka na zakładce Historia), raport PDF w 3 wariantach. 1.15.1 korekta czasu w wycenie sprzedaży.
- 1.16.0 czas ekspozycji i historia zmian cen. 1.17.0 logo biura w raporcie, najem domów/lokali/hal z własnych umów, warstwy OSM, skrypty dla innych miast, materiał dla prawnika.
- 1.18.0 historia cen na liście Oferty; 1.18.1 filtry Zmiany cen / Nowe ogłoszenia / Nieaktualne.
- 1.19.0 punkty OSM z pliku serwera (koniec 504). 1.20.0 sekcja „Najbliższe okolice” w raporcie sprzedaży; 1.20.1 w raporcie najmu (wtedy z RCN po ulicy — **odrzucone przez właściciela, usunięte w 1.21.0**).
- 1.21.0 dokładny budynek z PRG, pole Nr budynku, karta w panelu i raporcie. 1.21.1 podpowiedzi przy literówce. 1.21.2 układ pól ulica/numer. 1.21.3 naprawa: `sw.template.js` i `sw.js` były puste od 1.20.0 (brak trybu offline/aktualizacji cache); przywrócone, dodany strażnik w `test/all.sh`.

- 1.22.0 nowa szata wg projektu właściciela (układ jak w projekcie, kolory onyx/złoto, Marcellus + Archivo, logo AM bez zmian): ekran Start, nagłówek z menu, karta wyniku z dużą wartością, Rynek z zakresem Miasto/Dzielnica/Promień, wskaźniki kalkulatora nad formularzem, lista Raporty. Świadome odstępstwa: pewność jako poziom (niska/średnia/wysoka), nie procent (zasada 1); zdjęcie w wyniku tylko z teczki; analiza wrażliwości jako wykres, nie suwaki.
- 1.23.0 pełna analiza z teczki (`fullAnalysis`, widok `#/analiza/<id>`, wynik w `t.analiza`, cechy spoza teczki z ostatniej wyceny tej teczki); kalkulator: `holdCalc`, `irr`, `npv`, `scenarios`, `whatIf` w `js/invest.js`; `js/jakosc.js`: `qualityOf`, `compWhy`, `diffWyceny` (nie zmieniają wyniku); `promienie`, `opisLokalizacji` w `js/osm.js`; raporty: inwest, lokal, rent, rynek, stopka „Orientacyjna analiza, nie operat szacunkowy…”, numer `AM/rok/nnnn-XX` (XX = urządzenie) nadawany przy zapisie PDF, kolekcja `dokumenty`; mapa: tryb Rentowność, grupowanie w `DotsLayer`. `rentPair`: para tylko przy tym samym rodzaju i metrażu, tej samej teczce lub adresie, do 180 dni. Raport najmu bez tabeli konkretnych ofert (zasada 7). Naprawiony stary błąd: serwer nie znał kolekcji `teczki`, więc teczki nie synchronizowały się; poprawka serwera: `server/update_sync.sh`, strażnik w `test/all.sh`.
- 1.23.1 sekcja „Porównanie rynkowe” w raporcie najmu (pełny i z wykresami, od 10 porównań): rozkład czynszów wszystkich ofert użytych w wycenie, ceny jak w ofertach, bez adresów (`rentBins`, `marketCv`). Decyzja właściciela: nazwa ogólna, bez nazwy portalu.
- 1.24.2 ikona: złote klucze z brelokiem, bez poświaty, na kolorze pośrodku między granatem a onyksem, w `icons/ikona4-*`; 1.23.4 ikona ze zdjęciem domu; przy każdej zmianie ikony nowa nazwa pliku, bo iOS trzyma starą w pamięci. 1.23.2 poprzednia ikona (dom, wykres, lupa) (nowe nazwy plików, bo iOS trzymał starą ikonę w pamięci); logo AM zostaje w `icons/logo-am.png` (ekran startowy, nagłówki, raport).
- 1.23.5 powrót po zamknięciu przez iOS: `am-sesja` (widok, przewinięcie, formularz, filtry, 12 h), `S.last` w bazie, bez ekranu powitalnego; surowe wiersze RCN nie zostają w pamięci (`S.rcn` = tylko meta, nRows; dane w IndexedDB).
- 1.24.0 szata ze zdjęciami właściciela (`img/`: start, tlo, panorama, t-* kafelki, k-* rodzaje nieruchomości, okladka, papier; 1 MB, WebP i JPG): Start z danymi na żywo, kafelki z informacją, wykresy ze złotym gradientem, mapa w skali złota, łuk pewności, raport z okładką i papierem. Zdjęcia to ozdoba, nie obraz wycenianej nieruchomości; wykresy i mapy zawsze z danych.
- 1.24.1 zablokowane powiększanie strony (meta viewport, `touch-action`, `gesturestart`, `touchmove`; mapa przybliża się dalej); mapy domyślnie jasne (klucz `am-tiles2`, ciemny podkład klasą `dark-tiles`); kolory punktów bez zmian, zaakceptowane przez właściciela na jasnej mapie; pierścień wycenianej nieruchomości czarny.
- 1.25.0 Karta oględzin (`js/ogledziny.js`, widok `#/ogledziny`, zapis w `t.ogledziny`): kategorie i elementy wg instrukcji NBP (BaRN), reguły przypisania nasze i podpisane w raporcie. Karta nie zmienia wyceny; pole standardu w formularzu zmienia się tylko przyciskiem „Użyj standardu w wycenie”. Sekcja „Standard nieruchomości” w raporcie pełnym i z wykresami.
- 1.25.1 ZASADA WŁAŚCICIELA: w aplikacji, raportach i kodzie nie używamy słów z rdzenia „dorad” (doradca, doradztwo, doradzać). Mówimy „pośrednik”. Pilnuje tego test w `test/all.sh`. Powód: właściciel chce korzystać ze zwolnienia z VAT, a doradztwo je wyklucza (art. 113 ust. 13 ustawy o VAT).
- Test trafności najmu: `tools/najem_test.mjs`, na serwerze `server/najem_test.sh` (tylko czyta, wynik w `/root/najem_test_wynik.txt`, same zbiorcze liczby). Prawdziwy silnik, 10 części z chowaniem całych ulic, poprawka uczona wewnętrznie na części uczącej, margines z losowania ulic. Próg: POMAGA dopiero od 0,5 pkt i z marginesem powyżej zera. Sprawdzian samego testu: `test/najem_test.cjs`.
- Wynik testu trafności najmu z 5.11.2026 (366 ofert, ceny RCN i punkt ulicy dla 236): dziś średni błąd 17,0%, mediana 13,0%, przy chowaniu pojedynczych ofert 16,4%. Ceny RCN w okolicy −0,1 pkt, sąsiednie ulice −0,1, uczelnia −0,1, razem −0,3 (szkodzi), rok budowy z RCN 0,0 (21 ofert), oferty wiszące: za mało danych (3). **Żadnego pomysłu nie wdrażamy.** Ograniczenie: 130 ofert bez punktu ulicy nie dostało tych cech.
- Drugi przebieg z 5.11.2026: na 236 ofertach z ulicą w RCN pomysły też bez zysku (rok budowy −0,2, szkodzi). Przedział trafia w 49% (cel 50%). Słabe miejsca: 4+ pokoje (19 ofert, 31,9%, w przedziale 32%), Rury (42 oferty, 26,2%, w przedziale 26%), 65–85 m² (20,8%), budynki 1990–2017 (21,1%), oferty bez ulicy (21,3%, mediana 13,2%). 1 pokój zawyżany o +9,6%. Pewność prawie nie rozróżnia ofert: średni błąd 15,8 / 16,6 / 20,5%, trafienie w przedział 48–50%.

## 10a. PLAN: całe województwo lubelskie (zaakceptowany przez właściciela 5.11.2026)
Cel: dokładnie te same dane co dla Lublina, bez kompromisów, dla 24 powiatów (20 ziemskich + Biała Podlaska, Chełm, Lublin, Zamość). Lublin działa bez zmian przez cały czas.
1. Sonda: rekordy i jakość danych per powiat, potrzebne miejsce.
2. Zabezpieczenie w aplikacji: oferty spoza Lublina nie wchodzą do wycen Lublina (wynik Lublina bez zmian co do złotówki).
3. Serwer zbiera nocami partiami do osobnych plików na powiat: RCN lokale, RCN domy/obiekty/grunty, OSM 7 warstw. Potem odświeżanie: Lublin jak dziś, reszta raz w tygodniu.
4. Weekend: Otodom, najem z całego województwa jednym przebiegiem jako jedno zebranie (to też kolejne zebranie Lublina). Regulamin Otodomu pozostaje sprawą otwartą (sekcja 8).
5. Testy wycen per powiat i rodzaj: sprzedaż (tylko z transakcji wcześniejszych), najem (`tools/najem_test.mjs`).
6. Korekty tylko po pozytywnym teście: dynamika cen w małych powiatach (próg 100 transakcji), miejscowości bez ulic.
7. Aplikacja: wybór obszaru, dane dociągane wg obszaru, adresy, mapa, trendy i raporty bez „Lublina” na sztywno. Podgląd przed wdrożeniem.
8. Włączanie powiat po powiecie, po teście.
Partie zbierania: (1) świdnicki, lubelski, łęczyński, lubartowski; (2) puławski, kraśnicki, krasnostawski, opolski, rycki; (3) Chełm + chełmski, Zamość + zamojski, Biała Podlaska + bialski; (4) łukowski, radzyński, parczewski, włodawski; (5) biłgorajski, janowski, hrubieszowski, tomaszowski.
Dzielnice poza Lublinem pochodzą tylko z ofert Otodom; RCN ich nie ma.
- 1.25.2 Oferty spoza Lublina (`miasto` niepuste i różne od Lublin) trafiają do `S.poza`: zapis, synchronizacja, import i kopie obejmują je, ale wyceny, rynek, mapa i listy widzą tylko `S.offers`. Do usunięcia, gdy aplikacja obsłuży obszary (plan 10a, punkt 7).

Sonda RCN 5.11.2026 (`tools/rcn_sonda.py`, usługa osiągalna też z sesji Claude): pole `TERYT` przy każdym rekordzie; 24 powiaty mają dane; razem 116 103 lokale, 314 829 budynków, 825 014 działek (w tym Lublin 62 784 / 149 739 / 196 529). Punkt na mapie 96–100%. **Adres (`LOK_ADRES`) jest tylko w Lublinie, Chełmie, kraśnickim, chełmskim (ok. 80%) i włodawskim (ok. 80%); w pozostałych pusty.** Rozwiązanie do sprawdzenia: PRG `https://opendata.geoportal.gov.pl/prg/adresy/06_Punkty_Adresowe.zip` (51 MB), najbliższy adres po punkcie. Liczba izb: Chełm tylko 32%, janowski 57%. Pułapki zbieracza: strony z filtrem TERYT bywają niepełne albo puste (nie wolno kończyć na krótkiej stronie), w odpowiedzi bywa uszkodzony XML (biłgorajski), tomaszowski dał pustą próbkę mimo 1862 lokali.

Ustalenia zbieracza 6.11.2026: usługa WFS `rcn` poza Lublinem **oddaje tylko część rekordów**: `resultType=hits` z filtrem TERYT liczy wszystko, a GetFeature zwraca np. świdnicki 1287/3906, lubelski 258/3407, puławski 2099/7640, łęczyński 653/1140, lubartowski 95/1909, hrubieszowski 322/1395, tomaszowski i biłgorajski 0 przy niektórych zapytaniach. Bez wpływu mają: count, sortBy, wersja WFS, układ. Prostokątem też nie wychodzi więcej. GUGiK podaje paczki RCN: GeoPackage (województwo, powiat) i GeoParquet (kraj, województwo) w module „Pobierz dane”, adresu nie udało się ustalić automatycznie. PRG: `06_Punkty_Adresowe.zip` działa, parser 9 s, 608 555 punktów; dopasowanie najbliższego adresu: Lublin ulica 97%, numer 91%, kraśnicki 77% / 70%, Chełm do zbadania (ulica 66%, numer 1%, odległość 0 m).

Paczki RCN dla woj. 06 (6.11.2026, właściciel pobrał z Geoportalu: moduł Pobierz dane, Dane do pobrania, Dane powiatowe, RCN, identyfikacja, TRANSAKCJE - CENY (WOJ)): `06_transakcje_ceny_lokale.parquet` 116 103, `_budynki.parquet` 314 829, `_dzialki.parquet` 825 014, plus `06_transakcje_ceny.gpkg`. Liczby zgodne z licznikiem usługi, więc paczka to komplet. Układ EPSG:2180, WKB. **WFS oddaje tylko rekordy z geometrią**, reszta ma pustą geometrię. Adres URL paczki nieznany. Mieszkania wolnorynkowe z 3 lat poza Lublinem: 10 397 (bez duplikatu 0612), bez punktu ok. 3075 (bialski, Biała Podlaska, tomaszowski, biłgorajski, lubelski, lubartowski), prawie wszystkie mają identyfikator działki w `lok_id_lokalu`; ULDK `GetParcelById` trafia w ok. połowie próbki (32 z 60). **Błąd GUGiK: pod kodem 0612 (opolski) w lokalach siedzą rekordy z prefiksem 0611 (łukowski), więc lokali opolskich brak.** Daty mają błędy (rok 3022, 0006): filtrować. Paczek nie wolno wrzucać do repozytorium (zawierają kolumny stron transakcji).

Zbieracz województwa: `server/woj_zbieraj.sh URL_L URL_B URL_D` (w tle przez systemd-run, stan w `/var/lib/operat-woj/stan.txt`, wynik `/var/www/operat-data/woj/`: `rcn_<teryt>.json`, `rcn_inne_<teryt>.json`, `rcn_spis.json`, `osm_woj.json`), przetwarzanie `tools/rcn_paczka.py`. Kolumny dodatkowe: `msc`, `dokl` (1 RCN, 2 środek działki, 3 środek obrębu), `adr_prg`. Zmierzone: punkt z działki mediana 15 m, 90% 43 m; obręb 573 m, 90% 1166 m (nie wolno traktować jak punktu budynku). Adres z PRG: Lublin ulica 98%, numer 93%, chełmski 95/91, włodawski 95/95, kraśnicki 79/72, Chełm 66/66 (do wyjaśnienia, tam adres i tak jest w RCN). Rekordy mieszkań z 3 lat bez punktu: ok. połowa dostaje działkę, połowa obręb. Czekamy na URL paczek od właściciela. Overpass nieosiągalny z sesji Claude; OSM testować na serwerze.

**Zebranie Otodom dla województwa (weekend 7–8.11.2026):** procedura jak w sekcji „Procedura”, zmiany: (1) adres listy: najem mieszkań, lokalizacja całe województwo lubelskie, nie Lublin; wyniki Lublina są w środku, więc to też kolejne zebranie Lublina; (2) wymagana wersja aplikacji ≥ 1.25.2 (sprawdzić w Dane, zanim cokolwiek wejdzie do bazy); (3) lista główna i 6 filtrów muszą wejść w jednym ciągu, w mniej niż 12 h, jako jedno zebranie z `pelne:true`; inaczej Lublin dostanie fałszywe „nieaktualne”; (4) najpierw odczytać liczbę ogłoszeń i liczbę stron, podać właścicielowi, tempo spokojne; pełny odczyt ok. 3 s na nową ofertę, przy kilkuset ofertach odpowiednio dłużej; (5) po imporcie sprawdzić: w Dane rośnie „Spoza Lublina”, a liczba ofert Lublina zgadza się z listą i wyceny Lublina są sensowne. `miasto` przy ofertach pod powiatem ziemskim parser zapisuje jako nazwę powiatu (np. „świdnicki”), a miejscowość trafia do dzielnicy; to poprawimy w punkcie 7 planu, dane nie giną. Regulamin Otodomu: sekcja 8, sprawa otwarta.

- Test trafności najmu 21.11.2026 (po zebraniu z serwera; 509 ofert najmu mieszkań w Lublinie, 508 z wynikiem, 355 z punktem ulicy): średni błąd 15,8% (było 17,0%), mediana 12,0% (było 13,0%), w przedziale 51%, zawyżenie średnio +4,1% (log +1,8%). Pomysły dalej bez zysku (RCN, sąsiednie ulice, uczelnia: −0,2, szkodzą; rok budowy z RCN −0,1/−0,3; oferty wiszące 44: 0,0). Słabe: od 85 m² (10 ofert, 39%, w przedziale 20%), 4+ pokoje (25, 30%, 32%), Rury (52, 24,4%, 35%), Za Cukrownią (13, 27,4%). 1 pokój zawyżany +9,5% (poprzednio +9,6%, stały sygnał). Pewność: wysoka 13,8% / 65%, średnia 16,3% / 47%, niska 15,1% / 57% (średnia i niska się nie różnią). Najem innych rodzajów: lokale 313 ofert, średni 36,3%, mediana 25,5%, zawyża +15,2%, w przedziale 51%; hale 70, 39,0% / 28,2%, zawyża +58,9%, w przedziale 47%; domy 6 i garaże 7 za mało. Nic nie zmieniono.

- Kalibracja 21.11.2026 (ten sam test, 508 ofert): (1) nowa pewność z przewidywanego błędu NIE rozróżnia ofert (15,6 / 14,7 / 17,1%, mediany ~12%) → odrzucona; dzisiejsza „wysoka” działa (13,8%, mediana 9,0%, przedział 65%), „średnia” i „niska” się nie różnią. (2) Poprawka pokoi: zawyżenie 1 pok. 9,5% → 4,2%, ale błąd bez zmian (−0,0) → nie wdrażamy. (3) Stare oferty: zawyżenie przy aktualnych +3,1%, nieaktualnych +6,3%; wycena tylko z aktualnych gorsza (15,1 → 15,4%) → zostają w bazie. Średnie „zawyżenie” +4% to w dużej części efekt liczenia średniej z ilorazów (w logarytmach +1,8%). (4) Metraż: lokale szkodzi (−0,5 pkt), hale pomaga (+1,7 pkt, margines +0,5 do +3,0), ale hale zawyżane średnio o +59% przy błędzie 39% → podejrzenie złych ogłoszeń (cena za m² zamiast miesięcznej, ceny symboliczne). Przed wdrożeniem poprawki hal: sprawdzić czystość danych lokali i hal. Nic nie zmieniono.

- Czystość danych 21.11.2026: lokale (313): cena za m² mediana 50 zł (1% 16,3, 99% 146,7), podejrzanych 1–5, ich pominięcie nic nie daje (+0,0/+0,3), poprawka metrażu też nie → lokale bez zmian (błąd ~36% to zróżnicowanie lokali, nie złe dane). Hale (70): mediana 20,6 zł/m², 11 ofert (15,7%) za 3,2–4,9 zł/m² (wiele po 3,4, prawdopodobnie jeden ogłoszeniodawca lub place/magazyny innego typu). Bez nich wycena pozostałych hal lepsza o +4,9 pkt (margines +1,6 do +8,9), a poprawka metrażu na czystych danych już nic nie daje (+0,2) → wcześniejszy zysk metrażu brał się z tych 11 ofert. Ocena była tylko na „normalnych” halach, więc przed decyzją właściciel ma obejrzeć te 11 ogłoszeń.

## 10b. KRAKÓW I OKOLICE: nowy główny obszar (decyzja właściciela 24.11.2026)
Właściciel najpewniej przeprowadza się do Krakowa i tam otwiera biuro; od 24.11 pracujemy głównie nad Krakowem, Lublin zostaje (może kiedyś zniknąć).
Decyzje: (1) jedna aplikacja z wyborem obszaru: przy pierwszym wejściu kafelki „Kraków i okolice” / „Lublin”, potem otwiera się ostatni obszar, w nagłówku pigułka do przełączenia; dane, oferty, mapa, dzielnice osobno; wyceny, teczki i oględziny oznaczone obszarem. (2) Zakres od razu szeroki: Kraków (1261) + powiaty krakowski 1206, wielicki 1219, myślenicki 1209, bocheński 1201, wadowicki 1218, olkuski 1212, chrzanowski 1203, miechowski 1208, proszowicki 1214 (poprawione 24.11: wcześniej błędnie 1205 = gorlicki i 1215 = suski, więc liczby audytu WFS dla tych dwóch dotyczą złych powiatów) (paczka obejmuje całe małopolskie, więc da się rozszerzyć). (3) Lublin zbierany rzadziej: raz w tygodniu.
Audyt 24.11: Otodom Kraków najem mieszkań 3 234, sprzedaż 14 429, najem lokali 1 037; powiat krakowski najem 128, sprzedaż mieszkań 2 647, domów 1 046; wielicki sprzedaż 446. RCN lokale (licznik / oddane przez WFS): Kraków 360 668 / 112 556, krakowski 13 647 / 11 134, wielicki 14 187 / komplet, myślenicki 2 392 / komplet, bocheński 3 914 / 3 756, wadowicki 4 099 / 3 904, chrzanowski 2 094 / 1 999, miechowski 362 / 236, proszowicki 497 / 201, olkuski 4 326 / komplet. Lublin w kodzie na sztywno w ok. 70 miejscach (app.js 21).
Plan: 1) paczki RCN woj. 12 od właściciela (instrukcja jak dla 06), kompletność, punkty z ULDK, PRG `12_Punkty_Adresowe.zip`, rozmiar dla telefonu (dzielenie danych); 2) obszary w aplikacji (Lublin identyczny co do złotówki, podgląd wyboru); 3) serwer: RCN, OSM, Otodom dla obszaru, przycisk zbierania na obszar; 4) testy wycen Krakowa (sprzedaż wstecz, najem z chowaniem ulic), pomysły: ulica/budynek, standard, rok, metraż, rynek pierwotny/wtórny; 5) krakowskie: odsiew najmu krótkoterminowego, pierwotny osobno, dzielnice i osiedla; 6) wdrożenie z podglądem.

Paczki RCN małopolskie (24.11, od właściciela): stałe adresy `https://opendata.geoportal.gov.pl/InneDane/latest_exports/rcn_transakcje_ceny/PARQUET/12_transakcje_ceny_{lokale|budynki|dzialki}.parquet` (34,6 / 75,8 / 179,4 MB, wersja 21.11.2026); ten sam wzór działa dla 06. PRG: `https://opendata.geoportal.gov.pl/prg/adresy/12_Punkty_Adresowe.zip` (70,5 MB). Analiza lokali (po usunięciu powtórzeń, ostatnie 3 lata, lokale mieszkalne): Kraków 337 451 rekordów, 3 lata 41 188 mieszkań (punkt 100%, adres 99%, pierwotny 21 333 / wtórny 19 847); krakowski 2 661 (punkt 99%, adres 92%); wielicki 3 106 (100%, adres 61%); myślenicki 639 (100%, 66%); bocheński 752 (100%, 91%); wadowicki 839 (100%, 97%); chrzanowski 1 206 (100%, 100%); miechowski 202 (91%, adres 0%, 44 bez rynku); proszowicki 153 (96%, 95%); olkuski 925 (100%, 99%). Dla porównania Lublin: 63 tys. rekordów, 3 lata 14 392 mieszkań. Kraków: punkty są dopiero od 2021 (2019 3%, 2020 28%, 2021 91%, od 2022 100%); starsze 222 759 rekordów bez punktu ma w 98% adres (ulica + numer), więc punkt da się wziąć z PRG po adresie, bez ULDK. Liczba rekordów rocznie w Krakowie: 2016–2018 ok. 21–26 tys., 2021 22,7 tys., 2024 18,2 tys., 2026 do 21.11 13,0 tys. Budynki i działki (3 lata, punkt 91–100%): domy zabudowane Kraków 7 478, krakowski 4 702, wielicki 2 263, myślenicki 1 588, wadowicki 1 569, olkuski 1 226, chrzanowski 1 045, bocheński 999, miechowski 795, proszowicki 385; działki niezabudowane Kraków 10 903, krakowski 16 543, wielicki 9 837, wadowicki 6 887, myślenicki 5 417, bocheński 4 392, chrzanowski 3 710, miechowski 1 921, olkuski 1 781, proszowicki 1 541. Wniosek: dane są pełne i świeże; jedyne do zrobienia to adresy z PRG (wielicki, myślenicki, miechowski) i punkty po adresie dla Krakowa sprzed 2021. Rozmiar: Kraków ma ok. 5 razy więcej lokali niż Lublin, więc dane trzeba będzie dzielić (np. pełne ostatnie lata + starsze tylko do trendu) — do zmierzenia na prawdziwym pliku.

Szata 2.0 (jasna, niebieska, wg renderu właściciela) zrobiona 24.11 na gałęzi `szata-2` (pulpit, boczne menu, wybór obszaru, raport w granacie, kroki wyceny, ekran „Sprawdzanie trafności”, jasne zdjęcia kategorii) i **odrzucona przez właściciela: zostaje dotychczasowa szata (czarno-złota)**. Gałąź zostaje tylko jako archiwum; nie scalać. Wynik sprawdzenia trafności na Lublinie (120 mieszkań z ostatnich 12 mies., wycena bez własnego aktu): cena w przedziale 43%, mediana błędu środka 9,2%, błąd do 10% w 53% — do rozważenia przy kalibracji przedziałów.

Kraków, krok 1 (dane) — zrobione 24.11: `tools/rcn_paczka.py` zna powiaty 12 i bierze punkt po adresie z aktu z PRG (`dokl` 4 = punkt adresowy PRG) przed ULDK. Sprawdzone na 22 tys. krakowskich rekordów, które mają i punkt RCN, i adres: PRG trafia 99,2%, odległość od punktu RCN mediana 13 m, 90% 34 m, 99% 60 m. Efekt: Kraków z punktem 97,5% rekordów (było 33%; dokl 1: 112 550, dokl 4: 216 613, brak 8 288), adres z PRG dla wielickiego, myślenickiego, miechowskiego. Rozmiar Krakowa (lokale): wszystko 81,6 MB (gzip 18 MB), od 2018 44,6 MB (gzip 7,9), od 2021 27,4 MB (gzip 4,0); Lublin 14,6 MB (gzip 1,6). Plan: do aplikacji Kraków od 2018 (pokrywa 8-letni trend), reszta zostaje na serwerze. Zbieracz: `server/woj_zbieraj.sh 12` (albo 06): sam bierze paczki „latest”, PRG województwa i OSM (bbox wg kodu), wynik `/var/www/operat-data/woj/<kod>/`, stan `/var/lib/operat-woj/<kod>/stan.txt`, jednostka `operat-woj-<kod>`. Przetestowany lokalnie (bez ULDK i OSM): 45 plików, 215 MB.

Kraków, dane na serwerze — zrobione 25–26.11: `woj_zbieraj.sh 12` dał 45 plików powiatowych (215 MB) w `/var/www/operat-data/woj/12/`; OSM województwa pobrane w częściach 3×3 z zapamiętywaniem części (`--cache`, tryb `woj_zbieraj.sh 12 osm`): przystanki 21 403, szkoły 2 637, przedszkola 1 435, sklepy 1 933, parki 1 313, przychodnie i szpitale 1 458, uczelnie 211. Serwery Overpass bywają przeciążone (502/504) — ponowne uruchomienie dobiera tylko brakujące części. Pliki obszaru dla aplikacji: `server/obszar_zbuduj.sh krakow` → `/var/www/operat-data/krakow/` (`rcn_lokale.json`, `rcn_inne.json`, `rcn_meta.json`, `osm.json`; format i kolumny jak dla Lublina; `tools/obszar_plik.py`, obszar = Kraków + 9 powiatów, od 2018-01-01, OSM przycięte do 49.58–50.55 N, 19.22–20.72 E). Lokalnie: lokale 207 143 rekordy (51,2 MB, gzip 8,8 MB), domy/obiekty/grunty 144 258 (39,0 MB).

**Kraków: wybór obszaru wdrożony (1.28.0, 26.11)** — `js/obszary.js`, pigułka obszaru w nagłówku, kafelki przy pierwszym wejściu, osobne dane RCN/OSM/rok budowy (klucze `krakow:…`), pole Miejscowość, dopasowanie ulicy w obrębie miejscowości (`mscOK`), test `test/obszar.cjs`. Poprawka: tytuły na komputerze łamały się słowo po słowie.

**Test trafności sprzedaży Kraków (26.11, `tools/sprzedaz_test.mjs`; wycena tylko z transakcji wcześniejszych, bez własnego aktu, z położeniem budynku):**
- Mieszkania (500 z ost. 6 mies.): mediana błędu 9,0% z podanym rynkiem, 8,7% bez; do 10%: 55%, do 20%: 83%; obciążenie +1,4%; w przedziale 46%. Kraków-miasto 8,5%, okolice 13,7% (61). Pierwotny 7,1%, wtórny 10,5%. Pewność wysoka 7,1% (323), średnia 12,8%, niska 30,0% (24) — etykiety pewności dobrze rozdzielają. Ta sama metoda na Lublinie: 7,1% (500), na innej próbie 8,0–8,6%.
- Domy 21,4% (153), działki 41,2% (250), lokale użytkowe 38,2% (235), garaże 20,6% (102), obiekty za mało (8). Lublin tą samą metodą: domy 20–22%, działki 46%, lokale 16–22%, garaże 19%. RCN nie ma cech, od których zależy cena tych rodzajów (stan, standard, uzbrojenie, dojazd), więc te wyniki zostają orientacyjne (pewność zwykle niska/średnia).
- Warianty (`tools/sprzedaz_eksp.mjs`, `tools/sprzedaz_eksp_kat.mjs`; porównanie parami, bootstrap; zasada ≥0,5 pkt i dolna granica 90% > 0): bliskość ostrzejsza/wykładnicza, top 25/30/60 porównań, rok budowy z pierwszej sprzedaży pierwotnej w budynku, przeznaczenie działki po członach, bliskość dla rodzajów — **nie pomagają** (top 25: Lublin +0,55 na jednej próbie, Kraków +0,2/+0,4 bez istotności, węższe pokrycie → niewdrożone).
- **Wdrożone 1.28.1:** porównania dalej niż 3 km słabiej (3–6 km 0,15, dalej 0,04 zamiast 0,15). Okolice Krakowa: mediana −0,62 pkt (90%: 0,15…1,11) i −0,54 pkt (0,00…0,80) na dwóch próbach, średni błąd −4,9 i −2,5 pkt; Kraków-miasto +0,1 pkt; Lublin identycznie (0,00 na dwóch próbach po 700).
- Do decyzji właściciela: przedział wyceny obejmuje dziś ok. 45–50% cen (środkowe 50% porównań, tak samo w Lublinie); można dać szerszy przedział (np. 80%) kosztem dokładności liczby.
- Najem w Krakowie: brak ofert (Otodom zbierany tylko dla lubelskiego) — następny krok: zbieracz Otodom dla obszaru Kraków.

**Otodom dla Krakowa i okolic (1.28.2, 26.11):** `otodom_zbieraj.py --woj malopolskie` (serwer: `bash otodom_zbieraj.sh --woj malopolskie [--proba]`). Listy całego małopolskiego, potem tylko powiaty obszaru (poziom „county” z portalu, nazwa bez „powiat”, bez polskich znaków; zapasowo miasto „Kraków”); log pokazuje rozkład powiatów — sprawdzić w próbie. Każda oferta ma `woj` i `powiat`. Pierwsze zebranie województwa (<100 ofert w bazie) nie ma limitu nowych; ogłoszenia najmu otwierane najwyżej `--max-otwarc` (600) na przebieg, nieotwarte (bez `szcz`) dociągane w kolejnych przebiegach (tylko poza Lublinem); sprzedaż jak dotąd 800 na przebieg. W aplikacji zebrania mają `woj` (Lublin bez pola): pełny przegląd jednego województwa nie oznacza ofert drugiego jako nieaktualnych, scalanie zebrań w 12 h tylko w obrębie województwa, cechy z filtrów tylko dla ofert tego województwa; obszar Kraków = oferty `woj: malopolskie`. Przycisk „Zbierz oferty teraz” uruchamia nadal Lublin. Opisy ogłoszeń jak w Lublinie: czytane (rok, parking, meble), nie zapisywane.

**Nazwa „Wycena AM” (1.28.3, 26.11.2026):** nagłówek, tytuł i nazwa PWA zmienione z „Operat szacunkowy” na „Wycena AM” — „operat szacunkowy” to w ustawie o gospodarce nieruchomościami opinia rzeczoznawcy majątkowego (art. 156, 174), a ta aplikacja daje orientacyjną analizę pośrednika. Repozytorium i nazwy plików bez zmian. Kopia w Mojej Agencji: `manage.py aktualizuj_operat <klon>`.

**Najem Kraków i okolice (28–29.11):** zebrane z Otodom 3 400 ofert najmu mieszkań (szczegóły z ogłoszeń 100%: rok budowy 78%, meble, parking) + 1 796 innych rodzajów. Zdjęcia: portal od 11.2026 podaje obraz w `images[0].url` (miniatura `;s=320x240`, w aplikacji zapasowo pełny obraz) — poprawione 1.28.3. Test `najem_test.sh krakow` (wszystkie oferty, ulice chowane w całości): średni błąd 12,4%, mediana 9,5% (Lublin 15,8/12,0), w przedziale 49%, pewność wysoka 8,7% / średnia 9,6% / niska 18,0%. Pomysły z Lublina (ceny RCN w okolicy, sąsiednie ulice, uczelnie, rok z RCN, oferty wiszące) — bez pewnej różnicy albo szkodzą; niewdrożone. Słabe: od 85 m² (24,6%, zawyża +5,8), 4+ pokoje (21,1%), miasteczka (Olkusz +36%, Chrzanów +20%). Pełny test na 3 400 ofertach liczy się wiele godzin → `najem_test.sh krakow` domyślnie próba 1 300 ofert całymi ulicami (`PROBA=0` = wszystkie), postęp w `/root/najem_test_postep.txt`.
**Wdrożone 1.28.4:** w wycenie najmu miejscowość oferty dla tematu poza głównym miastem obszaru (`subject.miasto` ≠ `obszarMiasto`): oferty z innej miejscowości waga ×0,15, przy braku ofert w dzielnicy najpierw ta sama miejscowość. Test `server/najem_miejsc.sh` (113 ofert z 37 miejscowości, ulice chowane): średni błąd 16,6% → 13,3%, mediana 11,3 → 10,0, zysk +3,3 pkt (margines +1,8…+4,8). Kraków-miasto i Lublin: wynik identyczny (test `test/najem_miejsc_test.mjs`). Pomysł na dalej: model hybrydowy (`rentModel`, waga 0,6) dalej ciągnie miasteczka ku cenom Krakowa — dodać miejscowość jako poziom modelu i sprawdzić tym samym testem.

**Najem Kraków, drugi test (29.11, `server/najem_miejsc.sh`, ulice chowane):** miasteczka (113): 1.28.4 średni 13,3% → bez modelu całej bazy (waga 0) 10,5%, mediana 7,0%, zawyża +1,7% (waga 0,3: 11,1%) → **wdrożone 1.28.5: dla miasteczek waga modelu 0**. Kontrola Kraków-miasto (399): identycznie (13,6%/9,6%). Inne rodzaje najmu (Kraków i okolice): domy 186 ofert, mediana 17,6% (miejscowość: bez pewnej różnicy); lokale użytkowe 1 231, mediana 30,1% — **poza Krakowem z miejscowością 74,1% → 44,7%, mediana 45,2 → 26,7, zawyża +41,7% → 0 (zysk +29,3 pkt) → wdrożone 1.28.5 tylko dla lokali poza Krakowem**; hale 325, mediana 15,2% (miejscowość szkodzi w Krakowie −25 pkt, poza: bez różnicy) — bez zmian; garaże 43, mediana 27,2%. Średnie błędy innych rodzajów są bardzo wysokie (67–81%) przez skrajne ogłoszenia (np. cena za m² zamiast za całość) — czystość danych hal i lokali do sprawdzenia (jak 11 tanich hal w Lublinie).

**Czystość ofert najmu innych rodzajów (29.11, `server/najem_czystosc.sh`, reguła `podejrzaneKat`: cena za m² poza zakresem rodzaju albo 4× od mediany):** Kraków lokale 1 231 (podejrzanych 91), hale 325 (37, m.in. 13× 1,9 zł/m²), domy 186 (6), garaże 43 (1); Lublin lokale 313 (5), hale 70 (11). Wyceny czystych ofert bez podejrzanych w nauce: wszędzie BEZ PEWNEJ RÓŻNICY (−0,5…+0,1 pkt) — wycena używa ważonej mediany, więc skrajne ogłoszenia jej nie psują. **Reguła zostaje wyłączona** (`opts.czyste` tylko w testach). Wysokie średnie błędy z poprzedniego testu (67–81%) brały się z wyceniania samych skrajnych ogłoszeń jako celów. Na czystych ofertach Kraków: lokale średni 35% / mediana 26%, hale 35% / 15%, domy 25% / 18%, garaże 30% / 27% — to zróżnicowanie samych nieruchomości (stan, standard, przeznaczenie), którego w ogłoszeniach nie ma.

**Zbieranie według obszaru i plan nocny (1.29.0, 29.11):** przycisk „Zbierz oferty teraz” (Dane) zbiera obszar wybrany w aplikacji — prośba niesie `woj` (lubelskie/malopolskie; pusta = Lublin, zgodność ze starszą wersją), serwer zapisuje go w pliku-prośbie, `server/otodom_start.sh` uruchamia zbieracz z `--woj`. Stan (`stan.json`) ma `woj`, karta pokazuje obszar ostatniego zbierania. Plan (timery systemd z `server/zbieranie_install.sh`): Kraków i okolice codziennie ok. 1:30, Lublin w niedzielę ok. 4:30; `server/otodom_plan.sh` czeka do 6 h, gdy trwa inne zbieranie. Bezpiecznik „podejrzanie dużo nowych” względny: ponad 60% listy (najmniej 400), bo po przerwie nowych bywa więcej. Test: `test/zbieranie.cjs`.

**Tylko Kraków i okolice (1.30.0, 29.11):** decyzja właściciela — Lublin nie jest już potrzebny. Aplikacja pokazuje wyłącznie Kraków i okolice (`OB.LISTA = ['krakow']`, stała nazwa w nagłówku, bez wyboru i bez kafelków pierwszego wejścia; zapisany wybór „lublin” przechodzi na Kraków). Kod i dane Lublina zostają wyłącznie do testów: testy przeglądarkowe ładują Playwright przez `test/pw.cjs`, który ustawia `__AM_TEST_LUBLIN` (Lublin domyślny jak dawniej, oba obszary); widok pośrednika sprawdza `test/tylko_krakow.cjs` (żadnego „Lublin” na głównych ekranach). Oferty Lublina zostają w bazie (S.poza), niewidoczne. Zbieranie Lublina wyłączone (`zbieranie_install.sh` usuwa jego timer, plan tylko Kraków). Bezpiecznik zbieracza liczy wszystkie oferty w bazie (nie tylko obszaru aplikacji). Poprawki: własne umowy wpisane w Krakowie zapisują miasto (wcześniej trafiały do Lublina i wypadały z wycen), przykłady w polach (Długa, Krowodrza), notatka silnika i podtytuł raportu rynku bez stałego „Lublin”. Testy sprzedaży/najmu w `tools/` (Lublin jako kontrola) bez zmian.

**Domy — próba poprawy (29.11, `tools/dom_eksp.mjs`, Kraków, 654 transakcje z 24 mies., każda z wcześniejszych):** dziś mediana błędu 20,9% (akty z jednym budynkiem i działką: 18,3%), w przedziale ok. 40%. Warianty: mniej porównań (top 8…25) najlepiej top12/top15 +1,1…1,2 pkt, ale BEZ PEWNEJ RÓŻNICY (margines poniżej 0); ostrzejsza waga odległości −1,4…−4,8 pkt; tylko akty z jednym budynkiem i działką w bazie −1,5 pkt; mediana zamiast środka przedziału 0; prosta metoda „12/20 najbliższych domów, 3 lata” +0,8 / −0,4 pkt bez pewności. Wcześniejszy sygnał (14,6% vs 17,8%) był przypadkiem małej próby (108 domów). **Bez zmian w silniku.** Granica danych: RCN nie ma roku budowy, standardu ani stanu domu. Realna poprawa uczciwości: szerszy przedział (dziś łapie ok. 40% cen).

**Nowa koncepcja (1.31.0, 29.11, decyzja właściciela):** klient NIE dostaje metody, źródeł ani danych — to warsztat biura. Raport dla klienta: dane nieruchomości + jedna kwota „Średnia cena (czynsz najmu) podobnych nieruchomości w okolicy” + jedno zdanie, że to średnia z podobnych w okolicy; dodatki na życzenie: „Najbliższe okolice”, „Ceny w okolicy w czasie” (sprzedaż). Usunięte rodzaje raportów: krótki, pełny, z wykresami, inwestycyjny, lokalizacja, rentowność, rynek lokalny. Stopka: „Materiał informacyjny pośrednika. Nie jest wyceną nieruchomości.” (tylko tu wolno słowo „wyceną”). Bez słów wycena / operat / wartość rynkowa / szacunek / doradztwo — w raporcie i na ekranach aplikacji (strażnicy: `test/raport.cjs` przechwytuje każdy napis kanwy; `test/tylko_krakow.cjs` sprawdza ekrany). Nazwa aplikacji: „Analiza cen AM” (adres strony bez zmian). Identyfikatory, trasy (#/wycena) i klucze danych (wyceny) bez zmian — synchronizacja. Licencja OSM wymaga podpisu „© współtwórcy OpenStreetMap” przy odległościach.

**Przedział w aplikacji (1.31.0):** proporcjonalny wokół środka, obejmuje ok. 8 na 10 cen (tabela `PRZEDZIAL` w engine.js, pomiar `tools/przedzial_kal.mjs`). Sprzedaż Kraków: mieszkania ±14–16% (wysoka), −19…+23% (średnia); domy −38…+62%; działki −69…+222%; lokale −37…+58% (średnia) / −71…+244% (niska); garaże −33…+50% / −44…+79%; pokrycie na ostatnich 6 mies. 78–84% (wcześniej 39–49%). Środek bez zmian (`total.sr`), środkowe 50% porównań w `total.lo50/hi50`. Najem (pomiar na serwerze 29.11, 1.31.1): mieszkania −14…+17% (wysoka) / −17…+20%, domy −35…+55%, lokale −47…+88%, hale/obiekty −56…+127%; pokrycie 76–88%; garaże bez zmian (za mało ofert).

**Rok budowy z ogłoszeń w sprzedaży mieszkań (29.11, `server/rok_eksp.sh`, Kraków, 600 transakcji z 6 mies.):** ogłoszenia nie mają numeru budynku ani współrzędnych, więc rok przypisany ulicy, gdy lata z ogłoszeń zgodne (4 277 ogłoszeń, 1 004 ulice; rok ma 50–57% transakcji). Dziś 8,5%; podmioty z rokiem: −0,3 / −0,2 / −0,1 pkt (trzy progi) → BEZ PEWNEJ RÓŻNICY. Bloki 1945–1989 sugerują zysk (9,7 → 8,3%), ale próba ~55 i niespójna między progami. **Bez zmian.** Położenie (porównania z tego samego budynku i okolicy) już niesie „epokę” budynku. Ewidencja budynków Krakowa (WFS `geodezja.eco.um.krakow.pl/krakow-egib`) ma kondygnacje i rodzaj, NIE ma roku budowy; z sesji Claude niedostępna (sieć), z serwera tak.

**Działki — próby poprawy (29.11, Kraków, 500–700 transakcji z 12 mies., każda z wcześniejszych):** dziś mediana błędu ok. 45%. (a) baza bez aktów z kilkoma działkami: −0,9 pkt, bez pewności; (b) przeznaczenie ma znaczenie: bez niego −2,4 pkt; ostrzejsza waga zgodności przeznaczenia +1,0 pkt bez pewności; (c) przeznaczenie z Krajowej Integracji MPZP (`tools/mpzp_punkty.py`, punkt działki → oznaczenie planu, 7 281 punktów z 4 lat bez przeznaczenia w akcie): tylko 9% leży w planie (MN 275, R 86, U 49…), 91% poza planem; uzupełnienie: +0,4 pkt (tylko z planu) / −0,2 pkt (też „brak planu”), bez pewności (`tools/dzialki_mpzp_eksp.mjs`). **Bez zmian.** Usługa KIMP: WMS GetFeatureInfo, warstwa `plany`, EPSG:2180 (oś N,E), tekst z kolumną „Rodzaj oznaczenia”; ok. 0,8 s/punkt, 4 równolegle bez problemu.

## 11. Lista pomysłów i stan (numeracja ustalona z właścicielem 30.10)

Gdy właściciel zapyta „co jeszcze jest do zrobienia”, podać punkty z sekcji „Zablokowane / czeka”.

### Zrobione (numery z listy)
1 blokada jednej karty + dziennik błędów; 3 najem domów/lokali/hal (z własnych umów, od 5 pozycji); 4 (część) korekta czasu; 5, 6 zakładka Rynek; 8 teczki; 9 własne umowy; 10 raport PDF w 3 wariantach + logo; 11 przypomnienia; 14 (część serwerowa) skrypt dla innych miast; 19 czas ekspozycji (karta gotowa, czeka na dane); 21 kalkulator inwestycyjny; 22 CRM; 25 kopie zapasowe; 27 testy w Actions; 28 warstwy OSM; filtry ofert; historia cen; geokodowanie budynku i odległości.

### Sprawdzone i celowo niezmienione
2 (przedziały najmu — zostaje `'base'`), 4 (ridge na RCN — nie), 18 (standard przy sprzedaży — tylko informacja), otoczenie OSM w wycenie (nie, sekcja 5), cechy z opisów (7: nie).

### Zablokowane / czeka
- **20 i 18 (pomiar):** potrzebne oferty SPRZEDAŻY (dziś baza to oferty najmu), żeby zmierzyć luz negocjacyjny względem RCN i wpływ standardu. Zbieranie pod nadzorem właściciela.
- **13:** więcej ofert z cienkich dzielnic i OLX z deduplikacją — tylko ręcznie, pod nadzorem, w granicach regulaminu (zależy od 15).
- **15:** zgoda OLX/Otodom albo opinia prawnika (sekcja 8). Przed lutym 2027.
- **14:** inne miasta: (a) właściciel musi uruchomić na serwerze `bash install_rcn.sh`, potem np. `bash rcn_miasto.sh chelm 51.143 23.472`; (b) aplikacja nie ma wyboru miasta ani wczytywania `rcn_<miasto>.json` — potrzebna kolejna wersja; geokoder ma miasto „Lublin” domyślnie. Współrzędne środków miast są orientacyjne.
- **3 (dane):** baza ofert i umów domów/lokali/hal pusta.
- **28 (zasięg) i 29:** potwierdzić na telefonie: warstwy OSM na mapie bez błędu oraz odległości od budynku („Granata 1” znajduje od razu; „Granta 1” daje podpowiedź „Czy chodziło o: Ks. Wincentego Granata 1”; ulica bez numeru → brak odległości; sprzedaż: np. „Krężnicka 275”). Porównać kompletność punktów OSM (przystanki, szkoły) z listami urzędowymi (dane otwarte Lublina, np. ZTM), bo odległość jest tak dobra jak lista punktów.
- **19 (dane):** drugie pełne zebranie ofert po ≥7 dniach od pierwszego (ok. 7 listopada) → ruszy „Czas ekspozycji”.
- **12:** zbieranie ofert jednym kliknięciem (zależy od 15).

### Pomysły opcjonalne (niepotwierdzone przez właściciela)
- Użycie dokładnego punktu budynku z PRG w wycenie sprzedaży (wymaga osobnej walidacji na RCN; dziś silnik używa położenia z RCN).
- Porównanie kompletności OSM z danymi urzędowymi; ewentualne dołożenie punktów z otwartych danych miasta.
- Wybór miasta w aplikacji (punkt 14).

### Ocena listy rozwoju właściciela (4.11.2026)
Zrobione w 1.23.0: analiza z teczki, IRR/NPV/scenariusze, jakość porównań, porównanie wycen, lokalizacja w promieniach, nowe raporty i numeracja, mapa rentowności. Następne: lejek CRM razem z ochroną danych klientów.
Czeka na dane lub zgodę: rekomendacja ceny ofertowej i okazje rynkowe (oferty sprzedaży, punkt 15 i 20); inne miasta (punkt 14).
Nie teraz: prognozy cen (najpierw walidacja, dane tylko z okresu wzrostu), wycena ze zdjęć (brak danych), cechy spoza RCN w doborze sprzedaży, księgi wieczyste, zespół i API.

### Do zrobienia przez właściciela
- Na serwerze: `curl -fsSL https://lewym90.github.io/operatszacunkowy/server/update_sync.sh | bash` (teczki i historia dokumentów zaczną się synchronizować).
- Do decyzji: `DEFAULT_URL` w `js/sync.js` zawiera adres IP serwera w publicznym repo (stare, wbrew zasadzie z początku pliku).
- Zamknąć i otworzyć aplikację na wszystkich urządzeniach (jedna karta naraz), żeby pobrała 1.27.4 (przy problemach z odświeżeniem: zamknąć aplikację całkiem i otworzyć dwa razy).
- Sprawdzić na telefonie: najem → ulica „Granata”, nr „1” (karta „Najbliższe okolice”), to samo w sprzedaży; Mapa → warstwy OSM.
- Ok. 7 listopada zrobić kolejne pełne zebranie ofert najmu.
- Opcjonalnie: wgrać własne logo, dodać umowy domów/lokali/hal, uruchomić eksport RCN dla Chełma, Zamościa, Puław.
- Decyzja prawna (15) przed lutym 2027.

## 12. Znane pułapki (żeby nie powtarzać błędów)

- Środek ulicy/współrzędne RCN do odległości — **zabronione** (zasada 5).
- Nie podstawiać „podobnej” nazwy ulicy automatycznie (Rokickiego≠Ruckiego).
- Zmiana nazwy importu w `app.js`: `suggest` z geokod.js importować jako `suggestAddr` (kolizja z `ui.js`).
- Po zmianie CSS/JS zawsze bump `VERSION` i `mksw.py`, inaczej telefon pokazuje starą wersję.
- Filtry testów oferty/RCN: wolnyRynek to `rynek` w RCN — dopasowywać wartości do rzeczywistych (błąd z fixture `'wolnyRynek'` w przeszłości).
- Do analiz na serwerze: `node` nie jest domyślnie zainstalowany (`apt install -y nodejs`), do uruchamiania modułów ES potrzebny `package.json` z `"type":"module"`.
- Panel przeglądarki Claude ma własny service worker — przed testem świeżego kodu wyrejestrować SW i wyczyścić cache.
- Termius skleja wieloliniowe wklejki — komendy dla właściciela zawsze jednolinijkowe.
- Ostrożnie z kodem „AMSYNC1:…”: to klucz; nie wypisywać, nie robić zrzutów.
- W repo znajdują się przypadkowo śledzone pliki: katalog `undefined/shots/*.png` i `tools/__pycache__/*.pyc` (do usunięcia przy okazji, np. `git rm -r --cached undefined tools/__pycache__` i dopisanie do `.gitignore`).

## 13. Inne aplikacje właściciela

Poza OPERAT SZACUNKOWY właściciel prowadzi inne projekty (warsztat, auta/push, nawigacja, forge, „znajomy”, zakupy, migracja serwera). Ten plik dotyczy WYŁĄCZNIE aplikacji OPERAT SZACUNKOWY. Dla pozostałych potrzebne są osobne pliki przekazania.
