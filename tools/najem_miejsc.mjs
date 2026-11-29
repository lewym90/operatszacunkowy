// Najem w obszarze z wieloma miejscowościami (Kraków i okolice): czy liczenie miejscowości oferty poprawia wycenę.
// Każda oferta wyceniana bez ofert z tej samej ulicy (jak w tools/najem_test.mjs); porównanie parami „dziś” (bez miejscowości) i „z miejscowością”.
// Tylko liczy, niczego nie zapisuje. Użycie: node najem_miejsc.mjs oferty.json
import fs from 'node:fs';
import { estimateRent, segmentTags, streetKey } from './js/engine.js';
const all = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const pool = all.filter(o => o.woj === 'malopolskie' && (o.typ || 'najem') === 'najem' && (!o.kat || o.kat === 'mieszkanie') && o.wlaczone !== false && !(o.flagi && o.flagi.length) && o.m2 > 0 && o.cena > 0);
const grupa = o => o.ulica ? 'u:' + (o.miasto || '') + ':' + streetKey(o.ulica) : 'o:' + o.id;
const subj = o => ({ tryb: 'najem', kat: 'mieszkanie', miasto: o.miasto || '', obszarMiasto: 'Kraków', ulica: o.ulica || '', dzielnica: o.dzielnica || '', m2: o.m2, pokoje: o.pokoje, pietro: o.pietro ?? null, rok: o.rok || null, standard: segmentTags(o.tytul).wysoki ? 'wysoki' : null, meble: o.attrs && o.attrs.meble === 1 ? 'tak' : o.attrs && o.attrs.meble === 0 ? 'nie' : null, attrs: o.attrs || null });
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; };
const krk = o => /^krak[oó]w$/i.test((o.miasto || '').trim());
const okol = pool.filter(o => !krk(o)), miasto = pool.filter(krk).sort((a, b) => hash(a.id + 'm') - hash(b.id + 'm')).slice(0, 600);
const byG = new Map(); for (const o of pool) { const g = grupa(o); (byG.get(g) || byG.set(g, []).get(g)).push(o); }
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }, mean = a => a.reduce((s, v) => s + v, 0) / a.length;
let sd = 9; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
console.log(`Oferty najmu mieszkań Kraków i okolice: ${pool.length} (poza miastem Kraków: ${okol.length}). Miejscowości poza Krakowem: ${new Set(okol.map(o => o.miasto)).size}.`);
for (const [nazwa, zb] of [['Okoliczne miejscowości (bez miasta Kraków)', okol], ['Kraków-miasto (600 losowych)', miasto]]) {
  const p = [];
  for (const o of zb) {
    const g = grupa(o), ucz = pool.filter(q => grupa(q) !== g), s = subj(o);
    const a = estimateRent(ucz, s, { bezMiasta: true }), b = estimateRent(ucz, s);
    if (!(a.ok && b.ok)) continue;
    const ea = Math.abs(a.total.mid - o.cena) / o.cena, eb = Math.abs(b.total.mid - o.cena) / o.cena;
    p.push({ ea, eb, za: (a.total.mid - o.cena) / o.cena, zb: (b.total.mid - o.cena) / o.cena, ia: o.cena >= a.total.lo && o.cena <= a.total.hi, ib: o.cena >= b.total.lo && o.cena <= b.total.hi });
  }
  const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%', zysk = (mean(p.map(x => x.ea)) - mean(p.map(x => x.eb))) * 100;
  const bs = Array.from({ length: 1000 }, () => { let s = 0; for (let i = 0; i < p.length; i++) { const x = p[Math.floor(rnd() * p.length)]; s += x.ea - x.eb; } return s / p.length * 100; }).sort((x, y) => x - y);
  console.log(`\n${nazwa}: wycen ${p.length}`);
  console.log(`  dziś:              średni ${pc(mean(p.map(x => x.ea)))}, mediana ${pc(med(p.map(x => x.ea)))}, zawyża ${pc(med(p.map(x => x.za)))}, w przedziale ${pc(p.filter(x => x.ia).length / p.length)}`);
  console.log(`  z miejscowością:   średni ${pc(mean(p.map(x => x.eb)))}, mediana ${pc(med(p.map(x => x.eb)))}, zawyża ${pc(med(p.map(x => x.zb)))}, w przedziale ${pc(p.filter(x => x.ib).length / p.length)}`);
  console.log(`  ZYSK ${zysk.toFixed(1).replace('.', ',')} pkt, margines ${bs[25].toFixed(1).replace('.', ',')} do ${bs[974].toFixed(1).replace('.', ',')} → ${bs[25] > 0 && zysk >= 0.5 ? 'POMAGA' : bs[974] < 0 ? 'SZKODZI' : 'BEZ PEWNEJ RÓŻNICY'}`);
}
