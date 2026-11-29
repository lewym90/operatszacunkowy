// Playwright dla testów: aplikacja pokazuje tylko Kraków i okolice, a testy dalej sprawdzają też ścieżkę Lublina (dane porównawcze).
// Każda strona testu dostaje przed załadowaniem flagę __AM_TEST_LUBLIN (js/obszary.js: LISTA z Lublinem, Lublin domyślny jak dawniej).
// Test widoku dla pośrednika (tylko Kraków): test/tylko_krakow.cjs, bez tego pomocnika.
let pw; try { pw = require('playwright'); } catch { pw = require('/opt/npm-tools/node_modules/playwright'); }
const FLAGA = () => { globalThis.__AM_TEST_LUBLIN = 1; };
const owin = async ctx => { await ctx.addInitScript(FLAGA); return ctx; };
const launch = pw.chromium.launch.bind(pw.chromium);
const chromium = Object.create(pw.chromium);
chromium.launch = async (...a) => {
  const b = await launch(...a), nctx = b.newContext.bind(b);
  b.newContext = async (...x) => owin(await nctx(...x));
  b.newPage = async (...x) => (await b.newContext(...x)).newPage();
  return b;
};
module.exports = { ...pw, chromium };
