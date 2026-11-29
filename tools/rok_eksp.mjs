// Rok budowy z ogłoszeń w wycenie sprzedaży mieszkań: czy porównania z budynków z podobnych lat poprawiają wynik na aktach (Kraków i okolice).
// Rok budynku nie istnieje w RCN ani w ewidencji; ogłoszenia (najem i sprzedaż) podają go, ale bez numeru budynku. Ulica dostaje rok tylko,
// gdy ogłoszenia z tej ulicy mają zgodne lata (rozrzut środkowej połowy ≤ próg). Ten sam rok dostaje wtedy podmiot i porównania z tej ulicy.
// Każda transakcja wyceniana tylko z wcześniejszych (bez własnego aktu); porównanie parami z dzisiejszą metodą + bootstrap.
// Użycie: node tools/rok_eksp.mjs --lokale rcn_lokale.json --oferty oferty.json [--n 600] [--mies 6]
import fs from 'fs';
import { estimateSale, streetKey, addrKey } from '../js/engine.js';
import { rcnToObjects } from '../js/rcn.js';
const A = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, r) => (x.startsWith('--') ? a.push([x.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : '1']) : 0, a), []));
const N = +(A.n || 600), MIES = +(A.mies || 6); let sd = +(A.seed || 3); const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const med = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%', tranOf = t => String(t.id || '').split('#')[1] || String(t.id || t.tran || '');
const fold = s => String(s || '').trim().toLowerCase().replace(/^kraków$/, 'krakow');
const postep = m => { if (process.env.POSTEP) fs.writeFileSync(process.env.POSTEP, m + '\n'); };
const tx = rcnToObjects(JSON.parse(fs.readFileSync(A.lokale, 'utf8')), {});
const of = JSON.parse(fs.readFileSync(A.oferty, 'utf8')).filter(o => o.woj === 'malopolskie' && (!o.kat || o.kat === 'mieszkanie') && o.ulica && o.rok >= 1850 && o.rok <= 2028);
// lata z ogłoszeń wg ulicy (miejscowość + ulica); jedno ogłoszenie = jeden głos (te same mieszkania bywają w najmie i sprzedaży – liczymy po portalId)
const ul = new Map(), seen = new Set();
for (const o of of) { if (seen.has(o.portalId)) continue; seen.add(o.portalId); const k = fold(o.miasto || 'krakow') + '|' + streetKey(o.ulica); if (!ul.has(k)) ul.set(k, []); ul.get(k).push(o.rok); }
const mapa = (prog, minN) => { const m = new Map(); for (const [k, v] of ul) { if (v.length < minN) continue; if (q(v, .75) - q(v, .25) <= prog) m.set(k, Math.round(med(v))); } return m; };
const tsMax = tx.reduce((m, t) => t.ts && t.ts <= Date.now() && t.ts > m ? t.ts : m, 0), od = tsMax - MIES * 30.44 * 864e5;
const flats = tx.filter(t => t.kat === 'mieszkanie' && t.funkcja === 'mieszkalna' && t.ts >= od && t.lat != null && t.izby > 0 && t.m2 >= 15 && t.m2 <= 200 && t.cena > 50000 && !t.wielolokalowa && t.pelne);
const sm = flats.map(x => [rnd(), x]).sort((a, b) => a[0] - b[0]).slice(0, N).map(x => x[1]);
console.log(`ROK BUDOWY Z OGŁOSZEŃ — sprzedaż mieszkań, Kraków i okolice`);
console.log(`Ogłoszenia mieszkań z rokiem budowy i ulicą: ${seen.size}; ulic z co najmniej jednym: ${ul.size}. Próba: ${sm.length} transakcji z ostatnich ${MIES} mies.`);
const WAR = [['zgodne ±5 lat, min. 3 ogł.', 10, 3], ['zgodne ±10 lat, min. 3 ogł.', 20, 3], ['zgodne ±5 lat, min. 2 ogł.', 10, 2]];
const wynik = (yearOf, rokPod, x) => { const tr = tranOf(x), p = tx.filter(t => t.ts && t.ts < x.ts && tranOf(t) !== tr);
  const r = estimateSale(p, { tryb: 'sprzedaz', kat: 'mieszkanie', ulica: x.ulica, nr: x.nr, m2: x.m2, pokoje: x.izby, pietro: x.kond, rynek: x.rynek, rok: rokPod, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { nowTs: x.ts, ...(yearOf ? { yearOf } : {}) });
  return r.ok ? Math.abs((r.total.sr ?? (r.total.lo + r.total.hi) / 2) - x.cena) / x.cena : null; };
const t0 = Date.now(); const base = sm.map((x, i) => { if (i % 25 === 0) postep(`dziś ${i}/${sm.length}, ${Math.round((Date.now() - t0) / 1000)} s`); return wynik(null, null, x); });
const ok = base.filter(e => e != null); console.log(`\nDziś: mediana błędu ${pc(med(ok))}, wycen ${ok.length}`);
for (const [nazwa, prog, minN] of WAR) {
  const M = mapa(prog, minN), rokTx = x => M.get(fold(x.msc || 'krakow') + '|' + streetKey(x.ulica)) ?? null;
  // yearOf dostaje klucz adresu porównania; budujemy go z transakcji (ta sama ulica = ten sam rok)
  const AK = new Map(); for (const t of tx) { const y = rokTx(t); if (y != null) AK.set(addrKey(t.ulica, t.nr), y); }
  const yearOf = k => AK.get(k) ?? null;
  const zRok = sm.map(x => rokTx(x)), objete = zRok.filter(y => y != null).length;
  const pokrycie = tx.filter(t => t.kat === 'mieszkanie' && rokTx(t) != null).length / tx.filter(t => t.kat === 'mieszkanie').length;
  const nowy = sm.map((x, i) => { if (i % 25 === 0) postep(`${nazwa}: ${i}/${sm.length}`); return zRok[i] == null ? base[i] : wynik(yearOf, zRok[i], x); });
  const idx = sm.map((_, i) => i).filter(i => base[i] != null && nowy[i] != null && zRok[i] != null);
  console.log(`\n${nazwa}: ulic z rokiem ${M.size}; transakcji mieszkań z rokiem ulicy ${pc(pokrycie)}; w próbie podmiotów z rokiem ${objete}`);
  if (idx.length < 30) { console.log('  za mało podmiotów z rokiem'); continue; }
  const f = s => med(s.map(i => base[i])) - med(s.map(i => nowy[i])), zysk = f(idx);
  const bs = Array.from({ length: 600 }, () => f(idx.map(() => idx[Math.floor(rnd() * idx.length)]))).sort((a, b) => a - b);
  console.log(`  podmioty z rokiem (${idx.length}): dziś ${pc(med(idx.map(i => base[i])))} → z rokiem ${pc(med(idx.map(i => nowy[i])))}; ZYSK ${(zysk * 100).toFixed(1)} pkt, margines 90%: ${(bs[30] * 100).toFixed(1)} … ${(bs[569] * 100).toFixed(1)} → ${zysk >= 0.005 && bs[30] > 0 ? 'POMAGA' : bs[569] < 0 ? 'SZKODZI' : 'BEZ PEWNEJ RÓŻNICY'}`);
  for (const [lbl, fn] of [['przed 1945', y => y < 1945], ['1945–1989', y => y >= 1945 && y < 1990], ['1990–2009', y => y >= 1990 && y < 2010], ['2010+', y => y >= 2010]]) {
    const g = idx.filter(i => fn(zRok[i])); if (g.length >= 15) console.log(`    ${lbl.padEnd(10)} ${g.length}: dziś ${pc(med(g.map(i => base[i])))} → ${pc(med(g.map(i => nowy[i])))}`);
  }
}
postep('KONIEC');
