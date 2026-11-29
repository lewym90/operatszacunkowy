// Warianty wyceny DOMÓW (estimateSaleKat) na prawdziwych transakcjach RCN: każda wyceniana tylko z wcześniejszych, bez własnego aktu.
// Porównanie parami z dzisiejszą metodą + bootstrap (zasada: wdrożenie tylko przy poprawie ≥ 0,5 pkt i dolnym marginesie > 0).
// Użycie: node tools/dom_eksp.mjs --inne rcn_inne.json [--n 400] [--mies 12] [--seed 7] [--tylko-pojedyncze]
import fs from 'fs';
import { estimateSaleKat } from '../js/engine.js';
import { inneToObjects } from '../js/rcn.js';
const A = Object.fromEntries(process.argv.slice(2).reduce((a, x, i, r) => (x.startsWith('--') ? a.push([x.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : '1']) : 0, a), []));
const N = +(A.n || 400), MIES = +(A.mies || 12); let sd = +(A.seed || 7); const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const med = a => { const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%';
const tranOf = t => String(t.id || '').split('#')[1] || String(t.id);
const inne = inneToObjects(JSON.parse(fs.readFileSync(A.inne, 'utf8')), {});
const tsMax = inne.reduce((m, t) => t.ts && t.ts <= Date.now() && t.ts > m ? t.ts : m, 0), od = tsMax - MIES * 30.44 * 864e5;
const poj = t => (t.nBud || 0) <= 1 && (t.nDz || 0) <= 1;          // jeden budynek i jedna działka w akcie (cena dotyczy tego domu)
const mid = r => (r.total.lo + r.total.hi) / 2;                     // środek pokazywany w aplikacji
const V = {
  dzis: {},
  top8: { topN: 8 }, top10: { topN: 10 }, top12: { topN: 12 }, top15: { topN: 15 }, top20: { topN: 20 }, top25: { topN: 25 },
  top12_med: { topN: 12, _med: 1 }, top15_med: { topN: 15, _med: 1 },
};
const all = inne.filter(t => t.kat === 'dom' && t.ts >= od && t.lat != null && t.m2 > 0 && t.cena > 0 && t.pelne !== false && !t.wielolokalowa && (!A['tylko-pojedyncze'] || poj(t)));
const a = all.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } const sm = a.slice(0, N);
console.log(`DOMY: próba ${sm.length} z ${all.length} transakcji (ostatnie ${MIES} mies.)${A['tylko-pojedyncze'] ? ', tylko akty z jednym budynkiem i działką' : ''}`);
const P = sm.map(x => { const tr = tranOf(x); return inne.filter(t => t.kat === 'dom' && t.ts && t.ts < x.ts && tranOf(t) !== tr); });
const out = {};
const hav = (a, b) => { const dx = (a[1] - b[1]) * 71.5, dy = (a[0] - b[0]) * 111.2; return Math.hypot(dx, dy); };
const wmed = (v, w) => { const o = v.map((x, i) => [x, w[i]]).sort((p, q) => p[0] - q[0]); const T = w.reduce((s, x) => s + x, 0); let c = 0; for (const [x, ww] of o) { c += ww; if (c >= T / 2) return x; } return o[o.length - 1][0]; };
const knn = (x, P, k, lat) => { const c = P.filter(t => t.lat != null && t.m2 > 0 && t.cena / t.m2 > 300 && t.pelne !== false && !t.wielolokalowa && poj(t) && t.ts > x.ts - lat * 365.25 * 864e5).map(t => [hav([x.lat, x.lon], [t.lat, t.lon]), t]).sort((p, q) => p[0] - q[0]).slice(0, k);
  if (c.length < 5) return null; const m = wmed(c.map(([, t]) => t.cena / t.m2), c.map(([d]) => 1 / (0.3 + d))) * x.m2; return { e: (m - x.cena) / x.cena, in: false }; };
out.knn12_3lata = sm.map((x, i) => knn(x, P[i], 12, 3));
out.knn20_3lata = sm.map((x, i) => knn(x, P[i], 20, 3));
for (const [nm, v] of Object.entries(V)) {
  const { _med, ...o } = v;
  out[nm] = sm.map((x, i) => { const r = estimateSaleKat(P[i], { tryb: 'sprzedaz', kat: 'dom', pod: null, m2: x.m2, dzm2: x.dzm2 || null, ulica: x.ulica, nr: x.nr, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { geo: P[i], nowTs: x.ts, ...o });
    if (!r.ok) return null; const m = _med ? r.total.mid : mid(r); return { e: (m - x.cena) / x.cena, in: x.cena >= r.total.lo && x.cena <= r.total.hi, lv: r.confidence?.level }; });
  const e = out[nm].filter(Boolean), ab = e.map(r => Math.abs(r.e));
  console.log(`  ${nm.padEnd(24)} mediana błędu ${pc(med(ab))}  do 10%: ${pc(ab.filter(x => x <= .1).length / ab.length)}  do 20%: ${pc(ab.filter(x => x <= .2).length / ab.length)}  obciążenie ${pc(med(e.map(r => r.e)))}  w przedziale ${pc(e.filter(r => r.in).length / e.length)}  wycen ${e.length}`);
}
console.log('  porównanie z dzisiejszą metodą (te same transakcje):');
for (const nm of Object.keys(V).slice(1).concat(['knn12_3lata', 'knn20_3lata'])) {
  const idx = sm.map((_, i) => i).filter(i => out.dzis[i] && out[nm][i]); if (idx.length < 30) continue;
  const f = s => med(s.map(i => Math.abs(out.dzis[i].e))) - med(s.map(i => Math.abs(out[nm][i].e)));
  const base = f(idx), bs = Array.from({ length: 500 }, () => f(idx.map(() => idx[Math.floor(rnd() * idx.length)]))).sort((x, y) => x - y);
  console.log(`    ${nm.padEnd(24)} poprawa ${(base * 100).toFixed(1)} pkt, margines 90%: ${(bs[25] * 100).toFixed(1)} … ${(bs[474] * 100).toFixed(1)} → ${base >= 0.005 && bs[25] > 0 ? 'POMAGA' : 'BEZ PEWNEJ RÓŻNICY'}`);
}
