/* Lotus Studio — vẽ lại trang Canva từ dữ liệu layer (tpl/uk.json, tpl/us.json do tools/build_tpl.py sinh).
   Trang: {w,h,bg:{color,img},els:[...]}; phần tử: {t:'text'|'rect'|'shape'|'line'|'group', x,y,w,h, rot, op, ...}.
   Mọi toạ độ tính trên khung 1080×1350; drawPage nhận tỉ lệ S (xem trước .5, thumbnail 240/1080, xuất 2).
   derive(page, spec, env) tạo bản phái sinh: ô ảnh ← ảnh của sale, logo ← bản logo đã chọn, {{wa}} ← dòng WhatsApp, chữ sửa theo run.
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

function drawTextBlock(x, runs, w, env, boxH) {
  const hasLS = env && env.nativeLS;
  const measure = (txt, run) => { x.font = fontFor(run); if (hasLS) x.letterSpacing = (run.ls ? run.ls * run.sz : 0) + 'px'; return x.measureText(txt).width; };
  const L = layoutText(runs, w, measure, { ls: !hasLS });
  const y0 = boxH != null ? Math.max(0, (boxH - L.height) / 2) : 0;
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
  if (!el || !el.t) return;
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
      for (const p of el.paths || []) {
        const path = tplShapePath(p, el);
        if (p.img) { x.save(); x.clip(path); drawFill(x, p.img, el.w, el.h, env); x.restore(); }
        else if (p.fill) { x.fillStyle = p.fill; x.fill(path); }
        if (p.st && p.st[0]) { x.lineWidth = p.st[0]; x.strokeStyle = p.st[1]; x.stroke(path); }
      }
      if (el.runs && el.runs.length) drawTextBlock(x, el.runs, el.w, env, el.h);
    } else if (el.t === 'text') {
      drawTextBlock(x, el.runs || [], el.w, env);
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
      const L = env.logoImg, box = L ? containBox(el.w, el.h, L.naturalWidth || L.width, L.naturalHeight || L.height) : [0, 0, el.w, el.h];
      setImg(el, { logo: true, box: [...box, 0] });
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
    if (roles[key] === 'wa' || roles[key] === 'price') return;
    (el.runs || []).forEach((r, ri) => { if (r.s && r.s.trim()) out.push({ key: key + '.' + ri, text: r.s, sz: r.sz }); });
  };
  page.els.forEach((el, i) => visit(el, String(i)));
  return out;
}
const photoSlots = page => { const roles = (page.meta && page.meta.roles) || {}; let n = 0;
  const visit = (el, key) => { if (el.t === 'group') (el.kids || []).forEach((k, j) => visit(k, key + '.' + j)); else if (roles[key] === 'photo' && imgOf(el)) n++; };
  page.els.forEach((el, i) => visit(el, String(i))); return n; };
