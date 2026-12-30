# Lotus Studio

App tạo ảnh đăng bài cho **Lotus Smock Factory** (lotussmock.com): tải ảnh sản phẩm lên, chọn thị trường **US** hoặc **UK**, chọn mẫu (hoặc bấm 🎲), chỉnh, rồi tải ảnh về để đăng. Logo Lotus luôn có trên ảnh. Mọi xử lý chạy ngay trên máy người dùng: không AI, không ảnh mẫu có sẵn, không gửi ảnh đi đâu.

Gốc là KE Studio (lõi ảnh từ tab Ảnh của Vietlink-App). Phần nhận diện (logo, màu, font, câu chữ, bố cục, mùa lễ) thay toàn bộ bằng của Lotus, tách riêng hai thị trường. Chi tiết ở [BRAND.md](BRAND.md).

## Dùng

Mở link GitHub Pages hoặc file **`dist/Lotus-Studio.html`** bằng Chrome, Edge hoặc Safari. Không cần cài, không cần đăng nhập. Font Alice, Jost, Great Vibes nhúng sẵn; font thương mại Amoresa Aged và UTM Avo chép vào `assets/fonts/` (xem BRAND.md mục 4), thiếu thì dùng font dự phòng.

1. **Chọn ảnh**: JPG, PNG hoặc HEIC (ảnh iPhone), tối đa 12 ảnh.
2. **Chọn thị trường** 🇺🇸 US hoặc 🇬🇧 UK: đổi cả bảng màu, font, logo, câu chữ, mùa lễ và kho mẫu. App nhớ lựa chọn trên máy.
3. **Chọn mẫu** ở nhóm **✨ Khám phá** (mặc định): bộ sinh mẫu ghép bố cục × hình cắt ảnh × kiểu chữ × hoạ tiết × bảng màu × font theo mùa lễ của thị trường; cuộn xuống là sinh thêm, không bao giờ hết. Trong lúc chỉnh, mục **Đổi từng phần của mẫu** có nút đổi riêng từng trục.
   - Hoạ tiết Lotus: hoa sen, ngọc trai, ren, nơ, chỉ khâu, Swiss dot, kẻ ô gingham, hoa nhỏ, cùng hình theo mùa.
   - Nhóm **Series page** là các kiểu bài của page chính, tách riêng US và UK: From Sketch To Reality, Production Details, Wholesale Shipments, Customer Feedback, Ready To Ship, This or That, Fabric guide, Your Design Team (US), Q&A / Notes / How to order (UK), Collection cover…
4. **Chỉnh**:
   - Chữ: chọn câu có sẵn đúng sự thật (MOQ 20 chiếc/mẫu, 45–60 ngày, không giá), hoặc tự gõ.
   - Ảnh: cắt, xoay, lật, kéo để đổi vị trí; **🫧 Làm mờ** tên khách / logo brand trên ảnh feedback (mờ mềm, không khối màu).
   - Logo: chọn bản hồng / navy / vàng / trắng, vị trí, cỡ. Chữ chân "LOTUS SMOCK FACTORY" tắt được.
   - **WhatsApp + tên sale**: mỗi người tự nhập (US in "Ms. Tên +84 …" trong ô xanh; UK in dòng nhỏ navy). App nhớ trên máy, giữ nguyên khi đổi mẫu hay bấm 🎲. Để trống thì ảnh không có số.
   - Che mặt bé (tuỳ chọn), màu và ánh sáng.
5. **Tải ảnh này**: ảnh JPG 2160×2700 (khổ 4:5 mặc định; có 1:1 và 9:16). Có nút áp dụng cùng mẫu cho cả loạt ảnh.

Trên điện thoại: mở link rồi *Thêm vào màn hình chính*. Không tải được thì nhấn giữ ảnh, chọn *Lưu ảnh*.

## Thay vải giữ nếp gấp

Trong trình chỉnh, mục *Cắt, xoay, lật* → **🧵 Thay vải (giữ nếp gấp)**: chọn vùng bộ đồ bằng đũa thần / cọ, chọn ảnh vải phẳng hoặc một màu, chỉnh độ đậm nếp, độ cong hoạ tiết, độ bóng, rồi **Áp dụng vào ảnh** (Ctrl+Z để hoàn tác). Chỉ thay mặt vải, không đổi dáng bộ đồ; ảnh thay vải là ảnh minh hoạ, kiểm trước khi đăng.

## Phím tắt

Bấm **⌨ Phím tắt** trong trình chỉnh (hoặc F1, `?`) để xem bảng đầy đủ. Trên Mac dùng ⌘ thay cho Ctrl.

| Phím | Việc |
|---|---|
| Ctrl+Z / Ctrl+Y (Ctrl+Shift+Z) | Hoàn tác / làm lại (đổi mẫu, chữ, màu, cắt ảnh, thay vải…) |
| Ctrl+S | Tải ngay ảnh đang chỉnh (JPG 2160 px) |
| Ctrl+C | Chép ảnh đang chỉnh, dán thẳng vào Zalo, Messenger, Word |
| Ctrl+X | Cắt ảnh gốc đang chọn khỏi danh sách (đã chép sẵn) |
| Ctrl+V | Dán ảnh vừa chép / ảnh chụp màn hình vào danh sách |
| Ctrl+O | Chọn ảnh từ máy |
| Mũi tên, + / − | Dời ảnh (Shift: nhanh), phóng to / thu nhỏ |
| R · Delete · Esc | Mẫu ngẫu nhiên · bỏ miếng che mặt cuối · quay lại / đóng |
| Trong Thay vải | Ctrl+Z/Y vùng chọn, Ctrl+A chọn hết, W đũa thần, B cọ, Ctrl+V dán ảnh vải, Ctrl+Enter áp dụng, Esc huỷ |

Đang gõ trong ô chữ thì Ctrl+Z/X/C/V là của ô chữ.

## Tạo video (`/video/`)

Link: `<link GitHub Pages>/video/` (nút **🎬 Tạo video** trên trang ảnh). Mở bằng Chrome hoặc Edge bản mới, cần link https (mở file trực tiếp sẽ không chạy).

Gốc từ video studio Vietlink (repo `viethoang223/Vietlink-Hair-App-Studio`, hướng dẫn `NHAN-BAN-VIDEO-CHO-BRAND-KHAC.md`), đã đổi sang Lotus Smock Factory:

- **Ảnh cũng dùng được (09/12/2026):** JPG, PNG, WebP, GIF, BMP, AVIF và HEIC/HEIF của iPhone (HEIC trên Chrome/Edge PC được đổi sang JPG ngay trên máy bằng heic2any). Mỗi ảnh thành một cảnh 6 giây (`photoToClip` trong `media.js`), app tự zoom/lia và chuyển cảnh như clip; mặc định loại "Ma-nơ-canh, bày phẳng". Tối đa 12 clip/ảnh mỗi lần.
- **Quy trình:** đưa 1–12 clip hoặc ảnh lên, app dựng 1–6 bản theo cường độ. Chọn một bản, chỉnh trên dòng thời gian (chữ, chuyển cảnh, hiệu ứng), rồi xuất MP4 1080×1920 hoặc 🎬 mở trong CapCut. Video xử lý ngay trên máy, không gửi đi đâu.
- **Xuất nhiều bản một lượt:** ở bước *Chọn bản ưng nhất*, tick **☐ Chọn xuất** dưới các bản muốn lấy rồi bấm **⬇ Xuất N bản đã chọn**. App xuất lần lượt (có % từng bản, bấm Hủy được) và tự tải từng file `Lotus_banN_….mp4`. Trình duyệt hỏi *tải nhiều tệp* thì bấm Cho phép, hoặc bấm từng nút ⬇ hiện bên dưới. Bản nào lỗi thì app báo, các bản khác vẫn xuất.
- **Ảnh không bị cắt sát:** ảnh đưa lên mặc định **Vừa khung (thấy trọn)**: thấy đủ sản phẩm, chỗ trống trên/dưới là chính ảnh đó làm mờ. Chuyển động của ảnh chỉ nhẹ (zoom/lia ≤ 5%, không giật zoom, không rung). Muốn ảnh phủ kín màn hình thì chọn đoạn trên dòng thời gian → **Khung hình: Lấp đầy (cắt mép)**; clip quay dọc cũng đổi được qua lại. Mở trong CapCut cũng giữ đúng kiểu khung (CapCut hiện viền đen thay cho nền mờ; muốn nền mờ thì chọn Canvas → Blur trong CapCut).
- **Loại clip:** Bé xoay váy, mặc thử · Cận đường smock, thêu · Ma-nơ-canh, bày phẳng · Xưởng may, QC. App chỉ đoán theo chuyển động: AI nhận loại của bản gốc học trên clip tóc nên đã tắt. Luôn kiểm tra lại loại clip.
- **Dòng sản phẩm:** Bishop, Đầm smock, Bubble/Skirted bubble, Sets/Sibling sets, Babygrow, Pyjamas, Thiết kế riêng.
  - Tiêu đề, mô tả và caption gợi ý đi theo dòng sản phẩm đã chọn.
  - Caption có MOQ 20/mẫu, mock-up 2D miễn phí, 45–60 ngày và hashtag Lotus.
  - Ô *ghi thêm* để điền mã mẫu hoặc size.
- **Nhận diện:**
  - Logo trắng ở giữa trên, màu navy `#011E46` / hồng `#D3215C` / vàng `#F0C485`, chữ Alice + Jost.
  - Dòng chữ có sẵn lấy từ BRAND.md.
  - Intro có câu "HAND SMOCKED · EST 2010 · VIETNAM" dưới logo, outro dẫn tới lotussmock.com và WhatsApp.
- **Số WhatsApp:** mỗi người tự nhập, dùng chung với trang ảnh. Để trống thì video không in số.
- **Tách khỏi app Vietlink:**
  - Khóa lưu riêng (`lotus_*`, `lotus-studio-video`).
  - Dự án CapCut có tiền tố riêng `Lotus Studio `: nút 🔧 Tự sửa chỉ đụng tới dự án có tiền tố này.

Sửa: `video/src/*` (engine.js chứa nội dung brand), logo trắng ở `assets/video/`, font lấy từ `assets/fonts/` (Alice, Jost), rồi chạy `py build.py`. Lệnh này ghép thành `video/index.html`.

## Quy tắc

- Logo Lotus luôn có trên ảnh xuất ra, không tắt được.
- Màu và câu chữ có sẵn chỉ lấy từ `BRAND.md`. Câu khác do người dùng tự gõ. Chỉ ghi điều có thật: MOQ **20 chiếc/mẫu**, **45–60 ngày**. Không tự thêm giá hay cam kết.
- Số WhatsApp và tên sale do người dùng tự nhập, không cố định trong app.
- Ảnh feedback: làm mờ mềm tên khách, logo brand, số tiền. Không che khối màu đặc.
- 🎲 chỉ đổi bản xem trước. Xuất ảnh luôn là bấm tay.

## Sửa và đóng gói lại

Sửa `src/brand.js` (màu, font, câu chữ, mùa của từng thị trường), `src/series.js` (mẫu cố định), `src/gen.js` (bộ sinh), `src/studio.js` (xử lý ảnh, giao diện) hoặc `src/index.html` (khung trang), rồi chạy:

```bash
py build.py
```

Lệnh này ghép logo, font, biểu tượng và mã thành một file `dist/Lotus-Studio.html` (và `index.html` cho GitHub Pages), chỉ dùng thư viện có sẵn của Python. Kiểm tra dữ liệu và mẫu bằng `node --test tests/` (Node 20+, không cần npm).

| Tệp | Vai trò |
|---|---|
| `BRAND.md` | Logo, mã màu, font, câu chữ, series, số liệu của Lotus và nguồn gốc từng thứ |
| `assets/logo-lotus-*.png` | Logo 4 bản (hồng, navy, vàng, trắng), 1600×730 nền trong |
| `assets/fonts/` | Font nhúng (Alice, Jost, Great Vibes) và chỗ đặt Amoresa Aged, UTM Avo |
| `assets/icon.png` | Biểu tượng app (hoa sen) |
| `src/brand.js` | Dữ liệu hai thị trường US/UK và `setMarket` |
| `src/studio.js` | Xử lý ảnh, mẫu cố định chung, giao diện chỉnh |
| `src/series.js` | Mẫu cố định theo series page, gắn thị trường |
| `src/gen.js` | Bộ sinh mẫu: bố cục, hình cắt ảnh, kiểu chữ, hoạ tiết, hình nhỏ. Cùng một số `seed` luôn ra cùng một mẫu |
| `src/blur.js` | Nút làm mờ |
| `src/index.html` | Khung trang theo màu/font Lotus |
| `build.py` | Đóng gói thành `dist/Lotus-Studio.html`, `index.html`, `video/index.html` |
