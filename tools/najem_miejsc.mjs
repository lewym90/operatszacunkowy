// Najem w obszarze Kraków i okolice: warianty dla miasteczek i test innych rodzajów (dom, lokal, hala, garaż).
// Każda oferta wyceniana bez ofert z tej samej ulicy (jak w tools/najem_test.mjs); porównania parami. Tylko liczy, niczego nie zapisuje.
// Użycie: node najem_miejsc.mjs oferty.json
import fs from 'node:fs';
import { estimateRent, estimateRentKat, segmentTags, streetKey } from './js/engine.js';
const all = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const dobre = o => o.woj === 'malopolskie' && (o.typ || 'najem') === 'najem' && o.wlaczone !== false && !(o.flagi && o.flagi.length) && o.m2 > 0 && o.cena > 0;
const pool = all.filter(o => dobre(o) && (!o.kat || o.kat === 'mieszkanie'));
const grupa = o => o.ulica ? 'u:' + (o.miasto || '') + ':' + streetKey(o.ulica) : 'o:' + o.id;
const subj = o => ({ tryb: 'najem', kat: o.kat || 'mieszkanie', miasto: o.miasto || '', obszarMiasto: 'Kraków', ulica: o.ulica || '', dzielnica: o.dzielnica || '', m2: o.m2, pokoje: o.pokoje, pietro: o.pietro ?? null, rok: o.rok || null, standard: segmentTags(o.tytul).wysoki ? 'wysoki' : null, meble: o.attrs && o.attrs.meble === 1 ? 'tak' : o.attrs && o.attrs.meble === 0 ? 'nie' : null, attrs: o.attrs || null });
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const krk = o => /^krak[oó]w$/i.test((o.miasto || '').trim());
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }, mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%', pk = x => x.toFixed(1).replace('.', ',');
let sd = 9; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
function porownaj(nazwa, zb, uczOf, warianty) {      // warianty: [nazwa, (ucz, o) => wynik|null]; pierwszy = odniesienie
  const rows = [];
  for (const o of zb) { const ucz = uczOf(o), w = warianty.map(([, f]) => f(ucz, o)); if (w.some(r => !r || !r.ok || !(r.total.mid > 0))) continue; rows.push(w.map(r => ({ e: Math.abs(r.total.mid - o.cena) / o.cena, z: (r.total.mid - o.cena) / o.cena, i: o.cena >= r.total.lo && o.cena <= r.total.hi }))); }
  console.log(`\n${nazwa}: wycen ${rows.length}`);
  if (rows.length < 10) return console.log('  za mało do oceny');
  warianty.forEach(([n], j) => {
    const e = rows.map(r => r[j].e), line = `  ${n.padEnd(34)} średni ${pc(mean(e))}, mediana ${pc(med(e))}, zawyża ${pc(med(rows.map(r => r[j].z)))}, w przedziale ${pc(rows.filter(r => r[j].i).length / rows.length)}`;
    if (!j) return console.log(line);
    const zy = (mean(rows.map(r => r[0].e)) - mean(e)) * 100, bs = Array.from({ length: 1000 }, () => { let s = 0; for (let i = 0; i < rows.length; i++) { const r = rows[Math.floor(rnd() * rows.length)]; s += r[0].e - r[j].e; } return s / rows.length * 100; }).sort((x, y) => x - y);
    console.log(`${line}\n      ZYSK ${pk(zy)} pkt, margines ${pk(bs[25])} do ${pk(bs[974])} → ${bs[25] > 0 && zy >= 0.5 ? 'POMAGA' : bs[974] < 0 ? 'SZKODZI' : 'BEZ PEWNEJ RÓŻNICY'}`);
  });
}
const bezUlicy = lista => o => { const g = grupa(o); return lista.filter(q => grupa(q) !== g); };
const okol = pool.filter(o => !krk(o)), miasto = pool.filter(krk).sort((a, b) => hash(a.id + 'm') - hash(b.id + 'm')).slice(0, 400);
console.log(`Oferty najmu mieszkań Kraków i okolice: ${pool.length} (poza miastem Kraków: ${okol.length}, miejscowości: ${new Set(okol.map(o => o.miasto)).size}).`);
const W = [['dziś (bez miejscowości)', (u, o) => estimateRent(u, subj(o), { bezMiasta: true })], ['1.28.4 (miejscowość)', (u, o) => estimateRent(u, subj(o))],
  ['+ model całej bazy waga 0,3', (u, o) => estimateRent(u, subj(o), { wBMiasto: 0.3 })], ['+ model całej bazy waga 0', (u, o) => estimateRent(u, subj(o), { wBMiasto: 0 })]];
porownaj('MIESZKANIA — okoliczne miejscowości', okol, bezUlicy(pool), W);
porownaj('MIESZKANIA — Kraków-miasto (400 losowych, kontrola)', miasto, bezUlicy(pool), W.slice(0, 2));
// inne rodzaje najmu
const KN = { dom: 'DOMY', lokal: 'LOKALE UŻYTKOWE', obiekt: 'HALE / MAGAZYNY', garaz: 'GARAŻE' };
for (const [k, n] of Object.entries(KN)) {
  const pk_ = all.filter(o => dobre(o) && o.kat === k);
  console.log(`\n${n}: ofert ${pk_.length} (poza Krakowem ${pk_.filter(o => !krk(o)).length})`);
  if (pk_.length < 20) { console.log('  za mało ofert'); continue; }
  const Wk = [['dziś', (u, o) => estimateRentKat(u, subj(o))], ['z miejscowością', (u, o) => estimateRentKat(u, subj(o), { miasto: true })]];
  porownaj(`${n} — wszystkie`, pk_, bezUlicy(pk_), Wk);
  const ok_ = pk_.filter(o => !krk(o)); if (ok_.length >= 10) porownaj(`${n} — poza Krakowem`, ok_, bezUlicy(pk_), Wk);
}
