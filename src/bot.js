/* Lotus Studio — Lotus Bot: linh vật của web + hướng dẫn tại chỗ (không AI, không kết nối ngoài).
   botSvg(size, mood) vẽ linh vật (hoa sen có mặt) theo bộ màu Lotus; BOT_HELP là toàn bộ lời hướng dẫn: mỗi chủ đề có
   title, quip (câu trêu nhẹ mở đầu, vui vẻ, không bao giờ chê sale/khách/sản phẩm, không nhắc giá) và steps (từng bước, một câu một).
   helpButton(topic) là nút "?" đặt cạnh từng mục; botPanel(topic) là hộp hướng dẫn; botFab() là nút nổi "Hỏi Lotus Bot". */

const BOT_MOODS = ['happy', 'wink', 'tease', 'think', 'dizzy', 'scared', 'sleepy', 'bonk'];
let botSvgN = 0;
/** Linh vật Lotus Bot đầy đủ thân hình, vẽ "giả 3D" (gradient, bóng đổ, vệt sáng): đầu là bông sen hồng 5 cánh với mặt kem,
    cổ, thân áo navy thắt đai vàng, hai tay, hai chân giày hồng, bóng dưới chân. Nhóm class="botBody" (đầu + thân trên) nghiêng né chuột,
    class="pupil" liếc theo chuột. mood đổi mắt/miệng: happy, wink, tease (nhướn mày), think, dizzy (mắt xoáy), scared (mắt tròn xoe),
    sleepy (lim dim), bonk (bị gõ đầu: một mắt trợn, một mắt nheo, trán nhăn, lưỡi thè). Mỗi lần vẽ dùng id gradient riêng. */
function botSvg(size = 48, mood = 'happy') {
  const m = BOT_MOODS.includes(mood) ? mood : 'happy', u = 'lb' + (++botSvgN);
  const label = { happy: 'Lotus Bot đang cười', wink: 'Lotus Bot nháy mắt', tease: 'Lotus Bot trêu', think: 'Lotus Bot đang nghĩ', dizzy: 'Lotus Bot choáng váng', scared: 'Lotus Bot sợ', sleepy: 'Lotus Bot lim dim', bonk: 'Lotus Bot bị gõ đầu' }[m];
  const petal = (rot, c) => `<ellipse cx="32" cy="18" rx="7.5" ry="15" fill="${c}" transform="rotate(${rot} 32 36)"/><ellipse cx="30.5" cy="14" rx="2.2" ry="7" fill="#fff" opacity=".22" transform="rotate(${rot} 32 36)"/>`;
  const petals = [-56, -28, 0, 28, 56].map((r, i) => petal(r, i % 2 ? `url(#${u}-pl)` : `url(#${u}-pd)`)).join('');
  const N = '#011E46';
  const eyes = {
    happy: `<circle class="pupil" cx="25" cy="39" r="2.6" fill="${N}"/><circle class="pupil" cx="39" cy="39" r="2.6" fill="${N}"/>`,
    wink: `<circle class="pupil" cx="25" cy="39" r="2.6" fill="${N}"/><path d="M35.5 39.5q3.5-3 7 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    tease: `<circle class="pupil" cx="25" cy="40" r="2.6" fill="${N}"/><circle class="pupil" cx="39" cy="40" r="2.6" fill="${N}"/><path d="M21 33.5l7 1.5M43 33.5l-7 1.5" stroke="${N}" stroke-width="2" stroke-linecap="round"/>`,
    think: `<circle class="pupil" cx="25" cy="37.5" r="2.6" fill="${N}"/><circle class="pupil" cx="39" cy="37.5" r="2.6" fill="${N}"/><circle cx="47" cy="28" r="1.6" fill="${N}" opacity=".6"/><circle cx="51" cy="23" r="1.1" fill="${N}" opacity=".4"/>`,
    dizzy: `<path class="pupil" d="M25 39m2.6 0a2.6 2.6 0 1 1-2.6-2.6a1.6 1.6 0 1 1 1.6 1.6a.7 .7 0 1 1-.7-.7" stroke="${N}" stroke-width="1.2" fill="none"/><path class="pupil" d="M39 39m2.6 0a2.6 2.6 0 1 1-2.6-2.6a1.6 1.6 0 1 1 1.6 1.6a.7 .7 0 1 1-.7-.7" stroke="${N}" stroke-width="1.2" fill="none"/>`,
    scared: `<circle cx="25" cy="39" r="4" fill="#fff" stroke="${N}" stroke-width="1.2"/><circle cx="39" cy="39" r="4" fill="#fff" stroke="${N}" stroke-width="1.2"/><circle class="pupil" cx="25" cy="39" r="1.6" fill="${N}"/><circle class="pupil" cx="39" cy="39" r="1.6" fill="${N}"/>`,
    sleepy: `<path d="M21.5 39.5q3.5 2.5 7 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M35.5 39.5q3.5 2.5 7 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/><circle cx="21.5" cy="44.5" r="3.2" fill="#FD87BE" opacity=".9"/><circle cx="42.5" cy="44.5" r="3.2" fill="#FD87BE" opacity=".9"/>`,
    // bị gõ đầu: mắt trái trợn tròn, mắt phải nheo tịt, lông mày xô vào nhau, trán nhăn ba nếp
    bonk: `<path class="brow" d="M27.5 29.5q4.5-2 9 0M28.5 26.8q3.5-1.6 7 0M29.5 24.2q2.5-1.2 5 0" stroke="${N}" stroke-width="1" fill="none" stroke-linecap="round" opacity=".55"/><path class="brow" d="M19.5 33.5l9.5 2.2M44.5 32.5l-8.5 3" stroke="${N}" stroke-width="1.9" stroke-linecap="round"/><circle cx="25" cy="39.5" r="4.3" fill="#fff" stroke="${N}" stroke-width="1.2"/><circle class="pupil" cx="25" cy="39.5" r="1.9" fill="${N}"/><path d="M35 40.2l7.5-1.6" stroke="${N}" stroke-width="2.2" stroke-linecap="round"/><path d="M36.5 42.6l5-1" stroke="${N}" stroke-width="1" stroke-linecap="round" opacity=".5"/>`,
  }[m];
  const mouth = {
    happy: `<path d="M26 45q6 5 12 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    wink: `<path d="M25 45q7 6 14 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    tease: `<path d="M26 46q5 3 11-1" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    think: `<path d="M28 46h8" stroke="${N}" stroke-width="2" stroke-linecap="round"/>`,
    dizzy: `<path d="M26 47q3-3 6 0t6 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    scared: `<ellipse cx="32" cy="47" rx="3" ry="3.6" fill="${N}"/>`,
    sleepy: `<path d="M27 46q5 3.5 10 0" stroke="${N}" stroke-width="2" fill="none" stroke-linecap="round"/>`,
    bonk: `<path d="M25.5 45.5q6.5 6.5 13 0q-6.5 2-13 0z" fill="${N}"/><path class="tongue" d="M28.5 47.2q-.8 5.4 3.5 7.6q4.3-2.2 3.5-7.6q-3.5 1.2-7 0z" fill="#F0507E" stroke="#B21E52" stroke-width=".6"/><path d="M32 48.5v4.6" stroke="#B21E52" stroke-width=".6" opacity=".7"/>`,
  }[m];
  // đầu vẽ theo toạ độ cũ (mặt tâm 32,42 r14) rồi thu .78 và đẩy lên: mặt về tâm (32,30), chừa chỗ cho thân và chân bên dưới
  const head = `<g transform="translate(32 0) scale(.78) translate(-32 -3)" filter="url(#${u}-sh)">${petals}` +
    `<circle cx="32" cy="42" r="14" fill="url(#${u}-f)" stroke="#D3215C" stroke-width="1.5"/><ellipse cx="26.5" cy="34.5" rx="4" ry="2.4" fill="#fff" opacity=".45"/>` +
    `<circle cx="21.5" cy="44.5" r="2.4" fill="#FD87BE" opacity=".7"/><circle cx="42.5" cy="44.5" r="2.4" fill="#FD87BE" opacity=".7"/>${eyes}${mouth}</g>`;
  const torso = `<rect x="29.6" y="39.5" width="4.8" height="3.5" fill="#F6E3CF"/>` +
    `<path class="botTorso" d="M24.2 41.3q-2.2 6.3-1.4 11.9h18.4q.8-5.6-1.4-11.9z" fill="url(#${u}-t)"/>` +
    `<path d="M26 42q-1.6 5-1.2 10" stroke="#fff" stroke-width="1" opacity=".16" fill="none" stroke-linecap="round"/>` +
    `<rect x="23.1" y="49.2" width="17.8" height="2.4" fill="#F0C485"/><circle cx="32" cy="50.4" r="1.3" fill="#D3215C"/>` +
    `<circle cx="32" cy="45" r="1.9" fill="#FD87BE"/><circle cx="32" cy="45" r=".8" fill="#FFF6EA"/>`;
  const arm = (sx, sy, hx, hy, c) => `<path class="botArm" d="M${sx} ${sy}Q${c} ${hx} ${hy}" stroke="url(#${u}-t)" stroke-width="3.8" fill="none" stroke-linecap="round"/><circle cx="${hx}" cy="${hy}" r="2.3" fill="#FFF6EA" stroke="#D3215C" stroke-width=".8"/>`;
  const arms = arm(25, 43.5, 18.3, 52.4, '17.5 46.5') + arm(39, 43.5, 45.7, 52.4, '46.5 46.5');
  const legs = `<g class="botLegs"><rect x="26.2" y="52.4" width="4.6" height="7" rx="2.1" fill="url(#${u}-l)"/><rect x="33.2" y="52.4" width="4.6" height="7" rx="2.1" fill="url(#${u}-l)"/>` +
    `<ellipse cx="28.4" cy="59.6" rx="3.3" ry="1.7" fill="#D3215C"/><ellipse cx="35.6" cy="59.6" rx="3.3" ry="1.7" fill="#D3215C"/><ellipse cx="27.6" cy="59" rx="1.1" ry=".5" fill="#fff" opacity=".45"/><ellipse cx="34.8" cy="59" rx="1.1" ry=".5" fill="#fff" opacity=".45"/></g>`;
  const defs = `<defs><radialGradient id="${u}-f" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#FFFDF7"/><stop offset="1" stop-color="#F1DFC6"/></radialGradient>` +
    `<linearGradient id="${u}-pd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F2457F"/><stop offset="1" stop-color="#BE1A4F"/></linearGradient>` +
    `<linearGradient id="${u}-pl" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#FFAAD3"/><stop offset="1" stop-color="#EE64A2"/></linearGradient>` +
    `<linearGradient id="${u}-t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2C5290"/><stop offset="1" stop-color="#011E46"/></linearGradient>` +
    `<linearGradient id="${u}-l" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#244878"/><stop offset="1" stop-color="#011E46"/></linearGradient>` +
    `<filter id="${u}-sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="1" stdDeviation=".8" flood-color="#011E46" flood-opacity=".22"/></filter></defs>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="${size}" height="${size}" role="img" aria-label="${label}">${defs}` +
    `<circle cx="32" cy="32" r="30" fill="#FDFAF0"/><ellipse class="botShadow" cx="32" cy="61.6" rx="11" ry="2" fill="#011E46" opacity=".14"/>` +
    `${legs}<g class="botBody">${arms}${torso}${head}</g></svg>`;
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
    steps: ['Xưởng đã mở Canva chung (dòng "● Xưởng đã mở Canva chung") thì bỏ qua bước đăng nhập: bạn chỉ cần link file xưởng chia sẻ.', 'Chưa mở chung: bấm "Đăng nhập Canva" một lần (cửa sổ nhỏ, đúng tài khoản có thiết kế của bạn); tôi nhớ 30 ngày trên máy này.', 'Mở thiết kế Canva, copy link trên thanh địa chỉ, dán vào ô "Link thiết kế Canva".', 'Bấm "Nhờ Lotus Bot điền vào Canva".', 'Tôi tìm trang trống đầu tiên, chèn mẫu này vào đúng chỗ đó rồi báo số trang; trang trống cũ nằm ngay sau, tôi không tự xoá trang nào.', 'Không có trang trống (hoặc 40 trang đầu đều có nội dung) thì tôi thêm trang mới vào cuối.', 'Bấm "Mở trong Canva" để xem và sửa tiếp.'] },
  'canva-login': { title: 'Đăng nhập Canva một lần', quip: 'Tôi chỉ làm việc nhân danh bạn trong Canva của bạn, nên bạn phải mở cửa cho tôi một lần.',
    steps: ['Cách ngắn cho cả xưởng: chủ xưởng đăng nhập tài khoản Canva của xưởng rồi bấm "Quản trị", nhập mã quản trị. Từ đó sale không đăng nhập, chỉ dán link file xưởng chia sẻ.', 'Tài khoản riêng: trong mục "Lotus Bot điền mẫu này vào Canva", bấm "Đăng nhập Canva".', 'Cửa sổ nhỏ của Canva hiện ra: đăng nhập đúng tài khoản có thiết kế bạn muốn điền, bấm "Cho phép".', 'Thấy "ID ứng dụng khách không hợp lệ"? Tài khoản bạn chưa được mời vào nhóm của xưởng: nhờ chủ nhóm mời (Cài đặt → Mọi người), nhận lời mời rồi bấm nút lần nữa.', 'Cửa sổ tự đóng, dòng trạng thái đổi thành "Đã đăng nhập Canva trên máy này"; tôi nhớ 30 ngày trên máy đó.', 'Quy tắc: thiết kế của ai thì người đó đăng nhập rồi dán link. Quyền đi theo tài khoản, không đi theo link, nên link "ai cũng sửa được" của người khác không đủ.', 'Bạn tạo file mới trong tài khoản đó rồi dán link là tôi điền ngay, không cần đăng nhập lại. Hết 30 ngày, đổi máy hay máy dùng chung thì Đăng xuất rồi Đăng nhập lại.'] },
  video: { title: 'Tạo video ngắn', quip: 'Ảnh đẹp rồi thì làm luôn video, thuật toán thích mấy thứ nhúc nhích.',
    steps: ['Bấm "🎬 Tạo video" ở góc trên bên phải, đưa 1–12 clip hoặc ảnh lên.', 'Chọn nhịp dựng: Thong thả (cảnh dài), Nhịp vừa (mặc định, như đa số video xưởng), Nhanh (cắt dồn). Ba nhịp này đo từ 34 video thật của Lotus.', 'Bật/tắt ô hồng câu hỏi mở đầu, intro, outro thẻ kem; làm loạt 365 thì gõ số thứ tự.', 'Bấm Tạo, chọn bản ưng, chỉnh cảnh và chữ trên thanh thời gian rồi xuất MP4 hoặc mở trong CapCut.'] },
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
/** Thẻ Hướng dẫn: ô tìm + danh sách chủ đề + các bước của chủ đề đang chọn (như bản đầu). */
function botGuidePane(topic) {
  const pane = el('div', { className: 'botPane botGuide' });
  const body = el('div', { className: 'botBody' }), list = el('div', { className: 'botList' }), q = el('input', { type: 'search', className: 'txt', placeholder: 'Bạn đang kẹt ở đâu? (vd: sửa chữ, Canva, WhatsApp)', ariaLabel: 'Tìm chủ đề hướng dẫn' });
  let cur = BOT_HELP[topic] ? topic : '';
  const show = t => { cur = t; const h = BOT_HELP[t]; body.replaceChildren(botSay('tease', h.quip), el('h4', { textContent: h.title }), el('ol', {}, ...h.steps.map(s => el('li', { textContent: s })))); refill(); if (typeof memLog === 'function') memLog('explained', { id: 'help-' + t }); };
  const refill = () => { const f = (q.value || '').trim().toLowerCase(); list.replaceChildren(...Object.entries(BOT_HELP).filter(([k, h]) => !f || (h.title + ' ' + h.quip + ' ' + h.steps.join(' ')).toLowerCase().includes(f) || (typeof viNorm === 'function' && viNorm(h.title + ' ' + h.steps.join(' ')).includes(viNorm(f)))).map(([k, h]) => { const b = el('button', { type: 'button', textContent: h.title }); b.setAttribute('aria-pressed', String(k === cur)); b.onclick = () => show(k); return b; })); };
  q.oninput = refill;
  pane.append(q, list, body);
  if (cur) show(cur); else { refill(); body.replaceChildren(el('p', { className: 'sub', textContent: 'Chọn một chủ đề ở trên, hoặc gõ vài chữ vào ô tìm. Muốn hỏi tự do thì sang thẻ "Hỏi".' })); }
  return pane;
}
let botChatInst = null, botChatLog = [];   // một phiên chat cho cả trang; log giữ lại khi đóng/mở hộp
function botChatGet() { if (!botChatInst && typeof BotChat === 'function') botChatInst = new BotChat(); return botChatInst; }
/** Thẻ Hỏi: ô chat + lịch sử + chip trả lời nhanh. Không AI: BotChat định tuyến lệnh rồi tra kho kiến thức. */
function botChatPane() {
  const pane = el('div', { className: 'botPane' }), log = el('div', { className: 'botChat', role: 'log', ariaLive: 'polite' }), chipsRow = el('div', { className: 'botChips' });
  const inp = el('input', { type: 'text', className: 'botInput', placeholder: 'Hỏi hoặc giao việc: "đổi sang UK", "tải 5 ảnh UK mẫu Q&A", "share link là gì"…', ariaLabel: 'Hỏi Lotus Bot', autocomplete: 'off' });
  const send = el('button', { type: 'button', className: 'btn botSend', textContent: 'Gửi', ariaLabel: 'Gửi cho Lotus Bot' });
  const form = el('div', { className: 'botForm' }, inp, send);
  const render = () => {
    log.replaceChildren(...botChatLog.map(m => m.me ? el('div', { className: 'botMsg me', textContent: m.text }) : el('div', { className: 'botMsg bot' }, botSay(m.mood || 'happy', m.text))));
    const last = botChatLog[botChatLog.length - 1];
    chipsRow.replaceChildren(...((last && !last.me && last.chips) || []).map(c => { const b = el('button', { type: 'button', className: 'chip', textContent: c.label }); b.onclick = () => ask(c.send, c.label); return b; }));
    if (log.scrollTo) log.scrollTo({ top: 1e9 });
  };
  const ask = async (text, shown) => {
    const chat = botChatGet(); if (!chat) return;
    text = String(text || '').trim(); if (!text) return;
    botChatLog.push({ me: true, text: shown || text }); render();
    const r = await chat.handle(text);
    const chips = [...(r.chips || [])]; if (r.undo) chips.push({ label: '↩ Hoàn tác', send: 'hoàn tác' });
    botChatLog.push({ text: r.text, mood: r.mood, chips }); if (botChatLog.length > 60) botChatLog.splice(0, botChatLog.length - 60); render();
  };
  send.onclick = () => { const t = inp.value; inp.value = ''; ask(t); };
  inp.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); send.onclick(); } };
  if (!botChatLog.length) botChatLog.push({ text: 'Hỏi gì cũng được, có dấu hay không dấu. Giao việc thì gõ như nói: "đổi sang UK", "mở mục chữ", "tải 5 ảnh UK mẫu Q&A".', mood: 'happy',
    chips: [{ label: 'Tôi làm được gì?', send: 'lệnh' }, { label: 'Bắt đầu tour', send: 'bắt đầu tour' }, { label: 'Điền vào Canva là gì?', send: 'điền vào canva là gì' }] });
  render();
  pane.append(log, chipsRow, form);
  pane.focusInput = () => inp.focus && inp.focus();
  return pane;
}
function botPanel(topic) {
  const p = el('div', { className: 'botPanel', role: 'dialog', ariaLabel: 'Lotus Bot' });
  const close = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Đóng Lotus Bot' }); close.onclick = () => closeBot();
  const tabs = el('div', { className: 'botTabs', role: 'tablist' }), host = el('div', { className: 'botPaneHost' });
  const panes = { chat: botChatPane(), guide: botGuidePane(topic), memory: typeof botMemoryPane === 'function' ? botMemoryPane() : null };
  const order = [['chat', 'Hỏi'], ['guide', 'Hướng dẫn'], ['memory', 'Trí nhớ']].filter(([k]) => panes[k]);
  const btns = {};
  const show = k => { host.replaceChildren(panes[k]); for (const [kk, b] of Object.entries(btns)) { b.setAttribute('aria-selected', String(kk === k)); b.className = 'botTab' + (kk === k ? ' on' : ''); } p.tab = k; };
  for (const [k, label] of order) { const b = el('button', { type: 'button', className: 'botTab', role: 'tab', textContent: label }); b.onclick = () => show(k); btns[k] = b; tabs.append(b); }
  const ctl = el('div', { className: 'botCtl' });
  if (typeof togglePause === 'function') { const pz = el('button', { type: 'button', className: 'btn line sm', textContent: botPaused() ? '▶ Tiếp tục' : '⏸ Tạm dừng', title: 'Bot đứng im, không trêu, không né chuột' }); pz.onclick = () => { pz.textContent = togglePause() ? '▶ Tiếp tục' : '⏸ Tạm dừng'; }; ctl.append(pz);
    const hd = el('button', { type: 'button', className: 'btn line sm', textContent: 'Ẩn 24 giờ', title: 'Ẩn linh vật và nút Hỏi trong 24 giờ; phím / hoặc Ctrl+K gọi lại' }); hd.onclick = () => hideFor24h(); ctl.append(hd); }
  p.append(el('div', { className: 'botHead' }, botSay('happy', 'Tôi là Lotus Bot. Kẹt chỗ nào cứ hỏi, tôi chỉ tận nơi (và trêu một tí).'), close), ctl, tabs, host);
  show(BOT_HELP[topic] ? 'guide' : 'chat');
  p.focusInput = () => panes.chat.focusInput && panes.chat.focusInput();
  return p;
}
function openBot(topic) { closeBot(); botPanelEl = botPanel(topic); document.body.append(botPanelEl); if (!BOT_HELP[topic] && botPanelEl.focusInput) botPanelEl.focusInput(); }
function closeBot() { if (botPanelEl) { botPanelEl.remove(); botPanelEl = null; } }
/** Nút nổi góc phải dưới: mở hộp hướng dẫn (không chủ đề). */
function botFab() {
  const b = el('button', { type: 'button', className: 'botFab', ariaLabel: 'Hỏi Lotus Bot', title: 'Hỏi Lotus Bot' });
  b.innerHTML = botSvg(36, 'happy') + '<span>Hỏi Lotus Bot</span>';
  b.onclick = () => (botPanelEl ? closeBot() : openBot(''));
  return b;
}

/* ---- Tương tác với linh vật: liếc theo chuột và né khi lại gần, gõ đầu thì cà khịa, bấm giữ ném thì bay văng nảy rồi choáng,
   bị ném nhiều thì sợ, xoa đầu thì lim dim toả hương và dịu lại; khi đang tải / tác vụ lâu thì sinh ra các bot con đi làm việc ---- */
const pick = a => a[Math.floor(Math.random() * a.length)];
/** Lời khi bị gõ đầu, 3 mức theo số lần gõ (1–2, 3–5, 6+). Trêu người gõ cho vui, không chê ai, không nhắc giá. */
const BOT_TAPS = [
  ['Ơ, gõ đầu hoa sen là có chuyện đấy nhé.', 'Nhẹ tay, tôi mới nở sáng nay.', 'Cần gì cứ bấm dấu "?", không cần gõ đâu.', 'Ái. Đó là cánh hoa, không phải chuông cửa.'],
  ['Gõ lần ba rồi, bạn rảnh hơn tôi tưởng.', 'Tôi bắt đầu nghi bạn trốn việc đấy nhé.', 'Gõ mãi tôi cũng không mọc thêm cánh đâu, nhưng vui thì cứ gõ.', 'Thôi được, gõ tiếp đi, tôi đếm hộ.'],
  ['Kỷ lục mới. Giờ quay lại làm ảnh cho khách được chưa?', 'Tôi mách sếp là bạn ngồi gõ đầu bot cả buổi đấy.', 'Hoa sen còn bền hơn kiên nhẫn của bạn, cứ thử.', 'Nếu gõ đầu tôi ra đơn hàng thì Lotus giàu từ lâu rồi.'],
];
/** Câu trêu "thâm" khi rê chuột quanh: nói kháy nhẹ, chơi chữ, nhắm vào tình huống; không chê sale, khách, sản phẩm; không giá. */
const BOT_HOVER = [
  'Rê chuột quanh tôi mãi, hay là rê sang nút Tải ảnh cho khách mừng?',
  'Tôi là hoa sen: gần bùn mà chẳng hôi, gần chuột mà chẳng… nhúc nhích được.',
  'Nhìn gì mà nhìn, trang Canva của bạn vẫn đang trống kia kìa.',
  'Bạn nhìn tôi, tôi nhìn bạn, còn khách thì nhìn… đồng hồ.',
  'Cứ rê thế này, tôi thành hoa hướng dương mất, lúc nào cũng quay theo bạn.',
  'Con trỏ bạn đi lòng vòng y như kế hoạch đăng bài tuần này.',
  'Tôi né là vì lịch sự thôi, chứ cánh hoa này không sợ chuột.',
  'Rê chuột quanh tôi vui thật, nhưng hình như khách đang chờ tin nhắn kìa.',
  'Hoa nở sớm nhất vườn mà vẫn phải đứng đây chờ bạn chọn mẫu.',
  'Chuột đi nhiều mà không bấm, giống như xem mẫu cả buổi mà không chốt.',
];
/** Bị ném ≥ 3 lần thì sợ: van xin thay vì trêu. Choáng sau khi bay. Xoa đầu thì dịu dàng động viên sale đang áp lực. */
const BOT_SCARED = ['Đừng ném nữa mà, cánh hoa rụng hết rồi.', 'Tôi xin, tôi chỉ là hoa sen thôi, không phải quả bóng.', 'Lại gần làm gì nữa, tôi còn chóng mặt đây.', 'Hứa không ném nữa thì tôi mới chỉ hướng dẫn tiếp.', 'Mỗi lần bạn giơ tay là tôi rụt một tí, thấy chưa.', 'Hoa sen này cần một ngày nghỉ phép.'];
const BOT_DIZZY = ['Hoa… sen… quay… tít…', 'Chóng mặt quá, trần nhà ở đâu ấy nhỉ.', 'Ném xa thật đấy, lần sau ném thẳng vào nút Tải ảnh giúp tôi.', 'Cho tôi ba giây, cánh hoa còn đang xoay.'];
const BOT_CALM = [
  'Thở một nhịp đã. Khách chờ được, bạn thì cần thở.',
  'Hôm nay bạn đã làm tốt hơn bạn nghĩ rồi đấy.',
  'Một đơn chưa chốt không nói gì về bạn cả. Nghỉ tay một phút nhé.',
  'Hương sen đây, cho đầu óc nhẹ bớt rồi mình làm tiếp.',
  'Bạn không phải làm hết trong hôm nay. Từng ảnh một thôi.',
  'Ai cũng có ngày khó. Bạn vẫn ở đây là đủ giỏi rồi.',
  'Uống ngụm nước đi, tôi canh màn hình cho.',
  'Áp lực là dấu hiệu bạn đang cố gắng. Nhưng cố gắng xong thì nghỉ nhé.',
];
/** Lời của các bot con khi đang làm việc (tải, đóng gói, xuất ảnh). */
const BOT_WORK = ['Hò dô, kéo thanh tải nào!', 'Xây từng viên một, không vội.', 'Bên này xong rồi, bên kia nhanh lên!', 'Ai lấy mất cái bay của tôi?', 'Sắp xong, đừng tắt máy nhé.', 'Ảnh nặng ghê, gọi thêm người!', 'Gạch này nặng hơn cả cánh hoa.'];

/* ---- Sợ ---- */
let throwCount = 0;
const setThrows = n => { throwCount = n; };
/** Ghi vào trí nhớ (nếu có): bộ đếm ném/xoa/gõ và mức sợ hiện tại, để lần sau mở app bot vẫn nhớ. */
const memMascot = (k, inc) => { if (typeof memLoad !== 'function') return; const m = memLoad(); m.mascot[k] = (m.mascot[k] || 0) + inc; m.mascot.fear = throwCount; memSave(); };
const isScared = () => throwCount >= 3;
/** Im lặng khi: tab ẩn, sale bấm Tạm dừng, hoặc Ẩn 24 giờ. Mọi lời tự phát (trêu, nhắc nhẹ, chào) đều hỏi hàm này trước. */
const botQuiet = () => (typeof document !== 'undefined' && document.hidden) || (typeof botPaused === 'function' && botPaused()) || (typeof botHidden === 'function' && botHidden());
function tapQuip(n) { if (isScared()) return pick(BOT_SCARED); return pick(BOT_TAPS[n >= 6 ? 2 : n >= 3 ? 1 : 0]); }
const hoverQuip = () => pick(isScared() ? BOT_SCARED : BOT_HOVER);

/* ---- Mắt và thân ---- */
/** Độ lệch đồng tử (px trong hệ SVG) hướng về con trỏ: xa thì lệch hết max, gần thì lệch ít. */
function pupilOffset(cx, cy, px, py, max = 3) {
  const dx = px - cx, dy = py - cy, d = Math.hypot(dx, dy); if (!d) return [0, 0];
  const k = Math.min(1, d / 120) * max / d; return [dx * k, dy * k];
}
const GAZE_MS = 700;
/** Chuột lại gần (≤ 240 px, sợ thì ≤ 320 px): thân trên (.botBody) nghiêng né khỏi phía con trỏ (sợ: né mạnh hơn, rụt lại); mắt luân phiên
    mỗi 0,7 s nhìn con trỏ rồi nhìn thẳng ra màn hình (người dùng). Chuột đi xa: đứng thẳng, nhìn thẳng. Trả update(px, py, t) có .near. */
function botFollow(host) {
  const update = (px, py, t = Date.now()) => {
    const r = host.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    const scared = isScared(), near = Math.hypot(px - cx, py - cy) <= (scared ? 320 : 240), lookAtCursor = near && Math.floor(t / GAZE_MS) % 2 === 0;
    const [dx, dy] = lookAtCursor ? pupilOffset(cx, cy, px, py, 3) : [0, 0];
    for (const p of host.querySelectorAll('.pupil')) p.style.transform = `translate(${+dx.toFixed(2)}px, ${+dy.toFixed(2)}px)`;
    const body = host.querySelector && host.querySelector('.botBody');
    if (body) { const side = px < cx ? 1 : -1; body.style.transform = near ? `rotate(${side * (scared ? 16 : 9)}deg) translate(${side * (scared ? 5 : 3)}px, 0)` + (scared ? ' scale(.85)' : '') : 'none'; }
    update.near = near;
  };
  update.near = false;
  return update;
}

/* ---- Bong bóng thoại, gõ đầu ---- */
let tapCount = 0, bubbleTimer = 0, bubbleEl = null;
/** Bong bóng thoại cạnh host (tự tắt sau 4,5 s), kèm nút mở hướng dẫn. */
/** Bong bóng lời cạnh linh vật. ms: tự tắt sau bấy nhiêu mili giây; 0 = giữ tới khi bấm nút. */
function botBubble(host, text, ms = 4500) {
  if (bubbleEl) bubbleEl.remove();
  const r = host.getBoundingClientRect();
  const b = el('div', { className: 'botBubble', role: 'status', style: `left:${Math.round(r.left)}px;top:${Math.round(r.top + r.height + 8)}px` });
  const open = el('button', { type: 'button', className: 'btn line', textContent: 'Mở hướng dẫn' }); open.onclick = () => { b.remove(); openBot(''); };
  b.append(el('p', { textContent: text }), open);
  bubbleEl = b; clearTimeout(bubbleTimer); if (ms > 0) bubbleTimer = setTimeout(() => { if (bubbleEl === b) b.remove(); }, ms);
  return b;
}
/** Gõ đầu: host rụt lại (class bonk), bong bóng cà khịa theo số lần gõ. */
function botTap(host, n) {
  host.classList.remove('bonk'); host.classList.add('bonk'); setTimeout(() => host.classList.remove('bonk'), 500); memMascot('taps', 1);
  return botBubble(host, tapQuip(n));
}

/* ---- Xoa đầu: rê qua lại trên đầu (không bấm) ---- */
/** Bộ nhận "xoa": feed(x, t) trả true khi hướng ngang đổi chiều ≥ 4 lần trong 2 s, rồi tự reset. */
function petDetector() {
  let lastX = null, dir = 0, flips = [];
  return { feed(x, t) {
    if (lastX != null) { const d = Math.sign(x - lastX); if (d && dir && d !== dir) flips.push(t); if (d) dir = d; }
    lastX = x; flips = flips.filter(f => t - f <= 2000);
    if (flips.length >= 4) { flips = []; dir = 0; return true; }
    return false;
  } };
}
/** Được xoa: lim dim, má hồng, toả 6–8 hạt hương bay lên, một câu dịu dàng; bớt sợ một bậc. Sau 2,5 s về nét mặt thường. */
function botPet(host) {
  throwCount = Math.max(0, throwCount - 1); memMascot('pets', 1);
  const size = host.getBoundingClientRect().width || 30;
  host.innerHTML = botSvg(size, 'sleepy');
  const r = host.getBoundingClientRect(), n = 6 + Math.floor(Math.random() * 3);
  for (let i = 0; i < n; i++) {
    const p = el('span', { className: 'botScent', textContent: i % 3 === 0 ? '✿' : i % 3 === 1 ? '❀' : '·', style: `left:${Math.round(r.left + Math.random() * r.width)}px;top:${Math.round(r.top + r.height * 0.3)}px;animation-delay:${(i * 120)}ms;--dx:${Math.round((Math.random() - 0.5) * 60)}px` });
    document.body.append(p); setTimeout(() => p.remove(), 2600);
  }
  setTimeout(() => { if (/lim dim/.test(host.innerHTML)) host.innerHTML = botSvg(size, isScared() ? 'scared' : 'happy'); }, 2500);
  return botBubble(host, pick(BOT_CALM));
}

/* ---- Bấm giữ rồi ném: bay theo hướng ném, nảy trong cửa sổ, xoay như chong chóng, rồi choáng ---- */
const THROW_MAX = 4;   // px/ms
/** Vận tốc ném từ các mẫu [x, y, t] cuối (≈ 120 ms gần nhất), kẹp độ lớn ≤ THROW_MAX. */
function throwVelocity(samples) {
  if (!samples || samples.length < 2) return [0, 0];
  const last = samples[samples.length - 1], from = samples.find(s => last[2] - s[2] <= 120) || samples[0];
  const dt = last[2] - from[2]; if (dt <= 0) return [0, 0];
  let vx = (last[0] - from[0]) / dt, vy = (last[1] - from[1]) / dt; const v = Math.hypot(vx, vy);
  if (v > THROW_MAX) { vx *= THROW_MAX / v; vy *= THROW_MAX / v; }
  return [vx, vy];
}
/** Một bước vật lý (dt ms) trong khung {w, h, size}: trôi, nảy ở mép (mất 20 % tốc), giảm tốc, xoay theo tốc độ; chậm là dừng. */
function stepThrow(s, dt, B) {
  const o = { ...s }; if (o.done) return o;
  o.x += o.vx * dt; o.y += o.vy * dt;
  const maxX = B.w - B.size, maxY = B.h - B.size;
  if (o.x < 0) { o.x = 0; o.vx = -o.vx * 0.8; o.bounces++; } else if (o.x > maxX) { o.x = maxX; o.vx = -o.vx * 0.8; o.bounces++; }
  if (o.y < 0) { o.y = 0; o.vy = -o.vy * 0.8; o.bounces++; } else if (o.y > maxY) { o.y = maxY; o.vy = -o.vy * 0.8; o.bounces++; }
  const k = Math.pow(0.985, dt / 16); o.vx *= k; o.vy *= k;
  const speed = Math.hypot(o.vx, o.vy); o.rot += speed * dt * 4;   // càng nhanh càng quay tít
  if (speed < 0.05) o.done = true;
  return o;
}
/** Bay: bản sao cố định của linh vật bay theo vật lý, gốc tạm ẩn; dừng → choáng (mắt xoáy) rồi bay về chỗ cũ. */
function botFly(host, vx, vy, start) {
  const size = host.getBoundingClientRect().width || 30;
  const ghost = el('div', { className: 'botGhost', style: `left:${start[0]}px;top:${start[1]}px;width:${size}px;height:${size}px` });
  ghost.innerHTML = botSvg(size, 'wink'); document.body.append(ghost); host.style.visibility = 'hidden';
  let s = { x: start[0], y: start[1], vx, vy, rot: 0, bounces: 0, done: false }, last = performance.now();
  const frame = now => {
    s = stepThrow(s, Math.min(40, now - last), { w: innerWidth, h: innerHeight, size }); last = now;
    ghost.style.left = s.x + 'px'; ghost.style.top = s.y + 'px'; ghost.style.transform = `rotate(${s.rot}deg)`;
    if (!s.done) return requestAnimationFrame(frame);
    ghost.innerHTML = botSvg(size, 'dizzy'); ghost.classList.add('dizzy');
    document.body.append(botBubble(ghost, pick(BOT_DIZZY)));
    setTimeout(() => {   // bay về chỗ cũ
      const r = host.getBoundingClientRect(); ghost.classList.remove('dizzy'); ghost.classList.add('home');
      ghost.style.left = r.left + 'px'; ghost.style.top = r.top + 'px'; ghost.style.transform = 'rotate(0deg)';
      setTimeout(() => { ghost.remove(); host.style.visibility = ''; host.innerHTML = botSvg(size, isScared() ? 'scared' : 'happy'); if (isScared() && throwCount === 3) document.body.append(botBubble(host, 'Thôi, từ giờ tôi sợ bạn thật rồi đấy. Xoa đầu tôi thì may ra.')); }, 650);
    }, 1800);
  };
  requestAnimationFrame(frame);
}

/** Gắn tương tác lên linh vật ở header (và liếc/né cho cả nút nổi): theo chuột, nhịp liếc, thỉnh thoảng trêu thâm, xoa đầu, gõ đầu, bấm giữ kéo ném. */
function botInteractive(host, fab) {
  const follows = [botFollow(host), fab ? botFollow(fab) : null].filter(Boolean), pet = petDetector();
  let last = null, raf = 0, lastQuip = 0, lastPet = 0, drag = null, over = false;
  host.addEventListener('pointerenter', () => { over = true; }); host.addEventListener('pointerleave', () => { over = false; });
  document.addEventListener('pointermove', e => {
    last = [e.clientX, e.clientY];
    if (drag) { drag.samples.push([e.clientX, e.clientY, performance.now()]); if (drag.samples.length > 8) drag.samples.shift();
      if (!drag.lifted && Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 6) { drag.lifted = true; host.classList.add('lifted'); }
      if (drag.lifted) host.style.transform = `translate(${e.clientX - drag.x0}px, ${e.clientY - drag.y0}px) rotate(${(e.clientX - drag.x0) / 4}deg)`; return; }
    if (botQuiet()) return;
    if (over && pet.feed(e.clientX, performance.now()) && Date.now() - lastPet > 8000) { lastPet = Date.now(); document.body.append(botPet(host)); }
    if (raf) return; raf = requestAnimationFrame(() => { raf = 0; follows.forEach(f => f(last[0], last[1])); });
  });
  setInterval(() => {
    if (!last || drag || botQuiet()) return;
    follows.forEach(f => f(last[0], last[1]));   // đổi nhịp liếc cả khi chuột đứng yên
    // thỉnh thoảng (≈2 % mỗi nhịp, cách nhau ≥ 20 s) buông một câu trêu thâm (sợ thì van xin) khi chuột quanh linh vật
    if (follows[0].near && !bubbleEl && Date.now() - lastQuip > 20000 && Math.random() < 0.02) { lastQuip = Date.now(); document.body.append(botBubble(host, hoverQuip())); }
  }, 350);
  host.addEventListener('pointerdown', e => { if (e.button) return; e.preventDefault(); drag = { x0: e.clientX, y0: e.clientY, samples: [[e.clientX, e.clientY, performance.now()]], lifted: false }; try { host.setPointerCapture(e.pointerId); } catch (err) {} });
  const release = e => {
    if (!drag) return; const d = drag; drag = null; host.classList.remove('lifted'); host.style.transform = '';
    if (!d.lifted) {
      tapCount++; document.body.append(botTap(host, tapCount));
      // mặt "bị gõ đầu" (mắt trợn, mắt nheo, lưỡi thè) 1,3 s rồi về nét thường (gõ nhiều → trêu, sợ → sợ)
      const size = host.getBoundingClientRect().width || 30; host.innerHTML = botSvg(size, 'bonk');
      setTimeout(() => { if (/gõ đầu/.test(host.innerHTML)) host.innerHTML = botSvg(size, isScared() ? 'scared' : tapCount >= 6 ? 'tease' : 'happy'); }, 1300);
      return;
    }
    const [vx, vy] = throwVelocity(d.samples), r = host.getBoundingClientRect();
    if (Math.hypot(vx, vy) < 0.15) return;   // thả nhẹ: về chỗ
    throwCount++; memMascot('throws', 1); botFly(host, vx, vy, [r.left + (e.clientX - d.x0), r.top + (e.clientY - d.y0)]);
  };
  host.addEventListener('pointerup', release); host.addEventListener('pointercancel', release);
  host.addEventListener('click', e => e.preventDefault());
}

/* ---- Đang tải / tác vụ lâu: Lotus Bot sinh sôi thành 3–5 bot con kéo thanh tải và xây gạch từng viên ---- */
/** botWorking(text) → khối hiển thị tiến trình: .set(0..1) đổi độ đầy (bỏ trống → chạy không xác định), .say(text) đổi lời, .done() cho bot con nghỉ. */
function botWorking(text) {
  const n = 3 + Math.floor(Math.random() * 3);
  const w = el('div', { className: 'botWorking', role: 'status', ariaLive: 'polite' });
  const msg = el('p', { className: 'botWorkMsg', textContent: text });
  const fill = el('div', { className: 'botFill', style: 'width:0%' }), track = el('div', { className: 'botTrack' }, fill);
  const crew = el('div', { className: 'botCrew' }, ...Array.from({ length: n }, (_, i) => { const b = el('span', { className: 'botMini', style: `--i:${i};--n:${n};animation-delay:${-i * 0.37}s` }); b.innerHTML = botSvg(22, i % 2 ? 'think' : 'happy'); return b; }));
  const wall = el('div', { className: 'botWall' }, ...Array.from({ length: 8 }, (_, i) => el('i', { className: 'botBrick', style: `animation-delay:${i * 0.45}s` })));
  w.append(msg, el('div', { className: 'botSite' }, track, crew, wall));
  w.classList.add('indeterminate');
  w.set = f => { const v = Math.max(0, Math.min(1, Number(f) || 0)); fill.style.width = Math.round(v * 100) + '%'; w.classList.remove('indeterminate'); };
  w.say = t => { msg.textContent = t; };
  // bot con thỉnh thoảng nói một câu (data-say → CSS hiện bong bóng); dừng khi done() hoặc khi khối đã rời khỏi trang
  const chat = setInterval(() => {
    if (w.isConnected === false) { clearInterval(chat); return; }
    if (Math.random() < 0.5) { const b = crew.children[Math.floor(Math.random() * n)]; if (b && b.setAttribute) { b.setAttribute('data-say', pick(BOT_WORK)); setTimeout(() => b.removeAttribute && b.removeAttribute('data-say'), 2200); } }
  }, 3000);
  w.done = () => { clearInterval(chat); w.classList.add('done'); fill.style.width = '100%'; };
  return w;
}
