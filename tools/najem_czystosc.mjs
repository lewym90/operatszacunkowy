// Czystość ofert najmu domów, lokali, hal i garaży: czy pominięcie ogłoszeń z nierealną ceną za m² poprawia wyceny pozostałych.
// Ocena na tych samych „czystych” ofertach (ulice chowane w całości), uczenie: dziś (wszystkie) vs bez podejrzanych. Tylko liczy.
// Użycie: OBSZAR=krakow|lublin node najem_czystosc.mjs oferty.json
import fs from 'node:fs';
import { estimateRentKat, podejrzaneKat, ZAKRES_NAJMU, streetKey } from './js/engine.js';
const OB = process.env.OBSZAR || 'krakow', all = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const wObszarze = OB === 'krakow' ? o => o.woj === 'malopolskie' : o => { const m = (o.miasto || '').trim().toLowerCase(); return o.woj !== 'malopolskie' && (!m || m === 'lublin'); };
const dobre = o => wObszarze(o) && (o.typ || 'najem') === 'najem' && o.wlaczone !== false && !(o.flagi && o.flagi.length) && o.m2 > 0 && o.cena > 0;
const grupa = o => o.ulica ? 'u:' + (o.miasto || '') + ':' + streetKey(o.ulica) : 'o:' + o.id;
const med = a => { const s = a.slice().sort((x, y) => x - y), n = s.length; return n ? (n % 2 ? s[n >> 1] : (s[n / 2 - 1] + s[n / 2]) / 2) : NaN; }, mean = a => a.reduce((s, v) => s + v, 0) / a.length;
const pc = x => (x * 100).toFixed(1).replace('.', ',') + '%', pk = x => x.toFixed(1).replace('.', ','), q = (a, p) => { const v = a.slice().sort((x, y) => x - y); return v[Math.min(v.length - 1, Math.floor(p * (v.length - 1)))]; };
let sd = 21; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const subj = o => ({ tryb: 'najem', kat: o.kat, miasto: o.miasto || '', obszarMiasto: OB === 'krakow' ? 'Kraków' : '', ulica: o.ulica || '', dzielnica: o.dzielnica || '', m2: o.m2 });
console.log(`CZYSTOŚĆ OFERT NAJMU — obszar ${OB}`);
for (const [k, n] of [['lokal', 'LOKALE UŻYTKOWE'], ['obiekt', 'HALE / MAGAZYNY'], ['dom', 'DOMY'], ['garaz', 'GARAŻE']]) {
  const p = all.filter(o => dobre(o) && o.kat === k); if (p.length < 20) { console.log(`\n${n}: za mało ofert (${p.length})`); continue; }
  const pm = p.map(o => o.cena / o.m2), z = podejrzaneKat(p, k);
  console.log(`\n${n} (${p.length} ofert): cena za m² miesięcznie 1% ${pk(q(pm, .01))}, 25% ${pk(q(pm, .25))}, mediana ${pk(med(pm))}, 75% ${pk(q(pm, .75))}, 99% ${pk(q(pm, .99))} zł; zakres reguły ${ZAKRES_NAJMU[k].join('–')} zł i 4× od mediany`);
  console.log(`  podejrzanych: ${z.size} (${pc(z.size / p.length)}), cena za m²: ${[...z].map(o => o.cena / o.m2).sort((a, b) => a - b).map(v => v < 1 ? v.toFixed(3).replace('.', ',') : pk(v)).join('; ')}`);
  if (!z.size) continue;
  const rows = [];
  for (const o of p) { if (z.has(o)) continue; const g = grupa(o), u = p.filter(x => grupa(x) !== g); const a = estimateRentKat(u, subj(o)), b = estimateRentKat(u, subj(o), { czyste: true });
    if (!(a.ok && b.ok)) continue; rows.push([a, b].map(r => ({ e: Math.abs(r.total.mid - o.cena) / o.cena, z: (r.total.mid - o.cena) / o.cena, i: o.cena >= r.total.lo && o.cena <= r.total.hi }))); }
  if (rows.length < 15) { console.log('  za mało wycen'); continue; }
  for (const [j, t] of [[0, 'dziś (uczy się też na podejrzanych)'], [1, 'bez podejrzanych']]) console.log(`  ${t.padEnd(38)} wycen ${rows.length}, średni ${pc(mean(rows.map(r => r[j].e)))}, mediana ${pc(med(rows.map(r => r[j].e)))}, zawyża ${pc(med(rows.map(r => r[j].z)))}, w przedziale ${pc(rows.filter(r => r[j].i).length / rows.length)}`);
  const zy = (mean(rows.map(r => r[0].e)) - mean(rows.map(r => r[1].e))) * 100, bs = Array.from({ length: 1000 }, () => { let s = 0; for (let i = 0; i < rows.length; i++) { const r = rows[Math.floor(rnd() * rows.length)]; s += r[0].e - r[1].e; } return s / rows.length * 100; }).sort((x, y) => x - y);
  console.log(`  ZYSK ${pk(zy)} pkt, margines ${pk(bs[25])} do ${pk(bs[974])} → ${bs[25] > 0 && zy >= 0.5 ? 'POMAGA' : bs[974] < 0 ? 'SZKODZI' : 'BEZ PEWNEJ RÓŻNICY'}`);
}
