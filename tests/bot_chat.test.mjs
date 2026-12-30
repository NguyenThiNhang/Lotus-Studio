import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSrc } from './load.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOT_INTENTS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'src', 'bot_intents.json'), 'utf8'));
const KB_DOCS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'kb', 'kb.json'), 'utf8'));
const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js', 'lotus_bot.js', 'bot_kb.js', 'bot_actions.js', 'bot_chat.js'];
const boot = () => loadSrc(FILES, ['matchIntent', 'BotChat', 'BOT_ACTIONS', 'SLOT_TYPES', 'botPanel'], {}, { BOT_INTENTS, KB_DOCS });

const fakeCtx = () => { const calls = []; const rec = n => (...a) => { calls.push([n, ...a]); return n; };
  return { calls, setMarket: rec('setMarket'), setFormat: rec('setFormat'), setTheme: rec('setTheme'), randomize: rec('randomize'), openSection: rec('openSection'), toggleWa: rec('toggleWa'),
    toggleFooter: rec('toggleFooter'), setLogo: rec('setLogo'), exportOne: rec('exportOne'), exportMany: rec('exportMany'), fillCanva: rec('fillCanva'), openHelp: rec('openHelp'), showKeys: rec('showKeys'),
    search: rec('search'), setSeries: rec('setSeries'), addCover: rec('addCover'), undo: rec('undo'), clearPhotos: rec('clearPhotos'), startTour: rec('startTour'), openPalette: rec('openPalette'),
    photosCount: () => 8, market: () => 'us', inEditor: () => true, hasBot: () => true }; };

test('bảng ý định: ≥40 ý định, mỗi ý định có id, examples, patterns, action', () => {
  assert.ok(BOT_INTENTS.length >= 40, 'intents ' + BOT_INTENTS.length);
  assert.equal(new Set(BOT_INTENTS.map(i => i.id)).size, BOT_INTENTS.length);
  for (const i of BOT_INTENTS) { assert.ok(i.examples.length >= 2 && i.patterns.length >= 1 && i.action, i.id); for (const p of i.patterns) new RegExp(p); }
});

test('matchIntent: lệnh có dấu và không dấu, rút slot', () => {
  const g = boot();
  const m = (t) => g.matchIntent(t, BOT_INTENTS);
  assert.equal(m('doi sang us').id, 'set-market'); assert.equal(m('doi sang us').slots.market, 'us');
  assert.equal(m('Chuyển sang UK nhé').slots.market, 'uk');
  const ex = m('Tải 5 ảnh UK mẫu Q&A');
  assert.equal(ex.id, 'export-many'); assert.equal(ex.slots.n, 5); assert.equal(ex.slots.market, 'uk'); assert.equal(ex.slots.q.toLowerCase(), 'q&a');   // giữ chữ như người dùng gõ
  assert.equal(m('mo muc chu').id, 'open-section'); assert.equal(m('mo muc chu').slots.section, 'text');
  assert.equal(m('mở mục che mặt bé').slots.section, 'cover');
  assert.equal(m('tắt whatsapp').id, 'toggle-wa'); assert.equal(m('tắt whatsapp').slots.toggle, 'off');
  assert.equal(m('bat whatsapp len').slots.toggle, 'on');
  assert.equal(m('doi kho 9:16').id, 'set-format'); assert.equal(m('doi kho 9:16').slots.format, '9:16');
  assert.equal(m('khổ vuông').slots.format, '1:1');
  assert.equal(m('xoa het anh').id, 'clear-photos');
  assert.equal(m('mau ngau nhien').id, 'random');
  assert.equal(m('tim mau co chu sketch').id, 'search-template'); assert.equal(m('tim mau co chu sketch').slots.q, 'sketch');
  assert.equal(m('mo loat q&a').id, 'set-series'); assert.equal(m('mo loat q&a').slots.series, 'Q&A');
  assert.equal(m('dien vao canva').id, 'fill-canva');
  assert.equal(m('logo trang').id, 'set-logo'); assert.equal(m('logo trang').slots.logo, 'white');
  assert.equal(m('canva share link la gi'), null);
  assert.equal(m('sua chu nhu nao'), null);
  assert.equal(m('doi thi truong').id, 'set-market'); assert.deepEqual([...m('doi thi truong').missing], ['market']);
});

test('BotChat: chạy lệnh, hỏi slot thiếu với chip, xác nhận việc phá hoại, clamp số ảnh', async () => {
  const g = boot(); const ctx = fakeCtx(); let now = 1_000_000;
  const chat = new g.BotChat({ ctx, now: () => now });
  let r = await chat.handle('doi sang uk');
  assert.deepEqual(ctx.calls.at(-1), ['setMarket', 'uk']); assert.ok(r.text && r.mood);
  r = await chat.handle('đổi thị trường');
  assert.ok(r.chips && r.chips.length === 2, 'chips UK/US'); assert.equal(ctx.calls.filter(c => c[0] === 'setMarket').length, 1);
  r = await chat.handle('uk');
  assert.deepEqual(ctx.calls.at(-1), ['setMarket', 'uk']);
  r = await chat.handle('xoá hết ảnh');
  assert.ok(r.confirm, 'asks confirm'); assert.equal(ctx.calls.some(c => c[0] === 'clearPhotos'), false);
  r = await chat.handle('không'); assert.equal(ctx.calls.some(c => c[0] === 'clearPhotos'), false); assert.match(r.text, /thôi|huỷ|không/i);
  await chat.handle('xoá hết ảnh'); await chat.handle('có');
  assert.equal(ctx.calls.some(c => c[0] === 'clearPhotos'), true);
  r = await chat.handle('tải 500 ảnh');
  assert.ok(!r.confirm, 'chỉ có 8 ảnh: kẹp trước rồi mới xét ngưỡng 12, nên không hỏi');
  assert.deepEqual(ctx.calls.at(-1), ['exportMany', 8]);        // clamp về số ảnh đang có
  const big = new g.BotChat({ ctx: { ...ctx, photosCount: () => 30 }, log: () => {} }); r = await big.handle('tải 500 ảnh'); assert.ok(r.confirm, 'confirm over 12'); assert.match(r.text, /30 ảnh/);
  r = await chat.handle('tải 3 ảnh'); assert.deepEqual(ctx.calls.at(-1), ['exportMany', 3]);
  // slot chờ hết hạn 30 s thì câu sau được định tuyến bình thường
  await chat.handle('đổi thị trường'); now += 31_000; r = await chat.handle('mau ngau nhien');
  assert.deepEqual(ctx.calls.at(-1), ['randomize']);
  // xác nhận hết hạn 15 s thì huỷ
  await chat.handle('xoá hết ảnh'); const n0 = ctx.calls.filter(c => c[0] === 'clearPhotos').length; now += 16_000; await chat.handle('có');
  assert.equal(ctx.calls.filter(c => c[0] === 'clearPhotos').length, n0);
});

test('BotChat: câu hỏi đi vào kho kiến thức, nhiều ứng viên thì hỏi lại, không biết thì ghi lại', async () => {
  const g = boot(); const ctx = fakeCtx(); const logged = [];
  const chat = new g.BotChat({ ctx, log: (t, m) => logged.push([t, m]) });
  let r = await chat.handle('bat chia se link canva');   // thoi quen cu → gio dan sang dang nhap
  assert.equal(r.doc.id, 'canva-login'); assert.ok(r.chips.some(c => /hữu ích/i.test(c.label)));
  r = await chat.handle(r.chips.find(c => /hữu ích/i.test(c.label)).send);
  assert.equal(JSON.stringify(logged.at(-1)), JSON.stringify(['feedback', { id: 'canva-login', ok: true }]));
  r = await chat.handle('xyzxyzxyz');
  assert.match(r.text, /chưa biết|ghi lại/i); assert.equal(logged.at(-1)[0], 'unmatched');
  r = await chat.handle('lệnh');
  assert.match(r.text, /đổi thị trường|Đổi thị trường/);
});

test('botPanel có ô chat và tab', () => {
  const g = boot(); const p = g.botPanel('');
  const flat = e => [e, ...(e.children || []).flatMap(flat)];
  const all = flat(p);
  assert.ok(all.some(e => e.className === 'botInput'), 'botInput');
  assert.ok(all.some(e => e.className === 'botChat'), 'botChat');
  assert.ok(all.filter(e => String(e.className).startsWith('botTab')).length >= 2, 'tabs');
});
