import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSrc, stubCanvas } from './load.mjs';

const FILES = ['brand.js', 'studio.js', 'gen.js', 'series.js'];
const NAMES = ['T', 'tpl', 'SERIES', 'CATS', 'setMarket', 'renderSpec', 'newSpec', 'PS', 'THEMES', 'FORMATS'];
const photo = () => { const c = stubCanvas(900, 1200); return { name: 'a.jpg', lo: c, hi: c, mean: 128, focus: [.5, .5], cache: new Map(), edited: () => c }; };
const assets = { logos: Object.fromEntries(['pink', 'navy', 'gold', 'white'].map(k => [k, { width: 1600, height: 730 }])) };

test('moi thi truong co >= 12 mau series va >= 32 mau, id duy nhat, khong con mau KE', () => {
  const g = loadSrc(FILES, NAMES);
  assert.equal(new Set(g.T.map(t => t.id)).size, g.T.length);
  assert.ok(!g.T.some(t => t.id.startsWith('ke-')));
  assert.ok(g.CATS.includes(g.SERIES) && !g.CATS.some(c => /KE/.test(c)));
  for (const id of ['us', 'uk']) { g.setMarket(id); const list = g.tpl();
    assert.ok(list.filter(t => t.cat === g.SERIES).length >= 12, id + ' series'); assert.ok(list.length >= 32, id + ' tong ' + list.length);
    assert.ok(list.every(t => !t.market || t.market === id)); }
});

test('moi mau ve duoc voi 1 anh o moi kho va moi bang mau (ke ca mau can 2-4 anh)', () => {
  const g = loadSrc(FILES, NAMES);
  for (const id of ['us', 'uk']) { g.setMarket(id); g.PS.market = id;
    for (const t of g.tpl()) for (const fmt of Object.keys(g.FORMATS)) for (const th of [g.THEMES[0], g.THEMES.find(v => v.dark)]) {
      const sp = { ...g.newSpec(t.id), format: fmt, theme: th.id, wa: true, waNumber: '+84 1', waName: 'A', trans: [{ zoom: 1, px: 0, py: 0, rot: 0, flip: false }] };
      assert.doesNotThrow(() => g.renderSpec(sp, [photo()], assets, .25, false), id + ':' + t.id + ':' + fmt + ':' + th.id);
    } }
});

test('mau series co chu mac dinh dung series, khong gia, khong KE', () => {
  const g = loadSrc(FILES, NAMES);
  g.setMarket('us'); assert.equal(g.newSpec('us-sketch-reality').a, 'FROM SKETCH TO REALITY'); assert.equal(g.newSpec('us-this-or-that').a, 'THIS OR THAT');
  g.setMarket('uk'); assert.equal(g.newSpec('uk-qa').a, 'Q&A'); assert.equal(g.newSpec('uk-how-to-order').a, 'HOW TO ORDER');
  const src = fs.readFileSync(new URL('../src/series.js', import.meta.url), 'utf8') + fs.readFileSync(new URL('../src/studio.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /15 pcs|MOQ 15|\$\d|k-embroidery|#438D41|#243F93/i);
});
