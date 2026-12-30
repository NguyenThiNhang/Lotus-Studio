/* Lotus Bot: sổ hành động. Mỗi hành động là một việc lặt vặt trong app mà bot làm thay khi được nhờ (qua chat, bảng lệnh Ctrl+K hay macro).
   run(slots, ctx) trả về câu báo kết quả. ctx là lớp nối vào app (botAppCtx) để test được bằng ctx giả; mọi hàm app đều kiểm tra typeof,
   phần nào chưa có thì báo "chưa bật" chứ không đổ lỗi. Không AI, không mạng, không giá. */
const bx = (name, args) => { try { const f = typeof globalThis[name] === 'function' ? globalThis[name] : null; return f ? f(...(args || [])) : undefined; } catch (e) { return undefined; } };
/** Lớp nối vào app thật. Hàm app là const/let ở mức script nên gọi qua tên trong chính bundle (cùng phạm vi), bọc try để thiếu cũng không vỡ. */
function botAppCtx() {
  const has = f => typeof f === 'function';
  const S = () => (typeof PS !== 'undefined' ? PS : null), P = () => (typeof PREF !== 'undefined' ? PREF : null);
  const refresh = () => { if (has(typeof savePref !== 'undefined' ? savePref : null)) savePref(); if (typeof photos === 'function') return photos(); };
  const buttonWith = t => (typeof document !== 'undefined' ? [...document.querySelectorAll('button')].find(b => (b.textContent || '').trim().startsWith(t)) : null);
  return {
    photosCount: () => (S() ? S().photos.length : 0), market: () => (S() ? S().market : 'us'), inEditor: () => !!(S() && S().spec), hasBot: () => (typeof botUrl === 'function' ? !!botUrl() : false),
    setMarket(id) { const s = S(), p = P(); if (!s || !p || s.market === id) return; p.market = s.market = id; if (typeof setMarket === 'function') setMarket(id); if (typeof THEMES !== 'undefined') s.theme = THEMES[0].id; s.season = 'all'; p.logo = null; s.spec = null; if (typeof histReset === 'function') histReset(); refresh(); },
    setFormat(k) { const s = S(); if (!s) return; s.format = k; if (s.spec) s.spec.format = k; refresh(); },
    setTheme(q) { const s = S(); if (!s || typeof THEMES === 'undefined') return null; const n = viNorm(q); const t = THEMES.find(t => viNorm(t.name) === n) || THEMES.find(t => viNorm(t.name).includes(n) || t.id === n); if (!t) return null; s.theme = t.id; if (s.spec) s.spec.theme = t.id; refresh(); return t.name; },
    randomize() { if (typeof randomize === 'function') randomize(); },
    openSection(id) {
      const titles = { photos: ['Ảnh trong mẫu', 'Cắt, xoay, lật', 'Ô ảnh'], text: ['Chữ'], logo: ['Logo và WhatsApp'], cover: ['Che mặt bé'], color: ['Màu và ánh sáng'], templates: ['Đổi từng phần của mẫu', 'Bước 2'], canva: ['Bước 2: chọn mẫu Canva'], export: ['Tải ảnh này'] };
      if (typeof document === 'undefined') return null;
      for (const t of titles[id] || []) {
        const sum = [...document.querySelectorAll('details.card > summary, h3')].find(e => (e.textContent || '').trim().startsWith(t));
        if (sum) { if (sum.parentElement && 'open' in sum.parentElement) sum.parentElement.open = true; sum.scrollIntoView && sum.scrollIntoView({ block: 'start', behavior: 'smooth' }); return t; }
        const b = buttonWith(t); if (b) { b.scrollIntoView && b.scrollIntoView({ block: 'center', behavior: 'smooth' }); return t; }
      }
      return null;
    },
    toggleWa(on) { const s = S(), p = P(); if (!p) return; p.wa = on; if (s && s.spec) s.spec.wa = on; refresh(); },
    toggleFooter(on) { const s = S(), p = P(); if (!p) return; p.footer = on; if (s && s.spec) s.spec.footer = on; refresh(); },
    setLogo(id) { const s = S(), p = P(); if (!p) return; p.logo = id; if (s && s.spec) s.spec.logo = id; refresh(); },
    exportOne() { const b = buttonWith('Tải ảnh này'); if (b) { b.click(); return true; } if (typeof saveNow === 'function') { saveNow(); return true; } return false; },
    async exportMany(n, opts = {}) {
      const s = S(); if (!s) return false;
      if (opts.q) {   // tìm mẫu trước, chưa đụng gì vào trạng thái; không có mẫu thì trả 0 và giữ nguyên mọi thứ
        const mk = opts.market || s.market; if (typeof loadTplMarket === 'function') await loadTplMarket(mk);
        const list = typeof canvaPages === 'function' ? canvaPages(mk, '', opts.q) : []; if (!list.length) return 0;
        if (opts.market && opts.market !== s.market) this.setMarket(opts.market);
        if (typeof CV !== 'undefined') { CV.q = opts.q; CV.series = ''; } if (typeof CANVA !== 'undefined') s.cat = CANVA;
        s.spec = typeof newCanvaSpec === 'function' ? newCanvaSpec(list[0].src) : null; await refresh();
      } else if (opts.market && opts.market !== s.market) this.setMarket(opts.market);
      if (!s.spec) return false;
      const out = (typeof document !== 'undefined' && document.querySelector('.out')) || (typeof el === 'function' ? el('div', { className: 'out' }) : null);
      const specs = s.spec.layout === 'canva' && typeof batchSpecs === 'function' ? batchSpecs(s.spec, s.photos, n) : s.photos.slice(0, n).map((_, i) => ({ ...s.spec, main: i, covers: i === s.spec.main ? s.spec.covers : [] }));
      if (typeof exportMany === 'function') { await exportMany(specs, out); return specs.length; }
      return false;
    },
    exportPptx() { const b = buttonWith('Tải PPTX'); if (b) { b.click(); return true; } return false; },
    fillCanva() { const b = buttonWith('🪷 Nhờ Lotus Bot'); if (b) { b.click(); return true; } return false; },
    openHelp(topic) { if (typeof openBot === 'function') openBot(topic); },
    showKeys() { if (typeof showKeys === 'function') showKeys(); },
    async search(q, pickFirst = false) { const s = S(); if (!s) return 0; if (typeof CV !== 'undefined') { CV.q = q; } s.spec = null; if (typeof CANVA !== 'undefined') s.cat = CANVA; await refresh();
      if (pickFirst && typeof canvaPages === 'function' && typeof newCanvaSpec === 'function') { const list = canvaPages(s.market, typeof CV !== 'undefined' ? CV.series : '', q); if (list.length) { s.spec = newCanvaSpec(list[0].src); await refresh(); } return list.length; } return -1; },
    async setSeries(name) { const s = S(); if (!s) return; if (typeof CV !== 'undefined') { CV.series = name; CV.q = ''; } s.spec = null; if (typeof CANVA !== 'undefined') s.cat = CANVA; await refresh(); },
    addCover() { const s = S(); if (!s || !s.spec) return false; s.spec.covers.push({ x: 50, y: 30, r: 8 }); refresh(); return true; },
    undo() { if (typeof histGo === 'function') histGo(true); }, redo() { if (typeof histGo === 'function') histGo(false); },
    copyImage() { if (typeof copyImage === 'function' && typeof finalCanvas === 'function') { copyImage(finalCanvas(), '📋 Đã chép ảnh'); return true; } return false; },
    goBack() { const s = S(); if (!s) return; s.spec = null; refresh(); },
    clearPhotos() { const s = S(); if (!s) return; s.photos = []; s.spec = null; refresh(); },
    startTour(id) { if (typeof startTour === 'function') { startTour(id); return true; } return false; },
    openPalette() { if (typeof openPalette === 'function') { openPalette(); return true; } return false; },
    memExport() { if (typeof memDownload === 'function') { memDownload(); return true; } return false; },
    memImport() { if (typeof memImportPick === 'function') { memImportPick(); return true; } return false; },
    memClear() { if (typeof memClear === 'function') { memClear(); return true; } return false; },
    addReminder(time, text) { if (typeof addReminder === 'function') { addReminder({ at: time, text }); return true; } return false; },
    setGoal(n) { if (typeof memSet === 'function') { memSet('goal', n); return true; } return false; },
    badges() { return typeof memLoad === 'function' ? (memLoad().badges || []) : null; },
    report() { return typeof memReport === 'function' ? memReport() : null; },
    macroStart(name) { return typeof macroStart === 'function' ? macroStart(name) : null; }, macroStop() { return typeof macroStop === 'function' ? macroStop() : null; },
    macroRun(name) { return typeof macroRun === 'function' ? macroRun(name) : null; }, macroList() { return typeof macroList === 'function' ? macroList() : null; },
    togglePause() { return typeof togglePause === 'function' ? togglePause() : null; }, hideBot() { return typeof hideFor24h === 'function' ? (hideFor24h(), true) : false; }, showBot() { return typeof showBotAgain === 'function' ? (showBotAgain(), true) : false; },
    openVideo() { if (typeof location !== 'undefined') location.href = 'video/'; },
    setWa(num) { const p = P(); if (!p) return; p.waNumber = num; const s = S(); if (s && s.spec) s.spec.waNumber = num; refresh(); },
    setName(name) { const p = P(); if (p) { p.waName = name; const s = S(); if (s && s.spec) s.spec.waName = name; refresh(); } if (typeof memSet === 'function') memSet('name', name); },
  };
}

const SECTION_NAMES = { photos: 'Ô ảnh', text: 'Chữ', logo: 'Logo và WhatsApp', cover: 'Che mặt bé', color: 'Màu và ánh sáng', templates: 'Đổi từng phần của mẫu', canva: 'Kho mẫu Canva', export: 'Tải ảnh' };
const LOGO_NAMES = { pink: 'hồng', navy: 'navy', gold: 'vàng', white: 'trắng' };
const notYet = 'Phần này chưa bật trong bản app hiện tại.';
/** Sổ hành động: id → { label, hint, destructive?, confirmIf?, mood?, run(slots, ctx) }. label/hint dùng cho bảng lệnh Ctrl+K. */
const BOT_ACTIONS = {
  'set-market': { label: 'Đổi thị trường', hint: 'US hoặc UK', run: (s, c) => { c.setMarket(s.market); return `Đã sang ${s.market.toUpperCase()}. Màu, font, logo, câu chữ và kho mẫu đổi theo.`; } },
  'set-format': { undoable: true, label: 'Đổi khổ ảnh', hint: '4:5, 1:1, 9:16', run: (s, c) => { c.setFormat(s.format); return `Khổ ${s.format} rồi nhé.`; } },
  'set-theme': { undoable: true, label: 'Đổi tông màu', hint: 'tên bảng màu', run: (s, c) => { const n = c.setTheme(s.q); return n ? `Tông màu "${n}".` : `Không có tông màu nào tên "${s.q}". Mở mục "Thị trường, khổ và tông màu" để xem danh sách.`; } },
  random: { undoable: true, label: 'Mẫu ngẫu nhiên', hint: '🎲', run: (s, c) => { c.randomize(); return 'Xúc xắc đã gieo. Không ưng thì bảo tôi gieo tiếp.'; } },
  'open-section': { label: 'Mở một mục trong trình sửa', hint: 'ảnh, chữ, logo, che mặt, màu', run: (s, c) => { if (!c.inEditor()) return 'Bạn chưa mở mẫu nào. Chọn một mẫu trước rồi tôi mở mục đó cho.'; const t = c.openSection(s.section); return t ? `Mở mục "${t}" rồi, nhìn xuống nhé.` : `Mẫu này không có mục ${SECTION_NAMES[s.section] || s.section}.`; } },
  'toggle-wa': { undoable: true, label: 'Bật / tắt WhatsApp', hint: '', run: (s, c) => { c.toggleWa(s.toggle === 'on'); return s.toggle === 'on' ? 'WhatsApp đã bật. Nhớ kiểm tra số trước khi tải.' : 'WhatsApp đã tắt cho ảnh này.'; } },
  'toggle-footer': { undoable: true, label: 'Bật / tắt chữ chân', hint: 'LOTUS SMOCK FACTORY', run: (s, c) => { c.toggleFooter(s.toggle === 'on'); return `Chữ chân đã ${s.toggle === 'on' ? 'bật' : 'tắt'}.`; } },
  'set-logo': { undoable: true, label: 'Chọn bản logo', hint: 'hồng, navy, vàng, trắng', run: (s, c) => { c.setLogo(s.logo); return `Logo ${LOGO_NAMES[s.logo]}. ${s.logo === 'white' ? 'Nền sáng thì logo trắng tàng hình đấy nhé.' : ''}`.trim(); } },
  'export-one': { label: 'Tải ảnh này', hint: 'Ctrl+S', run: (s, c) => (c.inEditor() ? (c.exportOne(), 'Đang xuất ảnh đang xem.') : 'Chưa có mẫu nào đang mở để tải.') },
  'export-many': { label: 'Tải nhiều ảnh cùng mẫu', hint: 'tải 5 ảnh UK mẫu Q&A', confirmIf: (s, c) => Math.min(s.n || 0, c.photosCount()) > 12, confirmText: (s, c) => `Xuất ${Math.min(s.n, c.photosCount())} ảnh một lượt hơi nhiều, máy có thể chậm. Làm luôn chứ?`,
    run: async (s, c) => { const have = c.photosCount(); if (!have) return 'Chưa có ảnh nào ở Bước 1.'; if (s.n === 0) return '0 ảnh thì tôi nghỉ tay nhé.'; const n = Math.max(1, Math.min(s.n || have, have)); const opts = {}; if (s.market) opts.market = s.market; if (s.q) opts.q = s.q;
      if (!s.q && !c.inEditor()) return 'Chưa mở mẫu nào. Chọn mẫu trước, hoặc nói rõ mẫu: "tải 5 ảnh UK mẫu Q&A".';
      const r = Object.keys(opts).length ? await c.exportMany(n, opts) : await c.exportMany(n);
      if (r === 0) return `Không có mẫu nào khớp "${s.q}", tôi chưa đổi gì cả.`; if (r === false) return 'Chưa mở mẫu nào. Chọn mẫu trước rồi tôi xuất cho cả loạt.';
      return `Đang xuất ${n} ảnh${s.n > have ? ` (bạn chỉ có ${have} ảnh)` : ''}. Kéo xuống xem kết quả.`; } },
  'export-pptx': { label: 'Tải PPTX nhiều lớp', hint: 'mở được trong Canva', run: (s, c) => (c.exportPptx() ? 'Đang đóng gói PPTX.' : 'Nút PPTX chỉ có khi đang mở một mẫu.') },
  'fill-canva': { label: 'Nhờ Lotus Bot điền vào Canva', hint: 'cần đăng nhập Canva một lần và link thiết kế của bạn', run: (s, c) => (!c.hasBot() ? 'Bản này chưa bật phần điền Canva. Tải PPTX rồi kéo vào Canva nhé.' : c.fillCanva() ? 'Đang điền vào Canva, theo dõi thanh tiến độ nhé.' : 'Mở một mẫu Canva trước, rồi dán link thiết kế vào ô dưới ảnh.') },
  'search-template': { label: 'Tìm mẫu có chữ', hint: 'tìm mẫu có chữ sketch', run: async (s, c) => { const n = await c.search(s.q); return n === 0 ? `Không có mẫu nào chứa "${s.q}".` : `Đang lọc mẫu có chữ "${s.q}".`; } },
  'set-series': { label: 'Mở loạt bài Canva (UK)', hint: 'Q&A, How to order…', run: async (s, c) => { await c.setSeries(s.series); return `Loạt "${s.series}" đây.`; } },
  'clear-photos': { label: 'Xoá hết ảnh đã chọn', hint: 'cần xác nhận', destructive: true, confirmText: () => 'Xoá hết ảnh đã chọn (ảnh trong máy bạn không mất)?', run: (s, c) => { c.clearPhotos(); return 'Đã dọn sạch. Chọn ảnh mới ở Bước 1.'; } },
  'add-cover': { undoable: true, label: 'Thêm miếng che mặt', hint: '', run: (s, c) => (c.addCover() ? 'Thêm một miếng che rồi, kéo nó tới đúng mặt bé.' : 'Mở một mẫu trước đã.') },
  undo: { label: 'Hoàn tác', hint: 'Ctrl+Z', run: (s, c) => { c.undo(); return 'Lùi một bước.'; } },
  redo: { label: 'Làm lại', hint: 'Ctrl+Y', run: (s, c) => { c.redo(); return 'Tiến một bước.'; } },
  'copy-image': { label: 'Chép ảnh vào bộ nhớ tạm', hint: 'Ctrl+C', run: (s, c) => (c.copyImage() ? 'Đang chép ảnh, dán bằng Ctrl+V.' : 'Mở một mẫu trước đã.') },
  'go-back': { label: 'Về dãy ảnh', hint: 'Esc', run: (s, c) => { c.goBack(); return 'Về dãy ảnh rồi.'; } },
  'show-keys': { label: 'Bảng phím tắt', hint: 'F1', run: (s, c) => { c.showKeys(); return 'Bảng phím tắt đây.'; } },
  'open-palette': { label: 'Bảng lệnh nhanh', hint: 'Ctrl+K', run: (s, c) => (c.openPalette() ? 'Bảng lệnh mở rồi.' : notYet) },
  'list-commands': { label: 'Danh sách lệnh', hint: '', mood: 'wink', run: () => 'Tôi làm được: ' + Object.values(BOT_ACTIONS).filter(a => a.label !== 'Danh sách lệnh').map(a => a.label).join(' · ') + '. Gõ tự nhiên là được, ví dụ "đổi sang UK", "tải 5 ảnh UK mẫu Q&A", "mở mục chữ".' },
  'start-tour': { label: 'Tour hướng dẫn', hint: 'lần đầu / canva', run: (s, c) => (c.startTour(/canva/.test(s.q || '') ? 'canva' : 'first') ? 'Bắt đầu tour, nhìn vào vùng sáng nhé.' : notYet) },
  'open-help': { label: 'Mở hướng dẫn về…', hint: 'chủ đề', run: (s, c, chat) => chat ? chat.kbReply(s.q) : null },
  'mem-export': { label: 'Xuất trí nhớ ra file', hint: 'lotus-bot-memory.json', run: (s, c) => (c.memExport() ? 'Đang tải file trí nhớ. Giữ kỹ, nhập lại là tôi nhớ hết.' : notYet) },
  'mem-import': { label: 'Nhập trí nhớ từ file', hint: '', run: (s, c) => (c.memImport() ? 'Chọn file lotus-bot-memory.json nhé.' : notYet) },
  'mem-clear': { label: 'Xoá trí nhớ', hint: 'cần xác nhận', destructive: true, confirmText: () => 'Quên sạch lịch sử, macro, streak, huy hiệu? Không hoàn tác được.', run: (s, c) => (c.memClear() ? 'Tôi quên hết rồi. Ta làm quen lại từ đầu nhé.' : notYet) },
  'add-reminder': { label: 'Nhắc việc trong app', hint: 'nhắc tôi 9:00 đăng bài', run: (s, c) => (c.addReminder(s.time, s.q || 'đến giờ rồi') ? `Tới ${s.time} khi app đang mở tôi sẽ nhắc: "${s.q || 'đến giờ rồi'}".` : notYet) },
  'set-goal': { label: 'Mục tiêu ảnh mỗi ngày', hint: 'số ảnh', run: (s, c) => (c.setGoal(s.n) ? `Mục tiêu ${s.n} ảnh một ngày. Tôi sẽ lo lắng giúp bạn.` : notYet) },
  'show-badges': { label: 'Huy hiệu', hint: '', run: (s, c) => { const b = c.badges(); return b === null ? notYet : b.length ? 'Huy hiệu của bạn: ' + b.join(', ') : 'Chưa có huy hiệu nào. Tải ảnh đầu tiên là có ngay.'; } },
  'today-report': { label: 'Hôm nay làm gì rồi', hint: '', run: (s, c) => c.report() || notYet },
  'macro-start': { label: 'Ghi macro', hint: 'ghi macro tên', run: (s, c) => { const r = c.macroStart(s.q || 'macro'); return r === null ? notYet : `Đang ghi macro "${s.q || 'macro'}". Làm việc qua lệnh của tôi rồi gõ "dừng macro".`; } },
  'macro-stop': { label: 'Dừng ghi macro', hint: '', run: (s, c) => { const r = c.macroStop(); return r === null ? notYet : r ? `Đã lưu macro "${r}".` : 'Có đang ghi macro nào đâu.'; } },
  'macro-run': { label: 'Chạy macro', hint: 'chạy macro tên', run: async (s, c) => { const r = await c.macroRun(s.q); return r === null ? notYet : r ? `Chạy xong macro "${s.q}" (${r} bước).` : `Không có macro "${s.q}".`; } },
  'macro-list': { label: 'Danh sách macro', hint: '', run: (s, c) => { const l = c.macroList(); return l === null ? notYet : l.length ? 'Macro: ' + l.join(', ') : 'Chưa có macro nào. Gõ "ghi macro tên" để bắt đầu.'; } },
  'toggle-pause': { label: 'Tạm dừng / tiếp tục chuyển động', hint: '', run: (s, c) => { const r = c.togglePause(); return r === null ? notYet : r ? 'Tôi đứng yên đây, chỉ nói bằng chữ.' : 'Nhúc nhích lại rồi.'; } },
  'hide-bot': { label: 'Ẩn Lotus Bot 24 giờ', hint: '', run: (s, c) => (c.hideBot() ? 'Tôi đi đây, 24 giờ nữa gặp lại. Nút nhỏ góc phải gọi tôi bất cứ lúc nào.' : notYet) },
  'show-bot': { label: 'Hiện Lotus Bot', hint: '', run: (s, c) => (c.showBot() ? 'Có mặt!' : 'Tôi vẫn ở đây mà.') },
  'open-video': { label: 'Mở trang video', hint: '🎬', run: (s, c) => { c.openVideo(); return 'Sang trang video.'; } },
  'set-wa': { label: 'Đặt số WhatsApp', hint: 'số của chính bạn', run: (s, c) => { c.setWa(s.phone); return `Số ${s.phone} đã vào ô WhatsApp, nhớ trên máy này.`; } },
  'set-name': { label: 'Đặt tên sale', hint: '', run: (s, c) => { c.setName(s.q); return `Chào ${s.q}. Ảnh US sẽ in "Ms. ${s.q}".`; } },
  greet: { label: 'Chào hỏi', hint: '', mood: 'happy', run: () => pick(['Chào bạn! Hôm nay làm ảnh cho khách nào đây?', 'Xin chào. Tôi nở sẵn rồi, bạn cứ sai việc.', 'Chào. Gõ "lệnh" để xem tôi làm được gì nhé.']) },
  thanks: { label: 'Cảm ơn', hint: '', mood: 'wink', run: () => pick(['Không có gì, tôi là hoa sen mà, quen với việc đứng đẹp rồi.', 'Có gì đâu. Nhớ xoa đầu tôi là được.', 'Rất hân hạnh. Giờ đi tải ảnh đi.']) },
  tease: { label: 'Trêu một câu', hint: '', mood: 'tease', run: () => (typeof hoverQuip === 'function' ? hoverQuip() : 'Tôi đang bận nghĩ câu trêu, quay lại sau nhé.') },
};
