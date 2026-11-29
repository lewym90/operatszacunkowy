#!/usr/bin/env python3
"""Przeznaczenie w miejscowym planie (Krajowa Integracja MPZP, Geoportal) dla punktów działek z RCN, z pamięcią podręczną (wznawialne).
Użycie: python3 tools/mpzp_punkty.py punkty.json cache.json [--limit-s 540] [--przerwa 0.15]
punkty.json: [[lat, lon], ...]; cache.json: {"lat,lon": "MN" | "" (brak planu) | null (błąd, do ponowienia)}"""
import json, math, sys, time, urllib.request, urllib.parse, argparse, os
URL = 'https://mapy.geoportal.gov.pl/wss/ext/KrajowaIntegracjaMiejscowychPlanowZagospodarowaniaPrzestrzennego'

def pl1992(lat, lon):
    """WGS84 -> PL-1992 (EPSG:2180), Gauss-Krüger, lon0=19, k=0.9993, FE=500000, FN=-5300000."""
    a, f = 6378137.0, 1 / 298.257222101; e2 = f * (2 - f); k0 = 0.9993; L0 = math.radians(19)
    B, L = math.radians(lat), math.radians(lon); ep2 = e2 / (1 - e2)
    N = a / math.sqrt(1 - e2 * math.sin(B) ** 2); t = math.tan(B); n2 = ep2 * math.cos(B) ** 2; l = (L - L0) * math.cos(B)
    e4, e6 = e2 * e2, e2 ** 3
    M = a * ((1 - e2 / 4 - 3 * e4 / 64 - 5 * e6 / 256) * B - (3 * e2 / 8 + 3 * e4 / 32 + 45 * e6 / 1024) * math.sin(2 * B) + (15 * e4 / 256 + 45 * e6 / 1024) * math.sin(4 * B) - (35 * e6 / 3072) * math.sin(6 * B))
    x = M + N * t * (l ** 2 / 2 + (5 - t * t + 9 * n2 + 4 * n2 * n2) * l ** 4 / 24 + (61 - 58 * t * t + t ** 4) * l ** 6 / 720)
    y = N * (l + (1 - t * t + n2) * l ** 3 / 6 + (5 - 18 * t * t + t ** 4 + 14 * n2 - 58 * t * t * n2) * l ** 5 / 120)
    return x * k0 - 5300000, y * k0 + 500000      # (northing, easting)

def zapytaj(lat, lon):
    n, e = pl1992(lat, lon)
    q = {'SERVICE': 'WMS', 'VERSION': '1.3.0', 'REQUEST': 'GetFeatureInfo', 'LAYERS': 'plany', 'QUERY_LAYERS': 'plany', 'CRS': 'EPSG:2180',
         'BBOX': f'{n-20:.1f},{e-20:.1f},{n+20:.1f},{e+20:.1f}', 'WIDTH': 41, 'HEIGHT': 41, 'I': 20, 'J': 20, 'INFO_FORMAT': 'text/plain', 'STYLES': '', 'FORMAT': 'image/png'}
    with urllib.request.urlopen(URL + '?' + urllib.parse.urlencode(q), timeout=30) as r: t = r.read().decode('utf-8', 'replace')
    if 'brak serwisu' in t or 'Rodzaj oznaczenia' not in t: return ''
    for blok in t.split('@')[1:]:                       # pierwsza warstwa z wynikiem: kolumna „Rodzaj oznaczenia”
        cz = blok.split(';'); 
        try: i = cz.index('Rodzaj oznaczenia')
        except ValueError: continue
        hdr = cz[:cz.index('Data zasilenia') + 1] if 'Data zasilenia' in cz else None
        if not hdr: continue
        vals = cz[len(hdr):]
        if len(vals) > i and vals[i].strip(): return vals[i].strip()
    return ''

if __name__ == '__main__':
    ap = argparse.ArgumentParser(); ap.add_argument('punkty'); ap.add_argument('cache'); ap.add_argument('--limit-s', type=float, default=540); ap.add_argument('--przerwa', type=float, default=0.25); a = ap.parse_args()
    P = json.load(open(a.punkty)); C = json.load(open(a.cache)) if os.path.exists(a.cache) else {}
    from concurrent.futures import ThreadPoolExecutor
    t0 = time.time(); nowe = 0; do = [(lat, lon) for lat, lon in P if C.get(f'{lat:.5f},{lon:.5f}') is None]
    def jeden(pt):
        if time.time() - t0 > a.limit_s: return None
        try: v = zapytaj(*pt)
        except Exception: v = None
        time.sleep(a.przerwa); return v
    with ThreadPoolExecutor(max_workers=4) as ex:            # 4 zapytania naraz, z przerwą: łagodnie dla serwisu
        for pt, v in zip(do, ex.map(jeden, do)):
            if v is not None: C[f'{pt[0]:.5f},{pt[1]:.5f}'] = v; nowe += 1
            if nowe and nowe % 200 == 0: json.dump(C, open(a.cache, 'w'))
    json.dump(C, open(a.cache, 'w'))
    zost = sum(1 for lat, lon in P if C.get(f'{lat:.5f},{lon:.5f}') is None)
    print(f'nowych {nowe}, w pamięci {sum(1 for v in C.values() if v is not None)}, pozostało {zost}, {time.time() - t0:.0f} s')
