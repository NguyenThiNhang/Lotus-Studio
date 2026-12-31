# Lotus Bot — phần lõi: kiến thức, chat nhẹ, trí nhớ, backend (bản thiết kế chờ duyệt)

Ngày 2026-12-30. Nối tiếp `2026-12-30-lotus-bot-design.md` (điền trang trống, linh vật, hướng dẫn) đã lên `main`.
Yêu cầu của chủ dự án: "kho trí nhớ và kiến thức phải đồ sộ, chat nhẹ để hỏi hay giao việc lặt vặt, tính năng lõi và backend tốt,
nghiên cứu và tối đa hoá mạnh nhất có thể". Ràng buộc giữ nguyên: **không AI/LLM, không bắt sale cài hay đăng nhập gì, không giá,
không chê người/sản phẩm**, app vẫn chạy tĩnh trên GitHub Pages; Worker Cloudflare là tuỳ chọn, thiếu Worker app vẫn dùng được.

## 1. Mục tiêu / không mục tiêu

- Mục tiêu: sale gõ tiếng Việt (có hoặc không dấu) vào ô chat của Lotus Bot và nhận được (a) câu trả lời đúng từ kho kiến thức
  hàng trăm mục, (b) việc lặt vặt được làm ngay trong app ("tải 5 ảnh UK mẫu Q&A", "đổi sang US", "mở mục chữ", "điền vào Canva"),
  (c) bot nhớ sale đã làm gì, đã được giải thích gì, nhắc việc theo lịch đăng bài.
- Không mục tiêu: hiểu ngôn ngữ tự do kiểu trợ lý AI; trả lời ngoài phạm vi app/quy trình Lotus; lưu số điện thoại hay dữ liệu khách.
- Phản mục tiêu (hỏng dù chạy được): bot đoán sai rồi tự làm việc phá hoại (xoá, ghi đè) mà không hỏi; bot nói câu chê bai; sale phải
  cài app/đăng nhập để dùng tính năng cơ bản.

## 2. Khảo sát (tóm tắt, chi tiết có link trong phần 9)

- **Chat không AI**: mọi engine chatbot (RiveScript 630 KB, nlp.js không có tiếng Việt, compromise/wink/natural chỉ tiếng Anh) đều
  vô dụng với tiếng Việt không dấu; tiếng Việt tách âm tiết bằng dấu cách nên đây là **bài toán tìm kiếm + bảng ý định**, không phải NLU.
  Chọn: bộ chuẩn hoá tự viết (~3 KB) + **MiniSearch** (MIT, ~7 KB gz, fuzzy/prefix/boost, `processTerm` tuỳ biến) cho kho kiến thức.
- **Mascot mã nguồn mở**: live2d-widget (bảng thông điệp theo selector/giờ/mùa/idle, ưu tiên + cooldown), Duolingo widget (nét mặt
  xuống dần khi việc trong ngày chưa xong), driver.js (MIT, spotlight + tour từng bước), Shepherd (bước tự qua khi người dùng thật sự
  bấm — mượn ý, không nhúng vì AGPL), Clippy.js (hàng đợi hành động play/moveTo/speak), Tamago (ngủ đêm, tiến hoá), oneko (đuổi theo
  chuột lúc rảnh), WCAG 2.2.2 (nút tạm dừng/ẩn chuyển động).
- **Backend**: Workers Free 100k req/ngày, 10 ms CPU, **KV chỉ 1.000 ghi/ngày** (không dùng để đếm), **D1** 100k dòng ghi/ngày
  (trí nhớ từng sale), **Analytics Engine** 100k điểm/ngày (đếm sự kiện), Durable Objects có trên Free (SQLite), Cron ≤ 5, Rate
  Limiting binding GA, Turnstile miễn phí. Nhắc việc không cài gì: chỉ **Telegram Bot** (sale bấm Start một lần) hoặc Web Push
  (iOS phải thêm vào màn hình chính); MailChannels free đã dừng.

## 3. Ba cách tiếp cận

| | A. Chỉ trong trang | B. Trang + Worker mỏng (đề xuất) | C. Nền tảng đầy đủ |
|---|---|---|---|
| Kho kiến thức | kb/*.md → kb.json + chỉ mục MiniSearch nhúng | như A + lớp "sửa nóng" FAQ trong KV | như B + trang quản trị sau Cloudflare Access |
| Chat/lệnh | bảng ý định JSON + slot regex + MiniSearch | như A | như A |
| Trí nhớ | IndexedDB trên máy | IndexedDB + D1 theo device_id (đồng bộ nhiều máy, xuất/xoá) | như B + đăng nhập Access |
| Nhắc việc | chỉ khi mở app | Cron → Telegram (ghép mã một lần) | + Web Push, email chủ |
| Thống kê đội | không | Analytics Engine + bảng tuần trong KV | + dashboard |
| Chi phí | 0 | 0 (Free) hoặc 5 USD/tháng nếu `/fill` nặng | 5 USD/tháng + Access |
| Rủi ro | mất trí nhớ khi đổi máy | device_id là định danh giả danh → cần dòng thông báo + xuất/xoá | phức tạp, sale phải đăng nhập (trái ràng buộc) |

Đề xuất **B**: đi xa nhất mà vẫn không bắt sale cài/đăng nhập; mọi phần Worker đều "có thì hơn", thiếu thì app vẫn chạy bằng kho
kiến thức nhúng và trí nhớ máy. C bị loại vì bắt đăng nhập. A là B bỏ Worker, nên B bao gồm A theo từng pha.

## 4. Kiến trúc B

```
GitHub Pages (tĩnh)                                  Cloudflare Worker lotus-bot (có sẵn)
├─ src/bot.js        linh vật, hướng dẫn (đã có)      ├─ /status  + kbVersion, kế hoạch hôm nay
├─ src/bot_chat.js   ô chat, bảng ý định, slot, FSM   ├─ /fill    (đã có) + Rate Limiting + hạn mức/thiết bị
├─ src/bot_kb.js     MiniSearch, chuẩn hoá tiếng Việt ├─ /me      GET/PUT/DELETE/export theo X-Device-Id (D1)
├─ src/bot_memory.js IndexedDB (idb-keyval 0,6 KB)    ├─ /events  sendBeacon → Analytics Engine
├─ src/bot_actions.js sổ hành động (registry)         ├─ /feedback hữu ích/không (D1)
├─ src/bot_tour.js   spotlight + tour (driver.js MIT) ├─ /pair    mã ghép Telegram
├─ kb/*.md → tools/build_kb.py → kb.json + index      └─ scheduled() cron: nhắc Telegram, kế hoạch → KV
└─ tpl/ (đã có)
```

## 5. Kho kiến thức (đồ sộ nhưng bảo trì được)

- Nguồn: `kb/<chủ-đề>/<id>.md` với front-matter `id, title, tags[], aliases[] (cách gõ khác, không dấu, lóng), related[], action?`
  và thân Markdown (các bước, lưu ý). Mục tiêu đợt đầu **≥ 300 mục**: toàn bộ 14 chủ đề hướng dẫn hiện có tách nhỏ; từng nút/ô của
  app ("nút này làm gì"); quy trình Lotus (series bài, lịch đăng, kích cỡ ảnh, cách chụp, quy tắc US/UK, WhatsApp, che mặt); Canva
  (chia sẻ link, nhập PPTX, font, lỗi thường gặp); lỗi/thông báo của app và của Lotus Bot (mọi mã lỗi `/fill`); câu hỏi "tại sao".
  Nội dung lấy từ BRAND.md, README, spec, bảng lịch nội dung Google Sheet đã đọc, và câu hỏi thật ghi lại từ log (mục không khớp).
- Build: `tools/build_kb.py` kiểm tra schema (id duy nhất, ≥ 2 aliases, không có từ cấm: giá/$/USD/GBP, từ miệt thị) → `kb/kb.json`
  (+ hash phiên bản). Chỉ mục MiniSearch dựng lúc nạp (vài trăm mục < 20 ms), tải lười khi mở chat lần đầu.
- Tìm: `norm()` = NFC→NFD, bỏ dấu `[\u0300-\u036f]`, `đ→d`, gộp khoảng trắng, sửa telex sót (`dd→đ`, `aa→â`, `ow→ơ`…), áp **giống
  nhau** lúc lập chỉ mục và lúc hỏi; trường `title×3, aliases×2, tags, body`; `prefix:true, fuzzy:0.2`; AND rồi OR; cách biệt điểm rõ →
  trả 1, không → "Ý bạn là…?" 3 lựa chọn. Bigram âm tiết trong aliases để khớp cụm. Danh sách stopword ngắn tự chọn (không dùng list
  đầy đủ vì sẽ xoá "mở", "bật").
- Phản hồi: nút "Hữu ích / Chưa đúng" → `/feedback`; Cron tuần tổng hợp 10 câu kém nhất vào KV để quản trị sửa qua PR. Lớp "sửa nóng"
  `kb-overrides.json` trong KV hợp nhất lúc chạy (có thì dùng, không có thì thôi).

## 6. Chat nhẹ và giao việc

- Ô chat trong hộp Lotus Bot (và phím tắt `/`): gõ → **bộ định tuyến lệnh trước**, không khớp → tìm kho kiến thức → không có → ghi
  log câu hỏi (chuẩn hoá, không kèm dữ liệu cá nhân) và trả lời "chưa biết, đã ghi lại để học thêm" kèm 3 chủ đề gần nhất.
- Bảng ý định `src/bot_intents.json`: `{id, examples[], patterns[], slots{n, market, series, template, section, toggle}, required[],
  confirm, action, help}`. Điểm = khớp mẫu + độ phủ slot; thiếu slot bắt buộc → hỏi đúng một câu với chip chọn (FSM một bước, hết hạn
  30 s). Đợt đầu **≥ 40 ý định**, ví dụ: đổi thị trường, đổi khổ, đổi mùa, mở nhóm mẫu/series, tìm mẫu có chữ X, mẫu ngẫu nhiên, mở
  mục (ảnh/chữ/logo/che mặt/màu), bật/tắt WhatsApp, đặt số/tên, chọn bản logo, thêm miếng che, tải ảnh này, áp cho cả N ảnh, tải PPTX,
  điền vào Canva (link đã nhớ), bật chia sẻ link (mở hướng dẫn), xem phím tắt, kế hoạch hôm nay, tôi đã làm gì hôm nay, nhắc tôi lúc
  X, tạm dừng chuyển động, xuất/xoá dữ liệu của tôi.
- `src/bot_actions.js`: sổ hành động `{id, run(args), undo?, destructive}` gọi vào hàm app có sẵn (`setMarket`, `PS.format`, `PS.cat`,
  `CV.series/q`, `exportMany`, `pptxForSpec`, `lotusBotFillBox`, `randomCanva`…). Hành động phá hoại hoặc hàng loạt > 12 ảnh →
  xác nhận Có/Không (tự huỷ 15 s); hành động thường → làm ngay + toast "Hoàn tác". Cùng sổ này dùng cho **bảng lệnh nhanh** (Ctrl+K,
  danh sách lọc theo gõ, kiểu ninja-keys nhưng tự viết) và **macro**: ghi dãy hành động, đặt tên, chạy lại.
- Trả lời luôn qua `botSay` với mood phù hợp; chip trả lời nhanh 2–3 lựa chọn (kiểu webchat) thay vì bắt gõ lại.

## 7. Trí nhớ và sự sống

- Máy (IndexedDB qua `idb-keyval`): device_id (`crypto.randomUUID()`), tên sale đã nhập, việc đã làm (loại, thị trường, mẫu, giờ),
  chủ đề đã được giải thích (để không lặp), câu hỏi không khớp, macro, trạng thái linh vật (tâm trạng, số lần ném/xoa, streak, huy hiệu),
  cờ "tạm dừng chuyển động", "ẩn bot 24 h".
- Worker (D1, chỉ khi `LOTUS_BOT_URL` có): bảng `devices(id, nickname, created)`, `events(device, type, meta, ts)`, `feedback`,
  `reminders(device, cron, text, channel)`, `pairings(device, telegram_chat)`. Đồng bộ một chiều từ máy lên theo lô (sendBeacon, ≤ 64 KB,
  text/plain, khi ẩn tab); `/me/export` tải JSON, `DELETE /me` xoá. **Không lưu số điện thoại, dữ liệu khách, ảnh.** Dòng thông báo
  trong hộp bot: "Lotus Bot nhớ việc bạn làm trên app bằng một mã ngẫu nhiên của máy này; bấm đây để xem hoặc xoá."
- Sự sống (từ khảo sát, tất cả không backend): bảng thông điệp theo ngữ cảnh (selector, giờ, mùa/lễ Việt: Tết, 8/3, 20/10, Trung thu,
  idle 20 s, quay lại tab, mở DevTools) với **ưu tiên + cooldown**; tâm trạng theo ngày (bài hôm nay chưa đăng → càng về chiều càng lo,
  xong → thư giãn); ngủ 23h–6h; streak chỉ mừng mốc 7/30/100 kèm "đóng băng" một ngày; huy hiệu khai báo `{id, check(state)}`; "khi bạn
  đi vắng…" lúc quay lại; đuổi theo chuột lúc rảnh (tuỳ chọn, tắt mặc định); nút **Tạm dừng / Ẩn** luôn thấy (WCAG 2.2.2) và
  `prefers-reduced-motion` → tư thế tĩnh, chỉ bong bóng chữ.

## 8. Hướng dẫn chủ động

- Spotlight + tour từng bước bằng **driver.js** (MIT, ~5 KB): bot đứng cạnh vùng được khoanh và nói lời bước đó; bước **tự qua khi
  người dùng thật sự bấm** đúng phần tử (ý từ Shepherd); "Chỉ tôi xem": con trỏ ma lướt tới nút rồi nhấp nháy. Tour "Lần đầu dùng
  app" 7 bước, tour "Điền vào Canva" 5 bước; tiến độ "3/7" lưu máy.
- Chấm gợi ý nhấp nháy trên nút chưa từng dùng, "Đã hiểu" tắt vĩnh viễn; nhắc theo hành vi: ở một mục > 60 s, lỗi lặp 2 lần, chuột rời
  lên trên (ý định thoát) → bot đề nghị đúng một lần mỗi phiên.

## 9. Backend chi tiết

- Bảo vệ `/fill`: Rate Limiting binding theo device_id (không theo IP vì NAT chung), hạn mức/thiết bị/ngày trong D1, Turnstile ẩn chỉ
  ở `/fill` và lần đăng ký thiết bị đầu; CORS allow-list; thân ≤ 8 KB với mọi route trừ `/fill`.
- Nhắc việc: `scheduled()` mỗi 15 phút (UTC; 8:00 Hà Nội = `0 1 * * *`) đọc `reminders` đến hạn → Telegram `sendMessage` (bot
  Telegram của Lotus; sale ghép bằng mã 6 ký tự do Lotus Bot hiện, bấm Start một lần; đây là **bước duy nhất ngoài app**, tuỳ chọn);
  Cron ngày tạo "kế hoạch hôm nay" (series/mẫu gợi ý theo lịch nội dung) ghi KV, app đọc qua `/status`.
- Quan sát: Analytics Engine cho mọi sự kiện (không tốn ghi KV); trang quản trị tối giản sau Cloudflare Access (≤ 50 người miễn phí) chỉ
  để xem bảng tuần, **không** sửa kiến thức (kiến thức sửa qua PR để có lịch sử).
- Gói: bắt đầu Free; `/fill` quét ≤ 40 trang nên vừa 50 subrequest; nếu đội dùng nhiều, lên Workers Paid 5 USD/tháng (30 s CPU).

## 10. Các pha (mỗi pha chạy được và có test)

1. **Kho kiến thức + tìm kiếm** (A): `kb/` ≥ 300 mục, `build_kb.py`, MiniSearch vendored, ô tìm trong hộp bot dùng kho mới, nút
   hữu ích/chưa đúng (lưu máy). Không Worker.
2. **Chat + lệnh + sổ hành động + bảng lệnh nhanh + macro** (A): ≥ 40 ý định, FSM slot, xác nhận/hoàn tác.
3. **Sự sống + tour** (A): bảng thông điệp ngữ cảnh, tâm trạng ngày, streak/huy hiệu, driver.js tour, chấm gợi ý, Tạm dừng/Ẩn.
4. **Worker lõi** (B): D1 `/me` + export/delete, `/events` → Analytics Engine, `/feedback`, Rate Limiting + hạn mức `/fill`, Turnstile.
5. **Nhắc việc + kế hoạch** (B): Telegram ghép mã, Cron, kế hoạch hôm nay trong KV, trang quản trị xem tuần sau Access.

## 11. Rủi ro và quyết định cần chủ dự án

- (Q1) **Telegram cho nhắc việc**: sale phải bấm Start bot Telegram một lần (ngoài app). Chấp nhận bước này, hay chỉ nhắc khi mở app?
- (Q2) **Trí nhớ trên Worker theo mã máy** (giả danh, có xuất/xoá) hay chỉ lưu trên máy (mất khi đổi máy/xoá dữ liệu trình duyệt)?
- (Q3) **Workers Paid 5 USD/tháng** nếu `/fill` và sự kiện vượt Free: được chuẩn bị sẵn hay bám Free và hạ `MAX_SCAN`?
- (Q4) Thứ tự pha: đề xuất 1 → 2 → 3 → 4 → 5; có muốn đẩy pha 3 (sự sống) lên trước pha 2 không?
- Rủi ro kỹ thuật: KV 1.000 ghi/ngày (không ghi theo click); 10 ms CPU (tìm kiếm ở trình duyệt, Worker mỏng); mất trí nhớ khi đổi máy
  (mã ghép thiết bị); Cron UTC lệch ≤ 15 phút; kho 300 mục cần người của Lotus rà nội dung quy trình thật.

## 12. Nguồn khảo sát

live2d-widget https://github.com/stevenjoezhang/live2d-widget · Duolingo widget https://blog.duolingo.com/widget-feature/ · driver.js
https://driverjs.com/docs/configuration · Shepherd (ý) https://docs.shepherdjs.dev/guides/usage/ · Clippy.js https://github.com/pi0/clippyjs ·
Tamago https://github.com/verycracked/tamago · oneko https://github.com/adryd325/oneko.js · WCAG 2.2.2
https://www.w3.org/WAI/WCAG21/Understanding/pause-stop-hide.html · MiniSearch https://github.com/lucaong/minisearch · FlexSearch
https://github.com/nextapps-de/flexsearch · Fuse https://fusejs.io · stopword vi https://github.com/duyetdev/vietnamese-stopwords ·
Workers limits https://developers.cloudflare.com/workers/platform/limits/ · KV pricing https://developers.cloudflare.com/kv/platform/pricing/ ·
D1 https://developers.cloudflare.com/d1/platform/pricing/ · Analytics Engine https://developers.cloudflare.com/analytics/analytics-engine/pricing/ ·
Rate Limiting https://developers.cloudflare.com/workers/runtime-apis/bindings/rate-limit/ · Turnstile https://developers.cloudflare.com/turnstile/plans/ ·
Telegram Bot API https://core.telegram.org/bots/api#sendmessage · ninja-keys (ý) https://github.com/ssleptsov/ninja-keys · idb-keyval.

## 13. Quyết định của chủ dự án (30/12/2026) — có hiệu lực thay cho các mục trên khi khác nhau

1. **Không Telegram, không kênh ngoài**: nhắc việc chỉ trong web (bong bóng của bot khi app đang mở, "khi bạn đi vắng" lúc quay lại).
2. **Trí nhớ lưu trên máy, xuất/nhập được**: không có D1/`/me` trên Worker. Toàn bộ trí nhớ nằm trong `localStorage` (khoá `lotus-bot:mem`),
   nút **Xuất trí nhớ** tải file `lotus-bot-memory.json`, nút **Nhập trí nhớ** đọc file đó trên máy khác → bot nhớ lại y nguyên. Không gửi gì lên mạng.
3. **Thuần Free**: Worker giữ nguyên hai route `/status`, `/fill` đã có; không thêm D1, Analytics Engine, Turnstile, Access, Cron. Mọi phần lõi mới
   chạy trong trang. Phản hồi "hữu ích/chưa đúng" và câu hỏi không khớp ghi vào trí nhớ máy, kèm trong file xuất để quản trị đọc khi cần.
4. **Làm trọn cả năm pha liền mạch**, không chờ duyệt giữa các pha.
5. **Giao diện**: mượt, dễ nhìn, giữ bản sắc Lotus: nền kem `#FDFAF0`/`#F7F1E6`, chữ navy `#011E46`, nhấn hồng `#D3215C`/`#FD87BE`, vàng
   `#F0C485` cho UK, viền `#E8DFD0`, tiêu đề Lora, thân Be Vietnam Pro (Alice/Jost không có bộ tiếng Việt nên chỉ dùng cho mẫu ảnh tiếng Anh; quyết định 31/12); bo góc lớn, bóng mềm, chuyển động 150–220 ms ease-out, tôn trọng
   `prefers-reduced-motion`; không thêm màu lạ, không gradient sặc sỡ; hộp bot trên điện thoại chiếm đáy màn hình, trên máy tính là thẻ góc phải.
6. Thay đổi kỹ thuật kéo theo: tìm kiếm dùng **chỉ mục BM25 tự viết (~100 dòng)** thay vì nhúng MiniSearch, để bundle một file không thêm phụ thuộc
   và giấy phép; tour spotlight **tự viết** (~80 dòng) thay vì driver.js, cùng lý do. Kho kiến thức = `kb/*.md` biên dịch sang `kb/kb.json`
   (nhúng vào bundle) **+ mục sinh lúc chạy** từ dữ liệu app (mùa, bảng màu, bố cục, kiểu chữ, hoạ tiết, loạt Canva, chủ đề hướng dẫn, mã lỗi)
   để luôn khớp với app.

## 14. Quyết định 30/12/2026 (tối): sale tự đăng nhập Canva, bỏ tài khoản cố định

**Kiểm chứng thật** trên thiết kế test của chủ dự án (`DAHfOAfFp8E`, chia sẻ "bất kỳ ai có link → có thể chỉnh sửa"): đọc qua
đường link đầy đủ thì được, nhưng mọi lệnh ghi theo mã thiết kế (merges, mở phiên sửa, kể cả sao chép trang sang thiết kế mới) đều
bị Canva từ chối "Not allowed to access design". Quyền "ai có link" nằm trong đoạn mã bí mật của link; Connect API chỉ nhận mã thiết
kế 11 ký tự nên không có chỗ đưa đoạn mã đó vào. Kết luận: một tài khoản bot cố định **không thể** ghi vào thiết kế trong tài khoản
riêng của sale, dù sale đã bật chia sẻ link.

**Quyết định của chủ dự án:** "cho sale họ tự login là được". Thiết kế mới:

- Worker giữ **phiên riêng cho từng sale** (`sess:<sid>`, 30 ngày, refresh token xoay): `/auth/start?origin=` ai cũng mở được,
  `/auth/callback` trả `sid` cho app qua `postMessage` tới đúng origin đã khai và qua `POST /auth/claim` với nonce app sinh
  (không cần opener, không cần cookie bên thứ ba; mở link ở tab mới vẫn xong). Trạng thái PKCE nằm trong cookie ký HMAC, không
  ghi KV. App gửi `Authorization: Bearer <sid>`; `/status` → `{ready, auth_url}`; `/fill` không phiên → 401 `login` (chỉ khi
  Canva từ chối refresh token; lỗi tạm → 503 `canva_busy`, không đăng xuất); `/logout` thu hồi token ở Canva.
  Bỏ `ADMIN_KEY` và phiên `bot:session`. Scope: `design:content:read design:content:write design:meta:read`. Thiết kế tạm từ
  PPTX nằm trong Dự án của chính sale (không còn thư mục tạm của Lotus).
- App: trong hộp "Nhờ Lotus Bot điền vào Canva" có dòng trạng thái và nút **Đăng nhập Canva** (cửa sổ nhỏ, một lần, bot nhớ 30 ngày
  trên máy đó) và **Đăng xuất**; đang điền mà chưa đăng nhập thì bot mở cửa sổ đăng nhập rồi điền tiếp ngay sau khi xong.
  Sale dán link thiết kế **của chính mình** (hoặc thiết kế đã được chia sẻ cho tài khoản họ đăng nhập), không cần bật chia sẻ link.
- Lời bot, kho kiến thức, tour, README, worker/README đổi theo: "đăng nhập Canva một lần" thay cho "bật chia sẻ link".
- Vẫn giữ: không AI, không cài gì, không ghi đè/xoá trang, giới hạn mỗi IP mỗi giờ, chặn mẫu gốc của Lotus.
