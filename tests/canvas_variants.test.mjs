/* VIỆC 1–3: logotext ẩn khi đã thay logo, logo chừa khoảng thở, chữ dài tự co, biến thể (tông màu / lật / font) có lọc tương phản + chồng lấn. */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';
import { recCtx, named } from './ctxrec.mjs';

const g = loadSrc(['brand.js', 'canvas_tpl.js'], ['drawPage', 'layoutText', 'fitText', 'derive', 'textFields', 'MARKETS', 'LOGO_CLEAR', 'containBox',
  'overlapIssues', 'contrastRatio', 'tplVariants', 'applyVariant', 'mirrorPage', 'swapFonts', 'tonePage', 'FONT_REFS']);
const near = (a, b, eps = .01) => assert.ok(Math.abs(a - b) < eps, `${a} ≠ ${b}`);
const J = x => JSON.parse(JSON.stringify(x));   // mảng/đối tượng từ sandbox vm sang realm test
const run = (s, o = {}) => ({ s, f: 'YALBszUSD-E,0', sz: 10, c: '#011e46', al: 'start', lh: 1, ...o });
const text = (x, y, w, h, s, o = {}) => ({ t: 'text', x, y, w, h, runs: [run(s, o)] });
const logo = (x, y, w, h, op) => ({ t: 'rect', x, y, w, h, img: { id: 'MAHbcSnobCk', box: [0, 0, w, h, 0] }, ...(op != null ? { op } : {}) });
const photo = (x, y, w, h) => ({ t: 'rect', x, y, w, h, img: { id: 'MAHphoto', box: [0, 0, w, h, 0] } });
const page = (els, roles = {}, bg = { color: '#fdfaf0' }) => ({ src: 'uk:22', w: 1080, h: 1350, bg, meta: { title: 't', series: '', family: 'f', roles }, els });
const LOGO = { width: 1600, height: 730 };
const spec0 = { photos: {}, trans: {}, texts: {}, waNumber: '' };
const env0 = { photos: [], market: g.MARKETS.uk, logoImg: LOGO };

/* ---------- VIỆC 1 ---------- */
test('derive: chu role logotext bi an khi da co logoImg, giu khi khong co; textFields bo logotext', () => {
  const p = page([logo(417, 1028, 240, 106), text(495, 1064, 323, 33, 'lotus smock factory'), text(100, 100, 400, 40, 'Our story')], { 0: 'logo', 1: 'logotext' });
  const d = g.derive(p, spec0, env0);
  assert.equal(d.els[1].hidden, true); assert.equal(d.els[1].runs[0].s, '');
  assert.equal(d.els[2].hidden, undefined); assert.equal(d.els[2].runs[0].s, 'Our story');
  const d2 = g.derive(p, spec0, { ...env0, logoImg: null });
  assert.notEqual(d2.els[1].hidden, true); assert.equal(d2.els[1].runs[0].s, 'lotus smock factory');
  assert.deepEqual(J(g.textFields(p).map(f => f.key)), ['2.0']);
  const ctx = recCtx(); g.drawPage(ctx, d, 1, env0);
  const words = named(ctx, 'fillText').map(c => c[1]);   // fillText vẽ từng từ
  assert.ok(!words.some(w => /lotus|smock|factory/i.test(w)), 'khong ve chu ten xuong: ' + words.join(' '));
  assert.ok(words.includes('Our') && words.includes('story'));
});
test('derive: logotext trong group cung bi an', () => {
  const p = page([{ t: 'group', x: 40, y: 400, w: 1000, h: 520, kids: [logo(43, 439, 993, 519), text(491, 693, 238, 28, 'Hand smocked')] }], { '0.0': 'logo', '0.1': 'logotext' });
  const d = g.derive(p, spec0, env0);
  assert.equal(d.els[0].kids[1].hidden, true); assert.equal(d.els[0].kids[0].img.logo, true);
});
test('derive: logo contain-fit trong o da chua khoang tho LOGO_CLEAR moi canh', () => {
  assert.ok(g.LOGO_CLEAR >= .04 && g.LOGO_CLEAR <= .08, 'khoang tho 4–8%');
  const p = page([logo(0, 0, 493, 247)], { 0: 'logo' });
  const d = g.derive(p, spec0, env0), b = d.els[0].img.box, m = g.LOGO_CLEAR;
  const inner = g.containBox(493 * (1 - 2 * m), 247 * (1 - 2 * m), 1600, 730);
  near(b[0], 493 * m + inner[0]); near(b[1], 247 * m + inner[1]); near(b[2], inner[2]); near(b[3], inner[3]);
  assert.ok(b[1] > 247 * m - .01 && b[1] + b[3] < 247 * (1 - m) + .01, 'logo nam gon trong khung da co');
});

/* ---------- VIỆC 2 ---------- */
const mSz = (s, r) => r.sz * s.length;   // đo theo cỡ chữ: mỗi ký tự rộng = sz
test('fitText: vua o thi giu nguyen; qua cao thi co 4%/buoc toi khi vua; toi thieu 55% roi cat dong cuoi bang …', () => {
  const runs = [run('aaaa bbbb cccc dddd')];
  const ok = g.fitText(runs, 100, 25, mSz);
  assert.equal(ok.scale, 1); assert.equal(ok.runs[0].sz, 10); assert.equal(ok.L.lines.length, 2); near(ok.L.height, 20); assert.equal(ok.truncated, false);
  const fit = g.fitText(runs, 100, 15, mSz);   // dung sai 1px (Canva làm tròn khung): 2 dòng × 8 = 16 ≤ 15 + 1
  near(fit.scale, .8); near(fit.runs[0].sz, 8); assert.ok(fit.L.height <= 16, 'cao ' + fit.L.height); assert.equal(fit.truncated, false);
  const strict = g.fitText(runs, 100, 13, mSz); near(strict.scale, .68); assert.ok(strict.L.height <= 14);
  assert.equal(runs[0].sz, 10, 'khong sua run goc');
  const cut = g.fitText(runs, 100, 5, mSz);
  near(cut.scale, .55); near(cut.runs[0].sz, 5.5); assert.equal(cut.L.lines.length, 1); assert.equal(cut.truncated, true);
  const last = cut.L.lines[0].items; assert.ok(last[last.length - 1].text.endsWith('…'), 'dong cuoi co …: ' + last.map(i => i.text).join(' '));
  const width = last.reduce((a, i) => a + i.text.length * 5.5, 0) + (last.length - 1) * 5.5; assert.ok(width <= 100, 'dong cat vua be rong');
  const two = g.fitText([run('aa', { sz: 10 }), run(' BBBB', { sz: 20, b: 1 })], 1000, 15, mSz);
  near(two.runs[0].sz / two.runs[1].sz, .5, .001);   // mọi run co cùng tỉ lệ
  near(two.scale, .8);
});
test('drawTextBlock (qua drawPage): chu text qua cao so voi o thi ve voi font nho hon; chu vua o giu nguyen cỡ', () => {
  const fits = page([text(0, 0, 400, 60, 'ngắn', { sz: 40, lh: 1.2 })]);
  const c1 = recCtx(); g.drawPage(c1, fits, 1, {});
  assert.ok(c1.props.some(([k, v]) => k === 'font' && /\b40px\b/.test(v)));
  const tall = page([text(0, 0, 100, 30, 'aaaa bbbb cccc dddd eeee ffff', { sz: 20, lh: 1.2 })]);   // 10px/ký tự → 3 dòng × 24 = 72 > 30
  const c2 = recCtx(); g.drawPage(c2, tall, 1, {});
  const fonts = c2.props.filter(([k]) => k === 'font').map(([, v]) => parseFloat(v.match(/(\d+(\.\d+)?)px/)[1]));
  const used = fonts.filter((v, i, a) => a.indexOf(v) === i);
  assert.ok(Math.min(...fonts) < 20, 'co font nho hon 20px: ' + used.join(','));
  const drawn = named(c2, 'fillText'); assert.ok(drawn.length >= 1);
  const ys = drawn.map(c => c[3]); assert.ok(Math.max(...ys) <= 30 + 1, 'moi dong nam trong o cao 30: ' + ys.join(','));
});

/* ---------- VIỆC 3 ---------- */
test('contrastRatio: navy/kem dat, kem/hong nhat khong dat', () => {
  assert.ok(g.contrastRatio('#011E46', '#FDFAF0') > 12);
  assert.ok(g.contrastRatio('#FDFAF0', '#FD87BE') < 4.5);
  assert.ok(g.contrastRatio('#D3215C', '#FDE3EE') < 4.5, 'hồng đậm trên hồng nhạt chỉ 4.2 → tông hồng đổi chữ hồng sang navy');
  assert.ok(g.contrastRatio('#D3215C', '#FDFAF0') >= 4.5);
  near(g.contrastRatio('#000', '#fff'), 21, .01);
});
test('overlapIssues: chu de logo (hop muc), chu de chu >25%; bo qua logotext, logo mo, decor', () => {
  const bad = page([logo(0, 0, 300, 150), text(50, 50, 200, 40, 'abc')], { 0: 'logo' });
  assert.deepEqual(J(g.overlapIssues(bad).map(i => i.kind)), ['logo']);
  const tt = page([text(0, 0, 300, 40, 'abc'), text(10, 5, 300, 40, 'def'), text(0, 900, 100, 20, 'x')]);
  assert.deepEqual(J(g.overlapIssues(tt).map(i => [i.kind, i.a, i.b])), [['text', '0', '1']]);
  const fine = page([logo(417, 1028, 240, 106), text(495, 1064, 323, 33, 'lotus smock factory'), logo(0, 0, 300, 150, .2), text(50, 50, 200, 40, 'abc'),
    { t: 'group', x: 0, y: 0, w: 600, h: 200, kids: [logo(19, 1114, 548, 154), text(159, 1135, 376, 112, '{{wa}}')] }], { 0: 'logo', 1: 'logotext', 2: 'logo', '4.0': 'decor', '4.1': 'wa' });
  assert.deepEqual(J(g.overlapIssues(fine)), []);
  // tiêu đề to ngay dưới logo đầu trang (us1:111): hộp khung chạm nhau nhưng mực không đè
  const header = page([{ t: 'rect', x: 653.08, y: 5.06, w: 410.3, h: 205.89, img: { id: 'MAG9iGvu_9I', box: [0, -103.99, 410.3, 410.3, 0] } },
    text(343.41, 170.37, 699.22, 143.72, 'New Fabrics', { sz: 120.24, lh: 1.14 })], { 0: 'logo' });
  assert.deepEqual(J(g.overlapIssues(header)), []);
});
test('mirrorPage: x doi guong cho moi phan tu va con trong group, anh KHONG lat diem anh (chu theu trong anh phai doc xuoi), can le doi, duong thang doi, chu khong doi', () => {
  const p = page([photo(100, 200, 300, 400), text(50, 50, 200, 40, 'abc', { al: 'start' }),
    { t: 'group', x: 500, y: 500, w: 400, h: 300, kids: [{ t: 'rect', x: 500, y: 500, w: 100, h: 100, fill: '#fff' }, text(600, 500, 200, 50, 'in group', { al: 'end' })] },
    { t: 'line', x: 0, y: 0, w: 0, h: 0, a: [100, 600], b: [500, 600], st: [3, '#333'] },
    { t: 'shape', x: 10, y: 10, w: 100, h: 50, vb: [100, 40], paths: [{ d: 'M0 0L100 0L80 40L0 40z', fill: '#f0c485' }] }], { 0: 'photo' }, { color: '#fff', img: { id: 'MAHbg', box: [-20, 0, 1120, 1350, 0] } });
  p.els[0].img.box = [-50, 0, 400, 400, 0];
  const m = g.mirrorPage(p);
  assert.equal(p.els[0].x, 100, 'khong sua trang goc');
  assert.equal(m.els[0].x, 1080 - 100 - 300); assert.ok(!m.els[0].img.flip || !m.els[0].img.flip[0], 'anh khong lat'); near(m.els[0].img.box[0], -50, .001);
  assert.equal(m.els[1].x, 1080 - 50 - 200); assert.equal(m.els[1].runs[0].al, 'end'); assert.equal(m.els[1].runs[0].s, 'abc');
  assert.equal(m.els[2].x, 1080 - 500 - 400); assert.equal(m.els[2].kids[0].x, 1080 - 500 - 100); assert.equal(m.els[2].kids[1].x, 1080 - 600 - 200); assert.equal(m.els[2].kids[1].runs[0].al, 'start');
  assert.deepEqual(J(m.els[3].a), [980, 600]); assert.deepEqual(J(m.els[3].b), [580, 600]);
  assert.equal(m.els[4].mx, true, 'shape path bat doi xung: danh dau ve lat');
  assert.ok(!m.bg.img.flip, 'nen anh khong lat'); near(m.bg.img.box[0], -20, .001);
  const imgShape = { t: 'shape', x: 10, y: 200, w: 100, h: 50, vb: [100, 40], paths: [{ d: 'M0 0L100 0L80 40L0 40z', img: { id: 'MAHtex', box: [0, 0, 100, 50, 0] } }] };
  assert.equal(g.mirrorPage(page([imgShape])).els[0].mx, undefined, 'hinh co anh ben trong khong lat diem anh');
  const twice = g.mirrorPage(m); assert.equal(twice.els[0].x, 100); assert.equal(twice.els[4].mx, undefined);
  const ctx = recCtx(); g.drawPage(ctx, m, 1, { assets: {} });   // vẽ được, không lỗi
  assert.ok(named(ctx, 'scale').some(c => c[1] === -1), 'shape mx ve voi scale(-1,1)');
});
test('swapFonts: Alice ↔ Amoresa cho tieu de (sz lon), Jost ↔ UTM Avo cho than; giu sz va weight', () => {
  const p = page([text(0, 0, 500, 60, 'Title', { f: 'YALBszUSD-E,1', sz: 48 }), text(0, 100, 500, 30, 'body', { f: 'YAHWvG0rN-U,1', sz: 20 }),
    text(0, 200, 500, 30, 'small serif', { f: 'YALBszUSD-E,0', sz: 20 }), text(0, 300, 500, 60, 'Script', { f: 'YAGL3kvWvaU,0', sz: 60 }), text(0, 400, 500, 30, 'sans', { f: 'YAFdJvSyp_k,2', sz: 18 })]);
  const s = g.swapFonts(p);
  assert.equal(s.els[0].runs[0].f, 'YAGL3kvWvaU,1'); assert.equal(s.els[0].runs[0].sz, 48);
  assert.equal(s.els[1].runs[0].f, 'YAFdJvSyp_k,1');
  assert.equal(s.els[2].runs[0].f, 'YALBszUSD-E,0', 'Alice co nho (than bai) giu nguyen');
  assert.equal(s.els[3].runs[0].f, 'YALBszUSD-E,0');
  assert.equal(s.els[4].runs[0].f, 'YAHWvG0rN-U,2');
  assert.equal(p.els[0].runs[0].f, 'YALBszUSD-E,1', 'khong sua goc');
});
test('tonePage: doi mau gan mau thuong hieu theo tong, anh giu nguyen, mau la giu nguyen', () => {
  const p = page([photo(0, 0, 500, 500), { t: 'rect', x: 0, y: 1000, w: 1080, h: 350, fill: '#ffd5e1' }, text(50, 1050, 500, 40, 'Hello', { c: '#011e46' }),
    text(50, 600, 500, 40, 'Pink', { c: '#d3215c' }), text(50, 700, 500, 40, 'Odd', { c: '#753878' }),
    { t: 'shape', x: 0, y: 800, w: 100, h: 100, vb: [64, 64], paths: [{ d: 'M0 0H64V64H0z', fill: '#fdfaf0', st: [2, '#e8dfd0'] }] }], { 0: 'photo' }, { color: '#fdfaf0' });
  const navy = g.tonePage(p, 'navy');
  assert.equal(navy.bg.color.toLowerCase(), '#011e46');
  assert.equal(navy.els[2].runs[0].c.toLowerCase(), '#fdfaf0', 'chu navy → kem');
  assert.equal(navy.els[3].runs[0].c.toLowerCase(), '#fd87be', 'hong dam → hong nhat tren nen navy');
  assert.equal(navy.els[4].runs[0].c, '#753878', 'mau la (tim) giu nguyen');
  assert.equal(navy.els[5].paths[0].fill.toLowerCase(), '#011e46', 'shape mau giay → nen tong');
  assert.deepEqual(J(navy.els[0].img), J(p.els[0].img), 'anh giu nguyen');
  const pink = g.tonePage(p, 'pink'); assert.equal(pink.bg.color.toLowerCase(), '#fde3ee'); assert.equal(pink.els[2].runs[0].c.toLowerCase(), '#011e46');
  assert.equal(pink.els[3].runs[0].c.toLowerCase(), '#011e46', 'chu hong tren nen hong nhat → navy (4.2 < 4.5)'); assert.equal(pink.els[1].fill.toLowerCase(), '#fd87be', 'hinh hong nhat giu hong');
  const cream = g.tonePage(p, 'cream'); assert.equal(cream.bg.color.toLowerCase(), '#fdfaf0');
  // trang nền navy chữ kem: tông kem đảo lại đúng chiều (nền kem, chữ navy)
  const dark = page([text(50, 50, 500, 40, 'Hi', { c: '#fdfaf0' }), text(50, 150, 500, 40, 'Gold', { c: '#f0c485' })], {}, { color: '#011e46' });
  const dc = g.tonePage(dark, 'cream'); assert.equal(dc.bg.color.toLowerCase(), '#fdfaf0'); assert.equal(dc.els[0].runs[0].c.toLowerCase(), '#011e46');
  assert.equal(g.tonePage(dark, 'navy'), null, 'trang da la tong navy → khong co bien the');
  assert.equal(g.tonePage(page([photo(0, 0, 1080, 1350)], { 0: 'photo' }, { img: { id: 'MAHbg', box: [0, 0, 1080, 1350, 0] } }), 'navy'), null, 'nen anh: khong xac dinh mau giay');
});
test('tplVariants: danh sach bien the da loc trung/tuong phan/chong lan; applyVariant ap theo id (ke ca to hop)', () => {
  const p = page([photo(0, 0, 1080, 600), text(100, 700, 880, 100, 'Why choose us', { f: 'YALBszUSD-E,0', sz: 60, c: '#011e46', lh: 1.2 }),
    text(100, 850, 880, 200, 'Hand smocked in our own workshop since 2010', { f: 'YAHWvG0rN-U,1', sz: 28, c: '#011e46', lh: 1.4 }),
    logo(367, 1155, 345, 152)], { 0: 'photo', 3: 'logo' }, { color: '#fdfaf0' });
  const vs = g.tplVariants(p), ids = vs.map(v => v.id);
  assert.ok(vs.length >= 5 && vs.length <= 8, 'so bien the ' + vs.length);
  assert.ok(ids.includes('tone-navy') && ids.includes('tone-pink') && ids.includes('mirror') && ids.includes('font'), ids.join());
  assert.ok(!ids.includes('tone-cream'), 'trang da nen kem → khong lap lai');
  for (const v of vs) { assert.ok(v.name && v.short, v.id); const q = v.apply(p); assert.equal(q.els.length, p.els.length); assert.equal(q.w, 1080); assert.deepEqual(J(g.overlapIssues(q)), []); }
  const nm = vs.find(v => v.id === 'tone-navy+mirror'); assert.ok(nm, 'to hop tong + lat');
  const q = g.applyVariant(p, 'tone-navy+mirror'); assert.equal(q.bg.color.toLowerCase(), '#011e46'); assert.equal(q.els[1].x, 1080 - 100 - 880); assert.equal(q.els[1].runs[0].c.toLowerCase(), '#fdfaf0');
  assert.equal(g.applyVariant(p, ''), p); assert.equal(g.applyVariant(p, 'khong-co'), p);
  assert.equal(g.tplVariants(p), vs, 'cache theo trang');
  // trang có chữ xám trên trắng: tông navy rớt (xám trên navy < 4.5), tông hồng vẫn còn
  const grey = page([text(100, 100, 800, 100, 'Grey', { c: '#545454' })], {}, { color: '#ffffff' });
  const gi = g.tplVariants(grey).map(v => v.id); assert.ok(!gi.includes('tone-navy'), gi.join()); assert.ok(gi.includes('tone-pink'));
  // trang gốc đã có chữ đè logo → không sinh biến thể
  assert.deepEqual(J(g.tplVariants(page([logo(0, 0, 300, 150), text(50, 50, 200, 40, 'abc')], { 0: 'logo' }))), []);
  // nền ảnh toàn trang: không có tông màu, vẫn có lật
  const bgimg = g.tplVariants(page([text(100, 100, 800, 100, 'Hi', { c: '#ffffff' })], {}, { img: { id: 'MAHbg', box: [0, 0, 1080, 1350, 0] } })).map(v => v.id);
  assert.ok(bgimg.includes('mirror') && !bgimg.some(i => i.startsWith('tone')), bgimg.join());
});
