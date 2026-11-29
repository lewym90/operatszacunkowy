// Przycisk „Zbierz oferty teraz” zbiera obszar wybrany w aplikacji; serwer zapisuje obszar w prośbie i pokazuje plan nocnego zbierania.
// Uruchamia prawdziwy serwer synchronizacji (server/sync_server.py) z prośbą i stanem w katalogu tymczasowym.
const { chromium } = require('./pw.cjs'), http = require('http'), fs = require('fs'), path = require('path'), os = require('os'), { spawn } = require('child_process');
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/json', '.png': 'image/png', '.webp': 'image/webp', '.jpg': 'image/jpeg' };
let zle = 0; const ok = (c, m) => { console.log((c ? 'OK   ' : 'FAIL ') + m); if (!c) zle++; };
const T = fs.mkdtempSync(path.join(os.tmpdir(), 'zb-')), REQ = path.join(T, 'zbieraj.req'), KEY = 'testkey-0123456789-abcdefghijk', PORT = 20000 + Math.floor(Math.random() * 20000);
const S = spawn('python3', ['server/sync_server.py'], { env: { ...process.env, OPERAT_SYNC_KEY: KEY, OPERAT_SYNC_DB: path.join(T, 'sync.db'), OPERAT_SYNC_PORT: String(PORT), OPERAT_ZB_REQ: REQ, OPERAT_ZB_DIR: T }, stdio: 'ignore' });
const SY = `http://127.0.0.1:${PORT}`;
const api = (m, b) => fetch(SY + '/v1/zbieranie', { method: m, headers: { authorization: 'Bearer ' + KEY, 'content-type': 'application/json' }, body: b == null ? undefined : JSON.stringify(b) }).then(async r => [r.status, await r.json()]);
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]); const p = path.join(process.cwd(), u.replace(/\/$/, '/index.html')); fs.readFile(p, (e, d) => { if (e) { r.writeHead(404); r.end(); } else { r.writeHead(200, { 'content-type': MIME[path.extname(p)] || 'application/octet-stream' }); r.end(d); } }); });
(async () => {
  await new Promise(r => setTimeout(r, 1200));
  // serwer: zły obszar odrzucony, stara aplikacja (pusta prośba) = Lublin, obszar trafia do pliku-prośby
  let [st] = await api('POST', { woj: 'mazowieckie' }); ok(st === 400 && !fs.existsSync(REQ), 'serwer: nieznany obszar odrzucony, prośby brak');
  [st] = await api('POST', {}); ok(st === 200 && fs.readFileSync(REQ, 'utf8') === 'lubelskie', 'serwer: prośba bez obszaru (starsza wersja aplikacji) = Lublin');
  [st] = await api('POST', { woj: 'malopolskie' }); ok(st === 409, 'serwer: druga prośba, gdy pierwsza czeka, odrzucona');
  fs.unlinkSync(REQ);
  fs.writeFileSync(path.join(T, 'stan.json'), JSON.stringify({ stan: 'gotowe', start: Math.floor(Date.now() / 1000) - 9000, koniec: Math.floor(Date.now() / 1000) - 2000, proba: false, woj: 'malopolskie', wynik: 'WYNIK: ZEBRANIE ZAPISANE.' }));
  fs.writeFileSync(path.join(T, 'plan.json'), JSON.stringify({ krakow: 'codziennie ok. 1:30', lublin: 'w niedzielę ok. 4:30' }));
  const [, g] = await api('GET'); ok(g.plan && g.plan.krakow && g.woj === 'malopolskie', 'serwer: stan z obszarem i planem');
  // aplikacja
  await new Promise(r => srv.listen(0, r)); const U = `http://localhost:${srv.address().port}/`, b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 900 }, serviceWorkers: 'block' }), p = await c.newPage();
  const errs = []; p.on('pageerror', e => errs.push(e.message)); const dialogi = []; p.on('dialog', d => { dialogi.push(d.message()); d.accept(); });
  await p.goto(U + '#/start'); await p.waitForFunction(() => window.__am && window.__am.sync);
  await p.evaluate(([u, k]) => window.__am.sync.connect(u, k), [SY, KEY]); await p.waitForFunction(() => window.__am.sync.status().state === 'ok', null, { timeout: 15000 });
  await p.goto(U + '#/dane'); await p.waitForSelector('[data-act="zbieraj"]', { timeout: 10000 });
  const t1 = await p.innerText('#zbbody');
  ok(/Zbierz oferty teraz: Lublin i okolice/.test(t1) && /województwa lubelskiego/.test(t1), 'Lublin: przycisk i opis dla Lublina');
  ok(/Kraków i okolice,/.test(t1) && /Samo zbiera też w nocy:.*Kraków i okolice codziennie ok\. 1:30/.test(t1) && /Lublin i okolice w niedzielę ok\. 4:30/.test(t1), 'ostatnie zbieranie z nazwą obszaru i plan nocny');
  await p.click('[data-act="zbieraj"]'); await p.waitForTimeout(800);
  ok(fs.existsSync(REQ) && fs.readFileSync(REQ, 'utf8') === 'lubelskie' && /Lublin i okolice/.test(dialogi[0] || ''), 'Lublin: przycisk zostawia prośbę dla lubelskiego');
  fs.unlinkSync(REQ); fs.writeFileSync(path.join(T, 'stan.json'), JSON.stringify({ stan: 'gotowe', start: 1, koniec: 2, proba: false, wynik: '' }));
  await p.goto(U + '#/start'); await p.click('[data-ob="krakow"]'); await p.waitForTimeout(500);
  await p.goto(U + '#/dane'); await p.waitForSelector('[data-act="zbieraj"]', { timeout: 10000 });
  const t2 = await p.innerText('#zbbody');
  ok(/Zbierz oferty teraz: Kraków i okolice/.test(t2) && /9 powiatów/.test(t2), 'Kraków: przycisk i opis dla Krakowa');
  ok(/Ostatnie zbieranie\s+Lublin,/.test(t2), 'stare zbieranie bez obszaru pokazane jako Lublin');
  await p.click('[data-act="zbieraj"]'); await p.waitForTimeout(800);
  ok(fs.existsSync(REQ) && fs.readFileSync(REQ, 'utf8') === 'malopolskie' && /Kraków i okolice/.test(dialogi[1] || ''), 'Kraków: przycisk zostawia prośbę dla małopolskiego');
  ok(!errs.length, 'bez błędów strony' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await b.close(); srv.close(); S.kill(); fs.rmSync(T, { recursive: true, force: true });
  if (zle) { console.log(`ZBIERANIE: ${zle} błędów`); process.exit(1); } console.log('ZBIERANIE: OK');
})().catch(e => { console.error(e); S.kill(); process.exit(1); });
