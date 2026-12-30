import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'bot_memory.js', 'bot_life.js'];
const NAMES = ['BOT_EVENTS', 'pickMessage', 'dayMood', 'isAsleep', 'streakUpdate', 'streakTouch', 'BADGES', 'newBadges', 'awayReport', 'vnHoliday', 'memLoad', 'memLog', 'memClock', 'memSet', 'lifeMood'];
const boot = () => loadSrc(FILES, NAMES);
const d = s => new Date(s);

test('pickMessage: ưu tiên cao thắng, mỗi id có thời gian nghỉ, không có gì khớp → null', () => {
  const g = boot(); const state = { last: {} };
  const ev = [{ id: 'lo', on: 'idle', prio: 1, cooldown: 1000, say: ['a'] }, { id: 'hi', on: 'idle', prio: 5, cooldown: 1000, say: ['b'] }, { id: 'x', on: 'copy', prio: 9, cooldown: 0, say: ['c'] }];
  const m1 = g.pickMessage({ on: 'idle' }, state, 10_000, ev);
  assert.equal(m1.id, 'hi'); assert.equal(m1.text, 'b');
  assert.equal(g.pickMessage({ on: 'idle' }, state, 10_500, ev).id, 'lo', 'hi đang nghỉ → lo');
  assert.equal(g.pickMessage({ on: 'idle' }, state, 10_600, ev), null, 'cả hai đang nghỉ');
  assert.equal(g.pickMessage({ on: 'idle' }, state, 12_000, ev).id, 'hi');
  assert.equal(g.pickMessage({ on: 'hover' }, state, 12_000, ev), null);
});

test('BOT_EVENTS thật: có lời theo giờ, lễ Việt, rảnh tay, quay lại tab; lọc theo giờ và ngày đúng', () => {
  const g = boot(); const E = [...g.BOT_EVENTS];
  for (const on of ['time', 'idle', 'return', 'copy', 'holiday', 'night']) assert.ok(E.some(e => e.on === on), on);
  const st = { last: {} };
  const morning = g.pickMessage({ on: 'time', hour: 8, date: d('2026-12-30T08:00:00') }, st, 1, E); assert.ok(morning && /sáng|Sáng/.test(morning.text), morning && morning.text);
  const tet = g.pickMessage({ on: 'holiday', date: d('2027-02-06T09:00:00') }, { last: {} }, 1, E); assert.ok(tet && /Tết/.test(tet.text), tet && tet.text);
  assert.equal(g.pickMessage({ on: 'holiday', date: d('2027-03-30T09:00:00') }, { last: {} }, 1, E), null);
});

test('vnHoliday: Tết theo bảng tra, 8/3, 20/10, Trung thu, 2/9', () => {
  const g = boot();
  assert.equal(g.vnHoliday(d('2027-02-06T00:00:00')), 'tet'); assert.equal(g.vnHoliday(d('2027-02-09T00:00:00')), 'tet'); assert.equal(g.vnHoliday(d('2028-01-26T00:00:00')), 'tet');
  assert.equal(g.vnHoliday(d('2027-03-08T00:00:00')), 'women'); assert.equal(g.vnHoliday(d('2027-10-20T00:00:00')), 'vnwomen');
  assert.equal(g.vnHoliday(d('2027-09-15T00:00:00')), 'midautumn'); assert.equal(g.vnHoliday(d('2027-09-02T00:00:00')), 'national');
  assert.equal(g.vnHoliday(d('2027-05-05T00:00:00')), null);
});

test('dayMood: chưa đủ mục tiêu thì càng về chiều càng lo; đủ thì thư giãn', () => {
  const g = boot();
  assert.equal(g.dayMood(d('2026-12-30T09:00:00'), 0, 3), 'calm');
  assert.equal(g.dayMood(d('2026-12-30T13:00:00'), 0, 3), 'concerned');
  assert.equal(g.dayMood(d('2026-12-30T16:00:00'), 0, 3), 'sweaty');
  assert.equal(g.dayMood(d('2026-12-30T20:00:00'), 0, 3), 'panic');
  assert.equal(g.dayMood(d('2026-12-30T20:00:00'), 3, 3), 'relaxed');
  assert.equal(g.dayMood(d('2026-12-30T16:00:00'), 2, 3), 'concerned', 'gần đủ thì bớt lo một bậc');
  assert.equal(g.dayMood(d('2026-12-30T16:00:00'), 0, 0), 'calm', 'không đặt mục tiêu thì không lo');
  assert.equal(g.lifeMood('panic'), 'scared'); assert.equal(g.lifeMood('relaxed'), 'happy'); assert.equal(g.lifeMood('sweaty'), 'dizzy');
});

test('isAsleep: 23:00 ≤ t < 06:00', () => {
  const g = boot();
  assert.equal(g.isAsleep(d('2026-12-30T22:59:00')), false); assert.equal(g.isAsleep(d('2026-12-30T23:00:00')), true);
  assert.equal(g.isAsleep(d('2026-12-30T05:59:00')), true); assert.equal(g.isAsleep(d('2026-12-30T06:00:00')), false);
});

test('streakUpdate: liên tiếp +1, cách một ngày dùng đóng băng, cách hai ngày về 1; đóng băng có lại sau 7 ngày', () => {
  const g = boot();
  let s = g.streakUpdate({ last: '', count: 0, freeze: 0, best: 0 }, '2026-12-01'); assert.equal(s.count, 1);
  s = g.streakUpdate(s, '2026-12-01'); assert.equal(s.count, 1, 'cùng ngày không tăng');
  s = g.streakUpdate(s, '2026-12-02'); assert.equal(s.count, 2);
  s = g.streakUpdate(s, '2026-12-04'); assert.equal(s.count, 1, 'chưa có đóng băng → về 1');
  for (const day of ['05', '06', '07', '08', '09', '10']) s = g.streakUpdate(s, '2026-12-' + day);
  assert.equal(s.count, 7); assert.equal(s.freeze, 1, 'mốc 7 ngày tặng một đóng băng');
  s = g.streakUpdate(s, '2026-12-12'); assert.equal(s.count, 8, 'cách một ngày, đóng băng cứu'); assert.equal(s.freeze, 0);
  s = g.streakUpdate(s, '2026-12-15'); assert.equal(s.count, 1, 'cách hai ngày thì thôi'); assert.equal(s.best, 8);
  assert.deepEqual([...g.streakUpdate({ last: '2026-12-29', count: 6, freeze: 0, best: 6 }, '2026-12-30').milestone ? ['m'] : []], ['m'], 'mốc 7 báo milestone');
});

test('streakTouch ghi vào trí nhớ theo ngày của đồng hồ bot', () => {
  const g = boot(); g.memClock.now = () => d('2026-12-30T10:00:00').getTime();
  g.streakTouch(); g.streakTouch(); assert.equal(g.memLoad().streak.count, 1); assert.equal(g.memLoad().streak.last, '2026-12-30');
  g.memClock.now = () => d('2026-12-31T10:00:00').getTime(); g.streakTouch(); assert.equal(g.memLoad().streak.count, 2);
});

test('BADGES và newBadges: ảnh đầu tiên, hai thị trường, điền Canva, ném 3 lần; không trao hai lần', () => {
  const g = boot(); g.memClock.now = () => 1000;
  assert.ok(g.BADGES.length >= 8);
  assert.deepEqual([...g.newBadges()], []);
  g.memLog('export', { n: 1, market: 'us' });
  let nb = [...g.newBadges()]; assert.ok(nb.some(b => b.id === 'first-export'), JSON.stringify(nb));
  assert.deepEqual([...g.newBadges()], [], 'đã trao thì thôi');
  g.memLog('export', { n: 1, market: 'uk' }); g.memLog('fill', {}); const m = g.memLoad(); m.mascot.throws = 3;
  nb = [...g.newBadges()].map(b => b.id); assert.ok(nb.includes('both-markets') && nb.includes('first-fill') && nb.includes('thrower'), nb.join());
  assert.ok(g.memLoad().badges.includes('thrower'));
});

test('awayReport: vắng > 6 giờ thì có lời tóm tắt, dưới thì null', () => {
  const g = boot(); const t0 = d('2026-12-30T08:00:00').getTime();
  g.memClock.now = () => t0; g.memLog('export', { n: 2, market: 'uk' }); g.memSet('lastSeen', t0);
  assert.equal(g.awayReport(d('2026-12-30T10:00:00')), null);
  const r = g.awayReport(d('2026-12-30T16:00:00')); assert.ok(r && /8 giờ|2 ảnh/.test(r), r);
  assert.equal(g.awayReport(d('2026-12-30T16:00:00'), { lastSeen: 0 }), null, 'chưa từng thấy → không báo');
});
