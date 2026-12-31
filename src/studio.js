/* Lotus Studio — tạo ảnh đăng bài cho Lotus Smock Factory theo BRAND.md (gốc: KE Studio).
   Lõi xử lý ảnh dựa trên tab Ảnh của Vietlink-App (photo.js): người dùng tải ảnh của mình lên, chọn mẫu hoặc bấm 🎲,
   chỉnh rồi tự tải về. Mọi xử lý chạy trên máy người dùng: không AI, không gửi ảnh đi đâu. Logo Lotus luôn có trên ảnh. */

const FORMATS = { '1:1': [1080, 1080], '4:5': [1080, 1350], '9:16': [1080, 1920] };
const EXPORT_W = 2160;   // 2× trang Canva 1080×1350 → 2160×2700

// Màu, font, câu chữ: THEMES/FONTS/LINES/SUBS/TOPS đến từ src/brand.js theo thị trường đang chọn (setMarket).
const FILTERS = {
  'Gốc': {}, 'Sáng sạch': { gain: 1.08, sat: .96, con: 1.02 }, 'Ấm': { warm: .035, sat: 1.1, con: 1.05 }, 'Mềm': { gain: 1.04, sat: .9, con: .94 },
  'Tương phản': { con: 1.18, sat: 1.05 }, 'Đậm màu': { sat: 1.22, con: 1.05 }, 'Pastel': { sat: .8, con: .95, gain: 1.06 }, 'Mát nhẹ': { warm: -.03, sat: .98 },
  'Nắng': { gain: 1.1, warm: .05, sat: 1.08 }, 'Cổ điển': { warm: .05, sat: .78, con: .95 }, 'Nét vải': { con: 1.1, sat: 1.03, sharpen: .6 }, 'Đen trắng': { sat: 0, con: 1.08 },
};
const SAFE = 150;   // vùng logo phía trên (mẫu có dải trắng đầu ảnh)
const R_BOT = 64;   // dải đáy: chữ chân LOTUS SMOCK FACTORY + WhatsApp; bố cục không đặt chữ/ảnh (trừ ảnh phủ kín) vào đây

const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const mkCanvas = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const loadImage = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => no(new Error('Không đọc được ảnh này. Hãy dùng ảnh JPG hoặc PNG.')); i.src = src; });

function fitImage(img, max) {
  const k = Math.min(1, max / Math.max(img.naturalWidth || img.width, img.naturalHeight || img.height));
  const c = mkCanvas((img.naturalWidth || img.width) * k, (img.naturalHeight || img.height) * k), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
// Độ sáng trung bình + điểm nhiều chi tiết nhất (để cắt ảnh lấy đúng chỗ có váy/đường smock)
function measure(src) {
  const w = 240, h = Math.max(1, Math.round(240 * src.height / src.width)), c = mkCanvas(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(src, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  let sum = 0;
  for (let i = 0; i < g.length; i++) { g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2]; sum += g[i]; }
  const cell = 10, cw = Math.ceil(w / cell), ch = Math.ceil(h / cell), e = new Float32Array(cw * ch);
  for (let y = 1; y < h - 1; y++) for (let a = 1; a < w - 1; a++) { const p = y * w + a; e[((y / cell) | 0) * cw + ((a / cell) | 0)] += Math.abs(4 * g[p] - g[p - 1] - g[p + 1] - g[p - w] - g[p + w]); }
  let tx = 0, ty = 0, t = 0;
  for (let y = 0; y < ch; y++) for (let a = 0; a < cw; a++) { const s = e[y * cw + a] ** 2; tx += s * (a + .5) / cw; ty += s * (y + .5) / ch; t += s; }
  return { mean: sum / g.length, focus: t ? [tx / t, ty / t] : [.5, .5] };
}
function gradeCanvas(c, o) {
  const x = c.getContext('2d', { willReadFrequently: true }), w = c.width, h = c.height, im = x.getImageData(0, 0, w, h), d = im.data;
  let total = 0;
  for (let i = 0; i < d.length; i += 16) total += .299 * d[i] + .587 * d[i + 1] + .114 * d[i + 2];
  const avg = o.gain * total / (d.length / 16);
  for (let i = 0; i < d.length; i += 4) {
    let r = d[i] * o.gain, g = d[i + 1] * o.gain, b = d[i + 2] * o.gain;
    const l = .299 * r + .587 * g + .114 * b;
    r = avg + (l + (r - l) * o.sat - avg) * o.con; g = avg + (l + (g - l) * o.sat - avg) * o.con; b = avg + (l + (b - l) * o.sat - avg) * o.con;
    d[i] = r * (1 + o.warm); d[i + 1] = g * (1 + o.warm * .25); d[i + 2] = b * (1 - o.warm);
  }
  if (o.sharpen > 0) {
    const s = new Uint8ClampedArray(d), k = o.sharpen;
    for (let y = 1; y < h - 1; y++) for (let a = 1; a < w - 1; a++) { const p = (y * w + a) * 4;
      for (let n = 0; n < 3; n++) d[p + n] = s[p + n] + k * (4 * s[p + n] - s[p + n - 4] - s[p + n + 4] - s[p + n - w * 4] - s[p + n + w * 4]) * .5; }
  }
  x.putImageData(im, 0, 0);
  return c;
}

/* Một ảnh tải lên: bản nhỏ để xem trước, bản lớn để xuất, và vài bản đã chỉnh trong bộ nhớ đệm. */
class Photo {
  constructor(name, img) { this.name = name; this.lo = fitImage(img, 900); this.hi = fitImage(img, 2400); const m = measure(this.lo); this.mean = m.mean; this.focus = m.focus; this.cache = new Map(); }
  edited(spec, t, hi) {
    const key = [hi ? 'h' : 'l', spec.filter, spec.b, spec.c, spec.s, spec.w, spec.sh, t.rot, t.flip].join('|');
    if (this.cache.has(key)) return this.cache.get(key);
    const src = hi ? this.hi : this.lo, turned = t.rot % 180 !== 0, c = mkCanvas(turned ? src.height : src.width, turned ? src.width : src.height), x = c.getContext('2d', { willReadFrequently: true });
    x.translate(c.width / 2, c.height / 2); x.rotate(t.rot * Math.PI / 180); x.scale(t.flip ? -1 : 1, 1); x.drawImage(src, -src.width / 2, -src.height / 2);
    const f = FILTERS[spec.filter] || {};
    gradeCanvas(c, { gain: clamp(Math.pow(128 / Math.max(this.mean, 1), .4), .88, 1.25) * (f.gain || 1) * (1 + spec.b / 100), con: (f.con || 1) * (1 + spec.c / 100), sat: (f.sat == null ? 1 : f.sat) * (1 + spec.s / 100), warm: (f.warm || 0) + spec.w / 400, sharpen: (f.sharpen || 0) + spec.sh / 100 });
    if (this.cache.size > 5) this.cache.delete(this.cache.keys().next().value);
    this.cache.set(key, c);
    return c;
  }
}

// Vỏ sò (scallop) — kiểu cắt ảnh trong bài Giáng sinh của CATHIE
const scallop = (x, cx, cy, r, n = 16) => { const step = Math.PI * 2 / n, rr = r * Math.sin(step / 2) * 1.05, R = r - rr * .55;
  for (let i = 0; i <= n; i++) { const a0 = i * step - step / 2, mx = cx + R * Math.cos(i * step), my = cy + R * Math.sin(i * step); x.arc(mx, my, rr, a0 - Math.PI / 2.2, a0 + step + Math.PI / 2.2); } x.closePath(); };

/* Công cụ vẽ cho từng mẫu. Kích thước tính trên khung gốc; ảnh thu nhỏ tự co theo. */
function tools(x, spec, W, H, photos, hi) {
  const t = THEMES.find(v => v.id === spec.theme) || THEMES[0], F = FONTS[spec.font] || FONTS[t.font], showText = spec.showText !== false;
  let slot = 0;
  const up = s => F.upper ? String(s).toUpperCase() : s;
  const g = { W, H, B: H - R_BOT, ctx: x, t, a: spec.a, b: spec.b2, c: spec.top, showText, head: false, full: false,
    fill(c, a, b, w, h) { x.fillStyle = c; x.fillRect(a, b, w, h); },
    grad(a, b, w, h, c1, c2) { const v = x.createLinearGradient(0, b, 0, b + h); v.addColorStop(0, c1); v.addColorStop(1, c2); x.fillStyle = v; x.fillRect(a, b, w, h); },
    band() { g.fill(t.dark ? t.paper : '#FFFFFF', 0, 0, W, SAFE); g.head = true; },   // dải đầu ảnh chứa logo
    /* Ảnh kế tiếp vào một hình. Ít ảnh hơn số ô thì lặp lại, mỗi lần cắt khác đi. */
    pic(a, b, w, h, shape) {
      if (a === 0 && b === 0 && w === W && h === H) g.full = true;   // ảnh phủ kín khung → chữ chân vẽ trắng có bóng
      const n = slot++, i = (spec.main + n) % photos.length, p = photos[i], tr = spec.trans[i] || { zoom: 1, px: 0, py: 0, rot: 0, flip: false };
      const c = p.edited(spec, tr, hi), z = tr.zoom * (1 + (n >= photos.length ? .22 * ((n % 3) + 1) : 0));
      const k = Math.max(w / c.width, h / c.height) * z, sw = w / k, sh = h / k;
      const f = tr.rot === 0 && !tr.flip ? p.focus : [.5, .5], jog = n >= photos.length ? (n % 2 ? .12 : -.12) : 0;
      const sx = clamp(f[0] * c.width - sw / 2 + tr.px * c.width / 2 + jog * c.width, 0, c.width - sw), sy = clamp(f[1] * c.height - sh / 2 + tr.py * c.height / 2, 0, c.height - sh);
      x.save(); x.beginPath();
      if (shape === 'circle') x.ellipse(a + w / 2, b + h / 2, w / 2, h / 2, 0, 0, 7);
      else if (shape === 'scallop') scallop(x, a + w / 2, b + h / 2, Math.min(w, h) / 2);
      else if (shape === 'arch') { x.moveTo(a, b + h); x.lineTo(a, b + w / 2); x.arc(a + w / 2, b + w / 2, w / 2, Math.PI, 0); x.lineTo(a + w, b + h); x.closePath(); }
      else if (typeof shape === 'number') x.roundRect(a, b, w, h, shape);
      else if (typeof shape === 'function') shape(x);
      else x.rect(a, b, w, h);
      x.clip(); x.imageSmoothingQuality = 'high';
      x.drawImage(c, sx, sy, sw, sh, a, b, w, h); x.restore();
    },
    poly(c, pts) { x.fillStyle = c; x.beginPath(); pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); },
    box(c, a, b, w, h, lw) { x.strokeStyle = c; x.lineWidth = lw; x.strokeRect(a, b, w, h); },
    round(c, a, b, w, h, r) { x.fillStyle = c; x.beginPath(); x.roundRect(a, b, w, h, r); x.fill(); },
    pill(c, a, b, w, h) { g.round(c, a, b, w, h, h / 2); },
    // hoạ tiết sọc quanh khung (kiểu nền sọc trong ảnh CATHIE)
    stripes(c1, c2, a, b, w, h, step = 26) { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); g.fill(c1, a, b, w, h); x.fillStyle = c2; for (let k = a; k < a + w; k += step * 2) x.fillRect(k, b, step, h); x.restore(); },
    gingham(c, a, b, w, h, step = 36) { x.save(); x.beginPath(); x.rect(a, b, w, h); x.clip(); g.fill('#FFFFFF', a, b, w, h); x.globalAlpha = .35; x.fillStyle = c;
      for (let k = a; k < a + w; k += step * 2) x.fillRect(k, b, step, h); for (let k = b; k < b + h; k += step * 2) x.fillRect(a, k, w, step); x.restore(); },
    font(kind, size) { return F[kind].replace('{s}', size); },
    width(text, size, kind = 'head') { x.font = g.font(kind, size); return x.measureText(kind === 'head' ? up(text) : text).width; },
    /* Căn giữa theo y; tự xuống dòng và thu nhỏ để nằm trong maxW. kind: 'head' (IN HOA đậm) | 'sub' (nghiêng) */
    text(text, cx, y, o = {}) {
      if (!showText || !text) return;
      const kind = o.kind || 'head', lines = o.lines || 2; text = kind === 'head' ? up(text) : String(text);
      let size = (o.size || 76) * (spec.ts / 100), rows;
      for (;;) {
        rows = []; let row = '';
        for (const word of text.split(/\s+/)) { const next = row ? row + ' ' + word : word; if (g.width(next, size, kind) > o.maxW && row) { rows.push(row); row = word; } else row = next; }
        rows.push(row);
        if ((rows.length <= lines && rows.every(r => g.width(r, size, kind) <= o.maxW)) || size < 16) break;
        size -= 2;
      }
      x.font = g.font(kind, size); x.fillStyle = o.color || (kind === 'head' ? t.ink : t.accent); x.textAlign = o.align || 'center'; x.textBaseline = 'middle';
      if (o.stroke) { x.strokeStyle = o.stroke; x.lineWidth = size * .09; x.lineJoin = 'round'; }
      const lh = size * 1.14;
      rows.forEach((r, i) => { const yy = y + (i - (rows.length - 1) / 2) * lh; if (o.stroke) x.strokeText(r, cx, yy); x.fillText(r, cx, yy); });
    },
    chip(text, a, y, o = {}) { if (!showText) return 0; const size = o.size || 32, w = g.width(text, size, 'sub') + size * 1.4, h = size * 1.9; g.pill(o.bg || t.paper, a, y, w, h); g.text(text, a + w / 2, y + h / 2, { size, kind: 'sub', maxW: w, lines: 1, color: o.color || t.ink }); return w; },
  };
  return g;
}

/* Các mẫu: [id, nhóm, vẽ]. Mỗi mẫu là một bố cục; tông màu và khổ ảnh chọn riêng. */
const T = [];
const add = (id, cat, draw, o = {}) => T.push({ id, cat, draw, market: o.market, a: o.a, b2: o.b2, top: o.top });
// mẫu của thị trường đang chọn (mẫu không gắn market dùng cho cả hai)
const tpl = () => T.filter(t => !t.market || t.market === MARKET.id);
const SERIES = 'Series page', FULL = 'Toàn ảnh', BAND = 'Dải chữ', FRAME = 'Khung', SPLIT = 'Chia đôi', SHAPE = 'Hình khối', GRID = 'Ghép ảnh', SPEC = 'Thông tin';
const WHITE_BOX = 'rgba(255,255,255,.86)';
// --- toàn ảnh ---
add('full-bottom', FULL, g => { g.pic(0, 0, g.W, g.H); if (g.showText) g.grad(0, g.B * .6, g.W, g.B * .4, 'rgba(1,30,70,0)', 'rgba(1,30,70,.82)'); g.text(g.a, g.W / 2, g.B - 170, { size: 80, maxW: g.W - 140, color: '#fff' }); g.text(g.b, g.W / 2, g.B - 66, { kind: 'sub', size: 40, maxW: g.W - 140, lines: 1, color: '#fff' }); });
add('full-center', FULL, g => { g.pic(0, 0, g.W, g.H); if (g.showText) g.fill('rgba(1,30,70,.38)', 0, 0, g.W, g.H); g.text(g.a, g.W / 2, g.B / 2, { size: 100, maxW: g.W - 160, lines: 3, color: '#fff' }); g.text(g.b, g.W / 2, g.B / 2 + 170, { kind: 'sub', size: 44, maxW: g.W - 200, lines: 1, color: '#fff' }); });
add('full-tag', FULL, g => { g.pic(0, 0, g.W, g.H); g.chip(g.b, 56, g.B - 130, { size: 34, bg: 'rgba(255,255,255,.9)', color: g.t.dark ? g.t.ink : g.t.accent }); });
add('full-rule', FULL, g => { g.pic(0, 0, g.W, g.H); if (g.showText) { g.grad(0, g.B * .55, g.W, g.B * .45, 'rgba(0,0,0,0)', 'rgba(0,0,0,.55)'); g.fill(g.t.accent, 70, g.B - 270, 10, 180); } g.text(g.a, 108, g.B - 205, { size: 60, maxW: g.W - 180, align: 'left', color: '#fff', lines: 2 }); g.text(g.b, 108, g.B - 112, { kind: 'sub', size: 36, maxW: g.W - 180, align: 'left', color: '#fff', lines: 1 }); });
add('full-corner', FULL, g => { g.pic(0, 0, g.W, g.H); if (g.showText) g.poly(g.t.paper, [[g.W, g.B - 380], [g.W, g.B], [g.W - 380, g.B]]); g.text(g.a, g.W - 140, g.B - 92, { size: 32, maxW: 210, lines: 3 }); });
// --- dải chữ ---
add('band-bottom', BAND, g => { const h = 200; g.pic(0, 0, g.W, g.B - h); g.fill(g.t.paper, 0, g.B - h, g.W, h); g.fill(g.t.accent, 0, g.B - h, g.W, 8); g.text(g.a, g.W / 2, g.B - h * .58, { size: 70, maxW: g.W - 140, lines: 1 }); g.text(g.b, g.W / 2, g.B - h * .2, { kind: 'sub', size: 36, maxW: g.W - 140, lines: 1 }); });
add('band-mid', BAND, g => { const h = 180; g.pic(0, 0, g.W, g.H); if (g.showText) g.fill(WHITE_BOX, 0, g.B * .62, g.W, h); g.text(g.a, g.W / 2, g.B * .62 + h * .42, { size: 70, maxW: g.W - 120, lines: 1 }); g.text(g.b, g.W / 2, g.B * .62 + h * .78, { kind: 'sub', size: 34, maxW: g.W - 120, lines: 1 }); });
add('band-pill', BAND, g => { g.pic(0, 0, g.W, g.H); if (g.showText) { const w = Math.min(g.width(g.a, 50) + 130, g.W - 80); g.pill(g.t.paper, (g.W - w) / 2, g.B - 200, w, 110); } g.text(g.a, g.W / 2, g.B - 145, { size: 50, maxW: g.W - 200, lines: 1 }); });
add('band-double', BAND, g => { const h = 120; g.pic(0, 0, g.W, g.H); if (g.showText) { g.fill(g.t.paper, 0, g.B - h * 2 - 50, g.W, h); g.fill(g.t.dark ? '#FFFFFF' : g.t.ink, 0, g.B - h - 50, g.W, h); } g.text(g.a, g.W / 2, g.B - h * 1.5 - 50, { size: 58, maxW: g.W - 120, lines: 1 }); g.text(g.b, g.W / 2, g.B - h / 2 - 50, { kind: 'sub', size: 42, maxW: g.W - 120, lines: 1, color: g.t.dark ? g.t.paper : '#FFFFFF' }); });
add('band-side', BAND, g => { const w = 250; g.band(); g.pic(0, SAFE, g.W - w, g.B - SAFE); g.fill(g.t.paper, g.W - w, SAFE, w, g.B - SAFE); g.fill(g.t.accent, g.W - w, SAFE, 8, g.B - SAFE); g.text(g.a, g.W - w / 2 + 3, (SAFE + g.B) / 2, { size: 44, maxW: w - 40, lines: 6 }); });
// --- khung ---
add('frame-white', FRAME, g => { g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(30, SAFE, g.W - 60, g.B - SAFE - 30); });
add('frame-polaroid', FRAME, g => { g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(70, SAFE + 30, g.W - 140, g.B - SAFE - 280); g.text(g.a, g.W / 2, g.B - 160, { size: 62, maxW: g.W - 160, lines: 1 }); g.text(g.b, g.W / 2, g.B - 82, { kind: 'sub', size: 38, maxW: g.W - 160, lines: 1 }); });
add('frame-line', FRAME, g => { g.pic(0, 0, g.W, g.H); g.box('#fff', 44, SAFE, g.W - 88, g.B - SAFE - 44, 4); g.text(g.a, g.W / 2, g.B - 130, { size: 66, maxW: g.W - 170, color: '#fff', stroke: 'rgba(0,0,0,.45)' }); });
add('frame-corners', FRAME, g => { g.pic(0, 0, g.W, g.H); const l = 110, m = 52, c = '#FFFFFF'; [[m, SAFE, 1, 1], [g.W - m, SAFE, -1, 1], [m, g.B - m, 1, -1], [g.W - m, g.B - m, -1, -1]].forEach(([a, b, u, v]) => { g.fill(c, u > 0 ? a : a - l, v > 0 ? b : b - 10, l, 10); g.fill(c, u > 0 ? a : a - 10, v > 0 ? b : b - l, 10, l); }); g.text(g.a, g.W / 2, g.B - 150, { size: 60, maxW: g.W - 240, color: '#fff', stroke: 'rgba(0,0,0,.45)' }); });
add('frame-card', FRAME, g => { g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.round(g.t.accent, 110, SAFE + 60, g.W - 160, g.B - SAFE - 290, 24); g.pic(80, SAFE + 30, g.W - 160, g.B - SAFE - 290, 24); g.text(g.a, g.W / 2, g.B - 110, { size: 62, maxW: g.W - 160 }); });
// --- chia đôi ---
add('split-left', SPLIT, g => { const w = g.W * .4; g.band(); g.fill(g.t.paper, 0, SAFE, w, g.B - SAFE); g.pic(w, SAFE, g.W - w, g.B - SAFE); g.text(g.a, w / 2, (SAFE + g.B) / 2 - 40, { size: 58, maxW: w - 60, lines: 5 }); g.text(g.b, w / 2, g.B - 80, { kind: 'sub', size: 28, maxW: w - 40, lines: 2 }); });
add('split-right', SPLIT, g => { const w = g.W * .4; g.band(); g.fill(g.t.paper, g.W - w, SAFE, w, g.B - SAFE); g.pic(0, SAFE, g.W - w, g.B - SAFE); g.text(g.a, g.W - w / 2, (SAFE + g.B) / 2 - 40, { size: 58, maxW: w - 60, lines: 5 }); g.text(g.b, g.W - w / 2, g.B - 80, { kind: 'sub', size: 28, maxW: w - 40, lines: 2 }); });
add('split-panel', SPLIT, g => { const h = g.B * .3; g.pic(0, 0, g.W, g.B - h); g.fill(g.t.paper, 0, g.B - h, g.W, h); g.text(g.a, g.W / 2, g.B - h * .6, { size: 78, maxW: g.W - 140 }); g.text(g.b, g.W / 2, g.B - 62, { kind: 'sub', size: 36, maxW: g.W - 140, lines: 1 }); });
add('split-diag', SPLIT, g => { g.pic(0, 0, g.W, g.H); if (g.showText) g.poly(g.t.paper, [[0, g.B * .52], [g.W * .62, g.B], [0, g.B]]); g.text(g.a, g.W * .2, g.B - 170, { size: 48, maxW: g.W * .32, lines: 4 }); });
// --- hình khối ---
add('shape-circle', SHAPE, g => { const d = Math.min(g.W - 140, g.B - SAFE - 280); g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic((g.W - d) / 2, SAFE + 30, d, d, 'circle'); g.text(g.a, g.W / 2, (SAFE + 30 + d + g.B) / 2, { size: 64, maxW: g.W - 140 }); });
add('shape-arch', SHAPE, g => { const w = g.W - 240; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(120, SAFE + 30, w, g.B - SAFE - 230, 'arch'); g.text(g.a, g.W / 2, g.B - 120, { size: 62, maxW: g.W - 140, lines: 1 }); g.text(g.b, g.W / 2, g.B - 58, { kind: 'sub', size: 34, maxW: g.W - 140, lines: 1 }); });
add('shape-round', SHAPE, g => { g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(60, SAFE + 20, g.W - 120, g.B - SAFE - 210, 48); g.text(g.a, g.W / 2, g.B - 96, { size: 62, maxW: g.W - 140 }); });
add('shape-scallop2', SHAPE, g => { const d = (g.W - 180) / 2, y = SAFE + 40; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(60, y, d, d, 'scallop'); g.pic(120 + d, y, d, d, 'scallop'); g.text(g.a, g.W / 2, (y + d + g.B) / 2, { size: 70, maxW: g.W - 140, lines: 3 }); });
// --- ghép ảnh ---
add('grid-2col', GRID, g => { const w = (g.W - 12) / 2; g.fill('#FFFFFF', 0, 0, g.W, g.H); g.pic(0, 0, w, g.B); g.pic(w + 12, 0, w, g.B); });
add('grid-1and2', GRID, g => { const h = g.B * .62, w = (g.W - 10) / 2; g.fill('#FFFFFF', 0, 0, g.W, g.H); g.pic(0, 0, g.W, h); g.pic(0, h + 10, w, g.B - h - 10); g.pic(w + 10, h + 10, w, g.B - h - 10); });
add('grid-4', GRID, g => { const w = (g.W - 10) / 2, h = (g.B - 10) / 2; g.fill('#FFFFFF', 0, 0, g.W, g.H); g.pic(0, 0, w, h); g.pic(w + 10, 0, w, h); g.pic(0, h + 10, w, h); g.pic(w + 10, h + 10, w, h); });
add('grid-hero3', GRID, g => { const h = g.B * .7, w = (g.W - 20) / 3; g.fill('#FFFFFF', 0, 0, g.W, g.H); g.pic(0, 0, g.W, h); [0, 1, 2].forEach(i => g.pic(i * (w + 10), h + 10, w, g.B - h - 10)); });
add('grid-2text', GRID, g => { const h = 200, w = (g.W - 10) / 2; g.fill(g.t.paper, 0, 0, g.W, g.H); g.pic(0, 0, w, g.B - h); g.pic(w + 10, 0, w, g.B - h); g.text(g.a, g.W / 2, g.B - h * .6, { size: 64, maxW: g.W - 130, lines: 1 }); g.text(g.b, g.W / 2, g.B - h * .22, { kind: 'sub', size: 34, maxW: g.W - 130, lines: 1 }); });
add('grid-stagger', GRID, g => { const w = (g.W - 180) / 2; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(60, SAFE + 30, w, g.B - SAFE - 260, 16); g.pic(120 + w, SAFE + 190, w, g.B - SAFE - 260, 16); g.text(g.a, 60 + w / 2, g.B - 110, { size: 42, maxW: w, lines: 3 }); });
// --- thông tin (đúng sự thật, BRAND.md mục 7) ---
add('spec-chips', SPEC, g => { const h = 240; g.pic(0, 0, g.W, g.B - h); g.fill(g.t.paper, 0, g.B - h, g.W, h); g.text(g.a, g.W / 2, g.B - 172, { size: 56, maxW: g.W - 120, lines: 1 });
  if (g.showText) { const list = ['Hand smocking', 'Free 2D mock-up', 'MOQ 20 pcs']; let total = list.reduce((n, v) => n + g.width(v, 30, 'sub') + 42 + 12, -12), a = (g.W - total) / 2; list.forEach(v => { a += g.chip(v, a, g.B - 104, { size: 30, bg: g.t.dark ? '#FFFFFF' : g.t.ink, color: g.t.dark ? g.t.paper : '#FFFFFF' }) + 12; }); } });
add('spec-list', SPEC, g => { const w = g.W * .44; g.band(); g.fill(g.t.paper, 0, SAFE, w, g.B - SAFE); g.pic(w, SAFE, g.W - w, g.B - SAFE); g.text(g.a, w / 2, SAFE + 120, { size: 46, maxW: w - 60, lines: 3 });
  ['100% hand smocking', 'Hand embroidery', 'Free 2D mock-up', 'Low MOQ · 20 pcs/style', '45–60 day lead time', 'Worldwide shipping'].forEach((v, i) => g.text('• ' + v, 40, SAFE + 280 + i * 70, { kind: 'sub', size: 30, maxW: w - 60, lines: 1, align: 'left', color: g.t.dark ? '#FFFFFF' : '#2B2B2B' })); });
add('spec-site', SPEC, g => { const h = 200; g.pic(0, 0, g.W, g.B - h); g.fill(g.t.paper, 0, g.B - h, g.W, h); g.text('lotussmock.com', g.W / 2, g.B - 128, { kind: 'sub', size: 58, maxW: g.W - 140, lines: 1, color: g.t.ink }); g.text(g.b, g.W / 2, g.B - 58, { kind: 'sub', size: 32, maxW: g.W - 140, lines: 1 }); });
const CATS = [SERIES, FULL, BAND, FRAME, SPLIT, SHAPE, GRID, SPEC];

/* Logo (luôn có, 4 bản nhúng sẵn: hồng, navy, vàng, trắng) + WhatsApp (tuỳ chọn) + che mặt bé (tuỳ chọn). Vẽ sau cùng, không tắt được logo. */
function drawMarks(x, spec, assets, W, H, hadBand, full) {
  const t = THEMES.find(v => v.id === spec.theme) || THEMES[0];
  let variant = assets.logos[spec.logo] ? spec.logo : MARKET.logo;
  if (hadBand && t.dark && (variant === 'pink' || variant === 'navy')) variant = MARKET.logoOnDark;   // dải đầu ảnh tối → bản sáng
  const img = assets.logos[variant], lw = Math.round(W * (spec.logoSize || 30) / 100), lh = Math.round(lw * img.height / img.width);
  const pad = Math.round(lw * .09), pos = spec.logoPos || 'top';
  let lx = (W - lw) / 2, ly = hadBand ? Math.round((SAFE - lh) / 2) : 26 + pad;
  if (pos === 'tl') { lx = 34 + pad; } else if (pos === 'br') { lx = W - lw - 34 - pad; ly = H - lh - 30 - pad; }
  if (!hadBand && variant !== 'white' && spec.logoBg !== false) { x.save(); x.fillStyle = 'rgba(255,255,255,.88)'; x.shadowColor = 'rgba(0,0,0,.12)'; x.shadowBlur = 14; x.beginPath(); x.roundRect(lx - pad, ly - pad, lw + pad * 2, lh + pad * 2, (lh + pad * 2) / 2.2); x.fill(); x.restore(); }
  x.drawImage(img, lx, ly, lw, lh);
  // dải đáy R_BOT px: chữ chân "LOTUS SMOCK FACTORY" + WhatsApp trên cùng một dòng (US ô xanh bên trái, UK dòng nhỏ bên phải); bố cục chừa sẵn dải này
  const onDark = t.dark || full, fy = H - R_BOT / 2, shadow = () => { if (full) { x.shadowColor = 'rgba(0,0,0,.45)'; x.shadowBlur = 10; } };
  const text = spec.wa ? waText(MARKET, spec.waName, spec.waNumber) : '';
  let left = 34, right = W - 34;
  if (text && MARKET.waStyle === 'pill') {
    const size = 24; x.font = `700 ${size}px "UTM Avo", Jost, Arial, sans-serif`;
    const w = x.measureText(text).width + size * 2.6, h = size * 1.85, a = 34, b = fy - h / 2;
    x.save(); x.fillStyle = '#25D366'; x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 8; x.beginPath(); x.roundRect(a, b, w, h, h / 2); x.fill(); x.restore();
    x.save(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.arc(a + size * .95, b + h / 2, size * .42, 0, 7); x.fill();
    x.fillStyle = '#25D366'; x.font = `700 ${size * .8}px Arial, sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('✆', a + size * .95, b + h / 2 + 1);
    x.font = `700 ${size}px "UTM Avo", Jost, Arial, sans-serif`; x.fillStyle = '#FFFFFF'; x.textAlign = 'left'; x.fillText(text, a + size * 1.7, b + h / 2); x.restore();
    left = a + w + 24;
  } else if (text) {
    const size = 24; x.save(); x.font = `400 ${size}px "UTM Avo", Jost, Arial, sans-serif`; x.textAlign = 'right'; x.textBaseline = 'middle'; shadow();
    x.fillStyle = onDark ? '#FFFFFF' : MARKET.themes[0].ink; x.fillText(text, W - 34, fy); right = W - 34 - x.measureText(text).width - 24; x.restore();
  }
  if (spec.footer !== false) {
    x.save(); x.font = '400 24px Alice, Georgia, serif'; x.letterSpacing = '0.3em'; x.textAlign = 'center'; x.textBaseline = 'middle'; shadow();
    let fw = x.measureText(MARKET.footer).width, fs = 24; while (fw > right - left && fs > 14) { fs -= 2; x.font = `400 ${fs}px Alice, Georgia, serif`; fw = x.measureText(MARKET.footer).width; }
    x.fillStyle = onDark ? '#FFFFFF' : t.ink; x.fillText(MARKET.footer, (left + right) / 2 + fs * .15, fy); x.restore();
  }
}
// Che mặt bé (tuỳ chọn): hình tròn hồng Lotus có trái tim trắng
function drawCover(x, c, W, H) {
  const cx = c.x / 100 * W, cy = c.y / 100 * H, r = c.r / 100 * W;
  x.save(); x.fillStyle = '#D3215C'; x.shadowColor = 'rgba(0,0,0,.25)'; x.shadowBlur = r * .15; x.beginPath(); x.arc(cx, cy, r, 0, 7); x.fill(); x.restore();
  const s = r * .55; x.save(); x.fillStyle = '#FFFFFF'; x.beginPath(); x.moveTo(cx, cy + s * .75);
  x.bezierCurveTo(cx - s * 1.2, cy - s * .05, cx - s * .6, cy - s * .95, cx, cy - s * .35); x.bezierCurveTo(cx + s * .6, cy - s * .95, cx + s * 1.2, cy - s * .05, cx, cy + s * .75); x.fill(); x.restore();
}
function renderSpec(spec, photos, assets, scale, hi) {
  if (spec.layout === 'canva') return renderCanva(spec, photos, assets, scale, hi);
  const [W, H] = FORMATS[spec.format], c = mkCanvas(W * scale, H * scale), x = c.getContext('2d', { willReadFrequently: true });
  x.scale(scale, scale);
  const t = THEMES.find(v => v.id === spec.theme) || THEMES[0];
  x.fillStyle = t.paper; x.fillRect(0, 0, W, H);
  const g = tools(x, spec, W, H, photos, hi);
  if (spec.gen) drawGen(g, x, spec); else (tpl().find(v => v.id === spec.layout) || tpl()[0]).draw(g, x);
  (spec.covers || []).forEach(cv => drawCover(x, cv, W, H));
  drawMarks(x, spec, assets, W, H, g.head, g.full);
  return c;
}

/* ---------------- giao diện ---------------- */
const el = (tag, props = {}, ...kids) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(props)) { if (k === 'style') e.style.cssText = v; else if (k in e) e[k] = v; else e.setAttribute(k, v); } e.append(...kids.filter(k => k !== '' && k != null)); return e; };
const store = { get(k, d) { try { const v = localStorage.getItem('lotus-studio:' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } }, set(k, v) { try { localStorage.setItem('lotus-studio:' + k, JSON.stringify(v)); } catch (e) {} } };
const PREF = { market: 'us', format: '4:5', theme: null, logoPos: 'top', logoSize: 30, logo: null, footer: true, wa: true, waNumber: '', waName: '', ...store.get('pref', {}) };
setMarket(PREF.market);
const savePref = () => store.set('pref', { market: PS.market, format: PS.format, theme: PS.theme, season: PS.season, logoPos: PREF.logoPos, logoSize: PREF.logoSize, logo: PREF.logo, footer: PREF.footer, wa: PREF.wa, waNumber: PREF.waNumber, waName: PREF.waName, canvaLink: PREF.canvaLink || '', botUrl: PREF.botUrl || '', lotusBotSid: PREF.lotusBotSid || '' });
const EXPLORE = '✨ Khám phá';
const CANVA = '🎨 Mẫu Canva';   // kho mẫu lấy từ layer Canva (canva_ui.js), nhóm mặc định
// theme lưu từ lần trước có thể thuộc thị trường kia (hoặc app cũ): không có thì lấy theme đầu của thị trường
const PS = { photos: [], assets: null, spec: null, cat: (typeof location !== 'undefined' && String(location.protocol).startsWith('file')) ? EXPLORE : CANVA, market: MARKET.id, format: FORMATS[PREF.format] ? PREF.format : '4:5', theme: THEMES.some(t => t.id === PREF.theme) ? PREF.theme : THEMES[0].id, season: PREF.season || 'all' };
if (!SEASONS[PS.season]) PS.season = 'all';
const newSpec = id => { const t = T.find(v => v.id === id) || {}; return { layout: id, format: PS.format, theme: PS.theme, filter: 'Gốc', b: 0, c: 0, s: 0, w: 0, sh: 0,
  a: t.a || LINES[Math.max(0, tpl().findIndex(v => v.id === id)) % LINES.length], b2: t.b2 || SUBS[0], top: t.top || TOPS[0], ts: 100, showText: true, main: 0,
  logoPos: PREF.logoPos, logoSize: PREF.logoSize, logo: PREF.logo || MARKET.logo, footer: PREF.footer !== false, wa: PREF.wa, waNumber: PREF.waNumber, waName: PREF.waName, covers: [],
  trans: PS.photos.map(() => ({ zoom: 1, px: 0, py: 0, rot: 0, flip: false })) }; };
let view;
// ô nhập số WhatsApp dùng chung cho thư viện mẫu và trình chỉnh: gõ một lần, mọi mẫu (kể cả khi bấm 🎲) đều in số này
function waField(onChange) {
  const num = el('input', { type: 'tel', className: 'txt', value: PREF.waNumber, maxLength: 24, placeholder: 'vd +84 912 345 678', ariaLabel: 'Số WhatsApp của bạn' });
  const name = el('input', { type: 'text', className: 'txt', value: PREF.waName, maxLength: 24, placeholder: 'vd Ariana', ariaLabel: 'Tên sale' });
  const on = el('input', { type: 'checkbox', checked: PREF.wa });
  let tmr; const apply = () => { PREF.waNumber = num.value.trim(); PREF.waName = name.value.trim(); PREF.wa = on.checked; savePref(); if (PS.spec) { PS.spec.waNumber = PREF.waNumber; PS.spec.waName = PREF.waName; PS.spec.wa = PREF.wa; } clearTimeout(tmr); tmr = setTimeout(onChange, 350); };
  num.oninput = name.oninput = apply; on.onchange = apply;
  num.id = 'waNumber';
  return el('div', { className: 'field waBox' }, el('label', { htmlFor: 'waNumber', textContent: 'Số WhatsApp của bạn (in lên ảnh)' }, typeof helpButton === 'function' ? helpButton('whatsapp') : ''), num,
    el('label', { textContent: 'Tên sale (US in "Ms. Tên", UK chỉ in số)' }), name,
    el('div', { className: 'ticks' }, el('label', {}, on, ' In số này lên ảnh')),
    el('p', { className: 'sub', textContent: 'Mỗi người tự nhập số và tên của mình. App nhớ trên máy này và giữ nguyên khi đổi mẫu hay bấm 🎲. Để trống số thì ảnh không có WhatsApp.' }));
}
// spec lưu/undo có thể thuộc thị trường kia: quy mẫu, mùa, bảng màu về thị trường đang chọn (mẫu sinh giữ nguyên)
const specForMarket = sp => { if (!sp) return sp; const o = { ...sp };
  if (o.layout === 'canva') return o.tpl && o.tpl.split(':')[0].replace(/\d+$/, '') === MARKET.id ? o : null;
  if (!o.gen && !tpl().some(t => t.id === o.layout)) o.layout = tpl()[0].id;
  if (!SEASONS[o.season]) o.season = 'all'; if (!THEMES.some(t => t.id === o.theme)) o.theme = THEMES[0].id; return o; };
// nút chọn thị trường: đổi cả bảng màu, font, logo, câu chữ, mùa và kho mẫu; đang chỉnh thì về thư viện (spec cũ thuộc thị trường kia)
function marketChips() {
  return chips(MARKET_IDS.map(id => [id, MARKETS[id].flag + ' ' + MARKETS[id].name]), PS.market, v => {
    if (v === PS.market) return;
    PREF.market = PS.market = v; setMarket(v); PS.theme = THEMES[0].id; PS.season = 'all'; PREF.logo = null; PS.spec = null; randomBag = []; histReset(); savePref(); photos();
  }, 'Thị trường');
}
const newSeed = () => (Math.random() * 2 ** 31) >>> 0;
// mẫu sinh: giữ phần người dùng đã chỉnh (ảnh, màu ảnh, logo, che mặt), đổi phần thiết kế
const newGen = (seed, keep = {}, base = null) => { const g = genSpec(seed, PS.season, PS.format, keep); const b = base || newSpec(tpl()[0].id); return { ...b, ...g, layout: 'gen', format: PS.format, wa: PREF.wa, waNumber: PREF.waNumber, waName: PREF.waName }; };
const userText = (sp, k) => { const all = Object.values(SEASONS).flatMap(S => [...S.heads, ...S.subs, ...S.tops]).concat(T.flatMap(t => [t.a, t.b2, t.top])); return sp && sp[k] && !all.includes(sp[k]); };

async function loadAssets() {
  if (PS.assets) return PS.assets;
  // Amoresa Aged (thương mại) có thể chưa được chép vào assets/fonts/: lỗi nạp không chặn vẽ, chữ dùng font dự phòng (UTM Avo nhúng sẵn)
  await Promise.all(['400 40px Alice', '400 40px Jost', '400 40px "Great Vibes"', '400 40px "Amoresa Aged"', '400 40px "UTM Avo"', '700 40px "UTM Avo"'].map(f => document.fonts.load(f).catch(() => null)));
  const logos = {};
  await Promise.all(Object.entries(LOTUS_LOGOS).map(async ([k, src]) => { logos[k] = await loadImage(src); }));
  PS.assets = { logos };
  return PS.assets;
}
// Ảnh iPhone thường là HEIC: Safari mở được, Chrome/Edge trên PC thì đổi sang JPG ngay trên máy bằng heic2any (tải lần đầu từ CDN).
const isHeic = f => /image\/hei[cf]/i.test(f.type) || /\.hei[cf]$/i.test(f.name);
let heicLib = null;
const loadHeic = () => heicLib || (heicLib = new Promise((ok, no) => {
  const s = document.createElement('script'); s.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
  s.onload = () => window.heic2any ? ok(window.heic2any) : no(new Error('x')); s.onerror = () => no(new Error('x')); document.head.append(s);
}).catch(() => { heicLib = null; throw new Error('Không tải được bộ đọc ảnh HEIC. Kiểm tra mạng rồi thử lại.'); }));
async function readPhoto(f) {
  const open = async blob => { const u = URL.createObjectURL(blob); try { return await loadImage(u); } finally { URL.revokeObjectURL(u); } };
  if (!isHeic(f)) return open(f);
  try { return await open(f); } catch (e) {}
  const conv = await loadHeic(); let out;
  try { out = await conv({ blob: f, toType: 'image/jpeg', quality: 0.92 }); } catch (e) { throw new Error('Không đọc được ảnh HEIC ' + f.name + '. Hãy thử ảnh khác hoặc đổi sang JPG.'); }
  return open(Array.isArray(out) ? out[0] : out);
}
function slider(label, min, max, value, onInput, step = 1) {
  const id = 'r' + Math.random().toString(36).slice(2), r = el('input', { type: 'range', id, min, max, step, value }), v = el('span', { className: 'val', textContent: value });
  r.oninput = () => { v.textContent = r.value; onInput(+r.value); };
  return el('div', { className: 'range' }, el('label', { htmlFor: id, textContent: label }), r, v);
}
function chips(items, current, onPick, label) {
  const bar = el('div', { className: 'bar', role: 'group' }); bar.setAttribute('aria-label', label);
  items.forEach(([v, t, sw]) => { const b = el('button', { type: 'button' }, ...(sw ? [el('i', { className: 'sw', style: `background:${sw}` })] : []), t); b.setAttribute('aria-pressed', v === current); b.onclick = () => onPick(v); bar.append(b); });
  return bar;
}
const groupBox = (title, open, ...kids) => { const d = el('details', { className: 'card', open }); const sm = el('summary', { textContent: title }); const topic = GROUP_HELP[title.replace(/ \(.*$/, '')]; if (topic && typeof helpButton === 'function') sm.append(helpButton(topic)); d.append(sm, ...kids); return d; };
/* Tiêu đề mục → chủ đề hướng dẫn của Lotus Bot (nút "?" trên summary). */
const GROUP_HELP = { 'Cắt, xoay, lật': 'editor-photo', 'Màu và ánh sáng': 'editor-photo', 'Màu và ánh sáng ảnh': 'editor-photo', 'Ảnh trong mẫu': 'editor-photo', 'Mẫu này không có ô ảnh': 'editor-photo', 'Chữ': 'editor-text', 'Thị trường, khổ và tông màu': 'market', 'Thị trường': 'market', 'Logo và WhatsApp': 'logo', 'Che mặt bé': 'cover', 'Đổi từng phần của mẫu': 'templates' };
const themeChips = (cur, pick) => chips(THEMES.map(t => [t.id, t.name, t.paper === '#FFFFFF' ? t.ink : t.paper]), cur, pick, 'Tông màu');
const formatChips = (cur, pick) => chips(Object.keys(FORMATS).map(k => [k, k === '4:5' ? '4:5 Dọc' : k === '1:1' ? '1:1 Vuông' : '9:16 Story']), cur, pick, 'Khổ ảnh');

async function photos() {
  histSoon();
  const input = el('input', { type: 'file', id: 'files', multiple: true, accept: 'image/*,.heic,.heif' }), msg = el('div');
  input.onchange = async () => {
    const list = [...input.files]; if (!list.length) return;
    if (PS.photos.length + list.length > 12) { msg.replaceChildren(el('p', { className: 'err', role: 'alert', textContent: 'Tối đa 12 ảnh mỗi lần.' })); return; }
    const work = typeof botWorking === 'function' ? botWorking('Đang đọc ảnh...') : el('p', { textContent: 'Đang đọc ảnh...' }); msg.replaceChildren(work);
    try { for (let i = 0; i < list.length; i++) { const f = list[i]; if (work.say) { work.say(isHeic(f) ? 'Đang đổi ảnh HEIC ' + f.name + ' sang JPG...' : `Đang đọc ảnh ${i + 1}/${list.length}...`); work.set(i / list.length); } else if (isHeic(f)) msg.replaceChildren(el('p', { textContent: 'Đang đổi ảnh HEIC ' + f.name + ' sang JPG...' })); PS.photos.push(new Photo(f.name, await readPhoto(f))); } PS.spec = null; photos(); }
    catch (e) { msg.replaceChildren(el('p', { className: 'err', role: 'alert', textContent: e.message })); }
  };
  const upload = el('label', { className: 'drop', htmlFor: 'files' }, el('b', { textContent: PS.photos.length ? '+ Thêm ảnh' : 'Bước 1: chọn ảnh sản phẩm của bạn' }, typeof helpButton === 'function' ? helpButton('photos') : ''), el('span', { textContent: 'JPG, PNG hoặc HEIC · tối đa 12 ảnh · ảnh xử lý ngay trên máy, không gửi đi đâu (trừ khi bạn nhờ Lotus Bot gửi vào Canva)' }), input);
  if (!PS.photos.length) { view.replaceChildren(upload, msg); return; }
  await loadAssets();
  const strip = el('div', { className: 'strip' }, ...PS.photos.map((p, i) => { const d = el('div', { className: 'mini' }), c = mkCanvas(84, 84); const k = Math.max(84 / p.lo.width, 84 / p.lo.height); c.getContext('2d').drawImage(p.lo, (84 - p.lo.width * k) / 2, (84 - p.lo.height * k) / 2, p.lo.width * k, p.lo.height * k);
    const x = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Bỏ ảnh ' + p.name }); x.onclick = () => { PS.photos.splice(i, 1); PS.spec = null; photos(); }; d.append(c, x); return d; }));
  view.replaceChildren(upload, msg, strip);
  if (PS.spec) editor(); else gallery();
}
let thumbRun = 0, randomBag = [];
/* Đi qua mọi bố cục × tông màu một lượt, thứ tự ngẫu nhiên, rồi mới lặp. Chỉ đổi bản xem trước, không tự xuất ảnh. */
function nextRandom(current) {
  if (!randomBag.length) { randomBag = tpl().flatMap(t => THEMES.map(c => [t.id, c.id])); for (let i = randomBag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [randomBag[i], randomBag[j]] = [randomBag[j], randomBag[i]]; } }
  let at = randomBag.findIndex(p => !current || p[0] !== current.layout); if (at < 0) at = 0;
  return randomBag.splice(at, 1)[0];
}
function randomize() {
  if (PS.spec ? PS.spec.layout === 'canva' : PS.cat === CANVA) return randomCanva();
  if (PS.cat === EXPLORE || PS.spec?.gen) {   // mẫu sinh: vô tận
    const old = PS.spec, g = newGen(newSeed(), {}, old);
    if (old) { for (const k of ['a', 'b2', 'top']) if (userText(old, k)) g[k] = old[k]; }
    PS.spec = g; photos().then(() => { const p = view.querySelector('.previewBox'); if (p) p.scrollIntoView({ block: 'nearest' }); }); return;
  }
  const old = PS.spec, [layout, theme] = nextRandom(old), fresh = newSpec(layout);
  PS.spec = old ? { ...old, wa: PREF.wa, waNumber: PREF.waNumber, waName: PREF.waName, layout, theme, a: userText(old, 'a') ? old.a : fresh.a, b2: userText(old, 'b2') ? old.b2 : fresh.b2, top: fresh.top } : { ...fresh, theme };   // giữ chữ người dùng tự gõ
  photos().then(() => { const p = view.querySelector('.previewBox'); if (p) p.scrollIntoView({ block: 'nearest' }); });
}
const randomButton = label => { const b = el('button', { type: 'button', className: 'btn', textContent: label }); b.onclick = randomize; return b; };
const fmtN = n => n.toLocaleString('vi-VN');
// tên file xuất: Lotus_<US|UK>_<ảnh>_<mẫu>_<tông>.jpg; mẫu Canva: c<trang> (us1: cb<trang>)
const tplTag = src => 'c' + src.replace('us1:', 'b').replace(/^\w+:/, '');
const exportName = (s, photoName) => `Lotus_${MARKET.id.toUpperCase()}_${photoName.replace(/\.[^.]+$/, '').replace(/[^\w-]+/g, '_')}_${s.layout === 'canva' ? tplTag(s.tpl) : s.layout}_${s.theme}.jpg`;
// khung ảnh đang chỉnh: mẫu Canva theo ô ảnh (slot), mẫu cũ theo ảnh chính
const curTrans = s => s.layout === 'canva' ? (s.trans[s.slot] || (s.trans[s.slot] = { zoom: 1, px: 0, py: 0, rot: 0, flip: false })) : s.trans[s.main];
const catChips = () => chips([[CANVA, `${CANVA} (${canvaCount()})`], [EXPLORE, `${EXPLORE} (vô tận)`], ...CATS.map(c => [c, `${c} (${tpl().filter(t => t.cat === c).length})`])], PS.cat, v => { PS.cat = v; photos(); }, 'Nhóm mẫu');
// Khám phá: mỗi lần cuộn tới cuối lại sinh thêm mẫu mới, không bao giờ hết
function explore() {
  const run = ++thumbRun, grid = el('div', { className: 'tpl' }), more = el('button', { type: 'button', className: 'btn line', style: 'width:100%;margin:14px 0', textContent: 'Xem thêm mẫu' });
  view.append(el('div', {},
    marketChips(), waField(() => photos()),
    el('div', { className: 'bar' }, randomButton('🎲 Ngẫu nhiên')),
    el('h3', { textContent: `Bước 2: chọn mẫu — hơn ${fmtN(genCount())} kiểu kết hợp, cuộn mãi không hết` }, typeof helpButton === 'function' ? helpButton('templates') : ''),
    el('p', { className: 'sub', textContent: `${SK_IDS.length} bố cục × ${SHAPES_BOX.length + 2} hình cắt ảnh × ${TEXT_STYLES.length} kiểu chữ × ${DECORS.length} hoạ tiết × ${THEMES.length} bảng màu × 4 font, theo mùa lễ. Bấm vào mẫu để chỉnh; trong lúc chỉnh có nút đổi riêng từng phần.` }),
    chips(Object.entries(SEASONS).map(([k, v]) => [k, v.name]), PS.season, v => { PS.season = v; savePref(); photos(); }, 'Mùa lễ'),
    formatChips(PS.format, v => { PS.format = v; savePref(); photos(); }),
    catChips(), grid, more));
  const [W] = FORMATS[PS.format], scale = 240 / W, queue = [];
  const batch = () => { for (let i = 0; i < 18; i++) { const sp = newGen(newSeed()), b = el('button', { type: 'button', className: 'tile', ariaLabel: 'Mẫu ' + SK_NAMES[sp.sk] }); b.onclick = () => { PS.spec = sp; photos(); }; grid.append(b); queue.push([sp, b]); } pump(); };
  let busy = false;
  const pump = () => { if (busy) return; busy = true; const step = () => { if (run !== thumbRun || !queue.length) { busy = false; return; } const [sp, b] = queue.shift(); try { b.append(renderSpec(sp, PS.photos, PS.assets, scale, false)); } catch (e) { console.error(sp, e); b.remove(); } setTimeout(step); }; step(); };
  more.onclick = batch;
  if ('IntersectionObserver' in window) { const io = new IntersectionObserver(es => { if (run !== thumbRun) { io.disconnect(); return; } if (es.some(e => e.isIntersecting) && queue.length < 6) batch(); }, { rootMargin: '600px' }); io.observe(more); }
  batch();
}
function gallery() {
  if (PS.cat === CANVA) return canvaGallery();
  if (PS.cat === EXPLORE) return explore();
  const run = ++thumbRun, grid = el('div', { className: 'tpl' }), ids = tpl().filter(t => t.cat === PS.cat);
  view.append(el('div', {},
    marketChips(), waField(() => photos()),
    el('div', { className: 'bar' }, randomButton('🎲 Ngẫu nhiên')),
    el('h3', { textContent: `Bước 2: chọn mẫu (${tpl().length} bố cục × ${THEMES.length} tông màu = ${tpl().length * THEMES.length} mẫu)` }, typeof helpButton === 'function' ? helpButton('templates') : ''),
    formatChips(PS.format, v => { PS.format = v; savePref(); photos(); }),
    themeChips(PS.theme, v => { PS.theme = v; savePref(); photos(); }),
    catChips(),
    grid));
  const [W] = FORMATS[PS.format], scale = 240 / W, queue = ids.map(t => { const b = el('button', { type: 'button', className: 'tile', ariaLabel: 'Mẫu ' + t.id }); b.onclick = () => { PS.spec = newSpec(t.id); photos(); }; grid.append(b); return [t, b]; });
  const next = () => { if (run !== thumbRun || !queue.length) return; const [t, b] = queue.shift(); try { b.append(renderSpec(newSpec(t.id), PS.photos, PS.assets, scale, false)); } catch (e) { console.error(t.id, e); } setTimeout(next); };
  next();
}
function editor() {
  if (PS.spec.layout === 'canva') return canvaEditor();
  thumbRun++;
  const s = PS.spec, preview = el('canvas', { className: 'preview' }), out = el('div', { className: 'out' });
  const draw = () => { histSoon(); const c = renderSpec(s, PS.photos, PS.assets, .5, false); preview.width = c.width; preview.height = c.height; preview.getContext('2d').drawImage(c, 0, 0); };
  let timer; const redraw = () => { clearTimeout(timer); timer = setTimeout(draw, 40); };
  const tr = () => s.trans[s.main];
  // kéo trên ảnh: dời ảnh, hoặc dời miếng che mặt nếu đang ở chế độ che mặt
  let drag = null;
  preview.onpointerdown = e => { const cv = s.covers[s.covers.length - 1]; drag = coverMode && cv ? ['cover', e.clientX, e.clientY, cv.x, cv.y] : ['pic', e.clientX, e.clientY, tr().px, tr().py]; preview.setPointerCapture(e.pointerId); };
  preview.onpointermove = e => { if (!drag) return; const r = preview.getBoundingClientRect(), dx = (e.clientX - drag[1]) / r.width, dy = (e.clientY - drag[2]) / r.height;
    if (drag[0] === 'cover') { const cv = s.covers[s.covers.length - 1]; cv.x = clamp(drag[3] + dx * 100, 0, 100); cv.y = clamp(drag[4] + dy * 100, 0, 100); }
    else { tr().px = clamp(drag[3] - dx, -1, 1); tr().py = clamp(drag[4] - dy, -1, 1); } redraw(); };
  preview.onpointerup = preview.onpointercancel = () => { drag = null; };
  const main = PS.photos.length > 1 ? el('div', { className: 'field' }, chips(PS.photos.map((_, i) => [i, 'Ảnh ' + (i + 1)]), s.main, v => { s.main = v; photos(); }, 'Ảnh chính')) : '';
  const btn = (t, f, cls = 'btn line') => { const b = el('button', { type: 'button', className: cls, textContent: t }); b.onclick = f; return b; };
  const imgBox = groupBox('Cắt, xoay, lật', true, main, slider('Phóng to', 100, 300, Math.round(tr().zoom * 100), v => { tr().zoom = v / 100; redraw(); }), el('p', { className: 'sub', textContent: 'Kéo trực tiếp trên ảnh để đổi vị trí.' }),
    el('div', { className: 'bar' }, btn('🧵 Thay vải (giữ nếp gấp)', () => fabricEditor(s.main, () => photos()), 'btn'), btn('🫧 Làm mờ (tên khách, logo)', () => blurEditor(s.main, () => photos())), btn('Xoay 90°', () => { tr().rot = (tr().rot + 90) % 360; redraw(); }), btn('Lật ngang', () => { tr().flip = !tr().flip; redraw(); }), btn('Đặt lại', () => { Object.assign(tr(), { zoom: 1, px: 0, py: 0, rot: 0, flip: false }); photos(); })));
  const filter = el('select', { id: 'filter' }, ...Object.keys(FILTERS).map(f => el('option', { value: f, textContent: f }))); filter.value = s.filter; filter.onchange = () => { s.filter = filter.value; redraw(); };
  const colorBox = groupBox('Màu và ánh sáng', false, el('div', { className: 'field' }, el('label', { htmlFor: 'filter', textContent: 'Bộ lọc' }), filter),
    ...[['Độ sáng', 'b'], ['Tương phản', 'c'], ['Bão hoà', 's'], ['Ấm lạnh', 'w']].map(([t, k]) => slider(t, -50, 50, s[k], v => { s[k] = v; redraw(); })), slider('Độ nét', 0, 100, s.sh, v => { s.sh = v; redraw(); }),
    btn('Đặt lại màu', () => { Object.assign(s, { filter: 'Gốc', b: 0, c: 0, s: 0, w: 0, sh: 0 }); photos(); }));
  const show = el('input', { type: 'checkbox', id: 'showText', checked: s.showText }); show.onchange = () => { s.showText = show.checked; redraw(); };
  const field = (id, label, key, list, max) => { const i = el('input', { type: 'text', id, value: s[key], className: 'txt', maxLength: max }); i.oninput = () => { s[key] = i.value; redraw(); };
    const p = el('select', { ariaLabel: 'Chọn câu có sẵn' }, el('option', { value: '', textContent: 'Chọn câu có sẵn...' }), ...list.map(l => el('option', { value: l, textContent: l }))); p.onchange = () => { if (p.value) { i.value = s[key] = p.value; redraw(); } };
    return el('div', { className: 'field' }, el('label', { htmlFor: id, textContent: label }), i, p); };
  const textBox = groupBox('Chữ', true, el('div', { className: 'ticks' }, el('label', {}, show, ' Hiện chữ')),
    field('lineA', 'Tiêu đề (IN HOA)', 'a', s.gen ? [...new Set([...(SEASONS[s.season] || SEASONS.all).heads, ...LINES])] : LINES, 60), field('lineB', 'Dòng nghiêng', 'b2', s.gen ? [...new Set([...(SEASONS[s.season] || SEASONS.all).subs, ...SUBS])] : SUBS, 70), s.gen || T.find(t => t.id === s.layout)?.top ? field('lineC', 'Dòng nhỏ phía trên (một số mẫu)', 'top', s.gen ? (SEASONS[s.season] || SEASONS.all).tops : TOPS, 40) : '',
    slider('Cỡ chữ', 60, 140, s.ts, v => { s.ts = v; redraw(); }), el('p', { className: 'sub', textContent: 'Chỉ ghi điều có thật. MOQ 20 chiếc/mẫu, 45–60 ngày. Không ghi giá.' }));
  const look = groupBox('Thị trường, khổ và tông màu', false, marketChips(), formatChips(s.format, v => { s.format = v; PS.format = v; savePref(); photos(); }), themeChips(s.theme, v => { s.theme = v; PS.theme = v; savePref(); photos(); }));
  const ft = el('input', { type: 'checkbox', checked: s.footer !== false }); ft.onchange = () => { s.footer = PREF.footer = ft.checked; savePref(); redraw(); };
  const logoBox = groupBox('Logo và WhatsApp', false,
    chips([['pink', 'Hồng', '#D3215C'], ['navy', 'Navy', '#011E46'], ['gold', 'Vàng', '#F0C485'], ['white', 'Trắng', '#FFFFFF']], s.logo, v => { s.logo = PREF.logo = v; savePref(); redraw(); }, 'Bản logo'),
    chips([['top', 'Giữa trên (chuẩn Lotus)'], ['tl', 'Góc trái trên'], ['br', 'Góc phải dưới']], s.logoPos, v => { s.logoPos = PREF.logoPos = v; savePref(); photos(); }, 'Vị trí logo'),
    slider('Cỡ logo (% bề ngang)', 18, 44, s.logoSize, v => { s.logoSize = PREF.logoSize = v; savePref(); redraw(); }),
    el('div', { className: 'ticks' }, el('label', {}, ft, ' Chữ chân "LOTUS SMOCK FACTORY" ở đáy ảnh')),
    waField(() => redraw()),
    el('p', { className: 'sub', textContent: 'Logo luôn có trên ảnh, không tắt được; chọn bản hợp nền (trắng/vàng cho nền tối).' }));
  let coverMode = s.covers.length > 0;
  const coverInfo = el('p', { className: 'sub' });
  const coverSize = slider('Cỡ miếng che', 3, 20, s.covers.at(-1)?.r ?? 8, v => { const cv = s.covers.at(-1); if (cv) { cv.r = v; redraw(); } });
  const coverBox = groupBox('Che mặt bé', s.covers.length > 0, el('p', { className: 'sub', textContent: 'Tuỳ chọn. Page Lotus cho thấy mặt bé; chỉ che khi khách yêu cầu. Thêm rồi kéo trên ảnh tới đúng mặt bé.' }),
    el('div', { className: 'bar' }, btn('+ Thêm miếng che', () => { s.covers.push({ x: 50, y: 30, r: 8 }); coverMode = true; redraw(); coverInfo.textContent = 'Đang ở chế độ che mặt: kéo trên ảnh để dời miếng che.'; }),
      btn('Bỏ miếng cuối', () => { s.covers.pop(); coverMode = s.covers.length > 0; redraw(); coverInfo.textContent = ''; }),
      btn('Kéo ảnh / kéo miếng che', () => { coverMode = !coverMode && s.covers.length > 0; coverInfo.textContent = coverMode ? 'Kéo trên ảnh để dời miếng che.' : 'Kéo trên ảnh để dời ảnh.'; })),
    coverSize, coverInfo);
  let genBox = '';
  if (s.gen) {
    const FONT_NAMES = { serif: 'Alice serif', sans: 'UTM Avo đậm', script: 'Script (Amoresa)', editorial: 'Alice thường' };
    const AX = [['sk', 'Bố cục', SK_IDS, SK_NAMES], ['shape', 'Hình cắt ảnh', [...new Set([...SHAPES_BOX, ...SHAPES_SQ])], { rect: 'Vuông góc', round: 'Bo nhẹ', soft: 'Bo tròn', arch: 'Vòm', scallop: 'Vỏ sò', stamp: 'Tem thư', circle: 'Tròn', heart: 'Trái tim', oval: 'Bầu dục' }],
      ['tstyle', 'Kiểu chữ', TEXT_STYLES, TS_NAMES], ['decor', 'Hoạ tiết', DECORS, DC_NAMES], ['theme', 'Bảng màu', THEMES.map(t => t.id), Object.fromEntries(THEMES.map(t => [t.id, t.name]))],
      ['font', 'Font', Object.keys(FONTS), FONT_NAMES], ['motif', 'Hình nhỏ', Object.keys(MOTIF), { heart: 'Tim', dot: 'Chấm', flower: 'Hoa', bow: 'Nơ', shamrock: 'Cỏ 3 lá', egg: 'Trứng', bunny: 'Thỏ', sun: 'Mặt trời', pumpkin: 'Bí ngô', star: 'Sao', snow: 'Bông tuyết' }]];
    const rows = AX.map(([k, label, list, names]) => { const b = el('button', { type: 'button', className: 'btn line', textContent: `${label}: ${names[s[k]] || s[k]} ↻` });
      b.onclick = () => { const others = list.filter(v => v !== s[k]); s[k] = others[Math.floor(Math.random() * others.length)];
        if (k === 'sk' && SKELETONS[s.sk](1080, 1080, 'rect', () => .5).full && PAPER_DECOR.has(s.decor)) s.decor = 'stitch';
        b.textContent = `${label}: ${names[s[k]] || s[k]} ↻`; redraw(); }; return b; });
    const season = el('select', { ariaLabel: 'Mùa lễ' }, ...Object.entries(SEASONS).map(([k, v]) => el('option', { value: k, textContent: 'Mùa: ' + v.name }))); season.value = s.season;
    season.onchange = () => { PS.season = s.season = season.value; savePref(); const g = genSpec(s.seed, s.season, s.format, { sk: s.sk, shape: s.shape, tstyle: s.tstyle, decor: s.decor, font: s.font }); Object.assign(s, { theme: g.theme, motif: g.motif }); for (const k of ['a', 'b2', 'top']) if (!userText(s, k)) s[k] = g[k]; photos(); };
    genBox = groupBox('Đổi từng phần của mẫu', true, el('p', { className: 'sub', textContent: 'Mỗi nút đổi riêng một phần, phần khác giữ nguyên. Bấm 🎲 để đổi cả mẫu.' }), season, el('div', { className: 'bar' }, ...rows));
  }
  const save = el('button', { type: 'button', className: 'btn', textContent: 'Tải ảnh này' }); save.onclick = () => exportMany([s], out);
  const all = PS.photos.length > 1 ? btn(`Áp dụng cho cả ${PS.photos.length} ảnh`, () => exportMany(PS.photos.map((_, i) => ({ ...s, main: i, covers: i === s.main ? s.covers : [] })), out)) : '';
  view.append(el('div', { className: 'bar' }, btn('← Chọn mẫu khác', () => { PS.spec = null; photos(); })), el('div', { className: 'previewBox' }, preview),
    el('div', { className: 'bar', style: 'margin-top:12px' }, randomButton('🎲 Mẫu khác'), save, all, btn('⌨ Phím tắt', showKeys)), out, genBox, textBox, imgBox, coverBox, logoBox, colorBox, look);
  draw();
}
async function exportMany(specs, out) {
  const work = typeof botWorking === 'function' ? botWorking(specs.length > 1 ? `Đang tạo ${specs.length} ảnh...` : 'Đang tạo ảnh...') : el('p', { textContent: 'Đang tạo ảnh...' }); out.replaceChildren(work);
  const items = [];
  try {
    for (const s of specs) {
      if (work.set) { work.set(items.length / specs.length); if (specs.length > 1) work.say(`Đang tạo ảnh ${items.length + 1}/${specs.length}...`); await new Promise(r => setTimeout(r, 0)); }
      const c = renderSpec(s, PS.photos, PS.assets, EXPORT_W / FORMATS[s.format][0], true);
      const blob = await new Promise(ok => c.toBlob(ok, 'image/jpeg', .93)); c.width = c.height = 0;
      const name = exportName(s, (PS.photos[s.main] || PS.photos[0] || { name: 'anh' }).name), url = URL.createObjectURL(blob);
      items.push(el('div', {}, el('img', { src: url, alt: 'Ảnh đã tạo theo mẫu ' + s.layout }), el('a', { className: 'btn line', style: 'margin-top:6px', href: url, download: name, textContent: 'Tải về' })));
      await new Promise(r => setTimeout(r));
    }
    if (typeof memLog === 'function' && items.length) memLog('export', { n: items.length, market: PS.market, layout: specs[0].layout, tpl: specs[0].tpl || specs[0].id || '' });   // trí nhớ bot: không lưu ảnh
    if (typeof streakTouch === 'function') streakTouch();
    out.replaceChildren(el('h3', { textContent: `Đã tạo ${items.length} ảnh (${EXPORT_W} px)` }), el('p', { className: 'sub', textContent: 'Bấm Tải về. Điện thoại không tải được thì nhấn giữ ảnh rồi chọn Lưu ảnh.' }), el('div', { className: 'grid' }, ...items));
  } catch (e) { out.replaceChildren(el('p', { className: 'err', role: 'alert', textContent: 'Không tạo được ảnh: ' + e.message })); }
}

window.addEventListener('DOMContentLoaded', () => { view = document.getElementById('view'); const h = document.getElementById('hdrLogo'); if (h) h.src = LOTUS_LOGOS.pink;
  if (typeof botSvg === 'function') { const fab = botFab(); document.body.append(fab); const m = document.getElementById('botMascot'); if (m) { m.innerHTML = botSvg(30, 'happy'); m.title = 'Gõ đầu Lotus Bot thử xem'; m.style.cursor = 'pointer'; botInteractive(m, fab); } }
  if (typeof memLoad === 'function') {   // Lotus Bot nhớ: nỗi sợ bị ném, nhắc việc trong app, lần cuối thấy bạn
    if (typeof setThrows === 'function') setThrows(memLoad().mascot.fear || 0);
    const tick = () => { memSet('lastSeen', Date.now()); if (document.hidden) return;   // tab ẩn thì để dành, quay lại sẽ nhắc (trong 30 phút sau giờ hẹn)
      const m = document.getElementById('botMascot'); for (const r of dueReminders(new Date())) { if (m && typeof botBubble === 'function') { const b = botBubble(m, '⏰ ' + r.at + ' · ' + r.text, 0); const ok = b.querySelector('button'); if (ok) { ok.textContent = 'Đã biết'; ok.onclick = () => b.remove(); } document.body.append(b); } if (typeof toast === 'function') toast('⏰ ' + r.text); } };
    setInterval(tick, 60_000); document.addEventListener('visibilitychange', () => { if (document.hidden) memSet('lastSeen', Date.now()); else tick(); });
    if (typeof botLifeStart === 'function') botLifeStart();
    if (typeof botTourInit === 'function') botTourInit();
  }
  photos(); });
