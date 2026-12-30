import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const mk = () => { const w = 20, h = 20, d = new Uint8ClampedArray(w * h * 4); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = x < 10 ? 0 : 255, i = (y * w + x) * 4; d[i] = d[i + 1] = d[i + 2] = v; d[i + 3] = 255; } return { w, h, d }; };

test('blurMasked chi lam mo pixel trong mask, giu alpha, mask rong khong doi gi', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'blur.js'], ['blurMasked']);
  const { w, h, d } = mk(); const mask = new Uint8Array(w * h); for (let y = 0; y < h; y++) for (let x = 8; x < 12; x++) mask[y * w + x] = 255;
  g.blurMasked(d, w, h, mask, 3);
  const at = (x, y) => d[(y * w + x) * 4];
  assert.ok(at(9, 10) > 40 && at(9, 10) < 215, 'mo ' + at(9, 10)); assert.equal(at(2, 10), 0); assert.equal(at(17, 10), 255);
  for (let i = 3; i < d.length; i += 4) assert.equal(d[i], 255);
  const b = mk(); const before = b.d.slice(); g.blurMasked(b.d, w, h, new Uint8Array(w * h), 5); assert.deepEqual([...b.d], [...before]);
});
