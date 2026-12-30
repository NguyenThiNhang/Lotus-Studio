/* Lotus Studio — "Nhờ Lotus Bot điền vào Canva": sale dán link thiết kế Canva (đã bật chia sẻ "có thể chỉnh sửa"), app đóng gói
   PPTX nhiều lớp và gửi tới Worker Lotus Bot (worker/), Worker tìm trang trống đầu tiên trong thiết kế đó, điền mẫu vào rồi báo lại.
   Không đăng nhập, không token phía sale. Địa chỉ Worker: LOTUS_BOT_URL (brand.js) hoặc PREF.botUrl (quản trị dán vào, tuỳ chọn). */

const botUrl = () => String(PREF.botUrl || (typeof LOTUS_BOT_URL === 'string' ? LOTUS_BOT_URL : '') || '').trim().replace(/\/+$/, '');
const setBotUrl = u => { PREF.botUrl = String(u || '').trim().replace(/\/+$/, ''); savePref(); };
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
  let r; try { r = await f(base + '/fill', { method: 'POST', body: fd }); } catch (e) { throw botErr('network', 'Không gọi được Lotus Bot: ' + e.message); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (!r.ok || !j.ok) throw botErr(j.error || 'canva_failed', j.detail || ('Lotus Bot trả lỗi ' + r.status));
  // link mở Canva dựng từ id đã kiểm tra, không dùng chuỗi Worker trả về làm href
  return { ...j, edit_url: 'https://www.canva.com/design/' + parseDesignId(designUrl) + '/edit' };
}

/* Lời Lotus Bot theo mã lỗi: trêu nhẹ tình huống, rồi chỉ cách. */
const BOT_ERRORS = {
  not_configured: ['Bản này chưa bật Lotus Bot, nên tôi chỉ đứng đây cười thôi.', 'Bạn vẫn tải PPTX rồi kéo vào Canva bằng tay được.'],
  bad_link: ['Link này mà là Canva thì tôi là hoa hồng.', 'Mở thiết kế trong Canva, copy link trên thanh địa chỉ (có chữ /design/) rồi dán lại nhé.'],
  share_required: ['Khoá cửa rồi bảo tôi vào dọn nhà là hơi khó.', 'Trong Canva: Chia sẻ → Bất kỳ ai có liên kết → Có thể chỉnh sửa → Sao chép liên kết, rồi dán lại.'],
  design_not_found: ['Tôi tìm mãi không thấy thiết kế này, chắc nó trốn.', 'Kiểm tra lại link, hoặc thiết kế đã bị xoá hay chuyển sang tài khoản khác.'],
  design_blocked: ['Đây là mẫu gốc của Lotus, tôi không dám điền vào đó đâu.', 'Dán link thiết kế riêng của bạn nhé.'],
  insert_unverified: ['Canva bảo xong mà số trang lại khác tôi tính, nên tôi dừng lại cho chắc.', 'Mở thiết kế xem đã có trang mới chưa rồi hãy thử lại, kẻo bị đúp.'],
  too_many: ['Hôm nay bạn nhờ tôi hơi nhiều, tay tôi mỏi rồi.', 'Đợi một lúc rồi thử lại; gấp thì tải PPTX kéo vào Canva.'],
  unsupported_design: ['Thiết kế này không phải loại trang cố định, tôi không điền được.', 'Dùng thiết kế kiểu Bài đăng Instagram / Áp phích (có trang) nhé.'],
  bot_not_ready: ['Tôi chưa được quản trị đăng nhập Canva, tay chân còn bị trói.', 'Báo quản trị Lotus Studio mở link đăng nhập Lotus Bot một lần là xong.'],
  canva_busy: ['Canva đang bận hoặc hết lượt hôm nay, tôi gõ cửa mà không ai mở.', 'Thử lại sau vài phút nhé.'],
  network: ['Tôi gọi Worker mà không ai bắt máy.', 'Kiểm tra mạng rồi thử lại; không được thì tải PPTX nhập tay.'],
  canva_failed: ['Canva trả lời tôi bằng một câu khó hiểu.', 'Thử lại; vẫn lỗi thì tải PPTX rồi kéo vào Canva.'],
};
function botError(e) {
  const [quip, how] = BOT_ERRORS[e.code] || BOT_ERRORS.canva_failed;
  const box = el('div', { className: 'botResult', role: 'alert' }, botSay('tease', quip), el('p', { className: 'sub', textContent: how + (e.message && !BOT_ERRORS[e.code] ? ' (' + e.message + ')' : '') }));
  if (e.code === 'share_required' || e.code === 'bad_link') box.append(el('p', {}, helpButton(e.code === 'bad_link' ? 'canva-fill' : 'share-link'), ' Bấm "?" để Lotus Bot chỉ từng bước.'));
  return box;
}
function botResult(r) {
  const where = r.appended ? `Thiết kế không còn trang trống nên tôi thêm trang ${r.page_number} ở cuối.` : `Tôi điền vào trang ${r.page_number} (trang trống đầu tiên).`;
  const extra = r.kept_blank ? ` Trang trống cũ giờ nằm ngay sau (trang ${r.page_number + 1}); tôi không tự xoá trang nào cho chắc, bạn xoá tay nếu muốn.` : '';
  return el('div', { className: 'botResult' }, botSay('wink', 'Xong rồi, không đụng vào trang nào có sẵn đâu.'),
    el('p', { className: 'sub', textContent: where + extra }),
    el('p', {}, el('a', { className: 'btn', href: r.edit_url, target: '_blank', rel: 'noopener', textContent: 'Mở trong Canva ↗' })));
}

/** Ô dán link + nút gọi Lotus Bot, đặt dưới các nút xuất của mẫu Canva. Không có địa chỉ bot → chỉ hướng dẫn (và vẫn tải PPTX được). */
function lotusBotFillBox(s, page, out) {
  const inp = el('input', { type: 'url', id: 'canvaLink', className: 'txt', value: PREF.canvaLink || '', placeholder: 'https://www.canva.com/design/…/edit', ariaLabel: 'Link thiết kế Canva của bạn' });
  inp.onchange = () => { PREF.canvaLink = inp.value.trim(); savePref(); };
  const res = el('div');
  const head = el('div', { className: 'bar' }, el('b', { textContent: '🪷 Lotus Bot điền mẫu này vào Canva của bạn' }), helpButton('canva-fill'));
  const box = el('div', { className: 'field waBox' }, head,
    el('label', { htmlFor: 'canvaLink', textContent: 'Link thiết kế Canva của bạn (đã bật "Bất kỳ ai có link → Có thể chỉnh sửa")' }, helpButton('share-link')), inp);
  if (!botUrl()) { box.append(botSay('happy', 'Bản này chưa bật Lotus Bot, nên tạm thời bạn tải PPTX rồi kéo vào Canva nhé. Bấm "?" tôi chỉ cách.'), res); return box; }
  const go = mkBtn('🪷 Nhờ Lotus Bot điền vào Canva', async () => {
    PREF.canvaLink = inp.value.trim(); savePref();
    if (!parseDesignId(inp.value)) { res.replaceChildren(botError(botErr('bad_link', ''))); return; }
    go.disabled = true; const work = typeof botWorking === 'function' ? botWorking('Đang đóng gói mẫu, rồi cả đội sang Canva tìm trang trống…') : botSay('think', 'Đang đóng gói mẫu, rồi tôi sang Canva tìm trang trống…'); res.replaceChildren(work);
    try {
      const title = exportName(s, (PS.photos[s.main] || { name: 'anh' }).name).replace(/\.jpg$/, '');
      const blob = await pptxForSpec(s); if (work.say) { work.say('Đã đóng gói, đang gõ cửa Canva…'); work.set(0.5); }
      const r = await fillViaBot(blob, title, inp.value); if (work.done) work.done();
      if (typeof memLog === 'function') memLog('fill', { page: r.page_number, appended: !!r.appended });
      res.replaceChildren(botResult(r));
    } catch (e) { res.replaceChildren(botError(e)); document.dispatchEvent(new CustomEvent('lotus-bot-error')); }
    finally { go.disabled = false; }
  }, 'btn');
  box.append(el('div', { className: 'bar' }, go), res);
  return box;
}
