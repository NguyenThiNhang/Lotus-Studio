import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';
import { recCtx, named } from './ctxrec.mjs';

const g = loadSrc(['brand.js', 'canvas_tpl.js'], ['drawPage', 'layoutText', 'fontFor', 'derive', 'elKey', 'FONT_REFS', 'coverBox', 'MARKETS', 'textFields', 'photoSlots']);
const near = (a, b, eps = .01) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const page = els => ({ src: 'uk:9', w: 1080, h: 1350, bg: { color: '#011e46' }, els });

test('drawPage: nen, rect mau, rect anh theo imageBox, xoay quanh tam, mo', () => {
  const ctx = recCtx(), img = { w: 1 };
  const p = page([{ t: 'rect', x: 100, y: 200, w: 300, h: 400, fill: '#f0c485', rot: 90, op: .5 },
    { t: 'rect', x: 0, y: 0, w: 1080, h: 1350, img: { id: 'MAHphoto', box: [-20, -40, 1120, 1430, 0] } }]);
  g.drawPage(ctx, p, .5, { assets: { MAHphoto: img }, ghost: '#000' });
  assert.deepEqual(named(ctx, 'scale')[0], ['scale', .5, .5]);
  assert.deepEqual(named(ctx, 'fillRect')[0], ['fillRect', 0, 0, 1080, 1350]);          // nền
  assert.ok(ctx.props.some(([k, v]) => k === 'fillStyle' && v === '#011e46'));
  const tr = named(ctx, 'translate').find(c => c[1] === 250 && c[2] === 400); assert.ok(tr, 'translate về tâm rect');
  near(named(ctx, 'rotate')[0][1], Math.PI / 2);
  assert.ok(ctx.props.some(([k, v]) => k === 'globalAlpha' && v === .5));
  assert.ok(named(ctx, 'fillRect').some(c => c[1] === 0 && c[2] === 0 && c[3] === 300 && c[4] === 400));   // rect vẽ tại gốc sau translate
  const di = named(ctx, 'drawImage').find(c => c[1] === img); assert.deepEqual(di.slice(2), [-20, -40, 1120, 1430]);
  assert.ok(named(ctx, 'clip').length >= 1);
});

test('drawPage: shape path theo viewBox, duong thang, group, phan tu la khong nem loi, asset thieu ve ghost', () => {
  const ctx = recCtx();
  const p = page([{ t: 'shape', x: 10, y: 20, w: 128, h: 64, vb: [64, 64], paths: [{ d: 'M32 0A32 32 0 1 0 32 64A32 32 0 1 0 32 0z', fill: '#79000d', st: [4, '#f0c485'] }] },
    { t: 'line', x: 0, y: 0, w: 0, h: 0, a: [226.38, 603.38], b: [853.61, 603.38], st: [3, '#333333'] },
    { t: 'group', x: 0, y: 0, w: 500, h: 500, kids: [{ t: 'rect', x: 50, y: 60, w: 70, h: 80, fill: '#fff' }] },
    { t: 'rect', x: 0, y: 0, w: 100, h: 100, img: { id: 'MAHmissing', box: [0, 0, 100, 100, 0] } },
    { t: 'wtf', x: 0, y: 0, w: 1, h: 1 }]);
  g.drawPage(ctx, p, 1, { assets: {}, ghost: '#011e46' });
  const paths = named(ctx, 'fill').filter(c => c[1] && c[1].parts);
  assert.ok(paths.length >= 1, 'fill(Path2D) cho shape');
  const inner = paths[0][1].parts[0]; assert.equal(inner[0].d, 'M32 0A32 32 0 1 0 32 64A32 32 0 1 0 32 0z'); assert.deepEqual([...inner[1].a], [2, 0, 0, 1, 0, 0]);
  assert.ok(named(ctx, 'stroke').some(c => c[1] && c[1].parts), 'stroke(Path2D)');
  assert.ok(ctx.props.some(([k, v]) => k === 'lineWidth' && v === 4));
  assert.deepEqual(named(ctx, 'moveTo')[0].slice(1), [226.38, 603.38]); assert.deepEqual(named(ctx, 'lineTo')[0].slice(1), [853.61, 603.38]);
  assert.ok(ctx.props.some(([k, v]) => k === 'lineWidth' && v === 3));
  assert.ok(named(ctx, 'fillRect').some(c => c[3] === 70 && c[4] === 80), 'con trong group được vẽ');
  assert.ok(named(ctx, 'setLineDash').length >= 1, 'ghost nét đứt cho asset thiếu');
});

test('drawPage: khong ghost khi env.ghost tat (xuat)', () => {
  const ctx = recCtx();
  g.drawPage(ctx, page([{ t: 'rect', x: 0, y: 0, w: 100, h: 100, img: { id: 'MAHmissing', box: [0, 0, 100, 100, 0] } }]), 1, { assets: {}, ghost: null });
  assert.equal(named(ctx, 'setLineDash').length, 0);
});

const m = (s) => 10 * s.length;
test('layoutText: goi dong theo be rong, xuong dong, can giua/phai', () => {
  const runs = [{ s: 'aaaa bbbb cccc', f: 'x', sz: 10, c: '#000', al: 'start', lh: 1.2 }];
  const L = g.layoutText(runs, 100, m);
  assert.equal(L.lines.length, 2); assert.equal(L.lines[0].items.map(i => i.text).join(' '), 'aaaa bbbb'); assert.equal(L.lines[1].items[0].text, 'cccc');
  near(L.lines[0].h, 12); near(L.lines[1].y, 12); near(L.height, 24);
  const C = g.layoutText([{ ...runs[0], al: 'center', s: 'ab' }], 100, m); near(C.lines[0].items[0].x, 40);
  const E = g.layoutText([{ ...runs[0], al: 'end', s: 'ab' }], 100, m); near(E.lines[0].items[0].x, 80);
  const N = g.layoutText([{ ...runs[0], s: 'a\nb' }], 100, m); assert.equal(N.lines.length, 2);
});
test('layoutText: justify gian khoang trang tru dong cuoi; bullet thut dong; letterSpacing cong them; run dam giu font rieng', () => {
  const J = g.layoutText([{ s: 'aa bb cc dd', f: 'x', sz: 10, c: '#000', al: 'justify', lh: 1 }], 70, m);
  // dòng 1 'aa bb cc' = 80 > 70 → 'aa bb' (50) rồi 'cc dd'. dòng 1 justify: khoảng trắng giãn để 'bb' kết thúc ở 70
  const l1 = J.lines[0].items; assert.equal(l1[0].text, 'aa'); near(l1[l1.length - 1].x + m('bb'), 70);
  const last = J.lines[J.lines.length - 1].items; near(last[0].x, 0); assert.ok(last[last.length - 1].x + m('dd') < 70, 'dòng cuối không giãn');
  const B = g.layoutText([{ s: 'xy', f: 'x', sz: 10, c: '#000', al: 'start', lh: 1, lm: 'bulleted' }], 200, m);
  near(B.lines[0].items[0].x, 12); assert.equal(B.lines[0].bullet, true);
  const S = g.layoutText([{ s: 'abcd', f: 'x', sz: 10, c: '#000', al: 'end', lh: 1, ls: .1 }], 100, m);
  near(S.lines[0].items[0].x, 100 - (40 + 4));
  const R = g.layoutText([{ s: 'ab ', f: 'x', sz: 10, c: '#000', al: 'start', lh: 1 }, { s: 'cd', f: 'x', sz: 20, c: '#000', al: 'start', lh: 1, b: 1 }], 200, m);
  assert.equal(R.lines[0].items.length, 2); assert.equal(R.lines[0].items[1].run.b, 1); near(R.lines[0].h, 20);
});

test('fontFor va FONT_REFS', () => {
  assert.equal(g.fontFor({ f: 'YALBszUSD-E,0', sz: 40, b: 1 }), 'bold 40px Alice, Georgia, serif');
  assert.equal(g.fontFor({ f: 'YAHWvG0rN-U,2', sz: 20, i: 1 }), 'italic 400 20px "UTM Avo", Jost, Arial, sans-serif');
  assert.equal(g.fontFor({ f: 'YAGL3kvWvaU,0', sz: 50 }), '400 50px "Amoresa Aged", "Great Vibes", cursive');
  assert.match(g.fontFor({ f: 'ZZunknown,0', sz: 10 }), /400 10px .*Alice/);
  assert.ok(g.FONT_REFS['YAFcfknkruY'].family.includes('Great Vibes') || g.FONT_REFS['YAFcfknkruY'].family.includes('Amoresa'));
});

test('derive: o anh ← anh nguoi dung cover-fit, logo, wa, price, chu sua, o trong', () => {
  const p = { src: 'uk:44', w: 1080, h: 1350, bg: { color: '#fff' }, meta: { roles: { 0: 'photo', 1: 'logo', 2: 'wa', 3: 'price', 5: 'photo' } },
    els: [{ t: 'rect', x: 0, y: 0, w: 500, h: 500, img: { id: 'MAHp', box: [0, 0, 500, 500, 0] } },
      { t: 'rect', x: 10, y: 10, w: 345, h: 152, img: { id: 'MAHbcSnobCk', box: [0, 0, 345, 152, 0] } },
      { t: 'text', x: 0, y: 0, w: 400, h: 30, runs: [{ s: '{{wa}}', f: 'x', sz: 23, c: '#000', al: 'start', lh: 1 }] },
      { t: 'text', x: 0, y: 0, w: 400, h: 30, runs: [{ s: '', f: 'x', sz: 23, c: '#000', al: 'start', lh: 1 }] },
      { t: 'text', x: 0, y: 0, w: 400, h: 30, runs: [{ s: 'Hand smocked', f: 'x', sz: 23, c: '#000', al: 'start', lh: 1 }, { s: ' since 2010', f: 'x', sz: 23, c: '#000', al: 'start', lh: 1, b: 1 }] },
      { t: 'rect', x: 0, y: 600, w: 500, h: 500, img: { id: 'MAHq', box: [0, 0, 500, 500, 0] } }] };
  const photo = { width: 1000, height: 500 };
  const d = g.derive(p, { photos: { 0: 0 }, trans: { 0: { zoom: 1, px: 0, py: 0 } }, texts: { '4.0': 'Smocked by hand' }, waNumber: '+84 912', waName: 'Ariana' }, { photos: [photo], market: g.MARKETS.uk });
  assert.equal(d.els[0].img.user, 0); assert.deepEqual([...d.els[0].img.box], [-250, 0, 1000, 500, 0]);
  assert.equal(d.els[1].img.logo, true);
  assert.equal(d.els[2].runs[0].s, 'whatsapp: +84 912');
  assert.equal(d.els[3].runs[0].s, '');
  assert.equal(d.els[4].runs[0].s, 'Smocked by hand'); assert.equal(d.els[4].runs[1].s, ' since 2010');
  assert.equal(d.els[5].img.empty, 2);          // ô ảnh thứ 2 chưa gán
  assert.equal(p.els[0].img.id, 'MAHp', 'không sửa trang gốc');
  const nowa = g.derive(p, { photos: {}, trans: {}, texts: {}, waNumber: '' }, { photos: [], market: g.MARKETS.uk });
  assert.equal(nowa.els[2].runs[0].s, '');
});
test('coverBox: zoom va pan', () => {
  assert.deepEqual([...g.coverBox(500, 500, 1000, 500, { zoom: 1, px: 0, py: 0 })], [-250, 0, 1000, 500]);
  assert.deepEqual([...g.coverBox(500, 500, 1000, 500, { zoom: 1, px: 1, py: 0 })], [-500, 0, 1000, 500]);
  assert.deepEqual([...g.coverBox(500, 500, 1000, 500, { zoom: 2, px: 0, py: 0 })], [-750, -250, 2000, 1000]);
});
test('elKey: id + recolor', () => {
  assert.equal(g.elKey({ id: 'MAHa', box: [] }), 'MAHa');
  assert.equal(g.elKey({ id: 'MAHa', box: [], rc: { '#000000': '#ffc266' } }), 'MAHa_000000-ffc266');
});

test('FONT_REFS: ten font doc tu PPTX Canva -> nhom font dung (mono, Helvetica, Alta)', () => {
  const fam = ref => g.fontFor({ f: ref, sz: 10 });
  assert.match(fam('YAEnS5PguRQ'), /monospace/);          // TT Interphases Mono
  assert.match(fam('YAFcf7zkXN0'), /Helvetica/);          // Helvetica (menu iOS)
  assert.match(fam('YAFdJporQ7M'), /Jost/);               // Alta (sans mảnh) → Jost, không phải UTM Avo
  assert.match(fam('YAHNdWPxd6Q'), /Amoresa|cursive/);    // Brodille (script)
  assert.match(fam('YAEnTI0o408'), /Jost/);               // TT Commons Pro Bold (sans)
  assert.match(fam('YAEl5FtA9yE'), /Alice/);              // Le Jour Serif
  assert.match(fam('YACkoC_IHiw'), /Alice/);              // DejaVu Serif Bold
  assert.match(fam('YALBs0T_l10'), /Amoresa|cursive/);    // Pecita (viết tay)
  assert.match(fam('YAFcfxXiw7c'), /Jost/);               // Frankfurter Highlight (display, không phải script)
});
