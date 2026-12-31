/* Lotus Studio — kho "Mẫu Canva": nạp tpl/<thị trường>.json, thư viện mẫu, trình sửa phái sinh.
   Dựa trên canvas_tpl.js (vẽ, derive) và các hàm giao diện của studio.js (el, chips, slider, groupBox, waField, exportMany...). */

const TPL = { uk: null, us: null, loading: {} };
const CV = { series: '', q: '' };   // bộ lọc đang chọn trong kho Canva
const CANVA_ASSETS = {};             // bitmap hoạ tiết theo elKey (assets/canva/manifest.json), rỗng thì vẽ ghost khi xem trước

const tplMarket = src => src.split(':')[0].replace(/\d+$/, '');
const findPage = src => (TPL[tplMarket(src)] || []).find(p => p.src === src);
/** Trang của spec đã áp biến thể (spec.variant: '' = gốc, 'tone-navy', 'mirror', 'font', 'tone-kem+mirror'…). Trang gốc trong kho không bị sửa. */
const pageFor = spec => { const p = findPage(spec.tpl); return p && spec.variant ? applyVariant(p, spec.variant) : p; };
const VARIANT_ORIG = ['', 'Gốc', 'Gốc'];
/** Chip biến thể của một trang: [[id, tên đầy đủ, tên ngắn]] bắt đầu bằng Gốc. */
const variantItems = page => [VARIANT_ORIG, ...tplVariants(page).map(v => [v.id, v.name, v.short])];
/** Id biến thể ngẫu nhiên của trang ('' = gốc cũng là một lựa chọn). */
const randomVariantId = page => { const ids = ['', ...tplVariants(page).map(v => v.id)]; return ids[Math.floor(Math.random() * ids.length)]; };
/** Đếm biến thể của cả danh sách theo từng cụm (~3ms/trang lần đầu, có cache) để không khựng giao diện; gọi done(tổng) khi xong. Trả về hàm huỷ. */
function variantCountAsync(pages, done, chunk = 40) {
  let i = 0, total = 0, alive = true;
  const step = () => { if (!alive) return; const end = Math.min(pages.length, i + chunk); for (; i < end; i++) total += tplVariants(pages[i]).length; if (i < pages.length) setTimeout(step, 0); else done(total); };
  step();
  return () => { alive = false; };
}
async function loadTplMarket(id) {
  if (TPL[id]) return TPL[id];
  if (!TPL.loading[id]) TPL.loading[id] = (async () => {
    if (typeof fetch !== 'function' || String(location.protocol).startsWith('file')) throw new Error('Kho mẫu Canva chỉ chạy trên bản web (mở link GitHub Pages); bản một file không nạp được kho này.');
    const r = await fetch('tpl/' + id + '.json', { cache: 'force-cache' });
    if (!r.ok) throw new Error('Không tải được kho mẫu Canva (' + r.status + ').');
    TPL[id] = await r.json(); return TPL[id];
  })().catch(e => { TPL.loading[id] = null; throw e; });
  return TPL.loading[id];
}
const CANVA_FILES = { m: null, loading: null, pending: {} };   // manifest.json: elKey -> tên file; nạp bitmap theo trang (ensureCanvaAssets), không nạp cả kho
async function loadCanvaAssets() {
  if (CANVA_FILES.m) return CANVA_FILES.m;
  if (!CANVA_FILES.loading) CANVA_FILES.loading = (async () => {
    try { const r = await fetch('assets/canva/manifest.json', { cache: 'force-cache' }); if (!r.ok) return {}; const m = await r.json(); CANVA_FILES.m = m.files || {}; return CANVA_FILES.m; }
    catch (e) { return {}; } finally { CANVA_FILES.loading = null; }
  })();
  return CANVA_FILES.loading;
}
/** elKey của mọi ảnh một trang tham chiếu (ô ảnh, hoạ tiết, nền), không trùng. */
function pageAssetKeys(page) {
  const keys = new Set();
  const visit = el => { if (!el) return; if (el.t === 'group') (el.kids || []).forEach(visit); else { if (el.img && el.img.id) keys.add(elKey(el.img)); for (const p of el.paths || []) if (p.img && p.img.id) keys.add(elKey(p.img)); } };
  (page.els || []).forEach(visit);
  if (page.bg && page.bg.img && page.bg.img.id) keys.add(elKey(page.bg.img));
  return [...keys];
}
/** Nạp bitmap hoạ tiết mà trang này cần (có trong manifest, chưa nạp) rồi mới vẽ; lỗi từng ảnh thì bỏ qua (vẽ ghost). */
async function ensureCanvaAssets(page) {
  const files = (await loadCanvaAssets()) || {};
  await Promise.all(pageAssetKeys(page).map(k => {
    if (CANVA_ASSETS[k] || !files[k]) return null;
    if (!CANVA_FILES.pending[k]) CANVA_FILES.pending[k] = loadImage('assets/canva/' + files[k]).then(i => { CANVA_ASSETS[k] = i; }).catch(() => {}).finally(() => { delete CANVA_FILES.pending[k]; });
    return CANVA_FILES.pending[k];
  }));
}
const canvaCount = () => TPL[MARKET.id] ? TPL[MARKET.id].length : '…';
function canvaPages(market, series, q) {
  q = (q || '').trim().toLowerCase();
  return (TPL[market] || []).filter(p => (!series || p.meta.series === series) && (!q || (p.meta.title + ' ' + textFields(p).map(f => f.text).join(' ')).toLowerCase().includes(q)));
}
const TR0 = () => ({ zoom: 1, px: 0, py: 0, rot: 0, flip: false });
const syncMain = s => { const v = Object.values(s.photos); s.main = v.length ? v[0] : 0; };
function newCanvaSpec(src, variant = '') {
  const page = findPage(src), n = page ? photoSlots(page) : 0, photos = {}, trans = {};
  for (let i = 0; i < n; i++) { trans[i] = TR0(); if (i < PS.photos.length) photos[i] = i; }
  const s = { layout: 'canva', tpl: src, variant: variant || '', format: '4:5', theme: PS.theme, filter: 'Gốc', b: 0, c: 0, s: 0, w: 0, sh: 0, photos, trans, slot: 0, texts: {}, covers: [],
    logo: PREF.logo || MARKET.logo, wa: PREF.wa, waNumber: PREF.waNumber, waName: PREF.waName, main: 0 };
  syncMain(s); return s;
}
/** Bỏ ảnh i khỏi danh sách: ô trỏ tới i thành trống, ô trỏ tới ảnh sau i lùi một. */
/** Bản sao mẫu cho từng ảnh (ảnh i làm chính, các ô còn lại xoay vòng), miếng che chỉ giữ ở ảnh chính gốc. Không sửa mẫu gốc. n: tối đa bao nhiêu ảnh. */
function batchSpecs(s, photos, n) {
  const slots = Object.keys(s.photos || {}).length || 1, total = photos.length;
  return photos.slice(0, n == null ? total : n).map((_, i) => { const ph = {}; for (let k = 0; k < slots; k++) ph[k] = (i + k) % total; const sp = { ...s, photos: ph, covers: i === s.main ? s.covers : [] }; syncMain(sp); return sp; });
}
function remapPhotos(s, i) {
  const out = {};
  for (const [slot, idx] of Object.entries(s.photos)) { if (idx === i) continue; out[slot] = idx > i ? idx - 1 : idx; }
  s.photos = out; syncMain(s);
}
/** Môi trường vẽ cho một spec Canva: ảnh đã chỉnh theo ô, logo theo bản chọn, bitmap hoạ tiết, màu ghost. */
function canvaEnv(spec, photos, assets, hi, edited) {
  if (!edited) { edited = []; for (const [slot, idx] of Object.entries(spec.photos || {})) { const p = photos[idx]; if (p && !edited[idx]) { const t = spec.trans[slot] || TR0(); edited[idx] = p.edited(spec, { rot: t.rot || 0, flip: false }, hi); } } }
  const th = THEMES[0], logos = (assets && assets.logos) || {};
  return { photos: edited, logoImg: logos[spec.logo] || logos[MARKET.logo] || null, assets: CANVA_ASSETS, ghost: hi ? null : '#011E46', paper: th.paper, ink: th.ink, market: MARKET };
}
function renderCanva(spec, photos, assets, scale, hi) {
  const page = pageFor(spec), c = mkCanvas(1080 * scale, 1350 * scale), x = c.getContext('2d', { willReadFrequently: true });
  x.scale(scale, scale);
  if (!page) { x.fillStyle = '#FDFAF0'; x.fillRect(0, 0, 1080, 1350); x.fillStyle = '#011E46'; x.font = '500 40px Jost, Arial, sans-serif'; x.textAlign = 'center'; x.fillText('Mẫu ' + spec.tpl + ' chưa nạp', 540, 675); return c; }
  const edited = [];
  for (const [slot, idx] of Object.entries(spec.photos || {})) { const p = photos[idx]; if (p && !edited[idx]) { const t = spec.trans[slot] || TR0(); edited[idx] = p.edited(spec, { rot: t.rot || 0, flip: false }, hi); } }
  const env = canvaEnv(spec, photos, assets, hi, edited);
  const d = derive(page, { ...spec, waNumber: spec.wa === false ? '' : spec.waNumber }, env);
  drawPage(x, d, 1, env);
  (spec.covers || []).forEach(cv => drawCover(x, cv, 1080, 1350));
  return c;
}
function randomCanva() {
  const list = canvaPages(MARKET.id, CV.series, '') .filter(p => !PS.spec || p.src !== PS.spec.tpl);
  if (!list.length) return;
  const pick = list[Math.floor(Math.random() * list.length)], old = PS.spec, fresh = newCanvaSpec(pick.src, randomVariantId(pick));   // mẫu bất kỳ + biến thể bất kỳ
  PS.spec = old && old.layout === 'canva' ? { ...fresh, filter: old.filter, b: old.b, c: old.c, s: old.s, w: old.w, sh: old.sh, logo: old.logo } : fresh;
  photos().then(() => { const p = view.querySelector('.previewBox'); if (p) p.scrollIntoView({ block: 'nearest' }); });
}
const mkBtn = (t, f, cls = 'btn line') => { const b = el('button', { type: 'button', className: cls, textContent: t }); b.onclick = f; return b; };

async function canvaGallery() {
  const run = ++thumbRun, grid = el('div', { className: 'tpl' }), status = el('p', { className: 'sub' }), seriesBar = el('div');
  const search = el('input', { type: 'search', className: 'txt', placeholder: 'Tìm chữ trong mẫu (vd q&a, order, collection)…', value: CV.q, ariaLabel: 'Tìm mẫu' });
  view.append(el('div', {},
    marketChips(), waField(() => photos()),
    el('h3', { textContent: 'Bước 2: chọn mẫu Canva của Lotus' }, typeof helpButton === 'function' ? helpButton('canva-gallery') : ''),
    el('p', { className: 'sub', textContent: 'Mẫu lấy thẳng từ thiết kế Canva của page chính, giữ nguyên vị trí, cỡ, font, màu từng lớp. Bạn chỉ thay ảnh vào ô, sửa chữ, chọn bản logo và điền WhatsApp. Mỗi mẫu có thêm biến thể cùng bố cục (nền kem / navy / hồng nhạt, lật gương, đổi cặp font) — chọn chip trên thẻ trước khi dùng.' }),
    catChips(), seriesBar, el('div', { className: 'bar' }, search, mkBtn('🎲 Mẫu bất kỳ', randomCanva, 'btn')), status, grid));
  status.textContent = 'Đang nạp kho mẫu…'; const work = typeof botWorking === 'function' ? botWorking('Cả đội đang khuân kho mẫu Canva về…') : null; if (work) status.after ? status.after(work) : status.append(work);
  try { await Promise.all([loadTplMarket(MARKET.id), loadCanvaAssets()]); } catch (e) { if (work) work.remove(); status.textContent = e.message; status.className = 'err'; return; }
  if (work) work.remove();
  if (run !== thumbRun) return;
  const series = [...new Set(TPL[MARKET.id].map(p => p.meta.series).filter(Boolean))];
  if (series.length) seriesBar.append(chips([['', 'Tất cả'], ...series.map(s => [s, s])], CV.series, v => { CV.series = v; photos(); }, 'Loạt bài'));
  const scale = 240 / 1080;
  // thẻ mẫu: nút lớn (ảnh xem trước + tên) và hàng chip biến thể nhỏ bên dưới; chip đổi ảnh xem trước và biến thể sẽ dùng khi bấm thẻ
  const addVariantRow = (b, p) => {   // hàng chip chỉ dựng khi thẻ hiện ra (tplVariants ~3ms/trang, kho US 845 trang)
    if (b._row) return; b._row = true;
    const vitems = variantItems(p); if (vitems.length < 2) return;
    const row = el('div', { className: 'bar', role: 'group', style: 'gap:3px;padding:0 6px 6px;flex-wrap:wrap' }); row.setAttribute('aria-label', 'Biến thể của mẫu ' + (p.meta.title || p.src));
    vitems.forEach(([id, name, short]) => { const c = el('button', { type: 'button', className: 'chip', textContent: short, title: name, style: 'padding:1px 7px;min-height:0;font-size:11px' }); c.setAttribute('aria-pressed', id === b._variant);
      c.onclick = () => { b._variant = id; [...row.children].forEach(k => k.setAttribute('aria-pressed', k === c)); render(b, p); }; row.append(c); });
    b.append(row);
  };
  const render = async (b, p) => { try { await ensureCanvaAssets(p); if (run !== thumbRun) return; const c = renderSpec(newCanvaSpec(p.src, b._variant || ''), PS.photos, PS.assets, scale, false);
    [...b._pick.children].filter(k => k.tagName === 'CANVAS').forEach(k => k.remove()); b._pick.prepend(c); addVariantRow(b, p); } catch (e) { console.error(p.src, e); } };
  let io = null;
  if ('IntersectionObserver' in window) io = new IntersectionObserver(es => { if (run !== thumbRun) { io.disconnect(); return; } es.forEach(e => { if (e.isIntersecting) { io.unobserve(e.target); render(e.target, e.target._page); } }); }, { rootMargin: '500px' });
  let stopCount = null;
  const refill = () => {
    const items = canvaPages(MARKET.id, CV.series, CV.q);
    const label = nv => `${items.length} mẫu` + (nv != null ? ` · ${nv} biến thể` : '') + (CV.series ? ` · ${CV.series}` : '') + (CV.q ? ` · "${CV.q}"` : '');
    status.textContent = label(null);
    if (stopCount) stopCount(); stopCount = variantCountAsync(items, nv => { if (run === thumbRun) status.textContent = label(nv); });
    grid.replaceChildren(...items.map(p => {
      const pick = el('button', { type: 'button', ariaLabel: 'Mẫu ' + (p.meta.title || p.src), style: 'display:block;width:100%;padding:0;border:0;background:none;cursor:pointer;font:inherit;color:inherit;text-align:left' },
        el('span', { className: 'lbl', textContent: (p.meta.title || '').slice(0, 40) || '—' }));
      const b = el('div', { className: 'tile' }, pick); b._page = p; b._pick = pick; b._variant = '';
      pick.onclick = () => { PS.spec = newCanvaSpec(p.src, b._variant); photos(); };
      if (io) io.observe(b); return b;
    }));
    if (!io) { const q = [...grid.children]; const step = () => { if (run !== thumbRun || !q.length) return; const b = q.shift(); render(b, b._page); setTimeout(step); }; step(); }
  };
  let tmr; search.oninput = () => { clearTimeout(tmr); tmr = setTimeout(() => { CV.q = search.value; refill(); }, 250); };
  refill();
}

function canvaEditor() {
  thumbRun++;
  const s = PS.spec, base = findPage(s.tpl), out = el('div', { className: 'out' });
  const back = mkBtn('← Chọn mẫu khác', () => { PS.spec = null; photos(); });
  if (!base) { view.append(el('div', { className: 'bar' }, back), el('p', { className: 'err', role: 'alert', textContent: 'Mẫu ' + s.tpl + ' không có trong kho của thị trường này.' })); return; }
  if (s.variant && !tplVariants(base).some(v => v.id === s.variant)) s.variant = '';   // biến thể không còn hợp lệ (vd đổi thị trường) → về gốc
  const page = pageFor(s);
  const vitems = variantItems(base);
  const variantBox = vitems.length > 1 ? groupBox('Biến thể của mẫu', true, el('p', { className: 'sub', textContent: 'Cùng bố cục và ảnh, chỉ đổi tông màu Lotus, lật gương hoặc cặp font. Biến thể nào chữ kém tương phản hay đè lên logo đã được lọc bỏ.' }),
    chips(vitems.map(([id, name]) => [id, name]), s.variant || '', v => { s.variant = v; photos(); }, 'Biến thể')) : '';
  const n = photoSlots(page), preview = el('canvas', { className: 'preview' });
  if (s.slot >= n) s.slot = 0;
  const tr = () => curTrans(s);
  const draw = () => { histSoon(); const c = renderSpec(s, PS.photos, PS.assets, .5, false); preview.width = c.width; preview.height = c.height; preview.getContext('2d').drawImage(c, 0, 0); };
  let timer; const redraw = () => { clearTimeout(timer); timer = setTimeout(draw, 40); };
  const ready = ensureCanvaAssets(page).then(() => { if (PS.spec === s) redraw(); });   // hoạ tiết về sau thì vẽ lại
  let drag = null, coverMode = s.covers.length > 0;
  preview.onpointerdown = e => { const cv = s.covers[s.covers.length - 1]; drag = coverMode && cv ? ['cover', e.clientX, e.clientY, cv.x, cv.y] : ['pic', e.clientX, e.clientY, tr().px, tr().py]; preview.setPointerCapture(e.pointerId); };
  preview.onpointermove = e => { if (!drag) return; const r = preview.getBoundingClientRect(), dx = (e.clientX - drag[1]) / r.width, dy = (e.clientY - drag[2]) / r.height;
    if (drag[0] === 'cover') { const cv = s.covers[s.covers.length - 1]; cv.x = clamp(drag[3] + dx * 100, 0, 100); cv.y = clamp(drag[4] + dy * 100, 0, 100); }
    else { tr().px = clamp(drag[3] - dx * 3, -1, 1); tr().py = clamp(drag[4] - dy * 3, -1, 1); } redraw(); };
  preview.onpointerup = preview.onpointercancel = () => { drag = null; };
  // ô ảnh và ảnh
  const slotChips = n > 1 ? chips(Array.from({ length: n }, (_, i) => [i, `Ô ảnh ${i + 1}` + (s.photos[i] != null ? ` ← ảnh ${s.photos[i] + 1}` : ' (trống)')]), s.slot, v => { s.slot = v; photos(); }, 'Ô ảnh đang chỉnh') : '';
  const photoChips = chips([...PS.photos.map((_, i) => [i, 'Ảnh ' + (i + 1)]), [-1, 'Để trống']], s.photos[s.slot] == null ? -1 : s.photos[s.slot], v => { if (v < 0) delete s.photos[s.slot]; else s.photos[s.slot] = v; syncMain(s); photos(); }, 'Ảnh cho ô này');
  const pIdx = () => s.photos[s.slot];
  const imgBox = groupBox(n ? `Ảnh trong mẫu (${n} ô)` : 'Mẫu này không có ô ảnh', true,
    n ? el('p', { className: 'sub', textContent: 'Chọn ô rồi chọn ảnh cho ô đó. Kéo trên ảnh để dời, phóng to bằng thanh trượt.' }) : el('p', { className: 'sub', textContent: 'Mẫu chữ/hoạ tiết thuần: chỉ sửa chữ, logo và WhatsApp.' }),
    slotChips, n ? photoChips : '',
    n ? slider('Phóng to', 100, 300, Math.round(tr().zoom * 100), v => { tr().zoom = v / 100; redraw(); }) : '',
    n ? el('div', { className: 'bar' }, mkBtn('🧵 Thay vải', () => { if (pIdx() != null) fabricEditor(pIdx(), () => photos()); }, 'btn'), mkBtn('🫧 Làm mờ', () => { if (pIdx() != null) blurEditor(pIdx(), () => photos()); }),
      mkBtn('Xoay 90°', () => { tr().rot = (tr().rot + 90) % 360; redraw(); }), mkBtn('Lật ngang', () => { tr().flip = !tr().flip; redraw(); }), mkBtn('Đặt lại', () => { s.trans[s.slot] = TR0(); photos(); })) : '');
  // chữ
  const fields = textFields(page);
  const areas = fields.map(f => { const a = el('textarea', { className: 'txt', rows: Math.min(6, Math.max(1, (f.text.match(/\n/g) || []).length + 1 + Math.floor(f.text.length / 50))), value: s.texts[f.key] != null ? s.texts[f.key] : f.text, ariaLabel: 'Ô chữ ' + f.key });
    a.oninput = () => { s.texts[f.key] = a.value; redraw(); }; return el('div', { className: 'field' }, el('label', { textContent: `Ô chữ (${Math.round(f.sz)} pt)` }), a); });
  const textBox = groupBox(`Chữ (${fields.length} ô)`, true, ...areas, fields.length ? el('div', { className: 'bar' }, mkBtn('Chữ gốc của mẫu', () => { s.texts = {}; photos(); })) : '',
    el('p', { className: 'sub', textContent: 'Font, cỡ, màu, căn lề giữ như Canva; chữ dài hơn sẽ tự xuống dòng trong khung. Chỉ ghi điều có thật, không ghi giá.' }));
  // màu ảnh
  const filter = el('select', { id: 'filter' }, ...Object.keys(FILTERS).map(f => el('option', { value: f, textContent: f }))); filter.value = s.filter; filter.onchange = () => { s.filter = filter.value; redraw(); };
  const colorBox = groupBox('Màu và ánh sáng ảnh', false, el('div', { className: 'field' }, el('label', { htmlFor: 'filter', textContent: 'Bộ lọc' }), filter),
    ...[['Độ sáng', 'b'], ['Tương phản', 'c'], ['Bão hoà', 's'], ['Ấm lạnh', 'w']].map(([t, k]) => slider(t, -50, 50, s[k], v => { s[k] = v; redraw(); })), slider('Độ nét', 0, 100, s.sh, v => { s.sh = v; redraw(); }),
    mkBtn('Đặt lại màu', () => { Object.assign(s, { filter: 'Gốc', b: 0, c: 0, s: 0, w: 0, sh: 0 }); photos(); }));
  const logoBox = groupBox('Logo và WhatsApp', false,
    chips([['pink', 'Hồng', '#D3215C'], ['navy', 'Navy', '#011E46'], ['gold', 'Vàng', '#F0C485'], ['white', 'Trắng', '#FFFFFF']], s.logo, v => { s.logo = PREF.logo = v; savePref(); redraw(); }, 'Bản logo'),
    waField(() => redraw()),
    el('p', { className: 'sub', textContent: 'Logo nằm đúng ô logo của mẫu Canva; dòng WhatsApp thay vào đúng chỗ mẫu gốc in số.' }));
  const coverInfo = el('p', { className: 'sub' });
  const coverBox = groupBox('Che mặt bé', s.covers.length > 0, el('p', { className: 'sub', textContent: 'Tuỳ chọn. Thêm rồi kéo trên ảnh tới đúng mặt bé.' }),
    el('div', { className: 'bar' }, mkBtn('+ Thêm miếng che', () => { s.covers.push({ x: 50, y: 30, r: 8 }); coverMode = true; redraw(); coverInfo.textContent = 'Đang ở chế độ che mặt: kéo trên ảnh để dời miếng che.'; }),
      mkBtn('Bỏ miếng cuối', () => { s.covers.pop(); coverMode = s.covers.length > 0; redraw(); coverInfo.textContent = ''; }),
      mkBtn('Kéo ảnh / kéo miếng che', () => { coverMode = !coverMode && s.covers.length > 0; coverInfo.textContent = coverMode ? 'Kéo trên ảnh để dời miếng che.' : 'Kéo trên ảnh để dời ảnh.'; })),
    slider('Cỡ miếng che', 3, 20, s.covers.at(-1)?.r ?? 8, v => { const cv = s.covers.at(-1); if (cv) { cv.r = v; redraw(); } }), coverInfo);
  const save = mkBtn('Tải ảnh này', () => ready.then(() => exportMany([s], out)), 'btn');
  const all = PS.photos.length > 1 && n ? mkBtn(`Áp dụng cho cả ${PS.photos.length} ảnh`, () => ready.then(() => exportMany(batchSpecs(s, PS.photos), out))) : '';
  const extra = typeof canvaExportButtons === 'function' ? canvaExportButtons(s, page, out) : [];
  const vname = s.variant ? (vitems.find(v => v[0] === s.variant) || [])[1] : '';
  view.append(el('div', { className: 'bar' }, back, el('span', { className: 'sub', textContent: `Mẫu ${s.tpl}` + (page.meta.series ? ` · ${page.meta.series}` : '') + (page.meta.title ? ` · ${page.meta.title}` : '') + (vname ? ` · ${vname}` : '') })),
    el('div', { className: 'previewBox' }, preview),
    el('div', { className: 'bar', style: 'margin-top:12px' }, mkBtn('🎲 Mẫu Canva khác', randomCanva, 'btn'), save, all, ...extra, mkBtn('⌨ Phím tắt', showKeys)), out,
    variantBox, imgBox, textBox, logoBox, coverBox, colorBox, groupBox('Thị trường', false, marketChips()), typeof lotusBotFillBox === 'function' ? lotusBotFillBox(s, page, out) : '');
  draw();
}
