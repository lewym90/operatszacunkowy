// Standard mieszkania przy sprzedaży: zaznaczony stan przesuwa wynik o zmierzony procent (akty RCN nie podają stanu).
import assert from 'node:assert';
import { estimateSale, STANDARD_SPRZ, srodek } from '../js/engine.js';
let s = 1; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
const tx = Array.from({ length: 120 }, (_, i) => ({ id: 'T#' + i, kat: 'mieszkanie', funkcja: 'mieszkalna', cena: Math.round((40 + i % 30) * 12000 * (0.9 + r() * 0.2)), m2: 40 + i % 30, izby: 2, kond: 2, ulica: 'Długa', nr: String(1 + i % 9), lat: 50.06 + (i % 7) * 0.001, lon: 19.94, ts: Date.UTC(2026, i % 10, 1), rynek: 'wtorny', pelne: true, rok: 2026 }));
const sub = st => ({ tryb: 'sprzedaz', kat: 'mieszkanie', ulica: 'Długa', nr: '3', m2: 50, pokoje: 2, pietro: 2, latlon: [50.062, 19.94], standard: st });
const now = { nowTs: Date.UTC(2026, 10, 29) };
const b = estimateSale(tx, sub(''), now), re = estimateSale(tx, sub('remont'), now), wy = estimateSale(tx, sub('wysoki'), now), db = estimateSale(tx, sub('dobry'), now);
assert.ok(b.ok && re.ok && wy.ok);
const near = (a, x) => Math.abs(a - x) < 1e-9;
assert.ok(near(srodek(re) / srodek(b), 1 + STANDARD_SPRZ.remont.k), 'do remontu: wynik × (1 − 11%)');
assert.ok(near(srodek(wy) / srodek(b), 1 + STANDARD_SPRZ.wysoki.k), 'wysoki: wynik × (1 + 13%)');
assert.ok(near(srodek(db), srodek(b)), 'dobry = przeciętny stan, bez zmiany');
assert.ok(re.notes.some(n => /Standard „do remontu”: −11%/.test(n)) && !db.notes.some(n => /^Standard „/.test(n)), 'opis korekty w uwagach');
assert.ok(near(srodek(estimateSale(tx, sub('wysoki'), { ...now, bezStandardu: true })), srodek(b)), 'opts.bezStandardu wyłącza korektę (testy)');
console.log('standard: OK');
// rynek pierwotny: wynik obniżony o KOR_PIERWOTNY (od 1.34.0); wtórny bez zmian
{
  const { KOR_PIERWOTNY } = await import('../js/engine.js');
  const txp = tx.map(t => ({ ...t, rynek: 'pierwotny' })), sp = { ...sub(''), rynek: 'pierwotny' };
  const a = estimateSale(txp, sp, now), b0 = estimateSale(txp, sp, { ...now, bezPierwotnego: true });
  assert.ok(a.ok && Math.abs(srodek(a) / srodek(b0) - (1 + KOR_PIERWOTNY)) < 1e-9 && a.notes.some(n => /^Rynek pierwotny: wynik obniżony o 4%/.test(n)), 'pierwotny: −4% z opisem');
  const w = estimateSale(tx, { ...sub(''), rynek: 'wtorny' }, now), w0 = estimateSale(tx, { ...sub(''), rynek: 'wtorny' }, { ...now, bezPierwotnego: true });
  assert.ok(Math.abs(srodek(w) - srodek(w0)) < 1e-9, 'wtórny bez korekty');
  console.log('pierwotny: OK');
}
