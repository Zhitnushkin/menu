'use strict';
/* Меню — интерфейс. Лист строит menu.js (MN), здесь — ввод, вкладки, логотипы, файлы. */
const $ = s => document.querySelector(s);
const K = { state: 'menu.state.v1', hidden: 'menu.hiddenLogos.v1' };
const BUILTIN = [
  ['profilm', 'Profilm'], ['park', 'Park'], ['bolt', 'Bolt Production'], ['reason-square', 'Reason Pictures'],
  ['reason-wide', 'Reason широкий'], ['reason-light', 'Reason светлый'], ['restudio', 'RE:STUDIO'],
  ['zolotoe-yabloko', 'Золотое Яблоко'], ['rendez-vous', 'Rendez-Vous'], ['benzhi', 'Ben/Zhi'], ['benzhi-dark', 'Ben/Zhi на чёрном']
].map(([id, name]) => ({ id: 'b:' + id, name, src: 'logos/' + id + '.png', builtin: true }));

/* ---------- разделы ---------- */
const LABEL = { salad: 'Салат', soup: 'Суп', main: 'Основное', veg: 'Вегетарианское', dessert: 'Десерт', drink: 'Напиток' };
const KEYS = { lunch: ['salad', 'soup', 'main', 'veg', 'drink'], vip: ['salad', 'soup', 'main', 'veg', 'dessert', 'drink'] };
const HINT = { salad: 'Хит салат с телятиной и пармезаном', soup: 'Гороховый суп с копчёностями', main: 'Бефстроганов из говядины с картофельным пюре', veg: 'Гречка с грибами и луком фри', dessert: 'Ассорти из тортов', drink: 'Морс' };
const KIND_NAME = { lunch: 'Обычное', vip: 'VIP', breakfast: 'Завтраки' };

/* ---------- хранение ---------- */
function load(k, d) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } }
function save(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
const today = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
// примеры из шаблона пользователя («шаблон 3.0»)
const DEF = {
  lunch: { title: 'Меню на', foot: 'Приятного аппетита.', s: {
    salad: 'Хит салат с телятиной и пармезаном\nСалат "Овощной микс" со сметаной',
    soup: 'Гороховый суп с копчёностями\nЛапша грибная с зеленью',
    main: 'Бефстроганов из говядины с картофельным пюре\nКотлета куриная с пастой фарфалле\nФиле дори "Панко" с овощным рататуем',
    veg: 'Гречка с грибами и луком фри', drink: 'Морс' } },
  vip: { title: 'Меню на', foot: 'Приятного аппетита.', s: {
    salad: 'Микс салат с креветками и рукколой\nХит салат с телятиной и пармезаном\nСалат "Овощной микс" со сметаной',
    soup: 'Гороховый суп с копчёностями\nЛапша грибная с зеленью',
    main: 'Бефстроганов из говядины с картофельным пюре\nКотлета куриная с пастой фарфалле\nФиле дори "Панко" с овощным рататуем\nМраморная говядина "Black Angus" на гриле с картофельным пюре и пармезаном\nШашлычок из осетрины на шпажках с овощным рататуем',
    veg: 'Гречка с грибами и луком фри', dessert: 'Ассорти из тортов', drink: 'Морс' } },
  breakfast: { title: 'BREAKFAST', foot: 'Приятного аппетита.', items:
    'Блины со слабосоленым лососем, авокадо и сливочным сыром\nДраники со слабосоленым лососем, овощами и сметаной\nДомашние сырники из печи с ягодами и сметаной\nБлины с бананом и шоколадным соусом\nГлазунья/скрембл с моцареллой, сосисками, овощами и поджаренным тостом\nГорячий сэндвич с курицей, свежим томатом, сыром и хрустящим салатом' }
};
let st = load(K.state, null) || {};
st = Object.assign({ tab: 'lunch', kind: 'lunch', date: today(), align: 'left', logoPos: 'right', scale: 1, theme: 'classic', style: 'classic', copies: '1', slots: ['lunch', 'vip', 'lunch', 'vip'], punct: true, logos: [], logoScale: {} }, st);
st.m = st.m || {};
for (const k of ['lunch', 'vip', 'breakfast']) st.m[k] = Object.assign(JSON.parse(JSON.stringify(DEF[k])), st.m[k] || {});
if (!Array.isArray(st.logos)) st.logos = [];
if (!MN.LAYOUTS[st.style]) st.style = 'classic';
if (!Array.isArray(st.slots) || st.slots.length !== 4) st.slots = ['lunch', 'vip', 'lunch', 'vip'];
if (!st.logoScale || typeof st.logoScale !== 'object') st.logoScale = {};
const MAXL = 3;
let hidden = load(K.hidden, []);
const persist = () => save(K.state, st);

// логотипы, добавленные в Wi-Fi QR, видны и здесь: адрес у приложений общий, база та же
const DB = { name: 'wifiqr-db', store: 'logos' };
function idb() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB.name, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(DB.store, { keyPath: 'id' });
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
async function dbAll() { const d = await idb(); return new Promise((res, rej) => { const q = d.transaction(DB.store).objectStore(DB.store).getAll(); q.onsuccess = () => res(q.result || []); q.onerror = () => rej(q.error); }); }
async function dbPut(v) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(DB.store, 'readwrite'); t.objectStore(DB.store).put(v); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
async function dbDel(id) { const d = await idb(); return new Promise((res, rej) => { const t = d.transaction(DB.store, 'readwrite'); t.objectStore(DB.store).delete(id); t.oncomplete = res; t.onerror = () => rej(t.error); }); }
if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
const grayCache = new Map();

/* ---------- логотипы ---------- */
let userLogos = []; // {id,name,blob,w,h,created,url}
const imgCache = new Map();
function logoList() { return userLogos.slice().sort((a, b) => b.created - a.created).concat(BUILTIN.filter(b => !hidden.includes(b.id))); }
function findLogo(id) { return logoList().find(l => l.id === id) || null; }
function urlOf(l) { if (l.builtin) return l.src; if (!l.url) l.url = URL.createObjectURL(l.blob); return l.url; }
function loadImg(l) {
  if (!l) return Promise.resolve(null);
  if (imgCache.has(l.id)) return imgCache.get(l.id);
  const p = new Promise((res) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = urlOf(l); });
  imgCache.set(l.id, p); return p;
}
let editing = false;
function renderLogos() {
  const box = $('#logos'); box.innerHTML = '';
  box.classList.toggle('editing', editing);
  const mk = (cls, inner, name, on, click) => {
    const b = document.createElement('button'); b.className = 'tile' + (on ? ' on' : ''); b.innerHTML = '<div class="im ' + cls + '">' + inner + '</div><div class="nm"></div>';
    b.querySelector('.nm').textContent = name; b.onclick = click; box.appendChild(b); return b;
  };
  if (!editing) mk('none', '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="12" cy="12" r="8.5"/><path d="M6 18 18 6"/></svg>', 'Без логотипа', !st.logos.length, () => { st.logos = []; persist(); renderLogos(); refresh(); });
  for (const l of logoList()) {
    const pos = st.logos.indexOf(l.id);
    const t = mk('', '', l.name, pos >= 0 && !editing, () => {
      if (editing) return askDelete(l);
      const p = st.logos.indexOf(l.id);
      if (p >= 0) st.logos.splice(p, 1);
      else if (st.logos.length >= MAXL) return toast('На листе помещается до 3 логотипов. Снимите один, чтобы выбрать другой');
      else st.logos.push(l.id);
      persist(); renderLogos(); refresh();
    });
    if (pos >= 0 && !editing) { const nb = document.createElement('span'); nb.className = 'num'; nb.textContent = pos + 1; t.appendChild(nb); }
    const im = new Image(); im.alt = l.name; im.src = urlOf(l); im.decoding = 'async'; t.querySelector('.im').appendChild(im);
    const d = document.createElement('span'); d.className = 'del'; d.textContent = '−'; d.setAttribute('aria-hidden', 'true'); t.appendChild(d);
    t.setAttribute('aria-label', editing ? 'Удалить ' + l.name : l.name);
  }
  if (!editing) mk('add', '+', 'Добавить', false, () => $('#file').click());
  $('#bEditLogos').textContent = editing ? 'Готово' : 'Изменить';
  $('#bEditLogos').classList.toggle('on', editing);
  $('#bRestore').hidden = !hidden.length;
  renderSizes();
  $('#logoNote').textContent = editing ? 'Нажмите на логотип, чтобы удалить его.' : 'Нажмите на логотипы, которые нужны на листе (до 3): они встанут в ряд в порядке выбора. Новый логотип можно сфотографировать или выбрать из «Фото».';
}
$('#bEditLogos').onclick = () => { editing = !editing; renderLogos(); };
$('#bRestore').onclick = () => { hidden = []; save(K.hidden, hidden); renderLogos(); toast('Стандартные логотипы возвращены'); };

let pendingAct = null;
function confirmAsk(title, text, okLabel, act) {
  pendingAct = act; $('#cfTitle').textContent = title; $('#cfText').textContent = text; $('#cfOk').textContent = okLabel; open('#shConfirm');
}
$('#cfOk').onclick = async () => { const a = pendingAct; pendingAct = null; close('#shConfirm'); if (a) await a(); };
function askDelete(l) {
  confirmAsk('Удалить «' + l.name + '»?', l.builtin ? 'Его можно будет вернуть кнопкой «Вернуть стандартные логотипы».' : 'Этот логотип будет удалён из приложения.', 'Удалить', () => deleteLogo(l));
}
async function deleteLogo(l) {
  if (l.builtin) { hidden.push(l.id); save(K.hidden, hidden); }
  else { await dbDel(l.id).catch(() => {}); userLogos = userLogos.filter(x => x.id !== l.id); if (l.url) URL.revokeObjectURL(l.url); }
  imgCache.delete(l.id); grayCache.delete(l.id);
  delete st.logoScale[l.id];
  if (st.logos.includes(l.id)) { st.logos = st.logos.filter(x => x !== l.id); persist(); refresh(); }
  renderLogos();
  if (!logoList().length) { editing = false; renderLogos(); }
};

/* ---------- размер логотипов ---------- */
const SMIN = 0.4, SMAX = 2.5, SSTEP = 0.1;
function renderSizes() {
  const ls = st.logos.map(findLogo).filter(Boolean);
  $('#sizes').hidden = !ls.length || editing;
  for (const box of [$('#sizeList')]) { box.innerHTML = ''; ls.forEach(l => {
    const r = document.createElement('div'); r.className = 'srow';
    r.innerHTML = '<div class="sim"><img alt=""></div><div class="snm"></div><button class="ib g" data-d="-1" aria-label="Меньше">−</button><button class="spc" aria-label="Обычный размер"></button><button class="ib g" data-d="1" aria-label="Больше">+</button>';
    r.querySelector('img').src = urlOf(l); r.querySelector('.snm').textContent = l.name;
    const pc = r.querySelector('.spc');
    const show = () => { const v = st.logoScale[l.id] || 1; pc.textContent = Math.round(v * 100) + '%'; r.querySelector('[data-d="-1"]').disabled = v <= SMIN + 1e-6; r.querySelector('[data-d="1"]').disabled = v >= SMAX - 1e-6; };
    const set = v => { v = Math.round(Math.max(SMIN, Math.min(SMAX, v)) * 10) / 10; if (v === 1) delete st.logoScale[l.id]; else st.logoScale[l.id] = v; persist(); renderSizes(); refreshSoon(); };
    r.querySelectorAll('[data-d]').forEach(b => b.onclick = () => set((st.logoScale[l.id] || 1) + SSTEP * +b.dataset.d));
    pc.onclick = () => set(1);
    show(); box.appendChild(r);
  }); }
}

/* ---------- добавление логотипа из фото ---------- */
let crop = null; // {img, w, h, x0,y0,x1,y1 (0..1)}
$('#file').onchange = async e => {
  const f = e.target.files && e.target.files[0]; e.target.value = '';
  if (!f) return;
  const url = URL.createObjectURL(f);
  const im = new Image();
  im.onload = () => startCrop(im, url);
  im.onerror = () => { URL.revokeObjectURL(url); toast('Не получилось открыть это изображение'); };
  im.src = url;
};
function startCrop(im, url) {
  // уменьшаем до 2000px, чтобы не держать огромные фото
  const sc = Math.min(1, 2000 / Math.max(im.naturalWidth, im.naturalHeight));
  const cv = document.createElement('canvas'); cv.width = Math.round(im.naturalWidth * sc); cv.height = Math.round(im.naturalHeight * sc);
  cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
  URL.revokeObjectURL(url);
  const box = autoTrim(cv);
  crop = { cv, w: cv.width, h: cv.height, ...box };
  $('#cropImg').src = cv.toDataURL('image/png');
  $('#logoName').value = '';
  $('#cropWhite').checked = false;
  open('#shCrop');
  requestAnimationFrame(sizeCrop);
}
function autoTrim(cv) {
  const c = cv.getContext('2d'), W = cv.width, H = cv.height, d = c.getImageData(0, 0, W, H).data;
  const at = (x, y) => (y * W + x) * 4;
  const bg = [d[0], d[1], d[2], d[3]];
  const diff = i => d[i + 3] < 20 && bg[3] < 20 ? 0 : Math.abs(d[i] - bg[0]) + Math.abs(d[i + 1] - bg[1]) + Math.abs(d[i + 2] - bg[2]) + Math.abs(d[i + 3] - bg[3]);
  let x0 = W, y0 = H, x1 = -1, y1 = -1;
  const step = Math.max(1, Math.floor(Math.max(W, H) / 600));
  for (let y = 0; y < H; y += step) for (let x = 0; x < W; x += step) if (diff(at(x, y)) > 60) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  if (x1 < 0) return { x0: 0, y0: 0, x1: 1, y1: 1 };
  const pad = Math.round(Math.max(x1 - x0, y1 - y0) * 0.04);
  x0 = Math.max(0, x0 - pad); y0 = Math.max(0, y0 - pad); x1 = Math.min(W, x1 + pad + step); y1 = Math.min(H, y1 + pad + step);
  if ((x1 - x0) * (y1 - y0) > W * H * 0.97) return { x0: 0, y0: 0, x1: 1, y1: 1 };
  return { x0: x0 / W, y0: y0 / H, x1: x1 / W, y1: y1 / H };
}
function sizeCrop() {
  if (!crop) return;
  const el = $('#crop'), maxW = el.parentElement.clientWidth, maxH = window.innerHeight * 0.45;
  const s = Math.min(maxW / crop.w, maxH / crop.h);
  el.style.width = Math.round(crop.w * s) + 'px'; el.style.height = Math.round(crop.h * s) + 'px';
  drawCropRect();
}
function drawCropRect() {
  const r = $('#cropR');
  r.style.left = crop.x0 * 100 + '%'; r.style.top = crop.y0 * 100 + '%';
  r.style.width = (crop.x1 - crop.x0) * 100 + '%'; r.style.height = (crop.y1 - crop.y0) * 100 + '%';
}
(function cropDrag() {
  const el = $('#crop'); let drag = null;
  el.addEventListener('pointerdown', e => {
    if (!crop) return;
    const h = e.target.closest('.h'), inR = e.target.closest('.r');
    if (!h && !inR) return;
    e.preventDefault(); el.setPointerCapture(e.pointerId);
    const b = el.getBoundingClientRect();
    drag = { h: h ? h.dataset.h : 'move', sx: e.clientX, sy: e.clientY, b, c: { x0: crop.x0, y0: crop.y0, x1: crop.x1, y1: crop.y1 } };
  });
  el.addEventListener('pointermove', e => {
    if (!drag) return;
    const dx = (e.clientX - drag.sx) / drag.b.width, dy = (e.clientY - drag.sy) / drag.b.height, c = drag.c, m = 0.04;
    const cl = (v, a, b) => Math.max(a, Math.min(b, v));
    if (drag.h === 'move') {
      const w = c.x1 - c.x0, h = c.y1 - c.y0;
      crop.x0 = cl(c.x0 + dx, 0, 1 - w); crop.y0 = cl(c.y0 + dy, 0, 1 - h); crop.x1 = crop.x0 + w; crop.y1 = crop.y0 + h;
    } else {
      if (drag.h.includes('w')) crop.x0 = cl(c.x0 + dx, 0, crop.x1 - m);
      if (drag.h.includes('e')) crop.x1 = cl(c.x1 + dx, crop.x0 + m, 1);
      if (drag.h.includes('n')) crop.y0 = cl(c.y0 + dy, 0, crop.y1 - m);
      if (drag.h.includes('s')) crop.y1 = cl(c.y1 + dy, crop.y0 + m, 1);
    }
    drawCropRect();
  });
  const end = () => { drag = null; };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
})();
window.addEventListener('resize', () => { if (!$('#shCrop').hidden) sizeCrop(); });
$('#bSaveLogo').onclick = async () => {
  if (!crop) return;
  const sx = Math.round(crop.x0 * crop.w), sy = Math.round(crop.y0 * crop.h), sw = Math.max(1, Math.round((crop.x1 - crop.x0) * crop.w)), sh = Math.max(1, Math.round((crop.y1 - crop.y0) * crop.h));
  const sc = Math.min(1, 1200 / Math.max(sw, sh));
  const cv = document.createElement('canvas'); cv.width = Math.round(sw * sc); cv.height = Math.round(sh * sc);
  const c = cv.getContext('2d'); c.imageSmoothingQuality = 'high';
  c.drawImage(crop.cv, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
  const id = c.getImageData(0, 0, cv.width, cv.height), d = id.data;
  let alpha = false;
  if ($('#cropWhite').checked) {
    for (let i = 0; i < d.length; i += 4) {
      const mn = Math.min(d[i], d[i + 1], d[i + 2]);
      if (mn > 235) d[i + 3] = 0; else if (mn > 200) d[i + 3] = Math.round(d[i + 3] * (235 - mn) / 35);
    }
    c.putImageData(id, 0, 0);
  }
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
  const blob = await new Promise(r => alpha ? cv.toBlob(r, 'image/png') : cv.toBlob(r, 'image/jpeg', 0.92));
  const n = userLogos.length + 1;
  const l = { id: 'u:' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), name: $('#logoName').value.trim() || 'Мой логотип ' + n, blob, w: cv.width, h: cv.height, created: Date.now() };
  try { await dbPut(l); } catch (e) { toast('Не удалось сохранить логотип'); return; }
  userLogos.push(l); if (st.logos.length < MAXL) st.logos.push(l.id); persist();
  crop = null; close('#shCrop'); renderLogos(); refresh();
  toast('Логотип сохранён');
};

/* ---------- данные листа ---------- */
const lines = t => String(t || '').split(/\r?\n/).map(s => s.replace(/^[\s\-–—•●▪·*]+/, '').replace(/\s+/g, ' ').trim()).filter(Boolean);
const fmtDate = iso => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || ''); return m ? m[3] + '.' + m[2] + '.' + m[1] : ''; };
function docOf(kind) {
  const m = st.m[kind];
  if (kind === 'breakfast') {
    let items = lines(m.items); if (st.punct) items = MN.punct(items, true);
    return { title: (m.title || '').trim(), sections: [{ label: '', items }], footer: (m.foot || '').trim(), italicItems: true, topRule: false };
  }
  const secs = KEYS[kind].map(k => ({ label: LABEL[k] + ':', items: lines(m.s[k]) }));
  if (st.punct) { const lastI = secs.map(s => s.items.length > 0).lastIndexOf(true); secs.forEach((s, i) => s.items = MN.punct(s.items, i === lastI)); }
  const d = fmtDate(st.date);
  return { title: ((m.title || '').trim() + (d ? ' ' + d : '')).trim() || 'Меню', sections: secs, footer: (m.foot || '').trim(), italicItems: false, topRule: true };
}
function countOf(kind) { const m = st.m[kind]; return kind === 'breakfast' ? lines(m.items).length : KEYS[kind].reduce((a, k) => a + lines(m.s[k]).length, 0); }

/* ---------- редактор меню ---------- */
function grow(ta) { ta.style.height = 'auto'; ta.style.height = (ta.scrollHeight + 3) + 'px'; }
function renderMenu() {
  const kind = st.kind, m = st.m[kind], bf = kind === 'breakfast';
  $('#bFromLunch').hidden = kind !== 'vip';
  $('#bClear').classList.toggle('wide', kind !== 'vip');
  $('#dateFld').hidden = bf;
  $('#headCard .two').style.gridTemplateColumns = bf ? '1fr' : '';
  $('#mTitle').value = m.title || ''; $('#mTitle').placeholder = bf ? 'BREAKFAST' : 'Меню на';
  $('#mDate').value = st.date || '';
  $('#mFoot').value = m.foot || '';
  $('#bPaste').lastChild.textContent = bf ? ' Вставить список завтраков' : ' Вставить текст меню';
  const box = $('#secs'); box.innerHTML = '';
  const add = (name, val, ph, onv) => {
    const d = document.createElement('div'); d.className = 'card sc';
    d.innerHTML = '<div class="nh"><span class="dot"></span><span class="nt"></span><span class="cnt"></span></div><textarea rows="1" autocapitalize="sentences" spellcheck="true"></textarea>';
    d.querySelector('.nt').textContent = name;
    const ta = d.querySelector('textarea'), cnt = d.querySelector('.cnt');
    ta.value = val || ''; ta.placeholder = ph;
    const upd = () => { const n = lines(ta.value).length; cnt.textContent = n ? plural(n, 'блюдо', 'блюда', 'блюд') : ''; };
    ta.oninput = () => { onv(ta.value); grow(ta); upd(); persist(); refreshSoon(); };
    upd(); box.appendChild(d); requestAnimationFrame(() => grow(ta));
  };
  if (bf) add('Завтраки', m.items, 'Сырники со сметаной и ягодами\nОмлет с сыром и томатами', v => m.items = v);
  else KEYS[kind].forEach(k => add(LABEL[k], m.s[k], HINT[k], v => m.s[k] = v));
}
$('#mTitle').oninput = e => { st.m[st.kind].title = e.target.value; persist(); refreshSoon(); };
$('#mFoot').oninput = e => { st.m[st.kind].foot = e.target.value; persist(); refreshSoon(); };
$('#mDate').onchange = $('#mDate').oninput = e => { st.date = e.target.value; persist(); refreshSoon(); };
$('#bClear').onclick = () => confirmAsk('Очистить блюда?', 'Все блюда во вкладке «' + KIND_NAME[st.kind] + '» будут стёрты. Заголовок и подпись останутся.', 'Очистить', () => {
  const m = st.m[st.kind]; if (st.kind === 'breakfast') m.items = ''; else KEYS[st.kind].forEach(k => m.s[k] = '');
  persist(); renderMenu(); refresh();
});
$('#bFromLunch').onclick = () => {
  const v = st.m.vip, l = st.m.lunch;
  KEYS.lunch.forEach(k => v.s[k] = l.s[k]);
  persist(); renderMenu(); refresh(); toast('Блюда скопированы из обычного меню. Десерт остался');
};
$('#bReset').onclick = () => $('#bClear').click();

/* ---------- вставка текста ---------- */
$('#bPaste').onclick = () => {
  $('#pasteTa').value = ''; $('#pasteTitle').textContent = st.kind === 'breakfast' ? 'Вставить список завтраков' : 'Вставить меню · ' + KIND_NAME[st.kind];
  $('#pasteHint').textContent = st.kind === 'breakfast' ? 'Каждое блюдо с новой строки. Точки, тире и «;» в конце уберутся сами.' : 'Разделы узнаются по словам «Салат», «Суп», «Основное», «Вегетарианское», «Десерт», «Напиток». Дата из строки «Меню на …» подставится сама.';
  open('#shPaste'); setTimeout(() => $('#pasteTa').focus(), 250);
};
$('#bClip').onclick = async () => {
  try { const t = await navigator.clipboard.readText(); if (t) $('#pasteTa').value = t; else toast('Буфер пуст'); }
  catch (e) { toast('Нажмите в поле и выберите «Вставить»'); $('#pasteTa').focus(); }
};
$('#bParse').onclick = () => {
  const t = $('#pasteTa').value; if (!t.trim()) return toast('Вставьте текст меню');
  const m = st.m[st.kind];
  if (st.kind === 'breakfast') {
    const its = t.split(/\r?\n/).map(s => s.replace(/^[\s\-–—•●▪·*]+/, '').trim()).filter(s => s && !/^(breakfast|завтрак(и)?|приятного\s+аппетита)/i.test(s)).flatMap(s => s.split(/;\s*/)).map(s => s.replace(/[\s;.,]+$/, '')).filter(Boolean);
    m.items = its.join('\n'); close('#shPaste'); persist(); renderMenu(); refresh();
    return toast('Завтраков: ' + its.length);
  }
  const r = MN.parseMenu(t);
  const keys = KEYS[st.kind];
  // десерт в обычном меню некуда ставить — переносим его в основное, чтобы ничего не потерять
  if (st.kind === 'lunch' && r.sections.dessert.length) r.sections.main = r.sections.main.concat(r.sections.dessert);
  keys.forEach(k => m.s[k] = r.sections[k].map(s => s.replace(/[\s;,.]+$/, '')).join('\n'));
  if (r.date) { const [, d, mo, y] = r.date; st.date = (y.length === 2 ? '20' + y : y) + '-' + mo.padStart(2, '0') + '-' + d.padStart(2, '0'); }
  close('#shPaste'); persist(); renderMenu(); refresh();
  const parts = keys.map(k => LABEL[k] + ' ' + r.sections[k].length).join(', ');
  toast(r.unknown ? 'Без раздела ' + r.unknown + ' → в «Основное». ' + parts : parts);
};

/* ---------- вкладки ---------- */
const plural = (n, a, b, c) => { const m = n % 10, h = n % 100; return n + ' ' + (m === 1 && h !== 11 ? a : m >= 2 && m <= 4 && (h < 10 || h >= 20) ? b : c); };
function setTab(t) {
  st.tab = t; if (t !== 'look') st.kind = t; persist();
  document.querySelectorAll('.tabs button').forEach(b => { const on = b.dataset.tab === t; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); });
  document.querySelectorAll('.pane').forEach(p => p.classList.toggle('on', p.dataset.pane === (t === 'look' ? 'look' : 'menu')));
  if (t !== 'look') renderMenu();
  refresh();
}
document.querySelectorAll('.tabs button').forEach(b => b.onclick = () => { setTab(b.dataset.tab); const tb = $('.tabs'); if (tb.getBoundingClientRect().top < 100) window.scrollTo({ top: $('.hero').offsetTop + $('.hero').offsetHeight - 70, behavior: 'smooth' }); });
function updateMeta(m) {
  const n = countOf(st.kind);
  const t = KIND_NAME[st.kind] + ' · ' + plural(n, 'блюдо', 'блюда', 'блюд') + (m ? ' · текст ' + (Math.round(m.F * 2) / 2) + ' pt' : '');
  const el = $('#metaTxt'); el.textContent = t; el.classList.toggle('over', !!(m && m.overflow));
  if (m && m.overflow) el.textContent = t + ' · не помещается!';
  $('#logoBadge').textContent = st.logos.length || '';
}
$('#bOpenPrev').onclick = () => $('#bPreview').click();

/* ---------- вид ---------- */
function seg(id, key, after) {
  const bs = document.querySelectorAll('#' + id + ' button');
  const show = () => bs.forEach(b => b.classList.toggle('on', b.dataset.v === st[key]));
  bs.forEach(b => b.onclick = () => { st[key] = b.dataset.v; persist(); show(); if (after) after(); refresh(); });
  show();
}
function alignState() { const el = st.style === 'elegant'; $('#align').style.opacity = el ? .4 : 1; $('#align').style.pointerEvents = el ? 'none' : ''; $('#alignNote').hidden = !el; }
seg('style', 'style', alignState); seg('copies', 'copies'); seg('theme', 'theme'); seg('align', 'align'); seg('logoPos', 'logoPos'); alignState();
$('#punct').checked = !!st.punct;
$('#punct').onchange = e => { st.punct = e.target.checked; persist(); refresh(); };
function renderScale(m) {
  $('#sAuto').textContent = Math.abs(st.scale - 1) < 1e-6 ? 'Авто' : Math.round(st.scale * 100) + '%';
  $('#sizeTxt').textContent = m ? 'Текст ' + (Math.round(m.F * 2) / 2) + ' pt' : 'Текст';
  $('#sMinus').disabled = st.scale <= 0.5 + 1e-6; $('#sPlus').disabled = st.scale >= 1.6 - 1e-6;
}
const setScale = v => { st.scale = Math.round(Math.max(0.5, Math.min(1.6, v)) * 20) / 20; persist(); refresh(); };
$('#sMinus').onclick = () => setScale(st.scale - 0.05);
$('#sPlus').onclick = () => setScale(st.scale + 0.05);
$('#sAuto').onclick = () => setScale(1);

/* ---------- раскладка и превью ---------- */
const mctx = document.createElement('canvas').getContext('2d');
function measure(t, stl, pt) { mctx.font = MN.cssFont(stl, 100); return mctx.measureText(t).width / 100 * pt * MN.PT; }
const fontsReady = Promise.all([document.fonts.load('400 20px "MN Montserrat"'), document.fonts.load('700 20px "MN Montserrat"'), document.fonts.load('italic 400 20px "MN Montserrat"')]).catch(() => {});
function grayImg(id, im) {
  if (grayCache.has(id)) return grayCache.get(id);
  const p = new Promise(res => {
    const cv = document.createElement('canvas'); cv.width = im.naturalWidth; cv.height = im.naturalHeight;
    const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
    const d = c.getImageData(0, 0, cv.width, cv.height), a = d.data;
    for (let i = 0; i < a.length; i += 4) { const y = Math.round(0.299 * a[i] + 0.587 * a[i + 1] + 0.114 * a[i + 2]); a[i] = a[i + 1] = a[i + 2] = y; }
    c.putImageData(d, 0, 0);
    const g = new Image(); g.onload = () => res(g); g.onerror = () => res(im); g.src = cv.toDataURL('image/png');
  });
  grayCache.set(id, p); return p;
}
async function model(kind) {
  kind = kind || st.kind;
  await fontsReady;
  const ls = st.logos.map(findLogo).filter(Boolean);
  const imgs0 = await Promise.all(ls.map(loadImg));
  const logo = ls.filter((l, i) => imgs0[i]);
  let img = imgs0.filter(Boolean);
  if (st.theme === 'bw') img = await Promise.all(img.map((im, i) => grayImg(logo[i].id, im)));
  const m = MN.layout(docOf(kind), img.map((im, i) => ({ w: im.naturalWidth, h: im.naturalHeight, s: st.logoScale[logo[i].id] || 1 })), measure, { align: st.align, logoPos: st.logoPos, scale: st.scale, theme: st.theme, style: st.style });
  return { m, img, logo };
}
let rt = null;
function refreshSoon() { clearTimeout(rt); rt = setTimeout(refresh, 150); }
// лист для печати: 1 меню или 2 × A5 / 4 × A6, где для каждого места выбрано своё меню (st.slots)
const nCopies = () => +st.copies || 1;
function sheetKinds(kind) { return nCopies() > 1 ? st.slots.slice(0, nCopies()) : [kind]; }
async function sheetOf(kind, withAssets) {
  kind = kind || st.kind;
  const ms = await Promise.all(sheetKinds(kind).map(k => model(k)));
  const la = withAssets ? await Promise.all(ms[0].img.map(logoAsset)) : null;
  const sh = MN.makeSheet(nCopies(), ms.map(r => ({ m: r.m, img: r.img, logos: la })));
  return { sh, m: ms.find(r => r.m.overflow) ? ms.find(r => r.m.overflow).m : ms[0].m, ms };
}
async function refresh() {
  const { sh, m } = await sheetOf();
  const c = $('#thumb'); const w = c.clientWidth || 340;
  $('.hero').classList.toggle('L', sh.L);
  MN.drawSheet(c, sh, Math.min(6, w * (devicePixelRatio || 2) / sh.pw));
  updateMeta(m); renderScale(m); renderCopies();
  prebuildPdf();
  if (!$('#shPrev').hidden) { drawBig(sh); $('#prevOver').hidden = !m.overflow; prepareAll(); }
}
function prepareAll() { prepare('pdf').catch(() => {}); if (nCopies() === 1) prepare('docx').catch(() => {}); prepare('img').catch(() => {}); prepare('all').catch(() => {}); }
function drawBig(sh) { MN.drawSheet($('#bigc'), sh, 6); }
$('#bigc').onclick = () => $('#zw').classList.toggle('z');

/* ---------- файлы ---------- */
const fontBytes = {};
async function getFonts() {
  if (!fontBytes.regular) {
    const [r, b, i] = await Promise.all(['fonts/Montserrat-Regular.ttf', 'fonts/Montserrat-Bold.ttf', 'fonts/Montserrat-Italic.ttf'].map(u => fetch(u).then(x => x.arrayBuffer())));
    fontBytes.regular = new Uint8Array(r); fontBytes.bold = new Uint8Array(b); fontBytes.italic = new Uint8Array(i);
  }
  return fontBytes;
}
const b64 = u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
let jspdfP = null;
function needJsPdf() { return jspdfP || (jspdfP = new Promise((res, rej) => { if (window.jspdf) return res(); const s = document.createElement('script'); s.src = 'lib/jspdf.umd.min.js'; s.onload = res; s.onerror = () => { jspdfP = null; rej(new Error('jspdf')); }; document.head.appendChild(s); })); }
async function logoAsset(img) {
  const cv = document.createElement('canvas'); cv.width = img.naturalWidth; cv.height = img.naturalHeight;
  const c = cv.getContext('2d'); c.drawImage(img, 0, 0);
  let alpha = false; const d = c.getImageData(0, 0, cv.width, cv.height).data;
  for (let i = 3; i < d.length; i += 4) if (d[i] < 250) { alpha = true; break; }
  const type = alpha ? 'image/png' : 'image/jpeg';
  const blob = await new Promise(r => cv.toBlob(r, type, 0.93));
  const bytes = new Uint8Array(await blob.arrayBuffer());
  return { bytes, ext: alpha ? 'png' : 'jpeg', fmt: alpha ? 'PNG' : 'JPEG', dataUrl: 'data:' + type + ';base64,' + b64(bytes) };
}
function baseName() {
  const d = fmtDate(st.date);
  const b = st.kind === 'breakfast' ? 'Завтраки' : (st.kind === 'vip' ? 'Меню VIP' : 'Меню') + (d ? ' ' + d : '');
  return b.replace(/[\\/:*?"<>|]+/g, ' ').trim();
}
const fileName = ext => baseName() + '.' + ext;
async function deliver(blob, name) {
  const file = new File([blob], name, { type: blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e && e.name === 'AbortError') return; if (e && e.name === 'NotAllowedError') throw e; }
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 4000);
}
async function busy(btn, fn) {
  if (btn.disabled) return; const t = btn.innerHTML; btn.disabled = true; btn.innerHTML = '<span class="spin"></span>Готовлю…';
  try { await fn(); } catch (e) { console.error(e); toast('Не получилось: ' + (e && e.message || e)); } finally { btn.disabled = false; btn.innerHTML = t; }
}
function checkMenu() { if (!countOf(st.kind)) { toast('Добавьте хотя бы одно блюдо'); return false; } return true; }
const pdfFonts = f => ({ regular: b64(f.regular), bold: b64(f.bold), italic: b64(f.italic) });
async function makePdf() { const [{ sh }, f] = await Promise.all([sheetOf(st.kind, true), getFonts(), needJsPdf()]); return MN.buildPdfSheets([sh], pdfFonts(f), baseName()); }
// «Скачать всё»: Обычное, VIP и Завтраки одним файлом (пустые пропускаем)
function allKinds() { return ['lunch', 'vip', 'breakfast'].filter(k => countOf(k)); }
async function makeAll() {
  const [f] = await Promise.all([getFonts(), needJsPdf()]);
  const sheets = [];
  for (const k of allKinds()) sheets.push((await sheetOf(k, true)).sh);
  return MN.buildPdfSheets(sheets, pdfFonts(f), allName());
}
function allName() { const d = fmtDate(st.date); return ('Меню' + (d ? ' ' + d : '') + ' — все').replace(/[\\/:*?"<>|]+/g, ' '); }
async function makeDocx() { const [{ m, img }, f] = await Promise.all([model(), getFonts()]); const la = await Promise.all(img.map(logoAsset)); return MN.buildDocx(m, f, la, baseName()); }
async function makeImg() { const { sh } = await sheetOf(); const cv = document.createElement('canvas'); MN.drawSheet(cv, sh, 7); return new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92)); }
let ready = {}, preparing = {};
const keyOf = kind => JSON.stringify([kind === 'all' ? ['lunch', 'vip', 'breakfast'].map(docOf) : sheetKinds(st.kind).map(docOf), st.date, st.align, st.logoPos, st.scale, st.theme, st.style, st.copies, st.slots, st.logos, st.logoScale, kind]);
function prepare(kind) {
  const key = keyOf(kind);
  if (ready[kind] && ready[kind].key === key) return Promise.resolve(ready[kind].blob);
  if (preparing[kind] && preparing[kind].key === key) return preparing[kind].p;
  const p = (kind === 'pdf' ? makePdf() : kind === 'img' ? makeImg() : kind === 'all' ? makeAll() : makeDocx()).then(blob => { if (keyOf(kind) === key) ready[kind] = { key, blob }; return blob; });
  preparing[kind] = { key, p }; p.catch(() => {}).finally(() => { if (preparing[kind] && preparing[kind].p === p) preparing[kind] = null; });
  return p;
}
const LBL = { pdf: 'Скачать PDF', docx: 'Скачать Word' };
const extOf = kind => kind === 'img' ? 'jpg' : kind === 'all' ? 'pdf' : kind;
async function download(kind, btn) {
  if (!checkMenu()) return;
  const ext = extOf(kind), name = kind === 'all' ? allName() + '.pdf' : fileName(ext), key = keyOf(kind);
  if (ready[kind] && ready[kind].key === key) { if (LBL[kind]) btn.textContent = LBL[kind]; return deliver(ready[kind].blob, name).catch(() => toast('Файл готов — нажмите ещё раз')); }
  let blob = null;
  await busy(btn, async () => { blob = await prepare(kind); });
  if (!blob) return;
  try { await deliver(blob, name); }
  catch (e) { if (LBL[kind]) btn.textContent = kind === 'pdf' ? 'PDF готов — сохранить' : 'Word готов — сохранить'; else toast('Картинка готова — нажмите ещё раз'); }
}
$('#bPdf').onclick = function () { download('pdf', this); };
$('#bDocx').onclick = function () { download('docx', this); };
$('#bImg').onclick = function () { download('img', this); };
$('#bAll').onclick = function () { if (!allKinds().length) return toast('Добавьте блюда'); download('all', this); };
function renderCopies() {
  const n = nCopies();
  $('#bDocx').hidden = n !== 1; $('#docxNote').hidden = n === 1; $('#bAll').hidden = n !== 1;
  const box = $('#slots'); box.hidden = n === 1; box.innerHTML = '';
  const NAMES = n === 2 ? ['Слева', 'Справа'] : ['Слева сверху', 'Справа сверху', 'Слева снизу', 'Справа снизу'];
  for (let i = 0; i < n; i++) {
    const r = document.createElement('div'); r.className = 'slot';
    r.innerHTML = '<div class="sh"><span></span><button class="mv" data-d="-1" aria-label="Поменять с предыдущим">↑</button><button class="mv" data-d="1" aria-label="Поменять со следующим">↓</button></div><div class="seg"></div>';
    r.querySelector('span').textContent = (i + 1) + '. ' + NAMES[i];
    r.querySelectorAll('.mv').forEach(b => { const j = i + +b.dataset.d; b.disabled = j < 0 || j >= n; b.onclick = () => { const t = st.slots[i]; st.slots[i] = st.slots[j]; st.slots[j] = t; persist(); refresh(); }; });
    for (const k of ['lunch', 'vip', 'breakfast']) {
      const b = document.createElement('button'); b.textContent = KIND_NAME[k]; b.classList.toggle('on', st.slots[i] === k);
      b.onclick = () => { st.slots[i] = k; persist(); refresh(); }; r.querySelector('.seg').appendChild(b);
    }
    box.appendChild(r);
  }
  $('#bPdf').classList.toggle('wide', n !== 1);
}
async function openPreview() {
  $('#bPdf').textContent = LBL.pdf; $('#bDocx').textContent = LBL.docx;
  $('#prevTitle').textContent = 'Просмотр · ' + (nCopies() > 1 ? (nCopies() === 2 ? '2 × A5' : '4 × A6') : KIND_NAME[st.kind]);
  $('#zw').classList.remove('z'); open('#shPrev');
  renderCopies(); const { sh, m } = await sheetOf(); drawBig(sh); $('#prevOver').hidden = !m.overflow;
  if (countOf(st.kind)) prepareAll();
}
$('#bPrevThumb').onclick = $('#bPreview').onclick = openPreview;

/* ---------- печать (как в Wi-Fi QR) ---------- */
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
// На iPhone окно печати из приложения на экране «Домой» не открывается — печатаем через «Поделиться» → «Напечатать».
async function printViaShare(btn) {
  const key = keyOf('pdf');
  let blob = ready.pdf && ready.pdf.key === key ? ready.pdf.blob : null;
  if (!blob) { await busy(btn, async () => { blob = await prepare('pdf'); }); if (!blob) return; }
  const file = new File([blob], fileName('pdf'), { type: 'application/pdf' });
  if (!(navigator.canShare && navigator.canShare({ files: [file] }))) return toast('Не получилось открыть печать. Нажмите «Скачать PDF» и выберите «Напечатать»');
  try { await navigator.share({ files: [file] }); }
  catch (e) { if (e && e.name === 'AbortError') return; toast('Файл для печати готов — нажмите «Печать» ещё раз'); }
}
async function printSheet(btn) {
  if (!checkMenu()) return;
  if (IOS) { toast('В открывшемся меню выберите «Напечатать»'); return printViaShare(btn); }
  if (typeof window.print !== 'function') return toast('Печать здесь недоступна. Скачайте PDF и выберите «Напечатать»');
  await busy(btn, async () => {
    const { sh } = await sheetOf();
    const src = document.createElement('canvas'); MN.drawSheet(src, sh, 10);
    let cv = src;
    if (sh.L) { cv = document.createElement('canvas'); cv.width = src.height; cv.height = src.width; const c = cv.getContext('2d'); c.translate(cv.width, 0); c.rotate(Math.PI / 2); c.drawImage(src, 0, 0); }
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    const area = $('#printArea'); area.innerHTML = '';
    const im = new Image(); im.alt = '';
    await new Promise((res, rej) => { im.onload = res; im.onerror = rej; im.src = URL.createObjectURL(blob); });
    area.appendChild(im);
    if (im.decode) await im.decode().catch(() => {});
  });
  if ($('#printArea img')) window.print();
}
let preT = null;
function prebuildPdf() { if (!IOS) return; clearTimeout(preT); preT = setTimeout(() => { if (countOf(st.kind)) prepare('pdf').catch(() => {}); }, 900); }
$('#bPrint').onclick = function () { printSheet(this); };
$('#bPrint2').onclick = function () { printSheet(this); };
window.addEventListener('afterprint', () => { const im = $('#printArea img'); if (im) URL.revokeObjectURL(im.src); $('#printArea').innerHTML = ''; });

/* ---------- листы ---------- */
function open(s) { $(s).hidden = false; }
function close(s) { $(s).hidden = true; }
document.querySelectorAll('.sheet').forEach(sh => {
  sh.addEventListener('click', e => { if (e.target === sh || e.target.closest('[data-close]')) { sh.hidden = true; if (sh.id === 'shCrop') crop = null; } });
});
let tt; function toast(t) { let el = $('.toast'); if (!el) { el = document.createElement('div'); el.className = 'toast'; el.setAttribute('role', 'status'); document.body.appendChild(el); } el.textContent = t; el.hidden = false; clearTimeout(tt); tt = setTimeout(() => el.hidden = true, 3000); }

/* ---------- старт ---------- */
(async () => {
  renderLogos(); setTab(st.tab || 'lunch');
  try { userLogos = await dbAll(); } catch (e) { userLogos = []; }
  st.logos = st.logos.filter(id => findLogo(id)); persist();
  renderLogos(); refresh();
  window.addEventListener('resize', refreshSoon);
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('sw.js').catch(() => {});
  let reloaded = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (reloaded) return; reloaded = true; location.reload(); });
}
