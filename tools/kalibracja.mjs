// KALIBRACJA (grudzień 2026): wszystko, co da się zmierzyć na ofertach z nocnych zebrań Krakowa i okolic. Tylko liczy, nic nie zapisuje;
// na wyjściu same liczby zbiorcze (bez adresów i ofert). Każdy pomysł porównany parami z dzisiejszą metodą (bootstrap, zasada: zysk ≥ 0,5 pkt
// i dolny margines > 0). Wyceny najmu: oferty dzielone na 5 części całymi ulicami — każda część liczona tylko z pozostałych.
// Prawda: (1) wszystkie oferty — cena ofertowa; (2) „wynajęte szybko”: ogłoszenia, które zniknęły w ciągu 14 dni od pojawienia się
// (najbliżej prawdziwego czynszu, jaki mamy). Użycie: node kalibracja.mjs oferty.json ust.json [rcn_lokale.json]
import fs from 'node:fs';
import { estimateRent, estimateRentKat, estimateSale, segmentTags, streetKey, srodek } from '../js/engine.js';
import { rcnToObjects } from '../js/rcn.js';

const [fOf, fUst, fRcn] = process.argv.slice(2);
const postep = m => { if (process.env.POSTEP) fs.writeFileSync(process.env.POSTEP, m + '\n'); };
const all = JSON.parse(fs.readFileSync(fOf, 'utf8')), ust = fUst ? JSON.parse(fs.readFileSync(fUst, 'utf8')) : {};
let sd = 11; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const med = a => { if (!a.length) return NaN; const s = a.slice().sort((x, y) => x - y), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))]; };
const mean = a => a.reduce((s, x) => s + x, 0) / a.length;
const pc = (x, d = 1) => (x * 100).toFixed(d).replace('.', ',') + '%', zn = (x, d = 1) => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(d).replace('.', ',') + '%';
const pkt = x => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',');
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const norm = s => String(s || '').trim().toLowerCase();
const DZ = 864e5;

// ---------- statusy ofert z zebrań małopolskiego ----------
const zb = (ust.zebrania || []).filter(z => z.woj === 'malopolskie').sort((a, b) => a.id - b.id);
const tsZ = new Map(zb.map(z => [z.id, z.ts])), pelne = zb.filter(z => z.pelne), F = pelne[pelne.length - 1], F0 = pelne[0];
const nieakt = o => F && (o.ost || 0) < F.id;
const zyciaDni = o => { const a = tsZ.get(o.pierw), b = tsZ.get(o.ost); return a && b ? (b - a) / DZ : null; };
const znanyStart = o => F0 && o.pierw > F0.id;                      // pojawiła się po pierwszym pełnym zebraniu: wiemy, kiedy weszła
const szybka = o => nieakt(o) && znanyStart(o) && zyciaDni(o) != null && zyciaDni(o) <= 14;
const obnizka = o => { const h = o.hc || []; return h.length > 1 && h[h.length - 1][1] < h[0][1]; };
const wisi = o => !nieakt(o) && F && tsZ.get(o.pierw) && (F.ts - tsZ.get(o.pierw)) / DZ >= 21;
const dobre = o => o.wlaczone !== false && !(o.flagi && o.flagi.length) && o.m2 > 0 && o.cena > 0;
const mp = all.filter(o => o.woj === 'malopolskie');
const najem = mp.filter(o => (o.typ || 'najem') === 'najem' && dobre(o)), sprz = mp.filter(o => o.typ === 'sprzedaz' && dobre(o));

// ---------- A. DANE ----------
console.log('KALIBRACJA — Kraków i okolice (oferty z nocnych zebrań)\n');
console.log(`A. DANE\n  zebrań małopolskiego: ${zb.length} (pełnych ${pelne.length}), od ${zb.length ? new Date(zb[0].ts).toISOString().slice(0, 10) : '-'} do ${zb.length ? new Date(zb[zb.length - 1].ts).toISOString().slice(0, 10) : '-'}`);
const KATN = { mieszkanie: 'mieszkania', dom: 'domy', lokal: 'lokale', obiekt: 'hale/magazyny', garaz: 'garaże', dzialka: 'działki' };
for (const [typ, L] of [['najem', najem], ['sprzedaż', sprz]]) {
  const t = Object.keys(KATN).map(k => { const l = L.filter(o => (o.kat || 'mieszkanie') === k); return l.length ? `${KATN[k]} ${l.length} (nieaktualnych ${l.filter(nieakt).length}, z obniżką ${l.filter(obnizka).length})` : null; }).filter(Boolean);
  console.log(`  ${typ}: ${t.join('; ')}`);
}
{
  const fl = najem.filter(o => !o.kat || o.kat === 'mieszkanie'), sz = fl.filter(szybka), zz = fl.filter(o => nieakt(o) && znanyStart(o));
  console.log(`  najem mieszkań: zniknęło ze znanym początkiem ${zz.length}, w tym w ciągu 14 dni ${sz.length} (mediana życia ${zz.length ? med(zz.map(zyciaDni)).toFixed(0) : '-'} dni); wiszą ponad 21 dni ${fl.filter(wisi).length}`);
  for (const [n, L] of [['najem', najem], ['sprzedaż', sprz]]) { const c = L.filter(obnizka).map(o => o.hc[o.hc.length - 1][1] / o.hc[0][1] - 1); if (c.length) console.log(`  obniżki cen (${n}): ${c.length} ofert, mediana ${zn(med(c))}, co czwarta mocniej niż ${zn(q(c, 0.25))}`); }
  const pole = (L, f) => pc(L.filter(f).length / Math.max(1, L.length), 0);
  const sm = sprz.filter(o => !o.kat || o.kat === 'mieszkanie'), sd_ = sprz.filter(o => o.kat === 'dzialka'), sdom = sprz.filter(o => o.kat === 'dom'), sl = sprz.filter(o => o.kat === 'lokal');
  console.log(`  sprzedaż mieszkań: ze stanem ${pole(sm, o => o.stan)}, z rokiem ${pole(sm, o => o.rok)}, rynek pierwotny ${sm.filter(o => o.rynek === 'pierwotny').length} (z inwestycji ${sm.filter(o => o.inwestycja).length})`);
  console.log(`  sprzedaż domów: ze stanem ${pole(sdom, o => o.stan)}; działek: z mediami ${pole(sd_, o => o.media)}, z dojazdem ${pole(sd_, o => o.dojazd)}, z rodzajem ${pole(sd_, o => o.rodzajDzialki)}; lokali: z witryną/bez ${pole(sl, o => o.szcz || o.attrs)}`);
}

// ---------- wspólne: części całymi ulicami, porównanie parami ----------
const grupa = o => norm(o.miasto) + '|' + (o.ulica ? streetKey(o.ulica) : 'o:' + (o.portalId || o.id));
const czesci = (L, k = 5) => { const g = new Map(); L.forEach(o => { const x = grupa(o); (g.get(x) || g.set(x, []).get(x)).push(o); });
  const f = Array.from({ length: k }, () => []); [...g.entries()].sort((a, b) => b[1].length - a[1].length || hash(a[0]) - hash(b[0])).forEach(([, l]) => f.reduce((m, x) => x.length < m.length ? x : m, f[0]).push(...l)); return f; };
const ext = o => ({ miasto: o.miasto || 'Kraków', obszarMiasto: 'Kraków', obszarOkol: 'okolice: Kraków i okolice', obszarMiejsc: 'w obszarze Kraków i okolice' });
const kr = o => ['kraków', 'krakow'].includes(norm(o.miasto || 'kraków'));
const blad = (cena, est) => Math.abs(cena / est - 1);
function porownaj(cele, A, B) {           // A, B: Map oferta → wynik; zysk mediany błędu B względem A
  const idx = cele.filter(o => A.get(o) && B.get(o)); if (idx.length < 25) return null;
  const f = s => med(s.map(o => blad(o.cena, A.get(o)))) - med(s.map(o => blad(o.cena, B.get(o))));
  const z = f(idx), bs = Array.from({ length: 400 }, () => f(idx.map(() => idx[Math.floor(rnd() * idx.length)]))).sort((a, b) => a - b);
  return { n: idx.length, z, lo: bs[20], hi: bs[379], a: med(idx.map(o => blad(o.cena, A.get(o)))), b: med(idx.map(o => blad(o.cena, B.get(o)))), werdykt: z >= 0.005 && bs[20] > 0 ? 'POMAGA' : bs[379] < 0 ? 'SZKODZI' : 'BEZ PEWNEJ RÓŻNICY' };
}
const linia = (nazwa, c) => c ? `  ${nazwa.padEnd(44)} ${String(c.n).padStart(5)}  ${pc(c.a)} → ${pc(c.b)}  zysk ${pkt(c.z)} pkt [${pkt(c.lo)} … ${pkt(c.hi)}]  ${c.werdykt}` : `  ${nazwa.padEnd(44)} za mało danych`;
const opisBledu = (cele, M) => { const l = cele.filter(o => M.get(o)), e = l.map(o => blad(o.cena, M.get(o))), b = l.map(o => o.cena / M.get(o) - 1);
  return l.length ? `${l.length} ofert: mediana błędu ${pc(med(e))}, średni ${pc(mean(e))}, do 10%: ${pc(e.filter(x => x <= .1).length / e.length, 0)}, obciążenie ${zn(-med(b))} (dodatnie = wynik wyżej niż cena)` : 'brak'; };
// szerokość przedziału: |log(cena/środek)|, 82. centyl na połowie, sprawdzenie na drugiej
function przedzial(cele, M, lv) {
  const l = cele.filter(o => M.get(o)); if (l.length < 60) return null;
  const e = o => Math.abs(Math.log(o.cena / M.get(o))), h = l.filter(o => hash(o.portalId || o.id) % 2), h2 = l.filter(o => !(hash(o.portalId || o.id) % 2));
  const tab = { _: +q(h.map(e), 0.82).toFixed(3) }; for (const v of ['wysoka', 'średnia', 'niska']) { const u = h.filter(o => lv.get(o) === v); if (u.length >= 40) tab[v] = +q(u.map(e), 0.82).toFixed(3); }
  const pok = h2.filter(o => e(o) <= (tab[lv.get(o)] ?? tab._)).length / Math.max(1, h2.length);
  return { tab, pok, n: l.length };
}
const px = L => `od −${((1 - Math.exp(-L)) * 100).toFixed(0)}% do +${((Math.exp(L) - 1) * 100).toFixed(0)}%`;
const WYNIK = {};

// ---------- B. NAJEM MIESZKAŃ ----------
{
  const fl = najem.filter(o => !o.kat || o.kat === 'mieszkanie');
  const subj = o => ({ tryb: 'najem', kat: 'mieszkanie', m2: o.m2, pokoje: o.pokoje, pietro: o.pietro ?? null, rok: o.rok || null, ulica: o.ulica || '', dzielnica: o.dzielnica || '',
    standard: segmentTags(o.tytul).wysoki ? 'wysoki' : null, meble: o.attrs && o.attrs.meble === 1 ? 'tak' : o.attrs && o.attrs.meble === 0 ? 'nie' : null, attrs: o.attrs || null, ...ext(o) });
  const memo = new WeakMap(), P = czesci(fl), R0 = new Map(), Rakt = new Map(), Rreal = new Map(), Rreal2 = new Map(), HY = new Map(), LV = new Map(), t0 = Date.now();
  const wReal = o => nieakt(o) ? 1.6 : (wisi(o) || obnizka(o)) ? 0.6 : 1, wReal2 = o => nieakt(o) ? 2.5 : (wisi(o) || obnizka(o)) ? 0.4 : 1;
  P.forEach((f, i) => {
    const w = new Set(f), ucz = fl.filter(o => !w.has(o)), uAkt = ucz.filter(o => !nieakt(o));
    for (const [j, o] of f.entries()) {
      if (j % 100 === 0) postep(`B najem mieszkań: część ${i + 1}/5, ${j}/${f.length}, ${Math.round((Date.now() - t0) / 1000)} s`);
      const s = subj(o), r = estimateRent(ucz, s, { memo }); if (!r.ok) continue;
      const c = srodek(r); R0.set(o, c); LV.set(o, r.confidence?.level || 'niska');
      if (r._hy) HY.set(o, { pA: r._hy.pA, pB: r._hy.pB, k: c / r._hy.ctr, miasto: !kr(o) });
      const ra = estimateRent(uAkt, s, { memo }); if (ra.ok) Rakt.set(o, srodek(ra));
      const rr = estimateRent(ucz, s, { memo, wMul: wReal }); if (rr.ok) Rreal.set(o, srodek(rr));
      const r2 = estimateRent(ucz, s, { memo, wMul: wReal2 }); if (r2.ok) Rreal2.set(o, srodek(r2));
    }
  });
  const cele = [...R0.keys()], sz = cele.filter(szybka), mi = cele.filter(kr), msc = cele.filter(o => !kr(o));
  console.log(`\nB. NAJEM MIESZKAŃ (${fl.length} ofert; ulice chowane w całości)`);
  console.log(`  dziś, wszystkie oferty: ${opisBledu(cele, R0)}`);
  console.log(`    Kraków: ${opisBledu(mi, R0)}\n    miejscowości: ${opisBledu(msc, R0)}`);
  console.log(`  dziś, „wynajęte szybko” (zniknęły ≤ 14 dni): ${opisBledu(sz, R0)}`);
  // waga modelu całej bazy (dziś Kraków 0,6, miejscowości 0)
  const zW = (wK, wM) => new Map([...HY.entries()].map(([o, h]) => { const wb = h.miasto ? wM : wK; return [o, Math.exp(wb * Math.log(h.pB) + (1 - wb) * Math.log(h.pA)) * h.k]; }));
  console.log('  waga modelu całej bazy w Krakowie (dziś 0,6), zysk względem dziś:');
  const wybW = []; for (const wK of [0, 0.3, 0.45, 0.75, 0.9]) { const c = porownaj(mi, R0, zW(wK, 0)); console.log(linia(`    Kraków, waga ${String(wK).replace('.', ',')} — wszystkie oferty`, c)); const c2 = porownaj(mi.filter(szybka), R0, zW(wK, 0)); console.log(linia(`    Kraków, waga ${String(wK).replace('.', ',')} — wynajęte szybko`, c2)); wybW.push([wK, c, c2]); }
  for (const wM of [0.15, 0.3]) console.log(linia(`    miejscowości, waga ${String(wM).replace('.', ',')} (dziś 0)`, porownaj(msc, R0, zW(0.6, wM))));
  console.log('  które oferty uczą:');
  console.log(linia('    tylko aktualne (bez zniknętych) — wszystkie', porownaj(cele, R0, Rakt)));
  console.log(linia('    tylko aktualne — wynajęte szybko', porownaj(sz, R0, Rakt)));
  console.log(linia('    zniknięte ×1,6, wiszące/obniżone ×0,6 — wszystkie', porownaj(cele, R0, Rreal)));
  console.log(linia('    zniknięte ×1,6, wiszące/obniżone ×0,6 — wynajęte szybko', porownaj(sz, R0, Rreal)));
  console.log(linia('    zniknięte ×2,5, wiszące/obniżone ×0,4 — wszystkie', porownaj(cele, R0, Rreal2)));
  console.log(linia('    zniknięte ×2,5, wiszące/obniżone ×0,4 — wynajęte szybko', porownaj(sz, R0, Rreal2)));
  // korekta „do czynszu z umowy”: czy szybko wynajęte są tańsze niż wynik (uczona na pozostałych częściach)
  if (sz.length >= 40) {
    const b = sz.map(o => Math.log(o.cena / R0.get(o))), bs = Array.from({ length: 400 }, () => med(sz.map(() => b[Math.floor(rnd() * b.length)]))).sort((x, y) => x - y);
    console.log(`  wynajęte szybko względem wyniku: mediana ${zn(Math.exp(med(b)) - 1)} [90%: ${zn(Math.exp(bs[20]) - 1)} … ${zn(Math.exp(bs[379]) - 1)}]`);
    const fOf_ = new Map(); P.forEach((f, i) => f.forEach(o => fOf_.set(o, i)));
    const kor = new Map(cele.map(o => { const inne_ = sz.filter(x => fOf_.get(x) !== fOf_.get(o)).map(x => Math.log(x.cena / R0.get(x))); return [o, R0.get(o) * Math.exp(inne_.length >= 20 ? med(inne_) : 0)]; }));
    console.log(linia('    korekta wyniku o tę różnicę — wynajęte szybko', porownaj(sz, R0, kor)));
    console.log(linia('    ta sama korekta — wszystkie oferty', porownaj(cele, R0, kor)));
    WYNIK.korektaSzybkie = +med(b).toFixed(4);
  }
  // przedział (obecny środek)
  const pz = przedzial(cele, R0, LV), pzs = przedzial(sz, R0, LV);
  if (pz) { console.log(`  przedział 8 na 10 (oferty): ogółem ${px(pz.tab._)}${['wysoka', 'średnia', 'niska'].map(v => pz.tab[v] != null ? `, ${v} ${px(pz.tab[v])}` : '').join('')} → pokrycie na drugiej połowie ${pc(pz.pok, 0)}`); WYNIK['najem:mieszkanie'] = pz.tab; }
  if (pzs) console.log(`  przedział 8 na 10 (wynajęte szybko): ogółem ${px(pzs.tab._)} → pokrycie ${pc(pzs.pok, 0)}`);
}

// ---------- C. NAJEM INNYCH RODZAJÓW ----------
console.log('\nC. NAJEM INNYCH RODZAJÓW (ulice chowane w całości)');
for (const kat of ['lokal', 'obiekt', 'dom', 'garaz', 'dzialka']) {
  const p = najem.filter(o => o.kat === kat); if (p.length < 60) { console.log(`  ${KATN[kat]}: za mało ofert (${p.length})`); continue; }
  const P = czesci(p), M = { dzis: new Map(), t15: new Map(), t25: new Map(), t60: new Map(), real: new Map() }, LV = new Map();
  P.forEach((f, i) => { const w = new Set(f), ucz = p.filter(o => !w.has(o)); postep(`C ${KATN[kat]}: część ${i + 1}/5`);
    for (const o of f) { const s = { tryb: 'najem', kat, ulica: o.ulica || '', dzielnica: o.dzielnica || '', m2: o.m2, ...ext(o) };
      for (const [k, op] of [['dzis', {}], ['t15', { topN: 15 }], ['t25', { topN: 25 }], ['t60', { topN: 60 }], ['real', { wMul: o2 => nieakt(o2) ? 1.6 : (wisi(o2) || obnizka(o2)) ? 0.6 : 1 }]]) {
        const r = estimateRentKat(ucz, s, op); if (r.ok) { M[k].set(o, srodek(r)); if (k === 'dzis') LV.set(o, r.confidence?.level || 'niska'); } } } });
  const c = [...M.dzis.keys()], sz = c.filter(szybka);
  console.log(`  ${KATN[kat].toUpperCase()} (${p.length}): ${opisBledu(c, M.dzis)}${sz.length >= 15 ? `\n    wynajęte szybko: ${opisBledu(sz, M.dzis)}` : ''}`);
  for (const [k, n] of [['t15', '15 porównań (dziś 40)'], ['t25', '25 porównań'], ['t60', '60 porównań'], ['real', 'zniknięte ×1,6, wiszące ×0,6']]) console.log(linia('    ' + n, porownaj(c, M.dzis, M[k])));
  const pz = przedzial(c, M.dzis, LV); if (pz) { console.log(`    przedział 8 na 10: ${px(pz.tab._)} → pokrycie ${pc(pz.pok, 0)}`); WYNIK['najem:' + kat] = pz.tab; }
}

// ---------- D. CECHY W CENACH SPRZEDAŻY (ogłoszenia): ile rynek dopłaca ----------
function ols(X, y) { const k = X[0].length, A = Array.from({ length: k }, () => Array(k + 1).fill(0));
  for (let i = 0; i < X.length; i++) { const x = X[i]; for (let a = 0; a < k; a++) { A[a][k] += x[a] * y[i]; for (let b = 0; b < k; b++) A[a][b] += x[a] * x[b]; } }
  for (let a = 0; a < k; a++) A[a][a] += 1e-6;
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c] || 1e-12;
    for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / d; for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j]; } }
  return A.map((r, i) => r[k] / (r[i] || 1e-12)); }
function premie(tytul, L, cechy, kontrola) {         // cechy: [[nazwa, f(o)→0/1]], kontrola: [f(o)→liczba]; model w obrębie lokalizacji
  const loc = o => norm(o.miasto) + '|' + norm(o.dzielnica), cnt = {}; L.forEach(o => cnt[loc(o)] = (cnt[loc(o)] || 0) + 1);
  const Q = L.filter(o => cnt[loc(o)] >= 3); if (Q.length < 120) { console.log(`  ${tytul}: za mało ogłoszeń (${Q.length})`); return; }
  const feats = o => [...cechy.map(([, f]) => f(o)), ...kontrola.map(f => f(o))];
  const fit = rows => { const g = {}; rows.forEach(o => (g[o._l] = g[o._l] || []).push(o)); const X = [], y = [];
    for (const v of Object.values(g)) { if (v.length < 2) continue; const Fm = v.map(feats), Y = v.map(o => Math.log(o.cena / o.m2)), mF = Fm[0].map((_, j) => mean(Fm.map(f => f[j]))), mY = mean(Y);
      Fm.forEach((f, i) => { X.push(f.map((x, j) => x - mF[j])); y.push(Y[i] - mY); }); }
    return ols(X, y); };
  Q.forEach(o => o._l = loc(o)); const b = fit(Q), locs = [...new Set(Q.map(o => o._l))];
  const BS = Array.from({ length: 200 }, () => { const rows = []; locs.map(() => locs[Math.floor(rnd() * locs.length)]).forEach((l, i) => Q.filter(o => o._l === l).forEach(o => rows.push({ ...o, _l: l + '#' + i }))); return fit(rows); });
  const half = new Set(locs.filter(l => hash(l) % 2)), b1 = fit(Q.filter(o => half.has(o._l))), b2 = fit(Q.filter(o => !half.has(o._l)));
  console.log(`  ${tytul}: ${Q.length} ogłoszeń w ${locs.length} lokalizacjach`);
  cechy.forEach(([n, f], j) => { const ile = Q.filter(o => f(o)).length; console.log(`    ${n.padEnd(34)} ${zn(Math.exp(b[j]) - 1)} [90%: ${zn(Math.exp(q(BS.map(x => x[j]), .05)) - 1)} … ${zn(Math.exp(q(BS.map(x => x[j]), .95)) - 1)}]  połowy: ${zn(Math.exp(b1[j]) - 1)} / ${zn(Math.exp(b2[j]) - 1)}  (z cechą ${ile})`); });
}
console.log('\nD. CECHY W CENACH SPRZEDAŻY (ceny ofertowe; ta sama lokalizacja, kontrola metrażu)');
{
  const lm = o => Math.log(o.m2 / 50), wiek = (a, b) => o => o.rok != null && o.rok >= a && o.rok < b ? 1 : 0;
  const fl = sprz.filter(o => (!o.kat || o.kat === 'mieszkanie') && o.rynek !== 'pierwotny' && o.stan && o.stan !== 'do wykończenia' && o.cena / o.m2 >= 3000 && o.cena / o.m2 <= 60000);
  premie('MIESZKANIA (rynek wtórny; względem „gotowe”)', fl, [['do remontu', o => o.stan === 'do remontu' ? 1 : 0], ['wysoki standard (tytuł)', o => o.stan === 'gotowe' && segmentTags(o.tytul).wysoki ? 1 : 0]],
    [lm, o => o.rok == null ? 1 : 0, wiek(0, 1945), wiek(1945, 1990), wiek(2010, 3000), o => o.pietro === 0 ? 1 : 0]);
  const dm = sprz.filter(o => o.kat === 'dom' && o.stan && o.cena / o.m2 >= 1500 && o.cena / o.m2 <= 40000);
  premie('DOMY (względem „gotowe”)', dm, [['do remontu', o => o.stan === 'do remontu' ? 1 : 0], ['do wykończenia', o => o.stan === 'do wykończenia' ? 1 : 0]], [lm, o => o.dzm2 ? Math.log(o.dzm2 / 800) : 0]);
  const dz = sprz.filter(o => o.kat === 'dzialka' && (o.media || o.dojazd || o.rodzajDzialki) && o.cena / o.m2 >= 5 && o.cena / o.m2 <= 3000);
  const ma = (k, v) => o => (o[k] || []).includes(v) ? 1 : 0;
  premie('DZIAŁKI', dz, [['prąd', ma('media', 'prąd')], ['woda', ma('media', 'woda')], ['kanalizacja', ma('media', 'kanalizacja')], ['gaz', ma('media', 'gaz')],
    ['dojazd asfaltowy', ma('dojazd', 'asfaltowy')], ['dojazd polny/nieutwardzony', o => ma('dojazd', 'polny')(o) || ma('dojazd', 'nieutwardzony')(o) ? 1 : 0],
    ['rolna (wzgl. budowlanej)', o => o.rodzajDzialki === 'rolna' ? 1 : 0], ['rekreacyjna', o => o.rodzajDzialki === 'rekreacyjna' ? 1 : 0]], [o => Math.log(o.m2 / 1000)]);
  const lk = sprz.filter(o => o.kat === 'lokal' && o.cena / o.m2 >= 2000 && o.cena / o.m2 <= 60000 && (o.szcz || o.attrs));
  premie('LOKALE UŻYTKOWE', lk, [['witryna', o => o.attrs && o.attrs.witryna ? 1 : 0], ['do remontu', o => o.stan === 'do remontu' ? 1 : 0]], [lm, o => o.pietro === 0 ? 1 : 0]);
}

// ---------- E. SPRZEDAŻ: oferty względem wyniku z aktów (RCN) ----------
if (fRcn && fs.existsSync(fRcn)) {
  const tx = rcnToObjects(JSON.parse(fs.readFileSync(fRcn, 'utf8')), {});
  console.log(`\nE. SPRZEDAŻ MIESZKAŃ: cena w ogłoszeniu względem wyniku aplikacji z aktów notarialnych (${tx.length} aktów)`);
  for (const [n, f] of [['rynek wtórny', o => o.rynek !== 'pierwotny'], ['rynek pierwotny', o => o.rynek === 'pierwotny']]) {
    for (const [m, g] of [['Kraków', kr], ['miejscowości', o => !kr(o)]]) {
      const L = sprz.filter(o => (!o.kat || o.kat === 'mieszkanie') && f(o) && g(o) && o.ulica && o.pokoje && o.m2 >= 15 && o.m2 <= 200).map(o => [rnd(), o]).sort((a, b) => a[0] - b[0]).slice(0, 250).map(x => x[1]);
      if (L.length < 30) { console.log(`  ${n}, ${m}: za mało ogłoszeń z ulicą (${L.length})`); continue; }
      const r = L.map((o, i) => { if (i % 25 === 0) postep(`E ${n} ${m}: ${i}/${L.length}`);
        const e = estimateSale(tx, { tryb: 'sprzedaz', kat: 'mieszkanie', ulica: o.ulica, m2: o.m2, pokoje: o.pokoje, pietro: o.pietro ?? null, rynek: o.rynek === "pierwotny" ? "pierwotny" : "wtorny", miasto: o.miasto || 'Kraków', standard: o.stan === 'do remontu' ? 'remont' : '' }, {});
        return e.ok ? Math.log(o.cena / srodek(e)) : null; }).filter(x => x != null);
      if (r.length < 20) { console.log(`  ${n}, ${m}: za mało wyników (${r.length})`); continue; }
      const bs = Array.from({ length: 300 }, () => med(r.map(() => r[Math.floor(rnd() * r.length)]))).sort((a, b) => a - b);
      console.log(`  ${n}, ${m}: ${r.length} ogłoszeń; cena w ogłoszeniu względem wyniku ${zn(Math.exp(med(r)) - 1)} [90%: ${zn(Math.exp(bs[15]) - 1)} … ${zn(Math.exp(bs[284]) - 1)}], połowa mieści się w ±${pc(Math.exp(q(r.map(Math.abs), .5)) - 1, 0)}`);
      WYNIK[`sprz:${n}:${m}`] = +med(r).toFixed(4);
    }
  }
}
console.log('\nTABELA ' + JSON.stringify(WYNIK));
postep('KONIEC');
