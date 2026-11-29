// Najem w obszarze z wieloma miejscowościami: miasteczko wyceniane z własnych ofert, Kraków i Lublin bez zmian.
import { estimateRent, estimateRentKat } from '../js/engine.js';
let bad = 0; const ok = (c, m) => { console.log((c ? 'OK ' : '✗ ') + m); if (!c) bad++; };
let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647, o = [];
for (let i = 0; i < 400; i++) { const m2 = 30 + Math.round(r() * 50); o.push({ id: 'k' + i, miasto: 'Kraków', ulica: 'Ul' + (i % 60), dzielnica: 'D' + (i % 12), m2, pokoje: m2 < 45 ? 2 : 3, pietro: 2, cena: Math.round(m2 * 70 * (0.9 + r() * 0.2)), tytul: 'M' }); }
for (let i = 0; i < 25; i++) { const m2 = 30 + Math.round(r() * 50); o.push({ id: 'o' + i, miasto: 'Olkusz', ulica: 'Ol' + (i % 6), dzielnica: 'Olkusz', m2, pokoje: m2 < 45 ? 2 : 3, pietro: 2, cena: Math.round(m2 * 35 * (0.9 + r() * 0.2)), tytul: 'M' }); }
const S = (miasto, dz, ul) => ({ tryb: 'najem', kat: 'mieszkanie', miasto, obszarMiasto: 'Kraków', dzielnica: dz, ulica: ul, m2: 50, pokoje: 2, pietro: 2 });
const pm = x => x.total.mid / 50;
const ol = estimateRent(o.filter(x => x.ulica !== 'Ol1'), S('Olkusz', '', 'Ol1')), olStary = estimateRent(o.filter(x => x.ulica !== 'Ol1'), S('Olkusz', '', 'Ol1'), { bezMiasta: true });
ok(ol.ok && ol.comps.every(c => /Olkusz/.test(c.opis)) && pm(olStary) - pm(ol) > 10, `Olkusz: porównania tylko z Olkusza, ${pm(ol).toFixed(0)} zł/m² (bez miejscowości ${pm(olStary).toFixed(0)})`);
const kr = estimateRent(o, S('Kraków', 'D3', 'Ul3')), krStary = estimateRent(o, S('Kraków', 'D3', 'Ul3'), { bezMiasta: true });
ok(kr.total.mid === krStary.total.mid, 'Kraków (główne miasto obszaru): wynik identyczny jak dotąd');
const lub = o.map(x => ({ ...x, miasto: 'Lublin' })), su = { tryb: 'najem', kat: 'mieszkanie', dzielnica: 'D3', ulica: 'Ul3', m2: 50, pokoje: 2, pietro: 2 };
ok(estimateRent(lub, su).total.mid === estimateRent(lub, su, { bezMiasta: true }).total.mid, 'Lublin (bez miejscowości w temacie): wynik identyczny');
// lokale użytkowe: miasteczko z ofert miasteczka; Kraków i domy bez zmian
const L = []; for (let i = 0; i < 60; i++) { const m2 = 40 + Math.round(r() * 200); L.push({ id: 'L' + i, kat: i % 2 ? 'lokal' : 'dom', miasto: i < 40 ? 'Kraków' : 'Olkusz', ulica: 'Lu' + (i % 20), dzielnica: 'D' + (i % 5), m2, cena: Math.round(m2 * (i < 40 ? 80 : 40) * (0.9 + r() * 0.2)) }); }
const SK = (kat, miasto) => ({ tryb: 'najem', kat, miasto, obszarMiasto: 'Kraków', ulica: 'X', dzielnica: '', m2: 120 });
const lo = estimateRentKat(L, SK('lokal', 'Olkusz')), loStary = estimateRentKat(L.map(x => ({ ...x, miasto: undefined })), SK('lokal', 'Olkusz'));
ok(lo.ok && lo.total.mid / 120 < loStary.total.mid / 120 - 10, `lokal w Olkuszu: ${(lo.total.mid / 120).toFixed(0)} zł/m² (bez miejscowości ${(loStary.total.mid / 120).toFixed(0)})`);
const eq = (a, b) => a.ok && b.ok && a.total.mid === b.total.mid;
ok(eq(estimateRentKat(L, SK('lokal', 'Kraków')), estimateRentKat(L.map(x => ({ ...x, miasto: undefined })), SK('lokal', 'Kraków'))), 'lokal w Krakowie: bez zmian');
ok(eq(estimateRentKat(L, SK('dom', 'Olkusz')), estimateRentKat(L.map(x => ({ ...x, miasto: undefined })), SK('dom', 'Olkusz'))), 'dom w miasteczku: bez zmian (test bez pewnej różnicy)');
if (bad) { console.log('najem_miejsc: BŁĘDY', bad); process.exit(1); } console.log('najem_miejsc: OK');
