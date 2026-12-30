import { test } from 'node:test';
import assert from 'node:assert/strict';
import jpeg from 'jpeg-js';
import UPNG from 'upng-js';
import { isBlank, parseDesignId } from '../src/blank.js';

function rgba(w, h, fill, patch) {
  const d = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = (y * w + x) * 4, c = patch && x >= patch[0] && x < patch[0] + patch[2] && y >= patch[1] && y < patch[1] + patch[3] ? patch[4] : fill; d[i] = c[0]; d[i + 1] = c[1]; d[i + 2] = c[2]; d[i + 3] = 255; }
  return d;
}
const png = (w, h, fill, patch) => new Uint8Array(UPNG.encode([rgba(w, h, fill, patch).buffer], w, h, 0));
const jpg = (w, h, fill, patch) => new Uint8Array(jpeg.encode({ data: rgba(w, h, fill, patch), width: w, height: h }, 80).data);

test('isBlank: PNG mot mau → trong; PNG co o mau khac 6x6 → co noi dung', () => {
  assert.equal(isBlank(png(40, 30, [253, 250, 240])), true);
  assert.equal(isBlank(png(40, 30, [253, 250, 240], [10, 10, 6, 6, [211, 33, 92]])), false);
});
test('isBlank: JPEG mot mau (nhieu nen) → trong; JPEG co khoi chu → co noi dung', () => {
  assert.equal(isBlank(jpg(64, 80, [255, 255, 255])), true);
  assert.equal(isBlank(jpg(64, 80, [255, 255, 255], [20, 30, 24, 10, [1, 30, 70]])), false);
});
test('isBlank: bytes rac hoac rong → coi la co noi dung (an toan)', () => {
  assert.equal(isBlank(new Uint8Array([1, 2, 3, 4])), false); assert.equal(isBlank(new Uint8Array(0)), false);
  assert.equal(isBlank(new TextEncoder().encode('<html>403</html>')), false);
});
test('parseDesignId: cac dang link Canva → id; link khac → null', () => {
  assert.equal(parseDesignId('https://www.canva.com/design/DAHcWtjYV7E/abc123/edit?utm_content=x'), 'DAHcWtjYV7E');
  assert.equal(parseDesignId('canva.com/design/DAHcWtjYV7E/view'), 'DAHcWtjYV7E');
  assert.equal(parseDesignId('  https://www.canva.com/design/DAHcWtjYV7E/edit  '), 'DAHcWtjYV7E');
  assert.equal(parseDesignId('https://www.canva.com/folder/FAxyz'), null); assert.equal(parseDesignId(''), null); assert.equal(parseDesignId(undefined), null);
});
