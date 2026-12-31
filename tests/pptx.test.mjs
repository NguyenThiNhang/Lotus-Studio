import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const g = loadSrc(['brand.js', 'canvas_tpl.js', 'pptx.js'], ['zipStore', 'crc32', 'buildPptx', 'EMU', 'pxToEmu', 'MARKETS']);
const PNG1 = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82, 0, 0, 0, 1, 0, 0, 0, 1, 8, 6, 0, 0, 0, 31, 21, 196, 137, 0, 0, 0, 13, 73, 68, 65, 84, 120, 156, 99, 248, 255, 255, 63, 0, 5, 254, 2, 254, 167, 53, 129, 132, 0, 0, 0, 0, 73, 69, 78, 68, 174, 66, 96, 130]);
const u8 = s => new TextEncoder().encode(s);
// đọc zip "store": trả về Map tên → Uint8Array
function unzip(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength), out = new Map();
  let eocd = buf.length - 22; while (dv.getUint32(eocd, true) !== 0x06054b50) eocd--;
  const n = dv.getUint16(eocd + 10, true); let p = dv.getUint32(eocd + 16, true);
  for (let i = 0; i < n; i++) {
    assert.equal(dv.getUint32(p, true), 0x02014b50);
    const size = dv.getUint32(p + 24, true), nl = dv.getUint16(p + 28, true), el = dv.getUint16(p + 30, true), cl = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
    const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nl));
    assert.equal(dv.getUint32(off, true), 0x04034b50);
    const lnl = dv.getUint16(off + 26, true), lel = dv.getUint16(off + 28, true), start = off + 30 + lnl + lel;
    out.set(name, buf.subarray(start, start + size)); p += 46 + nl + el + cl;
  }
  return out;
}
test('crc32 va zipStore tao zip doc lai duoc', () => {
  assert.equal(g.crc32(u8('hello')) >>> 0, 0x3610a686);
  const z = g.zipStore([{ name: 'a.txt', data: u8('hello') }, { name: 'dir/b.bin', data: PNG1 }]);
  assert.equal(z[0], 0x50); assert.equal(z[1], 0x4b);
  const files = unzip(z); assert.deepEqual([...files.keys()], ['a.txt', 'dir/b.bin']);
  assert.equal(new TextDecoder().decode(files.get('a.txt')), 'hello'); assert.equal(files.get('dir/b.bin').length, PNG1.length);
});
test('buildPptx: slide 1080x1350, chu la text box giu font/co/mau/can, rect mau la shape, anh la picture, asset thieu bo qua', async () => {
  assert.equal(g.EMU, 9525); assert.equal(g.pxToEmu(1080), 10287000);
  const page = { src: 'uk:17', w: 1080, h: 1350, bg: { color: '#011e46' }, meta: { roles: {} }, els: [
    { t: 'rect', x: 100, y: 200, w: 300, h: 400, fill: '#f0c485', rot: 15, op: .5, st: [4, '#79000d'] },
    { t: 'text', x: 50, y: 60, w: 800, h: 100, runs: [{ s: 'Why choose us\nSecond', f: 'YALBszUSD-E,0', sz: 40, c: '#79000d', al: 'center', lh: 1.28, b: 1 }, { s: ' tail', f: 'YAHWvG0rN-U,2', sz: 20, c: '#000000', al: 'center', lh: 1.28, i: 1, ls: .05 }] },
    { t: 'rect', x: 0, y: 700, w: 500, h: 500, img: { user: 0, box: [0, 0, 500, 500, 0] } },
    { t: 'rect', x: 0, y: 0, w: 100, h: 100, img: { id: 'MAHmissing', box: [0, 0, 100, 100, 0] } },
    { t: 'text', x: 0, y: 0, w: 300, h: 40, runs: [{ s: 'a', f: 'x', sz: 10, c: '#000', al: 'start', lh: 1, lm: 'bulleted' }] }] };
  const rasterCalls = [];
  const env = { photos: [{ width: 10, height: 10 }], assets: {}, raster: async (el) => { rasterCalls.push(el.t); return el.img && el.img.user != null ? { png: PNG1, w: 1, h: 1 } : null; } };
  const out = await g.buildPptx(page, env, 'Lotus uk17');
  const files = unzip(out), txt = n => new TextDecoder().decode(files.get(n));
  assert.ok(files.has('[Content_Types].xml') && files.has('ppt/presentation.xml') && files.has('ppt/slides/slide1.xml') && files.has('ppt/slideMasters/slideMaster1.xml') && files.has('ppt/theme/theme1.xml'));
  assert.match(txt('ppt/presentation.xml'), /<p:sldSz cx="10287000" cy="12858750"/);
  const s = txt('ppt/slides/slide1.xml');
  assert.match(s, /<a:srgbClr val="011E46"\/>/, 'nen');
  assert.match(s, /<a:t>Why choose us<\/a:t>/); assert.match(s, /<a:t>Second<\/a:t>/); assert.match(s, /<a:t> tail<\/a:t>/);
  assert.match(s, /sz="3000" b="1"/); assert.match(s, /sz="1500"[^>]*i="1"[^>]*spc="75"/); assert.match(s, /<a:latin typeface="Alice"\/>/); assert.match(s, /<a:latin typeface="ITC Avant Garde Gothic"\/>/); assert.doesNotMatch(s, /typeface="UTM Avo"/);   // Canva không có UTM Avo (font Việt hoá của ITC Avant Garde Gothic, Canva có sẵn cả Regular/Bold)
  assert.match(s, /<a:pPr[^>]*algn="ctr"/); assert.match(s, /<a:spcPct val="128000"\/>/); assert.match(s, /<a:buChar char="•"\/>/);
  assert.match(s, /<a:off x="476250" y="571500"\/><a:ext cx="7620000" cy="952500"\/>/, 'text box 50,60 800x100');
  assert.match(s, /<a:xfrm rot="900000"><a:off x="952500" y="1905000"\/><a:ext cx="2857500" cy="3810000"\/>/, 'rect xoay 15°');
  assert.match(s, /prst="rect"/); assert.match(s, /<a:srgbClr val="F0C485"><a:alpha val="50000"\/>/); assert.match(s, /<a:ln w="38100">/);
  assert.match(s, /<p:pic>/); assert.ok(files.has('ppt/media/image1.png'));
  assert.doesNotMatch(s, /MAHmissing/); assert.equal((s.match(/<p:pic>/g) || []).length, 1, 'asset thieu khong thanh picture');
  assert.match(txt('ppt/slides/_rels/slide1.xml.rels'), /image1\.png/);
  assert.match(txt('[Content_Types].xml'), /Extension="png"/);
  assert.match(txt('docProps/core.xml'), /Lotus uk17/);
});

// kiểm tra XML không lỗi cú pháp: không có '<' lồng trong thẻ, thẻ mở/đóng cân
function wellFormed(xml) {
  assert.doesNotMatch(xml, /<[^>]*</, 'the "<" nam trong the: ' + (xml.match(/<[^>]*</) || [''])[0].slice(0, 80));
  const stack = [];
  for (const m of xml.matchAll(/<(\/?)([\w:.-]+)[^>]*?(\/?)>/g)) {
    if (m[0].startsWith('<?')) continue;
    if (m[1]) assert.equal(stack.pop(), m[2], 'the dong khong khop: ' + m[0]); else if (!m[3]) stack.push(m[2]);
  }
  assert.deepEqual(stack, [], 'the chua dong');
}
test('review: hinh co vien ra XML hop le; nhom xoay thanh 1 picture; nen thieu bitmap giu mau nen; shape co chu khong ve chu 2 lan', async () => {
  const circle = { t: 'shape', x: 10, y: 10, w: 64, h: 64, vb: [64, 64], paths: [{ d: 'M32 0A32 32 0 1 0 32 64A32 32 0 1 0 32 0z', fill: '#ffffff', st: [3, '#79000d'] }] };
  const page = { src: 'us2:17', w: 1080, h: 1350, bg: { color: '#011e46', img: { id: 'MAHbgmissing', box: [0, 0, 1080, 1350, 0] } }, meta: { roles: {} }, els: [
    circle, { ...circle, op: .5, x: 100 },
    { t: 'group', x: 200, y: 200, w: 400, h: 300, rot: -6.11, kids: [{ t: 'rect', x: 200, y: 200, w: 100, h: 100, fill: '#ff0000' }, { t: 'text', x: 300, y: 200, w: 200, h: 50, runs: [{ s: 'in group', f: 'x', sz: 20, c: '#000', al: 'start', lh: 1 }] }] },
    { t: 'shape', x: 0, y: 900, w: 300, h: 100, vb: [100, 40], paths: [{ d: 'M0 0L100 0L80 40L0 40z', fill: '#f0c485' }], runs: [{ s: 'ribbon', f: 'x', sz: 20, c: '#000', al: 'center', lh: 1 }] }] };
  const rasterCalls = [];
  const env = { photos: [], assets: {}, raster: async (el) => { rasterCalls.push(el); return { png: PNG1, w: 1, h: 1 }; } };
  const files = unzip(await g.buildPptx(page, env, 'T')), s = new TextDecoder().decode(files.get('ppt/slides/slide1.xml'));
  wellFormed(s);
  assert.match(s, /<a:ln w="28575"><a:solidFill><a:srgbClr val="79000D">(<\/a:srgbClr>)<\/a:solidFill><\/a:ln>/);
  assert.match(s, /<a:ln w="28575"><a:solidFill><a:srgbClr val="79000D"><a:alpha val="50000"\/><\/a:srgbClr><\/a:solidFill><\/a:ln>/);
  assert.ok(rasterCalls.some(e => e.t === 'group'), 'nhom xoay duoc raster nguyen khoi'); assert.doesNotMatch(s, /in group/, 'chu trong nhom xoay khong thanh text box rieng');
  assert.match(s, /<a:xfrm rot="-366600">/, 'picture nhom giu goc xoay');
  assert.match(s, /<p:bg><p:bgPr><a:solidFill><a:srgbClr val="011E46"\/>/, 'nen thieu bitmap → mau nen'); assert.doesNotMatch(s, /rIdBg/);
  assert.ok(!rasterCalls.some(e => e._bg), 'khong raster nen khi chua co bitmap');
  const ribbon = rasterCalls.find(e => e.t === 'shape' && e.paths[0].d.startsWith('M0 0L100')); assert.ok(ribbon && !(ribbon.runs && ribbon.runs.length), 'shape raster khong kem chu');
  assert.equal((s.match(/<a:t>ribbon<\/a:t>/g) || []).length, 1);
});
test('buildPptx: phan tu an (logotext da thay logo) khong thanh text box; shape mx (bien the lat) van raster', async () => {
  const page = { src: 'uk:22', w: 1080, h: 1350, bg: { color: '#fdfaf0' }, meta: { roles: { 0: 'logo', 1: 'logotext' } }, els: [
    { t: 'rect', x: 417, y: 1028, w: 240, h: 106, img: { logo: true, box: [0, 0, 240, 106, 0] } },
    { t: 'text', x: 495, y: 1064, w: 323, h: 33, hidden: true, runs: [{ s: '', f: 'x', sz: 28, c: '#011e46', al: 'center', lh: 1 }] },
    { t: 'text', x: 100, y: 100, w: 400, h: 40, runs: [{ s: 'Our story', f: 'x', sz: 28, c: '#011e46', al: 'start', lh: 1 }] },
    { t: 'shape', x: 0, y: 900, w: 300, h: 100, vb: [100, 40], mx: true, paths: [{ d: 'M0 0L100 0L80 40L0 40z', fill: '#f0c485' }] }] };
  const rasterCalls = [];
  const env = { photos: [], assets: {}, logoImg: { width: 1600, height: 730 }, raster: async (el) => { rasterCalls.push(el); return { png: PNG1, w: 1, h: 1 }; } };
  const files = unzip(await g.buildPptx(page, env, 'T')), s = new TextDecoder().decode(files.get('ppt/slides/slide1.xml'));
  wellFormed(s);
  assert.equal((s.match(/<p:sp>/g) || []).length, 1, 'chi 1 text box (Our story), o an khong xuat');
  assert.match(s, /<a:t>Our story<\/a:t>/);
  assert.ok(rasterCalls.some(e => e.t === 'shape' && e.mx), 'shape lat duoc raster (giu mx de ve lat)');
  assert.ok(rasterCalls.some(e => e.img && e.img.logo), 'logo thanh picture');
});
