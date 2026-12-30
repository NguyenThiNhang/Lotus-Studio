import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'bot_memory.js'];
const NAMES = ['MEM_KEY', 'memLoad', 'memSave', 'memSet', 'memLog', 'memExport', 'memImport', 'memClear', 'memSummary', 'addReminder', 'dueReminders', 'memClock', 'botMemoryPane', 'memReport'];
const boot = (storage = {}) => loadSrc(FILES, NAMES, storage);

test('memLog: ghi sự kiện, tối đa 500 giữ mới nhất; unmatched/feedback/explained vào đúng ngăn', () => {
  const g = boot(); let t = 1000; g.memClock.now = () => t;
  for (let i = 0; i < 520; i++) { t = 1000 + i; g.memLog('export', { n: i }); }
  const m = g.memLoad();
  assert.equal(m.events.length, 500); assert.equal(m.events[0].n, 20); assert.equal(m.events.at(-1).n, 519);
  g.memLog('unmatched', { q: 'abc' }); g.memLog('feedback', { id: 'x', ok: false }); g.memLog('explained', { id: 'text-sua' });
  assert.equal(m.unmatched.at(-1).q, 'abc'); assert.equal(m.feedback.at(-1).ok, false); assert.ok(m.explained['text-sua']);
  assert.equal(m.events.length, 500);
});

test('memExport → memImport khôi phục y nguyên trên máy khác; gộp không trùng', () => {
  const a = boot(); a.memClock.now = () => 5000;
  a.memLog('export', { n: 1 }); a.memSet('goal', 4); a.memSet('name', 'Hạnh'); a.addReminder({ at: '09:00', text: 'đăng bài UK' }); a.memLoad().macros.sang = [{ id: 'set-market', slots: { market: 'uk' } }]; a.memSave();
  const json = a.memExport(); assert.ok(json.includes('"v":1') || json.includes('"v": 1'));
  const b = boot(); b.memClock.now = () => 9000; b.memLog('export', { n: 2 });
  const r = b.memImport(json); assert.equal(r.ok, true);
  const m = b.memLoad();
  assert.equal(m.goal, 4); assert.equal(m.name, 'Hạnh'); assert.equal(m.reminders.length, 1); assert.deepEqual(JSON.parse(JSON.stringify(m.macros.sang)), [{ id: 'set-market', slots: { market: 'uk' } }]);
  assert.equal(m.events.length, 2);
  assert.equal(b.memImport(json).ok, true); assert.equal(b.memLoad().events.length, 2, 'nhập lại không nhân đôi');
});

test('memImport từ chối rác và phiên bản lạ, trí nhớ cũ giữ nguyên', () => {
  const g = boot(); g.memSet('goal', 7);
  assert.equal(g.memImport('not json').ok, false);
  assert.equal(g.memImport(JSON.stringify({ v: 2, events: [] })).ok, false);
  assert.equal(g.memImport(JSON.stringify({ hello: 1 })).ok, false);
  assert.equal(g.memLoad().goal, 7);
  g.memClear(); assert.equal(g.memLoad().goal, 3); assert.equal(g.memLoad().events.length, 0);
});

test('dueReminders: đúng giờ nổ một lần mỗi ngày, ngày sau nổ lại', () => {
  const g = boot(); g.addReminder({ at: '08:00', text: 'đăng bài' }); g.addReminder({ at: '14:30', text: 'inbox' });
  const d = (s) => new Date(s);
  assert.equal(g.dueReminders(d('2026-12-30T07:59:00')).length, 0);
  const due = g.dueReminders(d('2026-12-30T08:03:00')); assert.equal(due.length, 1); assert.equal(due[0].text, 'đăng bài');
  assert.equal(g.dueReminders(d('2026-12-30T08:10:00')).length, 0, 'đã nổ hôm nay');
  assert.equal(g.dueReminders(d('2026-12-30T16:00:00')).length, 0, 'quá 30 phút thì thôi');
  assert.equal(g.dueReminders(d('2026-12-31T08:00:00')).length, 1);
});

test('memSummary đếm theo loại từ mốc; memReport ra chữ; botMemoryPane có nút xuất/nhập/xoá', () => {
  const g = boot(); let t = 10_000; g.memClock.now = () => t;
  g.memLog('export', { n: 1 }); t = 20_000; g.memLog('export', { n: 2 }); g.memLog('fill', {});
  assert.deepEqual(JSON.parse(JSON.stringify(g.memSummary(15_000))), { count: 2, byType: { export: 1, fill: 1 } });
  assert.match(g.memReport(), /ảnh|việc/);
  const flat = e => [e, ...(e.children || []).flatMap(flat)];
  const txt = flat(g.botMemoryPane()).map(e => e.textContent).join(' ');
  for (const s of ['Xuất trí nhớ', 'Nhập trí nhớ', 'Xoá trí nhớ']) assert.ok(txt.includes(s), s);
});
