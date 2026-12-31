/* Lotus video studio (gốc: video studio Vietlink), engine. Everything runs on the viewer's device; videos are never uploaded.
   A video is described by an edit list (EDL): ordered segments of the user's clips, each with its trim, speed, camera
   move and incoming transition, plus texts, a colour look and optional intro/outro cards. The preview plays the EDL live
   on a canvas; only Export encodes it to MP4. The same draw code serves both, so what you see is what you get.

   Bản Lotus (31/12/2026): mọi quy tắc dựng rút từ 34 video thành phẩm của Lotus Smock Factory (dọc 1080×1920, 11–86 s,
   trung vị 27 s): logo hồng giữa đầu khung trên mọi cảnh; cắt thẳng là chính, thỉnh thoảng mờ chồng; không intro nền tối,
   không glitch/whip/flash/sọc/vệt sáng/hạt phim; chữ serif hồng viền trắng hoặc ô hồng chữ trắng in hoa; outro là thẻ
   kem có logo, hai dòng giới thiệu, lời mời nhắn tin, WhatsApp và tên tài khoản, dài 2,8 s. Ba nhịp dựng (PACES) đo từ
   phân bố độ dài cảnh thật: thong thả (1–4 cảnh dài), vừa (6–12 cảnh ~2 s), nhanh (cảnh mở 3–5 s rồi cắt 0,4–0,9 s).
   Brand rules: wording only from the lists below (no prices, no promises), colours only from the brand palette, logo and
   WhatsApp drawn on every body frame, the WhatsApp number is the user's own (shared with the photo app). */

const OUT_W = 1080, OUT_H = 1920, FPS = 30;
const LINES = ['WHOLESALE SMOCKED CHILDRENSWEAR', 'HAND SMOCKED IN VIETNAM', 'FROM SKETCH TO REALITY', 'FREE 2D MOCK-UP', 'LOW MOQ · 20 PCS/STYLE', 'FOR BRANDS ONLY', 'READY TO SHIP', 'CUSTOM YOUR COLLECTION', 'TRADITIONAL HAND-SMOCKED CHILDRENSWEAR', 'CHAT ON WHATSAPP'];
const SUBS = ['lotussmock.com', 'Let your boutique bloom', 'Handcrafted with the spirit of a mother'];
/* Câu hỏi/mở đầu kiểu Lotus (ô hồng, chữ trắng in hoa) và caption serif hồng, lấy theo video thật của xưởng. */
const HOOKS = ['CAN EVERY MANUFACTURER TRULY BRING YOUR DESIGN TO LIFE?', 'FROM SKETCH TO CUSTOMER FEEDBACKS', 'YOUR SIGN TO PROMOTE YOUR BUSINESS!', 'WHAT A HAND SMOCKED DRESS LOOKS LIKE BEFORE IT IS A DRESS', 'HOW WE SMOCK ONE DRESS, BY HAND', 'A DAY AT OUR SMOCKING FACTORY', 'FROM YOUR SKETCH TO A SAMPLE YOU CAN HOLD', 'WHY BOUTIQUES CHOOSE HAND SMOCKING'];
const CAPTIONS = ['hand-smocking therapy', 'a day at the factory', 'from sketch to reality', 'stitch by stitch, by hand', 'the quintessence of Vietnamese handwork', 'sampling day', 'made for your boutique', 'packing your order'];
const BYLINE = 'by Lotus Smock Factory';
const THANKS = () => 'THANK YOU FOR YOUR TRUST AND PARTNERSHIP THROUGHOUT ' + new Date().getFullYear() + '!';
const OUTRO_LINES = ['Wholesale Smocked Clothing Factory,', 'High Quality Hand Smocked Dresses'];
const OUTRO_CTA = 'DM NOW FOR YOUR FIRST ORDER:';
/* Màu Lotus (BRAND.md): navy, hồng Lotus, vàng kem, hồng phấn, kem. Tên khoá giữ như gốc. */
const PALETTE = {dark: '#011E46', red: '#A8123F', brand: '#D3215C', orange: '#F0C485', blush: '#FDE3EE', ivory: '#FDFAF0', cream: '#F7F1E6', char: '#2B2B2B', green: '#25D366'};
const WA_DEFAULT = '';
/* Số WhatsApp không cố định: mỗi người tự nhập, dùng chung với phần Tạo ảnh (lotus-studio:pref). Để trống thì không in số. */
const readLotusPref = () => { try { return JSON.parse(localStorage.getItem('lotus-studio:pref') || '{}') || {}; } catch (e) { return {}; } };
const saveWa = v => { try { const p = readLotusPref(); p.waNumber = v; if (v) p.wa = true; localStorage.setItem('lotus-studio:pref', JSON.stringify(p)); } catch (e) {} };
BRAND.number = (readLotusPref().waNumber || '').trim();

/* Loại clip: chỉ còn vai trò chọn đoạn (cảnh động lấy lúc sôi nổi, cảnh tĩnh lấy lúc ổn định) và nhãn cho người dùng. */
const TYPES = {
  A: {name: 'Bày phẳng, ma-nơ-canh (gần như đứng yên)'},
  B: {name: 'Cận tay nghề: smock, thêu, may'},
  C: {name: 'Máy chuyển động: bé mặc thử, lia qua xưởng'},
  D: {name: 'Xưởng may, QC, đóng gói'},
};
/* Ba nhịp dựng đo từ 34 video Lotus: tổng độ dài, số cảnh, độ dài cảnh. */
const PACES = {
  slow: {name: 'Thong thả', hint: '1–4 cảnh dài 6–20 s, cắt thẳng hoặc mờ chồng, như video "một ngày ở xưởng".'},
  mid: {name: 'Nhịp vừa', hint: '6–12 cảnh khoảng 2 s, cắt thẳng là chính, thỉnh thoảng mờ chồng. Nhịp hay gặp nhất của Lotus.'},
  fast: {name: 'Nhanh', hint: 'Cảnh mở 3–5 s rồi cắt dồn 0,4–0,9 s, chỉ cắt thẳng, không quay chậm.'},
};
const MOVES = {still: 'Đứng yên', zoomIn: 'Zoom vào chậm', zoomOut: 'Zoom ra chậm', panL: 'Trượt sang trái', panR: 'Trượt sang phải'};
const TRANS = {cut: 'Cắt thẳng', fade: 'Mờ chồng', dip: 'Sáng kem rồi hiện'};
const SEG_FX = {none: 'Không', freeze: 'Dừng hình cuối đoạn'};
const LOOKS = {none: 'Gốc', soft: 'Mềm', bright: 'Trong trẻo', clean: 'Sáng sạch', lotus: 'Hồng kem Lotus'};
const TEXT_STYLES = {caption: 'Caption serif hồng', plate: 'Ô hồng chữ trắng', title: 'Tiêu đề sản phẩm', account: 'Dòng nhỏ dưới (tài khoản, by…)', small: 'Chữ nhỏ in hoa', plain: 'Chữ trắng bóng mờ', desc: 'Mô tả', watermark: 'Chữ chìm'};
const TEXT_ANIMS = {none: 'Không', fade: 'Hiện dần', rise: 'Trồi lên', type: 'Gõ chữ', words: 'Từng chữ'};
const TEXT_POS = {low: 'Dưới', mid: 'Giữa', high: 'Trên'};
const INTROS = {logo: 'Logo trên cảnh đầu (kem mờ)', card: 'Thẻ kem + logo'};
const OUTROS = {card: 'Thẻ kem + WhatsApp', split: 'Cảnh cuối + thẻ kem', wash: 'Thẻ kem mờ trên cảnh cuối'};


/* ---------- danh mục sản phẩm Lotus Smock Factory (thay cho 9 kiểu tóc của bản gốc) ----------
   Tên hằng HAIR và các hàm hair* giữ như bản gốc để ít sửa mã; nội dung là hàng smock. title: dòng tiêu đề lớn
   (+ ghi thêm tuỳ ý, vd mã mẫu); desc: chỉ điều nhìn thấy được, không giá, không cam kết; mood: dòng đầu caption. */
const HAIR = {
  bishop: {name: 'Bishop', title: 'Smocked Bishop Dress', desc: 'Hand smocked neckline, soft and roomy fit', mood: 'Classic, Sweet & Timeless', tag: '#bishopdress'},
  dress: {name: 'Đầm smock', title: 'Hand Smocked Dress', desc: 'Hand smocked bodice with a full twirl skirt', mood: 'Pretty, Twirly & Made by Hand', tag: '#smockeddress'},
  bubble: {name: 'Bubble, skirted bubble', title: 'Smocked Bubble & Skirted Bubble', desc: 'Hand smocked chest with snaps for easy changes', mood: 'Cute, Comfy & Easy to Wear', tag: '#smockedbubble'},
  sets: {name: 'Set, sibling set', title: 'Smocked Sets & Sibling Sets', desc: 'Matching hand smocked pieces for brothers and sisters', mood: 'Sweet, Matching & Made by Hand', tag: '#siblingset'},
  babygrow: {name: 'Babygrow', title: 'Smocked Babygrow', desc: 'Hand smocked yoke on soft cotton, snaps for easy changes', mood: 'Soft, Gentle & Newborn Ready', tag: '#smockedbabygrow'},
  pyjamas: {name: 'Pyjamas', title: 'Smocked Pyjamas', desc: 'Hand smocked top with a cosy matching bottom', mood: 'Cosy, Classic & Made by Hand', tag: '#smockedpyjamas'},
  custom: {name: 'Mẫu riêng của khách', title: 'Your Design, Hand Smocked', desc: 'Your sketch, hand smocked and embroidered by our team', mood: 'From Sketch to Reality', tag: '#customsmocking'},
};
const HASHTAGS = ['#LotusSmocked', '#WholesaleKidswear', '#HandSmocked', '#lotussmockfactory', '#smockedclothing'];
const WATERMARK = 'Hand Smocked by Lotus Smock Factory';
/** Tiêu đề: tên dòng sản phẩm + phần ghi thêm (mã mẫu, size…) nếu có. */
const hairTitle = (key, extra) => { const h = HAIR[key]; return h ? h.title + (extra ? ' \u00B7 ' + extra : '') : ''; };
/** Caption gợi ý: dòng sản phẩm, mô tả, thông tin đúng (MOQ 20/mẫu, mock-up 2D miễn phí, 45–60 ngày), WhatsApp, hashtag. */
function hairCaption(key, extra, account) {
  const h = HAIR[key], tags = [...HASHTAGS, h ? h.tag : '#smockeddress'];
  const head = h ? h.title.toUpperCase() + (extra ? ' \u00B7 ' + extra : '') + ' \u2013 ' + h.mood + ' \u2728' : 'HAND SMOCKED CLOTHING \u2013 Direct From Our Factory \u2728';
  const body = (h ? h.desc + '. ' : '') + 'Hand smocked in our factory in Vietnam. MOQ 20 pcs/style, free 2D mock-up, 45–60 day lead time.';
  const wa = BRAND.number ? 'Chat on WhatsApp: ' + BRAND.number : 'Chat with us on WhatsApp';
  return [head, '', body, wa + (account ? ' \u00B7 ' + account : ''), '', tags.join(' ')].join('\n');
}

/* ---------- logo and WhatsApp settings (per device) ----------
   Default = the places in brand.json (Lotus: logo hồng giữa đầu khung như video thật). The user can hide either, move it
   to a corner, resize it, change its opacity and upload their own logo. Saved in this browser; the video and the CapCut
   project both use marksLayout(). */
const MARKS_DEFAULT = {logo: {on: true, corner: 'tc', width: BRAND.logo.width, opacity: BRAND.logo.opacity}, wa: {on: true, corner: 'bc', size: BRAND.whatsapp.size, opacity: BRAND.whatsapp.opacity}};
let MARKS = JSON.parse(JSON.stringify(MARKS_DEFAULT));
try { const m = JSON.parse(localStorage.getItem('lotus_marks') || 'null'); if (m && m.logo && m.wa) MARKS = {logo: {...MARKS.logo, ...m.logo}, wa: {...MARKS.wa, ...m.wa}}; } catch (e) {}
const saveMarks = () => { try { localStorage.setItem('lotus_marks', JSON.stringify(MARKS)); } catch (e) {} };
const CORNERS = {tl: 'Trên trái', tc: 'Trên giữa', tr: 'Trên phải', bl: 'Dưới trái', bc: 'Dưới giữa', br: 'Dưới phải'};
/** Pixel boxes of the logo and the WhatsApp line on the 1080x1920 frame. */
function marksLayout(measure) {
  const L = MARKS.logo, Q = MARKS.wa, img = typeof ASSET_IMG !== 'undefined' ? ASSET_IMG.logo : null;
  const lw = L.width, lh = img ? Math.round(img.naturalHeight * lw / img.naturalWidth) : Math.round(lw * .46);
  const side = BRAND.logo.left, top = BRAND.logo.top, bottom = 300;
  const place = (corner, w, h) => ({x: corner[1] === 'l' ? side : corner[1] === 'r' ? OUT_W - side - w : (OUT_W - w) / 2, y: corner[0] === 't' ? top : OUT_H - bottom - h});
  const size = Q.size, gap = Math.round(size * .3), tw = measure ? measure(BRAND.number, size) : BRAND.number.length * size * .56, ww = size + gap + tw;
  const lo = place(L.corner, lw, lh), wo = place(Q.corner, ww, size);
  if (L.on && Q.on && L.corner === Q.corner) wo.y = L.corner[0] === 't' ? lo.y + lh + 18 : lo.y - size - 18;
  return {logo: L.on ? {...lo, w: lw, h: lh, opacity: L.opacity} : null, wa: Q.on && BRAND.number ? {...wo, w: ww, size, gap, opacity: Q.opacity} : null};
}

/* ---------- random numbers that depend only on the seed ---------- */
function rng(seed) {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  return {f, n: (x, y) => x + (y - x) * f(), i: (x, y) => x + Math.floor(f() * (y - x + 1)), pick: arr => arr[Math.floor(f() * arr.length)], yes: p => f() < p};
}
const newSeed = () => (Math.random() * 4294967296) >>> 0;
const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const lerp = (a, b, k) => a + (b - a) * k;
const ease = p => p < .5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;

/* ---------- clip analysis and type detection ---------- */
/* Tâm cụm đo trên 169 cảnh (≥ 1 s) cắt từ 34 video thành phẩm của Lotus (k-means 3 cụm trên 4 đặc trưng chuẩn hoá:
   chuyển động trung bình, tỉ lệ giữa/mép, độ giật, lia ngang). A = gần như đứng yên (sản phẩm bày, treo), B = cầm máy
   ổn định quay cận tay nghề, C = máy chuyển động (lia qua xưởng, bé mặc thử). D (xưởng rộng) chỉ do người dùng chọn hoặc
   theo luật lia mạnh. Kết quả luôn báo "đoán, bạn kiểm tra lại". */
const CENTROIDS = {"mean": [15.4603, 1.2989, 0.8831, 1.3468], "std": [8.2003, 0.6641, 0.6355, 0.9369], "A": [2.0527, 3.2922, 1.0982, 0.7183], "B": [11.9644, 1.1632, 1.0732, 0.7133], "C": [22.2401, 1.0664, 0.6159, 2.2202], "ceA": 1.0, "panD": 3.2};
/*__CLASSIFIER__*/
async function analyseClip(clip) {
  const W = 64, H = 36, track = clip.track, end = Math.min(clip.duration, 20), times = [];
  for (let t = .1; t < end; t += .2) times.push(t);
  const sink = new MB.CanvasSink(track, {width: W, height: H, fit: 'fill', poolSize: 2});
  const frames = [];
  for await (const w of sink.canvasesAtTimestamps(times)) {
    if (!w) continue;
    const d = w.canvas.getContext('2d', {willReadFrequently: true}).getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = .299 * d[i * 4] + .587 * d[i * 4 + 1] + .114 * d[i * 4 + 2];
    frames.push(g);
  }
  if (frames.length < 4) return {type: 'B', sure: false, motion: [], feats: null};
  const perStep = [];
  let cSum = 0, cN = 0, eSum = 0, eN = 0, all = 0, allN = 0;
  const shifts = [];
  for (let k = 1; k < frames.length; k++) {
    const a = frames[k - 1], b = frames[k]; let s = 0;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const v = Math.abs(b[y * W + x] - a[y * W + x]); s += v;
      if (y >= 9 && y < 27 && x >= 16 && x < 48) { cSum += v; cN++; }
      if (x < 12 || x >= W - 12) { eSum += v; eN++; }
    }
    all += s; allN += W * H; perStep.push(s / (W * H));
    const pa = new Float32Array(W), pb = new Float32Array(W);
    for (let x = 0; x < W; x++) { let sa = 0, sb = 0; for (let y = 0; y < H; y++) { sa += a[y * W + x]; sb += b[y * W + x]; } pa[x] = sa / H; pb[x] = sb / H; }
    let best = 0, bestErr = Infinity;
    for (let sh = -6; sh <= 6; sh++) { let err = 0; for (let x = 8; x < W - 8; x++) err += Math.abs(pa[(x - sh + W) % W] - pb[x]); if (err < bestErr) { bestErr = err; best = sh; } }
    shifts.push(Math.abs(best));
  }
  const mean = all / allN, ce = (cSum / cN) / (eSum / eN + 1e-3);
  const mm = perStep.reduce((p, v) => p + v, 0) / perStep.length, sd = Math.sqrt(perStep.reduce((p, v) => p + (v - mm) ** 2, 0) / perStep.length);
  const pan = shifts.reduce((p, v) => p + v, 0) / shifts.length, f = [mean, Math.min(ce, 6), sd / (mm + 1e-3), pan];
  const z = v => v.map((x, i) => (x - CENTROIDS.mean[i]) / CENTROIDS.std[i]), zf = z(f), dist = c => Math.hypot(...z(c).map((x, i) => x - zf[i]));
  const ds = ['A', 'B', 'C'].map(k => [dist(CENTROIDS[k]), k]).sort((p, q) => p[0] - q[0]);
  let type = ds[0][1], ai = false;
  if (AI.on && AI.model) {
    /* Image AI on: logistic regression over the 4 motion numbers and the 512 CLIP numbers (see CLASSIFIER). */
    const x = [...f, ...(await clipEmbedding(clip))];
    let score = CLASSIFIER.b; for (let i = 0; i < x.length; i++) score += (x[i] - CLASSIFIER.mean[i]) / CLASSIFIER.std[i] * CLASSIFIER.w[i];
    type = score > 0 ? 'C' : 'B'; ai = true;
  }
  /* Lia ngang mạnh và chuyển động dàn đều mép: lia rộng qua xưởng. */
  if (!ai && ce < CENTROIDS.ceA && pan > CENTROIDS.panD) type = 'D';
  /* Motion per half second, used to pick the liveliest or steadiest moments for each template. */
  const motion = [];
  for (let k = 0; k < perStep.length; k += 2.5) motion.push(perStep[Math.floor(k)] || 0);
  return {type, sure: false, motion, feats: f, ai};
}

/* ---------- template generator ---------- */
/** Builds one edit list from a seed. opts.pace: 'slow' | 'mid' | 'fast' (PACES), opts.hook (ô hồng câu hỏi đầu video),
    opts.dayNo (số thứ tự loạt "N / 365"), opts.hair/inches/account/watermark, opts.intro/outro/audio. */
function generate(seed, clips, opts = {}) {
  const r = rng(seed), pace = PACES[opts.pace] ? opts.pace : 'mid', body = [];
  const usable = clips.filter(c => c.duration > .8);
  if (!usable.length) throw new Error('Chưa có clip nào dùng được.');
  const order = usable.map((c, i) => i);
  for (let i = order.length - 1; i > 0; i--) { const j = r.i(0, i); [order[i], order[j]] = [order[j], order[i]]; }
  const used = usable.map(() => []);
  /* Độ dài cảnh mong muốn theo nhịp; cảnh ảnh tĩnh không quá 5 s. */
  let wants = [];
  if (pace === 'slow') { const n = r.i(1, Math.min(4, Math.max(1, usable.length * 2))), target = r.n(18, 40); wants = Array.from({length: n}, () => target / n * r.n(.8, 1.2)); }
  else if (pace === 'mid') { const n = r.i(7, 11), target = r.n(21, 31), raw = Array.from({length: n}, () => r.yes(.15) ? r.n(5, 8) : r.n(1.7, 4)), sum = raw.reduce((p, v) => p + v, 0); wants = raw.map(v => v * target / sum); }
  else { const target = r.n(20, 34); wants = [r.n(3, 5)]; let t = wants[0]; while (t < target && wants.length < 60) { const v = r.yes(.12) ? r.n(1.5, 2.5) : r.n(.4, .9); wants.push(v); t += v; } }
  let n = 0;
  for (const want of wants) {
    const ci = order[n % order.length], clip = usable[ci], photo = !!clip.photo;
    const slow = pace !== 'fast' && !photo && clip.fps >= 50 && clip.type === 'C' && r.yes(.35), speed = slow ? .5 : 1;
    let len = Math.min(photo ? Math.min(want, 5) : want, clip.duration - .4);
    len = Math.max(pace === 'fast' ? .35 : 1.2, len);
    const srcLen = len * speed;
    if (srcLen > clip.duration - .2) { n++; continue; }
    const start = pickWindow(r, clip, srcLen, used[ci], clip.type);
    used[ci].push([start, start + srcLen]);
    /* Lotus: cảnh quay giữ nguyên máy (đứng yên), thỉnh thoảng zoom chậm; ảnh: hiện trọn khung, chỉ zoom/lia rất nhẹ. */
    const PM = ['still', 'zoomIn', 'zoomOut', 'panL', 'panR'];
    let move = 'still', amt = 0;
    if (photo) { move = r.pick(PM); amt = Math.min(.05, r.n(.03, .05)); }
    else if (pace !== 'fast' && r.yes(.3)) { move = r.pick(['zoomIn', 'zoomOut']); amt = r.n(.04, .07); }
    let trans = 'cut';
    if (body.length) {
      if (pace === 'slow') trans = r.yes(.5) ? 'fade' : 'cut';
      else if (pace === 'mid') trans = r.yes(.2) ? 'fade' : r.yes(.05) ? 'dip' : 'cut';
    }
    const tDur = trans === 'cut' ? 0 : Math.min(pace === 'slow' ? .7 : .5, len * .4, body.length ? body[body.length - 1].len * .4 : 1);
    body.push({clip: clip.id, start, len, speed, move, amt, trans, tDur, fx: 'none', fit: photo ? 'contain' : 'cover'});
    n++;
  }
  if (!body.length) throw new Error('Clip quá ngắn để dựng theo nhịp này.');
  /* Màu: footage Lotus sáng, mềm, ít bão hoà → giữ gốc hoặc chỉ nâng nhẹ. */
  const look = r.yes(.4) ? 'none' : r.pick(['soft', 'bright', 'clean', 'lotus']), lookAmt = look === 'none' ? 0 : r.n(.3, .6);
  const texts = [];
  const len = totalLength(body), hair = HAIR[opts.hair], account = (opts.account || '').trim(), dayNo = String(opts.dayNo || '').trim();
  const anim = () => r.pick(['fade', 'fade', 'rise', 'none']);
  const hook = opts.hook === true || (opts.hook !== false && pace !== 'slow' && r.yes(.6));
  if (hook) texts.push({text: r.pick(HOOKS), start: .3, end: Math.min(5.5, Math.max(2.5, len * .3 + 1)), style: 'plate', anim: 'fade', pos: 'mid', y: .42, size: 1, color: 'brand'});
  if (dayNo) {
    texts.push({text: dayNo + ' / 365', start: .2, end: len - .1, style: 'small', anim: 'none', pos: 'mid', y: .545, size: 1.6, color: 'brand'});
    texts.push({text: THANKS(), start: .2, end: len - .1, style: 'small', anim: 'none', pos: 'mid', y: .5, size: 1, color: 'brand'});
  }
  if (hair) {
    texts.push({text: hairTitle(opts.hair, opts.inches), start: .2, end: len - .1, style: 'title', anim: anim(), pos: 'low', y: .6, size: 1, color: 'brand'});
    if (account) texts.push({text: account, start: .35, end: len - .1, style: 'account', anim: 'fade', pos: 'low', y: .655, size: 1, color: 'brand'});
    if (len > 5) texts.push({hairDesc: true, text: hair.desc, start: Math.min(len * .3, 3), end: Math.min(len - .5, len * .3 + r.n(3, 4.5)), style: 'desc', anim: anim(), pos: 'high', y: .27, size: 1, color: 'brand'});
  } else if (!dayNo) {
    texts.push({text: r.pick(CAPTIONS), start: hook ? Math.min(5.5, Math.max(2.5, len * .3 + 1)) + .2 : .3, end: len - .1, style: 'caption', anim: r.pick(['fade', 'rise', 'type']), pos: 'mid', y: .5, size: 1, color: 'brand'});
    texts.push({text: account || BYLINE, start: hook ? Math.min(5.5, Math.max(2.5, len * .3 + 1)) + .5 : .6, end: len - .1, style: 'account', anim: 'fade', pos: 'mid', y: .548, size: 1, color: 'brand'});
  } else if (account) texts.push({text: account, start: .35, end: len - .1, style: 'account', anim: 'fade', pos: 'low', y: .8, size: 1, color: 'brand'});
  if (opts.watermark !== false) texts.push({text: WATERMARK, start: 0, end: len, style: 'watermark', anim: 'none', pos: 'low', y: .93, size: 1, color: 'brand'});
  if (pace !== 'slow' && len > 12 && r.yes(.4)) texts.push({text: r.pick(LINES), start: len * r.n(.5, .6), end: len * r.n(.75, .9), style: 'plain', anim: anim(), pos: 'low', y: .72, size: 1, color: 'brand'});
  return {
    seed, pace, body, texts, look, lookAmt, fx: {}, audio: !!opts.audio, hair: opts.hair || '', inches: opts.inches || '', account, dayNo,
    intro: opts.intro ? {style: r.pick(Object.keys(INTROS)), dur: 1.8} : null,
    outro: opts.outro ? {style: r.pick(Object.keys(OUTROS)), dur: 2.8} : null,
  };
}
/** Chooses where a segment starts in its clip: lively moments for moving shots, steady ones for close-ups, never reused. */
function pickWindow(r, clip, srcLen, used, type) {
  const maxStart = Math.max(0, clip.duration - srcLen - .15), cands = [];
  for (let s = .15; s <= maxStart; s += .25) {
    if (used.some(([a, b]) => s < b && s + srcLen > a)) continue;
    const m = clip.motion.slice(Math.floor(s * 2), Math.ceil((s + srcLen) * 2)), avg = m.length ? m.reduce((p, v) => p + v, 0) / m.length : 0;
    cands.push([s, type === 'C' || type === 'D' ? avg : -avg]);
  }
  if (!cands.length) return clamp(r.n(.1, maxStart), 0, maxStart);
  cands.sort((a, b) => b[1] - a[1]);
  return cands[Math.min(cands.length - 1, Math.floor(r.f() * Math.min(5, cands.length)))][0];
}

/* ---------- timeline ---------- */
function totalLength(body) { return body.reduce((p, s, i) => p + s.len - (i ? s.tDur : 0), 0); }
/** Places intro, body segments (overlapping by their transitions) and outro on one clock. */
function layout(edl) {
  const intro = edl.intro ? edl.intro.dur : 0, segs = [];
  let t = intro;
  edl.body.forEach((s, i) => { const at = i ? t - s.tDur : t; segs.push({...s, i, at, end: at + s.len}); t = at + s.len; });
  const bodyEnd = t, outro = edl.outro ? edl.outro.dur : 0;
  return {segs, introEnd: intro, bodyStart: intro, bodyEnd, total: bodyEnd + outro};
}
const activeAt = (L, t) => L.segs.filter(s => t >= s.at && t < s.end);
const FREEZE_AT = .65;
/** Source time shown at output time t. A "freeze" segment holds its frame for the last 35% of its length. */
const srcTime = (s, t) => { let d = clamp(t - s.at, 0, s.len); if (s.fx === 'freeze') d = Math.min(d, s.len * FREEZE_AT); return s.start + d * s.speed; };
const isFrozen = (s, t) => s.fx === 'freeze' && t - s.at > s.len * FREEZE_AT;

/* ---------- drawing ---------- */
/** Draws a source frame to cover the 9:16 frame with a camera move at progress p (0–1).
    o: alpha, dx, dy (offsets), zoom (extra scale), fit ('contain' shows the whole picture on a blurred copy). */
function drawCover(x, img, move, amt, p, o = {}) {
  if (!img) return;
  const iw = img.videoWidth || img.width, ih = img.videoHeight || img.height;
  if (!iw || !ih) return;
  const e = ease(clamp(p, 0, 1));
  let s = 1, ox = 0, oy = 0;
  if (move === 'zoomIn') s = 1 + amt * e;
  else if (move === 'zoomOut') s = 1 + amt * (1 - e);
  else if (move === 'panL' || move === 'panR') { s = 1 + amt * 1.2; ox = (move === 'panL' ? 1 : -1) * (e - .5) * amt * OUT_W; }
  s *= o.zoom || 1;
  const contain = o.fit === 'contain';
  const k = (contain ? Math.min(OUT_W / iw, OUT_H / ih) : Math.max(OUT_W / iw, OUT_H / ih)) * s, w = iw * k, h = ih * k;
  x.save(); x.globalAlpha = o.alpha == null ? 1 : o.alpha;
  if (contain && (w < OUT_W - 2 || h < OUT_H - 2)) blurFill(x, img, iw, ih);
  x.translate(OUT_W / 2 + ox + (o.dx || 0), OUT_H / 2 + oy + (o.dy || 0));
  x.drawImage(img, -w / 2, -h / 2, w, h);
  x.restore();
}
/** Nền cho ảnh "vừa khung": chính ảnh đó phủ kín, làm mờ (thu nhỏ rồi phóng lại) và phủ kem nhẹ (Lotus sáng, không tối). */
let BLUR = null;
function blurFill(x, img, iw, ih) {
  if (!BLUR) { BLUR = document.createElement('canvas'); BLUR.width = 27; BLUR.height = 48; }
  const b = BLUR.getContext('2d'), k = Math.max(27 / iw, 48 / ih);
  b.imageSmoothingQuality = 'high'; b.drawImage(img, (27 - iw * k) / 2, (48 - ih * k) / 2, iw * k, ih * k);
  x.save(); x.imageSmoothingEnabled = true; x.imageSmoothingQuality = 'high';
  x.drawImage(BLUR, -OUT_W * .05, -OUT_H * .05, OUT_W * 1.1, OUT_H * 1.1);
  x.fillStyle = 'rgba(253,250,240,.35)'; x.fillRect(0, 0, OUT_W, OUT_H); x.restore();
}
/** Draws one segment at output time t with its move. */
function drawSeg(x, s, img, t, o = {}) { drawCover(x, img, s.move, s.amt, (t - s.at) / s.len, {...o, fit: s.fit}); }
/** Nâng màu nhẹ kiểu Lotus: sáng, mềm, hơi ngả kem hồng; không có tông tối hay teal/cam. */
function drawLook(x, look, amt) {
  if (look === 'none' || amt <= 0) return;
  const f = (op, color, a) => { x.save(); x.globalCompositeOperation = op; x.globalAlpha = clamp(a * amt, 0, 1); x.fillStyle = color; x.fillRect(0, 0, OUT_W, OUT_H); x.restore(); };
  if (look === 'soft') { f('screen', '#FDE3EE', .28); f('saturation', '#9A9A9A', .3); }
  else if (look === 'bright') { f('screen', '#FFFFFF', .3); f('soft-light', '#FFFFFF', .35); }
  else if (look === 'clean') { f('screen', '#FFFFFF', .18); f('soft-light', '#E8F0FF', .4); }
  else if (look === 'lotus') { f('screen', '#FDE3EE', .22); f('soft-light', '#F0C485', .3); f('saturation', '#A0A0A0', .18); }
}
const font = (size, bold) => `${bold ? 700 : 800} ${size}px ${bold ? 'BrandBold' : 'BrandHeavy'}, Georgia, serif`;
const fontFor = (style, size) => `${style === 'title' || style === 'plate' ? 800 : 700} ${size}px BrandHeavy, Georgia, 'Times New Roman', serif`;
function wrap(x, text, size, maxW, maxLines, bold, style) {
  for (let s = size; ; s -= 2) {
    x.font = style ? fontFor(style, s) : font(s, bold); const rows = []; let row = '';
    for (const w of String(text).split(/\s+/).filter(Boolean)) { const nx = row ? row + ' ' + w : w; if (x.measureText(nx).width > maxW && row) { rows.push(row); row = w; } else row = nx; }
    if (row) rows.push(row);
    if ((rows.length <= maxLines && rows.every(r => x.measureText(r).width <= maxW)) || s < 22) return {rows, size: s};
  }
}
const ACCENTS = {brand: PALETTE.brand, orange: PALETTE.orange, dark: PALETTE.dark, red: PALETTE.red, white: '#FFFFFF'};
const TEXT_PX = {caption: 64, plate: 54, title: 92, account: 44, small: 34, plain: 58, desc: 46, watermark: 40};
const UPPER = new Set(['plate', 'small']);
/* Kiểu chữ Lotus: caption/title/account = serif màu nhấn (hồng) viền trắng mảnh; plate = ô hồng chữ trắng in hoa;
   small/plain/desc = chữ trắng bóng navy; watermark = màu nhấn mờ. */
function drawText(x, tx, t) {
  if (t < tx.start || t > tx.end || !tx.text) return;
  const inP = clamp((t - tx.start) / .45, 0, 1), outP = clamp((tx.end - t) / .3, 0, 1), a = Math.min(inP, outP), ea = ease(inP);
  const style = tx.style, text0 = UPPER.has(style) ? String(tx.text).toUpperCase() : String(tx.text);
  const size0 = (TEXT_PX[style] || 58) * (tx.size || 1);
  const w = wrap(x, text0, size0, style === 'plate' ? OUT_W - 300 : OUT_W - 160, style === 'account' || style === 'watermark' ? 1 : style === 'plate' ? 4 : 3, false, style);
  const lh = w.size * (style === 'plate' ? 1.25 : 1.12), blockH = w.rows.length * lh, cy = tx.y != null ? tx.y * OUT_H : tx.pos === 'high' ? 420 + blockH / 2 : tx.pos === 'mid' ? OUT_H / 2 : OUT_H * .72;
  const acc = ACCENTS[tx.color] || PALETTE.brand, plateColor = acc === '#FFFFFF' ? PALETTE.brand : acc;
  const ax = OUT_W / 2;
  x.save();
  let alpha = a, dy = 0, chars = Infinity, words = Infinity;
  if (tx.anim === 'none') alpha = 1;
  if (tx.anim === 'rise') dy = (1 - ea) * 50;
  if (tx.anim === 'type') { chars = Math.floor(clamp((t - tx.start) / .9, 0, 1) * text0.length); alpha = outP; }
  if (tx.anim === 'words') { words = Math.floor(clamp((t - tx.start) / .25, 0, 99)) + 1; alpha = outP; }
  x.globalAlpha = clamp(alpha, 0, 1);
  x.translate(0, dy);
  x.font = fontFor(style, w.size); x.textAlign = 'center'; x.textBaseline = 'middle';
  if (style === 'watermark') x.globalAlpha *= .32;
  const top = cy - blockH / 2, widest = Math.max(...w.rows.map(r => x.measureText(r).width));
  if (style === 'plate') { x.fillStyle = plateColor; x.fillRect(ax - widest / 2 - 44, top - 22, widest + 88, blockH + 44); }
  let shown = 0, wordN = 0;
  w.rows.forEach((row, i) => {
    let text = row;
    if (chars !== Infinity) { const leftN = chars - shown; text = row.slice(0, Math.max(0, leftN)); shown += row.length + 1; }
    if (words !== Infinity) { const parts = row.split(' '), take = Math.max(0, words - wordN); text = parts.slice(0, take).join(' '); wordN += parts.length; }
    if (!text) return;
    const y = top + lh * (i + .5);
    if (style === 'caption' || style === 'title' || style === 'account' || style === 'watermark') {
      x.lineJoin = 'round'; x.strokeStyle = acc === '#FFFFFF' ? PALETTE.dark : '#FFFFFF'; x.lineWidth = w.size * (style === 'title' ? .11 : .09); x.strokeText(text, ax, y);
      x.shadowColor = 'rgba(1,30,70,.25)'; x.shadowBlur = 10; x.shadowOffsetY = 2; x.fillStyle = acc; x.fillText(text, ax, y);
    } else if (style === 'plate') { x.fillStyle = '#FFFFFF'; x.fillText(text, ax, y); }
    else {
      x.lineJoin = 'round'; x.strokeStyle = PALETTE.dark; x.lineWidth = w.size * .07; x.strokeText(text, ax, y);
      x.shadowColor = 'rgba(1,30,70,.6)'; x.shadowBlur = 14; x.shadowOffsetY = 3; x.fillStyle = acc === PALETTE.brand ? '#FFFFFF' : acc; x.fillText(text, ax, y);
    }
    x.shadowBlur = 0; x.shadowOffsetY = 0;
  });
  x.restore();
}
/** Logo and the user's WhatsApp number, where the user put them (default: Lotus logo hồng giữa đầu khung). */
function drawMarks(x) {
  const logo = ASSET_IMG.logo; if (!logo || !ASSET_IMG.iconGreen) return;
  const M = marksLayout((t, size) => { x.save(); x.font = font(size, true); const w = x.measureText(t).width; x.restore(); return w; });
  if (M.logo) { x.save(); x.globalAlpha = M.logo.opacity; x.shadowColor = 'rgba(255,255,255,.6)'; x.shadowBlur = 6; x.drawImage(logo, M.logo.x, M.logo.y, M.logo.w, M.logo.h); x.restore(); }
  if (M.wa) {
    const q = M.wa, mid = q.y + q.size / 2;
    x.save(); x.globalAlpha = q.opacity; x.font = font(q.size, true); x.textBaseline = 'middle'; x.textAlign = 'left';
    x.drawImage(ASSET_IMG.iconGreen, q.x, q.y, q.size, q.size); x.lineWidth = Math.max(3, q.size / 8); x.strokeStyle = '#FFFFFF'; x.lineJoin = 'round';
    x.strokeText(BRAND.number, q.x + q.size + q.gap, mid); x.fillStyle = PALETTE.dark; if (BRAND.number) x.fillText(BRAND.number, q.x + q.size + q.gap, mid);
    x.restore();
  }
}
function drawLogoCenter(x, y, width, alpha) { const logo = ASSET_IMG.logo; if (!logo) return; width = Math.min(width, OUT_W - 140); const h = logo.naturalHeight * width / logo.naturalWidth; x.save(); x.globalAlpha = alpha; x.drawImage(logo, (OUT_W - width) / 2, y - h / 2, width, h); x.restore(); }
/** Thẻ kem Lotus: nền kem, vân vải rất nhẹ, góc sáng hơn một chút. */
function creamCard(x, y0 = 0, h = OUT_H, alpha = 1) {
  x.save(); x.globalAlpha = alpha;
  x.fillStyle = PALETTE.cream; x.fillRect(0, y0, OUT_W, h);
  const g = x.createRadialGradient(OUT_W / 2, y0 + h * .35, 60, OUT_W / 2, y0 + h * .35, h); g.addColorStop(0, 'rgba(255,255,255,.35)'); g.addColorStop(1, 'rgba(240,196,133,.12)');
  x.fillStyle = g; x.fillRect(0, y0, OUT_W, h);
  x.globalAlpha = alpha * .07; x.strokeStyle = PALETTE.dark; x.lineWidth = 1;
  for (let k = y0 % 6; k < y0 + h; k += 6) { x.beginPath(); x.moveTo(0, k); x.lineTo(OUT_W, k); x.stroke(); }
  x.restore();
}
function drawIntro(x, edl, t, firstImg) {
  const p = clamp(t / edl.intro.dur, 0, 1), st = edl.intro.style, e = ease(clamp(p * 1.8, 0, 1));
  if (st === 'logo' && firstImg) { drawCover(x, firstImg, 'zoomIn', .06, p); x.fillStyle = `rgba(253,250,240,${.5 + .2 * e})`; x.fillRect(0, 0, OUT_W, OUT_H); }
  else creamCard(x);
  drawLogoCenter(x, OUT_H / 2 - 60, lerp(560, 640, e), e);
  x.save(); x.globalAlpha = clamp((p - .3) * 3, 0, 1); x.font = fontFor('small', 38); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = PALETTE.dark; x.fillText('HAND SMOCKED · EST 2010 · VIETNAM', OUT_W / 2, OUT_H / 2 + 150); x.restore();
}
/** Nội dung thẻ outro Lotus: logo, hai dòng giới thiệu, lời mời nhắn tin, WhatsApp, tên tài khoản. base = tâm logo. */
function outroContent(x, edl, base, e, compact) {
  const s = compact ? .8 : 1;
  drawLogoCenter(x, base, 560 * s, e);
  x.save(); x.globalAlpha = e; x.textAlign = 'center'; x.textBaseline = 'middle';
  let y = base + 240 * s;
  x.font = fontFor('desc', 40 * s); x.fillStyle = PALETTE.dark;
  OUTRO_LINES.forEach(l => { x.fillText(l, OUT_W / 2, y); y += 54 * s; });
  y += 50 * s; x.font = fontFor('plate', 42 * s); x.fillStyle = PALETTE.brand; x.fillText(OUTRO_CTA, OUT_W / 2, y); y += 90 * s;
  if (BRAND.number && ASSET_IMG.iconGreen) {
    x.font = font(48 * s, true); const tw = x.measureText(BRAND.number).width, ic = 58 * s, gap = 18 * s, left = OUT_W / 2 - (ic + gap + tw) / 2;
    x.drawImage(ASSET_IMG.iconGreen, left, y - ic / 2, ic, ic); x.textAlign = 'left'; x.fillStyle = PALETTE.dark; x.fillText(BRAND.number, left + ic + gap, y); x.textAlign = 'center'; y += 90 * s;
  }
  if (edl.account) {
    x.font = fontFor('desc', 40 * s); const tw = x.measureText(edl.account).width, ic = 44 * s, gap = 16 * s, left = OUT_W / 2 - (ic + gap + tw) / 2;
    x.strokeStyle = PALETTE.brand; x.lineWidth = 4 * s; x.lineJoin = 'round'; x.strokeRect(left, y - ic / 2, ic, ic); x.beginPath(); x.arc(left + ic / 2, y, ic * .26, 0, 7); x.stroke(); x.beginPath(); x.arc(left + ic * .76, y - ic * .26, ic * .06, 0, 7); x.fillStyle = PALETTE.brand; x.fill();
    x.textAlign = 'left'; x.fillStyle = PALETTE.dark; x.fillText(edl.account, left + ic + gap, y); x.textAlign = 'center';
  }
  x.restore();
}
function drawOutro(x, edl, t0, lastImg) {
  const p = clamp(t0 / edl.outro.dur, 0, 1), st = edl.outro.style, e = ease(clamp(p * 2.5, 0, 1));
  if (st === 'split' && lastImg) { drawCover(x, lastImg, 'still', 0, 0); const top = OUT_H * (1 - .58 * e); creamCard(x, top, OUT_H - top); outroContent(x, edl, top + 190, e, true); return; }
  if (st === 'wash' && lastImg) { drawCover(x, lastImg, 'zoomIn', .06, p); creamCard(x, 0, OUT_H, .82 * e); }
  else creamCard(x);
  outroContent(x, edl, OUT_H * .34, e, false);
}
/** Draws output time t. frameOf(seg) returns the source image for an active segment (a <video> in preview, a decoded
    canvas in export). firstImg/lastImg are used by intro/outro styles that show a scene behind the card. */
function renderFrame(x, edl, L, t, frameOf, extra = {}) {
  x.fillStyle = PALETTE.ivory; x.fillRect(0, 0, OUT_W, OUT_H);
  if (edl.intro && t < L.introEnd) { drawIntro(x, edl, t, extra.firstImg); return; }
  if (t >= L.bodyEnd && edl.outro) { drawOutro(x, edl, t - L.bodyEnd, extra.lastImg); return; }
  const act = activeAt(L, t);
  if (act.length === 1) drawSeg(x, act[0], frameOf(act[0]), t);
  else if (act.length >= 2) {
    const a = act[0], b = act[1], p = clamp((t - b.at) / Math.max(b.tDur, 1e-3), 0, 1), ia = frameOf(a), ib = frameOf(b);
    if (b.trans === 'dip') { if (p < .5) { drawSeg(x, a, ia, t); x.fillStyle = `rgba(253,250,240,${p * 2})`; } else { drawSeg(x, b, ib, t); x.fillStyle = `rgba(253,250,240,${(1 - p) * 2})`; } x.fillRect(0, 0, OUT_W, OUT_H); }
    else if (b.trans === 'fade') { drawSeg(x, a, ia, t); drawSeg(x, b, ib, t, {alpha: p}); }
    else drawSeg(x, b, ib, t);
  }
  drawLook(x, edl.look, edl.lookAmt);
  const bt = t - L.bodyStart;
  edl.texts.forEach(tx => drawText(x, tx, bt));
  drawMarks(x);
}
