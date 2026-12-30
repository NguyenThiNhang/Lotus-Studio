import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'canva_ui.js', 'pptx.js'];
const PAGE = { src: 'uk:1', w: 1080, h: 1350, bg: { color: '#fff', img: { id: 'MAHbg', box: [0, 0, 1080, 1350, 0] } }, meta: { roles: {} }, els: [
  { t: 'shape', x: 0, y: 0, w: 10, h: 10, vb: [64, 64], paths: [{ d: 'M0 0h1v1z', img: { id: 'MAHa', box: [0, 0, 10, 10, 0], rc: { '#000000': '#ffffff' } } }] },
  { t: 'group', x: 0, y: 0, w: 1, h: 1, kids: [{ t: 'rect', x: 0, y: 0, w: 1, h: 1, img: { id: 'MAHb', box: [0, 0, 1, 1, 0] } }] },
  { t: 'rect', x: 0, y: 0, w: 1, h: 1, img: { id: 'MAHphoto', box: [0, 0, 1, 1, 0] } }] };

function boot(loaded, fetched) {
  const fetch = async url => { fetched.push(url); return { ok: true, json: async () => ({ files: { MAHb: 'MAHb.png', MAHbg: 'MAHbg.jpg', MAHother: 'x.png' }, fonts: {} }) }; };
  const Image = function () { return { set src(v) { loaded.push(v); this.width = this.naturalWidth = 8; this.height = this.naturalHeight = 8; if (this.onload) setTimeout(() => this.onload()); } }; };
  return loadSrc(FILES, ['CANVA_ASSETS', 'ensureCanvaAssets', 'loadCanvaAssets', 'pageAssetKeys'], {}, { fetch, Image });
}

test('pageAssetKeys: elKey cua moi anh trong trang (shape path, nhom, nen), khong trung', () => {
  const g = boot([], []);
  assert.deepEqual([...g.pageAssetKeys(PAGE)].sort(), ['MAHa_000000-ffffff', 'MAHb', 'MAHbg', 'MAHphoto']);
});

test('ensureCanvaAssets: manifest nap mot lan, bitmap chi nap cho trang can ve va chi nhung key co trong manifest', async () => {
  const loaded = [], fetched = [], g = boot(loaded, fetched);
  await g.loadCanvaAssets();
  assert.deepEqual(fetched, ['assets/canva/manifest.json']); assert.deepEqual(loaded, []);   // chi manifest, chua nap anh nao
  await g.ensureCanvaAssets(PAGE);
  assert.deepEqual([...loaded].sort(), ['assets/canva/MAHb.png', 'assets/canva/MAHbg.jpg']);   // MAHother khong thuoc trang -> khong nap
  assert.ok(g.CANVA_ASSETS.MAHb && g.CANVA_ASSETS.MAHbg);
  await g.ensureCanvaAssets(PAGE);
  assert.equal(loaded.length, 2); assert.equal(fetched.length, 1);   // khong nap lai
});
