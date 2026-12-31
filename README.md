# Lotus Studio

App tạo ảnh đăng bài cho **Lotus Smock Factory** (lotussmock.com): tải ảnh sản phẩm lên, chọn thị trường **US** hoặc **UK**, chọn mẫu (hoặc bấm 🎲), chỉnh, rồi tải ảnh về để đăng. Logo Lotus luôn có trên ảnh. Mọi xử lý chạy ngay trên máy người dùng: không AI, không ảnh mẫu có sẵn, không gửi ảnh đi đâu.

Gốc là KE Studio (lõi ảnh từ tab Ảnh của Vietlink-App). Phần nhận diện (logo, màu, font, câu chữ, bố cục, mùa lễ) thay toàn bộ bằng của Lotus, tách riêng hai thị trường. Chi tiết ở [BRAND.md](BRAND.md).

## Dùng

Mở link GitHub Pages hoặc file **`dist/Lotus-Studio.html`** bằng Chrome, Edge hoặc Safari. Không cần cài, không cần đăng nhập. Font Alice, Jost, Great Vibes (mẫu ảnh) và Be Vietnam Pro, Lora (giao diện tiếng Việt, có dấu đầy đủ) nhúng sẵn; UTM Avo cũng nhúng sẵn; chỉ Amoresa Aged (thương mại) là chép vào `assets/fonts/` nếu có (xem BRAND.md mục 4), thiếu thì xem trước bằng Great Vibes. Trong Canva không cần Pro: Amoresa Aged có sẵn, UTM Avo được ghi thành ITC Avant Garde Gothic (Canva có sẵn).

1. **Chọn ảnh**: JPG, PNG hoặc HEIC (ảnh iPhone), tối đa 12 ảnh.
2. **Chọn thị trường** 🇺🇸 US hoặc 🇬🇧 UK: đổi cả bảng màu, font, logo, câu chữ, mùa lễ và kho mẫu. App nhớ lựa chọn trên máy.
3. **Chọn mẫu** ở nhóm **🎨 Mẫu Canva** (mặc định): 61 trang UK và 845 trang US lấy thẳng từ ba thiết kế Canva của page chính
   (xem mục *Kho mẫu Canva* bên dưới). Lọc theo loạt bài (UK), tìm chữ, hoặc bấm 🎲. Nhóm **✨ Khám phá**: bộ sinh mẫu ghép bố cục × hình cắt ảnh × kiểu chữ × hoạ tiết × bảng màu × font theo mùa lễ của thị trường; cuộn xuống là sinh thêm, không bao giờ hết. Trong lúc chỉnh, mục **Đổi từng phần của mẫu** có nút đổi riêng từng trục.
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

## Kho mẫu Canva

Ba thiết kế Canva của Lotus ("[US] IG Post 2" 361 trang, "IG Post" US 490 trang, "[UK] IG Post" 63 trang) được đọc **từng
layer** qua Canva API: toạ độ, cỡ, xoay, độ mờ, font, cỡ chữ, màu, căn lề, giãn dòng, giãn chữ, bullet, hình cắt, ảnh nền, thứ tự
lớp. App vẽ lại y nguyên (`src/canvas_tpl.js`) từ dữ liệu `tpl/uk.json`, `tpl/us.json`; "phái sinh" chỉ là: thay ảnh của bạn vào
**ô ảnh**, sửa chữ trong **ô chữ** (giữ font, cỡ, màu, căn lề), chọn **bản logo**, điền **WhatsApp** vào đúng chỗ mẫu gốc in số.
Chữ có giá trong mẫu gốc bị bỏ trống; số WhatsApp của page chính không nằm trong dữ liệu.

- `tools/build_tpl.py ../canva tpl` sinh lại dữ liệu từ JSON trích xuất (`canva/<uk|us2|us1>/pNNN.json`, ngoài repo), gán vai trò
  từng lớp (ảnh / logo / hoạ tiết / WhatsApp / giá) theo luật + `tpl/catalog.overrides.json`; `tpl/catalog.json` liệt kê mọi trang
  và lý do trang bị bỏ (trang nhận diện, trang trống, ghi chú tiếng Việt nội bộ, tem in, trùng).
- **Hoạ tiết** (icon, khung, giấy, băng dính… của thư viện Canva) không lấy được qua API ở độ phân giải thật, nên được lấy từ bản
  **PPTX** Canva xuất ra và lưu trong `assets/canva/` (app nạp qua `assets/canva/manifest.json`: `files` elKey → file, `fonts`
  mã font → tên thật). Chỉ lấy lớp *hoạ tiết* và *ảnh nền*; ô ảnh / logo do sale thay nên không lấy. Bitmap thu về ≤ 1350 px cạnh
  dài, ảnh không trong suốt lưu JPEG. Thiếu bitmap thì app vẽ ô nét đứt mờ lúc xem trước và **bỏ qua khi xuất**.
  Làm lại khi mẫu gốc đổi: trong Canva xuất thiết kế ra PPTX (Chia sẻ → Tải xuống → PPTX; thiết kế dài nên xuất theo đợt 60 trang),
  rồi `py tools/pptx_assets.py <file.pptx> tpl/uk.json uk` (US: `tpl/us.json us2` / `us1`; đợt 61–120 thêm tham số `60`…). Cần
  Pillow (`py -m pip install pillow`). Khớp theo vị trí/kích thước ±4 px; hình đổ ảnh được dựng lại đủ khung `img.box` từ phần
  Canva đã cắt. Lưu ý: phần tử thư viện Canva có giấy phép nội dung của Canva, chỉ dùng để dựng mẫu của Lotus.
- Font: Alice, UTM Avo nhúng sẵn; Amoresa Aged là font thương mại, chép vào `assets/fonts/` nếu có (BRAND.md mục 4); vào Canva, UTM Avo ghi thành ITC Avant Garde Gothic. Vài font Canva ít dùng
  được thay bằng font cùng nhóm (bảng `FONT_REFS` trong `src/canvas_tpl.js`; tên thật đọc được từ PPTX xuất ra, ghi trong manifest).
- Kho này chỉ chạy trên bản web (GitHub Pages) vì nạp `tpl/*.json` bằng `fetch`; bản một file `dist/Lotus-Studio.html` báo rõ và vẫn
  có các nhóm mẫu cũ.

## Lotus Bot

Lotus Bot là linh vật của app (hoa sen có mặt, ở góc phải dưới và cạnh chữ *Studio* trên đầu trang) và làm hai việc, không dùng AI:

- **Hướng dẫn tại chỗ**: nút **?** cạnh mỗi mục (chọn ảnh, WhatsApp, nhóm mẫu, ô ảnh, chữ, logo, che mặt, tải, PPTX, Canva, đăng
  nhập Canva, video) mở hộp hướng dẫn từng bước cho đúng mục đó; nút nổi **Hỏi Lotus Bot** mở hộp chung có ô tìm. Lời của bot vui,
  trêu nhẹ tình huống, không bao giờ chê người dùng hay sản phẩm, không nhắc giá. Toàn bộ lời nằm trong `src/bot.js` (`BOT_HELP`).
- **Linh vật sống**: chuột lại gần thì thân trên nghiêng né, mắt luân phiên liếc con trỏ rồi nhìn thẳng ra màn hình; thỉnh thoảng
  buông một câu trêu thâm (`BOT_HOVER`). Gõ đầu (bấm) thì rụt lại và cà khịa, gõ nhiều càng đậm (`BOT_TAPS`). Bấm giữ rồi ném thì bay
  theo hướng ném, nảy trong cửa sổ, xoay tít rồi choáng (mắt xoáy) và bay về chỗ; bị ném ≥ 3 lần thì **sợ**: né xa hơn, rụt lại, van
  xin thay vì trêu (`BOT_SCARED`). Rê qua lại trên đầu (xoa) thì lim dim, má hồng, toả hạt hương và nói một câu dịu dàng động viên
  sale (`BOT_CALM`), xoa cũng làm bot bớt sợ. Khi đang đọc ảnh, tạo ảnh, đóng gói PPTX, nạp kho mẫu hay gọi Lotus Bot, nó sinh ra
  3–5 bot con kéo thanh tải và xây gạch (`botWorking`). Tôn trọng `prefers-reduced-motion`.
- **Điền mẫu vào Canva của sale**: trong trình sửa mẫu Canva, sale bấm **Đăng nhập Canva** một lần (cửa sổ nhỏ của Canva, tài khoản
  của chính sale; Worker giữ phiên 30 ngày, app chỉ nhớ một mã phiên trên máy đó), dán link thiết kế Canva của mình rồi bấm **🪷 Nhờ
  Lotus Bot điền vào Canva**. App đóng gói PPTX nhiều lớp, gửi tới Worker Lotus Bot (`worker/`); Worker làm việc nhân danh sale, tìm
  **trang trống đầu tiên** trong thiết kế đó, điền mẫu vào rồi báo số trang. (Một tài khoản bot cố định không ghi được vào thiết kế
  của người khác kể cả khi đã bật chia sẻ link, đã thử thật 30/12/2026.) Không có trang trống thì thêm trang mới ở cuối. **Không bao giờ ghi đè hay xoá trang nào**: trang trống cũ nằm ngay sau
  trang vừa điền, sale xoá tay nếu muốn (ảnh thu nhỏ không đủ chắc để bot tự xoá). Có nút **Đăng xuất** cho máy dùng chung. Quy tắc: thiết kế của ai thì người đó đăng nhập rồi dán link; quyền đi theo tài khoản, không đi theo link chia sẻ, nên file mới của chính mình điền ngay, còn link "ai cũng sửa được" của người khác không đủ. Địa chỉ Worker ghi cứng ở `LOTUS_BOT_URL` trong `src/brand.js` (rỗng → ẩn nút, vẫn còn hướng dẫn); cài đặt Worker xem
  `worker/README.md`.

- **Hỏi và giao việc (không AI)**: hộp Lotus Bot có 3 thẻ **Hỏi · Hướng dẫn · Trí nhớ** (nút nổi, phím `/`). Thẻ *Hỏi* là ô chat:
  gõ có dấu hay không dấu đều hiểu. Hỏi thì bot tra **kho kiến thức** 170 mục (`kb/*.md` → `kb/kb.json` qua `py -X utf8 tools/build_kb.py`,
  cộng mục sinh tự động từ dữ liệu app: mùa, tông màu, bố cục, kiểu chữ, hoạ tiết, lỗi, 18 bộ sưu tập UK) bằng BM25 tự viết có
  sửa lỗi gõ một ký tự (`src/bot_kb.js`); trả lời kèm chip 👍/👎, *Mở hướng dẫn*, *Làm luôn*. Giao việc thì bot khớp 46 **ý định**
  (`src/bot_intents.json`: đổi thị trường/khổ/tông, 🎲, mở mục, bật/tắt WhatsApp, chọn logo, tải N ảnh, PPTX, điền Canva, tìm mẫu,
  xoá ảnh, hoàn tác, chép ảnh, nhắc việc, mục tiêu, huy hiệu, macro, tạm dừng/ẩn…) rồi gọi hàm của app (`src/bot_actions.js`); thiếu
  thông tin thì hỏi lại bằng chip, việc phá hoại (xoá ảnh, xoá trí nhớ) hay tải > 12 ảnh thì xác nhận trước (`src/bot_chat.js`).
- **Bảng lệnh Ctrl+K** (`src/bot_palette.js`): gõ vài chữ, mũi tên, Enter; gom mọi hành động, chủ đề hướng dẫn, tour và macro.
  **Macro**: "ghi macro sáng" → làm vài lệnh qua bot → "dừng ghi" → "chạy macro sáng" phát lại (bỏ qua lệnh phá hoại).
- **Trí nhớ trên máy** (`src/bot_memory.js`): một khoá `localStorage` (`lotus-bot:mem`), không gửi đi đâu, không lưu ảnh hay số
  điện thoại. Nhớ việc đã làm (ảnh tải, lần điền Canva, PPTX), chủ đề đã giải thích, câu chưa trả lời được, phản hồi, macro, mục tiêu
  ảnh mỗi ngày, streak (có một lần đóng băng mỗi 7 ngày), 14 huy hiệu, nhắc việc trong app (nổ khi app đang mở), nỗi sợ bị ném.
  Thẻ *Trí nhớ* có **Xuất trí nhớ** (file `lotus-bot-memory.json`) và **Nhập trí nhớ** để mang sang máy khác; file sai hoặc khác
  phiên bản bị từ chối, trí nhớ cũ giữ nguyên. **Xoá trí nhớ** quên sạch.
- **Sự sống** (`src/bot_life.js`): lời theo giờ (sáng gợi lên bài UK, tối gợi US), lễ Việt (Tết, 8/3, 20/10, Trung thu…), rảnh tay
  20 giây, quay lại tab, vừa copy; tâm trạng theo ngày (chưa đủ mục tiêu thì càng về chiều càng lo, đủ thì thư giãn); ngủ 23h–6h;
  báo cáo "khi bạn đi vắng" sau 6 giờ; mỗi lời có ưu tiên và thời gian nghỉ để không lải nhải.
- **Tour và nhắc nhẹ** (`src/bot_tour.js`): tour *lần đầu* và *điền Canva* bằng đèn rọi tự viết (bước thiếu phần tử thì bỏ qua, Esc
  thoát, ←/→ chuyển); chấm hồng gợi ý lần đầu có nút *Đã hiểu*; nhắc nhẹ mỗi loại một lần mỗi phiên (ở một mục quá một phút, lỗi
  hai lần, rời đi khi chưa tải ảnh). Sale có quyền **⏸ Tạm dừng** (bot đứng im, không trêu, không né) và **Ẩn 24 giờ** ngay đầu hộp;
  phím `/` hoặc Ctrl+K gọi lại.

Ngoài ra vẫn có **⬇ Tải PPTX nhiều lớp**: file `.pptx` một slide 1080×1350, mỗi lớp giữ riêng (chữ là text box đúng
font/cỡ/màu/căn lề, ảnh là picture, hình đơn giản là shape). Kéo vào trang chủ Canva là có thiết kế sửa được, không cần Lotus Bot.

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
| `/` · Ctrl+K | Hỏi Lotus Bot · bảng lệnh nhanh (gõ việc cần làm, Enter) |
| Mũi tên, + / − | Dời ảnh (Shift: nhanh), phóng to / thu nhỏ |
| R · Delete · Esc | Mẫu ngẫu nhiên · bỏ miếng che mặt cuối · quay lại / đóng |
| Trong Thay vải | Ctrl+Z/Y vùng chọn, Ctrl+A chọn hết, W đũa thần, B cọ, Ctrl+V dán ảnh vải, Ctrl+Enter áp dụng, Esc huỷ |

Đang gõ trong ô chữ thì Ctrl+Z/X/C/V là của ô chữ.

### Phiên Canva chung của xưởng (mặc định nên dùng)

Sale **không cần đăng nhập Canva**. Chủ xưởng làm một lần: đặt mã quản trị cho Worker (`wrangler secret put LOTUS_ADMIN_CODE` trong `worker/`), mở app, bấm **Đăng nhập Canva** bằng tài khoản Canva của xưởng, rồi bấm **Quản trị** và nhập mã. Worker giữ phiên đó làm phiên chung (tự làm mới token). Từ đó: xưởng tạo file trong tài khoản ấy, chia sẻ link "ai có link cũng sửa được" cho sale; sale dán link là bot điền (bot làm việc nhân danh tài khoản xưởng, chủ file). Dòng trạng thái trong app hiện "● Xưởng đã mở Canva chung". Đóng phiên chung: **Quản trị** → nhập `tat`. File của riêng sale (tài khoản khác) vẫn dùng **Đăng nhập tài khoản riêng**.

### Sale dùng tài khoản Canva riêng: mời vào nhóm trước

Ứng dụng "Lotus Bot" trong Canva đang ở trạng thái nháp (chưa gửi Canva duyệt). Canva chỉ cho tài khoản **cùng nhóm Canva với tài khoản đã tạo ứng dụng** bấm "Cho phép"; tài khoản ngoài nhóm thấy "ID ứng dụng khách không hợp lệ" ngay khi bấm "Đăng nhập Canva". Người giữ tài khoản đó mở Canva → Settings → People → Invite, mời email Canva của sale; sale nhận lời mời rồi đăng nhập lại trong app. Muốn bỏ bước mời thì phải gửi ứng dụng cho Canva duyệt công khai (cần trang chính sách riêng tư, chờ vài ngày).

### Biến thể mẫu và kiểm chồng lấn (31/12/2026)

Mỗi trang mẫu Canva sinh thêm tối đa 8 biến thể lúc chạy (`tplVariants` trong `src/canvas_tpl.js`): tông kem / navy / hồng nhạt, lật gương (ảnh không lật điểm ảnh), đổi cặp font, và tổ hợp; biến thể chữ mờ dưới 4,5:1 hay có chữ đè logo/chữ bị loại. Chữ sale gõ dài hơn ô tự co (`fitText`, tối thiểu 55%) rồi cắt "…". Chữ tên xưởng nằm cạnh logo trong mẫu gốc có role `logotext` và bị ẩn khi logo đã thay. Kiểm cả kho: `py -X utf8 tools/check_overlap.py` (0 trang chữ đè logo; 3 trang gốc cố ý được liệt kê trong `KNOWN`). Tính lại roles sau khi sửa quy tắc: `py tools/build_tpl.py --refine tpl`.

## Tạo video (`/video/`)

Link: `<link GitHub Pages>/video/` (nút **🎬 Tạo video** trên trang ảnh). Mở bằng Chrome hoặc Edge bản mới, cần link https (mở file trực tiếp sẽ không chạy).

Gốc từ video studio Vietlink (repo `viethoang223/Vietlink-Hair-App-Studio`, hướng dẫn `NHAN-BAN-VIDEO-CHO-BRAND-KHAC.md`), đã đổi sang Lotus Smock Factory:

- **Ảnh cũng dùng được (09/12/2026):** JPG, PNG, WebP, GIF, BMP, AVIF và HEIC/HEIF của iPhone (HEIC trên Chrome/Edge PC được đổi sang JPG ngay trên máy bằng heic2any). Mỗi ảnh thành một cảnh 6 giây (`photoToClip` trong `media.js`), app tự zoom/lia và chuyển cảnh như clip; mặc định loại "Ma-nơ-canh, bày phẳng". Tối đa 12 clip/ảnh mỗi lần.
- **Dựng theo video thật của Lotus (31/12/2026):** engine viết lại từ 34 video thành phẩm của xưởng (zip "[LS] Tổng hợp video final", 1080×1920, 11–86 s, trung vị 27 s; phân tích bằng ffmpeg: nhịp cắt, độ dài cảnh, chuyển động, màu). Không còn thanh cường độ và không còn hiệu ứng kiểu bản gốc (glitch, whip, flash, spin, sọc, vệt sáng, hạt phim, intro nền tối). Thay bằng ba **nhịp dựng** (`PACES` trong `engine.js`): Thong thả 1–4 cảnh dài 6–20 s · Nhịp vừa 6–12 cảnh ~2 s (mặc định) · Nhanh cảnh mở 3–5 s rồi cắt 0,4–0,9 s. Chuyển cảnh chỉ cắt thẳng / mờ chồng / sáng kem; màu giữ gốc hoặc nâng nhẹ (Mềm, Trong trẻo, Sáng sạch, Hồng kem Lotus). Chữ: caption serif hồng viền trắng, ô hồng chữ trắng in hoa (câu hỏi mở đầu, `HOOKS`), chữ nhỏ in hoa cho loạt "N / 365", tiêu đề dòng sản phẩm. Outro thẻ kem 2,8 s (logo, hai dòng giới thiệu, "DM NOW FOR YOUR FIRST ORDER", WhatsApp, tài khoản), ba kiểu. Bộ đoán loại clip (`CENTROIDS`) học lại bằng k-means trên 169 cảnh Lotus. Test: `tests/video_lotus.test.mjs`.
- **Quy trình:** đưa 1–12 clip hoặc ảnh lên, chọn nhịp dựng, app dựng 1–6 bản. Chọn một bản, chỉnh trên dòng thời gian (chữ, chuyển cảnh), rồi xuất MP4 1080×1920 hoặc 🎬 mở trong CapCut. Video xử lý ngay trên máy, không gửi đi đâu.
- **Xuất nhiều bản một lượt:** ở bước *Chọn bản ưng nhất*, tick **☐ Chọn xuất** dưới các bản muốn lấy rồi bấm **⬇ Xuất N bản đã chọn**. App xuất lần lượt (có % từng bản, bấm Hủy được) và tự tải từng file `Lotus_banN_….mp4`. Trình duyệt hỏi *tải nhiều tệp* thì bấm Cho phép, hoặc bấm từng nút ⬇ hiện bên dưới. Bản nào lỗi thì app báo, các bản khác vẫn xuất.
- **Ảnh không bị cắt sát:** ảnh đưa lên mặc định **Vừa khung (thấy trọn)**: thấy đủ sản phẩm, chỗ trống trên/dưới là chính ảnh đó làm mờ. Chuyển động của ảnh chỉ nhẹ (zoom/lia ≤ 5%, không giật zoom, không rung). Muốn ảnh phủ kín màn hình thì chọn đoạn trên dòng thời gian → **Khung hình: Lấp đầy (cắt mép)**; clip quay dọc cũng đổi được qua lại. Mở trong CapCut cũng giữ đúng kiểu khung (CapCut hiện viền đen thay cho nền mờ; muốn nền mờ thì chọn Canvas → Blur trong CapCut).
- **Loại clip:** Bày phẳng, ma-nơ-canh (gần như đứng yên) · Cận tay nghề: smock, thêu, may · Máy chuyển động: bé mặc thử, lia qua xưởng · Xưởng may, QC, đóng gói. App đoán theo chuyển động với tâm cụm đo trên cảnh Lotus; chỉ là gợi ý, luôn kiểm tra lại.
- **Dòng sản phẩm:** Bishop, Đầm smock, Bubble/Skirted bubble, Sets/Sibling sets, Babygrow, Pyjamas, Thiết kế riêng.
  - Tiêu đề, mô tả và caption gợi ý đi theo dòng sản phẩm đã chọn.
  - Caption có MOQ 20/mẫu, mock-up 2D miễn phí, 45–60 ngày và hashtag Lotus.
  - Ô *ghi thêm* để điền mã mẫu hoặc size.
- **Nhận diện:**
  - Logo hồng ở giữa trên (như video thật), màu navy `#011E46` / hồng `#D3215C` / vàng `#F0C485` / kem `#F7F1E6`, chữ Alice (serif) + Jost.
  - Dòng chữ có sẵn lấy từ BRAND.md.
  - Intro (tắt mặc định) là logo trên cảnh đầu phủ kem mờ với câu "HAND SMOCKED · EST 2010 · VIETNAM"; outro là thẻ kem với WhatsApp và tên tài khoản.
- **Số WhatsApp:** mỗi người tự nhập, dùng chung với trang ảnh. Để trống thì video không in số.
- **Tách khỏi app Vietlink:**
  - Khóa lưu riêng (`lotus_*`, `lotus-studio-video`).
  - Dự án CapCut có tiền tố riêng `Lotus Studio `: nút 🔧 Tự sửa chỉ đụng tới dự án có tiền tố này.

Sửa: `video/src/*` (engine.js chứa nội dung brand), logo hồng `assets/logo-lotus-pink.png`, font lấy từ `assets/fonts/` (Alice, Jost), rồi chạy `py build.py`. Lệnh này ghép thành `video/index.html`.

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

Lệnh này ghép logo, font, biểu tượng và mã thành một file `dist/Lotus-Studio.html` (và `index.html` cho GitHub Pages), chỉ dùng thư viện có sẵn của Python. Kiểm tra dữ liệu và mẫu bằng `node --test tests/ worker/test/` (Node 20+, không cần npm) và `py -m unittest discover -s tools -p "test_*.py"`.

| Tệp | Vai trò |
|---|---|
| `BRAND.md` | Logo, mã màu, font, câu chữ, series, số liệu của Lotus và nguồn gốc từng thứ |
| `assets/logo-lotus-*.png` | Logo 4 bản (hồng, navy, vàng, trắng), 1600×730 nền trong |
| `assets/fonts/` | Font nhúng: Alice, Jost, Great Vibes cho mẫu ảnh; Be Vietnam Pro, Lora cho giao diện tiếng Việt (Jost/Alice không có bộ tiếng Việt); UTM Avo (woff, 2 độ đậm); chỗ đặt Amoresa Aged |
| `assets/icon.png` | Biểu tượng app (hoa sen) |
| `src/brand.js` | Dữ liệu hai thị trường US/UK và `setMarket` |
| `src/studio.js` | Xử lý ảnh, mẫu cố định chung, giao diện chỉnh |
| `src/canvas_tpl.js` | Vẽ lại trang Canva từ dữ liệu layer, bố cục chữ, phái sinh (`derive`) |
| `src/canva_ui.js` | Nhóm 🎨 Mẫu Canva: nạp `tpl/`, thư viện, trình sửa ô ảnh / ô chữ |
| `src/pptx.js` | Xuất PPTX nhiều lớp (zip tự viết) |
| `src/bot.js` | Lotus Bot: linh vật SVG, `BOT_HELP` (lời hướng dẫn), nút ?, hộp hướng dẫn, nút nổi |
| `src/lotus_bot.js` | Ô dán link Canva, gọi Worker `/fill`, lời báo kết quả / lỗi của Lotus Bot |
| `tpl/` | Dữ liệu mẫu Canva (`uk.json`, `us.json`, `catalog.json`, `catalog.overrides.json`) |
| `tools/` | `build_tpl.py` (sinh `tpl/`), `pptx_assets.py` (lấy hoạ tiết từ PPTX), test Python |
| `worker/` | Worker Lotus Bot (Cloudflare): phiên Canva riêng từng sale (OAuth PKCE), `/fill` điền vào trang trống (`src/fill.js`, `src/blank.js`) + README cài đặt |
| `assets/canva/` | Bitmap hoạ tiết + ảnh nền lấy từ PPTX xuất của Canva, `manifest.json` (tạo bằng `tools/pptx_assets.py`) |
| `src/series.js` | Mẫu cố định theo series page, gắn thị trường |
| `src/gen.js` | Bộ sinh mẫu: bố cục, hình cắt ảnh, kiểu chữ, hoạ tiết, hình nhỏ. Cùng một số `seed` luôn ra cùng một mẫu |
| `src/blur.js` | Nút làm mờ |
| `src/index.html` | Khung trang theo màu/font Lotus |
| `build.py` | Đóng gói thành `dist/Lotus-Studio.html`, `index.html`, `video/index.html` |
