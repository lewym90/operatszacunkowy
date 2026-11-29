// Działki: czy przeznaczenie z planów miejscowych (Krajowa Integracja MPZP) dla działek bez przeznaczenia w akcie poprawia wycenę. Dane: tools/mpzp_punkty.py.
// Użycie: INNE=rcn_inne.json MPZP=mpzp_cache.json node tools/dzialki_mpzp_eksp.mjs [seed] [n]
import fs from 'fs';
import { estimateSaleKat } from '../js/engine.js';
import { inneToObjects } from '../js/rcn.js';
const inne = inneToObjects(JSON.parse(fs.readFileSync(process.env.INNE || '_podglad/krakow/rcn_inne.json', 'utf8')), {});
const C = JSON.parse(fs.readFileSync(process.env.MPZP || 'mpzp_cache.json', 'utf8'));
// symbol planu → kod przeznaczenia jak w RCN
const kod = s => { s = (s || '').toUpperCase().replace(/[\s.]/g, ''); if (!s || s === '-') return null;
  if (/^MW/.test(s)) return 'budownictwoMieszkanioweWielorodzinne'; if (/^(MN|M\d|MNU|MNW|M\/|MU|M$)/.test(s) || /^U\/MN/.test(s)) return 'budownictwoMieszkanioweJednorodzinne';
  if (/^RM/.test(s)) return 'terenZabudowyZagrodowejGospodarstwRolnych'; if (/^R/.test(s)) return 'terenRolniczy'; if (/^(U|PU|P)/.test(s)) return 'terenZabudowyUslugowej';
  if (/^ZL/.test(s)) return 'las'; if (/^KDW/.test(s)) return 'terenDrogWewnetrznych'; if (/^KD/.test(s)) return 'terenDrogPublicznych'; if (/^Z/.test(s)) return 'terenZieleniUrzadzonej'; return 'innyNiewymieniony'; };
let sd = +(process.argv[2] || 5); const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const med = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const tranOf = t => String(t.id || '').split('#')[1];
const tok = p => String(p || '').split(';').filter(Boolean);
const pl = inne.filter(t => t.kat === 'dzialka');
const kl = t => t.lat == null ? undefined : C[t.lat.toFixed(5) + ',' + t.lon.toFixed(5)];
// warianty danych: A = tylko znalezione w planie; B = także „brak planu” jako brakMPZPLubWZ
const wersja = tryb => pl.map(t => { if (t.pod) return t; const v = kl(t); if (v === undefined || v === null) return t; const k = kod(v); if (k) return { ...t, pod: k }; return tryb === 'B' ? { ...t, pod: 'brakMPZPLubWZ' } : t; });
const D = { dzis: pl, A: wersja('A'), B: wersja('B') };
const tsMax = pl.reduce((m, t) => t.ts && t.ts <= Date.now() && t.ts > m ? t.ts : m, 0), od = tsMax - 12 * 30.44 * 864e5;
const idxAll = pl.map((t, i) => i).filter(i => { const t = pl[i]; return t.ts >= od && t.lat != null && t.m2 > 0 && t.cena > 0 && t.pelne !== false && !t.wielolokalowa; });
const sm = idxAll.map(i => [rnd(), i]).sort((a, b) => a[0] - b[0]).slice(0, +(process.argv[3] || 700)).map(x => x[1]);
const out = {};
for (const [nm, arr] of Object.entries(D)) out[nm] = sm.map(i => { const x = arr[i], tr = tranOf(x), p = arr.filter(t => t.ts && t.ts < x.ts && tranOf(t) !== tr);
  const r = estimateSaleKat(p, { tryb: 'sprzedaz', kat: 'dzialka', pod: tok(x.pod)[0] || null, m2: x.m2, ulica: x.ulica, nr: x.nr, latlon: [x.lat, x.lon] }, { geo: p, nowTs: x.ts });
  return r.ok ? Math.abs((r.total.sr ?? (r.total.lo + r.total.hi) / 2) - x.cena) / x.cena : null; });
const bezP = sm.map(i => !pl[i].pod);
console.log('próba', sm.length, '; bez przeznaczenia w akcie:', bezP.filter(Boolean).length);
for (const nm of Object.keys(D)) console.log(nm.padEnd(5), 'wszystkie', (med(out[nm].filter(e => e != null)) * 100).toFixed(1) + '%', ' bez przezn. w akcie', (med(out[nm].filter((e, j) => e != null && bezP[j])) * 100).toFixed(1) + '%');
for (const nm of ['A', 'B']) for (const [lbl, sel] of [['wszystkie', () => true], ['bez przezn. w akcie', j => bezP[j]]]) {
  const idx = sm.map((_, j) => j).filter(j => out.dzis[j] != null && out[nm][j] != null && sel(j)); const f = s => med(s.map(j => out.dzis[j])) - med(s.map(j => out[nm][j]));
  const bs = Array.from({ length: 600 }, () => f(idx.map(() => idx[Math.floor(rnd() * idx.length)]))).sort((a, b) => a - b);
  console.log(nm, lbl.padEnd(20), 'zysk', (f(idx) * 100).toFixed(1), 'pkt, margines 90%', (bs[30] * 100).toFixed(1), '…', (bs[569] * 100).toFixed(1), (f(idx) >= .005 && bs[30] > 0) ? 'POMAGA' : 'BEZ PEWNEJ RÓŻNICY'); }
