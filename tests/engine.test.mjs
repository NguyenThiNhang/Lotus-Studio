import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

test('engine nap cung brand.js, doc bien thi truong luc chay', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['genCount', 'setMarket', 'THEMES', 'genSpec', 'SEASONS', 'FONT_IDS']);
  g.setMarket('us'); const us = g.genCount(); assert.ok(us > 1e6, 'us ' + us);
  const a = g.genSpec(7, 'all', '4:5'); assert.ok(g.THEMES.some(t => t.id === a.theme)); assert.ok(g.FONT_IDS.includes(a.font));
  g.setMarket('uk'); assert.ok(g.genCount() > 1e6); const b = g.genSpec(7, 'christmas', '4:5');
  assert.ok(g.SEASONS.christmas.pals.includes(b.theme)); assert.ok(g.SEASONS.christmas.heads.includes(b.a));
});
