// Raport dla klienta: rysowany na kanwie (czcionki biura) i pakowany do PDF. Nigdzie nie występuje nazwa aplikacji.
import { KAT, POD_TXT } from './rcn.js';
import { srodek as srodekR } from './engine.js';
const W = 1240, H = 1754, M = 84;
const C = { onyx: '#0B0B0D', gold: '#C8A44D', goldD: '#8A6C2A', goldL: '#E6CE94', bone: '#E8E5DE', paper: '#FBFAF6', ink: '#16161A', ink2: '#55544F', line: '#E3DECF' };
const money = n => Math.round(n).toLocaleString('pl-PL');
const round = (n, s) => Math.round(n / s) * s;

function loadImg(src) { return new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
function wrap(ctx, text, maxW) {
  const out = []; for (const para of String(text).split('\n')) {
    let line = ''; for (const w of para.split(/\s+/)) { const t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; }
    out.push(line);
  } return out;
}


const plN = (n, d = 1) => n.toFixed(d).replace('.', ',');
function lineChartCv(ctx, pts, x0, y0, w, h) {
  const padL = 110, padB = 50, pw = w - padL - 20, ph = h - padB - 10;
  const lo = Math.min(...pts.map(p => p.p25)), hi = Math.max(...pts.map(p => p.p75)), span = hi - lo || 1, a = lo - span * .08, b = hi + span * .08;
  const tx = i => x0 + padL + (pts.length === 1 ? pw / 2 : i * pw / (pts.length - 1)), ty = v => y0 + 10 + ph * (1 - (v - a) / (b - a));
  ctx.strokeStyle = C.line; ctx.lineWidth = 2; ctx.fillStyle = C.ink2; ctx.font = '400 21px Archivo'; ctx.textAlign = 'right';
  for (let i = 0; i <= 4; i++) { const v = a + (b - a) * i / 4, yy = ty(v); ctx.beginPath(); ctx.moveTo(x0 + padL, yy); ctx.lineTo(x0 + padL + pw, yy); ctx.stroke(); ctx.fillText(money(v), x0 + padL - 12, yy + 7); }
  const bg = ctx.createLinearGradient(0, y0, 0, y0 + ph); bg.addColorStop(0, 'rgba(200,164,77,.42)'); bg.addColorStop(1, 'rgba(200,164,77,.1)'); ctx.fillStyle = bg; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(tx(i), ty(p.p75)) : ctx.moveTo(tx(i), ty(p.p75))); for (let i = pts.length - 1; i >= 0; i--) ctx.lineTo(tx(i), ty(pts[i].p25)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = C.goldD; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.beginPath(); pts.forEach((p, i) => i ? ctx.lineTo(tx(i), ty(p.med)) : ctx.moveTo(tx(i), ty(p.med))); ctx.stroke();
  ctx.fillStyle = C.goldD; pts.forEach((p, i) => { ctx.beginPath(); ctx.arc(tx(i), ty(p.med), 5, 0, 7); ctx.fill(); });
  ctx.fillStyle = C.ink2; ctx.textAlign = 'center'; ctx.font = '400 21px Archivo'; let lastX = -1e9;
  pts.forEach((p, i) => { const lb = String(p.y); if (i === 0 || p.y !== pts[i - 1].y) { const X = tx(i); if (X - lastX > 80) { ctx.fillText(lb, X, y0 + h - 14); lastX = X; } } });
  const l = pts[pts.length - 1]; ctx.textAlign = 'right'; ctx.fillStyle = C.ink; ctx.font = '700 24px Archivo'; ctx.fillText(money(l.med) + ' zł/m²', x0 + w, ty(l.med) - 16); ctx.textAlign = 'left';
}
export async function buildReport(e, ust, opts = {}) {
  await Promise.all([document.fonts.load('40px Marcellus'), document.fonts.load('400 20px Archivo'), document.fonts.load('700 20px Archivo')]);
  const custom = !!ust.logo, logo = await loadImg(ust.logo || 'icons/logo-am.png'), cover = await loadImg('img/okladka.jpg'), paper = await loadImg('img/papier.jpg');
  const { subj: s, res: r } = e, sale = s.tryb === 'sprzedaz', step = sale ? 1000 : 10;
  const pages = []; let cv, ctx, y, docTitle = '', docSub = '';
  const newPage = first => {
    cv = document.createElement('canvas'); cv.width = W; cv.height = H; ctx = cv.getContext('2d'); pages.push(cv);
    ctx.fillStyle = C.paper; ctx.fillRect(0, 0, W, H); if (paper) ctx.drawImage(paper, 0, 0, W, H);
    if (first) {
      const BH = 344; ctx.fillStyle = C.onyx; ctx.fillRect(0, 0, W, BH);
      if (cover) { const sh = cover.width * BH / W; ctx.drawImage(cover, 0, cover.height - sh, cover.width, sh, 0, 0, W, BH); }
      const sh1 = ctx.createLinearGradient(0, 0, W * .8, 0); sh1.addColorStop(0, 'rgba(11,11,13,.86)'); sh1.addColorStop(.7, 'rgba(11,11,13,.55)'); sh1.addColorStop(1, 'rgba(11,11,13,.05)'); ctx.fillStyle = sh1; ctx.fillRect(0, 0, W, BH); const sh2 = ctx.createLinearGradient(0, 0, 0, 200); sh2.addColorStop(0, 'rgba(11,11,13,.8)'); sh2.addColorStop(1, 'rgba(11,11,13,0)'); ctx.fillStyle = sh2; ctx.fillRect(0, 0, W, 200);
      const g = ctx.createLinearGradient(0, 0, W, 0); g.addColorStop(0, 'rgba(200,164,77,.2)'); g.addColorStop(.5, 'rgba(230,206,148,1)'); g.addColorStop(1, 'rgba(200,164,77,.2)'); ctx.fillStyle = g; ctx.fillRect(0, BH, W, 4);
      if (logo) { if (custom) { ctx.fillStyle = '#FFFFFF'; ctx.beginPath(); ctx.roundRect(M, 40, 156, 156, 18); ctx.fill(); const k = Math.min(132 / logo.width, 132 / logo.height); ctx.drawImage(logo, M + 78 - logo.width * k / 2, 118 - logo.height * k / 2, logo.width * k, logo.height * k); } else { ctx.save(); ctx.beginPath(); ctx.roundRect(M, 40, 156, 156, 26); ctx.clip(); ctx.drawImage(logo, M, 40, 156, 156); ctx.restore(); } }
      ctx.fillStyle = C.goldL; ctx.font = '400 54px Marcellus'; ctx.fillText(ust.biuro || 'Biuro nieruchomości', M + 196, 112);
      ctx.fillStyle = C.bone; ctx.font = '400 26px Archivo'; ctx.fillText(ust.haslo || '', M + 196, 158);
      ctx.textAlign = 'right'; ctx.fillStyle = C.bone; ctx.font = '400 24px Archivo'; const dat = t => new Date(t).toLocaleDateString('pl-PL', { day: 'numeric', month: 'long', year: 'numeric' }); ctx.fillText(dat(opts.docNo ? Date.now() : e.ts), W - M, 112); if (opts.docNo) { ctx.font = '400 22px Archivo'; ctx.fillText('Dokument ' + opts.docNo, W - M, 150); ctx.fillText('Analiza' + (opts.docWid ? ' nr ' + opts.docWid.slice(-6).toUpperCase() : '') + ' z ' + dat(e.ts), W - M, 182); } ctx.textAlign = 'left';
      ctx.textAlign = 'left'; ctx.fillStyle = '#FFFFFF'; ctx.font = '400 46px Marcellus'; ctx.fillText(docTitle, M, 272); ctx.fillStyle = C.goldL; ctx.font = '400 24px Archivo'; ctx.fillText(docSub, M, 314);
      y = 412;
    } else { ctx.fillStyle = C.gold; ctx.fillRect(0, 0, W, 10); y = 110; }
  };
  const text = (t, size, color, weight = 400, font = 'Archivo', lh = 1.4, maxW = W - 2 * M) => {
    ctx.font = `${weight} ${size}px ${font}`; ctx.fillStyle = color;
    for (const ln of wrap(ctx, t, maxW)) { ctx.fillText(ln, M, y); y += size * lh; }
  };
  const hd = t => { text(t, 34, C.ink, 400, 'Marcellus'); ctx.fillStyle = C.gold; ctx.fillRect(M, y - 26, 56, 3); y += 2; };
  const footer = n => {
    ctx.font = '400 21px Archivo'; ctx.fillStyle = C.ink2; ctx.textAlign = 'center'; ctx.fillText('Materiał informacyjny pośrednika. Nie jest wyceną nieruchomości.', W / 2, H - 34); ctx.textAlign = 'left';
    ctx.fillStyle = C.line; ctx.fillRect(M, H - 118, W - 2 * M, 2);
    ctx.font = '400 22px Archivo'; ctx.fillStyle = C.ink2;
    const who = [ust.agent ? 'Sporządził: ' + ust.agent : '', ust.biuro, ust.tel, ust.email, ust.www].filter(Boolean).join('  ·  ');
    ctx.fillText(who, M, H - 70); ctx.textAlign = 'right'; ctx.fillText(`Strona ${n}/${pages.length}`, W - M, H - 70); ctx.textAlign = 'left';
  };

  const ensure = h => { if (H - 190 - y < h) { footer(pages.length); newPage(false); } };
  const adres = [s.ulica, s.nr].filter(Boolean).join(' ') || s.dzielnica || '';
  // Raport dla klienta (od 1.31.0): wyłącznie dane nieruchomości i jedna kwota — średnia cen podobnych nieruchomości w okolicy.
  // Bez metody, źródeł, porównań, pewności i przedziału (to warsztat pośrednika w aplikacji). Bez słów „wycena”, „wartość rynkowa” ani słów o poradach (test/raport.cjs to pilnuje).
  // Dodatki na życzenie: najbliższe okolice (odległości) i ceny podobnych nieruchomości w czasie (wykres).
  const kat = s.kat || 'mieszkanie', fl = kat === 'mieszkanie', KN = ({ mieszkanie: 'mieszkania', dom: 'domy', dzialka: 'działki', lokal: 'lokale użytkowe', garaz: 'garaże', obiekt: 'obiekty' })[kat] || 'nieruchomości', KG = ({ mieszkanie: 'mieszkań', dom: 'domów', dzialka: 'działek', lokal: 'lokali użytkowych', garaz: 'garaży', obiekt: 'obiektów' })[kat] || 'nieruchomości';
  docTitle = sale ? 'Analiza cen podobnych nieruchomości' : 'Analiza czynszów podobnych nieruchomości';
  docSub = [adres, s.miasto || '', String(s.m2).replace('.', ',') + ' m²'].filter(Boolean).join(' · ');
  newPage(true);
  // dane nieruchomości
  const lok = [s.ulica, s.nr].filter(Boolean).join(' ') || s.dzielnica || '';
  const stdTxt = ({ remont: 'do remontu', dobry: 'dobry', wysoki: 'wysoki' })[s.standard];
  const m2Lbl = kat === 'dzialka' ? 'Powierzchnia działki' : kat === 'dom' ? 'Powierzchnia użytkowa budynku' : 'Powierzchnia';
  const podLbl = { dzialka: 'Przeznaczenie wg planu', lokal: 'Funkcja lokalu', obiekt: 'Rodzaj obiektu' }[kat];
  const rows = [...(fl ? [] : [['Rodzaj nieruchomości', KAT[kat].n]]), ['Lokalizacja', [lok, s.miasto].filter(Boolean).join(', ') || '—'], [m2Lbl, String(s.m2).replace('.', ',') + ' m²'],
    ...(kat === 'dom' && s.dzm2 ? [['Powierzchnia działki', String(s.dzm2).replace('.', ',') + ' m²']] : []),
    ...(fl ? [['Liczba pokoi', String(s.pokoje)], ['Piętro', s.pietro == null ? '—' : s.pietro === 0 ? 'parter' : String(s.pietro)]] : []),
    ...(podLbl && s.pod ? [[podLbl, POD_TXT[s.pod] || s.pod]] : []),
    ...(['mieszkanie', 'dom', 'obiekt'].includes(kat) && s.rok ? [['Rok budowy', String(s.rok)]] : []),
    ...(stdTxt && kat !== 'garaz' && kat !== 'dzialka' ? [['Standard', stdTxt]] : []),
    ...(sale && s.rynek && ['mieszkanie', 'dom', 'obiekt', 'lokal'].includes(kat) ? [['Rynek', ({ wtorny: 'wtórny', pierwotny: 'pierwotny' })[s.rynek] || s.rynek]] : []),
    ...(!sale && s.meble ? [['Wyposażenie', ({ tak: 'umeblowane', nie: 'bez mebli' })[s.meble]]] : []),
    ...(!sale && s.parking ? [['Parking / garaż', ({ brak: 'brak', wliczony: 'w cenie czynszu', osobno: 'płatny osobno' })[s.parking]]] : [])];
  hd('Nieruchomość'); y += 10;
  const cw = (W - 2 * M) / 2;
  rows.forEach((rw, i) => { const x = M + (i % 2) * cw, yy = y + Math.floor(i / 2) * 70; ctx.font = '400 21px Archivo'; ctx.fillStyle = C.ink2; ctx.fillText(rw[0].toUpperCase(), x, yy); ctx.font = '700 30px Archivo'; ctx.fillStyle = C.ink; ctx.fillText(rw[1], x, yy + 38); });
  y += Math.ceil(rows.length / 2) * 70 + 24;
  // kwota
  const kw = round(srodekR(r), step), bx = M, bw = W - 2 * M, bh = 250; ctx.fillStyle = C.onyx; ctx.strokeStyle = C.gold; ctx.lineWidth = 3; ctx.beginPath(); ctx.roundRect(bx, y, bw, bh, 26); ctx.fill(); ctx.stroke();
  ctx.fillStyle = C.gold; ctx.font = '700 22px Archivo'; ctx.textAlign = 'center'; ctx.fillText(sale ? 'ŚREDNIA CENA PODOBNYCH NIERUCHOMOŚCI W OKOLICY' : 'ŚREDNI CZYNSZ NAJMU PODOBNYCH NIERUCHOMOŚCI W OKOLICY', W / 2, y + 60);
  ctx.fillStyle = C.goldL; ctx.font = '400 96px Marcellus'; ctx.fillText(`${money(kw)} zł`, W / 2, y + 160);
  ctx.fillStyle = '#C9C5BA'; ctx.font = '400 26px Archivo'; ctx.fillText(sale ? `ok. ${money(round(kw / s.m2, 10))} zł za m²` : `miesięcznie · ok. ${plN(kw / s.m2)} zł za m²`, W / 2, y + 210); ctx.textAlign = 'left'; y += bh + 44;
  text(sale ? `Kwota to średnia z cen, za które sprzedawano w okolicy ${KN} podobne do tej nieruchomości pod względem położenia, wielkości i rodzaju.`
    : `Kwota to średnia z czynszów najmu podobnych nieruchomości w okolicy, o zbliżonej wielkości, położeniu i rodzaju.`, 25, C.ink2); y += 8;
  if (!sale && r.adminTotal) { text(`Czynsz administracyjny w podobnych mieszkaniach wynosi zwykle ok. ${money(round(r.adminTotal, 10))} zł miesięcznie i jest płatny dodatkowo.`, 25, C.ink2); y += 8; }
  if (!sale && s.parking === 'osobno') {
    const sr = r.parking && r.parking.ok ? `średnio ok. ${money(round(r.parking.mid, 10))} zł miesięcznie` : '';
    text(s.parkingKwota ? `Miejsce parkingowe lub garaż za dopłatą: ${money(s.parkingKwota)} zł miesięcznie${sr ? ` (w okolicy ${sr})` : ''}.` : sr ? `Miejsce parkingowe lub garaż płatne osobno: ${sr}.` : 'Miejsce parkingowe lub garaż płatne osobno, poza podanym czynszem.', 25, C.ink2); y += 8;
  }
  y += 18;
  // dodatek: najbliższe okolice
  if (opts.okolica && opts.okolica.length) {
    const ok = opts.okolica, RH = 76; ensure(130 + Math.ceil(ok.length / 2) * RH + 120); hd('Najbliższe okolice'); y += 6; const cw2 = (W - 2 * M) / 2;
    ok.forEach((o, i) => { const x = M + (i % 2) * cw2, yy = y + Math.floor(i / 2) * RH; ctx.font = '400 21px Archivo'; ctx.fillStyle = C.ink2; ctx.fillText(o.label.toUpperCase(), x, yy); ctx.font = '700 28px Archivo'; ctx.fillStyle = C.ink; ctx.fillText(o.txtR, x, yy + 32); }); y += Math.ceil(ok.length / 2) * RH + 10;
    if (opts.okolicaOpis) { ensure(90); text(opts.okolicaOpis, 24, C.ink); y += 10; }
    text('Odległość w linii prostej od budynku. Mapa: © współtwórcy OpenStreetMap.', 20, C.ink2, 400, 'Archivo', 1.38); y += 22;   // podpis wymagany licencją danych mapy
  }
  // dodatek: ceny podobnych nieruchomości w czasie
  const T = opts.market && opts.market.trend;
  if (T && T.ok) {
    ensure(700); hd('Ceny podobnych nieruchomości w czasie'); y += 6;
    text(opts.market.trendLabel || '', 23, C.ink2); y += 8;
    lineChartCv(ctx, T.points, M, y, W - 2 * M, 380); y += 410;
    text(`Linia: średnia cena za m² sprzedanych ${KG} o podobnej wielkości w kolejnych ${T.step === 12 ? 'latach' : T.step === 6 ? 'półroczach' : 'kwartałach'}; jasne pasmo: typowe ceny.${T.yoy ? ` Zmiana w ostatnim roku: ${T.yoy.pct >= 0 ? '+' : '−'}${plN(Math.abs(T.yoy.pct))}%.` : ''}`, 22, C.ink2, 400, 'Archivo', 1.38); y += 22;
  }
  footer(pages.length);
  pages.forEach((p, i) => { const c2 = p.getContext('2d'); c2.fillStyle = C.paper; c2.fillRect(W - M - 260, H - 100, 260, 40); if (paper) c2.drawImage(paper, (W - M - 260) * paper.width / W, (H - 100) * paper.height / H, 260 * paper.width / W, 40 * paper.height / H, W - M - 260, H - 100, 260, 40); c2.fillStyle = C.ink2; c2.font = '400 22px Archivo'; c2.textAlign = 'right'; c2.fillText(`Strona ${i + 1}/${pages.length}`, W - M, H - 70); c2.textAlign = 'left'; });
  return pages;
}

// Minimalny zapis PDF: jedna strona A4 = jeden obraz JPEG.
export function makePdf(canvases) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const push = d => { const b = typeof d === 'string' ? enc.encode(d) : d; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; push(`${n} 0 obj\n`); push(body); push('\nendobj\n'); };
  const n = canvases.length, pw = 595.28, ph = 841.89;
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n');
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${n} /Kids [${canvases.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  canvases.forEach((cv, i) => {
    const b64 = cv.toDataURL('image/jpeg', .92).split(',')[1], bin = atob(b64), jpg = new Uint8Array(bin.length); for (let k = 0; k < bin.length; k++) jpg[k] = bin.charCodeAt(k);
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, content = `q ${pw} 0 0 ${ph} 0 0 cm /Im0 Do Q`;
    obj(pg, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`);
    offs[im] = len; push(`${im} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${cv.width} /Height ${cv.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpg.length} >>\nstream\n`); push(jpg); push('\nendstream\nendobj\n');
    obj(ct, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  const total = 3 + n * 3, xref = len; push(`xref\n0 ${total}\n0000000000 65535 f \n`);
  for (let i = 1; i < total; i++) push(String(offs[i]).padStart(10, '0') + ' 00000 n \n');
  push(`trailer\n<< /Size ${total} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
