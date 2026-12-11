// Zrzut porównań silnika sprzedaży dla próby transakcji RCN (każda wyceniana tylko z wcześniejszych) — do testów wag i korekt bez ponownego liczenia.
// node tools/sprzedaz_zrzut.mjs kat=mieszkanie|dom|dzialka|lokal|garaz n=700 mies=12 [min=0] [skip=0] [loc=blisko] dane=KATALOG out=plik.jsonl
const R = new URL('../js/', import.meta.url).href;
const { estimateSale, estimateSaleKat, haversine } = await import(R + 'engine.js');
const { rcnToObjects, inneToObjects } = await import(R + 'rcn.js');
const A = Object.fromEntries(process.argv.slice(2).map(x => x.split('=')));
const KAT = A.kat || 'mieszkanie', N = +(A.n || 600), MIES = +(A.mies || 6), PART = +(A.part || 0), PARTS = +(A.parts || 1);
let sd = +(A.seed || 7); const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const D = (A.dane || '/var/www/operat-data/krakow') + '/';
const tx = rcnToObjects(JSON.parse(fs.readFileSync(D + 'rcn_lokale.json')), {});
const inne = KAT === 'mieszkanie' ? [] : inneToObjects(JSON.parse(fs.readFileSync(D + 'rcn_inne.json')), {});
const pool = tx.concat(inne).filter(t => t.ts).sort((a, b) => a.ts - b.ts);
const tranOf = t => String(t.id || '').split('#')[1] || '';
const tsMax = tx.reduce((m, t) => t.ts && t.ts <= Date.now() && t.ts > m ? t.ts : m, 0), od = tsMax - MIES * 30.44 * 864e5;
const doo = tsMax - (+(A.min || 0)) * 30.44 * 864e5;
const src = (KAT === 'mieszkanie' || KAT === 'lokal' || KAT === 'garaz') ? tx : inne;
let cand = KAT === 'mieszkanie'
  ? src.filter(t => t.kat === 'mieszkanie' && t.funkcja === 'mieszkalna' && t.ts >= od && t.ts < doo && t.lat != null && t.izby > 0 && t.m2 >= 15 && t.m2 <= 200 && t.cena > 50000 && !t.wielolokalowa && t.pelne)
  : src.filter(t => t.kat === KAT && t.ts >= od && t.ts < doo && t.lat != null && t.m2 > 0 && t.cena > 0 && t.pelne !== false && !t.wielolokalowa && !t.wiele);
for (let i = cand.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [cand[i], cand[j]] = [cand[j], cand[i]]; }
cand = cand.slice(+(A.skip||0), +(A.skip||0) + N).filter((_, i) => i % PARTS === PART);
const base = d => d < 0.3 ? 1 : d < 0.8 ? 0.85 : d < 1.5 ? 0.65 : d < 3 ? 0.4 : d < 6 ? 0.15 : 0.04;
const LOCW = A.loc === 'blisko' ? (d => (d < 0.05 ? 10 : d < 0.15 ? 5 : d < 0.3 ? 2 : 1) * base(d)) : null;
const SKIP = +(A.skip || 0); cand = cand;
const lowerTs = ts => { let lo = 0, hi = pool.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pool[m].ts < ts) lo = m + 1; else hi = m; } return lo; };
const out = fs.createWriteStream(A.out);
for (const x of cand) {
  const tr = tranOf(x), p = pool.slice(0, lowerTs(x.ts)).filter(t => tranOf(t) !== tr);
  const isK = /^krak/i.test(x.msc || '');
  let r;
  if (KAT === 'mieszkanie') r = estimateSale(p, { tryb: 'sprzedaz', kat: 'mieszkanie', ulica: x.ulica, nr: x.nr, m2: x.m2, pokoje: x.izby, pietro: x.kond, rynek: x.rynek, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { nowTs: x.ts, ...(A.top ? { topN: +A.top } : {}), ...(LOCW ? { locW: LOCW } : {}) });
  else r = estimateSaleKat(p, { tryb: 'sprzedaz', kat: KAT, pod: x.pod || null, m2: x.m2, dzm2: x.dzm2 || null, ulica: x.ulica, nr: x.nr, rynek: null, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { geo: p, nowTs: x.ts, ...(A.top ? { topN: +A.top } : {}) });
  const rec = { id: x.id, cena: x.cena, m2: x.m2, dzm2: x.dzm2 || null, izby: x.izby, kond: x.kond, rynek: x.rynek, pod: x.pod || null, msc: x.msc, isK, ts: x.ts, lat: x.lat, lon: x.lon, ok: r.ok };
  if (r.ok) Object.assign(rec, { sr: r.total.sr, mid: r.total.mid, lo: r.total.lo, hi: r.total.hi, lv: r.confidence.level, n: r.n, g: r.timeAdj ?? null,
    c: r.comps.map(c => [Math.round(c.pm2), +c.w.toFixed(4), c.m2, c.sameBuilding ? 1 : 0, +(c.ageY ?? 0).toFixed(2), c.lat != null ? Math.round(haversine([x.lat, x.lon], [c.lat, c.lon]) * 1000) : -1, c.pietro ?? null, c.pokoje ?? null, c.dzm2 ?? null, c.pod ?? null, c.cena, c.data ? +((x.ts - Date.parse(c.data)) / 31557600000).toFixed(2) : null]) });
  out.write(JSON.stringify(rec) + '\n');
}
out.end(); console.error('koniec', A.out, cand.length);
