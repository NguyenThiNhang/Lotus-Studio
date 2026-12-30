import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

test('waText theo thi truong, ten sale tuy chon', () => {
  const g = loadSrc(['brand.js'], ['waText', 'MARKETS']);
  assert.equal(g.waText(g.MARKETS.us, 'Ariana', '+84 83 215 8855'), 'Ms. Ariana +84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.us, '', '+84 83 215 8855'), '+84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.us, '  ', '+84 83 215 8855'), '+84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.uk, 'Ariana', '+84 83 215 8855'), 'whatsapp: +84 83 215 8855');
  assert.equal(g.waText(g.MARKETS.us, 'Ariana', ''), '');
});

test('pref cu voi theme la: ve theme dau cua thi truong', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['PS', 'PREF', 'MARKET'], { 'lotus-studio:pref': JSON.stringify({ market: 'uk', theme: 'lotus' }) });
  assert.equal(g.MARKET.id, 'uk'); assert.equal(g.PS.theme, 'heritage'); assert.equal(g.PREF.format, '4:5'); assert.equal(g.PS.market, 'uk');
});

test('mac dinh: US, 4:5, xuat 2160, khoa lotus-studio', () => {
  const g = loadSrc(['brand.js', 'studio.js', 'gen.js'], ['PS', 'PREF', 'MARKET', 'EXPORT_W', 'store']);
  assert.equal(g.MARKET.id, 'us'); assert.equal(g.PS.theme, 'lotus'); assert.equal(g.PS.format, '4:5'); assert.equal(g.EXPORT_W, 2160);
  g.store.set('x', 1); assert.equal(g.store.get('x'), 1);
});
