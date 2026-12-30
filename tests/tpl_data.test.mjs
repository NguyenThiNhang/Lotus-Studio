import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSrc } from './load.mjs';
import { recCtx, named } from './ctxrec.mjs';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const g = loadSrc(['brand.js', 'canvas_tpl.js'], ['drawPage', 'derive', 'textFields', 'photoSlots', 'MARKETS', 'FONT_REFS']);

for (const m of ['uk', 'us']) {
  test(`tpl/${m}.json: moi trang ve duoc, khong hard-code WhatsApp/gia, font deu co trong FONT_REFS`, () => {
    const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'tpl', m + '.json'), 'utf8'));
    assert.ok(pages.length > 50, 'so trang ' + pages.length);
    const errors = [], fonts = new Set(); let texts = 0, slots = 0;
    for (const p of pages) {
      assert.equal(p.w, 1080); assert.equal(p.h, 1350); assert.ok(p.meta && p.meta.roles);
      const ctx = recCtx(), env = { assets: {}, photos: [{ width: 800, height: 1000 }], logoImg: { width: 10, height: 4 }, market: g.MARKETS[m], ghost: '#000', onError: (e, el) => errors.push(p.src + ' ' + el.t + ' ' + e.message) };
      const d = g.derive(p, { photos: { 0: 0 }, trans: { 0: { zoom: 1, px: 0, py: 0 } }, texts: {}, waNumber: '+84 1', waName: 'A' }, env);
      g.drawPage(ctx, d, .25, env);
      assert.ok(named(ctx, 'fillRect').length + named(ctx, 'drawImage').length + named(ctx, 'fill').length + named(ctx, 'fillText').length > 0, p.src + ' ve ra gi do');
      slots += g.photoSlots(p);
      assert.doesNotMatch(p.meta.title || '', /whatsapp|\+84 ?\d|[$£€] ?\d/i, p.src + ' tieu de nhay cam: ' + p.meta.title);
      for (const f of g.textFields(p)) { texts++; assert.doesNotMatch(f.text, /whatsapp|\+84 ?\d|[$£€] ?\d/i, p.src + ' con chu nhay cam: ' + f.text); }
      const walk = els => els.forEach(el => { (el.runs || []).forEach(r => fonts.add(String(r.f).split(',')[0])); if (el.kids) walk(el.kids); });
      walk(p.els);
    }
    assert.deepEqual(errors, []);
    const unknown = [...fonts].filter(f => !g.FONT_REFS[f]); assert.deepEqual(unknown, [], 'font chua co trong FONT_REFS');
    console.log(m, 'pages', pages.length, 'text fields', texts, 'photo slots', slots);
  });
}
