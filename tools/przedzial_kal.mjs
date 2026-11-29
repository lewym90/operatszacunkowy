// Kalibracja szerokości przedziału wyceny: jak szeroko wokół środka (pokazywanego w aplikacji) trzeba sięgnąć, żeby objąć ok. 80% prawdziwych cen.
// Osobno dla rodzaju nieruchomości i poziomu pewności. Uczciwie: szerokość z jednej części próby, sprawdzenie pokrycia na drugiej.
//   sprzedaż: node tools/przedzial_kal.mjs sprzedaz --lokale rcn_lokale.json --inne rcn_inne.json [--n 900]   (szerokość: miesiące 7–14 wstecz, sprawdzenie: ostatnie 6)
//   najem:    OBSZAR=krakow node przedzial_kal.mjs najem oferty.json [--n 700]                                 (losowy podział na pół; ulica oferty chowana w całości)
import fs from 'fs';
import { estimateSale, estimateSaleKat, estimateRent, estimateRentKat, streetKey, segmentTags } from '../js/engine.js';
import { rcnToObjects, inneToObjects } from '../js/rcn.js';
const TRYB = process.argv[2], A = Object.fromEntries(process.argv.slice(3).reduce((a, x, i, r) => (x.startsWith('--') ? a.push([x.slice(2), r[i + 1] && !r[i + 1].startsWith('--') ? r[i + 1] : '1']) : 0, a), []));
let sd = +(A.seed || 5); const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * (s.length - 1)))]; };
const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%', tranOf = t => String(t.id || '').split('#')[1] || String(t.id || t.tran || '');
const CEL = +(process.env.CEL || 0.82), MIN = 30;   // cel 0,82: na najnowszych miesiącach pokrycie bywa nieco niższe niż na próbie uczącej
// e: odległość ceny od środka w skali logarytmicznej (przedział proporcjonalny: od środek/x do środek·x, środek się nie przesuwa)
const wiersz = (r, cena) => { if (!r || !r.ok) return null; const s = r.total.sr ?? (r.total.lo + r.total.hi) / 2; return { e: Math.abs(Math.log(cena / s)), lv: r.confidence?.level || 'niska', in50: cena >= (r.total.lo50 ?? r.total.lo) && cena <= (r.total.hi50 ?? r.total.hi), pol: Math.max(Math.log(s / (r.total.lo50 ?? r.total.lo)), Math.log((r.total.hi50 ?? r.total.hi) / s)) }; };
const px = L => `od −${((1 - Math.exp(-L)) * 100).toFixed(0)}% do +${((Math.exp(L) - 1) * 100).toFixed(0)}%`;
function raport(kat, ucz, spr) {
  ucz = ucz.filter(Boolean); spr = spr.filter(Boolean); if (ucz.length < MIN || spr.length < 10) { console.log(`${kat}: za mało wycen (${ucz.length}/${spr.length})`); return null; }
  const all = q(ucz.map(r => r.e), CEL), tab = { _: +all.toFixed(3) };
  for (const lv of ['wysoka', 'średnia', 'niska']) { const u = ucz.filter(r => r.lv === lv); if (u.length >= MIN) tab[lv] = +q(u.map(r => r.e), CEL).toFixed(3); }
  const a = r => Math.max(tab[r.lv] ?? tab._, r.pol), pok = spr.filter(r => r.e <= a(r)).length / spr.length;
  console.log(`${kat.padEnd(10)} uczenie ${ucz.length}, sprawdzenie ${spr.length} | dziś w przedziale ${pc(spr.filter(r => r.in50).length / spr.length)}, typowo ${px(q(spr.map(r => r.pol), .5))}`);
  console.log(`${''.padEnd(10)} nowy przedział: ogółem ${px(tab._)}${['wysoka', 'średnia', 'niska'].map(l => tab[l] != null ? `, ${l} ${px(tab[l])} (${ucz.filter(r => r.lv === l).length})` : '').join('')} → w przedziale na próbie sprawdzającej ${pc(pok)}`);
  for (const lv of ['wysoka', 'średnia', 'niska']) { const s = spr.filter(r => r.lv === lv); if (s.length >= 10) console.log(`${''.padEnd(12)}${lv}: ${s.length} wycen, w nowym przedziale ${pc(s.filter(r => r.e <= a(r)).length / s.length)}`); }
  return tab;
}
const WYNIK = {};
if (TRYB === 'sprzedaz') {
  const tx = rcnToObjects(JSON.parse(fs.readFileSync(A.lokale, 'utf8')), {}), inne = inneToObjects(JSON.parse(fs.readFileSync(A.inne, 'utf8')), {}), pool = tx.concat(inne), N = +(A.n || 900);
  const tsMax = tx.reduce((m, t) => t.ts && t.ts <= Date.now() && t.ts > m ? t.ts : m, 0), M = 30.44 * 864e5, granica = tsMax - 6 * M, od = tsMax - 14 * M;
  const podziel = arr => [shuf(arr.filter(t => t.ts >= od && t.ts < granica)).slice(0, N), shuf(arr.filter(t => t.ts >= granica)).slice(0, Math.round(N * 0.6))];
  const flats = tx.filter(t => t.kat === 'mieszkanie' && t.funkcja === 'mieszkalna' && t.lat != null && t.izby > 0 && t.m2 >= 15 && t.m2 <= 200 && t.cena > 50000 && !t.wielolokalowa && t.pelne);
  const wm = x => { const tr = tranOf(x), p = tx.filter(t => t.ts && t.ts < x.ts && tranOf(t) !== tr);
    return wiersz(estimateSale(p, { tryb: 'sprzedaz', kat: 'mieszkanie', ulica: x.ulica, nr: x.nr, m2: x.m2, pokoje: x.izby, pietro: x.kond, rynek: x.rynek, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { nowTs: x.ts }), x.cena); };
  const [u, s] = podziel(flats); WYNIK.mieszkanie = raport('mieszkanie', u.map(wm), s.map(wm));
  for (const kat of ['dom', 'dzialka', 'lokal', 'garaz', 'obiekt']) {
    const src = kat === 'lokal' || kat === 'garaz' ? tx : inne;
    const all = src.filter(t => t.kat === kat && t.lat != null && t.m2 > 0 && t.cena > 0 && t.pelne !== false && !t.wielolokalowa && !t.wiele);
    const wk = x => { const tr = tranOf(x), p = pool.filter(t => t.ts && t.ts < x.ts && tranOf(t) !== tr);
      return wiersz(estimateSaleKat(p, { tryb: 'sprzedaz', kat, pod: String(x.pod || '').split(';')[0] || null, m2: x.m2, dzm2: x.dzm2 || null, ulica: x.ulica, nr: x.nr, rynek: null, latlon: [x.lat, x.lon], ...(x.msc ? { miasto: x.msc } : {}) }, { geo: p, nowTs: x.ts }), x.cena); };
    const [u2, s2] = podziel(all); WYNIK[kat] = raport(kat, u2.slice(0, 400).map(wk), s2.slice(0, 250).map(wk));
  }
} else if (TRYB === 'najem') {
  const OB = process.env.OBSZAR || 'krakow', all = JSON.parse(fs.readFileSync(process.argv[3], 'utf8')), N = +(A.n || 500);
  const wOb = OB === 'krakow' ? o => o.woj === 'malopolskie' : o => { const m = (o.miasto || '').trim().toLowerCase(); return o.woj !== 'malopolskie' && (!m || m === 'lublin'); };
  const dobre = o => wOb(o) && (o.typ || 'najem') === 'najem' && o.wlaczone !== false && !(o.flagi && o.flagi.length) && o.m2 > 0 && o.cena > 0;
  const grupa = o => o.ulica ? 'u:' + (o.miasto || '') + ':' + streetKey(o.ulica) : 'o:' + o.id;
  const obM = OB === 'krakow' ? 'Kraków' : '';
  const ext = o => OB === 'krakow' ? { miasto: o.miasto || 'Kraków', obszarMiasto: obM, obszarOkol: 'okolice: Kraków i okolice', obszarMiejsc: 'w obszarze Kraków i okolice' } : {};
  const fl = all.filter(o => dobre(o) && (!o.kat || o.kat === 'mieszkanie'));
  const wf = o => { const g = grupa(o), u = fl.filter(x => grupa(x) !== g);
    return wiersz(estimateRent(u, { tryb: 'najem', kat: 'mieszkanie', m2: o.m2, pokoje: o.pokoje, pietro: o.pietro ?? null, rok: o.rok || null, ulica: o.ulica || '', dzielnica: o.dzielnica || '', standard: segmentTags(o.tytul).wysoki ? 'wysoki' : null, meble: o.attrs && o.attrs.meble === 1 ? 'tak' : o.attrs && o.attrs.meble === 0 ? 'nie' : null, attrs: o.attrs || null, ...ext(o) }), o.cena); };   // jak w tools/najem_test.mjs
  const sm = shuf(fl).slice(0, N), h = sm.length >> 1, t0 = Date.now();
  const R = sm.map((o, i) => { if (i % 50 === 0) fs.writeFileSync(process.env.POSTEP || '/dev/null', `mieszkania ${i}/${sm.length}, ${Math.round((Date.now() - t0) / 1000)} s\n`); return wf(o); });
  WYNIK['najem:mieszkanie'] = raport('mieszkanie', R.slice(0, h), R.slice(h));
  for (const kat of ['dom', 'lokal', 'obiekt', 'garaz']) {
    const p = all.filter(o => dobre(o) && o.kat === kat); if (p.length < 60) { console.log(`${kat}: za mało ofert (${p.length})`); continue; }
    const wk = o => { const g = grupa(o), u = p.filter(x => grupa(x) !== g); return wiersz(estimateRentKat(u, { tryb: 'najem', kat, ulica: o.ulica || '', dzielnica: o.dzielnica || '', m2: o.m2, ...ext(o) }), o.cena); };
    const s = shuf(p).slice(0, 600), R2 = s.map(wk), h2 = R2.length >> 1; WYNIK['najem:' + kat] = raport(kat, R2.slice(0, h2), R2.slice(h2));
  }
}
console.log('\nTABELA ' + JSON.stringify(WYNIK));
