import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'bot_memory.js', 'bot_tour.js'];
const NAMES = ['TOURS', 'Tour', 'HINTS', 'hintTargets', 'dismissHint', 'botNudge', 'setPaused', 'botPaused', 'togglePause', 'hideFor24h', 'botHidden', 'showBotAgain', 'memLoad', 'memClock', 'startTour', 'botTourButton', 'tourFor', 'PS'];
const boot = () => loadSrc(FILES, NAMES);
const fakeDom = (present) => { const shown = [], cleared = []; return { shown, cleared, find: s => (present.includes(s.sel) ? { sel: s.sel } : null), spot: (elm, step, i, n) => shown.push([step.sel, i, n]), clear: () => cleared.push(1) }; };

test('TOURS: tour lần đầu ≥ 6 bước, tour canva ≥ 4, mỗi bước có sel và text', () => {
  const g = boot();
  assert.ok(g.TOURS.first.length >= 6 && g.TOURS.canva.length >= 4);
  for (const t of Object.values(g.TOURS)) for (const s of t) assert.ok(s.sel && s.text, JSON.stringify(s));
});

test('Tour: bỏ qua bước thiếu phần tử, tiến/lùi trong biên, kết thúc ghi trí nhớ', () => {
  const g = boot();
  const steps = [{ sel: 'a', text: '1' }, { sel: 'missing', text: '2' }, { sel: 'c', text: '3' }, { sel: 'd', text: '4' }];
  const dom = fakeDom(['a', 'c', 'd']); const t = new g.Tour('demo', steps, dom);
  t.start(); assert.equal(t.index, 0);
  t.next(); assert.equal(t.index, 2, 'bỏ qua bước 2 thiếu phần tử');
  t.back(); assert.equal(t.index, 0, 'lùi cũng bỏ qua bước thiếu');
  t.back(); assert.equal(t.index, 0, 'không lùi quá đầu');
  t.next(); t.next(); assert.equal(t.index, 3); assert.equal(t.done, false);
  t.next(); assert.equal(t.done, true); assert.ok(dom.cleared.length >= 1); assert.ok(g.memLoad().tours.demo);
  assert.deepEqual(JSON.parse(JSON.stringify(dom.shown.map(s => s[0]))), ['a', 'c', 'a', 'c', 'd']);
});

test('Tour: toàn bộ phần tử thiếu thì kết thúc ngay, không treo; advanceOn tự qua bước', () => {
  const g = boot();
  const t = new g.Tour('x', [{ sel: 'q', text: '1' }, { sel: 'r', text: '2' }], fakeDom([]));
  t.start(); assert.equal(t.done, true);
  const dom = fakeDom(['a', 'b']); const t2 = new g.Tour('y', [{ sel: 'a', text: '1', advanceOn: 'click' }, { sel: 'b', text: '2' }], dom);
  t2.start(); t2.targetEvent('click'); assert.equal(t2.index, 1);
  t2.stop(); assert.equal(t2.done, true); assert.equal(g.memLoad().tours.y, undefined, 'dừng giữa chừng không tính là xong');
});

test('hintTargets loại chấm đã "Đã hiểu"; dismissHint ghi trí nhớ', () => {
  const g = boot();
  const all = [...g.hintTargets()]; assert.ok(all.length >= 4);
  g.dismissHint(all[0].sel);
  const left = [...g.hintTargets()]; assert.equal(left.length, all.length - 1); assert.ok(!left.some(h => h.sel === all[0].sel));
  assert.ok(g.memLoad().hints[all[0].sel]);
});

test('nudge: mỗi loại một lần mỗi phiên, đúng điều kiện', () => {
  const g = boot(); const st = { done: {} };
  assert.equal(g.botNudge({ kind: 'dwell', section: 'Chữ', seconds: 30 }, st), null);
  const n1 = g.botNudge({ kind: 'dwell', section: 'Chữ', seconds: 61 }, st); assert.ok(n1 && /Chữ/.test(n1.text));
  assert.equal(g.botNudge({ kind: 'dwell', section: 'Chữ', seconds: 90 }, st), null, 'một lần mỗi phiên');
  assert.equal(g.botNudge({ kind: 'errors', errors: 1 }, st), null); assert.ok(g.botNudge({ kind: 'errors', errors: 2 }, st));
  assert.equal(g.botNudge({ kind: 'exit', inEditor: false, exportsToday: 0 }, st), null);
  assert.ok(g.botNudge({ kind: 'exit', inEditor: true, exportsToday: 0 }, st));
});

test('tạm dừng và ẩn 24 giờ lưu trong trí nhớ', () => {
  const g = boot(); g.memClock.now = () => 1_000_000;
  assert.equal(g.botPaused(), false); assert.equal(g.togglePause(), true); assert.equal(g.botPaused(), true); assert.equal(g.memLoad().paused, true); assert.equal(g.togglePause(), false);
  assert.equal(g.botHidden(), false); g.hideFor24h(); assert.equal(g.botHidden(), true);
  g.memClock.now = () => 1_000_000 + 24 * 3600_000 + 1; assert.equal(g.botHidden(), false);
  g.hideFor24h(); g.showBotAgain(); assert.equal(g.botHidden(), false);
});

test('nút riêng bật tour: class botTourBtn, chữ "Dẫn tôi đi"; tourFor chọn tour canva khi đang trong trình sửa', () => {
  const g = boot(); const b = g.botTourButton();
  assert.equal(b.className, 'botTourBtn'); assert.match(b.textContent, /Dẫn tôi đi/);
  g.PS.spec = null; assert.equal(g.tourFor(), 'first'); g.PS.spec = { tpl: 'x' }; assert.equal(g.tourFor(), 'canva');
});
