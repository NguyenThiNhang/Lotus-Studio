# Lotus Studio – kho mẫu lấy thẳng từ Canva và nút "Gửi vào Canva" (30/12/2026, giai đoạn 2)

## 1. Mục đích và lý do

Giai đoạn 1 sinh mẫu bằng bộ sinh/bố cục tự viết; người dùng thấy "giống KE quá". Ba thiết kế Canva của Lotus
("[US] IG Post 2" DAHP5KeeRWw – 361 trang, "IG Post" US DAG9uJleEgY – 490 trang, "[UK] IG Post" DAHcWtjYV7E – 63 trang)
mới là cách phải làm template và phái sinh: **soi từng layer, phái sinh tuân thủ 100% chi tiết**.

Giai đoạn 2 vì thế đổi lõi: mẫu = dữ liệu layer đọc từ Canva (toạ độ, cỡ, xoay, mờ, font, cỡ chữ, màu, căn lề, giãn dòng,
giãn chữ, bullet, hình cắt, ảnh nền, hoạ tiết, thứ tự lớp). App vẽ lại y nguyên; "phái sinh" chỉ là đổi ảnh vào ô ảnh, đổi
câu chữ trong ô chữ, chọn bản logo, điền WhatsApp. Và thêm đường đẩy thiết kế vào Canva như video studio đẩy nháp sang CapCut.

## 2. Mục tiêu / không làm / tối kỵ

- Mục tiêu: (a) kho mẫu US và UK gồm **mọi trang** của 3 thiết kế (trừ trang nhận diện, trang trống, trang ghi chú nội bộ,
  trang in tem), vẽ lại trung thành từng layer; (b) sale tải ảnh của mình, chọn mẫu, sửa chữ, chọn logo, điền WhatsApp, tải JPG
  2160×2700; (c) **"Tải PPTX nhiều lớp"** (mở trong Canva: Tải lên → file PPTX → thành thiết kế sửa được) và **"Gửi vào Canva"**
  tự động qua Canva Connect API khi đã cấu hình; (d) giữ US/UK, chọn logo bằng nút, không giá, WhatsApp/tên sale do người dùng nhập.
- Không làm: dựng lại bằng tay từng bố cục (dữ liệu là nguồn duy nhất); chỉnh sửa trong Canva bằng API (Canva không có API
  thêm/sửa phần tử); gen ảnh AI; caption.
- Tối kỵ: lệch toạ độ/cỡ/màu/font so với Canva; mất lớp; đổi thứ tự lớp; in giá; hard-code số WhatsApp/tên sale; chữ Việt
  nội bộ lọt vào mẫu.

## 3. Nguồn dữ liệu (đã trích, ngoài repo: `../canva/`)

- `canva/uk/pNNN.json` (63), `canva/us2/pNNN.json` (361), `canva/us1/pNNN.json` (490): JSON nguyên văn từ
  `read-design` (transaction) của Canva MCP; US đọc qua **bản sao 60 trang** vì Canva từ chối transaction trên thiết kế >~100 trang
  (bản sao ghi ở `canva/COPIES.tsv`, nằm trong tài khoản Canva của connector, xoá sau).
- Cấu trúc trang: `dimensions` 1080×1350; `background {color, media{mediaId,imageBox}}`; `elements[]` kiểu `text | rect |
  shape | line | group | table | embed | unsupported`, mỗi phần tử có `top,left,width,height,rotation,opacity`.
  - text: `textRegions[{characters, formatting{fontRef, fontSize, fontWeight, fontStyle, color, textAlign start|center|end|justify,
    lineHeight, letterSpacing, listMarker none|bulleted|numbered, decoration}}]` (nhiều region = một đoạn nhiều kiểu).
  - rect: `fill.media{mediaId, imageBox{top,left,width,height,rotation}, recoloring{from:to}}` hoặc `fill.color`, `stroke{weight,color}`,
    `fill.flipX/flipY`.
  - shape: `viewBox{width,height}`, `paths[{d, fill{color|media}, stroke{weight,color}, cornerRounding}]`, `textContents`.
  - line: `stroke{weight,color}`, `geometry straight`, `start/end{top,left,marker}`.
  - group: `children[]` toạ độ tuyệt đối trên trang (1 cấp).
  - `unsupported` (16 phần tử, phủ kín trang, opacity .4, không dữ liệu): bỏ qua, ghi vào catalogue.
- Thống kê 914 trang: rect 2990, text 1471, shape 828, group 335, line 226; xoay 1587, mờ 239, lật 104, stroke 313+111,
  shape đổ ảnh 242, shape nhiều path 54, letterSpacing 628, justify 62, bullet 63, numbered 1, table 1, embed 1.
- Font (`fontRef` → tên): `YALBszUSD-E` Alice; `YAHWvG0rN-U,1/0/2` UTM Avo đậm/thường/nghiêng; `YAGL3kvWvaU` Amoresa Aged;
  `YAFdJvSyp_k` Inter; `YAFdJjbTu24` Poppins; `YAF8uV0E3xY` Meow Script. Chưa rõ tên (đọc từ XML của file PPTX xuất ra):
  `YAFcfknkruY` (script US 57pt), `YAEnTI0o408`, `YAGLy38gVoc`, `YAFdJporQ7M`, `YAFyL0Ap4GM`, `YAEnS5PguRQ`, `YAFcf7zkXN0`,
  `YAHNdWPxd6Q`, `YACkoGNq-XY`, `YAHWvLYGepE`, `YADrnbQE49o`.
- Media: 1062 mediaId. Ảnh người dùng tải lên Canva (ảnh sản phẩm, logo) → API trả `permission_denied`, không lấy được ngoài
  Canva; phần tử thư viện Canva (icon, khung, giấy) → chỉ thumbnail 200px. **Bitmap đúng độ phân giải chỉ có qua
  `export-design` PPTX/PNG của thiết kế** (cần người dùng đồng ý tải file).

## 4. Hướng tiếp cận

| Hướng | Ưu | Nhược | Chọn |
|---|---|---|---|
| A. Renderer dữ liệu: app đọc JSON layer Canva và vẽ bằng Canvas 2D; mẫu = dữ liệu | Trung thành 100%, 914 mẫu không phải code tay, thêm mẫu = thêm JSON | Phải viết renderer chữ (wrap/justify/giãn chữ/bullet/nhiều kiểu trong đoạn), path SVG, imageBox; cần bitmap hoạ tiết | **Chọn** |
| B. Code tay từng họ bố cục (như giai đoạn 1) | Quen tay | ~80 họ, không bao giờ 100%, lệch dần | Bỏ |
| C. Dùng Canva làm renderer (autofill brand template) | Đúng tuyệt đối | Cần Canva Pro/Teams, mỗi mẫu phải tạo brand template thủ công, phụ thuộc API | Bỏ |

Đẩy vào Canva: Canva Connect API **không có** endpoint thêm/sửa phần tử; có `POST /v1/imports` (nhập file PPTX/PDF thành thiết kế
sửa được), `POST /v1/asset-uploads`, `POST /v1/designs`, `folders`. Token OAuth cần client secret (không gọi được từ trình duyệt)
→ cần backend nhỏ (Cloudflare Worker). Vì thế: app tự dựng **PPTX nhiều lớp** (chữ là text box, ảnh là picture, hình đơn giản là
shape, path phức tạp rasterize PNG trong suốt) — đây là định dạng Canva nhập giữ lớp. "Gửi vào Canva" = POST PPTX lên Worker →
Worker gọi `/v1/imports` bằng token của sale (OAuth PKCE qua Worker, refresh token giữ trong KV) → trả `edit_url`. Chưa cấu hình
Worker thì nút chỉ tải PPTX và chỉ cách nhập vào Canva (kéo thả).

## 5. Thiết kế

### 5.1 Dữ liệu mẫu trong repo
- `tpl/uk.json`, `tpl/us.json`: mảng trang đã **rút gọn** (`tools/build_tpl.py` từ `canva/*`): bỏ `id/locator_id/nineSlice/
  isLocked/isEditable/isMediaReplaceable/textContents rỗng`; làm tròn số 2 chữ số; giữ nguyên mọi giá trị hình học, màu, font.
  Mỗi trang thêm `meta {src: 'uk:17', family, title, tags[], skip?: reason}` từ `tpl/catalog.json`.
- `tpl/catalog.json`: catalogue 914 trang: họ bố cục (family), tên hiển thị, nhãn series (Q&A, How to order, QC, Story, Collection…),
  vai trò từng phần tử: `photo` (ô ảnh thay được), `logo`, `wa` (dòng WhatsApp), `decor` (hoạ tiết giữ nguyên), `text` (sửa được).
  Sinh tự động bằng luật (`tools/build_tpl.py`), người sửa tay trong `tpl/catalog.overrides.json`.
  - Luật vai trò: mediaId trong danh sách logo → `logo`; rect/shape đổ ảnh không recolor, diện tích ≥ 6% trang, không phải
    nền giấy/texture biết trước → `photo`; còn lại → `decor`. Text chứa "whatsapp" hoặc số +84/+1/+44 → `wa`. Text chứa `$`/`£`/
    `price`/`giá` → gắn cờ `price` và bị bỏ trống khi phái sinh. Trang bị `skip`: trang 1 nhận diện, trang trống, chữ Việt nội
    bộ (regex dấu tiếng Việt), "Tem dán size", trùng y hệt trang trước.
- `assets/canva/<key>.png|jpg`: bitmap hoạ tiết/nền (key = mediaId, hoặc mediaId + hash recoloring). Lấy từ PPTX xuất của Canva
  bằng `tools/pptx_assets.py` (unzip, khớp picture theo vị trí/kích thước với phần tử, ghi file + `assets/canva/manifest.json`
  gồm cả tên font đọc từ XML). Khi chưa có file: renderer vẽ ô mờ 8% màu mực có viền chấm (ghost) để bố cục vẫn đúng.
- Dữ liệu nạp **lazy** qua `fetch` (GitHub Pages); bản một file `dist/Lotus-Studio.html` không có kho Canva (báo mở bản web).

### 5.2 Renderer (`src/canvas_tpl.js`, thuần Canvas 2D, không thư viện)
- `drawPage(ctx, page, S, env)`: S = tỉ lệ (xem trước 0.5, xuất 2). Thứ tự: nền (màu rồi ảnh theo imageBox) → elements theo thứ tự
  mảng (group vẽ children). Mỗi phần tử: `save; translate(cx,cy); rotate(rot); globalAlpha=opacity; translate(-w/2,-h/2)`.
- rect: clip hình chữ nhật; ảnh vẽ theo `imageBox` (toạ độ tương đối phần tử, có xoay), lật theo flipX/Y; stroke vẽ trong.
- shape: `Path2D(d)` scale `w/viewBox.w, h/viewBox.h`; cornerRounding chỉ áp với path chữ nhật 64×64 (roundRect); đổ màu hoặc
  clip + ảnh theo imageBox; stroke theo weight. Nhiều path vẽ lần lượt.
- line: nét thẳng từ start→end, weight, màu, marker bỏ qua (13 ca, ghi catalogue).
- text: bố cục dòng theo **run** (mỗi region = run có font riêng): tách từ, đo `measureText` với font đúng (weight/style/family,
  `letterSpacing` đặt qua `ctx.letterSpacing` nếu có, không thì cộng tay), gói dòng theo width; `\n` xuống dòng; căn
  start/center/end/justify (justify giãn khoảng trắng, dòng cuối không giãn); dòng cao `fontSize*lineHeight`, baseline =
  top dòng + fontSize*0.8*? → dùng `textBaseline='alphabetic'`, y = lineTop + (lineH - fontSize)/2 + fontSize*0.8 (hệ số
  0.8 ≈ ascent Alice/UTM Avo; chốt bằng so với PNG xuất từ Canva ở bước kiểm). Bullet: chấm tròn đường kính 0.3em cách 1.2em; numbered:
  "1." theo thứ tự đoạn. Chữ trong shape (`textContents`) căn giữa shape.
- Font: bảng `FONT_REFS` fontRef → `{family, fallback}`; nạp `document.fonts.load` trước khi vẽ. Alice/Jost/Great Vibes nhúng
  sẵn; Inter, Poppins, Meow Script lấy qua Google Fonts `<link>` (fallback sans/script); UTM Avo, Amoresa Aged từ `assets/fonts/` do
  người dùng cấp (đã khai từ giai đoạn 1). fontRef chưa rõ → fallback theo nhóm (script/sans/serif) ghi trong `FONT_REFS`.
- Phái sinh (`deriveSpec`): spec = `{tpl: 'uk:17', market, photos: {slotIdx: photoIdx}, texts: {elIdx: string}, logo, wa, waName}`.
  Ô `photo` vẽ ảnh người dùng cover-fit vào imageBox (zoom/pan riêng từng ô, dùng lại Photo.edited của studio.js); chưa gán → ô
  màu `paper` của thị trường mờ 50% có chữ "Ảnh n". `logo` → bản logo đã chọn, contain-fit trong khung. `wa` → `waText(...)`
  hoặc bỏ nếu rỗng. Chữ `price` → rỗng. Mọi thứ khác giữ nguyên.
- Thumbnail: `drawPage` ở S=240/1080 với ảnh người dùng (nếu có) → kho mẫu "sống".

### 5.3 Giao diện
- Nhóm mẫu mới **"Mẫu Canva"** đặt đầu, mặc định; chips: thị trường (đã có), series (từ catalogue), ô tìm chữ. Lưới thumbnail lazy.
- Trình sửa: xem trước (kéo để dời ảnh trong ô đang chọn), chips "Ô ảnh 1..n" + "Ảnh 1..m" để gán, zoom; danh sách ô chữ (textarea
  mỗi ô, giữ số dòng/kiểu), nút "Chữ gốc"; logo (nút chọn bản), WhatsApp (ô nhập đã có); nút: Tải JPG, Tải PPTX nhiều lớp, Gửi vào
  Canva, Áp dụng cả loạt ảnh. Blur/che mặt/thay vải vẫn dùng trên ảnh người dùng.
- Kho cũ (bộ sinh + 24 mẫu series) dồn vào nhóm "Mẫu tự do" phía sau.

### 5.4 PPTX nhiều lớp (`src/pptx.js`)
- Zip writer tự viết (store, CRC32). Slide 1080×1350 px = 10287000×12858750 EMU (9525 EMU/px). Mỗi phần tử theo thứ tự lớp:
  text → `p:sp` với `a:bodyPr wrap="square"`, run theo region (font family, size pt = px×0.75, bold/italic, màu, spacing),
  căn lề, lineSpacing %, bullet; rect ảnh/photo → `p:pic` với ảnh đã cắt theo imageBox (xuất PNG từ canvas, kích thước gấp 2);
  shape đơn giản (rect/roundRect/ellipse) → `p:sp prstGeom`; shape/path khác, line có marker, decor → rasterize PNG trong suốt
  đúng khung. Rotation `a:xfrm rot`, opacity qua `a:alpha` trên fill/ảnh. Nền → `p:bg`.
- Kiểm: file mở được bằng python-pptx/zip test trong Node (đọc lại XML), và nhập thử vào Canva bằng tay ở bước kiểm.

### 5.5 Gửi vào Canva (`worker/` Cloudflare Worker + `src/canva_push.js`)
- Worker: `GET /auth/start` (PKCE, state) → Canva OAuth; `GET /auth/callback` đổi code lấy token (client secret ở Worker secret),
  lưu refresh token vào KV theo cookie phiên; `POST /import` (multipart PPTX, title, folder_id?) → `POST /v1/imports` → poll
  `GET /v1/imports/{job}` → trả `{edit_url, design_id}`; `POST /move` (folder). CORS chỉ cho origin GitHub Pages.
- App: ô "Địa chỉ Worker" trong Cài đặt (localStorage); nút Gửi: chưa đăng nhập → mở `/auth/start` popup; rồi POST PPTX; hiện link.
- Người dùng phải tạo integration ở canva.dev (scopes `design:content:write design:meta:read asset:write folder:write`), deploy
  Worker (`wrangler deploy`, secrets `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`), dán URL vào app. Có README `worker/README.md`.

## 6. Ràng buộc
- Không framework/npm cho app; Worker là JS thuần (wrangler chỉ để deploy). Test Node `node --test`.
- Dữ liệu mẫu là bản sao dữ liệu Canva của Lotus; bitmap thư viện Canva nằm trong `assets/canva/` chỉ để vẽ mẫu Lotus (nêu rủi ro
  giấy phép nội dung Canva trong README; người dùng quyết định có commit thư mục này hay giữ riêng).
- Số WhatsApp/tên sale không bao giờ nằm trong dữ liệu mẫu (catalogue gắn `wa`, giá trị gốc bị xoá khi build).

## 7. Để lại cho người làm
- Hệ số baseline/ascent từng font và cách Canva đo chiều cao text box (chốt bằng so với PNG Canva xuất ra).
- Cách khớp picture trong PPTX với phần tử (vị trí/kích thước ± 2px, rồi theo thứ tự).
- Thứ tự ưu tiên các luật vai trò khi mâu thuẫn (logo thắng photo thắng decor).
