"""Analiza zrzutów z tools/sprzedaz_zrzut.mjs (KONTYNUACJA 14.2).
    python3 tools/zrzut_analiza.py A.jsonl            -> stan: mediana/średni błąd, obciążenie, pokrycie, wg pewności
    python3 tools/zrzut_analiza.py A.jsonl B.jsonl    -> porównanie parami tych samych transakcji (B względem A), bootstrap 90%
Funkcja center() przelicza środek wyniku z zapisanych porównań przy innych wagach / korektach (warianty bez ponownego liczenia silnika).
Porównanie w zrzucie: [cena_m2, waga, m2, ten_sam_budynek, wiek_lat(mieszkania), odległość_m, piętro, pokoje, dzm2, podtyp, cena, wiek_lat]."""
import json, math, sys
import numpy as np

def load(f):
    return [r for r in (json.loads(l) for l in open(f)) if r.get('ok')]

def wq(v, w, q):
    o = np.argsort(v); v = np.asarray(v, float)[o]; w = np.asarray(w, float)[o]
    p = (np.cumsum(w) - w / 2) / w.sum()
    return float(np.interp(q, p, v))

def center(r, wf=None, adj=None, how='sr', kor_pierwotny=-0.04):
    """Środek wyniku jak w silniku (środek przedziału 25–75% ważonych cen/m² × metraż); wf(r, c) mnoży wagi, adj(r, comps) mnoży ceny/m²."""
    c = r['c']; v = np.array([x[0] for x in c], float); w = np.array([x[1] for x in c], float)
    if wf: w = w * np.array([wf(r, x) for x in c])
    if adj is not None: v = v * adj(r, c)
    if w.sum() <= 0: return None
    m = (v.min() + v.max()) / 2 if len(c) < 5 and how == 'sr' else (wq(v, w, .25) + wq(v, w, .75)) / 2 if how == 'sr' else wq(v, w, .5)
    f = 1 + kor_pierwotny if r.get('rynek') == 'pierwotny' and r.get('izby') else 1
    return m * r['m2'] * f

def bledy(R, fn=lambda r: r['sr']):
    return np.array([math.log(c / r['cena']) if (c := fn(r)) else float('nan') for r in R])

def opis(e, nm=''):
    e = e[~np.isnan(e)]; a = np.abs(np.expm1(e))
    return f"{nm:28s} n={len(e):5d}  mediana {np.median(a)*100:5.2f}%  średni {a.mean()*100:6.2f}%  obciążenie {np.median(np.expm1(e))*100:+5.2f}%  do 10%: {np.mean(a <= .1)*100:4.1f}%"

def parami(e0, e1, B=2000, seed=1):
    m = ~np.isnan(e0) & ~np.isnan(e1); a0 = np.abs(np.expm1(e0[m])); a1 = np.abs(np.expm1(e1[m])); n = len(a0)
    rng = np.random.default_rng(seed)
    d = np.array([np.median(a0[i]) - np.median(a1[i]) for i in (rng.integers(0, n, n) for _ in range(B))]) * 100
    z, lo = (np.median(a0) - np.median(a1)) * 100, np.percentile(d, 5)
    werdykt = 'POMAGA' if z >= 0.5 and lo > 0 else 'SZKODZI' if np.percentile(d, 95) < 0 else 'BEZ PEWNEJ RÓŻNICY'
    return f"zysk {z:+.2f} pkt [90%: {lo:+.2f} … {np.percentile(d, 95):+.2f}]  średni {(a0.mean() - a1.mean())*100:+.2f} pkt  {werdykt}"

if __name__ == '__main__':
    A = load(sys.argv[1])
    if len(sys.argv) == 2:
        e = bledy(A); print(opis(e, 'wszystkie'))
        print(f"{'':28s} pokrycie przedziału {np.mean([r['lo'] <= r['cena'] <= r['hi'] for r in A])*100:.0f}%")
        for lv in ('wysoka', 'średnia', 'niska'):
            m = np.array([r['lv'] == lv for r in A])
            if m.sum(): print(opis(e[m], '  ' + lv))
    else:
        B = {r['id']: r for r in load(sys.argv[2])}; A = [r for r in A if r['id'] in B]
        e0 = bledy(A); e1 = bledy([B[r['id']] for r in A])
        print(opis(e0, 'A')); print(opis(e1, 'B')); print(parami(e0, e1))
