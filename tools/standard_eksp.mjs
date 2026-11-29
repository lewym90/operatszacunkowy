// Ile rynek dopłaca za stan mieszkania (domu): do remontu / gotowe / gotowe w wysokim standardzie. Z krakowskich ogłoszeń SPRZEDAŻY.
// Model: log(cena za m²) w obrębie tej samej lokalizacji (miejscowość + dzielnica), z metrażem, wiekiem budynku i piętrem; stan jako zmienne 0/1.
// Niepewność: bootstrap po lokalizacjach; stabilność: dwie losowe połowy lokalizacji. Akty notarialne nie podają stanu, więc to ceny ofertowe.
// Użycie: node tools/standard_eksp.mjs oferty.json
import fs from 'fs';
import { segmentTags } from '../js/engine.js';
const all = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
let sd = 7; const rnd = () => (sd = (sd * 1664525 + 1013904223) % 4294967296) / 4294967296;
const pc = x => (x >= 0 ? '+' : '−') + Math.abs(x * 100).toFixed(1).replace('.', ',') + '%';
const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(p * (s.length - 1))]; };
function ols(X, y) { const k = X[0].length, A = Array.from({ length: k }, () => Array(k + 1).fill(0));
  for (let i = 0; i < X.length; i++) { const x = X[i]; for (let a = 0; a < k; a++) { A[a][k] += x[a] * y[i]; for (let b = 0; b < k; b++) A[a][b] += x[a] * x[b]; } }
  for (let a = 0; a < k; a++) A[a][a] += 1e-6;
  for (let c = 0; c < k; c++) { let p = c; for (let r = c + 1; r < k; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r; [A[c], A[p]] = [A[p], A[c]]; const d = A[c][c] || 1e-12;
    for (let r = 0; r < k; r++) if (r !== c) { const f = A[r][c] / d; for (let j = c; j <= k; j++) A[r][j] -= f * A[c][j]; } }
  return A.map((r, i) => r[k] / (r[i] || 1e-12)); }
for (const [kat, nazwa] of [['mieszkanie', 'MIESZKANIA'], ['dom', 'DOMY']]) {
  const pm2R = kat === 'dom' ? [1500, 40000] : [3000, 60000];
  const base = all.filter(o => o.woj === 'malopolskie' && o.typ === 'sprzedaz' && (o.kat || 'mieszkanie') === kat && o.cena > 0 && o.m2 >= (kat === 'dom' ? 40 : 15) && o.m2 <= (kat === 'dom' ? 500 : 200) && o.cena / o.m2 >= pm2R[0] && o.cena / o.m2 <= pm2R[1]);
  const zs = base.filter(o => o.stan);
  console.log(`\n${nazwa}: ogłoszeń sprzedaży ${base.length}, ze stanem ${zs.length} (gotowe ${zs.filter(o => o.stan === 'gotowe').length}, do remontu ${zs.filter(o => o.stan === 'do remontu').length}, do wykończenia ${zs.filter(o => o.stan === 'do wykończenia').length}); rynek wtórny ze stanem ${zs.filter(o => o.rynek === 'wtorny').length}`);
  const P = zs.filter(o => o.rynek === 'wtorny' && o.stan !== 'do wykończenia').map(o => ({ ...o, loc: (o.miasto || '?') + '|' + (o.dzielnica || ''), remont: o.stan === 'do remontu' ? 1 : 0, wys: o.stan === 'gotowe' && segmentTags(o.tytul).wysoki ? 1 : 0 }));
  if (P.length < 150) { console.log('  za mało ogłoszeń z rynku wtórnego ze stanem'); continue; }
  const cnt = {}; P.forEach(o => cnt[o.loc] = (cnt[o.loc] || 0) + 1); const Q = P.filter(o => cnt[o.loc] >= 3);
  const feats = o => { const r = o.rok; return [o.remont, o.wys, Math.log(o.m2 / 50), r == null ? 1 : 0, r != null && r < 1945 ? 1 : 0, r != null && r >= 1945 && r < 1990 ? 1 : 0, r != null && r >= 2010 ? 1 : 0, o.pietro === 0 ? 1 : 0, o.pietro >= 5 ? 1 : 0]; };
  const fit = rows => { const g = {}; rows.forEach(o => (g[o.loc] = g[o.loc] || []).push(o)); const X = [], y = [];
    for (const v of Object.values(g)) { if (v.length < 2) continue; const F = v.map(feats), Y = v.map(o => Math.log(o.cena / o.m2)), mF = F[0].map((_, j) => F.reduce((s, f) => s + f[j], 0) / F.length), mY = Y.reduce((s, x) => s + x, 0) / Y.length;
      F.forEach((f, i) => { X.push(f.map((x, j) => x - mF[j])); y.push(Y[i] - mY); }); }
    return ols(X, y); };
  const b = fit(Q), locs = [...new Set(Q.map(o => o.loc))];
  const BS = Array.from({ length: 300 }, () => { const pick = locs.map(() => locs[Math.floor(rnd() * locs.length)]), rows = []; pick.forEach((l, i) => Q.filter(o => o.loc === l).forEach(o => rows.push({ ...o, loc: l + '#' + i }))); return fit(rows); });
  const mix = { remont: Q.filter(o => o.remont).length / Q.length, wys: Q.filter(o => o.wys).length / Q.length }; mix.dobry = 1 - mix.remont - mix.wys;
  const sred = bb => mix.dobry + mix.remont * Math.exp(bb[0]) + mix.wys * Math.exp(bb[1]);   // przeciętny stan na rynku (jak w aktach, gdzie stanu nie znamy)
  const wzg = (bb, k) => (k === 'dobry' ? 1 : Math.exp(bb[k === 'remont' ? 0 : 1])) / sred(bb) - 1;
  console.log(`  model: ${Q.length} ogłoszeń w ${locs.length} lokalizacjach (min. 3 ogłoszenia); udział: do remontu ${(mix.remont * 100).toFixed(0)}%, gotowe ${(mix.dobry * 100).toFixed(0)}%, gotowe w wysokim standardzie (tytuł) ${(mix.wys * 100).toFixed(0)}%`);
  console.log(`  względem „gotowe”: do remontu ${pc(Math.exp(b[0]) - 1)} [90%: ${pc(Math.exp(q(BS.map(x => x[0]), .05)) - 1)} … ${pc(Math.exp(q(BS.map(x => x[0]), .95)) - 1)}], wysoki standard ${pc(Math.exp(b[1]) - 1)} [90%: ${pc(Math.exp(q(BS.map(x => x[1]), .05)) - 1)} … ${pc(Math.exp(q(BS.map(x => x[1]), .95)) - 1)}]`);
  for (const k of ['remont', 'dobry', 'wys']) console.log(`  KOREKTA względem przeciętnego stanu na rynku — ${({ remont: 'do remontu', dobry: 'gotowe (dobry)', wys: 'wysoki standard' })[k].padEnd(16)} ${pc(wzg(b, k))} [90%: ${pc(q(BS.map(x => wzg(x, k)), .05))} … ${pc(q(BS.map(x => wzg(x, k)), .95))}]`);
  // stabilność: dwie losowe połowy lokalizacji
  const half = locs.filter(() => rnd() < 0.5), H1 = Q.filter(o => half.includes(o.loc)), H2 = Q.filter(o => !half.includes(o.loc));
  if (H1.length > 80 && H2.length > 80) { const b1 = fit(H1), b2 = fit(H2); console.log(`  stabilność (dwie połowy lokalizacji): do remontu ${pc(Math.exp(b1[0]) - 1)} / ${pc(Math.exp(b2[0]) - 1)}, wysoki ${pc(Math.exp(b1[1]) - 1)} / ${pc(Math.exp(b2[1]) - 1)}`); }
  console.log(`  pozostałe (dla porządku): metraż ×2 → ${pc(Math.exp(b[2] * Math.log(2)) - 1)}, przed 1945 ${pc(Math.exp(b[4]) - 1)}, 1945–1989 ${pc(Math.exp(b[5]) - 1)}, 2010+ ${pc(Math.exp(b[6]) - 1)} (wzgl. 1990–2009), parter ${pc(Math.exp(b[7]) - 1)}, piętro 5+ ${pc(Math.exp(b[8]) - 1)}`);
}
console.log('\nKONIEC');
