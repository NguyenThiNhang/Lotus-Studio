# Lotus Canva Worker — cầu nối "Gửi vào Canva"

App Lotus Studio chạy tĩnh trên GitHub Pages nên không giữ được bí mật (client secret) của Canva. Worker này (Cloudflare
Workers, miễn phí) giữ secret, lo đăng nhập Canva (OAuth + PKCE) cho từng sale và gọi Canva Connect API
`POST /v1/imports` để biến file PPTX nhiều lớp của app thành thiết kế sửa được trong Canva của sale.

## Cài một lần (quản trị)

1. **Tạo integration Canva** tại https://www.canva.com/developers/integrations → *Create an integration* (Public, hoặc
   Private nếu chỉ dùng trong team).
   - Scopes bật: `design:content:write`, `design:meta:read`, `folder:write`.
   - Redirect URL: `https://<tên-worker>.<tài-khoản>.workers.dev/auth/callback` (điền sau khi deploy xong bước 3).
   - Ghi lại *Client ID* và tạo *Client secret* (bắt đầu bằng `cnvca`).
2. **Cài wrangler** (cần Node 18+): `npm i -g wrangler` rồi `wrangler login`.
3. **Deploy** trong thư mục `worker/`:
   ```powershell
   wrangler kv namespace create SESSIONS
   ```
   dán `id` nhận được vào `wrangler.jsonc` (mục `kv_namespaces`), sửa `ALLOWED_ORIGIN` nếu app không ở
   `https://nguyenthinhang.github.io`, rồi:
   ```powershell
   wrangler secret put CANVA_CLIENT_ID
   ```
   ```powershell
   wrangler secret put CANVA_CLIENT_SECRET
   ```
   ```powershell
   wrangler deploy
   ```
   Lấy URL Worker in ra (dạng `https://lotus-canva.<tài-khoản>.workers.dev`), quay lại bước 1 điền Redirect URL.
4. Trong app, mở một mẫu Canva → mục **Cài đặt "Gửi vào Canva"** → dán URL Worker. App nhớ trên máy đó.

## Sale dùng

Bấm **☁ Gửi vào Canva**. Lần đầu hiện cửa sổ đăng nhập Canva (tài khoản Canva của sale); xong cửa sổ tự đóng và báo về app
(`postMessage`), bấm lại là gửi. Thiết kế xuất hiện trong *Dự án* của sale, app đưa link mở thẳng. Phiên giữ 30 ngày trên Worker (KV),
token làm mới tự động. App gửi mã phiên bằng header `Authorization: Bearer`, không dựa vào cookie bên thứ ba (Firefox/Safari chặn).

## Các đường

| Đường | Việc |
|---|---|
| `GET /auth/start?origin=<origin app>` | sinh PKCE + state (ghim vào cookie `oauth_state` chống login-CSRF), chuyển sang Canva đăng nhập |
| `GET /auth/callback` | kiểm tra state + cookie, đổi code lấy token, trả `sid` cho app qua `postMessage` (và cookie `sid` dự phòng) |
| `POST /import` (multipart `file`, `title`, `folder_id?`) | gọi Canva `POST /v1/imports`, chờ job, trả `{edit_url, design_id}`; chưa đăng nhập → `401 {auth_url}` |
| `GET /me` | kiểm tra phiên |
| `POST /logout` | xoá phiên |

CORS chỉ mở cho `ALLOWED_ORIGIN` (nhiều origin cách nhau bằng dấu phẩy). Test: `node --test worker/test/`.
