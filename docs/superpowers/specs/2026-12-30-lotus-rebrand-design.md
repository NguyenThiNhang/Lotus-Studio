# Lotus Studio – thiết kế đổi lõi concept và branding (30/12/2026)

## 1. Mục đích

Biến KE Studio (app tạo ảnh/video đăng bài theo nhận diện K-Embroidery) thành **Lotus Studio** cho **Lotus Smock Factory**
(lotussmock.com, Gia Lộc, Hải Dương, xưởng smock tay + thêu tay, bán sỉ B2B cho boutique). Người dùng là **các bạn Sale**,
đăng trên **nick cá nhân**, mỗi sale có **2 nick: US và UK/EU**. Bài thuần bán hàng và nhân hiệu, proof nhà máy chỉ xen vào.
Mục tiêu cuối: inquiries. App chạy trên GitHub Pages, mở bằng link, không cài gì.

Nguồn: sheet "[AI Training Lotus] CONTENT CALENDAR"; lịch sử ChatGPT 23–24/12/2026; Canva "[US] IG Post 2" (DAHP5KeeRWw),
"IG Post" US (DAG9uJleEgY), "[UK] IG Post" (DAHcWtjYV7E). Ghi chú chi tiết: `../../..` → `lotus-concept-notes.md` ngoài repo (sẽ gộp vào BRAND.md).

## 2. Mục tiêu / không làm / tối kỵ

- Mục tiêu: một app, nút chọn **US / UK**; mỗi thị trường có **kho mẫu riêng, đồ sộ** (bộ sinh vô tận + mẫu cố định theo series
  của page chính), đúng màu, font, logo, câu chữ, mùa lễ của thị trường đó. Khổ chuẩn **1080×1350 (4:5)**. Giữ: cắt/xoay/lật,
  thay vải, phím tắt, WhatsApp tự nhập, che mặt, Ctrl+C/V, áp dụng cả loạt.
- Không làm (giai đoạn 1): đẩy lên Canva (giai đoạn 2), gen ảnh AI, viết caption.
- Tối kỵ: in số liệu chưa chốt (MOQ/TAT/giá); dùng màu/logo/font KE còn sót; nền navy phủ kín làm ảnh tối (UK); mẫu nào
  cũng giống nhau; che testimonial bằng khối màu đặc.

## 3. Ràng buộc

- Không framework, không npm; `py build.py` chỉ dùng stdlib. Mã nguồn ở `src/`, `video/src/`.
- Ảnh thật của sale, xử lý trên máy, không gửi đi đâu.
- Font UK (Amoresa Aged, UTM Avo) là file người dùng cấp, đặt ở `assets/fonts/`, nạp qua `@font-face`; Alice từ Google Fonts.
- Logo: rút từ trang nhận diện trên Canva (xuất PNG, tách nền), 3 bản (hồng US, navy UK, trắng) nhúng sẵn trong app; sale chỉ
  bấm nút chọn bản logo, không tải logo lên.
- Font: Alice từ Google Fonts. Amoresa Aged và UTM Avo là font thương mại người dùng có file; app khai `@font-face` trỏ tới
  `assets/fonts/` và có font thay thế (Great Vibes / Jost) khi chưa có file. Người dùng chép file font vào thư mục đó lúc nào cũng được.

## 4. Hướng tiếp cận đã cân nhắc

| Hướng | Ưu | Nhược | Chọn |
|---|---|---|---|
| A. Một app, nút US/UK, hai bộ dữ liệu mẫu, một engine | Một link bàn giao, sửa engine một lần cho cả hai, sale đổi nick chỉ bấm một nút | Dữ liệu mẫu phải tách sạch, test hai lần | **Chọn** |
| B. Hai app riêng (hai build) | Tách tuyệt đối | Nhân đôi bảo trì, hai link | Bỏ |
| C. Một bộ mẫu chung, chỉ đổi màu/logo | Nhanh | Trái yêu cầu "sáng tạo khác nhau, không chung nội dung" | Bỏ |

Đẩy lên Canva (giai đoạn 2): **Canva Connect API, OAuth PKCE từ trang GitHub Pages** (sale đăng nhập một lần, app upload
nền + layer, tạo design trong folder chỉ định, mở link sửa); dự phòng **xuất PPTX 1080×1350** kéo vào Canva. Bỏ hướng Apps SDK.

## 5. Quyết định

### 5.1 Nhận diện (từ Canva + ChatGPT, người dùng đã xác nhận ở đó)
| | US – "Colorful Creative Boutique" | UK/EU – "Bright Heritage Editorial" |
|---|---|---|
| Nền | `#FDFAF0` be sáng | nền sáng theo ảnh (kem `#FDFAF0`/trắng), navy chỉ làm điểm nhấn |
| Chữ chính | `#D3215C` | `#011E46` |
| Bổ trợ | `#FD87BE`, `#DB2260`, tự do theo mùa | `#F0C485` (chính), `#79000D`, `#4C4D3B` (ít) |
| Font | Alice (headline), UTM Avo (phụ) | Amoresa Aged (headline script), UTM Avo (phụ) |
| Logo | bản hồng, giữa trên | bản navy, giữa trên; bản vàng-trên-navy chỉ ở dải/khung navy nhỏ |
| Chữ chân | "LOTUS SMOCK FACTORY" giãn chữ, serif, đáy ảnh | như US, màu navy |
| Giọng | sáng tạo, thương mại: For Brands Only, From Sketch To Reality, Why brands choose Lotus Smock | truyền thống, tinh tế: Traditional Hand-Smocked Childrenswear, The art of hand embroidery, Notes, Q&A |
| WhatsApp | ô xanh lá góc dưới trái "Ms. TÊN +84 …" | dòng nhỏ navy "whatsapp: +84 …" |

### 5.2 Kho mẫu (mỗi thị trường)
- **Bộ sinh vô tận**: giữ engine `gen.js`; thêm chiều **market** để chọn bộ `SEASONS`, `MOTIF`, bảng màu, `FONT_IDS`, câu chữ,
  logo; thêm hoạ tiết Lotus: hoa sen, ngọc trai, ren, nơ, chỉ khâu, swiss dot, gingham, hoa nhỏ; thêm bố cục series.
- **Mẫu cố định theo series** (nhóm riêng, 12–20 mỗi thị trường): From Sketch To Reality (2 ảnh sketch|real), Production
  Details (3–4 callout tròn chỉ vào chi tiết), Wholesale Shipments, Customer Feedback (có nút làm mờ), Ready To Ship,
  This or That, Fabric guide (2 cột), Your Design Team – Week Theme (US), Q&A / Notes / How to order (UK), Collection cover.
- **Mùa lễ**: Hằng ngày, Valentine, St. Patrick (US), Easter/Spring, Mother's Day, Fourth of July (US), Summer, Back to
  School (US), Halloween, Christmas. Bảng màu mùa riêng cho US (đậm, vui) và UK (pastel cổ điển).
- **Câu chữ có sẵn**: lấy đúng từ Canva của page chính (xem BRAND.md). Số liệu (người dùng giao cho app tự chốt, lấy bản mới nhất
  trên Canva 12/2026): **MOQ 20 pcs/style**, **TAT 45–60 ngày**, size NB–12Y, free 2D mock-up. **Không in giá.**

### 5.3 Tính năng mới nhỏ
- Nút **Làm mờ** (cọ, bán kính, độ mờ) cho ảnh feedback: mờ mềm, không khối màu.
- Ô **tên sale** cạnh số WhatsApp (US in "Ms. Tên").
- Mặc định khổ 4:5; xuất 2160×2700 (2× Canva page).
- Che mặt bé: giữ nhưng **không bắt buộc** (page Lotus cho thấy mặt).

### 5.4 Video (`/video/`)
Đổi cùng đợt, mức tối thiểu: màu, logo trắng, font (Alice/UTM Avo woff2 hoặc ttf), dòng chữ, dòng sản phẩm Lotus (Bishop,
Smocked dress, Bubble/Skirted bubble, Sets, Babygrow, Pyjamas), hashtag, intro/outro, tiền tố CapCut "Lotus Studio ", khoá lưu `lotus_*`.
Chưa tách US/UK cho video.

### 5.5 Tên và đường dẫn
App tên **Lotus Studio**; `dist/Lotus-Studio.html`; `index.html` cho Pages. Repo giữ tên KE-Studio tới khi người dùng đổi
(đổi tên repo sẽ đổi link Pages).

## 6. Để lại cho người làm
- Số lượng và hình dáng cụ thể từng bố cục/kiểu chữ/hoạ tiết mới, miễn mỗi thị trường ≥ 25 bố cục, ≥ 10 kiểu chữ, ≥ 12 hoạ tiết.
- Cách nhúng font (file rời trên Pages; base64 trong bản dist một file).
- Thứ tự làm: BRAND.md → dữ liệu US/UK → engine market → mẫu series → làm mờ/tên sale → video → build/test.
