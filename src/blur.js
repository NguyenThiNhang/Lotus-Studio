/* Lotus Studio — làm mờ mềm một vùng ảnh (tên khách, logo brand, giao dịch trên ảnh feedback).
   Quy tắc page: mờ mềm, không che khối màu. Mờ hộp lặp nhiều lần ≈ Gaussian; chỉ ghi vào pixel trong mask, đọc từ bản gốc. */

// data: RGBA của ảnh w×h; mask: Uint8Array w*h (>0 = mờ); radius tính theo px ảnh này
function blurMasked(data, w, h, mask, radius, passes = 3) {
  radius = Math.max(1, Math.round(radius)); let any = false; for (let i = 0; i < mask.length; i++) if (mask[i]) { any = true; break; } if (!any) return;
  const n = w * h, src = new Float32Array(n * 3), tmp = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { src[i * 3] = data[i * 4]; src[i * 3 + 1] = data[i * 4 + 1]; src[i * 3 + 2] = data[i * 4 + 2]; }
  const pass = (from, to, horiz) => {   // tổng chạy một chiều, biên kẹp
    const len = horiz ? w : h, cnt = horiz ? h : w;
    for (let l = 0; l < cnt; l++) {
      const at = i => horiz ? (l * w + i) * 3 : (i * w + l) * 3; let r = 0, g = 0, b = 0;
      for (let i = -radius; i <= radius; i++) { const j = at(Math.min(len - 1, Math.max(0, i))); r += from[j]; g += from[j + 1]; b += from[j + 2]; }
      const d = 2 * radius + 1;
      for (let i = 0; i < len; i++) { const o = at(i); to[o] = r / d; to[o + 1] = g / d; to[o + 2] = b / d;
        const ai = at(Math.min(len - 1, i + radius + 1)), ri = at(Math.max(0, i - radius)); r += from[ai] - from[ri]; g += from[ai + 1] - from[ri + 1]; b += from[ai + 2] - from[ri + 2]; }
    } };
  let a = src, b = tmp; for (let p = 0; p < passes; p++) { pass(a, b, true); pass(b, a, false); }
  for (let i = 0; i < n; i++) if (mask[i]) { data[i * 4] = a[i * 3]; data[i * 4 + 1] = a[i * 3 + 1]; data[i * 4 + 2] = a[i * 3 + 2]; }
}

// cọ tròn, mép mềm: mask 255 ở tâm, giảm dần ra mép (để mờ không có viền cứng)
function softBrush(mask, w, h, cx, cy, r, erase) {
  const r2 = r * r, x0 = Math.max(0, Math.floor(cx - r)), x1 = Math.min(w - 1, Math.ceil(cx + r)), y0 = Math.max(0, Math.floor(cy - r)), y1 = Math.min(h - 1, Math.ceil(cy + r));
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const d2 = (x - cx) ** 2 + (y - cy) ** 2; if (d2 > r2) continue; const i = y * w + x; mask[i] = erase ? 0 : 255; }
}

// thanh "Độ mờ" tính theo px ảnh hi (2400): quy về ảnh đang vẽ theo bề ngang, để xem trước và ảnh xuất mờ như nhau
const blurRadiusFor = (radiusHi, targetW, hiW) => radiusHi * targetW / hiW;
// ảnh sau khi mờ không giữ "original" chưa mờ: làm mờ là việc giấu thông tin, thay vải sau đó phải dựa trên ảnh đã mờ (Ctrl+Z vẫn hoàn tác được)
const afterBlur = (p, hi, lo) => { const np = new Photo(p.name.replace(/\.[^.]+$/, '') + '_mo.jpg', hi); np.lo = lo; return np; };
function blurEditor(index, done) {
  const p = PS.photos[index], src = p.lo, w = src.width, h = src.height, cv = el('canvas', { className: 'fxCanvas' }); cv.width = w; cv.height = h;
  const cx = cv.getContext('2d', { willReadFrequently: true }), base = src.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h);
  const mask = new Uint8Array(w * h), st = { brush: Math.round(w / 30), radius: 12, erase: false }, past = [];
  let tm; const draw = () => { clearTimeout(tm); tm = setTimeout(() => { const id = new ImageData(base.data.slice(), w, h); blurMasked(id.data, w, h, mask, blurRadiusFor(st.radius, w, p.hi.width)); cx.putImageData(id, 0, 0);
    cx.save(); cx.strokeStyle = 'rgba(211,33,92,.9)'; cx.lineWidth = 2; cx.setLineDash([6, 4]); for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) if (mask[y * w + x] && (!mask[y * w + Math.max(0, x - 4)] || !mask[Math.max(0, y - 4) * w + x])) { cx.strokeRect(x, y, 2, 2); } cx.restore(); }, 40); };
  const pt = e => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * w, (e.clientY - r.top) / r.height * h]; };
  let painting = false; const push = () => { past.push(mask.slice()); if (past.length > 20) past.shift(); };
  cv.onpointerdown = e => { push(); painting = true; cv.setPointerCapture(e.pointerId); const [x, y] = pt(e); softBrush(mask, w, h, x, y, st.brush, st.erase); draw(); };
  cv.onpointermove = e => { if (!painting) return; const [x, y] = pt(e); softBrush(mask, w, h, x, y, st.brush, st.erase); draw(); };
  cv.onpointerup = cv.onpointercancel = () => { painting = false; };
  const btn = (t, f, cls = 'btn line') => { const b = el('button', { type: 'button', className: cls, textContent: t }); b.onclick = f; return b; };
  const modeBar = el('div', { className: 'bar' }); const modeBtns = () => modeBar.replaceChildren(...[[false, '🖌 Quét vùng mờ'], [true, '⌫ Xoá vùng']].map(([k, t]) => { const b = btn(t, () => { st.erase = k; modeBtns(); }); b.setAttribute('aria-pressed', st.erase === k); return b; }), btn('Bỏ hết', () => { push(); mask.fill(0); draw(); })); modeBtns();
  const undo = () => { if (!past.length) { toast('Không còn gì để hoàn tác'); return; } mask.set(past.pop()); draw(); };
  const dlg = el('div', { className: 'fxModal', role: 'dialog', 'aria-label': 'Làm mờ' }, el('div', { className: 'fxBody' },
    el('div', { className: 'fxLeft' }, cv),
    el('div', { className: 'fxRight' }, el('h3', { textContent: 'Làm mờ mềm (tên khách, logo brand, giao dịch)' }),
      el('p', { className: 'sub', textContent: 'Quét lên chỗ cần giấu. Quy tắc page: mờ mềm, không che khối màu, không để lộ tên khách hay brand của khách.' }),
      modeBar, slider('Cỡ cọ', 8, 80, st.brush, v => { st.brush = v; }), slider('Độ mờ', 4, 40, st.radius, v => { st.radius = v; draw(); }),
      el('div', { className: 'bar' }, btn('Áp dụng', apply, 'btn'), btn('Huỷ', close), btn('↶ Hoàn tác nét', undo)),
      el('p', { className: 'sub', textContent: 'Esc đóng · Ctrl+Z xoá nét cuối · Ctrl+Enter áp dụng. Sau khi áp dụng, Ctrl+Z ngoài màn hình này trả về ảnh gốc.' }))));
  function close() { dlg.remove(); document.body.style.overflow = ''; window.FX_KEYS = null; }
  window.FX_KEYS = (e, mod, k) => { if (k === 'escape') { close(); return true; } if (mod && k === 'enter') { apply(); return true; } if (mod && k === 'z') { undo(); return true; } return false; };
  function apply() {
    if (!mask.some(v => v)) { alert('Chưa quét vùng nào.'); return; }
    histCommit();
    const out = {}; for (const key of ['hi', 'lo']) { const c = p[key], W = c.width, H = c.height, k = W / w, m = new Uint8Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) m[y * W + x] = mask[Math.min(h - 1, Math.floor(y / k)) * w + Math.min(w - 1, Math.floor(x / k))];
      const x2 = mkCanvas(W, H).getContext('2d', { willReadFrequently: true }); x2.drawImage(c, 0, 0); const id = x2.getImageData(0, 0, W, H); blurMasked(id.data, W, H, m, blurRadiusFor(st.radius, W, p.hi.width)); x2.putImageData(id, 0, 0); out[key] = x2.canvas; }
    PS.photos[index] = afterBlur(p, out.hi, out.lo); close(); histCommit(); done();
  }
  document.body.append(dlg); document.body.style.overflow = 'hidden'; draw();
}
