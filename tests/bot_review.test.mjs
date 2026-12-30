// Các lỗi người review tìm ra (đợt sửa cuối): mỗi test ghim một lỗi, đỏ trước rồi xanh.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSrc } from './load.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url)), ROOT = path.join(HERE, '..');
const BOT_INTENTS = JSON.parse(fs.readFileSync(path.join(ROOT, 'src', 'bot_intents.json'), 'utf8'));
const KB_DOCS = JSON.parse(fs.readFileSync(path.join(ROOT, 'kb', 'kb.json'), 'utf8'));
const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js', 'lotus_bot.js', 'bot_kb.js', 'bot_actions.js', 'bot_chat.js', 'bot_memory.js', 'bot_palette.js', 'bot_life.js', 'bot_tour.js'];
const NAMES = ['matchIntent', 'BotChat', 'BOT_ACTIONS', 'extractSlot', 'memLoad', 'memExport', 'memImport', 'memLog', 'memReport', 'memClock', 'memInvalidate', 'macroStart', 'macroStop', 'macroRun', 'macroRecordStep', 'BOT_HOVER', 'batchSpecs', 'TOURS', 'HINTS', 'localStorage'];
const boot = () => loadSrc(FILES, NAMES, {}, { BOT_INTENTS, KB_DOCS });
const fakeCtx = () => { const calls = []; const rec = (n, ret) => (...a) => { calls.push([n, ...a]); return ret === undefined ? n : ret; };
  return { calls, setMarket: rec('setMarket'), setFormat: rec('setFormat'), toggleWa: rec('toggleWa'), clearPhotos: rec('clearPhotos'), setWa: rec('setWa'), setName: rec('setName'), exportMany: rec('exportMany', 0), exportOne: rec('exportOne'),
    addReminder: rec('addReminder', true), photosCount: () => 3, market: () => 'us', inEditor: () => false, hasBot: () => false }; };
const src = f => fs.readFileSync(path.join(ROOT, 'src', f), 'utf8');

test('C1: "đừng" / "dừng" không phải đồng ý; việc phá hoại không chạy', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  const r1 = await chat.handle('xoá hết ảnh'); assert.ok(r1.confirm);
  const r2 = await chat.handle('đừng'); assert.ok(/Thôi/.test(r2.text)); assert.ok(!ctx.calls.some(c => c[0] === 'clearPhotos'));
  await chat.handle('xoá hết ảnh'); const r3 = await chat.handle('dừng'); assert.ok(/Thôi/.test(r3.text)); assert.ok(!ctx.calls.some(c => c[0] === 'clearPhotos'));
  await chat.handle('xoá hết ảnh'); await chat.handle('đúng rồi'); assert.ok(ctx.calls.some(c => c[0] === 'clearPhotos'), '"đúng rồi" vẫn là đồng ý');
});

test('C2: lệnh run:<id> từ Ctrl+K thiếu slot bắt buộc thì hỏi lại, không chạy với undefined', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  const r = await chat.handle('run:set-market'); assert.ok(r.chips && r.chips.length >= 2, JSON.stringify(r)); assert.ok(!ctx.calls.some(c => c[0] === 'setMarket'));
  const r2 = await chat.handle('uk'); assert.deepEqual(JSON.parse(JSON.stringify(ctx.calls.find(c => c[0] === 'setMarket'))), ['setMarket', 'uk']); assert.ok(r2.text);
  const r3 = await chat.handle('run:set-wa'); assert.ok(/Số nào/.test(r3.text)); assert.ok(!ctx.calls.some(c => c[0] === 'setWa'));
});

test('C3: "tải ảnh" là tải ảnh này; "tải 3 ảnh" / "tải ảnh UK mẫu Q&A" là tải loạt; ô kết quả có lớp .out', () => {
  const g = boot();
  assert.equal(g.matchIntent('tải ảnh').id, 'export-one'); assert.equal(g.matchIntent('lưu ảnh').id, 'export-one');
  const m = g.matchIntent('tải 3 ảnh'); assert.equal(m.id, 'export-many'); assert.equal(m.slots.n, 3);
  const m2 = g.matchIntent('tải ảnh UK mẫu Q&A'); assert.equal(m2.id, 'export-many'); assert.equal(m2.slots.market, 'uk'); assert.match(m2.slots.q, /q&a/i);
  assert.ok(/out = el\('div', \{ className: 'out' \}\)/.test(src('studio.js'))); assert.ok(/out = el\('div', \{ className: 'out' \}\)/.test(src('canva_ui.js')));
});

test('C4: batchSpecs tạo bản sao cho từng ảnh, không sửa mẫu đang mở', () => {
  const g = boot(); const spec = { layout: 'canva', tpl: 'x', photos: { 0: 0, 1: 1 }, main: 0, covers: [{ x: 1, y: 2, r: 8 }] };
  const specs = [...g.batchSpecs(spec, [1, 2, 3], 3)].map(s => JSON.parse(JSON.stringify(s)));
  assert.equal(specs.length, 3); assert.deepEqual(specs[1].photos, { 0: 1, 1: 2 }); assert.deepEqual(specs[2].photos, { 0: 2, 1: 0 });
  assert.deepEqual(specs[0].covers.length, 1); assert.deepEqual(specs[1].covers, []);
  assert.deepEqual(spec.photos, { 0: 0, 1: 1 }, 'mẫu gốc nguyên vẹn'); assert.equal([...g.batchSpecs(spec, [1, 2, 3], 2)].length, 2);
});

test('I1: tải loạt theo mẫu khi chưa mở mẫu vẫn tìm; không có mẫu thì báo và không đổi gì', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  const r = await chat.handle('tải 3 ảnh UK mẫu Q&A'); assert.ok(ctx.calls.some(c => c[0] === 'exportMany'), 'phải gọi exportMany dù chưa mở mẫu'); assert.match(r.text, /Không có mẫu|chưa đổi/);
  assert.ok(!ctx.calls.some(c => c[0] === 'setMarket'), 'không tự đổi thị trường ngoài exportMany');
});

test('I2: chip Hoàn tác chỉ sau việc đổi mẫu', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  assert.ok(!(await chat.handle('chào')).undo); assert.ok(!(await chat.handle('hôm nay tôi làm gì rồi')).undo);
  assert.ok((await chat.handle('đổi khổ 9:16')).undo); assert.ok(!(await chat.handle('đổi sang uk')).undo, 'đổi thị trường xoá lịch sử nên không hoàn tác được');
});

test('I3: "bật WhatsApp đi" là bật', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  await chat.handle('bật whatsapp đi'); assert.deepEqual(JSON.parse(JSON.stringify(ctx.calls.find(c => c[0] === 'toggleWa'))), ['toggleWa', true]);
  await chat.handle('mở whatsapp đi'); assert.equal(ctx.calls.filter(c => c[0] === 'toggleWa' && c[1] === true).length, 2);
});

test('I5: giờ nhắc: 3h chiều → 15:00, "9 giờ" → 09:00, 12 giờ trưa giữ', () => {
  const g = boot();
  assert.equal(g.extractSlot('time', 'nhac toi 3h chieu dang bai'), '15:00'); assert.equal(g.extractSlot('time', 'nhac 9 gio'), '09:00');
  assert.equal(g.extractSlot('time', 'nhac 1 gio trua'), '13:00'); assert.equal(g.extractSlot('time', 'nhac 12h trua'), '12:00'); assert.equal(g.extractSlot('time', 'nhac 20h toi'), '20:00');
  const m = g.matchIntent('nhắc tôi 9 giờ đăng bài UK'); assert.equal(m.id, 'add-reminder'); assert.equal(m.slots.time, '09:00'); assert.match(m.slots.q, /đăng bài/);
});

test('I6: tên và nội dung nhắc giữ dấu; "tôi là sale mới" không đặt tên', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx, log: () => {} });
  await chat.handle('tên tôi là Hương'); assert.deepEqual(JSON.parse(JSON.stringify(ctx.calls.find(c => c[0] === 'setName'))), ['setName', 'Hương']);
  await chat.handle('nhắc tôi 9:00 đăng bài UK'); const r = ctx.calls.find(c => c[0] === 'addReminder'); assert.equal(r[1], '09:00'); assert.equal(r[2], 'đăng bài UK');
  const m = g.matchIntent('tôi là sale mới'); assert.ok(!m || m.id !== 'set-name');
});

test('I7: số điện thoại không vào trí nhớ (log, macro, câu chưa trả lời)', async () => {
  const g = boot(); const ctx = fakeCtx(); const chat = new g.BotChat({ ctx });
  g.macroStart('m'); await chat.handle('số WhatsApp của tôi là +84 912 345 678'); g.macroStop();
  assert.ok(!g.memExport().includes('912 345 678')); assert.ok(!JSON.stringify(g.memLoad().macros).includes('912'));
  g.memLog('unmatched', { q: 'gọi 0912345678 cho khách nhé' }); assert.ok(!/\d{6}/.test(g.memLoad().unmatched.at(-1).q));
});

test('I8: file trí nhớ sai kiểu trường bị từ chối trọn vẹn; nhập hợp lệ gộp nhắc việc theo id và giữ best lớn hơn', () => {
  const g = boot(); g.memClock.now = () => 5000;
  g.memLog('export', { n: 1 }); g.memLoad().reminders.push({ id: 'a', at: '08:00', text: 'x', fired: '' }); g.memLoad().streak = { last: '2026-12-30', count: 2, freeze: 0, best: 9 };
  const bad1 = g.memImport(JSON.stringify({ v: 1, events: [{ t: 'fill', ts: 1 }], unmatched: 5 })); assert.equal(bad1.ok, false); assert.equal(g.memLoad().events.length, 1, 'không gộp dở dang');
  const bad2 = g.memImport(JSON.stringify({ v: 1, events: [], reminders: 'abc' })); assert.equal(bad2.ok, false); assert.equal(g.memLoad().reminders.length, 1);
  const ok = g.memImport(JSON.stringify({ v: 1, events: [{ t: 'fill', ts: 1 }], reminders: [{ id: 'b', at: '09:00', text: 'y', fired: '' }], streak: { last: '2026-12-30', count: 3, freeze: 0, best: 3 }, goal: 7 }));
  assert.equal(ok.ok, true); assert.equal(g.memLoad().reminders.length, 2); assert.equal(g.memLoad().streak.best, 9); assert.equal(g.memLoad().goal, 7); assert.equal(g.memLoad().events.length, 2);
});

test('I9: báo cáo đếm số ảnh, không đếm số lần', () => {
  const g = boot(); g.memClock.now = () => new Date('2026-12-30T10:00:00').getTime(); g.memLog('export', { n: 3 });
  assert.match(g.memReport(), /3 ảnh/); assert.ok(/saveNow[\s\S]*memLog\('export'/.test(src('keys.js')), 'Ctrl+S cũng được tính');
});

test('I13: macro tên nhiều chữ chạy được từ chat', async () => {
  const g = boot(); g.macroStart('sáng thứ hai'); g.macroRecordStep('set-format', { format: '1:1' }); g.macroStop();
  const ran = []; const n = await g.macroRun('sáng thứ hai', { run: async (it, s) => { ran.push(it.id); return {}; } }); assert.equal(n, 1); assert.deepEqual([...ran], ['set-format']);
  g.macroStart('w'); g.macroRecordStep('set-wa', {}); g.macroStop(); assert.equal(await g.macroRun('w', { run: async () => ({}) }), 0, 'bước thiếu slot bắt buộc bị bỏ qua');
});

test('I14: tab khác ghi đè localStorage → memInvalidate đọc lại thay vì ghi đè', () => {
  const g = boot(); g.memLog('export', { n: 1 }); const other = JSON.parse(g.localStorage.getItem('lotus-bot:mem')); other.events.push({ t: 'fill', ts: 9 }); g.localStorage.setItem('lotus-bot:mem', JSON.stringify(other));
  assert.equal(g.memLoad().events.length, 1); g.memInvalidate(); assert.equal(g.memLoad().events.length, 2);
});

test('Minor: tải 0 ảnh không xuất; 5000 nhận số và kẹp trước khi hỏi', async () => {
  const g = boot(); const ctx = { ...fakeCtx(), inEditor: () => true }; const chat = new g.BotChat({ ctx, log: () => {} });
  const r0 = await chat.handle('tải 0 ảnh'); assert.ok(!ctx.calls.some(c => c[0] === 'exportMany')); assert.ok(r0.text);
  assert.equal(g.extractSlot('n', 'tai 5000 anh'), 5000);
  const r = await chat.handle('tải 5000 ảnh'); assert.ok(!r.confirm, 'chỉ 3 ảnh nên không cần hỏi'); assert.deepEqual(JSON.parse(JSON.stringify(ctx.calls.find(c => c[0] === 'exportMany'))).slice(0, 2), ['exportMany', 3]);
});

test('Lời trêu không hạ thấp sale; tour và chấm gợi ý không trỏ vào #filter', () => {
  const g = boot(); const all = [...g.BOT_HOVER].flat().join(' ');
  assert.ok(!/khôn ra|nửa cái chăm/.test(all), all.slice(0, 200));
  assert.ok(!g.TOURS.first.some(s => s.sel === '#filter')); assert.ok(!g.HINTS.some(h => h.sel === '#filter'));
});
