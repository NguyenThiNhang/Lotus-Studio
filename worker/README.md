# Lotus Bot (Worker) — điền mẫu vào trang trống trong Canva của sale

App Lotus Studio chạy tĩnh trên GitHub Pages nên không giữ được bí mật của Canva và không nên bắt sale đăng nhập gì. Worker này
(Cloudflare Workers, miễn phí) chạy bằng **một tài khoản Canva cố định của Lotus** (quản trị đăng nhập một lần). Sale chỉ dán link
thiết kế Canva của mình (đã bật chia sẻ *Bất kỳ ai có liên kết → Có thể chỉnh sửa*), Worker nhập PPTX nhiều lớp của app thành thiết
kế tạm, chèn trang đó vào **trang trống đầu tiên** của thiết kế sale (Canva Merge API), rồi báo lại số trang.

**Không bao giờ ghi đè hay xoá trang.** Cách nhận diện trang trống: tải ảnh thu nhỏ từng trang (Get design pages), giải mã
(`jpeg-js` / `upng-js`), trang trống khi ≥ 99 % điểm ảnh gần một màu; không giải mã / không tải được → coi là có nội dung. Ảnh thu nhỏ
không chứng minh được một trang thật sự trống (logo nhỏ, một dòng chữ nhạt vẫn lọt ngưỡng), nên Worker **chỉ chèn** trang mới vào ngay
trước trang trống đầu tiên và **không bao giờ xoá** trang nào: trang trống cũ nằm ngay sau trang vừa điền (`kept_blank: true`), sale
xoá tay nếu muốn. Worker kiểm tra `page_count` Canva trả về đúng bằng cũ + 1, lệch thì báo `insert_unverified`. Chỉ quét tối đa
`MAX_SCAN` trang (mặc định 40, vì mỗi trang là một subrequest + giải mã ảnh); quá đó mà chưa thấy trang trống → chèn vào cuối.

**Bảo vệ:** `/fill` không có đăng nhập phía sale (đó là mục đích), nên ai biết URL Worker đều gọi được. Vì vậy: (1) **dùng một tài
khoản Canva riêng cho bot, không chứa gì quan trọng**, chỉ được mời vào các thiết kế sale chia sẻ; (2) `BLOCKED_DESIGNS` liệt kê id
các thiết kế mẫu gốc của Lotus, bot từ chối điền vào đó (`403 design_blocked`); (3) `RATE_LIMIT` số lần mỗi IP mỗi giờ (mặc định 30,
`429 too_many`); (4) CORS chỉ mở cho `ALLOWED_ORIGIN`. Gói Workers Free cho 50 subrequest và 10 ms CPU mỗi yêu cầu: với thiết kế
nhiều trang có nội dung hoặc thumbnail lớn, nên dùng gói Workers Paid (5 USD/tháng) hoặc hạ `MAX_SCAN`.

## Cài một lần (quản trị)

1. **Tạo integration Canva** tại https://www.canva.com/developers/integrations → *Create an integration*.
   - Scopes: `design:content:read`, `design:content:write`, `design:meta:read`, `folder:write`.
   - Redirect URL: `https://lotus-bot.<tài-khoản>.workers.dev/auth/callback` (điền sau khi deploy xong bước 3).
   - Ghi lại *Client ID*, tạo *Client secret*. Merge API và Get design pages đang ở giai đoạn preview của Canva; nếu bị từ chối
     `permission_denied` dù link đã mở sửa, xin Canva bật preview cho integration.
2. **Cài wrangler** (Node 18+): `npm i -g wrangler` rồi `wrangler login`.
3. **Deploy** trong thư mục `worker/`:
   ```powershell
   npm install
   ```
   ```powershell
   wrangler kv namespace create SESSIONS
   ```
   dán `id` vào `wrangler.jsonc` (mục `kv_namespaces`); sửa `ALLOWED_ORIGIN` nếu app không ở `https://nguyenthinhang.github.io`;
   `TEMP_FOLDER_ID` (tuỳ chọn) là id thư mục Canva để dọn các thiết kế tạm; `BLOCKED_DESIGNS` là id các mẫu gốc (cách nhau dấu phẩy);
   `RATE_LIMIT`, `MAX_SCAN` như trên. Rồi:
   ```powershell
   wrangler secret put CANVA_CLIENT_ID
   ```
   ```powershell
   wrangler secret put CANVA_CLIENT_SECRET
   ```
   ```powershell
   wrangler secret put ADMIN_KEY
   ```
   (`ADMIN_KEY` là một chuỗi bí mật dài tự đặt, chỉ quản trị biết) và
   ```powershell
   wrangler deploy
   ```
   Lấy URL Worker (dạng `https://lotus-bot.<tài-khoản>.workers.dev`), quay lại bước 1 điền Redirect URL.
4. **Đăng nhập tài khoản Lotus cho bot**: mở `https://lotus-bot.<tài-khoản>.workers.dev/auth/start?key=<ADMIN_KEY>` trong trình duyệt
   đang đăng nhập tài khoản Canva **riêng của bot**, chấp nhận. Trang báo "Lotus Bot đã đăng nhập Canva". Token tự làm mới (và làm mới
   trước khi điền nếu còn dưới 10 phút); `GET /status` phải trả `{"ready":true}`. Key nằm trong URL nên chỉ mở trên máy quản trị và
   xoá khỏi lịch sử trình duyệt sau đó.
5. Ghi URL Worker vào `LOTUS_BOT_URL` trong `src/brand.js`, chạy `py build.py`, đẩy lên GitHub Pages. Rỗng thì app ẩn nút gọi bot.

## Thử thật trước khi dùng (nên làm)

Tạo một thiết kế Canva mới 2 trang, trang 1 có chữ, trang 2 để trống; bật chia sẻ *Có thể chỉnh sửa*; trong app mở một mẫu Canva,
dán link, bấm **Nhờ Lotus Bot điền vào Canva**. Kết quả đúng: báo "điền vào trang 2", thiết kế thành 3 trang (trang 2 là mẫu, trang 3 là
trang trống cũ), trang 1 nguyên vẹn.
Nếu báo `share_required` dù đã bật chia sẻ, Canva chưa cho ghi qua link chia sẻ với tài khoản bot: thêm tài khoản bot làm thành viên
(Chia sẻ → mời email) rồi thử lại.

## Các đường

| Đường | Việc |
|---|---|
| `GET /auth/start?key=<ADMIN_KEY>` | chỉ quản trị: PKCE + state (cookie `oauth_state`), chuyển sang Canva đăng nhập tài khoản bot |
| `GET /auth/callback` | kiểm tra state + cookie, đổi code lấy token, lưu KV `bot:session` |
| `GET /status` | `{ready: true/false}` |
| `POST /fill` (multipart `file`, `title`, `design_url`) | tìm trang trống → import → merge insert → kiểm tra `page_count`; trả `{ok, design_id, page_number, appended, kept_blank, title, page_count}` (app tự dựng link mở từ id) |

Mã lỗi `/fill`: `400 bad_link / no_file / unsupported_design`, `403 share_required / design_blocked`, `404 design_not_found`,
`429 too_many`, `503 bot_not_ready`, `502 canva_busy / canva_failed / insert_unverified` (kèm `detail`). CORS chỉ mở cho `ALLOWED_ORIGIN`. Test: `node --test worker/test/`.
