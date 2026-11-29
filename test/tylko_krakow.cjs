// Widok pośrednika (bez flagi testowej): aplikacja pracuje wyłącznie na obszarze Kraków i okolice, Lublin jest niewidoczny.
// Urządzenie z zapisanym wcześniej wyborem „lublin” przechodzi na Kraków; oferty z Lublina zostają w bazie, ale nie pokazują się nigdzie.
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/npm-tools/node_modules/playwright'); }
const { chromium } = pw, http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
let zle = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) zle++; };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'tk-')), KEY = 'testkey-0123456789-abcdefghijk', PORT = 20000 + Math.floor(Math.random() * 20000), SY = `http://127.0.0.1:${PORT}`;
const SRV = spawn('python3', ['server/sync_server.py'], { env: { ...process.env, OPERAT_SYNC_KEY: KEY, OPERAT_SYNC_DB: path.join(T, 'sync.db'), OPERAT_SYNC_PORT: String(PORT), OPERAT_ZB_REQ: path.join(T, 'zbieraj.req'), OPERAT_ZB_DIR: T }, stdio: 'ignore' });
fs.writeFileSync(path.join(T, 'plan.json'), JSON.stringify({ krakow: 'codziennie ok. 1:30', lublin: 'w niedzielę ok. 4:30' }));
fs.writeFileSync(path.join(T, 'stan.json'), JSON.stringify({ stan: 'gotowe', start: 1, koniec: 2, proba: false, woj: 'malopolskie', wynik: '' }));
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const p = path.join(process.cwd(), u.replace(/\/$/, '/index.html')); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise(r => setTimeout(r, 1000)); await new Promise(r => srv.listen(0, r));
  const U = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('dialog', d => d.accept());
  // urządzenie, które wcześniej pracowało na Lublinie
  await p.goto(U + '#/start'); await p.waitForFunction(() => window.__am);
  await p.evaluate(async () => { const st = await import('./js/store.js'); await st.set('obszar', 'lublin'); });
  await p.evaluate(() => { const am = window.__am; am.importOffers(Array.from({ length: 30 }, (_, i) => ({ portalId: 'L' + i, url: 'https://www.otodom.pl/pl/oferta/lub-ID' + i, cena: 2500 + i * 10, m2: 40 + (i % 20), pokoje: 2, ulica: 'Lipowa', dzielnica: 'Śródmieście', miasto: 'Lublin' })), { pelne: true });
    am.importOffers(Array.from({ length: 30 }, (_, i) => ({ portalId: 'K' + i, url: 'https://www.otodom.pl/pl/oferta/krk-ID' + i, cena: 3500 + i * 10, m2: 40 + (i % 20), pokoje: 2, ulica: 'Długa', dzielnica: 'Stare Miasto', miasto: 'Kraków', powiat: 'Kraków' })), { pelne: true, woj: 'malopolskie' }); });
  await p.waitForTimeout(600); await p.reload(); await p.waitForFunction(() => window.__am); await p.waitForTimeout(800);
  ok(/Kraków i okolice/.test(await p.innerText('.obsz')) && await p.$('[data-area]') === null, 'nagłówek: stała nazwa „Kraków i okolice”, bez wyboru obszaru');
  ok(await p.$('.obfirst') === null, 'brak kafelków wyboru obszaru na Starcie');
  ok(await p.evaluate(() => window.__am.S.offers.length === 30 && window.__am.S.offers.every(o => o.miasto === 'Kraków')), 'w wycenach i listach tylko oferty z Krakowa (Lublin zostaje w bazie)');
  ok(await p.evaluate(() => window.__am.S.poza.some(o => o.miasto === 'Lublin')), 'oferty Lublina nie skasowane (dane do testów)');
  const bezLublina = {}, slowa = [];
  for (const h of ['#/start', '#/wycena', '#/oferty', '#/rynek', '#/mapa', '#/dane', '#/analiza', '#/historia', '#/kalkulator', '#/ogledziny', '#/raporty', '#/ust']) { await p.goto(U + h); await p.waitForTimeout(700); const body = await p.innerText('body'); bezLublina[h] = !/Lubl/i.test(body); const sl = body.match(/[^\s]*(wycen|operat|wartość rynkow|szacunk|doradz)[^\s]*/gi); if (sl) slowa.push(h + ': ' + [...new Set(sl)].join(', ')); }
  const zle2 = Object.entries(bezLublina).filter(([, v]) => !v).map(([k]) => k);
  ok(!zle2.length, 'słowo „Lublin” nie pojawia się na ekranach: wszystkie główne' + (zle2.length ? ' (jest na: ' + zle2.join(', ') + ')' : ''));
  ok(!slowa.length, 'ekrany bez słów: wycena, operat, wartość rynkowa, szacunek, doradztwo' + (slowa.length ? ' — ' + slowa.join(' | ') : ''));
  await p.goto(U + '#/wycena'); await p.waitForTimeout(500); ok(await p.$('[name="miasto"]') !== null, 'formularz wyceny z polem Miejscowość (Kraków i okolice)');
  // własna umowa wpisana w Krakowie liczy się w wycenach Krakowa
  await p.goto(U + '#/dane'); await p.waitForTimeout(500); await p.click('[data-act="own"]'); await p.waitForTimeout(400);
  await p.fill('#o-ul', 'Długa'); await p.evaluate(() => { const set = (id, v) => { const e = document.querySelector(id); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } }; set('#o-m2', '48'); set('#o-pk', '2'); set('#o-ce', '3900'); });
  await p.click('#o-ok'); await p.waitForTimeout(400);
  ok(await p.evaluate(() => { const S = window.__am.S, w = S.wlasne.find(x => x.ulica === 'Długa'); return !!w && w.miasto === 'Kraków'; }), 'własna umowa zapisana z miastem Kraków (liczy się w wycenach obszaru)');
  // karta zbierania: tylko Kraków, plan bez Lublina
  await p.evaluate(([u, k]) => window.__am.sync.connect(u, k), [SY, KEY]); await p.waitForFunction(() => window.__am.sync.status().state === 'ok', null, { timeout: 15000 });
  await p.goto(U + '#/start'); await p.waitForTimeout(300); await p.goto(U + '#/dane'); await p.waitForSelector('[data-act="zbieraj"]', { timeout: 10000 }); const t = await p.innerText('#zbbody');
  ok(/Zbierz oferty teraz: Kraków i okolice/.test(t) && /Samo zbiera też w nocy: Kraków i okolice codziennie ok\. 1:30\./.test(t) && !/Lubl|zmienisz przyciskiem/i.test(t), 'zbieranie: tylko Kraków, plan bez Lublina');
  ok(!/Lubl/i.test(await p.innerText('body')), 'Dane po połączeniu z serwerem: bez Lublina');
  ok(!errs.length, 'bez błędów strony' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); srv.close(); SRV.kill(); fs.rmSync(T, { recursive: true, force: true });
  if (zle) { console.log(`TYLKO KRAKÓW: ${zle} błędów`); process.exit(1); } console.log('TYLKO KRAKÓW: OK');
})().catch(e => { console.error(e); SRV.kill(); process.exit(1); });
