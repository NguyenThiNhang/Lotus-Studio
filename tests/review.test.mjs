// Các lỗi reviewer tìm ra sau khi xong 10 task: mỗi test một lỗi, viết đỏ trước rồi mới sửa.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSrc, stubCanvas } from './load.mjs';

const ALL = ['brand.js', 'studio.js', 'gen.js', 'series.js', 'blur.js', 'keys.js'];

test('1. spec cua thi truong kia (layout, mua, theme) duoc quy ve thi truong dang chon; doi thi truong xoa lich su undo', () => {
  const g = loadSrc(ALL, ['setMarket', 'specForMarket', 'newSpec', 'PS', 'HIST', 'histCommit', 'histReset', 'THEMES', 'tpl']);
  g.setMarket('us'); g.PS.market = 'us'; const us = { ...g.newSpec('us-this-or-that'), season: 'july4', theme: 'lotus' };
  g.setMarket('uk'); g.PS.market = 'uk'; const fixed = g.specForMarket(us);
  assert.ok(g.tpl().some(t => t.id === fixed.layout) && fixed.layout !== 'us-this-or-that'); assert.equal(fixed.season, 'all'); assert.equal(fixed.theme, g.THEMES[0].id);
  const gen = g.specForMarket({ ...us, gen: true, layout: 'gen' }); assert.equal(gen.layout, 'gen');
  g.PS.spec = { a: 1 }; g.histCommit(); g.PS.spec = { a: 2 }; g.histCommit(); assert.equal(g.HIST.past.length, 1);
  g.histReset(); assert.equal(g.HIST.past.length + g.HIST.future.length, 0); assert.equal(g.HIST.last, null);
});

test('2. ban kinh mo: cung mot gia tri slider (px anh hi) cho xem truoc va ap dung', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'blur.js'], ['blurRadiusFor']);
  assert.equal(g.blurRadiusFor(12, 2400, 2400), 12); assert.equal(g.blurRadiusFor(12, 900, 2400), 4.5); assert.equal(g.blurRadiusFor(12, 720, 2400), 3.6);
});

test('3. anh da lam mo khong giu "original" chua lam mo (thay vai sau do phai dung anh da mo)', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'blur.js'], ['afterBlur']);
  const c = stubCanvas(2400, 3000), l = stubCanvas(900, 1125); const old = { name: 'a.jpg', original: { name: 'raw.jpg' } };
  const np = g.afterBlur(old, c, l); assert.equal(np.original, undefined); assert.equal(np.name, 'a_mo.jpg'); assert.equal(np.lo, l);
});

test('4. bo cuc danh dau full chi khi anh dau phu kin khung', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['SKELETONS', 'SK_IDS', 'FORMATS']);
  for (const sk of g.SK_IDS) for (const [W, H] of Object.values(g.FORMATS)) { const L = g.SKELETONS[sk](W, H, 'rect', () => .5); if (!L.full) continue;
    const p = L.photos[0]; assert.ok(p.x <= 0 && p.y <= 0 && p.x + p.w >= W && p.y + p.h >= H, sk + ' full nhung anh ' + JSON.stringify(p)); }
});

test('5. mau nhan xuat CapCut trung voi PALETTE, nhan chon mau dung ten mau Lotus', () => {
  const cc = fs.readFileSync(new URL('../video/src/capcut.js', import.meta.url), 'utf8'), ui = fs.readFileSync(new URL('../video/src/ui.js', import.meta.url), 'utf8'), eng = fs.readFileSync(new URL('../video/src/engine.js', import.meta.url), 'utf8');
  assert.doesNotMatch(cc, /#6DBA5B|#1259A2/i); assert.match(cc, /orange: '#F0C485'/); assert.doesNotMatch(ui, /Đỏ cam|'Cam'/); assert.doesNotMatch(eng, /Nền xanh/);
});

test('6. tieu de UK khong IN HOA toan bo (font script Amoresa)', () => {
  const g = loadSrc(['brand.js'], ['MARKETS']);
  const uk = g.MARKETS.uk, heads = [...uk.lines, ...Object.values(uk.seasons).flatMap(s => s.heads)];
  for (const h of heads) assert.ok(/[a-z]/.test(h) || h === 'Q&A', h);
});
