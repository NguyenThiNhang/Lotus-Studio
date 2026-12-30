/* Lotus Bot: tour từng bước (đèn rọi tự viết, không thư viện), chấm gợi ý lần đầu, nhắc nhẹ đúng lúc (ở lâu một mục, lỗi hai lần, định rời đi
   khi chưa tải ảnh), và quyền của sale: Tạm dừng (bot đứng im, không trêu) hoặc Ẩn 24 giờ. Mọi trạng thái nằm trong trí nhớ trên máy. */
const TOURS = {
  first: [
    { sel: 'label.drop', text: 'Bước 1: kéo ảnh sản phẩm vào đây hoặc bấm để chọn. Nhiều ảnh một lúc cũng được, ảnh không rời máy.' },
    { sel: '.tpl', text: 'Bước 2: chọn mẫu. Cuộn xuống còn nhiều, bấm 🎲 để trộn mẫu khác. Bấm một mẫu là vào trình sửa.' },
    { sel: 'header .name', text: 'Đây là Lotus Studio: ảnh và video cho Lotus Smock Factory, tách US và UK. Góc dưới phải có tôi.' },
    { sel: '#botMascot', text: 'Tôi đây. Rê chuột lại gần, gõ đầu, xoa đầu, hoặc… ném (tôi không khuyến khích).' },
    { sel: '.botFab', text: 'Bấm nút này (hoặc phím /) để hỏi hay giao việc: "đổi sang UK", "tải 6 ảnh", "điền canva". Ctrl+K mở bảng lệnh.' },
    { sel: 'footer', text: 'Mọi thứ xử lý trên máy bạn. Chỉ khi bạn nhờ tôi điền vào Canva thì ảnh mới đi qua Lotus Bot. Hết tour, làm thôi!' },
  ],
  canva: [
    { sel: 'label.drop', text: 'Điền vào Canva: trước hết vẫn cần ảnh. Thả ảnh vào đây.' },
    { sel: '.tpl', text: 'Chọn mẫu Canva của Lotus (thẻ "Mẫu Canva"). Mẫu nào cũng giữ đúng lớp như file gốc.' },
    { sel: '.previewBox', text: 'Xem trước ở đây. Ưng rồi thì kéo xuống phần Canva.' },
    { sel: '#canvaLink', text: 'Đăng nhập Canva một lần (nút ngay dưới), rồi dán link thiết kế của bạn. Tôi tìm trang trống đầu tiên và điền, không đè trang nào.' },
    { sel: '.botFab', text: 'Lỗi gì cứ hỏi tôi: dán mã lỗi vào ô chat, tôi giải thích từng dòng.' },
  ],
};
/** Tour: đi qua các bước có phần tử trên trang; bước thiếu phần tử thì bỏ qua; hết bước (hoặc không có bước nào) thì xong và ghi trí nhớ. */
class Tour {
  constructor(name, steps, dom) { this.name = name; this.steps = steps; this.dom = dom; this.index = -1; this.done = false; }
  _find(from, dir) { for (let i = from; i >= 0 && i < this.steps.length; i += dir) { const e = this.dom.find(this.steps[i]); if (e) return [i, e]; } return null; }
  _show(i, e) { this.index = i; this.dom.spot(e, this.steps[i], i, this.steps.length, this); }
  start() { const f = this._find(0, 1); if (!f) return this._finish(true); this._show(...f); }
  next() { const f = this._find(this.index + 1, 1); if (!f) return this._finish(true); this._show(...f); }
  back() { const f = this._find(this.index - 1, -1); if (f) this._show(...f); }
  stop() { this._finish(false); }
  targetEvent(evt) { const s = this.steps[this.index]; if (s && s.advanceOn === evt && !this.done) this.next(); }
  _finish(complete) { if (this.done) return; this.done = true; this.dom.clear(); if (typeof memLoad === 'function') { if (complete) memLoad().tours[this.name] = memClock.now(); memSave(); memLog('tour', { name: this.name, complete }); } }
}
let tourNow = null;
/** Đèn rọi thật: lớp phủ tối khoét lỗ quanh phần tử (box-shadow), thẻ lời bên dưới/trên với Lùi · Tiếp · Bỏ qua, cuộn phần tử vào giữa. */
function tourDom() {
  let spot = null, card = null, onKey = null;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const place = (elm) => { if (!spot || !card) return; const r = elm.getBoundingClientRect(), pad = 6; Object.assign(spot.style, { left: r.left - pad + 'px', top: r.top - pad + 'px', width: r.width + 2 * pad + 'px', height: r.height + 2 * pad + 'px' });
    const below = r.bottom + 16, h = card.offsetHeight || 140, top = below + h < innerHeight - 8 ? below : Math.max(8, r.top - h - 16);
    Object.assign(card.style, { top: top + 'px', left: Math.max(8, Math.min(innerWidth - (card.offsetWidth || 320) - 8, r.left)) + 'px' }); };
  return {
    find: step => { const e = document.querySelector(step.sel); if (!e) return null; const r = e.getBoundingClientRect(); return r.width && r.height ? e : null; },   // phần tử ẩn/0 px coi như thiếu
    spot: (elm, step, i, n, tour) => {
      if (document.body.classList) document.body.classList.add('botTourOn');   // ẩn nút "Dẫn tôi đi" khi tour đang chạy
      if (!spot) { spot = el('div', { className: 'botSpot' }); card = el('div', { className: 'botTourCard', role: 'dialog', ariaLabel: 'Lotus Bot dẫn tour' }); document.body.append(spot, card);
        onKey = e => { if (!['Escape', 'ArrowRight', 'ArrowLeft'].includes(e.key)) return; e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') tour.stop(); else if (e.key === 'ArrowRight') tour.next(); else tour.back(); };   // bắt ở pha capture để phím không lọt xuống trình sửa
        document.addEventListener('keydown', onKey, true); }
      const av = el('span', { className: 'botAv' }); av.innerHTML = botSvg(40, i === n - 1 ? 'wink' : 'happy');
      const prev = el('button', { type: 'button', className: 'btn line', textContent: '← Lùi', disabled: i === 0 }); prev.onclick = () => tour.back();
      const nxt = el('button', { type: 'button', className: 'btn', textContent: i === n - 1 ? 'Xong ✓' : 'Tiếp →' }); nxt.onclick = () => tour.next();
      const skip = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Bỏ qua tour' }); skip.onclick = () => tour.stop();
      card.replaceChildren(el('div', { className: 'botTourTop' }, av, el('p', { textContent: step.text }), skip), el('div', { className: 'botTourFoot' }, el('small', { textContent: `${i + 1}/${n}` }), el('span', { className: 'bar' }, prev, nxt)));
      if (step.advanceOn) elm.addEventListener(step.advanceOn, () => tour.targetEvent(step.advanceOn), { once: true });
      elm.scrollIntoView({ block: 'center', behavior: reduced ? 'auto' : 'smooth' }); place(elm); setTimeout(() => place(elm), reduced ? 0 : 380); nxt.focus();
    },
    clear: () => { if (document.body.classList) document.body.classList.remove('botTourOn'); if (spot) spot.remove(); if (card) card.remove(); if (onKey) document.removeEventListener('keydown', onKey, true); spot = card = onKey = null; },
  };
}
/** Tour nào cho chỗ đang đứng: trong trình sửa mẫu → tour Canva, còn lại → tour lần đầu. */
const tourFor = () => (typeof PS !== 'undefined' && PS.spec ? 'canva' : 'first');
/** Nút riêng, luôn thấy (góc dưới trái): bật tour từng bước mà không phải mở hộp Lotus Bot. */
function botTourButton() {
  const b = el('button', { type: 'button', className: 'botTourBtn', textContent: '🧭 Dẫn tôi đi', title: 'Lotus Bot dẫn từng bước ngay trên màn hình (Esc để dừng)', ariaLabel: 'Lotus Bot dẫn tôi đi một vòng' });
  b.onclick = () => startTour(tourFor());
  return b;
}
function startTour(name) {
  const steps = TOURS[name || 'first']; if (!steps || typeof document === 'undefined') return null;
  if (tourNow && !tourNow.done) tourNow.stop();
  if (typeof closeBot === 'function') closeBot();
  tourNow = new Tour(name || 'first', steps, tourDom()); tourNow.start(); return tourNow;
}
/* ---- chấm gợi ý lần đầu ---- */
const HINTS = [
  { sel: 'label.drop', text: 'Kéo ảnh vào đây hoặc bấm để chọn. Nhiều ảnh một lúc cũng được.' },
  { sel: '.tpl', text: 'Mẫu ở đây. Cuộn xuống còn nhiều, bấm 🎲 để trộn kiểu khác.' },
  { sel: '.botFab', text: 'Tôi đây. Bấm để hỏi hoặc giao việc; phím / cũng được, Ctrl+K mở bảng lệnh.' },
  { sel: '#canvaLink', text: 'Đăng nhập Canva một lần rồi dán link thiết kế của bạn vào đây, tôi điền vào trang trống.' },
];
function hintTargets() { const h = typeof memLoad === 'function' ? memLoad().hints || {} : {}; return HINTS.filter(x => !h[x.sel]); }
function dismissHint(sel) { if (typeof memLoad !== 'function') return; memLoad().hints[sel] = memClock.now(); memSave(); }
const hintDots = new Map();
function renderHints() {
  if (typeof document === 'undefined') return;
  const want = botHidden() ? [] : hintTargets();
  for (const [sel, dot] of hintDots) if (!want.some(h => h.sel === sel) || !document.querySelector(sel)) { dot.remove(); hintDots.delete(sel); }
  for (const h of want) {
    const t = document.querySelector(h.sel), r = t ? t.getBoundingClientRect() : null;
    if (!r || !r.width || r.bottom < 0 || r.top > innerHeight) { const d = hintDots.get(h.sel); if (d) { d.remove(); hintDots.delete(h.sel); } continue; }   // ngoài màn hình thì không hiện chấm
    let dot = hintDots.get(h.sel);
    if (!dot) { dot = el('button', { type: 'button', className: 'botHint', ariaLabel: 'Gợi ý của Lotus Bot' }); dot.onclick = () => { const host = document.getElementById('botMascot') || dot; const b = botBubble(host, h.text); const ok = b.querySelector('button'); if (ok) { ok.textContent = 'Đã hiểu'; ok.onclick = () => { b.remove(); dismissHint(h.sel); renderHints(); }; } document.body.append(b); }; document.body.append(dot); hintDots.set(h.sel, dot); }
    Object.assign(dot.style, { left: Math.min(innerWidth - 20, r.right - 8) + 'px', top: Math.max(4, r.top - 6) + 'px' });
  }
}
/* ---- nhắc nhẹ đúng lúc: mỗi loại một lần mỗi phiên ---- */
const NUDGES = {
  dwell: { when: c => c.seconds > 60, text: c => `Ở mục "${c.section}" hơn một phút rồi. Kẹt chỗ nào? Bấm "?" cạnh tiêu đề, hoặc hỏi tôi.` },
  errors: { when: c => c.errors >= 2, text: () => 'Lỗi hai lần liền rồi. Dán mã lỗi vào ô chat, tôi giải thích từng dòng và chỉ cách sửa.' },
  exit: { when: c => c.inEditor && !c.exportsToday, text: () => 'Ơ, chưa tải ảnh nào mà định đi à? Bấm "Tải ảnh" trước đã, năm giây thôi.' },
};
function botNudge(ctx, st) { st.done = st.done || {}; const n = NUDGES[ctx.kind]; if (!n || st.done[ctx.kind] || !n.when(ctx)) return null; st.done[ctx.kind] = true; return { kind: ctx.kind, text: n.text(ctx) }; }
/* ---- tạm dừng / ẩn 24 giờ ---- */
function botPaused() { return typeof memLoad === 'function' ? !!memLoad().paused : false; }
function setPaused(v) { if (typeof memLoad !== 'function') return; memSet('paused', !!v); if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('botPaused', !!v); }
function togglePause() { const v = !botPaused(); setPaused(v); return v; }
function botHidden() { return typeof memLoad === 'function' ? (memLoad().hidden || 0) > memClock.now() : false; }
function applyHidden() { if (typeof document !== 'undefined' && document.body) document.body.classList.toggle('botHidden', botHidden()); }
function hideFor24h() { if (typeof memLoad !== 'function') return; memSet('hidden', memClock.now() + 24 * 3600_000); applyHidden(); if (typeof closeBot === 'function') closeBot(); if (typeof toast === 'function') toast('Lotus Bot ẩn 24 giờ. Gọi lại bằng phím / hoặc Ctrl+K.'); }
function showBotAgain() { if (typeof memLoad !== 'function') return; memSet('hidden', 0); applyHidden(); }
/** Chạy một lần sau khi trang dựng xong: lớp CSS tạm dừng/ẩn, chấm gợi ý, nhắc nhẹ, mời tour lần đầu. */
const nudgeState = { done: {}, section: '', since: 0, errors: 0 };
function botTourInit() {
  if (typeof document === 'undefined' || typeof memLoad !== 'function') return;
  document.body.classList.toggle('botPaused', botPaused()); applyHidden();
  setInterval(renderHints, 1500); addEventListener('resize', renderHints); addEventListener('scroll', renderHints, { passive: true });
  const say = n => { if (!n || (typeof botQuiet === 'function' ? botQuiet() : botHidden())) return; const h = document.getElementById('botMascot'); if (h && typeof botBubble === 'function') document.body.append(botBubble(h, n.text)); };
  document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.querySelector) return; const t = ((d.querySelector('summary') || {}).textContent || '').replace(/\s*\?\s*$/, '').trim(); if (d.open) { nudgeState.section = t; nudgeState.since = Date.now(); } else if (nudgeState.section === t) nudgeState.section = ''; }, true);
  setInterval(() => { if (nudgeState.section && nudgeState.since) say(botNudge({ kind: 'dwell', section: nudgeState.section, seconds: (Date.now() - nudgeState.since) / 1000 }, nudgeState)); }, 10_000);
  document.addEventListener('lotus-bot-error', () => { nudgeState.errors++; say(botNudge({ kind: 'errors', errors: nudgeState.errors }, nudgeState)); });
  document.documentElement.addEventListener('mouseleave', () => { const inEditor = typeof PS !== 'undefined' && !!PS.spec; const d = new Date(); d.setHours(0, 0, 0, 0); const ex = memLoad().events.some(e => e.t === 'export' && e.ts >= d.getTime()); say(botNudge({ kind: 'exit', inEditor, exportsToday: ex }, nudgeState)); });
  const m = memLoad();
  const rc = el('button', { type: 'button', className: 'botRecall', ariaLabel: 'Gọi Lotus Bot lại', title: 'Gọi Lotus Bot lại' }); rc.innerHTML = botSvg(24, 'happy'); rc.onclick = () => { showBotAgain(); if (typeof openBot === 'function') openBot(''); }; document.body.append(rc, botTourButton());
  // lần đầu: mời tour (giữ tới khi bấm); nếu đang có bong bóng khác (lời chào) thì đợi rồi thử lại
  if (!m.tours.first && !m.events.length && !botHidden()) { let tries = 0; const invite = () => { const h = document.getElementById('botMascot'); if (!h || (typeof botQuiet === 'function' && botQuiet())) return; if (document.querySelector('.botBubble')) { if (++tries < 8) setTimeout(invite, 5000); return; }
    const b = botBubble(h, 'Lần đầu dùng à? Để tôi dẫn một vòng, một phút thôi.', 0); const ok = b.querySelector('button'); if (ok) { ok.textContent = 'Dẫn tôi đi'; ok.onclick = () => { b.remove(); startTour('first'); }; }
    const no = el('button', { type: 'button', className: 'btn line', textContent: 'Để sau' }); no.onclick = () => b.remove(); b.append(no); document.body.append(b); }; setTimeout(invite, 4000); }
}
