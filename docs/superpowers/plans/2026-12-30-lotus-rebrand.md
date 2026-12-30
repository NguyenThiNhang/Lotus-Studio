# Lotus Studio – kế hoạch triển khai đổi lõi concept và branding

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Biến KE Studio thành Lotus Studio: một app, nút US/UK, mỗi thị trường có kho mẫu riêng (bộ sinh + mẫu series), logo/font/màu/câu chữ Lotus, nút làm mờ, tên sale; module video đổi nhận diện ở mức tối thiểu.

**Architecture:** Dữ liệu nhận diện tách ra `src/brand.js` (`MARKETS.us`, `MARKETS.uk`); `setMarket(id)` gán lại các biến toàn cục `THEMES/FONTS/LINES/SUBS/TOPS/SEASONS/FONT_IDS` mà engine (`studio.js`, `gen.js`) đọc lúc vẽ, nên engine sửa ít. Mẫu series nằm ở `src/series.js`, gắn `market`. Logo 4 bản và font woff2 được `build.py` nhúng base64 vào một file HTML; font thương mại (Amoresa Aged, UTM Avo) khai `@font-face` trỏ `assets/fonts/` có fallback.

**Tech Stack:** HTML/JS thuần (canvas 2D), Python 3 stdlib (`build.py`), Node 26 `node:test` + `node:vm` cho test dữ liệu (không npm).

**Spec:** `docs/superpowers/specs/2026-12-30-lotus-rebrand-design.md`

## Global Constraints

- Không framework, không npm; `py build.py` chỉ dùng stdlib. Mã ở `src/`, `video/src/`.
- Số liệu in lên ảnh: **MOQ 20 pcs/style**, **TAT 45–60 ngày**, size NB–12Y, free 2D mock-up. **Không in giá.** Không còn "15 PCS" ở bất kỳ đâu.
- Màu US: nền `#FDFAF0`, chữ `#D3215C`, bổ trợ `#FD87BE`, `#DB2260`. Màu UK: chữ `#011E46`, bổ trợ `#F0C485`, `#79000D`, `#4C4D3B`; nền sáng, navy chỉ làm điểm nhấn.
- Font US: Alice (head) + UTM Avo (sub). Font UK: Amoresa Aged (head script) + UTM Avo. Fallback: Great Vibes (thay Amoresa), Jost (thay UTM Avo). Alice/Jost/Great Vibes đã có ở `assets/fonts/*.woff2`.
- Logo: 4 file đã có `assets/logo-lotus-{pink,navy,gold,white}.png` (1600×730, nền trong). Sale chỉ bấm nút chọn bản logo, không tải logo lên. Logo luôn có trên ảnh.
- Khổ mặc định 4:5; xuất 2160 px bề ngang. Chữ chân "LOTUS SMOCK FACTORY" giãn chữ serif ở đáy ảnh (tắt được).
- WhatsApp: số và tên sale tự nhập, lưu máy, không hard-code. Testimonial làm mờ mềm, không khối màu.
- Mỗi thị trường ≥ 25 bố cục, ≥ 10 kiểu chữ, ≥ 12 hoạ tiết. Không còn chuỗi "K-Embroidery", "k-embroidery", "KE Studio", "Montserrat", màu `#438D41`/`#243F93`/`#1B2A4A` trong mã nguồn (trừ dòng ghi chú nguồn gốc).
- Tên app "Lotus Studio"; `dist/Lotus-Studio.html` + `index.html`; khoá localStorage `lotus-studio:*` (ảnh) và `lotus_*` (video); tiền tố CapCut "Lotus Studio ".
- Commit trên nhánh `lotus-rebrand`, mỗi task một commit, thông điệp tiếng Việt không dấu như lịch sử repo, kết bằng dòng `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

## Review Focus

1. Ô tên sale để trống (US): ô WhatsApp in chỉ số, không in "Ms. " lơ lửng → test ở Task 4.
2. Mẫu series cần 2–4 ảnh nhưng sale chỉ tải 1 ảnh: ảnh lặp lại với vùng cắt khác, không lỗi → test ở Task 6.
3. Thiếu file Amoresa Aged / UTM Avo trong `assets/fonts/`: `document.fonts.load` thất bại không chặn vẽ, chữ hiện bằng Great Vibes / Jost → test ở Task 3.
4. localStorage cũ `ke-studio:pref` hoặc `lotus-studio:pref` có `theme` không thuộc thị trường đang chọn: app dùng theme đầu của thị trường, không crash → test ở Task 4.
5. Đổi US↔UK khi đang chỉnh một mẫu: về thư viện với dữ liệu thị trường mới; spec cũ (sk/theme/font của thị trường kia) không được vẽ → test ở Task 4.

---

### Task 1: BRAND.md và README đổi sang Lotus

**Files:**
- Modify: `BRAND.md` (viết lại toàn bộ), `README.md` (phần đầu + mục Dùng), `src/index.html` chỉ dòng `<title>`/meta/alt/footer (phần CSS làm ở Task 3).
- Source: `../lotus-concept-notes.md` (ngoài repo, cùng thư mục cha) gộp vào BRAND.md.

**Interfaces:**
- Produces: BRAND.md §5 "Câu chữ có sẵn" là nguồn duy nhất cho `LINES/SUBS/TOPS/SEASONS[*].heads` của Task 2 (Task 2 chép đúng chuỗi từ đây).

- [ ] **Step 1: Viết lại `BRAND.md`** với các mục: 1 Brand (tên, web, địa chỉ, EST 2010, người dùng là sale 2 nick US/UK); 2 Logo (4 bản, bản nào dùng khi nào); 3 Màu US / UK (bảng hex như Global Constraints, kèm bảng màu mùa); 4 Chữ (font + fallback, "LOTUS SMOCK FACTORY" giãn chữ); 5 Câu chữ có sẵn, tách **US** và **UK**, mỗi bên: `heads` (IN HOA), `subs`, `tops`, và theo mùa; 6 Series (mô tả 12 mẫu cố định mỗi thị trường); 7 Số liệu chốt (MOQ 20, TAT 45–60 ngày, NB–12Y, free 2D mock-up, không giá) và bảng mâu thuẫn nguồn; 8 Quy tắc an toàn (mờ testimonial, WhatsApp tự nhập). Câu chữ US lấy từ phần "US – Colorful Creative Boutique" của notes: `FOR BRANDS ONLY`, `FROM SKETCH TO REALITY`, `WHY BRANDS CHOOSE LOTUS SMOCK`, `WHOLESALE SMOCKED CHILDRENSWEAR`, `HAND SMOCKED IN VIETNAM`, `FREE 2D MOCK-UP`, `LOW MOQ · 20 PCS/STYLE`, `READY TO SHIP`, `NEW ARRIVALS`, `CUSTOM YOUR COLLECTION`, `PRODUCTION DETAILS`, `WHOLESALE SHIPMENTS`, `CUSTOMER FEEDBACK`, `THIS OR THAT`, `YOUR DESIGN TEAM`; subs US: `Low MOQs · Factory-direct · Free 2D mock-ups`, `Let your boutique bloom`, `Handcrafted with the spirit of a mother`, `From sketch to reality in 45–60 days`, `lotussmock.com`; tops US: `For Brands Only`, `New Collection`, `Ready To Ship`, `Made To Order`. UK: heads `TRADITIONAL HAND-SMOCKED CHILDRENSWEAR`, `THE ART OF HAND EMBROIDERY`, `MADE BY HAND IN VIETNAM`, `FOR UK & EUROPEAN BOUTIQUES`, `NOTES FROM THE WORKSHOP`, `Q&A`, `HOW TO ORDER`, `NEW COLLECTION`, `READY TO SHIP`, `FREE 2D MOCK-UP`, `MOQ 20 PIECES PER STYLE`, `LEAD TIME 45–60 DAYS`, `SIZES NB–12Y`, `IN HER OWN WORDS`, `SOURCING ROUTES`; subs UK: `Exclusively for UK & European boutiques`, `Hand smocked, hand embroidered, heirloom made`, `Taffeta, petticoats & Peter Pan collars`, `Diamond smocking, floral & geometric`, `lotussmock.com`; tops UK: `Est. 2010 · Vietnam`, `New Collection`, `Notes`, `Q&A`.
- [ ] **Step 2: Sửa `README.md`**: tiêu đề "Lotus Studio", đoạn mở đầu nói Lotus Smock Factory, link mở app là `dist/Lotus-Studio.html` hoặc GitHub Pages, mục 2 nói "chọn thị trường US/UK rồi chọn mẫu", mục Chỉnh thêm "Làm mờ" và "Tên sale"; giữ mục Thay vải, Phím tắt, Tạo video.
- [ ] **Step 3: Kiểm tra**: `grep -nE "K-Embroidery|k-embroidery|KE Studio|15 pcs|15 PCS" BRAND.md README.md` → chỉ còn ở dòng ghi "gốc KE Studio" nếu có (≤ 2 dòng, đều là ghi chú nguồn).
- [ ] **Step 4: Commit** `git add BRAND.md README.md && git commit -m "Doi BRAND.md va README sang Lotus Smock Factory"`.

### Task 2: `src/brand.js` – dữ liệu hai thị trường + `setMarket`

**Files:**
- Create: `src/brand.js`, `tests/load.mjs`, `tests/brand.test.mjs`
- Modify: `src/studio.js` (xoá `THEMES/FONTS/LINES/SUBS/TOPS` const, dùng biến từ brand.js), `src/gen.js` (`SEASONS` và `THEMES.push`/`FONTS.*`/`FONT_IDS` chuyển sang brand.js; `GEN_COUNT` → hàm `genCount()`), `src/index.html` (thêm `/*__BRAND__*/` trước `/*__STUDIO__*/`), `build.py` (đọc `src/brand.js`, assert marker).

**Interfaces:**
- Produces (brand.js, toàn cục):
  - `const MARKETS = { us: Market, uk: Market }`; `Market = { id, name, flag, logo: 'pink'|'navy', logoOnDark: 'white'|'gold', footer: 'LOTUS SMOCK FACTORY', waStyle: 'pill'|'line', themes: Theme[], fonts: {[id]: Font}, fontIds: string[], lines: string[], subs: string[], tops: string[], seasons: {[key]: Season} }`.
  - `Theme = { id, name, paper, ink, accent, font, dark? }` (như cũ). `Font = { head, sub, upper }` với `{s}` thay cỡ chữ (như cũ).
  - `Season = { name, pals: themeId[], motifs: string[], heads: string[], subs: string[], tops: string[] }`.
  - `let MARKET, THEMES, FONTS, FONT_IDS, LINES, SUBS, TOPS, SEASONS;` và `function setMarket(id): Market` gán tất cả từ `MARKETS[id] || MARKETS.us` và trả về market. `setMarket('us')` chạy ngay cuối file.
  - `const MARKET_IDS = ['us', 'uk']`.
- `tests/load.mjs` xuất `loadSrc(files: string[]): object` — đọc các file trong `src/`, nối lại, chạy trong `vm` với sandbox gồm stub `window`, `document` (`createElement` trả `{getContext: () => stubCtx}`, `fonts: {load: async () => []}`, `getElementById: () => null`, `addEventListener(){}`), `localStorage` (Map), `navigator`, `Image`, `URL`, `performance`, `IntersectionObserver` thiếu cũng được; trả về sandbox để đọc biến toàn cục. Mọi `const/let/function` ở cấp file phải lộ ra: bọc mã bằng `vm.runInContext` với `this` là sandbox không đủ vì `let/const` không lên global → thêm vào cuối chuỗi mã dòng `__out({MARKETS, setMarket, THEMES, ...names})` với `names` do caller truyền.

Dữ liệu cố định (chép vào brand.js):

US themes (id · name · paper · ink · accent · font · dark): `lotus` · Lotus kem · `#FDFAF0` · `#D3215C` · `#FD87BE` · serif | `white` · Trắng · `#FFFFFF` · `#D3215C` · `#DB2260` · serif | `pink` · Hồng phấn · `#FDE3EE` · `#D3215C` · `#DB2260` · serif | `bubblegum` · Hồng kẹo · `#FD87BE` · `#FFFFFF` · `#FDFAF0` · sans · dark | `raspberry` · Mâm xôi · `#D3215C` · `#FFFFFF` · `#FDE3EE` · serif · dark | `butter` · Vàng bơ · `#FFF4CC` · `#D3215C` · `#E39B2D` · sans | `sky` · Xanh trời · `#DCEEF9` · `#1F4E8C` · `#D3215C` · serif | `mint` · Bạc hà · `#DFF3E6` · `#2E7D4F` · `#D3215C` · sans | `lavender` · Tím nhạt · `#ECE4F7` · `#6B4FA0` · `#D3215C` · serif | `peach` · Đào · `#FDE4D4` · `#C9552C` · `#D3215C` · serif | `navy` · Navy · `#1B2A4A` · `#FFFFFF` · `#FD87BE` · serif · dark | `valentine` · Valentine · `#FBE0E6` · `#C8102E` · `#D3215C` · script | `shamrock` · St. Patrick · `#E3F2E1` · `#1E7A3C` · `#D3215C` · sans | `easter` · Easter · `#F3EAF9` · `#7A5AA8` · `#F2A4C0` · serif | `july` · 4th of July · `#FFFFFF` · `#B22234` · `#1F3F8C` · sans | `school` · Back to School · `#FFF7D6` · `#B5452A` · `#1F3F8C` · sans | `summer` · Mùa hè · `#E6F6F8` · `#0B7A8A` · `#F2B33D` · sans | `halloween` · Halloween · `#FBEFE0` · `#2B2B2B` · `#E8741E` · serif | `xmas` · Giáng sinh · `#F8F1E7` · `#9E1B1B` · `#2E6B3A` · serif | `xmasred` · Đỏ Noel · `#B5262E` · `#FFFFFF` · `#F8F1E7` · serif · dark.

UK themes: `heritage` · Kem di sản · `#FDFAF0` · `#011E46` · `#F0C485` · script | `white` · Trắng · `#FFFFFF` · `#011E46` · `#F0C485` · script | `ivory` · Ngà · `#F7F1E6` · `#011E46` · `#B98E4C` · serif | `navy` · Navy · `#011E46` · `#FFFFFF` · `#F0C485` · script · dark | `burgundy` · Đỏ rượu · `#79000D` · `#FDFAF0` · `#F0C485` · script · dark | `olive` · Ô liu · `#4C4D3B` · `#FDFAF0` · `#F0C485` · serif · dark | `sage` · Xanh xám · `#E9EDE3` · `#011E46` · `#4C4D3B` · serif | `powder` · Xanh phấn · `#E4ECF4` · `#011E46` · `#79000D` · script | `blush` · Hồng nhạt · `#F7E6E6` · `#011E46` · `#79000D` · script | `gold` · Vàng nhạt · `#FBEFD9` · `#011E46` · `#79000D` · serif | `linen` · Vải lanh · `#EFE9DF` · `#4C4D3B` · `#011E46` · serif | `valentine` · Valentine · `#F9E6E8` · `#79000D` · `#011E46` · script | `spring` · Xuân / Easter · `#EEF4E6` · `#4C4D3B` · `#F0C485` · script | `summer` · Mùa hè · `#E7F1F4` · `#011E46` · `#F0C485` · serif | `autumn` · Thu · `#F5EADB` · `#79000D` · `#4C4D3B` · serif | `halloween` · Halloween · `#F3EBE0` · `#2B2B2B` · `#C9772B` · serif | `xmas` · Giáng sinh · `#F4ECE4` · `#79000D` · `#2F5D3A` · script | `xmasnavy` · Noel navy · `#011E46` · `#FDFAF0` · `#F0C485` · script · dark.

Fonts (chung hai thị trường, khác `fontIds`): `serif` head `400 {s}px Alice, Georgia, serif`, sub `italic 400 {s}px "UTM Avo", Jost, Arial, sans-serif`, upper true | `sans` head `700 {s}px "UTM Avo", Jost, Arial, sans-serif`, sub `italic 400 {s}px Alice, Georgia, serif`, upper true | `script` head `400 {s}px "Amoresa Aged", "Great Vibes", cursive`, sub `400 {s}px "UTM Avo", Jost, Arial, sans-serif`, upper false | `editorial` head `400 {s}px Alice, Georgia, serif`, sub `400 {s}px "UTM Avo", Jost, Arial, sans-serif`, upper false (head không IN HOA, dùng cho UK). `fontIds` US `['serif','serif','sans','script','editorial']`; UK `['script','script','editorial','serif','sans']`.

Seasons US (key · name · pals · motifs): `all` · Hằng ngày · 11 theme thường · `['lotus','flower','bow','dot','heart','pearl']` | `valentine` · Valentine · `['valentine','pink','white','lotus']` · `['heart','bow','lotus']` | `stpatrick` · St. Patrick · `['shamrock','mint','white']` · `['shamrock','dot']` | `easter` · Easter · `['easter','lavender','butter','mint','pink']` · `['egg','bunny','tulip','flower']` | `mother` · Mother's Day · `['pink','lotus','peach','white']` · `['lotus','flower','heart']` | `july4` · Fourth of July · `['july','sky','white']` · `['star','flag','bunting']` | `summer` · Summer · `['summer','butter','sky','mint','peach']` · `['sun','flower','dot']` | `school` · Back to School · `['school','butter','sky']` · `['apple','star','dot']` | `halloween` · Halloween · `['halloween','peach','navy']` · `['pumpkin','star','bow']` | `christmas` · Christmas · `['xmas','xmasred','mint','navy']` · `['star','snow','bow','tree']`. Heads/subs/tops từng mùa: lấy từ BRAND.md §5 (Task 1), `all` dùng `lines/subs/tops` của thị trường.
Seasons UK: `all` · Hằng ngày · 11 theme thường · `['lotus','pearl','lace','bow','sprig','dot']` | `valentine` · Valentine · `['valentine','blush','white']` · `['heart','bow','pearl']` | `easter` · Spring & Easter · `['spring','sage','blush','powder']` · `['tulip','egg','sprig','bunny']` | `mother` · Mothering Sunday · `['blush','gold','heritage']` · `['lotus','flower','pearl']` | `summer` · Summer · `['summer','powder','white','sage']` · `['sun','sprig','dot']` | `autumn` · Autumn · `['autumn','olive','gold']` · `['leaf','sprig','bow']` | `halloween` · Halloween · `['halloween','autumn']` · `['pumpkin','star','leaf']` | `christmas` · Christmas · `['xmas','xmasnavy','burgundy','olive']` · `['star','snow','tree','bow']`.

- [ ] **Step 1: Viết `tests/load.mjs`** như Interfaces.
- [ ] **Step 2: Viết test `tests/brand.test.mjs`** (node:test):
```js
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { loadSrc } from './load.mjs';
const HEX = /^#[0-9A-F]{6}$/;
test('hai thi truong, moi ben du theme/font/cau chu', () => {
  const g = loadSrc(['brand.js'], ['MARKETS', 'MARKET_IDS', 'setMarket', 'THEMES', 'LINES']);
  assert.deepEqual(g.MARKET_IDS, ['us', 'uk']);
  for (const id of ['us', 'uk']) { const m = g.MARKETS[id];
    assert.ok(m.themes.length >= 18); assert.ok(m.lines.length >= 12); assert.ok(m.subs.length >= 4); assert.ok(Object.keys(m.seasons).length >= 8);
    for (const t of m.themes) { assert.match(t.paper, HEX); assert.match(t.ink, HEX); assert.match(t.accent, HEX); assert.ok(m.fonts[t.font], t.id); }
    for (const [k, s] of Object.entries(m.seasons)) for (const p of s.pals) assert.ok(m.themes.some(t => t.id === p), id + ':' + k + ':' + p);
    for (const f of m.fontIds) assert.ok(m.fonts[f]); }
});
test('setMarket gan lai bien toan cuc', () => {
  const g = loadSrc(['brand.js'], ['setMarket', 'MARKETS']);
  const us = g.setMarket('us'); assert.equal(us.themes[0].ink, '#D3215C');
  const uk = g.setMarket('uk'); assert.equal(uk.themes[0].ink, '#011E46'); assert.equal(uk.logo, 'navy'); assert.equal(us.logo, 'pink');
  assert.equal(g.setMarket('xx').id, 'us');
});
test('khong con chu KE, khong gia, MOQ 20', () => {
  const src = require('node:fs').readFileSync(new URL('../src/brand.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /K-Embroidery|k-embroidery|Montserrat|15 PCS|\$\d/i); assert.match(src, /20 PCS\/STYLE|20 PIECES PER STYLE/);
});
```
(`require` lấy qua `import { createRequire } from 'node:module'`.)
- [ ] **Step 3: Chạy test, phải FAIL**: `node --test tests/` → lỗi "Cannot find module ... brand.js" hoặc `MARKETS is not defined`.
- [ ] **Step 4: Viết `src/brand.js`** theo Interfaces và dữ liệu cố định ở trên. `setMarket` cũng gán `FONTS = m.fonts; FONT_IDS = m.fontIds`.
- [ ] **Step 5: Sửa `src/studio.js`**: xoá khai báo `THEMES`, `FONTS`, `LINES`, `SUBS`, `TOPS` (dòng 9–26); xoá `THEMES.push(...)`, `FONTS.editorial/soft`, `FONT_IDS` trong `src/gen.js` (dòng 28–43) và `SEASONS` (dòng 10–27) vì đã nằm trong brand.js; `GEN_COUNT` thành `const genCount = () => SK_IDS.length * SHAPES_BOX.length * TEXT_STYLES.length * DECORS.length * THEMES.length * FONT_IDS.length;` và chỗ dùng (`explore()`) gọi `genCount()`. Trong `tools()` giữ `FONTS[spec.font] || FONTS[t.font]`.
- [ ] **Step 6: `src/index.html`** thêm dòng `/*__BRAND__*/` ngay trước `/*__STUDIO__*/`; `build.py` đọc `src/brand.js`, thêm vào assert markers và `.replace("/*__BRAND__*/", brand)` trước `__STUDIO__`.
- [ ] **Step 7: Chạy** `node --test tests/` → PASS; `node --check src/brand.js src/studio.js src/gen.js` không lỗi; `py build.py` chạy xong không lỗi.
- [ ] **Step 8: Commit** `git add src tests build.py && git commit -m "Tach du lieu nhan dien ra src/brand.js: hai thi truong US/UK, setMarket"`.

### Task 3: Logo 4 bản, font nhúng, giao diện app màu Lotus

**Files:**
- Modify: `build.py`, `src/index.html` (head: title, meta, Google Fonts link bỏ, `@font-face`, biến CSS), `src/studio.js` (`loadAssets`, `drawMarks`, `whiteLogo` bỏ, `logoBox`, `newSpec`), `tests/build.test.mjs` (create).

**Interfaces:**
- build.py thay `/*__LOGOS__*/` bằng `{"pink":"data:...","navy":...,"gold":...,"white":...}` (JSON) → trong index.html: `const LOTUS_LOGOS = /*__LOGOS__*/;` thay cho `KE_LOGO`. `/*__ICON__*/` giữ (icon.png đã là hoa sen hồng). `/*__FONTS__*/` trong `<style>` thay bằng chuỗi `@font-face` cho: `Alice` 400 (alice-latin.woff2), `Jost` 400 (jost-latin.woff2), `"Great Vibes"` 400 (greatvibes-latin + greatvibes-vietnamese, `unicode-range` như Google cấp: latin `U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD`, vietnamese `U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB`), tất cả base64; cộng hai khai báo ngoài: `@font-face{font-family:"Amoresa Aged";src:url(assets/fonts/AmoresaAged.woff2) format("woff2"),url(assets/fonts/AmoresaAged.otf) format("opentype");font-display:swap}` và `"UTM Avo"` 400/700 trỏ `assets/fonts/UTMAvo.ttf`, `assets/fonts/UTMAvoBold.ttf`. README ghi tên file cần chép.
- `PS.assets = { logos: {pink: Image, navy: Image, gold: Image, white: Image} }`.
- `spec.logo: 'pink'|'navy'|'gold'|'white'` (thay `logoWhite`); mặc định `MARKET.logo`; `drawMarks` vẽ `assets.logos[spec.logo] || assets.logos[MARKET.logo]`; trên dải đầu tối (`hadBand && t.dark`) tự dùng `MARKET.logoOnDark`. Ô nền trắng bo tròn sau logo chỉ khi `!hadBand && spec.logoBg !== false && spec.logo !== 'white'`.
- CSS vars mới: `--navy:#011E46; --navy-deep:#011E46; --pink:#D3215C; --pink-soft:#FD87BE; --gold:#F0C485; --gold-soft:#F6DDB6; --cream:#FDFAF0; --cream-2:#F7F1E6; --ink:#2B2B2B; --muted:#6F675A; --line:#E8DFD0; --white:#FFFFFF; --err:#B42318;` Thay mọi `var(--green)` → `var(--pink)`, `var(--blue)` → `var(--navy)`; `"Cormorant Garamond"` trong CSS → `Alice`; `theme-color` → `#D3215C`; title/apple title "Lotus Studio"; header `alt="Lotus Smock Factory"`, `.name` "Studio" + small "Tạo ảnh đăng bài cho Lotus Smock Factory"; footer "Lotus Studio · ảnh xử lý ngay trên máy, không gửi đi đâu · không dùng AI".

- [ ] **Step 1: Test `tests/build.test.mjs`** chạy `py build.py` qua `child_process.execFileSync('py', ['build.py'])` (cwd repo) rồi assert: tồn tại `dist/Lotus-Studio.html` và `index.html`; nội dung chứa `const LOTUS_LOGOS = {"pink":"data:image/png;base64,` và 4 khoá; chứa `font-family:Alice` và `font-family:"Great Vibes"` với `data:font/woff2;base64,`; chứa `font-family:"Amoresa Aged"` với `assets/fonts/`; KHÔNG chứa `KE_LOGO`, `fonts.googleapis.com`, `K-Embroidery`, `Montserrat`; `dist/KE-Studio.html` không còn (xoá trong build).
- [ ] **Step 2: Chạy** `node --test tests/build.test.mjs` → FAIL (chưa có Lotus-Studio.html).
- [ ] **Step 3: Sửa `build.py`** (`main()`): hàm `uri()` dùng chung; dict logos → JSON; fonts string; thay marker `__LOGOS__`, `__FONTS__`, `__ICON__`; `out = DIST / "Lotus-Studio.html"`; xoá `dist/KE-Studio.html` nếu có; xoá `assets/logo-k-embroidery.png` khỏi repo (`git rm`).
- [ ] **Step 4: Sửa `src/index.html`** head/CSS/body theo Interfaces; `<script>` mở đầu `const LOTUS_LOGOS = /*__LOGOS__*/;`.
- [ ] **Step 5: Sửa `src/studio.js`**: `loadAssets` nạp 4 logo (`Promise.all(Object.entries(LOTUS_LOGOS).map(...))`) và `document.fonts.load` cho `'400 40px Alice'`, `'400 40px "Great Vibes"'`, `'400 40px Jost'`, `'400 40px "Amoresa Aged"'`, `'400 40px "UTM Avo"'` trong `try/catch` (Review Focus 3); xoá `whiteLogo`; `drawMarks` theo Interfaces; `newSpec` có `logo: PREF.logo || MARKET.logo`; `logoBox` thay checkbox "Logo trắng" bằng `chips([['pink','Hồng'],['navy','Navy'],['gold','Vàng'],['white','Trắng']], s.logo, v => { s.logo = PREF.logo = v; savePref(); redraw(); }, 'Bản logo')` và câu "Logo luôn có trên ảnh; chọn bản hợp nền."; cỡ logo mặc định 30, vị trí giữ `top/tl/br`.
- [ ] **Step 6: Chạy** `node --test tests/` → PASS. Mở `index.html` trong trình duyệt tích hợp (xem Task 10 cách mở): logo hồng hiện giữa trên, nút 4 bản logo đổi được, không lỗi console.
- [ ] **Step 7: Commit** `git add -A assets src build.py tests && git commit -m "Logo Lotus 4 ban nhung san, font Alice/Jost/Great Vibes nhung, giao dien mau Lotus"`.

### Task 4: Nút US/UK, chữ chân, WhatsApp + tên sale, khổ 4:5 mặc định, xuất 2160

**Files:**
- Modify: `src/studio.js` (`PREF`, `savePref`, `store` key, `PS`, `newSpec`, `waField`, `drawMarks`, `explore`, `gallery`, `editor`, `exportMany`, `EXPORT_W`), `src/keys.js` (tên file tải), `tests/pref.test.mjs` (create).

**Interfaces:**
- `store` dùng khoá `'lotus-studio:' + k`. `PREF = { market: 'us', format: '4:5', theme: null, logoPos: 'top', logoSize: 30, logo: null, footer: true, wa: true, waNumber: '', waName: '', ...store.get('pref', {}) }`. Lúc khởi động: `setMarket(PREF.market)`; `PS.theme = THEMES.some(t => t.id === PREF.theme) ? PREF.theme : THEMES[0].id` (Review Focus 4).
- `function marketChips(): HTMLElement` – chips `[['us','🇺🇸 US'],['uk','🇬🇧 UK']]`; onPick: `PREF.market = v; setMarket(v); PS.theme = THEMES[0].id; PS.season = 'all'; PREF.logo = null; PS.spec = null; randomBag = []; savePref(); photos();` (Review Focus 5). Đặt đầu `explore()` và `gallery()` trước `waField`, và trong `look` của `editor()`.
- `EXPORT_W = 2160`. Tên file xuất: `Lotus_${MARKET.id.toUpperCase()}_${src}_${layout}_${theme}.jpg` (cả `exportMany` và `keys.js` saveNow).
- `waField` thêm ô `waName` (placeholder `vd Ariana`, maxLength 24, label "Tên sale (US in "Ms. Tên")"); lưu `PREF.waName`, gán `PS.spec.waName`.
- `drawMarks(x, spec, assets, W, H, hadBand)`:
  - chữ chân: nếu `spec.footer !== false`: `MARKET.footer` font `400 {26}px Alice, Georgia, serif`, `letterSpacing = '0.32em'` (canvas `x.letterSpacing`), căn giữa, `y = H - 34`, màu `t.dark ? '#FFFFFF' : t.ink`; nếu bố cục toàn ảnh (`!hadBand && L.full` không có ở đây → dùng `spec.gen ? SKELETONS[spec.sk](...).full : T.find(...).full`; đơn giản: `g.full` do `tools()` ghi khi mẫu gọi `g.pic(0,0,W,H)` → thêm `g.full = true` trong `pic` khi `a===0&&b===0&&w===W&&h===H`) thì vẽ chữ trắng có bóng mờ `rgba(0,0,0,.35)`.
  - WhatsApp US (`MARKET.waStyle === 'pill'`): ô xanh `#25D366` bo tròn, chữ trắng `700 30px "UTM Avo", Jost`, nội dung `(spec.waName ? 'Ms. ' + spec.waName + ' ' : '') + spec.waNumber`, góc dưới **trái** (`a = 34`), `b = H - h - 70` (trên chữ chân). UK (`'line'`): chữ `400 26px "UTM Avo", Jost` màu `t.dark ? '#FFFFFF' : MARKET.themes[0].ink`, nội dung `'whatsapp: ' + spec.waNumber` (không tên), góc dưới phải `x.textAlign='right'`, `a = W - 34`, `b = H - 70`.
- `test` thuần: tách hàm `waText(market: Market, name: string, number: string): string` ra brand.js: US `'Ms. Ariana +84 83 215 8855'`, US không tên `'+84 83 215 8855'` (Review Focus 1), UK `'whatsapp: +84 83 215 8855'`, số rỗng → `''`.

- [ ] **Step 1: Test `tests/pref.test.mjs`**:
```js
test('waText', () => { const g = loadSrc(['brand.js'], ['waText', 'MARKETS']);
  assert.equal(g.waText(g.MARKETS.us, 'Ariana', '+84 83 215 8855'), 'Ms. Ariana +84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.us, '', '+84 83 215 8855'), '+84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.uk, 'Ariana', '+84 83 215 8855'), 'whatsapp: +84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.us, 'Ariana', ''), ''); });
test('pref cu voi theme la: ve theme dau', () => { const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['PS', 'PREF', 'MARKET'], { localStorage: { 'lotus-studio:pref': JSON.stringify({ market: 'uk', theme: 'lotus' }) } });
  assert.equal(g.MARKET.id, 'uk'); assert.equal(g.PS.theme, 'heritage'); assert.equal(g.PREF.format, '4:5'); });
```
(`loadSrc` nhận tham số thứ 3: giá trị khởi tạo localStorage.)
- [ ] **Step 2: Chạy** → FAIL (`waText` không tồn tại).
- [ ] **Step 3: Viết** `waText` trong brand.js; sửa studio.js/keys.js theo Interfaces.
- [ ] **Step 4: Chạy** `node --test tests/` → PASS. Trình duyệt: đổi UK → thư viện đổi màu/câu; chữ chân hiện; ô WhatsApp đúng kiểu từng thị trường; tải ảnh ra 2160×2700.
- [ ] **Step 5: Commit** `git commit -am "Nut US/UK, chu chan LOTUS SMOCK FACTORY, WhatsApp theo thi truong + ten sale, mac dinh 4:5, xuat 2160"`.

### Task 5: Bộ sinh mẫu: hoạ tiết Lotus, bố cục, kiểu chữ, hoạ tiết nền mới

**Files:**
- Modify: `src/gen.js`, `tests/gen.test.mjs` (create).

**Interfaces:**
- `MOTIF` thêm: `lotus` (5 cánh: 1 cánh giữa ellipse dọc + 2 cặp cánh nghiêng ±0.5 rad, nét `lineWidth s*.08` không tô, như logo), `pearl` (tròn tô + chấm sáng `rgba(255,255,255,.7)` lệch trên-trái), `tulip` (3 cánh nhọn + cuống), `sprig` (nhánh lá: 1 nét cong + 4 lá ellipse), `leaf`, `tree` (3 tam giác chồng), `flag` (chữ nhật sọc 3 + ô sao), `bunting` (3 tam giác treo), `apple`, `crown` (5 đỉnh). Giữ các motif cũ.
- `SKELETONS` thêm 8: `'sketch-real'` (2 ảnh cạnh nhau cùng cỡ, mũi tên giữa, chữ dưới; `labels: ['SKETCH','REALITY']`), `'callouts'` (1 ảnh lớn giữa, 3 vòng tròn số ở mép phải nối đường tới ảnh, chữ dưới), `'column-two'` (2 cột ảnh dọc + tiêu đề trên, cho Fabric guide/This or That; `labels: ['A','B']`), `'cover-band'` (ảnh toàn khung + dải giấy ngang giữa cao 22% chữ lớn), `'ribbon-top'` (dải màu trên cùng chứa tiêu đề + ảnh dưới), `'strip-tall'` (3 ảnh ngang xếp dọc, chữ phải), `'feedback-card'` (ảnh chụp màn hình feedback đặt trong thẻ trắng nghiêng nhẹ + chữ trên; `mat: true`), `'notes'` (giấy kẻ dòng mờ, ảnh nhỏ góc, chữ lớn trái). Mỗi cái trả `{ photos, text, head?, full?, labels? }` như cũ; `SK_NAMES` thêm tên Việt. `drawGen` vẽ `labels` (chữ nhỏ IN HOA accent dưới từng ảnh) khi có và vẽ số/đường cho `callouts`.
- `TEXT_STYLES` thêm `'editorial'` (head serif không hoa lớn 2 dòng + đường kẻ mảnh + sub), `'caption'` (chữ nhỏ 1 dòng kèm chấm tròn accent, cho ảnh toàn khung); `TS_NAMES` thêm.
- `DECORS` thêm `'pearls'` (hàng ngọc trai dọc 2 cạnh), `'lotuscorner'` (motif lotus 2 góc dưới lớn mờ), `'scalloptop'` (vỏ sò chỉ cạnh trên dải đầu), `'ruled'` (kẻ dòng ngang mờ toàn nền); `PAPER_DECOR` thêm `'pearls','ruled'`; `DC_NAMES` thêm.
- `genSpec(seed, season, format, keep)` không đổi chữ ký; đọc `SEASONS` toàn cục (của thị trường hiện tại).

- [ ] **Step 1: Test `tests/gen.test.mjs`**:
```js
test('du so luong truc cho moi thi truong', () => { const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['SK_IDS', 'TEXT_STYLES', 'DECORS', 'MOTIF', 'SK_NAMES', 'TS_NAMES', 'DC_NAMES', 'genCount', 'setMarket', 'THEMES']);
  assert.ok(g.SK_IDS.length >= 30); assert.ok(g.TEXT_STYLES.length >= 14); assert.ok(g.DECORS.length >= 16);
  for (const k of g.SK_IDS) assert.ok(g.SK_NAMES[k], k); for (const k of g.TEXT_STYLES) assert.ok(g.TS_NAMES[k]); for (const k of g.DECORS) assert.ok(g.DC_NAMES[k]);
  for (const m of ['lotus', 'pearl', 'tulip', 'sprig', 'flag', 'bunting']) assert.equal(typeof g.MOTIF[m], 'function');
  g.setMarket('us'); const us = g.genCount(); g.setMarket('uk'); assert.ok(us > 1e6 && g.genCount() > 1e6); });
test('genSpec xac dinh va hop le theo thi truong', () => { const g = loadSrc([...], ['genSpec', 'setMarket', 'THEMES', 'SEASONS', 'SKELETONS', 'FORMATS']);
  for (const id of ['us', 'uk']) { g.setMarket(id); for (const season of Object.keys(g.SEASONS)) for (let seed = 1; seed < 40; seed++) {
    const a = g.genSpec(seed, season, '4:5'), b = g.genSpec(seed, season, '4:5'); assert.deepEqual(a, b);
    assert.ok(g.THEMES.some(t => t.id === a.theme)); assert.ok(g.SEASONS[season].heads.includes(a.a)); assert.ok(g.SKELETONS[a.sk]); } } });
test('moi bo cuc tra ve vung anh va vung chu trong khung', () => { ... for (const sk of g.SK_IDS) for (const [W, H] of Object.values(g.FORMATS)) { const L = g.SKELETONS[sk](W, H, 'rect', () => .5); assert.ok(L.photos.length >= 1 && L.text.w > 100 && L.text.h >= 60 && L.text.y + L.text.h <= H + 1, sk); } });
```
- [ ] **Step 2: Chạy** → FAIL (thiếu motif/bố cục).
- [ ] **Step 3: Viết** motif, bố cục, kiểu chữ, hoạ tiết theo Interfaces.
- [ ] **Step 4: Chạy** `node --test tests/` → PASS. Trình duyệt: nhóm Khám phá US và UK, cuộn 3 lượt, không ô nào bị `remove()` (console không có lỗi `sp`).
- [ ] **Step 5: Commit** `git commit -am "Bo sinh mau: hoa tiet hoa sen/ngoc trai, 8 bo cuc series, kieu chu va hoa tiet nen moi"`.

### Task 6: Mẫu cố định theo series, tách US/UK

**Files:**
- Create: `src/series.js` (nạp sau `gen.js`, marker `/*__SERIES__*/` trong index.html + build.py)
- Modify: `src/studio.js` (xoá 38 mẫu KE cũ dòng 160–211 và `CATS`; `T` lọc theo `MARKET`; `newSpec` dòng chữ mặc định theo series), `tests/series.test.mjs` (create).

**Interfaces:**
- `add(id, cat, draw, opts = {})` giữ, `opts.market: 'us'|'uk'|undefined`, `opts.a/b2/top` chữ mặc định, `opts.n` số ảnh gợi ý. `T` chứa tất cả; `const tpl = () => T.filter(t => !t.market || t.market === MARKET.id)`; mọi chỗ dùng `T` trong studio.js/keys.js (gallery, nextRandom, catChips, newSpec) đổi sang `tpl()`.
- Nhóm (`CATS`): `SERIES = 'Series page'`, `FULL = 'Toàn ảnh'`, `BAND = 'Dải chữ'`, `FRAME = 'Khung'`, `SPLIT = 'Chia đôi'`, `SHAPE = 'Hình khối'`, `GRID = 'Ghép ảnh'`, `SPEC = 'Thông tin'`.
- Mẫu SERIES US (12, `market:'us'`): `us-sketch-reality` (2 ảnh, nhãn SKETCH/REALITY, a `FROM SKETCH TO REALITY`), `us-production-details` (1 ảnh + 3 callout, b2 `Hand smocking|French seams|Peter Pan collar` tách bằng `|`), `us-wholesale-shipments` (ảnh toàn khung + tem `#Wholesale_Shipments`), `us-customer-feedback` (thẻ trắng nghiêng + a `CUSTOMER FEEDBACK`), `us-ready-to-ship` (dải hồng trên `READY TO SHIP` + 2 ảnh), `us-this-or-that` (2 cột A/B, a `THIS OR THAT`), `us-fabric-guide` (2 cột + tên vải), `us-design-team` (3 ảnh + a `YOUR DESIGN TEAM`, top `Week Theme`), `us-why-lotus` (ảnh trái + 4 dòng tick: `Low MOQ · 20 pcs/style`, `Free 2D mock-up`, `Factory-direct`, `45–60 day lead time`), `us-collection-cover` (cover-band), `us-for-brands` (toàn ảnh + pill `FOR BRANDS ONLY`), `us-new-arrivals` (grid 4 + dải). Mẫu SERIES UK (12, `market:'uk'`): `uk-heritage-cover` (script lớn `Traditional Hand-Smocked Childrenswear`), `uk-sketch-reality`, `uk-production-details`, `uk-qa` (giấy kẻ dòng, a `Q&A`, b2 câu hỏi), `uk-notes` (notes, top `Notes from the workshop`), `uk-how-to-order` (4 bước đánh số: `Send your sketch`, `Free 2D mock-up`, `Sample approval`, `Bulk in 45–60 days`), `uk-in-her-own-words` (feedback card), `uk-ready-to-ship`, `uk-sibling-sets` (2 vòm), `uk-fabric-notes` (2 cột), `uk-collection-cover` (ribbon-top navy chữ vàng), `uk-shipments` (toàn ảnh + dòng nhỏ navy). Các nhóm còn lại (FULL…SPEC) giữ 20 mẫu cũ không gắn KE (bỏ nhóm `KE` 5 mẫu, bỏ `spec-site` chữ k-embroidery → `lotussmock.com`), sửa màu cứng `#438D41/#243F93/#1B2A4A` trong mẫu sang `g.t.accent/g.t.ink`.
- `newSpec(id)` lấy `a/b2/top` từ `opts` của mẫu nếu có, không thì `LINES[i % LINES.length]`.

- [ ] **Step 1: Test `tests/series.test.mjs`**: mỗi thị trường `tpl()` có ≥ 12 mẫu `cat === SERIES` và ≥ 32 mẫu tổng; mọi `t.id` duy nhất; vẽ thử mỗi mẫu với stub canvas (ctx no-op có `measureText → {width: 10 * text.length}`, `createLinearGradient → {addColorStop(){}}`, `roundRect(){}`, `getImageData → {data: new Uint8ClampedArray(4)}`) và 1 ảnh giả (`Photo` stub `{ lo:{width:900,height:1200}, hi:{...}, edited:()=>({width:900,height:1200}), focus:[.5,.5], name:'a.jpg' }`) qua `renderSpec(newSpec(t.id), [photo], assets, .25, false)` không ném lỗi (Review Focus 2: 1 ảnh cho mẫu 2–4 ảnh). Grep `src/series.js` không có `15 pcs`, `$`, `k-embroidery`.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết `src/series.js`**, sửa studio.js/index.html/build.py.
- [ ] **Step 4: Chạy** `node --test tests/` → PASS. Trình duyệt: nhóm "Series page" US 12 ô, UK 12 ô, bấm vào mỗi ô mở được.
- [ ] **Step 5: Commit** `git add -A src tests build.py && git commit -m "Mau co dinh theo series page, tach US/UK; bo mau KE"`.

### Task 7: Nút làm mờ (tên khách, logo brand trên ảnh feedback)

**Files:**
- Create: `src/blur.js` (marker `/*__BLUR__*/` sau `/*__FABRIC__*/`), `tests/blur.test.mjs`
- Modify: `src/studio.js` (`imgBox` thêm nút), `src/index.html`, `build.py`.

**Interfaces:**
- `function blurMasked(data: Uint8ClampedArray, w: number, h: number, mask: Uint8Array, radius: number, passes = 3): void` – làm mờ hộp lặp `passes` lần chỉ ghi vào pixel `mask[i] > 0`, đọc từ bản sao gốc; alpha giữ nguyên.
- `function blurEditor(index: number, done: () => void)` – modal giống `fabricEditor` (dùng lại CSS `.fxModal/.fxBody/.fxCanvas`): canvas ảnh `lo`, cọ (bán kính 8–80 px khung xem trước, nút Xoá vùng), thanh "Độ mờ" 4–40 px (bán kính tính trên ảnh `hi` theo tỉ lệ), xem trước live; **Áp dụng**: ghi vào `photo.hi` và `photo.lo` (mask phóng theo tỉ lệ), `photo.cache.clear()`, `histCommit()`, `done()`. Phím: Esc đóng, Ctrl+Z trong modal xoá nét cuối (mask stack ≤ 20).
- Nút trong `imgBox`: `btn('🫧 Làm mờ (tên khách, logo)', () => blurEditor(s.main, () => photos()))`, chú thích "Mờ mềm theo quy tắc page: không che khối màu."

- [ ] **Step 1: Test `tests/blur.test.mjs`**: ảnh 20×20 nửa trái đen nửa phải trắng; mask chỉ cột 8–11 → sau `blurMasked(d, 20, 20, mask, 3)`: pixel (9,10) có giá trị trong khoảng 40..215 (đã mờ), pixel (2,10) vẫn 0 và (17,10) vẫn 255; alpha mọi pixel 255; mask toàn 0 → mảng không đổi.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Viết `src/blur.js`**, nối vào studio.js/index.html/build.py.
- [ ] **Step 4: Chạy** `node --test tests/` → PASS. Trình duyệt: mở ảnh, bấm Làm mờ, quét 1 vùng, Áp dụng, vùng mờ hiện trên mẫu; Ctrl+Z hoàn tác về ảnh gốc.
- [ ] **Step 5: Commit** `git add -A src tests build.py && git commit -m "Nut lam mo mem cho anh feedback (ten khach, logo brand)"`.

### Task 8: Chữ hướng dẫn, che mặt tuỳ chọn, phím tắt, dọn chuỗi KE trong app ảnh

**Files:**
- Modify: `src/studio.js`, `src/keys.js`, `src/fabric.js`, `tests/strings.test.mjs` (create).

- [ ] **Step 1: Test `tests/strings.test.mjs`**: đọc `src/*.js` + `src/index.html`; assert không match `/K-Embroidery|k-embroidery|KE Studio|ke-studio:|KE_|kho KE|kho content KE|MOQ là 15|15 pcs|Montserrat|Cormorant|#438D41|#243F93|#1B2A4A/i` ngoài các dòng bắt đầu bằng `/*` hoặc `//` chứa chữ "gốc".
- [ ] **Step 2: Chạy** → FAIL (liệt kê dòng).
- [ ] **Step 3: Sửa**: câu nhắc trong `textBox` → "Chỉ ghi điều có thật. MOQ 20 chiếc/mẫu, 45–60 ngày. Không ghi giá."; `coverBox` câu → "Tuỳ chọn. Page Lotus cho thấy mặt bé; chỉ che khi khách yêu cầu." và màu miếng che `#D3215C`; chip vị trí logo `'Giữa trên (chuẩn Lotus)'`; `userText` bỏ `'SWISS DOT FABRIC'`; `randomize` bỏ nhánh `ke-banner`; toast/help trong keys.js; header comment các file ghi "Lotus Studio (gốc: KE Studio / Vietlink)".
- [ ] **Step 4: Chạy** `node --test tests/` → PASS; `py build.py` OK.
- [ ] **Step 5: Commit** `git commit -am "Don chuoi KE trong app anh: huong dan MOQ 20, che mat tuy chon, phim tat"`.

### Task 9: Module video đổi nhận diện Lotus (mức tối thiểu)

**Files:**
- Modify: `video/src/engine.js`, `video/src/ui.js`, `video/src/media.js`, `video/src/capcut_fix.js`, `video/src/capcut.js` (nếu có tiền tố), `video/src/style.html`, `video/src/video.html`, `build.py` (`build_video`), `tests/video.test.mjs` (create).

**Interfaces (giá trị cố định):**
- engine.js: `LINES = ['WHOLESALE SMOCKED CHILDRENSWEAR', 'HAND SMOCKED IN VIETNAM', 'FROM SKETCH TO REALITY', 'FREE 2D MOCK-UP', 'LOW MOQ · 20 PCS/STYLE', 'FOR BRANDS ONLY', 'READY TO SHIP', 'CUSTOM YOUR COLLECTION', 'TRADITIONAL HAND-SMOCKED CHILDRENSWEAR', 'CHAT ON WHATSAPP']`; `SUBS = ['lotussmock.com', 'Let your boutique bloom', 'Handcrafted with the spirit of a mother']`; `PALETTE = {dark: '#011E46', red: '#D3215C', brand: '#D3215C', orange: '#F0C485', blush: '#FDE3EE', ivory: '#FDFAF0', char: '#2B2B2B', green: '#25D366'}` (giữ tên khoá); `HAIR` = `bishop` Smocked Bishop Dress · `dress` Hand Smocked Dress · `bubble` Smocked Bubble & Skirted Bubble · `sets` Smocked Sets & Sibling Sets · `babygrow` Smocked Babygrow · `pyjamas` Smocked Pyjamas · `custom` Your Design, Hand Smocked (desc/mood/tag tự viết, không giá, không cam kết); `HASHTAGS = ['#LotusSmocked', '#WholesaleKidswear', '#HandSmocked', '#lotussmockfactory', '#smockedclothing']`; `WATERMARK = 'Hand Smocked by Lotus Smock Factory'`; caption body `'Hand smocked in our factory in Vietnam. MOQ 20 pcs/style, free 2D mock-up, 45–60 day lead time.'`; outro chữ `['LOTUS', 'SMOCK', 'FACTORY']`, `lotussmock.com` thay `k-embroidery.com`; localStorage `ke_marks` → `lotus_marks`; `readKePref` đọc `lotus-studio:pref`.
- ui.js/media.js/capcut_fix.js: mọi khoá `ke_*` → `lotus_*`; placeholder `vd Ariana · Lotus Smock`; nút "Dùng lại logo Lotus"; tên file `Lotus_ban…`, `Lotus_<seed>.mp4`; tiền tố dự án CapCut `'Lotus Studio '`, `VL_PREFIX = /^Lotus Studio /`, file ghi chú `lotus-studio.json`, IndexedDB `lotus-studio-video`; thông báo "dự án Lotus Studio".
- style.html: `--brand:#D3215C; --bg:#FDFAF0;` header `#011E46`; `.tier` màu `#D3215C`/`#F0C485`; `accent-color` `#D3215C`.
- video.html: title "Lotus Studio · Tạo video", alt "Lotus Smock Factory".
- build.py `build_video`: `brand = {"dark": "#011E46", "accent": "#D3215C", ...}` giữ vị trí; fonts: `BrandHeavy` ← `assets/fonts/alice-latin.woff2` (weight 800 khai báo), `BrandBold` ← `assets/fonts/jost-latin.woff2` (700); xoá `assets/video/montserrat-*.woff2`.

- [ ] **Step 1: Test `tests/video.test.mjs`**: đọc `video/src/*.js`, `video/src/*.html`, `build.py`: assert không match `/K-Embroidery|k-embroidery|KE Studio|KE_|ke_[a-z]|ke-studio|kembroidery|15 pcs|MOQ 15|montserrat|#438D41|#243F93|#1B2A4A|#14203A/i` ngoài dòng ghi chú có chữ "gốc"; `engine.js` match `/MOQ 20 pcs\/style/` và `/lotussmock\.com/`; `node --check` từng file js.
- [ ] **Step 2: Chạy** → FAIL.
- [ ] **Step 3: Sửa** theo Interfaces.
- [ ] **Step 4: Chạy** `node --test tests/` → PASS; `py build.py` tạo `video/index.html`. Trình duyệt mở `video/`: header Lotus, chọn 1 ảnh làm cảnh, bấm tạo bản xem trước, không lỗi console.
- [ ] **Step 5: Commit** `git add -A video assets build.py tests && git commit -m "Video: doi nhan dien sang Lotus (mau, logo, font, cau chu, dong san pham, CapCut prefix)"`.

### Task 10: Build, kiểm tra trình duyệt, memory

**Files:**
- Create: `.claude/launch.json` (server tĩnh `python -m http.server 8765`, name `lotus`), `tests/README.md` (cách chạy `node --test tests/`).
- Modify: `README.md` (mục "Phát triển": `py build.py`, `node --test tests/`, chép font thương mại vào `assets/fonts/`), `.gitignore` (bỏ qua `dist/`? KHÔNG: dist được commit để tải một file — giữ như cũ).

- [ ] **Step 1:** `py build.py` → `dist/Lotus-Studio.html`, `index.html`, `video/index.html`; `node --test tests/` tất cả PASS.
- [ ] **Step 2:** Mở `http://localhost:8765/` (preview_start name `lotus`); kịch bản: tải 2 ảnh; US Khám phá cuộn; chọn mẫu `us-sketch-reality`; đổi logo navy; nhập tên + số WhatsApp; Tải ảnh → ảnh 2160×2700, có logo, chữ chân, ô WhatsApp "Ms. …"; đổi UK → thư viện đổi; mở `uk-qa`; Làm mờ một vùng; tải. Console không lỗi. Chụp 2 ảnh màn hình (US, UK) vào scratchpad để báo cáo.
- [ ] **Step 3:** Mở `/video/`: tạo 1 bản xem trước với 1 ảnh, không lỗi.
- [ ] **Step 4:** Cập nhật memory `lotus-rebrand-of-ke-studio.md` (trạng thái: đã đổi xong lõi; còn giai đoạn 2 Canva).
- [ ] **Step 5: Commit** `git add -A && git commit -m "Build Lotus Studio, kiem tra trinh duyet, huong dan phat trien"`.

---

## Tự kiểm tra (self-review)

- Spec §2 mục tiêu: nút US/UK (T4), kho mẫu riêng (T2, T5, T6), khổ 4:5 (T4), giữ tính năng cũ (không đụng fabric/keys ngoài chuỗi – T8). §3 ràng buộc: stdlib (T3), font fallback (T3), logo nút (T3). §5.1 bảng nhận diện: màu/font/logo/chữ chân/giọng/WhatsApp (T2, T3, T4). §5.2: market dimension (T2), motif Lotus + bố cục series (T5), mẫu cố định (T6), mùa (T2), câu chữ + số liệu (T1, T2). §5.3: làm mờ (T7), tên sale (T4), 4:5 + 2160 (T4), che mặt tuỳ chọn (T8). §5.4 video (T9). §5.5 tên/đường dẫn (T3). §6 tối thiểu 25/10/12 (T5 test ≥ 30/14/16).
- Tên dùng xuyên suốt: `MARKETS`, `MARKET`, `setMarket`, `MARKET_IDS`, `waText`, `tpl()`, `genCount()`, `LOTUS_LOGOS`, `assets.logos`, `spec.logo`, `PREF.waName`, `blurMasked`, `blurEditor`, `loadSrc(files, names, storage?)`.
- Giai đoạn 2 (đẩy lên Canva) không nằm trong kế hoạch này; làm kế hoạch riêng sau khi app ổn định.
