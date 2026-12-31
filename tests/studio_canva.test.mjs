import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'canva_ui.js', 'pptx.js'];
const PAGE = { src: 'uk:17', w: 1080, h: 1350, bg: { color: '#fff' }, meta: { family: 'f', title: 'q&a', series: 'Q&A', roles: { 0: 'photo', 1: 'logo', 2: 'wa' } },
  els: [{ t: 'rect', x: 0, y: 0, w: 600, h: 700, img: { id: 'MAHp', box: [0, 0, 600, 700, 0] } }, { t: 'rect', x: 367, y: 1155, w: 345, h: 152, img: { id: 'MAHbcSnobCk', box: [0, 0, 345, 152, 0] } },
    { t: 'text', x: 0, y: 900, w: 400, h: 30, runs: [{ s: '{{wa}}', f: 'YAHWvG0rN-U,1', sz: 23, c: '#000', al: 'start', lh: 1 }] },
    { t: 'text', x: 0, y: 950, w: 400, h: 60, runs: [{ s: 'Why choose us', f: 'YALBszUSD-E,0', sz: 40, c: '#000', al: 'start', lh: 1.2 }] }] };

function boot() {
  const g = loadSrc(FILES, ['PS', 'TPL', 'newCanvaSpec', 'renderSpec', 'setMarket', 'CANVA', 'CATS', 'exportName', 'curTrans', 'tplTag', 'canvaPages', 'remapPhotos', 'MARKET', 'PREF'], { 'lotus-studio:pref': '{"market":"uk","waNumber":"+84 1","waName":"An"}' });
  g.TPL.uk = [PAGE];
  return g;
}
test('newCanvaSpec: du truong, gan anh vao o theo thu tu, trans theo o, wa tu PREF', () => {
  const g = boot(); g.PS.photos.push({ name: 'a.jpg', lo: { width: 100, height: 100 }, hi: { width: 100, height: 100 }, edited: () => ({ width: 100, height: 100 }) });
  const s = g.newCanvaSpec('uk:17');
  assert.equal(s.layout, 'canva'); assert.equal(s.tpl, 'uk:17'); assert.equal(s.format, '4:5');
  assert.deepEqual({ ...s.photos }, { 0: 0 }); assert.equal(s.slot, 0); assert.deepEqual({ ...s.trans[0] }, { zoom: 1, px: 0, py: 0, rot: 0, flip: false });
  assert.equal(s.waNumber, '+84 1'); assert.equal(s.waName, 'An'); assert.equal(s.main, 0); assert.deepEqual({ ...s.texts }, {}); assert.deepEqual([...s.covers], []);
  assert.equal(g.curTrans(s), s.trans[0]);
});
test('renderSpec voi spec canva ve qua drawPage va tra canvas dung kich thuoc', () => {
  const g = boot(); g.PS.photos.push({ name: 'a.jpg', lo: { width: 100, height: 100 }, hi: { width: 100, height: 100 }, edited: () => ({ width: 100, height: 100 }) });
  const s = g.newCanvaSpec('uk:17');
  const c = g.renderSpec(s, g.PS.photos, { logos: { navy: { width: 10, height: 5 } } }, .5, false);
  assert.equal(c.width, 540); assert.equal(c.height, 675);
  const big = g.renderSpec(s, g.PS.photos, { logos: {} }, 2, true); assert.equal(big.width, 2160);
});
test('ten file xuat co tag mau; CANVA la nhom dau va mac dinh', () => {
  const g = boot();
  assert.equal(g.tplTag('uk:17'), 'c17'); assert.equal(g.tplTag('us2:300'), 'c300'); assert.equal(g.tplTag('us1:12'), 'cb12');
  assert.match(g.exportName({ layout: 'canva', tpl: 'uk:17', theme: 'heritage', main: 0 }, 'anh 1.jpg'), /^Lotus_UK_anh_1_c17_heritage\.jpg$/);
  assert.match(g.exportName({ layout: 'band', theme: 'x', main: 0 }, 'a.jpg'), /_band_x\.jpg$/);
  assert.equal(g.PS.cat, g.CANVA); assert.notEqual(g.CATS[0], g.CANVA, 'CATS cũ giữ nguyên, CANVA thêm riêng');
});
test('canvaPages loc theo series va chu; remapPhotos khi bo anh', () => {
  const g = boot(); g.TPL.uk = [PAGE, { ...PAGE, src: 'uk:18', els: PAGE.els.slice(0, 3), meta: { ...PAGE.meta, series: 'QC', title: 'checklist' } }];
  assert.equal(g.canvaPages('uk', '', '').length, 2); assert.equal(g.canvaPages('uk', 'QC', '').length, 1); assert.equal(g.canvaPages('uk', '', 'why').length, 1);
  const s = { layout: 'canva', photos: { 0: 2, 1: 0, 2: 1 }, main: 2 };
  g.remapPhotos(s, 1); assert.deepEqual({ ...s.photos }, { 0: 1, 1: 0 }); assert.equal(s.main, 1);
});
test('review: mo tu file:// thi nhom mac dinh la Kham pha (kho Canva can fetch)', () => {
  const g2 = loadSrc(['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'canva_ui.js'], ['PS', 'CANVA', 'EXPLORE'], {}, { location: { href: 'file:///C:/x/Lotus-Studio.html', protocol: 'file:', search: '' } });
  assert.equal(g2.PS.cat, g2.EXPLORE);
});
test('bien the: newCanvaSpec nhan variant, pageFor ap bien the len trang goc, renderSpec ve duoc, textFields theo trang da ap', () => {
  const g2 = loadSrc(FILES, ['PS', 'TPL', 'newCanvaSpec', 'renderSpec', 'pageFor', 'findPage', 'tplVariants', 'variantCount', 'canvaPages', 'randomVariantId'], { 'lotus-studio:pref': '{"market":"uk"}' });
  const P = JSON.parse(JSON.stringify(PAGE)); P.els[3].x = 100; P.els[3].w = 600;
  g2.TPL.uk = [P];
  const vs = g2.tplVariants(P); assert.ok(vs.length >= 2, 'trang mau co bien the: ' + vs.map(v => v.id).join());
  const s = g2.newCanvaSpec('uk:17', 'mirror'); assert.equal(s.variant, 'mirror');
  const pg = g2.pageFor(s); assert.notEqual(pg, g2.findPage('uk:17')); assert.equal(pg.els[3].x, 1080 - 100 - 600); assert.equal(pg.els[3].runs[0].s, 'Why choose us');
  assert.equal(g2.pageFor(g2.newCanvaSpec('uk:17')), g2.findPage('uk:17'), 'khong co bien the → trang goc');
  const c = g2.renderSpec(s, g2.PS.photos, { logos: { navy: { width: 1600, height: 730 } } }, .5, false); assert.equal(c.width, 540);
  assert.equal(g2.variantCount(g2.canvaPages('uk', '', '')), vs.length);
  const ids = new Set(['', ...vs.map(v => v.id)]); for (let i = 0; i < 20; i++) assert.ok(ids.has(g2.randomVariantId(P)), 'id ngau nhien thuoc danh sach');
});
test('variantCountAsync: dem theo cum, goi done(tong) va huy duoc', async () => {
  const g2 = loadSrc(FILES, ['TPL', 'variantCountAsync', 'tplVariants'], { 'lotus-studio:pref': '{"market":"uk"}' });
  const pages = Array.from({ length: 5 }, (_, i) => { const P = JSON.parse(JSON.stringify(PAGE)); P.src = 'uk:' + (20 + i); P.els[3].x = 100; P.els[3].w = 600; return P; });
  const expect = pages.reduce((a, p) => a + g2.tplVariants(p).length, 0);
  const total = await new Promise(ok => g2.variantCountAsync(pages, ok, 2));
  assert.equal(total, expect); assert.ok(total > 0);
  let called = false; const stop = g2.variantCountAsync(pages, () => { called = true; }, 1); stop();
  await new Promise(r => setTimeout(r, 20)); assert.equal(called, false, 'da huy thi khong goi done');
});
