# Lotus Bot — điền mẫu vào trang trống của thiết kế Canva + hướng dẫn tại chỗ

Ngày: 2026-12-30. Thay thế luồng "Gửi vào Canva" cũ (OAuth từng sale + Worker nhập thành thiết kế mới).

## Ý định

Sale không phải cài gì, không đăng nhập gì trong app. Họ dán link thiết kế Canva của mình (đã bật "Bất kỳ ai có link →
Có thể chỉnh sửa"), bấm một nút; **Lotus Bot** (Worker Cloudflare chạy bằng một tài khoản Canva cố định của Lotus) tìm trang
trống đầu tiên trong thiết kế đó, điền mẫu đã phái sinh vào đúng trang ấy, rồi báo lại "đã điền vào trang N" kèm link mở.
Không bao giờ ghi đè hay chèn vào giữa trang có nội dung. Lotus Bot còn là linh vật trên web, có mục hướng dẫn giải thích
từng chỗ của app (sửa chữ thế nào, Canva làm sao, bật chia sẻ link ra sao…) không cần AI hay kết nối ngoài.

Quyết định của chủ dự án: "không muốn đẩy bất cứ cái gì cho user"; "link ai cũng edit được là hướng tối ưu"; đặt tên Worker
là Lotus Bot, có hình thù riêng như linh vật, cài sẵn chức năng hướng dẫn từng li từng tí.

## Mục tiêu / không làm / tối kỵ

- Mục tiêu: một ô dán link + một nút; kết quả đúng trang trống; thông báo rõ bằng tiếng Việt; hướng dẫn tại chỗ cho mọi mục.
- Không làm: không chỉnh sửa trang có sẵn; không tạo thiết kế mới trong tài khoản sale; không lưu file/ảnh trên Worker; không
  AI trong phần hướng dẫn; không yêu cầu sale đăng nhập Canva trong app.
- Tối kỵ: xoá hoặc đè một trang có nội dung (dù chỉ một chữ) → mọi lệnh xoá đều kiểm tra lại ngay trước khi xoá; nếu nghi ngờ thì
  không xoá, chỉ chèn và báo rõ.

## Ràng buộc

- Canva Connect API: *Get design pages* (`GET /v1/designs/{id}/pages`, preview, scope `design:content:read`) chỉ trả ảnh thu nhỏ,
  không có cờ "trống". *Merge API* (`POST /v1/merges`, preview, scope `design:content:write` + `design:meta:read`) chế độ
  `modify_existing_design` chèn/xoá/dời trang theo **số trang 1-based**; mặc định **một thao tác mỗi lệnh**. *Import API*
  (`POST /v1/imports`) tạo thiết kế mới từ PPTX. Chỉ thiết kế trang cố định (Instagram Post hợp lệ).
- Tài liệu Canva không khẳng định API ghi được vào thiết kế chia sẻ qua link → bước thử thật đầu tiên sau deploy là kiểm tra
  điều này trên một thiết kế thử; nếu Canva từ chối, app hiện lỗi `share_required` và hướng dẫn, không có đường vòng.
- App tĩnh trên GitHub Pages; Worker giữ secret. Worker chạy bằng *một* phiên Canva (quản trị đăng nhập một lần, KV
  `bot:session`), refresh token tự xoay.
- Không thêm dependency vào app. Worker được phép thêm `jpeg-js` và `upng-js` (giải mã ảnh thu nhỏ, bundle bằng wrangler).

## Các hướng đã cân nhắc

1. OAuth từng sale (đã làm): đúng tài khoản sale nhưng mỗi sale phải đăng nhập qua popup → chủ dự án bỏ.
2. **Tài khoản cố định + link chia sẻ sửa được (chọn):** sale chỉ bật chia sẻ một lần cho mỗi thiết kế rồi dán link. Rủi ro:
   phụ thuộc hai API preview và quyền ghi qua link chưa được tài liệu xác nhận.
3. Chỉ Tải PPTX rồi kéo vào Canva: không cần Worker nhưng sale tự thao tác hai bước và thiết kế mới tách rời dự án của họ.

## Thiết kế

### Worker `lotus-bot` (`worker/`)

Biến/secret: `CANVA_CLIENT_ID`, `CANVA_CLIENT_SECRET`, `ADMIN_KEY` (chuỗi bí mật để quản trị đăng nhập), `ALLOWED_ORIGIN`,
KV `SESSIONS`, tuỳ chọn `TEMP_FOLDER_ID` (thư mục Canva chứa thiết kế tạm).

| Đường | Việc |
|---|---|
| `GET /auth/start?key=<ADMIN_KEY>` | sai key → 403. Đúng → PKCE + state (cookie `oauth_state`) → Canva authorize, scope `design:content:read design:content:write design:meta:read folder:write`. |
| `GET /auth/callback` | đổi code lấy token, lưu KV `bot:session` (`{access_token, refresh_token, expires_at}`), trả HTML "Lotus Bot đã đăng nhập, đóng cửa sổ này". Không postMessage. |
| `GET /status` | `{ready: bool}`; CORS cho `ALLOWED_ORIGIN`. |
| `POST /fill` | multipart `file` (PPTX), `title`, `design_url`. Trả JSON (dưới). |

`POST /fill` thuật toán (hàm `fillDesign(deps, session, {designId, file, title})`, mọi lời gọi Canva qua `deps.fetch`, chờ qua `deps.sleep`):

1. `designId = parseDesignId(design_url)`: regex `/design\/(D[A-Za-z0-9_-]{10})\b/`; không khớp → `400 {error:'bad_link'}`.
2. Lấy toàn bộ trang: `GET /v1/designs/{id}/pages?offset=1&limit=200` lặp tới hết (tối đa 500). 403 → `403 {error:'share_required'}`;
   404 → `404 {error:'design_not_found'}`; 400 `page_not_found`/document type → `400 {error:'unsupported_design'}`.
3. Với từng trang theo thứ tự, tải `thumbnail.url`, `isBlank(bytes)` → trang trống đầu tiên `p` (dừng ở trang đầu tiên trống).
   `isBlank`: giải mã JPEG/PNG (jpeg-js / upng-js); lấy màu trung vị; trống khi ≥ 99 % điểm ảnh lệch ≤ 14/255 ở cả ba kênh so với
   màu trung vị. Không giải mã được → coi là **có nội dung** (an toàn).
4. Nhập PPTX: `POST /v1/imports` (như cũ) → thiết kế tạm `T` (1 trang). Thất bại → `502 {error:'canva_failed', detail}`.
5. Chèn: `POST /v1/merges {type:'modify_existing_design', design_id, operations:[{type:'insert_pages', source:{type:'design', design_id:T}, after_page_number: p-1}]}`
   (không có trang trống: bỏ `after_page_number` → chèn cuối). Poll `GET /v1/merges/{job}` tới `success`/`failed` (≤ 40 × 1,5 s).
6. Nếu có `p`: lấy lại danh sách trang, kiểm tra trang `p+1` vẫn trống (`isBlank` lần nữa) và tổng số trang = cũ + 1 → mới
   `delete_pages [p+1]`. Kiểm tra không đạt → **không xoá**, kết quả `kept_blank: true`.
7. Dọn: nếu có `TEMP_FOLDER_ID` → `POST /v1/folders/move {to_folder_id, item_id: T}` (lỗi bỏ qua).
8. Trả `200 {ok:true, design_id, page_number: p (hoặc tổng trang mới khi chèn cuối), appended: bool, kept_blank: bool, title: tên thiết kế nếu lấy được, edit_url: 'https://www.canva.com/design/<id>/edit'}`.

Lỗi chung: không có `bot:session` → `503 {error:'bot_not_ready'}`; `/fill` không có file → `400 {error:'no_file'}`; Canva 402/429 →
`502 {error:'canva_busy'}`. Tất cả lỗi đều có `detail` ngắn để app hiển thị.

### App

- `src/brand.js`: hằng `LOTUS_BOT_URL` (địa chỉ Worker, ghi cứng lúc build; rỗng → ẩn mọi nút gọi Worker, chỉ còn Tải PPTX và hướng dẫn).
  Không còn ô "địa chỉ Worker", không còn `PREF.canvaWorker`, `PREF.canvaSid`, `onCanvaAuthMessage`, popup đăng nhập.
- `src/lotus_bot.js` (thay `src/canva_push.js`): `parseDesignId(url)`, `fillViaBot(blob, title, designUrl, {fetch})` → JSON Worker hoặc
  `Error` có `code`; `lotusBotFillBox(s, page, out)`: ô "Link thiết kế Canva của bạn" (nhớ `PREF.canvaLink`), nút
  "🪷 Nhờ Lotus Bot điền vào Canva", nút "?" mở hướng dẫn `canva-fill`. Kết quả: linh vật + câu "Đã điền vào **trang N** của
  *Tên*" (hoặc "thêm vào cuối, trang N"; hoặc "đã chèn trước trang N, trang trống giữ nguyên") + nút "Mở trong Canva ↗".
  Lỗi theo `code`: `share_required` → hướng dẫn bật chia sẻ (3 bước) + nút "?"; `bad_link` → ví dụ link đúng; `bot_not_ready` →
  "Lotus Bot chưa được quản trị đăng nhập Canva"; khác → `detail`.
- `src/bot.js` — linh vật + hướng dẫn: `botSvg(size)` (SVG hoa sen có mắt, màu `#D3215C`/`#FDFAF0`/`#011E46`, không ảnh ngoài),
  `BOT_HELP` = `{topic: {title, steps: [string]}}`, `helpButton(topic)` = nút tròn "?" có `aria-label` "Lotus Bot giải thích: <title>",
  `botPanel(topic?)` = hộp nổi góc phải dưới có linh vật, ô tìm, danh sách chủ đề, nội dung từng bước; `botFab()` = nút nổi
  "🪷 Hỏi Lotus Bot" luôn hiện. Chủ đề bắt buộc: `photos` (chọn ảnh), `market` (US/UK), `whatsapp`, `templates` (nhóm mẫu),
  `canva-gallery` (kho mẫu Canva), `editor-photo` (ô ảnh, kéo, phóng), `editor-text` (sửa chữ), `logo`, `cover` (che mặt bé),
  `export` (tải ảnh), `pptx` (tải PPTX, kéo vào Canva), `canva-fill` (dán link, Lotus Bot điền), `share-link` (bật "ai có link đều
  sửa được"), `video` (studio video). Mỗi chủ đề 3–7 bước, mỗi bước một câu, tiếng Việt, không thuật ngữ kỹ thuật.
- **Tính cách** (quyết định của chủ dự án: "vui tươi, vui vẻ và cà khịa"): Lotus Bot nói giọng bạn bè, hay trêu nhẹ một câu
  rồi mới chỉ cách đúng (ví dụ dán nhầm link: "Link này mà là Canva thì tôi là hoa hồng. Thử lại: mở thiết kế trong Canva, bấm
  Chia sẻ, Sao chép liên kết nhé."). Cà khịa luôn ở mức dễ thương, nhắm vào tình huống, **không bao giờ** chê sale, khách hay
  sản phẩm; không chửi, không nhắc giá. Linh vật có biểu cảm theo ngữ cảnh: `botSvg(size, mood)` với `mood` ∈ `happy` (mặc định),
  `wink` (khi thành công), `tease` (khi báo lỗi/trêu), `think` (đang làm). Mỗi câu thông báo có một dòng của Lotus Bot
  (`botSay(mood, text)`), và `BOT_HELP` mỗi chủ đề có thêm `quip`: câu mở đầu trêu nhẹ trước các bước.
- Nút "?" đặt cạnh tiêu đề từng mục: bước 1 chọn ảnh, thị trường, WhatsApp, bước 2 chọn mẫu, các hộp trong trình sửa (Ảnh, Chữ,
  Logo, Che mặt), nút Tải ảnh/PPTX/Lotus Bot. Linh vật nhỏ ở góc header cạnh chữ "Studio".

### Thứ tự nạp (build.py)

`canva_push.js` → `lotus_bot.js` giữ marker `/*__CANVA_PUSH__*/`; thêm `bot.js` trước `canva_ui.js` (marker `/*__BOT__*/`).

## Để lại cho người làm

Lời văn hướng dẫn; dáng linh vật; cách bố trí hộp nổi (CSS trong `src/index.html`); ngưỡng `isBlank` có thể chỉnh sau khi thử thật.
