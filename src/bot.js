/* Lotus Studio — Lotus Bot: linh vật của web + hướng dẫn tại chỗ (không AI, không kết nối ngoài).
   botSvg(size, mood) vẽ linh vật (hoa sen có mặt) theo bộ màu Lotus; BOT_HELP là toàn bộ lời hướng dẫn: mỗi chủ đề có
   title, quip (câu trêu nhẹ mở đầu, vui vẻ, không bao giờ chê sale/khách/sản phẩm, không nhắc giá) và steps (từng bước, một câu một).
   helpButton(topic) là nút "?" đặt cạnh từng mục; botPanel(topic) là hộp hướng dẫn; botFab() là nút nổi "Hỏi Lotus Bot". */

const BOT_MOODS = ['happy', 'wink', 'tease', 'think'];
/** Linh vật: hoa sen hồng 5 cánh, mặt navy, má hồng. mood đổi mắt/miệng: happy (cười), wink (nháy), tease (nhướn mày), think (nhìn lên, tay cằm). */
function botSvg(size = 48, mood = 'happy') {
  const m = BOT_MOODS.includes(mood) ? mood : 'happy';
  const label = { happy: 'Lotus Bot đang cười', wink: 'Lotus Bot nháy mắt', tease: 'Lotus Bot trêu', think: 'Lotus Bot đang nghĩ' }[m];
  const petal = (rot, c) => `<ellipse cx="32" cy="18" rx="7.5" ry="15" fill="${c}" transform="rotate(${rot} 32 36)"/>`;
  const petals = [-56, -28, 0, 28, 56].map((r, i) => petal(r, i % 2 ? '#FD87BE' : '#DB2260')).join('');
  const eyes = {
    happy: '<circle cx="25" cy="39" r="2.6" fill="#011E46"/><circle cx="39" cy="39" r="2.6" fill="#011E46"/>',
    wink: '<circle cx="25" cy="39" r="2.6" fill="#011E46"/><path d="M35.5 39.5q3.5-3 7 0" stroke="#011E46" stroke-width="2" fill="none" stroke-linecap="round"/>',
    tease: '<circle cx="25" cy="40" r="2.6" fill="#011E46"/><circle cx="39" cy="40" r="2.6" fill="#011E46"/><path d="M21 33.5l7 1.5M43 33.5l-7 1.5" stroke="#011E46" stroke-width="2" stroke-linecap="round"/>',
    think: '<circle cx="25" cy="37.5" r="2.6" fill="#011E46"/><circle cx="39" cy="37.5" r="2.6" fill="#011E46"/><circle cx="47" cy="28" r="1.6" fill="#011E46" opacity=".6"/><circle cx="51" cy="23" r="1.1" fill="#011E46" opacity=".4"/>',
  }[m];
  const mouth = {
    happy: '<path d="M26 45q6 5 12 0" stroke="#011E46" stroke-width="2" fill="none" stroke-linecap="round"/>',
    wink: '<path d="M25 45q7 6 14 0" stroke="#011E46" stroke-width="2" fill="none" stroke-linecap="round"/>',
    tease: '<path d="M26 46q5 3 11-1" stroke="#011E46" stroke-width="2" fill="none" stroke-linecap="round"/>',
    think: '<path d="M28 46h8" stroke="#011E46" stroke-width="2" stroke-linecap="round"/>',
  }[m];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${label}">` +
    `<circle cx="32" cy="34" r="30" fill="#FDFAF0"/>${petals}` +
    `<circle cx="32" cy="42" r="14" fill="#FFF6EA" stroke="#D3215C" stroke-width="1.5"/>` +
    `<circle cx="21.5" cy="44.5" r="2.4" fill="#FD87BE" opacity=".7"/><circle cx="42.5" cy="44.5" r="2.4" fill="#FD87BE" opacity=".7"/>` +
    `${eyes}${mouth}<path d="M26 60q6 -5 12 0" stroke="#4C4D3B" stroke-width="2" fill="none" stroke-linecap="round"/></svg>`;
}

const BOT_HELP = {
  photos: { title: 'Chọn ảnh sản phẩm', quip: 'Không có ảnh thì tôi vẽ bằng niềm tin à? Cho tôi vài tấm trước đã.',
    steps: ['Bấm vào khung "Bước 1: chọn ảnh sản phẩm" rồi chọn ảnh trong máy, mỗi lần tối đa 12 ảnh.', 'Ảnh chụp bằng iPhone (HEIC) cũng được, app tự đổi sang JPG.', 'Ảnh chỉ xử lý ngay trên máy bạn, không gửi đi đâu cả, trừ khi bạn bấm nhờ Lotus Bot gửi mẫu vào Canva (lúc đó file mẫu có ảnh đi tới Worker Lotus và Canva).', 'Muốn bỏ ảnh nào thì bấm dấu × ở góc ảnh nhỏ.', 'Thêm ảnh sau cũng được: bấm "+ Thêm ảnh" ở trên cùng.'] },
  market: { title: 'Thị trường US / UK', quip: 'Khách Mỹ mà thấy chữ "colour" là biết ngay gửi nhầm, nên nhìn kỹ nút này nhé.',
    steps: ['Bấm US hoặc UK ở ngay dưới dãy ảnh.', 'US: nền kem hồng, logo hồng, dòng WhatsApp in "Ms. Tên".', 'UK: nền navy đỏ vàng, logo UK, chỉ in số, không in tên.', 'Kho mẫu Canva và bộ mẫu Khám phá đổi theo thị trường luôn.', 'App nhớ thị trường bạn chọn cho lần sau.'] },
  whatsapp: { title: 'Số WhatsApp và tên sale', quip: 'Số đẹp đến mấy mà gõ thiếu một chữ số thì khách gọi… cho ai đó khác. Kiểm tra giúp tôi.',
    steps: ['Gõ số WhatsApp của chính bạn vào ô "Số WhatsApp của bạn", gõ cả mã nước, ví dụ +84.', 'Gõ tên bạn vào ô "Tên sale"; thị trường US sẽ in "Ms. Tên", UK chỉ in số.', 'Muốn ảnh không có WhatsApp thì bỏ tick "In số này lên ảnh".', 'App nhớ số và tên trên máy này, đổi mẫu hay bấm ngẫu nhiên vẫn giữ.', 'Mỗi người dùng máy mình thì tự nhập số mình, không dùng chung.'] },
  templates: { title: 'Các nhóm mẫu', quip: 'Có nhiều mẫu hơn số bài bạn định đăng cả năm, nên cứ thong thả mà chọn.',
    steps: ['"Mẫu Canva" là mẫu lấy đúng từ thiết kế Canva của Lotus, nhóm mặc định.', '"Khám phá" là bộ sinh mẫu vô tận: cuộn xuống là có thêm, bấm 🎲 để đổi ngẫu nhiên.', 'Các nhóm còn lại (Toàn ảnh, Dải chữ, Khung…) là bố cục cố định, mỗi bố cục có nhiều tông màu.', 'Bấm vào một mẫu là sang màn hình chỉnh.', 'Trong lúc chỉnh, bấm "Chọn mẫu khác" để quay lại kho.'] },
  'canva-gallery': { title: 'Kho mẫu Canva của Lotus', quip: 'Đây là hàng xịn lấy thẳng từ Canva, chữ nghĩa vị trí giữ nguyên, bạn chỉ việc thay ảnh.',
    steps: ['Chọn loạt bài (ví dụ Q&A, Full image) ở dãy nút trên, hoặc gõ chữ vào ô tìm để lọc mẫu có chữ đó.', 'Bấm "Mẫu bất kỳ" nếu lười chọn.', 'Mẫu hiện ảnh của bạn ngay trong ô ảnh; "Ảnh 2", "Ảnh 3" là ô còn trống chờ thêm ảnh.', 'Bấm vào mẫu để chỉnh: thay ảnh, sửa chữ, chọn logo, điền WhatsApp.', 'Kho này cần mở bằng link web (GitHub Pages); bản một file không có kho.'] },
  'editor-photo': { title: 'Ô ảnh: thay, kéo, phóng', quip: 'Ảnh lệch thì kéo, ảnh bé thì phóng, ảnh xấu thì… thay ảnh khác, tôi không phải phù thuỷ.',
    steps: ['Chọn ô ảnh ở dãy "Ô ảnh 1, 2, 3…" rồi chọn ảnh nào vào ô đó ở dãy "Ảnh 1, 2…".', 'Kéo trực tiếp trên ảnh xem trước để dời ảnh trong ô.', 'Kéo thanh "Phóng to" để ảnh lớn hơn trong ô.', '"Xoay 90°" và "Lật ngang" xoay lật ảnh trong ô đó.', '"Thay vải" đổi hoạ tiết vải trên váy; "Làm mờ" làm mờ mặt khách hoặc chi tiết nhạy cảm.', 'Bấm "Đặt lại" nếu kéo quá tay.'] },
  'editor-text': { title: 'Sửa chữ trong mẫu', quip: 'Chữ sửa được nhưng font thì không, vì font là bí kíp của team thiết kế đó.',
    steps: ['Mở mục "Chữ (N ô)": mỗi ô là một dòng chữ của mẫu gốc.', 'Gõ thẳng vào ô, ảnh xem trước đổi ngay.', 'Chữ dài hơn sẽ tự xuống dòng trong khung; cỡ, font, màu, căn lề giữ như Canva.', 'Bấm "Chữ gốc của mẫu" để trả lại nguyên văn.', 'Chỉ ghi điều có thật về sản phẩm, không tự bịa khuyến mãi.'] },
  logo: { title: 'Logo và dòng WhatsApp trong mẫu', quip: 'Logo trắng trên nền trắng là tàng hình, không phải tối giản. Chọn bản tương phản nhé.',
    steps: ['Trong mục "Logo và WhatsApp" chọn bản logo: Hồng, Navy, Vàng hoặc Trắng.', 'Logo luôn nằm đúng ô logo của mẫu, không kéo được, không cần tải lên.', 'Dòng WhatsApp thay vào đúng chỗ mẫu gốc in số; mẫu không có chỗ thì không in.', 'App nhớ bản logo bạn chọn.'] },
  cover: { title: 'Che mặt bé', quip: 'Khách gửi ảnh con cho mình xem váy, không phải để lên mạng. Che mặt là phép lịch sự.',
    steps: ['Mở mục "Che mặt bé", bấm "+ Thêm miếng che".', 'Kéo trên ảnh xem trước để dời miếng che tới đúng mặt.', 'Kéo thanh "Cỡ miếng che" cho vừa.', 'Thêm nhiều miếng nếu có nhiều bé; "Bỏ miếng cuối" để xoá.', 'Muốn kéo ảnh trở lại thì bấm "Kéo ảnh / kéo miếng che".'] },
  export: { title: 'Tải ảnh về máy', quip: 'Bấm một nút là có ảnh, bấm nút kia là có cả lô. Tay bạn chỉ cần bấm đúng nút.',
    steps: ['"Tải ảnh này" lưu đúng ảnh đang xem, cỡ chuẩn 1080×1350.', '"Áp dụng cho cả N ảnh" xuất mẫu này cho từng ảnh bạn đã thêm, mỗi ảnh một file.', 'File tải về có tên theo thị trường, mẫu và tên ảnh.', 'Đăng lên Facebook, Instagram hay gửi WhatsApp đều dùng được ngay.'] },
  pptx: { title: 'Tải PPTX nhiều lớp', quip: 'File này mở trong Canva là tách từng lớp, không phải ảnh dán chết đâu.',
    steps: ['Bấm "Tải PPTX nhiều lớp" ở hàng nút trên ảnh xem trước.', 'Mở canva.com, kéo file vừa tải vào trang chủ (hoặc Tạo thiết kế → Nhập tệp).', 'Canva mở thành thiết kế mới, mỗi lớp sửa riêng được.', 'Cách này không cần Lotus Bot, chỉ cần tài khoản Canva bất kỳ.'] },
  'canva-fill': { title: 'Nhờ Lotus Bot điền vào Canva', quip: 'Tôi chỉ điền vào trang trống, trang nào đã có nội dung tôi không dám đụng, hứa.',
    steps: ['Mở thiết kế Canva của bạn, bật chia sẻ "Bất kỳ ai có link → Có thể chỉnh sửa" (xem mục "Bật chia sẻ link").', 'Copy link thiết kế, dán vào ô "Link thiết kế Canva của bạn".', 'Bấm "Nhờ Lotus Bot điền vào Canva".', 'Tôi tìm trang trống đầu tiên, chèn mẫu này vào đúng chỗ đó rồi báo số trang; trang trống cũ nằm ngay sau, tôi không tự xoá trang nào.', 'Không có trang trống (hoặc 40 trang đầu đều có nội dung) thì tôi thêm trang mới vào cuối.', 'Bấm "Mở trong Canva" để xem và sửa tiếp.'] },
  'share-link': { title: 'Bật chia sẻ link sửa được', quip: 'Khoá cửa rồi bảo tôi vào dọn nhà là hơi khó. Mở khoá kiểu này nhé.',
    steps: ['Trong Canva, mở thiết kế, bấm nút "Chia sẻ" ở góc trên bên phải.', 'Ở phần "Liên kết cộng tác", chọn "Bất kỳ ai có liên kết".', 'Chọn quyền "Có thể chỉnh sửa" (không phải "Có thể xem").', 'Bấm "Sao chép liên kết" rồi dán vào app.', 'Mỗi thiết kế chỉ cần bật một lần; muốn khoá lại thì đổi về "Chỉ bạn".'] },
  video: { title: 'Tạo video ngắn', quip: 'Ảnh đẹp rồi thì làm luôn video, thuật toán thích mấy thứ nhúc nhích.',
    steps: ['Bấm "🎬 Tạo video" ở góc trên bên phải.', 'Chọn ảnh, chọn kiểu chuyển cảnh, chọn nhạc nền có sẵn.', 'Xuất MP4 ngay trên máy, hoặc tải bản nháp đưa vào CapCut để chỉnh tiếp.', 'Video cũng theo thị trường US / UK như ảnh.'] },
};

/** Khung thoại của Lotus Bot: linh vật + lời. */
function botSay(mood, text) {
  const d = el('div', { className: 'botSay' });
  const av = el('span', { className: 'botAv' }); av.innerHTML = botSvg(44, mood);
  d.append(av, el('p', { textContent: text }));
  return d;
}
let botPanelEl = null;
/** Nút "?" cạnh một mục: mở hộp hướng dẫn đúng chủ đề. Chủ đề không có → không hiện gì. */
function helpButton(topic) {
  const h = BOT_HELP[topic]; if (!h) return '';
  const b = el('button', { type: 'button', className: 'help', textContent: '?', ariaLabel: 'Lotus Bot giải thích: ' + h.title, title: 'Lotus Bot giải thích: ' + h.title });
  b.onclick = e => { e.preventDefault(); e.stopPropagation(); openBot(topic); };
  return b;
}
/** Hộp hướng dẫn: linh vật, ô tìm, danh sách chủ đề, nội dung chủ đề đang chọn. */
function botPanel(topic) {
  const p = el('div', { className: 'botPanel', role: 'dialog', ariaLabel: 'Lotus Bot hướng dẫn' });
  const body = el('div', { className: 'botBody' }), list = el('div', { className: 'botList' }), q = el('input', { type: 'search', className: 'txt', placeholder: 'Bạn đang kẹt ở đâu? (vd: sửa chữ, Canva, WhatsApp)', ariaLabel: 'Tìm hướng dẫn' });
  const close = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Đóng Lotus Bot' }); close.onclick = () => closeBot();
  let cur = BOT_HELP[topic] ? topic : '';
  const show = t => { cur = t; const h = BOT_HELP[t]; body.replaceChildren(botSay('tease', h.quip), el('h4', { textContent: h.title }), el('ol', {}, ...h.steps.map(s => el('li', { textContent: s })))); refill(); };
  const refill = () => { const f = (q.value || '').trim().toLowerCase(); list.replaceChildren(...Object.entries(BOT_HELP).filter(([k, h]) => !f || (h.title + ' ' + h.quip + ' ' + h.steps.join(' ')).toLowerCase().includes(f)).map(([k, h]) => { const b = el('button', { type: 'button', textContent: h.title }); b.setAttribute('aria-pressed', k === cur); b.onclick = () => show(k); return b; })); };
  q.oninput = refill;
  p.append(el('div', { className: 'botHead' }, botSay('happy', 'Tôi là Lotus Bot. Kẹt chỗ nào cứ hỏi, tôi chỉ tận nơi (và trêu một tí).'), close), q, list, body);
  if (cur) show(cur); else { refill(); body.replaceChildren(el('p', { className: 'sub', textContent: 'Chọn một chủ đề ở trên, hoặc gõ vài chữ vào ô tìm.' })); }
  return p;
}
function openBot(topic) { closeBot(); botPanelEl = botPanel(topic); document.body.append(botPanelEl); const f = botPanelEl.querySelector && botPanelEl.querySelector('input'); if (f && f.focus) f.focus(); }
function closeBot() { if (botPanelEl) { botPanelEl.remove(); botPanelEl = null; } }
/** Nút nổi góc phải dưới: mở hộp hướng dẫn (không chủ đề). */
function botFab() {
  const b = el('button', { type: 'button', className: 'botFab', ariaLabel: 'Hỏi Lotus Bot', title: 'Hỏi Lotus Bot' });
  b.innerHTML = botSvg(36, 'happy') + '<span>Hỏi Lotus Bot</span>';
  b.onclick = () => (botPanelEl ? closeBot() : openBot(''));
  return b;
}
