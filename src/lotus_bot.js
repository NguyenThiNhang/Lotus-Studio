/* Lotus Studio — "Nhờ Lotus Bot điền vào Canva". Hai đường: (1) PHIÊN CHUNG CỦA XƯỞNG (31/12/2026): chủ xưởng đăng nhập tài khoản Canva
   của xưởng một lần rồi bấm "Quản trị" → chia sẻ phiên (mã quản trị = secret LOTUS_ADMIN_CODE của Worker); từ đó sale KHÔNG cần đăng nhập,
   chỉ dán link file mà xưởng đã tạo và chia sẻ "ai có link cũng sửa được". (2) Tài khoản riêng: sale đăng nhập Canva MỘT LẦN (cửa sổ nhỏ,
   Worker giữ phiên 30 ngày) rồi dán link thiết kế của chính mình; app đóng gói PPTX nhiều lớp gửi tới Worker Lotus Bot (worker/), Worker tìm trang trống đầu tiên, điền mẫu
   vào rồi báo lại. Mã phiên (sid) về app qua postMessage từ cửa sổ đăng nhập, lưu PREF.lotusBotSid, gửi kèm Authorization Bearer
   (không dựa vào cookie bên thứ ba). Địa chỉ Worker: LOTUS_BOT_URL (brand.js) hoặc PREF.botUrl (quản trị dán vào, tuỳ chọn; 'off' = tắt bot trên máy này). */

// PREF.botUrl = 'off' tắt bot trên máy này (ẩn nút gọi, còn hướng dẫn) dù brand.js có LOTUS_BOT_URL
const botUrl = () => { const p = String(PREF.botUrl || '').trim(); return p === 'off' ? '' : (p || (typeof LOTUS_BOT_URL === 'string' ? LOTUS_BOT_URL : '')).trim().replace(/\/+$/, ''); };
const setBotUrl = u => { PREF.botUrl = String(u || '').trim().replace(/\/+$/, ''); savePref(); };
const SID_RE = /^[A-Za-z0-9_-]{20,}$/;
const botSid = () => (SID_RE.test(String(PREF.lotusBotSid || '')) ? PREF.lotusBotSid : '');
const setBotSid = v => { PREF.lotusBotSid = SID_RE.test(String(v || '')) ? v : ''; savePref(); };
const botOrigin = () => botUrl().replace(/^(https?:\/\/[^/]+).*$/, '$1');
/** Link mở cửa sổ đăng nhập Canva của Worker; kèm origin của app để Worker postMessage sid về đúng nơi. */
const appOrigin = () => { if (typeof location === 'undefined') return ''; const o = location.origin && location.origin !== 'null' ? location.origin : (/^(https?:\/\/[^/]+)/.exec(String(location.href || '')) || [])[1]; return o || ''; };
const botAuthUrl = () => botUrl() + '/auth/start' + (appOrigin() ? '?origin=' + encodeURIComponent(appOrigin()) : '');
const botLoginEvent = () => { if (typeof CustomEvent === 'function') document.dispatchEvent(new CustomEvent('lotus-bot-login')); };
/** Nhận sid từ cửa sổ đăng nhập (đường nhanh): chỉ tin tin nhắn đến từ đúng origin của Worker. */
function onLotusBotMessage(ev) {
  if (!botUrl() || !ev || ev.origin !== botOrigin() || !ev.data || typeof ev.data.lotusBotSid !== 'string' || !SID_RE.test(ev.data.lotusBotSid)) return;
  setBotSid(ev.data.lotusBotSid); botLoginEvent();
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('message', onLotusBotMessage);
/** Mã một lần cho mỗi lượt đăng nhập (app giữ, Worker chỉ giữ sha256): đường nhận sid không cần opener. */
function botNonce() {
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) { const b = crypto.getRandomValues(new Uint8Array(24)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }
  const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'; let s = ''; for (let i = 0; i < 40; i++) s += A[Math.floor(Math.random() * 64)]; return s;
}
/** Mở cửa sổ đăng nhập Canva. Trả {done: Promise<sid|null>, url, blocked, cancel}. sid về bằng postMessage (nhanh) hoặc bằng
    POST /auth/claim với nonce (mỗi 1,5 s; chạy được cả khi popup mất opener hay bị chặn và người dùng mở link ở tab mới).
    Đóng popup mà chưa có sid → đợi thêm một lát (closeGrace) rồi trả null; quá 5 phút → null. */
function botLogin(opts = {}) {
  const nonce = botNonce(), url = botAuthUrl() + (botAuthUrl().includes('?') ? '&' : '?') + 'nonce=' + nonce;
  const open = opts.open || (u => window.open(u, 'lotus-bot-auth', 'width=560,height=720'));
  const w = open(url), f = opts.fetch || ((...a) => fetch(...a)), every = opts.every || 1500, grace = opts.closeGrace != null ? opts.closeGrace : 6000;
  let done = false, closedAt = 0, t = 0, to = 0, finish;
  const p = new Promise(resolve => {
    finish = v => { if (done) return; done = true; document.removeEventListener('lotus-bot-login', onMsg); clearInterval(t); clearTimeout(to); resolve(v); };
    const onMsg = () => finish(botSid() || null);
    document.addEventListener('lotus-bot-login', onMsg);
    const poll = async () => {
      try { const r = await f(botUrl() + '/auth/claim', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ nonce }) }); const j = await r.json(); if (j && j.ready && SID_RE.test(String(j.sid || ''))) { setBotSid(j.sid); botLoginEvent(); finish(botSid()); } } catch (e) {}
      if (done) return;
      if (w && w.closed) { if (!closedAt) closedAt = Date.now(); else if (Date.now() - closedAt >= grace) finish(null); }
    };
    t = setInterval(poll, every); to = setTimeout(() => finish(null), 5 * 60e3);
  });
  return { done: p, url, blocked: !w, cancel: () => finish(null) };
}
/** Trạng thái Worker: xưởng đã mở phiên chung chưa (shared), máy này có phiên riêng không (own). Lỗi mạng → giữ nguyên. */
const BOT_STATE = { shared: false, own: false, checked: false };
const botStateEvent = () => { if (typeof CustomEvent === 'function') document.dispatchEvent(new CustomEvent('lotus-bot-status')); };
async function botStatus(opts = {}) {
  const f = opts.fetch || ((...a) => fetch(...a));
  if (!botUrl()) return BOT_STATE;
  try {
    const r = await f(botUrl() + '/status', { headers: botSid() ? { Authorization: 'Bearer ' + botSid() } : {} });
    const j = await r.json();
    if (j && typeof j.ready === 'boolean') { BOT_STATE.shared = !!j.shared; BOT_STATE.own = !!j.own; BOT_STATE.checked = true; if (!j.own && !j.shared && botSid()) setBotSid(''); botStateEvent(); }
  } catch (e) {}
  return BOT_STATE;
}
/** Quản trị: chia sẻ phiên riêng đang đăng nhập (tài khoản Canva của xưởng) cho cả xưởng. code = mã quản trị (secret LOTUS_ADMIN_CODE). */
async function botShare(code, opts = {}) {
  const f = opts.fetch || ((...a) => fetch(...a));
  if (!botUrl()) throw botErr('not_configured', 'Lotus Bot chưa được bật trên bản này');
  if (!botSid()) throw botErr('login', 'Đăng nhập tài khoản Canva của xưởng trước');
  let r; try { r = await f(botUrl() + (opts.unshare ? '/auth/unshare' : '/auth/share'), { method: 'POST', headers: { Authorization: 'Bearer ' + botSid(), 'x-lotus-admin': String(code || '') } }); } catch (e) { throw botErr('network', 'Không gọi được Lotus Bot: ' + e.message); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j.ok) throw botErr(j.error || 'canva_failed', j.detail || ('Lotus Bot trả lỗi ' + r.status));
  BOT_STATE.shared = !!j.shared; BOT_STATE.checked = true; botStateEvent();
  return j;
}
async function botLogout(opts = {}) {
  const sid = botSid(), f = opts.fetch || ((...a) => fetch(...a));
  setBotSid('');
  if (sid && botUrl()) { try { await f(botUrl() + '/logout', { method: 'POST', headers: { Authorization: 'Bearer ' + sid } }); } catch (e) {} }
}
function parseDesignId(url) { const m = /design\/(D[A-Za-z0-9_-]{10})(?![A-Za-z0-9_-])/.exec(String(url || '')); return m ? m[1] : null; }
const botErr = (code, msg) => { const e = new Error(msg); e.code = code; return e; };

/** Gửi PPTX + link tới Worker → kết quả {page_number, appended, kept_blank, edit_url}. Lỗi: Error có .code (not_configured, bad_link, network, hoặc mã Worker trả). */
async function fillViaBot(blob, title, designUrl, opts = {}) {
  const base = opts.base != null ? opts.base : botUrl();
  if (!base) throw botErr('not_configured', 'Lotus Bot chưa được bật trên bản này');
  if (!parseDesignId(designUrl)) throw botErr('bad_link', 'Link này không phải link thiết kế Canva');
  const f = opts.fetch || ((...a) => fetch(...a));
  const fd = new FormData(); const t = String(title || 'Lotus Studio').slice(0, 50);
  fd.set('title', t); fd.set('design_url', String(designUrl).trim()); fd.set('file', blob, t + '.pptx');
  const headers = botSid() ? { Authorization: 'Bearer ' + botSid() } : {};
  let r; try { r = await f(base + '/fill', { method: 'POST', body: fd, headers }); } catch (e) { throw botErr('network', 'Không gọi được Lotus Bot: ' + e.message); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 401) { setBotSid(''); const err = botErr('login', 'Cần đăng nhập Canva'); err.authUrl = botAuthUrl(); throw err; }
  if (!r.ok || !j.ok) throw botErr(j.error || 'canva_failed', j.detail || ('Lotus Bot trả lỗi ' + r.status));
  // link mở Canva dựng từ id đã kiểm tra, không dùng chuỗi Worker trả về làm href
  return { ...j, edit_url: 'https://www.canva.com/design/' + parseDesignId(designUrl) + '/edit' };
}

/* Lời Lotus Bot theo mã lỗi: trêu nhẹ tình huống, rồi chỉ cách. */
const BOT_ERRORS = {
  bad_admin_code: ['Mã quản trị này tôi không nhận ra, chắc gõ nhầm.', 'Mã quản trị là mã chủ xưởng đã đặt cho Worker (LOTUS_ADMIN_CODE). Hỏi chủ xưởng nhé.'],
  share_not_configured: ['Worker của xưởng chưa đặt mã quản trị, nên chưa chia sẻ phiên được.', 'Chủ xưởng chạy: wrangler secret put LOTUS_ADMIN_CODE (xem worker/README.md).'],
  not_configured: ['Bản này chưa bật Lotus Bot, nên tôi chỉ đứng đây cười thôi.', 'Bạn vẫn tải PPTX rồi kéo vào Canva bằng tay được.'],
  bad_link: ['Link này mà là Canva thì tôi là hoa hồng.', 'Mở thiết kế trong Canva, copy link trên thanh địa chỉ (có chữ /design/) rồi dán lại nhé.'],
  login: ['Chưa đăng nhập mà bảo tôi vào Canva thì tôi đứng ngoài cửa thôi.', 'Xưởng chưa mở phiên chung trên Worker: bấm "Đăng nhập Canva" (một lần, tôi nhớ 30 ngày trên máy này) rồi nhờ tôi điền lại, hoặc nhờ chủ xưởng bấm "Quản trị" chia sẻ phiên.'],
  popup_blocked: ['Trình duyệt chặn cửa sổ đăng nhập, tôi gõ cửa mà cửa khoá.', 'Cho phép cửa sổ bật lên cho trang này, hoặc bấm link "Mở trang đăng nhập Canva" bên dưới rồi quay lại đây.'],
  canva_busy: ['Canva đang bận, tôi gõ cửa mà chưa ai mở.', 'Thử lại sau vài phút; bạn vẫn đang đăng nhập, không phải làm lại.'],
  share_required: ['Thiết kế này không thuộc tài khoản Canva của xưởng, cũng không thuộc tài khoản bạn đăng nhập.', 'Dán link file do xưởng tạo và chia sẻ cho bạn; file của riêng bạn thì bấm "Đăng nhập tài khoản riêng" đúng tài khoản có file đó.'],
  design_not_found: ['Tôi tìm mãi không thấy thiết kế này, chắc nó trốn.', 'Kiểm tra lại link, hoặc thiết kế đã bị xoá hay nằm ở tài khoản khác.'],
  design_blocked: ['Đây là mẫu gốc của Lotus, tôi không dám điền vào đó đâu.', 'Dán link thiết kế riêng của bạn nhé.'],
  insert_unverified: ['Canva bảo xong mà số trang lại khác tôi tính, nên tôi dừng lại cho chắc.', 'Mở thiết kế xem đã có trang mới chưa rồi hãy thử lại, kẻo bị đúp.'],
  too_many: ['Hôm nay bạn nhờ tôi hơi nhiều, tay tôi mỏi rồi.', 'Đợi một lúc rồi thử lại; gấp thì tải PPTX kéo vào Canva.'],
  unsupported_design: ['Thiết kế này không phải loại trang cố định, tôi không điền được.', 'Dùng thiết kế kiểu Bài đăng Instagram / Áp phích (có trang) nhé.'],
  network: ['Tôi gọi Worker mà không ai bắt máy.', 'Kiểm tra mạng rồi thử lại; không được thì tải PPTX nhập tay.'],
  canva_failed: ['Canva trả lời tôi bằng một câu khó hiểu.', 'Thử lại; vẫn lỗi thì tải PPTX rồi kéo vào Canva.'],
};
function botError(e) {
  const [quip, how] = BOT_ERRORS[e.code] || BOT_ERRORS.canva_failed;
  const box = el('div', { className: 'botResult', role: 'alert' }, botSay('tease', quip), el('p', { className: 'sub', textContent: how + (e.message && !BOT_ERRORS[e.code] ? ' (' + e.message + ')' : '') }));
  if (e.code === 'share_required' || e.code === 'bad_link' || e.code === 'login' || e.code === 'popup_blocked') box.append(el('p', {}, helpButton(e.code === 'bad_link' ? 'canva-fill' : 'canva-login'), ' Bấm "?" để Lotus Bot chỉ từng bước.'));
  return box;
}
function botResult(r) {
  const where = r.appended ? `Thiết kế không còn trang trống nên tôi thêm trang ${r.page_number} ở cuối.` : `Tôi điền vào trang ${r.page_number} (trang trống đầu tiên).`;
  const extra = r.kept_blank ? ` Trang trống cũ giờ nằm ngay sau (trang ${r.page_number + 1}); tôi không tự xoá trang nào cho chắc, bạn xoá tay nếu muốn.` : '';
  return el('div', { className: 'botResult' }, botSay('wink', 'Xong rồi, không đụng vào trang nào có sẵn đâu.'),
    el('p', { className: 'sub', textContent: where + extra }),
    el('p', {}, el('a', { className: 'btn', href: r.edit_url, target: '_blank', rel: 'noopener', textContent: 'Mở trong Canva ↗' })));
}

/** Ô dán link + đăng nhập Canva + nút gọi Lotus Bot, đặt dưới các nút xuất của mẫu Canva. Không có địa chỉ bot → chỉ hướng dẫn (và vẫn tải PPTX được). */
function lotusBotFillBox(s, page, out) {
  const inp = el('input', { type: 'url', id: 'canvaLink', className: 'txt', value: PREF.canvaLink || '', placeholder: 'https://www.canva.com/design/…/edit', ariaLabel: 'Link thiết kế Canva của bạn' });
  inp.onchange = () => { PREF.canvaLink = inp.value.trim(); savePref(); };
  const res = el('div');
  const head = el('div', { className: 'bar' }, el('b', { textContent: '🪷 Lotus Bot điền mẫu này vào Canva của bạn' }), helpButton('canva-fill'));
  const box = el('div', { className: 'field waBox' }, head,
    el('label', { htmlFor: 'canvaLink', textContent: 'Link thiết kế Canva (file xưởng chia sẻ cho bạn, hoặc file trong tài khoản bạn đăng nhập bên dưới)' }), inp);
  if (!botUrl()) { box.append(botSay('happy', 'Bản này chưa bật Lotus Bot, nên tạm thời bạn tải PPTX rồi kéo vào Canva nhé. Bấm "?" tôi chỉ cách.'), res); return box; }
  // trạng thái đăng nhập: một dòng + nút Đăng nhập / Đăng xuất
  const status = el('div', { className: 'bar botAuth', id: 'botAuth' });
  const adminBtn = () => mkBtn('Quản trị', async () => {
    // chủ xưởng: đăng nhập tài khoản Canva của xưởng (phiên riêng trên máy này) rồi chia sẻ cho cả xưởng bằng mã quản trị
    const code = typeof prompt === 'function' ? prompt('Mã quản trị của xưởng (LOTUS_ADMIN_CODE). Phiên Canva đang đăng nhập trên máy này sẽ dùng chung cho mọi sale; nhập "tat" để đóng phiên chung.') : '';
    if (!code) return;
    try {
      if (!botSid()) { res.replaceChildren(botSay('think', 'Đăng nhập tài khoản Canva của xưởng trong cửa sổ vừa mở đã.')); if (!(await loginHere())) throw botErr('login', ''); }
      const j = await botShare(code === 'tat' ? '' : code, code === 'tat' ? { unshare: true } : {});
      renderAuth(); res.replaceChildren(botSay('wink', j.shared ? 'Xong: cả xưởng dùng chung phiên Canva này. Sale chỉ cần dán link file bạn chia sẻ.' : 'Đã đóng phiên chung; từ giờ ai điền thì người đó đăng nhập.'));
    } catch (e) { res.replaceChildren(botError(e)); }
  }, 'btn line sm');
  const renderAuth = () => {
    status.replaceChildren();
    const login = (label) => mkBtn(label, async () => {
      const sid = await loginHere(); renderAuth();
      res.replaceChildren(sid ? botSay('wink', 'Đã đăng nhập. Giờ dán link thiết kế của bạn rồi nhờ tôi điền.') : botError(botErr('login', '')));
    }, 'btn sm');
    if (BOT_STATE.shared) {
      status.append(el('span', { className: 'botAuthOn', textContent: '● Xưởng đã mở Canva chung: dán link file xưởng chia sẻ là tôi điền, không cần đăng nhập' }));
      status.append(botSid() ? mkBtn('Đăng xuất tài khoản riêng', async () => { await botLogout(); renderAuth(); }, 'btn line sm') : login('Đăng nhập tài khoản riêng'));
    } else if (botSid()) status.append(el('span', { className: 'botAuthOn', textContent: '● Đã đăng nhập Canva trên máy này' }), mkBtn('Đăng xuất', async () => { await botLogout(); renderAuth(); }, 'btn line sm'));
    else status.append(el('span', { className: 'botAuthOff', textContent: '○ Chưa đăng nhập Canva' }), login('Đăng nhập Canva'));
    status.append(helpButton('canva-login'), adminBtn());
  };
  document.addEventListener('lotus-bot-status', renderAuth);
  if (!BOT_STATE.checked) botStatus();
  let pending = null;   // một lượt đăng nhập tại một thời điểm (bấm hai nút liên tiếp dùng chung lượt)
  const loginHere = () => {
    if (pending) return pending;
    const L = botLogin();
    res.replaceChildren(L.blocked ? el('div', {}, botError(botErr('popup_blocked', '')), el('p', {}, el('a', { className: 'btn line', href: L.url, target: '_blank', rel: 'noopener', textContent: 'Mở trang đăng nhập Canva ↗' })))
      : botSay('think', 'Đăng nhập trong cửa sổ vừa mở; xong tôi tự biết, không cần bấm gì thêm.'));
    pending = L.done.finally(() => { pending = null; });
    return pending;
  };
  document.addEventListener('lotus-bot-login', renderAuth);
  renderAuth();
  const go = mkBtn('🪷 Nhờ Lotus Bot điền vào Canva', async () => {
    PREF.canvaLink = inp.value.trim(); savePref();
    if (!parseDesignId(inp.value)) { res.replaceChildren(botError(botErr('bad_link', ''))); return; }
    go.disabled = true;
    if (!botSid() && !BOT_STATE.shared) { if (!(await loginHere())) { renderAuth(); res.replaceChildren(botError(botErr('login', ''))); go.disabled = false; return; } renderAuth(); }
    const work = typeof botWorking === 'function' ? botWorking('Đang đóng gói mẫu, rồi cả đội sang Canva tìm trang trống…') : botSay('think', 'Đang đóng gói mẫu, rồi tôi sang Canva tìm trang trống…'); res.replaceChildren(work);
    try {
      const title = exportName(s, (PS.photos[s.main] || { name: 'anh' }).name).replace(/\.jpg$/, '');
      const blob = await pptxForSpec(s); if (work.say) { work.say('Đã đóng gói, đang gõ cửa Canva…'); work.set(0.5); }
      const r = await fillViaBot(blob, title, inp.value); if (work.done) work.done();
      if (typeof memLog === 'function') memLog('fill', { page: r.page_number, appended: !!r.appended });
      res.replaceChildren(botResult(r));
    } catch (e) { renderAuth(); res.replaceChildren(botError(e)); document.dispatchEvent(new CustomEvent('lotus-bot-error')); }
    finally { go.disabled = false; }
  }, 'btn');
  box.append(status, el('div', { className: 'bar' }, go), res);
  return box;
}
