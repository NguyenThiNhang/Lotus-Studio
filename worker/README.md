# Lotus Bot (Worker) — điền mẫu vào trang trống trong Canva của sale

App Lotus Studio chạy tĩnh trên GitHub Pages nên không giữ được bí mật của Canva. Worker này (Cloudflare Workers, miễn phí) là
"tay chân" của Lotus Bot: **mỗi sale đăng nhập Canva một lần** trong app (cửa sổ nhỏ của Canva, OAuth PKCE), Worker giữ phiên của
từng người trong KV (30 ngày, refresh token xoay) và làm việc **nhân danh chính sale** trên thiết kế của họ: nhập PPTX nhiều lớp của
app thành thiết kế tạm, chèn trang đó vào **trang trống đầu tiên** của thiết kế sale (Canva Merge API), rồi báo lại số trang.
Lý do không dùng một tài khoản bot cố định: Canva Connect API chỉ nhận mã thiết kế 11 ký tự, không nhận đoạn mã bí mật của link
chia sẻ, nên tài khoản khác bị "Not allowed to access design" kể cả khi sale đã bật "bất kỳ ai có link → có thể chỉnh sửa"
(đã thử thật 30/12/2026).

**Không bao giờ ghi đè hay xoá trang.** Cách nhận diện trang trống: tải ảnh thu nhỏ từng trang (Get design pages), giải mã
(`jpeg-js` / `upng-js`), trang trống khi ≥ 99 % điểm ảnh gần một màu; không giải mã / không tải được → coi là có nội dung. Ảnh thu nhỏ
không chứng minh được một trang thật sự trống (logo nhỏ, một dòng chữ nhạt vẫn lọt ngưỡng), nên Worker **chỉ chèn** trang mới vào ngay
trước trang trống đầu tiên và **không bao giờ xoá** trang nào: trang trống cũ nằm ngay sau trang vừa điền (`kept_blank: true`), sale
xoá tay nếu muốn. Worker kiểm tra `page_count` Canva trả về đúng bằng cũ + 1, lệch thì báo `insert_unverified`. Chỉ quét tối đa
`MAX_SCAN` trang (mặc định 40, vì mỗi trang là một subrequest + giải mã ảnh); quá đó mà chưa thấy trang trống → chèn vào cuối.

**Bảo vệ:** (1) `/fill` chỉ chạy với phiên của sale đang gọi (`Authorization: Bearer <sid>`; không phiên → `401 login`), nên Worker
không bao giờ chạm vào Canva của ai khác; (2) sid chỉ về app qua `postMessage` tới đúng origin trong `ALLOWED_ORIGIN` hoặc qua
`POST /auth/claim` với nonce app sinh ra (Worker chỉ giữ sha256, một lần, 5 phút); trạng thái PKCE nằm trong cookie `oauth_state`
ký HMAC bằng client secret (chặn login-CSRF, không ghi KV nên `/auth/start` gọi bừa không tốn quota KV); (3) `BLOCKED_DESIGNS` liệt kê id các mẫu gốc của Lotus, bot từ chối điền vào đó
(`403 design_blocked`); (4) `RATE_LIMIT` số lần mỗi IP mỗi giờ (mặc định 30, `429 too_many`); (5) CORS chỉ mở cho `ALLOWED_ORIGIN`.
Thiết kế tạm từ PPTX nằm trong "Dự án" Canva của chính sale, sale xoá tay nếu muốn. Gói Workers Free cho 50 subrequest và 10 ms CPU mỗi yêu cầu: với thiết kế
nhiều trang có nội dung hoặc thumbnail lớn, nên dùng gói Workers Paid (5 USD/tháng) hoặc hạ `MAX_SCAN`.

## Phiên chung của xưởng (31/12/2026)

`POST /auth/share` (Bearer sid riêng của người gọi + header `x-lotus-admin` = secret `LOTUS_ADMIN_CODE`) chép phiên đó sang `sess:shared`;
`POST /auth/unshare` xoá. `/status` trả `{ready, shared, own}`. `/fill` thử phiên riêng (nếu có sid) rồi phiên chung; bị 403/404 trên thiết kế
ở phiên này thì thử phiên kia; kết quả có `via: 'own' | 'shared'`. Nghĩa là: tài khoản Canva của xưởng tạo file và chia sẻ link cho sale,
sale không cần đăng nhập, chỉ dán link. Ai có mã quản trị mới chia sẻ/đóng được phiên chung; ai đến được app (đúng `ALLOWED_ORIGIN`) thì
điền được vào file của tài khoản xưởng, nên vẫn giữ `RATE_LIMIT`, `BLOCKED_DESIGNS` và quy tắc không xoá/ghi đè trang. Đặt mã:
```powershell
npx.cmd wrangler secret put LOTUS_ADMIN_CODE
```

## Cài một lần (quản trị)

1. **Tạo integration Canva** tại https://www.canva.com/developers/integrations → *Create an integration*.
   - Scopes: `design:content:read`, `design:content:write`, `design:meta:read`.
   - Redirect URL: `https://lotus-bot.<tài-khoản>.workers.dev/auth/callback` (điền sau khi deploy xong bước 3).
   - Ghi lại *Client ID*, tạo *Client secret*. Merge API và Get design pages đang ở giai đoạn preview của Canva; nếu bị
     `permission_denied` trên thiết kế của chính sale, xin Canva bật preview cho integration.
2. **Cài wrangler** (Node 18+): `npm i -g wrangler` rồi `wrangler login`.
3. **Deploy** trong thư mục `worker/`:
   ```powershell
   npm install
   ```
   ```powershell
   wrangler kv namespace create SESSIONS
   ```
   dán `id` vào `wrangler.jsonc` (mục `kv_namespaces`); sửa `ALLOWED_ORIGIN` nếu app không ở `https://nguyenthinhang.github.io`;
   `BLOCKED_DESIGNS` là id các mẫu gốc (cách nhau dấu phẩy); `RATE_LIMIT`, `MAX_SCAN` như trên. Rồi:
   ```powershell
   wrangler secret put CANVA_CLIENT_ID
   ```
   ```powershell
   wrangler secret put CANVA_CLIENT_SECRET
   ```
   ```powershell
   wrangler deploy
   ```
   Lấy URL Worker (dạng `https://lotus-bot.<tài-khoản>.workers.dev`), quay lại bước 1 điền Redirect URL.
4. Không cần quản trị đăng nhập gì: mỗi sale tự bấm **Đăng nhập Canva** trong app. Token của từng người tự làm mới (và làm mới
   trước khi điền nếu còn dưới 10 phút).
5. Ghi URL Worker vào `LOTUS_BOT_URL` trong `src/brand.js`, chạy `py build.py`, đẩy lên GitHub Pages. Rỗng thì app ẩn nút gọi bot.

## Thử thật trước khi dùng (nên làm)

Tạo một thiết kế Canva mới 2 trang, trang 1 có chữ, trang 2 để trống; trong app mở một mẫu Canva, bấm **Đăng nhập Canva** (đúng tài
khoản vừa tạo thiết kế), dán link, bấm **Nhờ Lotus Bot điền vào Canva**. Kết quả đúng: báo "điền vào trang 2", thiết kế thành 3 trang (trang 2 là mẫu, trang 3 là
trang trống cũ), trang 1 nguyên vẹn.
Nếu báo `share_required`, thiết kế không thuộc tài khoản vừa đăng nhập: Đăng xuất rồi đăng nhập đúng tài khoản.

## Các đường

| Đường | Việc |
|---|---|
| `GET /auth/start?origin=<app>&nonce=<N>` | PKCE + state trong cookie `oauth_state` ký HMAC (origin lạ → 400), chuyển sang Canva để sale đăng nhập |
| `GET /auth/callback` | kiểm tra state khớp cookie, đổi code lấy token, lưu KV `sess:<sid>` (30 ngày) + `claim:<sha256(N)>` (5 phút), `postMessage({lotusBotSid})` về origin app rồi tự đóng; `?error=` → trang "đã huỷ" tự đóng |
| `POST /auth/claim` `{nonce}` | app lấy sid khi popup mất opener / bị chặn (mở link ở tab mới vẫn xong); trả một lần |
| `GET /status` | `{ready: true}` hoặc `{ready: false, auth_url}` theo `Authorization: Bearer <sid>` |
| `POST /logout` | xoá phiên của sid đang gọi, thu hồi refresh token ở Canva (best effort) |
| `POST /fill` (multipart `file`, `title`, `design_url`) | tìm trang trống → import → merge insert → kiểm tra `page_count`; trả `{ok, design_id, page_number, appended, kept_blank, title, page_count}` (app tự dựng link mở từ id) |

Mã lỗi `/fill`: `400 bad_link / no_file / unsupported_design`, `403 share_required / design_blocked`, `404 design_not_found`,
`429 too_many`, `401 login` (kèm `auth_url`; chỉ khi Canva từ chối refresh token), `503 canva_busy` (Canva lỗi tạm khi làm mới, sale KHÔNG bị đăng xuất), `502 canva_busy / canva_failed / insert_unverified` (kèm `detail`). CORS chỉ mở cho `ALLOWED_ORIGIN`. Test: `node --test worker/test/`.
