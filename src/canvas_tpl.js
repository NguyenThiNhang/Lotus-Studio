/* Lotus Studio — vẽ lại trang Canva từ dữ liệu layer (tpl/uk.json, tpl/us.json do tools/build_tpl.py sinh).
   Trang: {w,h,bg:{color,img},els:[...]}; phần tử: {t:'text'|'rect'|'shape'|'line'|'group', x,y,w,h, rot, op, ...}.
   Mọi toạ độ tính trên khung 1080×1350; drawPage nhận tỉ lệ S (xem trước .5, thumbnail 240/1080, xuất 2).
   derive(page, spec, env) tạo bản phái sinh: ô ảnh ← ảnh của sale, logo ← bản logo đã chọn (chừa khoảng thở LOGO_CLEAR), {{wa}} ← dòng WhatsApp,
   chữ sửa theo run; chữ role 'logotext' (tên xưởng in cạnh ô logo crop) ẩn đi khi đã thay logo đầy đủ. Chữ dài hơn ô tự co (fitText).
   tplVariants/applyVariant: biến thể cùng bố cục (tông màu Lotus, lật gương, đổi cặp font), lọc tương phản ≥ 4.5 và chồng lấn (overlapIssues).
   Không phụ thuộc studio.js: ảnh/logo/asset được đưa vào qua env. */

// fontRef Canva → font CSS. Chưa rõ tên thật (xem docs/superpowers/specs/2026-12-30-canva-templates-design.md §3) thì dùng font cùng nhóm.
const F_ALICE = 'Alice, Georgia, serif', F_AVO = '"UTM Avo", Jost, Arial, sans-serif', F_SCRIPT = '"Amoresa Aged", "Great Vibes", cursive', F_SANS = 'Jost, Arial, sans-serif';   // không nạp Google Fonts: Inter/Poppins → Jost
const FONT_REFS = {
  'YALBszUSD-E': { family: F_ALICE }, 'YAHWvG0rN-U': { family: F_AVO }, 'YAGL3kvWvaU': { family: F_SCRIPT }, 'YAGL3qRU9qw': { family: F_SCRIPT },
  'YAFdJvSyp_k': { family: F_SANS }, 'YAFdJjbTu24': { family: F_SANS }, 'YAF8uV0E3xY': { family: '"Great Vibes", cursive' },
  'YACgEX27qLg': { family: '"Great Vibes", cursive' }, 'YACgEZ1cb1Q': { family: 'Arimo, Arial, sans-serif' },
  // tên thật đọc từ PPTX Canva xuất ra (assets/canva/manifest.json → fonts): thay bằng font cùng nhóm có sẵn
  'YAFcfknkruY': { family: F_SCRIPT },   // ITC Edwardian Script Bold
  'YAGLy38gVoc': { family: F_SCRIPT },   // New Icon Script
  'YAHNdWPxd6Q': { family: F_SCRIPT },   // Brodille (chữ viết tay)
  'YAFdJporQ7M': { family: F_SANS },     // Alta (sans mảnh, QC "01 -")
  'YAEnS5PguRQ': { family: '"TT Interphases Mono", Consolas, "Courier New", monospace' },   // TT Interphases Mono
  'YAFcf7zkXN0': { family: 'Helvetica, Arial, sans-serif' },   // Helvetica (menu iOS)
  'YAHWvLYGepE': { family: F_AVO },      // UTM Avo 1 Bold
  'YAEnTI0o408': { family: F_SANS },     // TT Commons Pro Bold
  'YAFyL0Ap4GM': { family: F_SANS },     // Rubik Glitch (display)
  'YADrnbQE49o': { family: F_SANS },     // Sunday
  'YACgEcnJpjs': { family: F_AVO },      // League Spartan (chữ không chân đậm)
  'YAGXhLyeE6I': { family: F_SCRIPT },   // Birthstone (script)
  'YADcrjlWrN0': { family: F_SCRIPT },   // The Breaks Script
  'YADipL2pHdc': { family: F_SCRIPT },   // GoodTime Script
  'YALBs0T_l10': { family: F_SCRIPT },   // Pecita (viết tay)
  'YAFdJpCEKCQ': { family: F_ALICE },    // Hatton Bold (serif display)
  'YAEl5FtA9yE': { family: F_ALICE },    // Le Jour Serif
  'YACkoC_IHiw': { family: F_ALICE },    // DejaVu Serif Bold
  'YAFcfxXiw7c': { family: F_SANS },     // Frankfurter Highlight (display tròn đậm)
  // chưa rõ tên (không xuất hiện trong PPTX): chọn theo cỡ/ngữ cảnh trong thiết kế gốc
  'YACkoGNq-XY': { family: F_ALICE }, 'YAFdJnEgsb0': { family: F_ALICE }, 'YAFdtZAC0Mk': { family: F_SANS }, 'YAEtfq3j4CA': { family: F_SCRIPT },
};
const fontFamily = ref => (FONT_REFS[String(ref || '').split(',')[0]] || { family: F_ALICE }).family;
function fontFor(run) {
  const style = run.i ? 'italic ' : '', weight = run.b ? (run.i ? '700' : 'bold') : '400';
  return `${style}${weight} ${run.sz}px ${fontFamily(run.f)}`;
}
const elKey = img => img.rc ? img.id + '_' + Object.entries(img.rc).map(([a, b]) => a.replace('#', '') + '-' + b.replace('#', '')).join('_') : img.id;
const deg = d => (d || 0) * Math.PI / 180;

/* ---------- chữ ---------- */
// Tách run thành từ / khoảng trắng / xuống dòng; gói dòng theo bề rộng; trả về các dòng với vị trí x từng mảnh.
function layoutText(runs, width, measure, opts = {}) {
  const addLS = opts.ls !== false;
  const wOf = (txt, run) => measure(txt, run) + (addLS && run.ls ? run.ls * run.sz * txt.length : 0);
  const paras = [[]];   // mỗi đoạn = mảng token {text, run, w, space}
  runs.forEach((run, ri) => {
    const parts = String(run.s == null ? '' : run.s).split('\n');
    parts.forEach((part, pi) => {
      if (pi > 0) paras.push([]);
      const cur = paras[paras.length - 1];
      if (pi === 0 && cur.length === 0 && run.lm) cur.bullet = run.lm; else if (pi > 0 && run.lm) cur.bullet = run.lm;
      for (const tok of part.match(/\s+|\S+/g) || []) cur.push({ text: tok, run, w: wOf(tok, run), space: /^\s+$/.test(tok) });
    });
    if (!paras[paras.length - 1].run) paras[paras.length - 1].run = run;
  });
  const lines = []; let y = 0, n = 0;
  for (const para of paras) {
    const run0 = (para[0] && para[0].run) || para.run || runs[0] || { sz: 10, lh: 1, al: 'start' };
    const indent = para.bullet ? 1.2 * run0.sz : 0, avail = Math.max(1, width - indent);
    let cur = [], curW = 0;
    const flush = (last) => {
      while (cur.length && cur[cur.length - 1].space) { curW -= cur.pop().w; }
      const sz = Math.max(...cur.map(t => t.run.sz), run0.sz), lh = cur.length ? cur[0].run.lh : run0.lh, h = sz * (lh || 1);
      const al = run0.al || 'start';
      let x = indent, extra = 0;
      if (al === 'center') x = indent + (avail - curW) / 2; else if (al === 'end') x = indent + avail - curW;
      else if (al === 'justify' && !last) { const spaces = cur.filter(t => t.space).length; if (spaces) extra = (avail - curW) / spaces; }
      const items = [];
      for (const t of cur) { if (!t.space) items.push({ x, text: t.text, run: t.run }); x += t.w + (t.space ? extra : 0); }
      lines.push({ y, h, sz, items, align: al, bullet: !!para.bullet, bulletKind: para.bullet, indent, n: para.bullet === 'numbered' ? ++n : 0 });
      y += h; cur = []; curW = 0;
    };
    let i = 0;
    while (i < para.length) {
      const t = para[i];
      if (t.space && !cur.length) { i++; continue; }
      if (cur.length && curW + t.w > avail && !t.space) { flush(false); continue; }
      cur.push(t); curW += t.w; i++;
    }
    flush(true);
  }
  return { lines, height: y };
}

// Chữ cao hơn ô: co cỡ mọi run theo bước FIT_STEP (tối thiểu FIT_MIN), vẫn không vừa thì cắt dòng cuối bằng "…". Chữ vừa ô: giữ nguyên.
const FIT_STEP = .04, FIT_MIN = .55, ELLIPSIS = '…';
const fitTol = boxH => Math.max(1, boxH * .02);   // Canva làm tròn chiều cao khung; sai số nhỏ không coi là tràn
function fitText(runs, width, boxH, measure, opts) {
  let k = 1, rs = runs, L = layoutText(rs, width, measure, opts);
  if (boxH == null || L.height <= boxH + fitTol(boxH)) return { runs: rs, L, scale: 1, truncated: false };
  while (L.height > boxH + fitTol(boxH) && k > FIT_MIN) {
    k = Math.max(FIT_MIN, Math.round((k - FIT_STEP) * 100) / 100);
    rs = runs.map(r => ({ ...r, sz: r.sz * k })); L = layoutText(rs, width, measure, opts);
  }
  let truncated = false;
  if (L.height > boxH + fitTol(boxH)) {
    truncated = true;
    const keep = Math.max(1, L.lines.filter(ln => ln.y + ln.h <= boxH + fitTol(boxH)).length);
    L.lines = L.lines.slice(0, keep); L.height = L.lines.reduce((a, ln) => a + ln.h, 0);
    const ln = L.lines[keep - 1], limit = (ln.indent || 0) + Math.max(1, width - (ln.indent || 0));
    const addLS = !(opts && opts.ls === false), wOf = (txt, run) => measure(txt, run) + (addLS && run.ls ? run.ls * run.sz * txt.length : 0);
    let items = ln.items;
    while (items.length) {
      const it = items[items.length - 1], base = it.text.replace(/…$/, '');
      let txt = base;
      while (txt.length && it.x + wOf(txt + ELLIPSIS, it.run) > limit) txt = txt.slice(0, -1);
      if (txt.length) { items[items.length - 1] = { ...it, text: txt + ELLIPSIS }; break; }
      items = items.slice(0, -1);
    }
    if (!items.length && ln.items.length) items = [{ ...ln.items[0], text: ELLIPSIS }];
    ln.items = items;
  }
  return { runs: rs, L, scale: k, truncated };
}

/** Vẽ khối chữ trong ô rộng w, cao boxH (null: không giới hạn). anchor 'middle' (chữ trong shape) căn giữa dọc; mặc định neo trên như khung chữ Canva. */
function drawTextBlock(x, runs, w, env, boxH, anchor) {
  const hasLS = env && env.nativeLS;
  const measure = (txt, run) => { x.font = fontFor(run); if (hasLS) x.letterSpacing = (run.ls ? run.ls * run.sz : 0) + 'px'; return x.measureText(txt).width; };
  const L = fitText(runs, w, boxH, measure, { ls: !hasLS }).L;
  const y0 = boxH != null && anchor === 'middle' ? Math.max(0, (boxH - L.height) / 2) : 0;
  x.textBaseline = 'alphabetic';
  for (const ln of L.lines) {
    const base = y0 + ln.y + (ln.h - ln.sz) / 2 + ln.sz * .8;
    if (ln.bullet && ln.items.length) {
      const r = ln.items[0].run; x.fillStyle = r.c || '#000'; x.font = fontFor(r);
      if (ln.n) x.fillText(ln.n + '.', 0, base); else { x.beginPath(); x.arc(ln.indent * .35, base - ln.sz * .3, ln.sz * .15, 0, Math.PI * 2); x.fill(); }
    }
    for (const it of ln.items) {
      x.font = fontFor(it.run); x.fillStyle = it.run.c || '#000';
      if (hasLS) x.letterSpacing = (it.run.ls ? it.run.ls * it.run.sz : 0) + 'px';
      if (it.run.ls && !hasLS) { let cx = it.x; for (const ch of it.text) { x.fillText(ch, cx, base); cx += x.measureText(ch).width + it.run.ls * it.run.sz; } }
      else x.fillText(it.text, it.x, base);
      if (it.run.dec === 'underline') { const tw = x.measureText(it.text).width; x.fillRect(it.x, base + it.run.sz * .08, tw, Math.max(1, it.run.sz * .05)); }
    }
  }
  return L;
}

/* ---------- ảnh ---------- */
function drawImageBox(x, src, box, flip, clipW, clipH) {
  const [l, t, w, h, rot] = box;
  x.save();
  if (rot) { x.translate(l + w / 2, t + h / 2); x.rotate(deg(rot)); x.translate(-(l + w / 2), -(t + h / 2)); }
  if (flip && (flip[0] || flip[1])) { x.translate(l + w / 2, t + h / 2); x.scale(flip[0] ? -1 : 1, flip[1] ? -1 : 1); x.translate(-(l + w / 2), -(t + h / 2)); }
  x.drawImage(src, l, t, w, h);
  x.restore();
}
function ghost(x, w, h, env, label) {
  if (!env.ghost) return;
  x.save(); x.globalAlpha *= .9; x.fillStyle = env.ghost; x.globalAlpha *= .08; x.fillRect(0, 0, w, h); x.globalAlpha /= .08;
  x.setLineDash([6, 6]); x.lineWidth = 2; x.strokeStyle = env.ghost; x.strokeRect(1, 1, w - 2, h - 2);
  if (label && w > 60 && h > 30) { x.font = `400 ${Math.max(12, Math.min(w, h) / 8)}px Jost, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(label, w / 2, h / 2); }
  x.restore();
}
// Vẽ phần đổ ảnh (img) vào vùng đã clip kích thước w×h tại gốc toạ độ
function drawFill(x, img, w, h, env) {
  if (img.user != null) { const src = env.photos && env.photos[img.user]; if (src) drawImageBox(x, src, img.box, img.flip); else ghost(x, w, h, env, 'Ảnh'); return; }
  if (img.logo) { const src = env.logoImg; if (src) drawImageBox(x, src, img.box); else ghost(x, w, h, env, 'Logo'); return; }
  if (img.empty) { x.save(); x.globalAlpha *= .5; x.fillStyle = env.paper || '#EFE9DF'; x.fillRect(0, 0, w, h); x.globalAlpha *= 2;
    x.fillStyle = env.ink || '#011E46'; x.font = `500 ${Math.max(14, Math.min(w, h) / 6)}px Jost, Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Ảnh ' + img.empty, w / 2, h / 2); x.restore(); return; }
  const src = env.assets && env.assets[elKey(img)];
  if (src) drawImageBox(x, src, img.box, img.flip); else ghost(x, w, h, env, '');
}

/* ---------- phần tử ---------- */
const isRectPath = d => /^M0 0H(\d+(\.\d+)?)V(\d+(\.\d+)?)H0z$/i.test(d.replace(/\s+/g, ' ').trim());
function tplShapePath(p, el) {
  const [vw, vh] = el.vb || [64, 64], sx = el.w / (vw || 1), sy = el.h / (vh || 1), ox = el.vbo ? -el.vbo[0] : 0, oy = el.vbo ? -el.vbo[1] : 0;
  if (p.cr && isRectPath(p.d)) { const path = new Path2D(); path.roundRect(0, 0, el.w, el.h, Math.min(p.cr, el.w / 2, el.h / 2)); return path; }
  const path = new Path2D(); path.addPath(new Path2D(p.d), new DOMMatrix([sx, 0, 0, sy, ox * sx, oy * sy])); return path;
}
function drawEl(x, el, env) {
  if (!el || !el.t || el.hidden) return;
  x.save();
  const cx = el.x + el.w / 2, cy = el.y + el.h / 2;
  x.translate(cx, cy); if (el.rot) x.rotate(deg(el.rot)); x.translate(-el.w / 2, -el.h / 2);
  if (el.op != null) x.globalAlpha *= el.op;
  try {
    if (el.t === 'rect') {
      x.save(); x.beginPath(); x.rect(0, 0, el.w, el.h); x.clip();
      if (el.img) drawFill(x, el.img, el.w, el.h, env); else if (el.fill) { x.fillStyle = el.fill; x.fillRect(0, 0, el.w, el.h); }
      if (el.st) { x.lineWidth = el.st[0] * 2; x.strokeStyle = el.st[1]; x.strokeRect(0, 0, el.w, el.h); }   // viền nằm trong khung như Canva
      x.restore();
    } else if (el.t === 'shape') {
      x.save(); if (el.mx) { x.translate(el.w, 0); x.scale(-1, 1); }   // mx: hình lật gương trong khung (biến thể lật), chữ bên trong không lật
      for (const p of el.paths || []) {
        const path = tplShapePath(p, el);
        if (p.img) { x.save(); x.clip(path); drawFill(x, p.img, el.w, el.h, env); x.restore(); }
        else if (p.fill) { x.fillStyle = p.fill; x.fill(path); }
        if (p.st && p.st[0]) { x.lineWidth = p.st[0]; x.strokeStyle = p.st[1]; x.stroke(path); }
      }
      x.restore();
      if (el.runs && el.runs.length) drawTextBlock(x, el.runs, el.w, env, el.h, 'middle');
    } else if (el.t === 'text') {
      drawTextBlock(x, el.runs || [], el.w, env, el.h);
    } else if (el.t === 'line') {
      x.restore(); x.save(); if (el.op != null) x.globalAlpha *= el.op;
      x.beginPath(); x.moveTo(el.a[0], el.a[1]); x.lineTo(el.b[0], el.b[1]); x.lineWidth = el.st ? el.st[0] : 1; x.strokeStyle = el.st ? el.st[1] : '#000'; x.stroke();
    } else if (el.t === 'group') {
      x.translate(-el.x, -el.y);   // con dùng toạ độ tuyệt đối
      for (const k of el.kids || []) drawEl(x, k, env);
    }
  } catch (e) { if (env.onError) env.onError(e, el); else console.warn('canvas_tpl', el.t, e); }
  x.restore();
}
/** Vẽ cả trang vào ctx (đã có kích thước page.w*S × page.h*S). env: {assets, photos, logoImg, ghost, paper, ink, nativeLS, onError}. */
function drawPage(x, page, S, env = {}) {
  x.save(); x.scale(S, S);
  if (env.nativeLS == null) env = { ...env, nativeLS: typeof x.letterSpacing === 'string' };
  const bg = page.bg || {};
  if (bg.color) { x.fillStyle = bg.color; x.fillRect(0, 0, page.w, page.h); }
  if (bg.img) { x.save(); x.beginPath(); x.rect(0, 0, page.w, page.h); x.clip(); drawFill(x, bg.img, page.w, page.h, env); x.restore(); }
  for (const el of page.els || []) drawEl(x, el, env);
  x.restore();
}

/* ---------- phái sinh ---------- */
// Khung ảnh cover-fit cho ô w×h với ảnh pw×ph, zoom ≥1, pan px/py ∈ [-1,1] (px=1 → xem mép phải ảnh)
function coverBox(w, h, pw, ph, t) {
  const z = Math.max(1, (t && t.zoom) || 1), k = Math.max(w / pw, h / ph) * z, dw = pw * k, dh = ph * k;
  const px = (t && t.px) || 0, py = (t && t.py) || 0;
  return [(w - dw) / 2 - px * (dw - w) / 2, (h - dh) / 2 - py * (dh - h) / 2, dw, dh];
}
const containBox = (w, h, pw, ph) => { const k = Math.min(w / pw, h / ph), dw = pw * k, dh = ph * k; return [(w - dw) / 2, (h - dh) / 2, dw, dh]; };
// Khoảng thở quanh logo trong ô (mỗi cạnh, theo kích thước ô): ô logo gốc nhiều khi sát tiêu đề ngay dưới, logo đầy đủ contain-fit sẽ chạm chữ.
// tools/check_overlap.py dùng cùng hằng số để kiểm.
const LOGO_CLEAR = .06;
const logoBox = (w, h, L) => { const m = LOGO_CLEAR, b = containBox(w * (1 - 2 * m), h * (1 - 2 * m), L.naturalWidth || L.width, L.naturalHeight || L.height); return [w * m + b[0], h * m + b[1], b[2], b[3]]; };
const imgOf = el => el.img || (el.paths || []).find(p => p.img)?.img;
const setImg = (el, img) => { if (el.img) el.img = img; else { const p = (el.paths || []).find(q => q.img); if (p) p.img = img; } };

/** spec: {photos:{slot→idx}, trans:{slot→{zoom,px,py}}, texts:{'elKey.runIdx'→string}, waNumber, waName}. env: {photos:[canvas], logoImg, market}.
   Trả về bản sao trang với ô ảnh/logo/WhatsApp/chữ đã thay; trang gốc giữ nguyên. Ô ảnh đánh số theo thứ tự xuất hiện (1..n). */
function derive(page, spec, env) {
  const d = JSON.parse(JSON.stringify(page)), roles = (page.meta && page.meta.roles) || {};
  const wa = env.market ? waText(env.market, spec.waName, spec.waNumber) : (spec.waNumber || '');
  let slot = 0;
  const visit = (el, key) => {
    const role = roles[key];
    if (el.t === 'group') { (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); return; }
    const img = imgOf(el);
    if (role === 'photo' && img) {
      const idx = spec.photos ? spec.photos[slot] : undefined, ph = idx != null && env.photos ? env.photos[idx] : null;
      slot++;
      if (ph) setImg(el, { user: idx, box: [...coverBox(el.w, el.h, ph.width, ph.height, spec.trans && spec.trans[slot - 1]), 0], flip: spec.trans && spec.trans[slot - 1] && spec.trans[slot - 1].flip ? [1, 0] : undefined });
      else setImg(el, { empty: slot, box: [0, 0, el.w, el.h, 0] });
    } else if (role === 'logo' && img) {
      const L = env.logoImg, box = L ? logoBox(el.w, el.h, L) : [0, 0, el.w, el.h];
      setImg(el, { logo: true, box: [...box, 0] });
    } else if (role === 'logotext' && env.logoImg) {
      el.hidden = true; (el.runs || []).forEach(r => { r.s = ''; }); return;   // tên xưởng đã có trong file logo đầy đủ: không in hai lần
    }
    if (el.runs) el.runs.forEach((r, ri) => {
      if (r.s === '{{wa}}') r.s = wa;
      const t = spec.texts && spec.texts[key + '.' + ri]; if (t != null) r.s = t;
    });
  };
  d.els.forEach((el, i) => visit(el, String(i)));
  d.slots = slot;
  return d;
}
/** Danh sách ô chữ sửa được của trang: [{key:'3.0', label, text, role}] theo thứ tự trên trang (bỏ wa/price). */
function textFields(page) {
  const roles = (page.meta && page.meta.roles) || {}, out = [];
  const visit = (el, key) => {
    if (el.t === 'group') { (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); return; }
    if (roles[key] === 'wa' || roles[key] === 'price' || roles[key] === 'logotext') return;
    (el.runs || []).forEach((r, ri) => { if (r.s && r.s.trim()) out.push({ key: key + '.' + ri, text: r.s, sz: r.sz }); });
  };
  page.els.forEach((el, i) => visit(el, String(i)));
  return out;
}
const photoSlots = page => { const roles = (page.meta && page.meta.roles) || {}; let n = 0;
  const visit = (el, key) => { if (el.t === 'group') (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); else if (roles[key] === 'photo' && imgOf(el)) n++; };
  page.els.forEach((el, i) => visit(el, String(i))); return n; };

/* ---------- kiểm chồng lấn (bản JS của tools/check_overlap.py) ---------- */
const LOGO_PNG = { w: 1600, h: 730, pad: 21 };   // assets/logo-lotus-*.png: viền trong suốt 21px mỗi cạnh
const WATERMARK_OP = .5;                          // logo mờ hơn mức này là hình chìm: chữ nằm trên là ý đồ bản gốc
function logoInk(el) {
  const m = LOGO_CLEAR, x = el.x + el.w * m, y = el.y + el.h * m, w = el.w * (1 - 2 * m), h = el.h * (1 - 2 * m);
  const k = Math.min(w / LOGO_PNG.w, h / LOGO_PNG.h), cw = LOGO_PNG.w * k, ch = LOGO_PNG.h * k, pad = LOGO_PNG.pad * k;
  return { x: x + (w - cw) / 2 + pad, y: y + (h - ch) / 2 + pad, w: Math.max(1, cw - 2 * pad), h: Math.max(1, ch - 2 * pad) };
}
function textInk(el, pad = 6) {
  const runs = (el.runs || []).filter(r => r.s && r.s.trim()), sz = Math.max(0, ...runs.map(r => r.sz || 0)), lh = (runs[0] && runs[0].lh) || 1;
  const top = Math.max(0, (lh - 1) * sz / 2 + .05 * sz), bot = Math.max(0, (lh - 1) * sz / 2 - .05 * sz);
  return { x: el.x + pad, y: el.y + top, w: Math.max(1, el.w - 2 * pad), h: Math.max(1, el.h - top - bot) };
}
/** [{kind:'logo'|'text', a, b, r}]: chữ đè logo (hộp mực giao > 2%) hoặc chữ đè chữ (> 25% hộp nhỏ hơn). Bỏ qua logotext, logo mờ, phần tử ẩn. */
function overlapIssues(page) {
  const roles = (page.meta && page.meta.roles) || {}, bs = [];
  const visit = (el, key) => {
    if (!el || el.hidden) return;
    if (el.t === 'group') { (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); return; }
    const role = roles[key];
    if (role === 'logotext') return;
    if (role === 'logo') { if ((el.op == null ? 1 : el.op) >= WATERMARK_OP) bs.push({ kind: 'logo', key, ...logoInk(el) }); return; }
    if (el.t === 'text' && (el.runs || []).some(r => r.s && r.s.trim())) bs.push({ kind: 'text', key, ...textInk(el) });
  };
  (page.els || []).forEach((el, i) => visit(el, String(i)));
  const inter = (a, b) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
  const out = [];
  for (let i = 0; i < bs.length; i++) for (let j = i + 1; j < bs.length; j++) {
    const a = bs[i], b = bs[j]; if (a.kind === 'logo' && b.kind === 'logo') continue;
    const kind = a.kind === 'logo' || b.kind === 'logo' ? 'logo' : 'text', r = inter(a, b) / Math.max(1, Math.min(a.w * a.h, b.w * b.h));
    if (r > (kind === 'logo' ? .02 : .25)) out.push({ kind, a: a.key, b: b.key, r: Math.round(r * 100) / 100 });
  }
  return out;
}

/* ---------- màu ---------- */
const hexRGB = c => { let h = String(c || '').trim().replace('#', ''); if (h.length === 3) h = h.split('').map(ch => ch + ch).join(''); if (!/^[0-9a-f]{6}$/i.test(h)) return null; return [0, 2, 4].map(i => parseInt(h.slice(i, i + 2), 16)); };
const lum = c => { const rgb = hexRGB(c); if (!rgb) return null; const [r, g, b] = rgb.map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
/** Tỉ lệ tương phản WCAG giữa hai màu hex (1..21). */
function contrastRatio(a, b) { const la = lum(a), lb = lum(b); if (la == null || lb == null) return 21; const [hi, lo] = la > lb ? [la, lb] : [lb, la]; return (hi + .05) / (lo + .05); }
const colorDist = (a, b) => { const p = hexRGB(a), q = hexRGB(b); if (!p || !q) return Infinity; return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
const sameColor = (a, b) => String(a || '').toLowerCase() === String(b || '').toLowerCase();

/* ---------- biến thể ---------- */
// Bảng màu nhận diện Lotus theo nhóm; chỉ màu cách một mẫu ≤ BRAND_NEAR mới được ánh xạ, màu lạ giữ nguyên.
const BRAND = { light: ['#FDFAF0', '#F7F1E6', '#FFFFFF', '#E8DFD0', '#EFE9DF'], dark: ['#011E46', '#0C0051', '#000000', '#131115'],
  pink: ['#D3215C', '#CF205A', '#DB2260'], soft: ['#FD87BE', '#FFD5E1', '#FDE3EE', '#FF92D5', '#FF66C4'], gold: ['#F0C485'], red: ['#79000D'] };
const BRAND_NEAR = 60;
const TONES = {
  cream: { id: 'tone-cream', name: 'Nền kem', short: 'Kem', paper: '#FDFAF0', ink: '#011E46', pink: '#D3215C', soft: '#FDE3EE', gold: '#F0C485', red: '#79000D' },
  navy: { id: 'tone-navy', name: 'Nền navy', short: 'Navy', paper: '#011E46', ink: '#FDFAF0', pink: '#FD87BE', soft: '#FD87BE', gold: '#F0C485', red: '#F0C485' },
  // chữ hồng đậm trên hồng nhạt chỉ đạt 4.2:1 → chữ nhóm hồng đổi sang navy (pinkText), hình khối vẫn hồng
  pink: { id: 'tone-pink', name: 'Nền hồng nhạt', short: 'Hồng', paper: '#FDE3EE', ink: '#011E46', pink: '#D3215C', pinkText: '#011E46', soft: '#FD87BE', gold: '#F0C485', red: '#79000D' },
};
const brandClass = c => { let best = null, d = BRAND_NEAR; for (const [cls, list] of Object.entries(BRAND)) for (const sw of list) { const k = colorDist(c, sw); if (k <= d) { d = k; best = cls; } } return best; };
const clone = o => JSON.parse(JSON.stringify(o));
/** Danh sách lá theo thứ tự vẽ: [{el, key, inGroup}] (con trong group dùng toạ độ tuyệt đối). */
function leaves(page) {
  const out = [];
  const visit = (el, key) => { if (!el) return; if (el.t === 'group') (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); else out.push({ el, key }); };
  (page.els || []).forEach((el, i) => visit(el, String(i)));
  return out;
}
const fillOf = el => el.t === 'rect' ? (el.img ? 'image' : el.fill || null) : el.t === 'shape' && el.paths && el.paths[0] ? (el.paths[0].img ? 'image' : el.paths[0].fill || null) : null;
/** Màu nền ngay dưới tâm phần tử thứ i trong danh sách lá: màu hex, 'image' (ảnh) hoặc nền trang. */
function surfaceAt(page, ls, i) {
  const t = ls[i].el, cx = t.x + t.w / 2, cy = t.y + t.h / 2;
  for (let j = i - 1; j >= 0; j--) {
    const e = ls[j].el; if (e.hidden || (e.op != null && e.op < .5)) continue;
    const f = fillOf(e); if (!f) continue;
    if (cx >= e.x && cx <= e.x + e.w && cy >= e.y && cy <= e.y + e.h) return f;
  }
  return page.bg && page.bg.img ? 'image' : (page.bg && page.bg.color) || '#FFFFFF';
}
/** Màu "giấy" của trang: màu nền phẳng; null nếu nền là ảnh hoặc có ảnh phủ ≥ 90% trang (không đổi tông được). */
function paperOf(page) {
  if (!page.bg || page.bg.img || !page.bg.color) return null;
  const A = page.w * page.h * .9;
  for (const { el } of leaves(page)) if (!el.hidden && fillOf(el) === 'image' && el.w * el.h >= A && (el.op == null || el.op >= .5)) return null;
  return page.bg.color;
}
/** Đổi tông màu: màu cùng nhóm với giấy → giấy mới, nhóm mực (đối nghịch độ sáng với giấy) → mực mới, hồng/hồng nhạt/vàng/đỏ theo bảng; chữ nằm trên ảnh giữ màu.
   Trả về trang mới hoặc null nếu không đổi được gì. */
function tonePage(page, tone) {
  const T = TONES[tone], paper = paperOf(page); if (!T || !paper) return null;
  const paperCls = brandClass(paper) || 'paper', inkCls = lum(paper) > .5 ? 'dark' : 'light';
  const map = (c, isText) => {
    if (!c) return c;
    const cls = brandClass(c) || (colorDist(c, paper) <= BRAND_NEAR ? paperCls : null);   // nhóm thương hiệu gần nhất trước; màu lạ gần giấy coi là giấy
    let n = null;
    if (cls === paperCls) n = T.paper; else if (cls === inkCls) n = T.ink; else if (cls === 'pink') n = (isText && T.pinkText) || T.pink; else if (cls === 'soft') n = T.soft; else if (cls === 'gold') n = T.gold; else if (cls === 'red') n = T.red;
    return n && !sameColor(n, c) ? n : c;
  };
  const q = clone(page), ls = leaves(q);
  q.bg.color = map(q.bg.color);
  ls.forEach(({ el }, i) => {
    if (el.t === 'rect' && el.fill) el.fill = map(el.fill);
    if (el.st) el.st = [el.st[0], map(el.st[1])];
    for (const p of el.paths || []) { if (p.fill) p.fill = map(p.fill); if (p.st) p.st = [p.st[0], map(p.st[1])]; }
    if (el.runs && el.runs.length && surfaceAt(q, ls, i) !== 'image') el.runs.forEach(r => { if (r.c) r.c = map(r.c, true); });
  });
  return JSON.stringify(q) === JSON.stringify(page) ? null : q;
}
const SYM_PATH = d => { const s = d.replace(/\s+/g, ' ').trim(); return /^M0 0H\d+(\.\d+)?V\d+(\.\d+)?H0z$/i.test(s) || /^M32 0A32 32 0 1 0 32 64A32 32 0 1 0 32 0z$/i.test(s); };
/** Lật gương bố cục: x' = W − x − w cho mọi phần tử (và con trong group), góc xoay đảo, căn lề đảo, hình vector bất đối xứng (không có ảnh) đánh dấu mx.
   Ảnh, hoạ tiết và chữ KHÔNG lật điểm ảnh: ảnh thêu tên, nhãn, chữ trong ảnh phải đọc xuôi (đã thử lật ảnh: chữ "Olivia" thêu bị ngược). */
function mirrorPage(page) {
  const q = clone(page), W = q.w;
  const visit = el => {
    if (!el) return;
    el.x = W - el.x - el.w; if (el.rot) el.rot = -el.rot;
    if (el.t === 'group') { (el.kids || []).forEach(visit); return; }
    if (el.t === 'line') { el.a[0] = W - el.a[0]; el.b[0] = W - el.b[0]; return; }
    if (el.t === 'shape' && !(el.paths || []).some(p => p.img) && !(el.paths || []).every(p => SYM_PATH(p.d || ''))) { if (el.mx) delete el.mx; else el.mx = true; }
    (el.runs || []).forEach(r => { if (r.al === 'start') r.al = 'end'; else if (r.al === 'end') r.al = 'start'; });
  };
  (q.els || []).forEach(visit);
  return q;
}
// Đổi cặp font: tiêu đề Alice ↔ Amoresa Aged (chỉ run cỡ ≥ TITLE_SZ), thân Jost ↔ UTM Avo (mọi cỡ). Giữ phần weight sau dấu phẩy và cỡ chữ.
const TITLE_SZ = 36, REF_ALICE = 'YALBszUSD-E', REF_SCRIPT = 'YAGL3kvWvaU', REF_AVO = 'YAHWvG0rN-U', REF_JOST = 'YAFdJvSyp_k';
function swapFonts(page) {
  const q = clone(page);
  const swap = r => {
    const [ref, ...rest] = String(r.f || '').split(','), fam = fontFamily(ref); let n = null;
    if (fam === F_ALICE && r.sz >= TITLE_SZ) n = REF_SCRIPT; else if (fam === F_SCRIPT) n = REF_ALICE; else if (fam === F_AVO) n = REF_JOST; else if (fam === F_SANS) n = REF_AVO;
    if (n) r.f = [n, ...rest].join(',');
  };
  for (const { el } of leaves(q)) (el.runs || []).forEach(swap);
  return q;
}
/** Độ tương phản của biến thể không được tụt dưới 4.5 ở chỗ bản gốc đạt (chỉ xét chữ trên nền màu phẳng; chữ trên ảnh bỏ qua). */
function contrastOk(orig, variant) {
  const lo = leaves(orig), lv = leaves(variant);
  for (let i = 0; i < lv.length; i++) {
    const el = lv[i].el; if (!el.runs || el.hidden) continue;
    const sv = surfaceAt(variant, lv, i), so = lo[i] ? surfaceAt(orig, lo, i) : null; if (sv === 'image') continue;
    for (let k = 0; k < el.runs.length; k++) {
      const r = el.runs[k]; if (!r.s || !r.s.trim() || !r.c) continue;
      if (contrastRatio(r.c, sv) >= 4.5) continue;
      const ro = lo[i] && lo[i].el.runs && lo[i].el.runs[k];
      if (ro && so && so !== 'image' && contrastRatio(ro.c, so) < 4.5) continue;   // bản gốc cũng thấp: không phải lỗi của biến thể
      return false;
    }
  }
  return true;
}
const VARIANT_DEFS = [
  ...['cream', 'navy', 'pink'].map(t => ({ id: 'tone-' + t, name: TONES[t].name, short: TONES[t].short })),
  { id: 'mirror', name: 'Lật gương', short: 'Lật' }, { id: 'font', name: 'Đổi cặp font', short: 'Font' },
  ...['cream', 'navy', 'pink'].map(t => ({ id: 'tone-' + t + '+mirror', name: TONES[t].name + ' · lật', short: TONES[t].short + '·lật' })),
  { id: 'font+mirror', name: 'Đổi font · lật', short: 'Font·lật' },
];
const MAX_VARIANTS = 8;
/** Áp biến thể theo id ('tone-navy', 'mirror', 'font', hoặc tổ hợp 'tone-navy+mirror'); id rỗng/lạ → trả về chính trang gốc. Không sửa trang gốc. */
function applyVariant(page, id) {
  if (!page || !id) return page;
  let q = page;
  for (const part of String(id).split('+')) {
    if (part === 'mirror') q = mirrorPage(q);
    else if (part === 'font') q = swapFonts(q);
    else if (part.startsWith('tone-') && TONES[part.slice(5)]) { const t = tonePage(q, part.slice(5)); if (t) q = t; }
    else return page;
  }
  return q;
}
const VAR_CACHE = new WeakMap();
/** Biến thể dùng được của một trang: [{id, name, short, apply(page)}], đã lọc trùng, tương phản, chồng lấn; trang gốc đang có chữ đè logo/chữ thì không sinh. */
function tplVariants(page) {
  if (VAR_CACHE.has(page)) return VAR_CACHE.get(page);
  const out = [];
  if (!overlapIssues(page).length) {
    const seen = new Set([JSON.stringify(page)]);
    for (const d of VARIANT_DEFS) {
      const q = applyVariant(page, d.id), s = JSON.stringify(q);
      if (seen.has(s) || overlapIssues(q).length || !contrastOk(page, q)) continue;
      seen.add(s); out.push({ id: d.id, name: d.name, short: d.short, apply: p => applyVariant(p, d.id) });
      if (out.length >= MAX_VARIANTS) break;
    }
  }
  VAR_CACHE.set(page, out);
  return out;
}
/** Tổng số biến thể của một danh sách trang (cho dòng "N mẫu · M biến thể"). */
const variantCount = pages => (pages || []).reduce((a, p) => a + tplVariants(p).length, 0);
