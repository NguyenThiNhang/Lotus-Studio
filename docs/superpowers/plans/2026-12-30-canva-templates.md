# Kho mẫu từ layer Canva + Gửi vào Canva — kế hoạch thực hiện

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** App vẽ lại 914 trang Canva của Lotus từ dữ liệu layer, cho sale phái sinh (ảnh, chữ, logo, WhatsApp), xuất JPG/PPTX nhiều lớp và gửi vào Canva.

**Architecture:** Dữ liệu mẫu (`tpl/*.json`, sinh bởi `tools/build_tpl.py` từ `../canva/`) + renderer Canvas 2D thuần (`src/canvas_tpl.js`) + lớp phái sinh/UI trong `src/studio.js` + PPTX writer (`src/pptx.js`) + Worker Cloudflare (`worker/`).

**Tech Stack:** JS thuần trong trình duyệt, Python stdlib cho tool, Node `node:test`, Cloudflare Worker JS.

**Spec:** docs/superpowers/specs/2026-12-30-canva-templates-design.md

## Global Constraints
- Không npm/framework trong app; test `node --test tests/`; build `py build.py`.
- Trang 1080×1350; xuất 2160×2700 JPG .93.
- Không hard-code số WhatsApp/tên sale; chữ có giá bị bỏ trống; chữ Việt nội bộ không vào mẫu.
- Commit tiếng Việt không dấu, trailer `Co-Authored-By: Claude Fable 5.1 <noreply@anthropic.com>`.

## Review Focus
1. Text box dài hơn khung (chữ người dùng gõ dài) → phải gói dòng, không tràn ngang; được phép tràn dọc như Canva.
2. Mẫu có phần tử `unsupported`/`embed`/table → vẽ bỏ qua phần tử đó, không ném lỗi, trang vẫn ra.
3. Chưa có bitmap hoạ tiết (`assets/canva/` trống) → vẽ ghost, không lỗi ảnh hỏng, thumbnail vẫn ra.
4. Người dùng chưa tải ảnh / ít ảnh hơn số ô → ô trống có nhãn "Ảnh n", xuất vẫn được.
5. Bản một file (file://) không fetch được `tpl/` → thông báo rõ, các mẫu tự do vẫn chạy.

---

### Task 1: build_tpl.py — rút gọn trang + catalogue vai trò
**Files:** Create `tools/build_tpl.py`, `tools/test_build_tpl.py`, `tpl/catalog.overrides.json`; Output `tpl/uk.json`, `tpl/us.json`, `tpl/catalog.json`.
**Interfaces:** Produces `tpl/<market>.json = [{src:'uk:17', w:1080, h:1350, bg:{color, media:{id, box:[l,t,w,h,rot]}}, els:[...]}]`,
element: `{t:'text'|'rect'|'shape'|'line'|'group', x,y,w,h, rot, op, role?:'photo'|'logo'|'wa'|'decor'|'price', ...}`;
text: `{runs:[{s:'chars', f:'fontRef', sz, b:1?, i:1?, c:'#hex', al:'start|center|end|justify', lh, ls, lm:'bulleted'?}]}`;
rect: `{img:{id, box:[l,t,w,h,rot], flip:[x,y], rc:{from:to}}|fill:'#hex', st:[weight,'#hex']}`; shape: `{vb:[w,h], paths:[{d, fill:'#hex'|{img}, st:[w,c], cr}]}`;
line: `{a:[x,y], b:[x,y], st:[w,c]}`; group: `{kids:[...]}`. `tpl/catalog.json = {'uk:17': {family, title, series, skip?, roles:{elIdx:role}}}`.
- [ ] Viết `tools/test_build_tpl.py` (unittest): `prune_page` giữ hình học/màu/font làm tròn 2 chữ số, bỏ id/locator_id/nineSlice; `roles_for` gán logo cho MAHbcSnobCk, photo cho rect ảnh ≥6% không recolor, wa cho "whatsapp: +84…", price cho "$"; `skip_reason` cho trang 1 và chữ Việt.
- [ ] Chạy `py -m unittest tools/test_build_tpl.py` → FAIL (module thiếu).
- [ ] Viết `tools/build_tpl.py` với `prune_page(page)`, `roles_for(page)`, `skip_reason(page, idx, prev)`, `main(src_root, out_dir)`; family = chữ ký cấu trúc thô (kiểu+lưới 40px, không chữ); title = chữ lớn nhất trang; series từ overrides.
- [ ] Chạy test → PASS; chạy `py tools/build_tpl.py ../canva tpl` → in số trang mỗi thị trường, số skip.
- [ ] Commit.

### Task 2: renderer hình học (nền, rect, shape, line, group)
**Files:** Create `src/canvas_tpl.js`, `tests/ctxrec.mjs`, `tests/canvas_tpl.test.mjs`.
**Interfaces:** `drawPage(ctx, page, S, env)`; `env = {assets: {key→Image|canvas}, photos: {slotIdx→canvas}, logo: Image, fonts: ready, ghost: '#011e46'}`; `elKey(el)` → asset key `id` hoặc `id|from>to`.
- [ ] Test: `drawPage` với trang 2 rect (1 đổ màu, 1 ảnh có imageBox lệch) ghi lại lời gọi ctx: `fillRect` đúng toạ độ ×S, `drawImage` với dx,dy,dw,dh = imageBox×S, `rotate` theo rotation (độ→rad), `globalAlpha`. Shape 64×64 path → `Path2D` + `scale(w/64,h/64)`; line → `moveTo/lineTo` với lineWidth. Phần tử `unsupported` → không lỗi.
- [ ] Chạy → FAIL. Viết renderer. Chạy → PASS. Commit.

### Task 3: bố cục chữ
**Files:** Modify `src/canvas_tpl.js`; Test `tests/text_layout.test.mjs`.
**Interfaces:** `layoutText(runs, width, measure)` → `{lines:[{y, h, items:[{x, run, text}], align}], height}`; `measure(text, run)` → px. `drawText(ctx, el, S, env)`.
- [ ] Test (measure giả 10px/ký tự, ls=0): gói dòng theo width; `\n` xuống dòng; justify giãn khoảng trắng trừ dòng cuối; bullet thụt 1.2em; letterSpacing cộng (n−1)×ls×size; run đậm giữ font riêng; center/end tính x.
- [ ] FAIL → viết → PASS. Commit.

### Task 4: font và phái sinh
**Files:** Modify `src/canvas_tpl.js`, `src/brand.js` (FONT_REFS), `src/index.html` (Google Fonts link); Test `tests/derive.test.mjs`.
**Interfaces:** `FONT_REFS[ref] = {family, fb}`; `fontFor(run)` → CSS font string; `derive(page, spec, env)` → trang đã thay: ô photo vẽ ảnh người dùng cover-fit (`spec.photos[slot]`, `spec.trans[slot]`), logo → `env.logoImg`, wa → `waText`, price → ''; `spec.texts[elIdx]` thay chữ run đầu, giữ kiểu.
- [ ] Test: `fontFor({f:'YALBszUSD-E,0', sz:40, b:1})` = `'bold 40px Alice, Georgia, serif'`; derive thay wa/price/text; photo slot chưa gán → `ghost`.
- [ ] FAIL → viết → PASS. Commit.

### Task 5: nạp dữ liệu + kho mẫu + trình sửa trong studio
**Files:** Modify `src/studio.js`, `src/index.html`, `src/keys.js` (tên file xuất `Lotus_UK_c17_…`); Test `tests/studio_canva.test.mjs`.
**Interfaces:** `loadTplMarket(id)` → Promise pages (cache, fetch `tpl/${id}.json`; lỗi → thông báo); `CANVA = 'Mẫu Canva'` cat đầu; spec `{layout:'canva', tpl:'uk:17', photos:{}, trans:{}, texts:{}, …}`; `renderSpec` rẽ nhánh sang `drawPage(derive(...))`; `newCanvaSpec(src)`.
- [ ] Test: `newCanvaSpec` tạo spec đủ trường; `renderSpec` với spec canva gọi drawPage (stub) và trả canvas đúng kích thước; `exportName` chứa `c17`.
- [ ] FAIL → viết: gallery lazy theo series/tìm chữ; editor: chips ô ảnh/ảnh, zoom/kéo, textarea từng ô chữ, logo, WhatsApp, Tải JPG, Áp dụng cả loạt; "Mẫu tự do" cho kho cũ → PASS. Build `py build.py`, mở trình duyệt kiểm UK p17 và US một trang có group. Commit.

### Task 6: PPTX nhiều lớp
**Files:** Create `src/pptx.js`; Test `tests/pptx.test.mjs`.
**Interfaces:** `zipStore(files:[{name, data:Uint8Array}])` → Uint8Array; `buildPptx(page, spec, env)` → Promise<Blob>; `EMU=9525`.
- [ ] Test: `zipStore` cho ra chữ ký PK, central directory đọc lại được tên/CRC; `buildPptx` với trang text+rect → zip có `ppt/slides/slide1.xml` chứa `<a:t>`, `p:pic`, `[Content_Types].xml`, slide size 10287000×12858750.
- [ ] FAIL → viết → PASS. Nút "Tải PPTX nhiều lớp" trong editor. Commit.

### Task 7: Gửi vào Canva (Worker + client)
**Files:** Create `worker/src/index.js`, `worker/wrangler.jsonc`, `worker/README.md`, `src/canva_push.js`; Test `tests/canva_push.test.mjs`, `worker/test/worker.test.mjs`.
**Interfaces:** Worker routes `/auth/start`, `/auth/callback`, `/me`, `/import` (multipart `file`, `title`), `/move`; client `pushToCanva(blob, title, {base})` → `{edit_url}` hoặc ném lỗi có hướng dẫn; cài đặt `PREF.canvaWorker`.
- [ ] Test client: không có base → lỗi "Chưa cấu hình"; 401 → mở auth. Test Worker: `/import` không cookie → 401; PKCE verifier/challenge đúng S256.
- [ ] FAIL → viết → PASS. Commit.

### Task 8: bitmap hoạ tiết từ PPTX xuất + ghost
**Files:** Create `tools/pptx_assets.py`, `tools/test_pptx_assets.py`; Modify `src/canvas_tpl.js` (nạp `assets/canva/manifest.json`, ghost khi thiếu).
- [ ] Test: khớp picture (EMU→px) với phần tử ±2px; ghi `manifest.json {key: file, fonts: {ref: name}}`; ghost vẽ roundRect 8% khi thiếu asset.
- [ ] FAIL → viết → PASS. Commit.

### Task 9: build, tài liệu, kiểm toàn bộ
- [ ] `build.test.mjs`: dist có `tpl/` không cần nhúng; README/BRAND.md mục kho Canva, giấy phép nội dung, cách lấy asset, cách cấu hình Worker; `node --test tests/` toàn bộ PASS; `py build.py`; kiểm trình duyệt; push `main`.
