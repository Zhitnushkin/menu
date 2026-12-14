/* Меню — движок листа: раскладка A4, превью (canvas), PDF (jsPDF), Word (.docx через JSZip).
   Размеры в миллиметрах, шрифты в пунктах. Стиль из «шаблон 3.0»: Montserrat, текст #1F1F1F,
   бордовая линия над заголовком #56152F, золотые подписи разделов и линия #A8834A, серая курсивная подпись. */
(function (g) {
  'use strict';
  const PT = 25.4 / 72;
  const ASC = 0.968, DSC = 0.251;       // метрики Montserrat
  const PAL = {
    classic: { ink: '#1F1F1F', accent: '#A8834A', rule: '#56152F', foot: '#737373' },
    bw:      { ink: '#000000', accent: '#000000', rule: '#000000', foot: '#000000' }
  };
  const STYLES = { classic: { name: 'Классика' }, bw: { name: 'Ч/Б печать' } };
  const PAGE = { pw: 210, ph: 297, mx: 20, mt: 16, mb: 16 };
  const FMAX = 18, FMIN = 6;

  /* ---------- блоки листа (размеры в пт) ---------- */
  // doc: {title, sections:[{label, items:[]}], footer, italicItems, topRule}
  function blocks(doc, F, P, center, S) {
    S = S || {};
    const T = F * 1.7, Lb = Math.max(6, F * 0.92), Ft = F * 0.95;
    const short = S.center || S.frame, tc = center || S.centerTitle;
    const B = [];
    if (doc.topRule && !S.frame) B.push({ type: 'rule', color: P.rule, th: 0.5, w: short ? 26 : 0, before: 0, after: T * 0.5 });
    B.push({ type: 'text', role: 'title', text: doc.title || ' ', pt: T, st: 'b', color: P.ink, lh: 1.25, before: 0, center: tc });
    B.push({ type: 'rule', color: P.accent, th: 0.35, w: short ? 60 : 0, double: !!S.center, before: T * 0.3, after: F * 1.5 });
    let first = true;
    doc.sections.forEach(s => {
      if (!s.items.length) return;
      if (s.label) B.push({ type: 'text', role: 'label', text: S.center ? '—  ' + s.label.replace(/:\s*$/, '').toUpperCase() + '  —' : s.label, pt: Lb, st: 'b', color: P.accent, lh: 1.3, before: first ? 0 : F * 1.35, center });
      s.items.forEach((t, j) => B.push({ type: 'item', text: t, pt: F, st: doc.italicItems ? 'i' : 'r', color: P.ink, lh: 1.32, before: j || s.label ? F * 0.42 : (first ? 0 : F * 1.35), center }));
      first = false;
    });
    if (doc.footer) B.push({ type: 'text', role: 'footer', text: doc.footer, pt: Ft, st: 'i', color: P.foot, lh: 1.3, before: F * 2.2, center: true });
    return B;
  }

  // перенос по словам; слишком длинное слово режется по буквам
  function wrap(text, st, pt, width, measure) {
    const words = String(text).split(/\s+/).filter(Boolean);
    const out = []; let cur = '';
    for (let w of words) {
      const t = cur ? cur + ' ' + w : w;
      if (measure(t, st, pt) <= width) { cur = t; continue; }
      if (cur) out.push(cur);
      cur = '';
      while (measure(w, st, pt) > width && w.length > 1) {
        let k = w.length - 1; while (k > 1 && measure(w.slice(0, k), st, pt) > width) k--;
        out.push(w.slice(0, k)); w = w.slice(k);
      }
      cur = w;
    }
    if (cur || !out.length) out.push(cur);
    return out;
  }

  // стили раскладки (цвета задаёт тема: Классика или Ч/Б)
  const LAYOUTS = {
    classic: { name: 'Классика' },
    elegant: { name: 'Ресторан', center: true },
    frame:   { name: 'Рамка', frame: true, centerTitle: true },
    // запасные варианты, которые пользователь не выбрал (14.12.2026): band «Плашка», cards «Карточки», cols «Две колонки»
  };
  // opt: {align:'left'|'center', logoPos:'left'|'center'|'right', scale, theme, style}
  // logos: [{w,h,s}]; measure(text, st:'r'|'b'|'i', pt) -> мм
  function layout(doc, logos, measure, opt) {
    opt = opt || {};
    const P = Object.assign({}, PAL[opt.theme] || PAL.classic);
    const S = LAYOUTS[opt.style] || LAYOUTS.classic;
    const bw = opt.theme === 'bw';
    P.card = bw ? '#FFFFFF' : '#F6F0E6'; P.band = bw ? '#000000' : P.rule;
    const { pw, ph } = PAGE;
    const mx = S.frame ? 24 : PAGE.mx, mt = S.frame ? 22 : PAGE.mt, mb = S.frame ? 22 : PAGE.mb;
    const cw = pw - 2 * mx, ch = ph - mt - mb;
    const center = !!S.center || opt.align === 'center';
    logos = (logos || []).filter(l => l && l.w && l.h).slice(0, 3);

    // логотипы: в ряд, одной высоты; у шаблона логотип справа сверху
    let logoW = 0, logoH = 0, lw = [];
    const LGAP = 8;
    if (logos.length) {
      const base = 17;
      lw = logos.map(l => { const s = Math.max(0.4, Math.min(2.5, +l.s || 1)); let w = Math.min(70 * s, base * s * l.w / l.h, 50 * l.w / l.h); return { w, h: w * l.h / l.w }; });
      let tot = lw.reduce((a, b) => a + b.w, 0) + LGAP * (lw.length - 1);
      if (tot > cw) { const k = (cw - LGAP * (lw.length - 1)) / (tot - LGAP * (lw.length - 1)); lw = lw.map(d => ({ w: d.w * k, h: d.h * k })); tot = cw; }
      logoW = tot; logoH = Math.max.apply(null, lw.map(d => d.h));
    }
    const logoAfter = logoH ? 6 : 0;
    const L = (x, y, h, align, t, pt, st, color) => ({ type: 'line', x, y, h, align, runs: [{ t, pt, st, color }] });

    function flow(F) {
      const T = F * 1.7, Lb = Math.max(6, F * 0.92), Ft = F * 0.95;
      const items = [], deco = [];
      if (S.frame) {
        deco.push({ x: 9, y: 9, w: pw - 18, h: ph - 18, stroke: P.accent, lw: 0.9 });
        deco.push({ x: 12, y: 12, w: pw - 24, h: ph - 24, stroke: P.accent, lw: 0.3 });
      }
      let y = mt + logoH + logoAfter;
      const tc = center || S.centerTitle, th = T * 1.25 * PT;
      // шапка
      if (S.band) {
        const pad = T * 0.5 * PT, h = th + 2 * pad;
        deco.push({ x: mx, y, w: cw, h, fill: P.band, r: 2 });
        items.push(L(tc ? pw / 2 : mx + 7, y + pad, th, tc ? 'center' : 'left', doc.title || ' ', T, 'b', '#FFFFFF'));
        y += h + F * 1.7 * PT;
      } else {
        const short = S.center || S.frame;
        if (doc.topRule && !S.frame) { const w = short ? 26 : cw; deco.push({ x: short ? (pw - w) / 2 : mx, y, w, h: 0.5, fill: P.rule }); y += 0.5 + T * 0.5 * PT; }
        items.push(L(tc ? pw / 2 : mx, y, th, tc ? 'center' : 'left', doc.title || ' ', T, 'b', P.ink)); y += th + T * 0.3 * PT;
        const w = short ? 60 : cw;
        deco.push({ x: short || (tc && S.cols) ? (pw - w) / 2 : mx, y, w, h: 0.35, fill: P.accent });
        if (S.center) deco.push({ x: (pw - w) / 2, y: y + 1.1, w, h: 0.2, fill: P.accent });
        y += 0.35 + F * 1.5 * PT;
      }
      // разделы
      const pad = S.cards ? 4.5 : 0, cg = 10;
      const colW = S.cols ? (cw - cg) / 2 : cw;
      const ind = F * 2.1 * PT, bulletCol = S.band || S.cards ? P.accent : null;
      const secs = doc.sections.filter(s => s.items.length).map((s, si) => {
        const w = colW - 2 * pad, its = []; let yy = 0;
        if (s.label) {
          const txt = S.center ? '—  ' + s.label.replace(/:\s*$/, '').toUpperCase() + '  —' : s.label;
          const h = Lb * 1.3 * PT; its.push(L(center ? w / 2 : 0, yy, h, center ? 'center' : 'left', txt, Lb, 'b', P.accent)); yy += h;
          if (S.band) { const lw0 = Math.min(w, measure(txt, 'b', Lb)); its.push({ type: 'rule', x: center ? (w - lw0) / 2 : 0, y: yy + 0.3, w: lw0, h: 0.3, fill: P.accent }); yy += 0.9; }
        }
        const st = doc.italicItems ? 'i' : 'r', h = F * 1.32 * PT;
        s.items.forEach((t, j) => {
          if (j || s.label) yy += F * 0.42 * PT;
          const lines = wrap(t, st, F, w - (center ? w * 0.04 : ind), measure);
          lines.forEach((tx, k) => {
            if (!center && k === 0) its.push(L(0, yy, h, 'left', '•', F * 1.45, 'r', bulletCol || P.ink));
            its.push(L(center ? w / 2 : ind, yy, h, center ? 'center' : 'left', tx, F, st, P.ink));
            yy += h;
          });
        });
        return { its, h: yy + 2 * pad };
      });
      const gap = (S.cards ? F * 0.9 : F * 1.35) * PT;
      let cols = [secs];
      if (S.cols && secs.length > 1) {
        let best = 1, bestH = Infinity;
        for (let k = 1; k < secs.length; k++) {
          const a = secs.slice(0, k).reduce((s, b) => s + b.h, 0) + gap * (k - 1), b = secs.slice(k).reduce((s, x) => s + x.h, 0) + gap * (secs.length - k - 1);
          if (Math.max(a, b) < bestH) { bestH = Math.max(a, b); best = k; }
        }
        cols = [secs.slice(0, best), secs.slice(best)];
      }
      let maxY = y;
      cols.forEach((col, ci) => {
        let yy = y; const x0 = mx + ci * (colW + cg);
        col.forEach((b, bi) => {
          if (bi) yy += gap;
          if (S.cards) deco.push(bw ? { x: x0, y: yy, w: colW, h: b.h, r: 3, stroke: '#000000', lw: 0.35 } : { x: x0, y: yy, w: colW, h: b.h, r: 3, fill: P.card });
          b.its.forEach(it => { if (it.type === 'rule') deco.push({ x: x0 + pad + it.x, y: yy + pad + it.y, w: it.w, h: it.h, fill: it.fill }); else items.push(Object.assign({}, it, { x: x0 + pad + it.x, y: yy + pad + it.y })); });
          yy += b.h;
        });
        maxY = Math.max(maxY, yy);
      });
      if (cols.length > 1) deco.push({ x: mx + colW + cg / 2 - 0.15, y: y + 1, w: 0.3, h: maxY - y - 2, fill: P.accent });
      y = maxY;
      if (doc.footer) { y += F * 2.2 * PT; const h = Ft * 1.3 * PT; items.push(L(pw / 2, y, h, 'center', doc.footer, Ft, 'i', P.foot)); y += h; }
      return { items, deco, H: y - mt, ind, B: blocks(doc, F, P, center, S) };
    }
    let lo = FMIN, hi = FMAX, fit = FMIN;
    if (flow(FMAX).H <= ch - 3) fit = FMAX;
    else for (let i = 0; i < 18; i++) { const m = (lo + hi) / 2; if (flow(m).H <= ch - 3) { fit = m; lo = m; } else hi = m; }
    fit = Math.floor(fit * 4) / 4;
    const F = Math.max(FMIN, Math.round(fit * (opt.scale || 1) * 4) / 4);
    const r = flow(F);
    const pos = opt.logoPos || 'right';
    let x = pos === 'left' ? mx : pos === 'center' ? (pw - logoW) / 2 : mx + cw - logoW;
    lw.forEach((d, i) => { r.items.unshift({ type: 'logo', i, x, y: mt + (logoH - d.h) / 2, w: d.w, h: d.h }); x += d.w + LGAP; });
    return { pw, ph, mx, mt, mb, cw, F, fitF: fit, overflow: r.H > ch + 0.5, items: r.items, deco: r.deco, blocks: r.B, ind: r.ind, logoW, logoH, logoAfter, LGAP, logoPos: pos, pal: P, center, style: opt.style || 'classic' };
  }

  function rr(c, d, s) {
    const r = Math.min(d.r || 0, d.w / 2, d.h / 2) * s, x = d.x * s, y = d.y * s, w = d.w * s, h = d.h * s;
    c.beginPath();
    if (!r) c.rect(x, y, w, h);
    else { c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  }
  function drawDeco(c, model, s) {
    for (const d of model.deco) {
      if (d.stroke) { rr(c, d, s); c.strokeStyle = d.stroke; c.lineWidth = Math.max(1, d.lw * s); c.stroke(); continue; }
      if (d.r) { rr(c, d, s); c.fillStyle = d.fill; c.fill(); }
      else { c.fillStyle = d.fill; c.fillRect(d.x * s, d.y * s, d.w * s, Math.max(1, d.h * s)); }
    }
  }

  /* ---------- canvas ---------- */
  const FAM = 'MN Montserrat';
  const cssFont = (st, px) => (st === 'b' ? '700 ' : st === 'i' ? 'italic 400 ' : '400 ') + px + 'px "' + FAM + '"';
  function baseOf(it) { const m = Math.max.apply(null, it.runs.map(r => r.pt)) * PT; return it.y + (it.h - (ASC + DSC) * m) / 2 + ASC * m; }
  function paint(c, model, logoImgs, s) {
    c.fillStyle = '#fff'; c.fillRect(0, 0, model.pw * s, model.ph * s);
    drawDeco(c, model, s);
    c.textBaseline = 'alphabetic';
    for (const it of model.items) {
      if (it.type === 'logo' && logoImgs[it.i]) { c.imageSmoothingQuality = 'high'; c.drawImage(logoImgs[it.i], it.x * s, it.y * s, it.w * s, it.h * s); }
      if (it.type === 'line') {
        const ws = it.runs.map(r => { c.font = cssFont(r.st, r.pt * PT * s); return c.measureText(r.t).width; });
        let x = it.align === 'center' ? it.x * s - ws.reduce((a, b) => a + b, 0) / 2 : it.x * s;
        const b = baseOf(it) * s;
        it.runs.forEach((r, i) => { c.font = cssFont(r.st, r.pt * PT * s); c.fillStyle = r.color; c.fillText(r.t, x, b); x += ws[i]; });
      }
    }
  }
  function drawCanvas(cv, model, logoImgs, s) {
    cv.width = Math.round(model.pw * s); cv.height = Math.round(model.ph * s);
    paint(cv.getContext('2d'), model, logoImgs, s);
  }

  /* ---------- лист с несколькими меню (2 × A5, 4 × A6) ---------- */
  // sheet: {L, pw, ph, parts:[{m, img, logos, x, y, k}], cuts:[{x1,y1,x2,y2}]}; меню A4 уменьшается в k раз
  function makeSheet(n, models) {
    if (n === 2) return { L: true, pw: 297, ph: 210, parts: [0, 1].map(i => Object.assign({ x: i * 148.5, y: 0, k: Math.SQRT1_2 }, models[i % models.length])), cuts: [{ x1: 148.5, y1: 0, x2: 148.5, y2: 210 }] };
    if (n === 4) return { L: false, pw: 210, ph: 297, parts: [0, 1, 2, 3].map(i => Object.assign({ x: (i % 2) * 105, y: Math.floor(i / 2) * 148.5, k: 0.5 }, models[i % models.length])), cuts: [{ x1: 105, y1: 0, x2: 105, y2: 297 }, { x1: 0, y1: 148.5, x2: 210, y2: 148.5 }] };
    return { L: false, pw: 210, ph: 297, parts: [Object.assign({ x: 0, y: 0, k: 1 }, models[0])], cuts: [] };
  }
  function drawSheet(cv, sh, s) {
    cv.width = Math.round(sh.pw * s); cv.height = Math.round(sh.ph * s);
    const c = cv.getContext('2d');
    c.fillStyle = '#fff'; c.fillRect(0, 0, cv.width, cv.height);
    for (const p of sh.parts) { c.save(); c.translate(p.x * s, p.y * s); paint(c, p.m, p.img || [], s * p.k); c.restore(); }
    c.save(); c.setLineDash([3 * s, 2 * s]); c.strokeStyle = '#9A9A9A'; c.lineWidth = Math.max(1, 0.3 * s);
    for (const l of sh.cuts) { c.beginPath(); c.moveTo(l.x1 * s, l.y1 * s); c.lineTo(l.x2 * s, l.y2 * s); c.stroke(); }
    c.restore();
  }

  /* ---------- PDF ---------- */
  const fs = st => st === 'b' ? 'bold' : st === 'i' ? 'italic' : 'normal';
  function pdfModel(doc, model, logos, ox, oy, k) {
    const X = v => ox + v * k, Y = v => oy + v * k;
    for (const d of model.deco) {
      if (d.stroke) { doc.setDrawColor(d.stroke); doc.setLineWidth(d.lw * k); if (d.r) doc.roundedRect(X(d.x), Y(d.y), d.w * k, d.h * k, d.r * k, d.r * k, 'S'); else doc.rect(X(d.x), Y(d.y), d.w * k, d.h * k, 'S'); continue; }
      doc.setFillColor(d.fill); if (d.r) { const r = Math.min(d.r, d.h / 2) * k; doc.roundedRect(X(d.x), Y(d.y), d.w * k, d.h * k, r, r, 'F'); } else doc.rect(X(d.x), Y(d.y), d.w * k, d.h * k, 'F');
    }
    for (const it of model.items) {
      if (it.type === 'logo' && logos[it.i]) doc.addImage(logos[it.i].dataUrl, logos[it.i].fmt, X(it.x), Y(it.y), it.w * k, it.h * k, logos[it.i].alias || ('logo' + it.i), 'SLOW');
      if (it.type === 'line') {
        const ws = it.runs.map(r => { doc.setFont('Montserrat', fs(r.st)); doc.setFontSize(r.pt * k); return doc.getTextWidth(r.t); });
        let x = it.align === 'center' ? X(it.x) - ws.reduce((a, b) => a + b, 0) / 2 : X(it.x);
        const b = Y(baseOf(it));
        it.runs.forEach((r, i) => { doc.setFont('Montserrat', fs(r.st)); doc.setFontSize(r.pt * k); doc.setTextColor(r.color); doc.text(r.t, x, b); x += ws[i]; });
      }
    }
  }
  // fonts: {regular, bold, italic} в base64; sheets: см. makeSheet (части с logos: [{dataUrl, fmt, alias}])
  function buildPdfSheets(sheets, fonts, title) {
    const { jsPDF } = g.jspdf;
    const doc = new jsPDF({ orientation: sheets[0].L ? 'landscape' : 'portrait', unit: 'mm', format: 'a4', compress: true });
    doc.addFileToVFS('Montserrat-Regular.ttf', fonts.regular); doc.addFont('Montserrat-Regular.ttf', 'Montserrat', 'normal');
    doc.addFileToVFS('Montserrat-Bold.ttf', fonts.bold); doc.addFont('Montserrat-Bold.ttf', 'Montserrat', 'bold');
    doc.addFileToVFS('Montserrat-Italic.ttf', fonts.italic); doc.addFont('Montserrat-Italic.ttf', 'Montserrat', 'italic');
    doc.setProperties({ title: title || 'Меню', creator: 'Меню' });
    sheets.forEach((sh, i) => {
      if (i) doc.addPage('a4', sh.L ? 'landscape' : 'portrait');
      for (const p of sh.parts) pdfModel(doc, p.m, p.logos || [], p.x, p.y, p.k);
      if (sh.cuts.length) {
        doc.setDrawColor('#9A9A9A'); doc.setLineWidth(0.3); doc.setLineDashPattern([3, 2], 0);
        for (const l of sh.cuts) doc.line(l.x1, l.y1, l.x2, l.y2);
        doc.setLineDashPattern([], 0);
      }
    });
    return doc.output('blob');
  }
  function buildPdf(model, fonts, logos, title) { return buildPdfSheets([makeSheet(1, [{ m: model, logos }])], fonts, title); }

  /* ---------- Word (.docx) ---------- */
  const xe = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  const tw = mm => Math.round(mm / 25.4 * 1440);
  const emu = mm => Math.round(mm * 36000);
  const tp = pt => Math.round(pt * 20);
  const FONT_KEYS = { r: '{6E1B8B5A-2C4D-4E8F-9A10-3B5C7D9E1F20}', b: '{A7C3E5F1-9B2D-4C6E-8F01-2D4B6A8C0E13}', i: '{3C5E7A91-4B6D-4F80-A2C4-6E8A0C2E4F57}' };
  function obfuscate(bytes, guid) {
    const hex = guid.replace(/[{}-]/g, ''); const key = [];
    for (let i = 0; i < 16; i++) key.push(parseInt(hex.substr(i * 2, 2), 16));
    key.reverse();
    const out = new Uint8Array(bytes); for (let i = 0; i < 32; i++) out[i] ^= key[i % 16];
    return out;
  }
  function rPr(st, pt, color) {
    return '<w:rPr><w:rFonts w:ascii="Montserrat" w:hAnsi="Montserrat" w:eastAsia="Montserrat" w:cs="Montserrat"/>' + (st === 'b' ? '<w:b/><w:bCs/>' : st === 'i' ? '<w:i/><w:iCs/>' : '') +
      '<w:color w:val="' + color.slice(1) + '"/><w:sz w:val="' + Math.round(pt * 2) + '"/><w:szCs w:val="' + Math.round(pt * 2) + '"/></w:rPr>';
  }
  const run = (t, st, pt, color) => '<w:r>' + rPr(st, pt, color) + '<w:t xml:space="preserve">' + xe(t) + '</w:t></w:r>';
  let picId = 1;
  function drawing(rid, wMm, hMm, name) {
    const id = picId++;
    return '<w:r><w:rPr><w:noProof/><w:sz w:val="2"/></w:rPr><w:drawing><wp:inline distT="0" distB="0" distL="0" distR="0"><wp:extent cx="' + emu(wMm) + '" cy="' + emu(hMm) + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/>' +
      '<wp:docPr id="' + id + '" name="' + xe(name) + '"/><wp:cNvGraphicFramePr><a:graphicFrameLocks xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" noChangeAspect="1"/></wp:cNvGraphicFramePr>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="' + xe(name) + '"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + emu(wMm) + '" cy="' + emu(hMm) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>';
  }
  function anchorBg(rid, wMm, hMm) {
    const id = picId++;
    return '<w:r><w:rPr><w:noProof/><w:sz w:val="2"/></w:rPr><w:drawing><wp:anchor distT="0" distB="0" distL="0" distR="0" simplePos="0" relativeHeight="0" behindDoc="1" locked="1" layoutInCell="1" allowOverlap="1"><wp:simplePos x="0" y="0"/>' +
      '<wp:positionH relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionH><wp:positionV relativeFrom="page"><wp:posOffset>0</wp:posOffset></wp:positionV>' +
      '<wp:extent cx="' + emu(wMm) + '" cy="' + emu(hMm) + '"/><wp:effectExtent l="0" t="0" r="0" b="0"/><wp:wrapNone/><wp:docPr id="' + id + '" name="Рамка"/><wp:cNvGraphicFramePr/>' +
      '<a:graphic xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main"><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic xmlns:pic="http://schemas.openxmlformats.org/drawingml/2006/picture">' +
      '<pic:nvPicPr><pic:cNvPr id="' + id + '" name="Рамка"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="' + rid + '"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill>' +
      '<pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="' + emu(wMm) + '" cy="' + emu(hMm) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:anchor></w:drawing></w:r>';
  }
  const JC = { left: 'left', center: 'center', right: 'right' };
  // fontsBytes: {regular, bold, italic: Uint8Array}; logos: [{bytes, ext}]
  async function buildDocx(model, fontsBytes, logos, title) {
    picId = 1;
    const zip = new g.JSZip();
    const rels = [], media = [];
    let rn = 10;
    const addImg = (bytes, ext) => { const rid = 'rId' + (rn++); const fn = 'image' + (media.length + 1) + '.' + ext; media.push({ fn, bytes }); rels.push('<Relationship Id="' + rid + '" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/' + fn + '"/>'); return rid; };
    let body = '';
    const strokes = model.deco.filter(d => d.stroke);
    if (strokes.length) {
      // рамка листа — одной картинкой за текстом, точно как в превью
      const cv = document.createElement('canvas'), sc = 8;
      cv.width = Math.round(model.pw * sc); cv.height = Math.round(model.ph * sc);
      drawDeco(cv.getContext('2d'), { deco: strokes }, sc);
      const png = new Uint8Array(await (await new Promise(r => cv.toBlob(r, 'image/png'))).arrayBuffer());
      body += '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="12" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>' + anchorBg(addImg(png, 'png'), model.pw, model.ph) + '</w:p>';
    }
    const lg = model.items.filter(x => x.type === 'logo').sort((a, b) => a.i - b.i);
    const jc = JC[model.logoPos] || 'right';
    if (lg.length === 1) {
      const rid = addImg(logos[0].bytes, logos[0].ext);
      body += '<w:p><w:pPr><w:spacing w:before="0" w:after="' + tw(model.logoAfter) + '" w:line="240" w:lineRule="auto"/><w:jc w:val="' + jc + '"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>' + drawing(rid, lg[0].w, lg[0].h, 'Логотип') + '</w:p>';
    } else if (lg.length > 1) {
      const gp = model.LGAP, cols = lg.map((x, k) => x.w + (k < lg.length - 1 ? gp : 0));
      body += '<w:tbl><w:tblPr><w:tblW w:w="' + tw(model.logoW) + '" w:type="dxa"/><w:jc w:val="' + jc + '"/><w:tblBorders><w:top w:val="nil"/><w:left w:val="nil"/><w:bottom w:val="nil"/><w:right w:val="nil"/><w:insideH w:val="nil"/><w:insideV w:val="nil"/></w:tblBorders><w:tblLayout w:type="fixed"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar><w:tblLook w:val="0000"/></w:tblPr><w:tblGrid>' +
        cols.map(w => '<w:gridCol w:w="' + tw(w) + '"/>').join('') + '</w:tblGrid><w:tr><w:trPr><w:cantSplit/></w:trPr>' +
        lg.map((x, k) => { const rid = addImg(logos[k].bytes, logos[k].ext); return '<w:tc><w:tcPr><w:tcW w:w="' + tw(cols[k]) + '" w:type="dxa"/><w:vAlign w:val="center"/></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="240" w:lineRule="auto"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr>' + drawing(rid, x.w, x.h, 'Логотип ' + (k + 1)) + '</w:p></w:tc>'; }).join('') +
        '</w:tr></w:tbl>';
      body += '<w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="' + tw(model.logoAfter) + '" w:lineRule="exact"/><w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
    }
    // перенос «после» линии превращаем в «до» следующего абзаца
    let carry = 0;
    const indTw = tw(model.ind);
    for (const b of model.blocks) {
      const before = tp(b.before + carry); carry = 0;
      if (b.type === 'rule') {
        const sz = Math.max(2, Math.min(96, Math.round(b.th / PT * 8)));
        body += '<w:p><w:pPr><w:keepNext/><w:pBdr><w:bottom w:val="' + (b.double ? 'double' : 'single') + '" w:sz="' + (b.double ? 4 : sz) + '" w:space="0" w:color="' + b.color.slice(1) + '"/></w:pBdr><w:spacing w:before="' + before + '" w:after="0" w:line="20" w:lineRule="exact"/>' + (b.w ? '<w:ind w:left="' + tw((model.cw - b.w) / 2) + '" w:right="' + tw((model.cw - b.w) / 2) + '"/>' : '') + '<w:rPr><w:sz w:val="2"/></w:rPr></w:pPr></w:p>';
        carry = b.after + b.th / PT;
        continue;
      }
      const line = tp(b.pt * b.lh);
      const item = b.type === 'item' && !b.center;
      const keep = b.role === 'label' || b.role === 'title' ? '<w:keepNext/>' : '';
      body += '<w:p><w:pPr>' + keep + '<w:spacing w:before="' + before + '" w:after="0" w:line="' + line + '" w:lineRule="exact"/>' +
        (item ? '<w:tabs><w:tab w:val="left" w:pos="' + indTw + '"/></w:tabs><w:ind w:left="' + indTw + '" w:hanging="' + indTw + '"/>' : '') +
        '<w:jc w:val="' + (b.center ? 'center' : 'left') + '"/></w:pPr>' +
        (item ? run('•', 'r', b.pt * 1.45, b.color) + '<w:r>' + rPr('r', b.pt, b.color) + '<w:tab/></w:r>' : '') +
        run(b.text, b.st, b.pt, b.color) + '</w:p>';
    }
    const sect = '<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="' + tw(model.mt) + '" w:right="' + tw(model.mx) + '" w:bottom="' + tw(model.mb) + '" w:left="' + tw(model.mx) + '" w:header="0" w:footer="0" w:gutter="0"/></w:sectPr>';
    const docXml = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:wp="http://schemas.openxmlformats.org/drawingml/2006/wordprocessingDrawing"><w:body>' + body + sect + '</w:body></w:document>';

    zip.file('[Content_Types].xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Default Extension="jpeg" ContentType="image/jpeg"/><Default Extension="odttf" ContentType="application/vnd.openxmlformats-officedocument.obfuscatedFont"/>' +
      '<Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/><Override PartName="/word/settings.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.settings+xml"/><Override PartName="/word/fontTable.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.fontTable+xml"/><Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/></Types>');
    zip.file('_rels/.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties" Target="docProps/core.xml"/></Relationships>');
    const now = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
    zip.file('docProps/core.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"><dc:title>' + xe(title || 'Меню') + '</dc:title><dc:creator>Меню</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + now + '</dcterms:created></cp:coreProperties>');
    zip.file('word/_rels/document.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/settings" Target="settings.xml"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/fontTable" Target="fontTable.xml"/>' + rels.join('') + '</Relationships>');
    zip.file('word/styles.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:styles xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Montserrat" w:hAnsi="Montserrat" w:eastAsia="Montserrat" w:cs="Montserrat"/><w:sz w:val="20"/><w:szCs w:val="20"/><w:lang w:val="ru-RU"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="0" w:line="240" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:default="1" w:styleId="Normal"><w:name w:val="Normal"/><w:qFormat/></w:style><w:style w:type="table" w:default="1" w:styleId="TableNormal"><w:name w:val="Normal Table"/><w:tblPr><w:tblInd w:w="0" w:type="dxa"/><w:tblCellMar><w:top w:w="0" w:type="dxa"/><w:left w:w="0" w:type="dxa"/><w:bottom w:w="0" w:type="dxa"/><w:right w:w="0" w:type="dxa"/></w:tblCellMar></w:tblPr></w:style></w:styles>');
    zip.file('word/settings.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:settings xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:embedTrueTypeFonts/><w:defaultTabStop w:val="708"/><w:characterSpacingControl w:val="doNotCompress"/><w:compat><w:compatSetting w:name="compatibilityMode" w:uri="http://schemas.microsoft.com/office/word" w:val="15"/></w:compat></w:settings>');
    zip.file('word/fontTable.xml', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<w:fonts xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:font w:name="Montserrat"><w:charset w:val="00"/><w:family w:val="auto"/><w:pitch w:val="variable"/><w:embedRegular r:id="rId1" w:fontKey="' + FONT_KEYS.r + '"/><w:embedBold r:id="rId2" w:fontKey="' + FONT_KEYS.b + '"/><w:embedItalic r:id="rId3" w:fontKey="' + FONT_KEYS.i + '"/></w:font></w:fonts>');
    zip.file('word/_rels/fontTable.xml.rels', '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font1.odttf"/><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font2.odttf"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/font" Target="fonts/font3.odttf"/></Relationships>');
    zip.file('word/fonts/font1.odttf', obfuscate(fontsBytes.regular, FONT_KEYS.r));
    zip.file('word/fonts/font2.odttf', obfuscate(fontsBytes.bold, FONT_KEYS.b));
    zip.file('word/fonts/font3.odttf', obfuscate(fontsBytes.italic, FONT_KEYS.i));
    zip.file('word/document.xml', docXml);
    media.forEach(m => zip.file('word/media/' + m.fn, m.bytes));
    return zip.generateAsync({ type: 'blob', mimeType: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', compression: 'DEFLATE' });
  }

  /* ---------- разбор вставленного текста ---------- */
  // Разделы: ключ → подписи на листе и слова, по которым узнаём заголовок в тексте
  const SECTIONS = [
    { key: 'salad', label: 'Салат', re: /^(салат(ы)?|закуск[аи]|холодн(ое|ые)( закуски)?)$/ },
    { key: 'soup', label: 'Суп', re: /^(суп(ы)?|перв(ое|ые)( блюд[ао])?)$/ },
    { key: 'main', label: 'Основное', re: /^(основн(ое|ые)( блюд[ао])?|горяч(ее|ие)( блюд[ао])?|втор(ое|ые)( блюд[ао])?)$/ },
    { key: 'veg', label: 'Вегетарианское', re: /^(вег(етарианск(ое|ие|ое блюдо))?|веган(ское)?|постное|вегетарианское меню)$/ },
    { key: 'dessert', label: 'Десерт', re: /^(десерт(ы)?|сладкое)$/ },
    { key: 'drink', label: 'Напиток', re: /^(напит(ок|ки)|питьё|питье)$/ }
  ];
  const clean = s => s.replace(/^[\s\-–—•●▪·*‣◦>]+/, '').replace(/^\d{1,2}[.)]\s+/, '').replace(/\s+/g, ' ').trim();
  function headerOf(line) {
    const m = line.match(/^([^:]{2,40}):\s*(.*)$/);
    const head = (m ? m[1] : line).toLowerCase().replace(/ё/g, 'е').replace(/[*_.!]/g, '').trim();
    const sec = SECTIONS.find(s => s.re.test(head));
    if (sec) return { key: sec.key, rest: m ? m[2] : '' };
    return null;
  }
  function parseMenu(text) {
    const out = { sections: {}, date: null, unknown: 0 };
    SECTIONS.forEach(s => out.sections[s.key] = []);
    let cur = null;
    for (let raw of String(text).split(/\r?\n/)) {
      let line = clean(raw.replace(/ /g, ' '));
      if (!line) continue;
      const d = line.match(/(\d{1,2})[./](\d{1,2})[./](\d{2,4})/);
      if (/^меню/i.test(line)) { if (d) out.date = d; continue; }
      if (/^приятного\s+аппетита/i.test(line) || /^(breakfast|завтрак(и)?)$/i.test(line)) continue;
      const h = headerOf(line);
      if (h) { cur = h.key; line = clean(h.rest); if (!line) continue; }
      const parts = line.split(/;\s*/).map(clean).filter(Boolean);
      if (!cur) { cur = 'main'; out.unknown += parts.length; }
      parts.forEach(p => out.sections[cur].push(p));
    }
    return out;
  }
  // знаки в конце строк, как в шаблоне: «;» после каждого блюда, «.» после последнего
  function punct(items, last) {
    return items.map((t, i) => t.replace(/[\s;,.]+$/, '') + (last && i === items.length - 1 ? '.' : ';'));
  }

  g.MN = { LAYOUTS, layout, drawCanvas, drawSheet, makeSheet, buildPdfSheets, buildPdf, buildDocx, parseMenu, punct, SECTIONS, PAL, STYLES, FAM, PT, cssFont };
})(window);
