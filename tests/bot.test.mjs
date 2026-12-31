import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js'];
const boot = () => loadSrc(FILES, ['BOT_HELP', 'botSvg', 'botSay', 'helpButton', 'botPanel', 'botFab', 'BOT_MOODS', 'GROUP_HELP', 'groupBox', 'BOT_TAPS', 'tapQuip', 'pupilOffset', 'botTap', 'botFollow', 'el', 'BOT_HOVER', 'hoverQuip', 'botBubble', 'stepThrow', 'throwVelocity', 'BOT_SCARED', 'setThrows', 'isScared', 'BOT_DIZZY', 'petDetector', 'BOT_CALM', 'botPet', 'botWorking', 'BOT_WORK', 'document'], { 'lotus-studio:pref': '{"market":"uk"}' });
const TOPICS = ['photos', 'market', 'whatsapp', 'templates', 'canva-gallery', 'editor-photo', 'editor-text', 'logo', 'cover', 'export', 'pptx', 'canva-fill', 'canva-login', 'video'];
const textOf = n => (typeof n === 'string' ? n : (n.textContent || '') + (n.children || []).map(textOf).join(' '));
const flat = n => [n, ...(n.children || []).flatMap(flat)].filter(x => typeof x !== 'string');

test('BOT_HELP: du 14 chu de, moi chu de co title, quip (cau treu), steps 3-7 cau tieng Viet, khong nhac gia', () => {
  const g = boot();
  for (const t of TOPICS) {
    const h = g.BOT_HELP[t]; assert.ok(h, 'thieu chu de ' + t);
    assert.ok(h.title && h.quip && Array.isArray(h.steps), t);
    assert.ok(h.steps.length >= 3 && h.steps.length <= 7, t + ' steps ' + h.steps.length);
    for (const s of [h.quip, ...h.steps]) { assert.ok(s.length > 10 && s.length < 220, t + ': ' + s); assert.doesNotMatch(s, /\$|giá|USD|GBP/i, t + ' nhac gia: ' + s); }
  }
});
test('botSvg: SVG co role=img, aria-label Lotus Bot, 4 mood cho hinh khac nhau', () => {
  const g = boot();
  assert.deepEqual([...g.BOT_MOODS], ['happy', 'wink', 'tease', 'think', 'dizzy', 'scared', 'sleepy', 'bonk']);
  const svgs = g.BOT_MOODS.map(m => g.botSvg(48, m));
  for (const s of svgs) { assert.match(s, /^<svg/); assert.match(s, /role="img"/); assert.match(s, /aria-label="Lotus Bot[^"]*"/); assert.match(s, /width="48"/); }
  assert.equal(new Set(svgs).size, 8);
  assert.match(g.botSvg(32), /width="32"/);
});
test('botSay: khung thoai co linh vat (mood) va loi; helpButton: nut tron ? co aria-label theo chu de', () => {
  const g = boot();
  const say = g.botSay('tease', 'Link này mà là Canva thì tôi là hoa hồng.');
  assert.equal(say.className, 'botSay'); assert.ok(say.innerHTML.includes('<svg') || textOf(say).includes('hoa hồng'));
  assert.ok(textOf(say).includes('hoa hồng'));
  const b = g.helpButton('editor-text');
  assert.equal(b.tagName, 'button'); assert.equal(b.className, 'help'); assert.equal(b.textContent, '?');
  assert.ok(b.ariaLabel.startsWith('Lotus Bot giải thích: ') && b.ariaLabel.includes(g.BOT_HELP['editor-text'].title));
  assert.equal(g.helpButton('khong-co'), '');   // chu de khong co → khong hien nut
});
test('botPanel: hop co linh vat, o tim, danh sach chu de, noi dung buoc cua chu de dang chon; botFab tra nut noi', () => {
  const g = boot();
  const p = g.botPanel('canva-login');
  assert.equal(p.className, 'botPanel');
  const txt = textOf(p);
  for (const s of g.BOT_HELP['canva-login'].steps) assert.ok(txt.includes(s), s);
  assert.ok(g.BOT_HELP['canva-login'].steps.some(s => /thiết kế của ai thì người đó đăng nhập/i.test(s)), 'quy tắc tài khoản');
  assert.ok(g.BOT_HELP['canva-login'].steps.some(s => /file mới/i.test(s) && /không cần/i.test(s)), 'file mới không cần đăng nhập lại');
  assert.ok(txt.includes(g.BOT_HELP['canva-login'].quip));
  for (const t of TOPICS) assert.ok(txt.includes(g.BOT_HELP[t].title), 'danh sach thieu ' + t);
  const fab = g.botFab(); assert.equal(fab.className, 'botFab'); assert.ok(fab.ariaLabel.includes('Lotus Bot'));
});

test('GROUP_HELP: moi tieu de groupBox trong studio.js / canva_ui.js co chu de hop le → summary co nut ?', () => {
  const g = boot();
  const titles = ['Cắt, xoay, lật', 'Màu và ánh sáng', 'Chữ', 'Thị trường, khổ và tông màu', 'Logo và WhatsApp', 'Che mặt bé', 'Đổi từng phần của mẫu', 'Ảnh trong mẫu (3 ô)', 'Mẫu này không có ô ảnh', 'Chữ (4 ô)', 'Màu và ánh sáng ảnh', 'Thị trường'];
  for (const t of titles) {
    const topic = g.GROUP_HELP[t.replace(/ \(.*$/, '')]; assert.ok(topic && g.BOT_HELP[topic], 'tieu de khong co chu de: ' + t);
    const box = g.groupBox(t, false); const sm = box.children[0]; assert.ok(sm.children.some(c => c.className === 'help'), 'khong co nut ? o ' + t);
  }
  for (const k of Object.keys(g.GROUP_HELP)) assert.ok(g.BOT_HELP[g.GROUP_HELP[k]], 'GROUP_HELP tro toi chu de khong co: ' + k);
});
test('loi huong dan ve quyen rieng tu noi ro: anh chi roi may khi nho Lotus Bot gui vao Canva', () => {
  const g = boot();
  assert.ok(g.BOT_HELP.photos.steps.some(s => /Lotus Bot|Canva/.test(s) && /không gửi|rời máy/.test(s)), 'buoc ve rieng tu phai nhac ngoai le Lotus Bot');
});

test('tuong tac: mat (pupil) co class de liec theo chuot; pupilOffset gioi han ban kinh va huong ve con tro', () => {
  const g = boot();
  for (const m of ['happy', 'tease', 'think']) assert.ok((g.botSvg(40, m).match(/class="pupil"/g) || []).length >= 2, m + ' co 2 dong tu');
  assert.ok(g.botSvg(40, 'wink').includes('class="pupil"'));
  assert.deepEqual([...g.pupilOffset(100, 100, 100, 100, 3)], [0, 0]);
  assert.ok(g.botSvg(40, 'happy').includes('class="botBody"'), 'than tren la mot nhom de nghieng ne');
  const [dx, dy] = g.pupilOffset(100, 100, 400, 100, 3); assert.ok(dx > 2.9 && dx <= 3 && Math.abs(dy) < 1e-9, 'xa ben phai → lech het co sang phai');
  const [ux, uy] = g.pupilOffset(100, 100, 100, 70, 3); assert.ok(uy < 0 && Math.abs(ux) < 1e-9 && Math.hypot(ux, uy) <= 3);
  const [nx] = g.pupilOffset(100, 100, 130, 100, 3); assert.ok(nx > 0 && nx < 3, 'gan thi lech it');
});
test('go dau: BOT_TAPS 3 muc, moi muc >=3 cau, khong gia; tapQuip tang muc theo so lan go; botTap tra bong thoai + mood tease', () => {
  const g = boot();
  assert.equal(g.BOT_TAPS.length, 3);
  for (const lv of g.BOT_TAPS) { assert.ok(lv.length >= 3); for (const q of lv) { assert.ok(q.length > 8); assert.doesNotMatch(q, /\$|giá|USD|GBP/i); } }
  assert.ok(g.BOT_TAPS[0].includes(g.tapQuip(1))); assert.ok(g.BOT_TAPS[0].includes(g.tapQuip(2)));
  assert.ok(g.BOT_TAPS[1].includes(g.tapQuip(3))); assert.ok(g.BOT_TAPS[2].includes(g.tapQuip(6))); assert.ok(g.BOT_TAPS[2].includes(g.tapQuip(40)));
  const host = g.el('span'); host.getBoundingClientRect = () => ({ left: 10, top: 10, width: 30, height: 30 });
  const b = g.botTap(host, 1);
  assert.equal(b.className, 'botBubble'); assert.ok(g.BOT_TAPS[0].some(q => textOf(b).includes(q)));
  assert.ok(flat(b).some(n => n.tagName === 'button' && /hướng dẫn/i.test(n.textContent)), 'bong co nut mo huong dan');
  assert.ok(host.classList.added && host.classList.added.includes('bonk'), 'host duoc them class bonk de rut lai');
});
const follower = g => { const pupils = [{ style: {} }, { style: {} }], body = { style: {} }; const host = g.el('span'); host.getBoundingClientRect = () => ({ left: 100, top: 100, width: 40, height: 40 }); host.querySelectorAll = () => pupils; host.querySelector = sel => (sel === '.botBody' ? body : null); return { host, pupils, body, update: g.botFollow(host) }; };
test('botFollow: chuot gan (<=240px) → than tren nghieng NE khoi phia chuot, mat luan phien nhin chuot / nhin thang (man hinh); chuot xa → dung thang, nhin thang', () => {
  const g = boot(); const { pupils, body, update } = follower(g);
  update(300, 120, 0);   // chuot ben phai, pha 0: nhin chuot
  assert.match(pupils[0].style.transform, /translate\((\d|\.)+px, -?(\d|\.)+px\)/); assert.notEqual(pupils[0].style.transform, 'translate(0px, 0px)');
  assert.match(body.style.transform, /rotate\(-\d+deg\)/, 'chuot ben phai → nghieng sang trai (goc am)'); assert.match(body.style.transform, /translate\(-\d+px/);
  update(300, 120, 700);   // pha 1: quay lai nhin thang ra man hinh, van nghieng ne
  assert.equal(pupils[0].style.transform, 'translate(0px, 0px)'); assert.match(body.style.transform, /rotate\(-\d+deg\)/);
  update(300, 120, 1400); assert.notEqual(pupils[0].style.transform, 'translate(0px, 0px)', 'pha 2 lai nhin chuot');
  update(-100, 120, 0); assert.match(body.style.transform, /rotate\(\d+deg\)/, 'chuot ben trai → nghieng sang phai');
  update(900, 900, 0); assert.equal(pupils[0].style.transform, 'translate(0px, 0px)'); assert.equal(body.style.transform, 'none');
  assert.equal(update.near, false); update(300, 120, 0); assert.equal(update.near, true);
});
test('treu tham: BOT_HOVER >= 8 cau choi chu / noi khay nhe, khong che nguoi, khong gia; hoverQuip ngau nhien trong danh sach; botBubble hien canh host', () => {
  const g = boot();
  assert.ok(g.BOT_HOVER.length >= 8);
  for (const q of g.BOT_HOVER) { assert.ok(q.length > 12 && q.length < 160, q); assert.doesNotMatch(q, /\$|giá|USD|GBP|ngu|dốt|xấu/i, q); }
  for (let i = 0; i < 20; i++) assert.ok(g.BOT_HOVER.includes(g.hoverQuip()));
  const host = g.el('span'); host.getBoundingClientRect = () => ({ left: 10, top: 10, width: 30, height: 30 });
  const b = g.botBubble(host, 'xin chào'); assert.equal(b.className, 'botBubble'); assert.ok(textOf(b).includes('xin chào'));
});
test('nem: throwVelocity tu cac mau con tro (px/ms, gioi han); stepThrow nay trong khung, giam toc, xoay theo toc do, dung khi cham', () => {
  const g = boot();
  const v = g.throwVelocity([[0, 0, 0], [40, 0, 16], [120, 0, 32]]); assert.ok(v[0] > 1 && v[0] <= 4 && Math.abs(v[1]) < 1e-9, 'toc do sang phai, bi kep <= 4 px/ms');
  assert.deepEqual([...g.throwVelocity([[5, 5, 0]])], [0, 0]);
  const big = g.throwVelocity([[0, 0, 0], [5000, -5000, 10]]); assert.ok(Math.hypot(big[0], big[1]) <= 4.0001, 'kep do lon');
  const B = { w: 800, h: 600, size: 40 };
  let s = { x: 770, y: 100, vx: 2, vy: 0, rot: 0, bounces: 0, done: false };
  s = g.stepThrow(s, 16, B); assert.ok(s.x <= B.w - B.size + 1e-9 && s.vx < 0, 'cham mep phai → bat lai'); assert.equal(s.bounces, 1); assert.ok(s.rot !== 0, 'co xoay');
  let t = { x: 300, y: 300, vx: 0.02, vy: 0.01, rot: 90, bounces: 2, done: false };
  t = g.stepThrow(t, 16, B); assert.equal(t.done, true, 'cham → dung');
  let u = { x: 300, y: 300, vx: 1, vy: 1, rot: 0, bounces: 0, done: false };
  const before = Math.hypot(u.vx, u.vy); u = g.stepThrow(u, 16, B); assert.ok(Math.hypot(u.vx, u.vy) < before, 'giam toc theo thoi gian'); assert.equal(u.done, false);
  let d = { x: 300, y: 590, vx: 0, vy: 1, rot: 0, bounces: 0, done: false }; d = g.stepThrow(d, 16, B); assert.ok(d.vy < 0 && d.y <= B.h - B.size + 1e-9, 'cham day → nay len');
});
test('so: sau >= 3 lan nem isScared; hoverQuip va tapQuip chuyen sang BOT_SCARED (van xin), BOT_DIZZY co cau choang; than ne manh hon va rut lai', () => {
  const g = boot();
  assert.ok(g.BOT_SCARED.length >= 5 && g.BOT_DIZZY.length >= 3);
  for (const q of [...g.BOT_SCARED, ...g.BOT_DIZZY]) assert.doesNotMatch(q, /\$|giá|USD|GBP/i, q);
  g.setThrows(2); assert.equal(g.isScared(), false); g.setThrows(3); assert.equal(g.isScared(), true);
  for (let i = 0; i < 10; i++) { assert.ok(g.BOT_SCARED.includes(g.hoverQuip())); assert.ok(g.BOT_SCARED.includes(g.tapQuip(1))); }
  const { body, update } = follower(g); update(300, 120, 0);
  assert.match(body.style.transform, /rotate\(-1\d+deg\)/, 'so → nghieng xa hon'); assert.match(body.style.transform, /scale\(0?\.\d+\)/, 'so → rut lai');
  update(400, 120, 0); assert.equal(update.near, true, 'so → de y chuot tu xa hon (280px: <=320 nhung >240)');
  g.setThrows(0); assert.equal(g.isScared(), false);
});

test('xoa dau: petDetector bao "xoa" khi con tro doi chieu >= 4 lan trong 2 s tren dau; di thang qua thi khong', () => {
  const g = boot();
  const d = g.petDetector();
  assert.equal(d.feed(10, 0), false); assert.equal(d.feed(20, 100), false); assert.equal(d.feed(12, 200), false); assert.equal(d.feed(22, 300), false); assert.equal(d.feed(11, 400), false);
  assert.equal(d.feed(21, 500), true, 'lan doi chieu thu 4 → xoa');
  assert.equal(d.feed(31, 600), false, 'sau khi bao thi reset');
  const e = g.petDetector(); for (let i = 0; i < 10; i++) assert.equal(e.feed(10 + i * 5, i * 50), false, 'di mot chieu khong phai xoa');
  const f = g.petDetector(); f.feed(10, 0); f.feed(20, 100); f.feed(10, 200); f.feed(20, 300); f.feed(10, 3000); assert.equal(f.feed(20, 3100), false, 'hai lan doi chieu cu qua 2 s khong tinh, chi con 2 lan moi');
});
test('xoa dau: BOT_CALM >= 6 cau diu dang dong vien sale (khong ca khia, khong gia); botPet → mood sleepy, hat huong bay len, bong thoai diu dang, bot bot so', () => {
  const g = boot();
  assert.ok(g.BOT_CALM.length >= 6);
  for (const q of g.BOT_CALM) { assert.ok(q.length > 12 && q.length < 160, q); assert.doesNotMatch(q, /\$|giá|USD|GBP|ngu|dốt|xấu|lười/i, q); }
  g.setThrows(3); assert.equal(g.isScared(), true);
  const host = g.el('span'); host.getBoundingClientRect = () => ({ left: 10, top: 10, width: 30, height: 30 });
  const before = g.document.body.children.length;
  const b = g.botPet(host);
  assert.equal(b.className, 'botBubble'); assert.ok(g.BOT_CALM.some(q => textOf(b).includes(q)));
  assert.match(host.innerHTML, /aria-label="Lotus Bot lim dim"/, 'mood sleepy');
  const petals = g.document.body.children.slice(before).filter(n => n.className === 'botScent');
  assert.ok(petals.length >= 5, 'toa ra >= 5 hat huong');
  assert.equal(g.isScared(), false, 'xoa lam bot so (3 → 2 lan nem)');
  g.setThrows(0);
});
test('dang tai / tac vu lau: botWorking(text) sinh 3-5 bot con dang keo thanh tai va xay gach; set(0.4) → fill 40%; say() doi loi; done() → bot con nghi', () => {
  const g = boot();
  const w = g.botWorking('Đang đóng gói PPTX…');
  assert.equal(w.className, 'botWorking'); assert.ok(textOf(w).includes('Đang đóng gói PPTX…'));
  const bots = flat(w).filter(n => n.className === 'botMini'); assert.ok(bots.length >= 3 && bots.length <= 5, 'so bot con ' + bots.length);
  assert.ok(flat(w).some(n => n.className === 'botTrack'), 'co thanh tai'); assert.ok(flat(w).filter(n => n.className === 'botBrick').length >= 4, 'co gach xay');
  w.set(0.4); const fill = flat(w).find(n => n.className === 'botFill'); assert.equal(fill.style.width, '40%');
  w.set(2); assert.equal(fill.style.width, '100%'); w.set(-1); assert.equal(fill.style.width, '0%');
  w.say('Sắp xong rồi'); assert.ok(textOf(w).includes('Sắp xong rồi')); assert.ok(!textOf(w).includes('Đang đóng gói'));
  assert.ok(g.BOT_WORK.length >= 5, 'co loi lam viec de doi ngau nhien'); for (const q of g.BOT_WORK) assert.doesNotMatch(q, /\$|giá|USD|GBP/i);
  w.done(); assert.equal(w.classList.added.includes('done'), true);
});

test('linh vat day du than hinh, gia 3D: co dau (botBody nghieng), than, tay, chan (botLegs), bong do, gradient; id gradient rieng moi lan ve', () => {
  const g = boot(); const a = g.botSvg(48, 'happy'), b = g.botSvg(48, 'happy');
  for (const c of ['class="botBody"', 'class="botLegs"', 'class="botShadow"', 'class="botArm"', 'class="botTorso"', 'Gradient id="']) assert.ok(a.includes(c), c);
  assert.notEqual(/Gradient id="([^"]+)"/.exec(a)[1], /Gradient id="([^"]+)"/.exec(b)[1], 'id gradient khong trung giua hai ban ve');
});
test('mood bonk (bi go dau): mot mat tron xoe, mot mat nheo, luoi the ra, tran nhan', () => {
  const g = boot(); const s = g.botSvg(48, 'bonk');
  assert.ok(s.includes('class="tongue"'), 'luoi'); assert.ok(s.includes('class="pupil"'), 'con mot dong tu de liec'); assert.ok(s.includes('class="brow"'), 'tran nhan');
  assert.match(s, /aria-label="Lotus Bot[^"]*g[õo]/);
});
