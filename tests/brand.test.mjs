import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadSrc } from './load.mjs';

const HEX = /^#[0-9A-F]{6}$/;

test('hai thi truong, moi ben du theme/font/cau chu', () => {
  const g = loadSrc(['brand.js'], ['MARKETS', 'MARKET_IDS', 'setMarket', 'THEMES', 'LINES']);
  assert.equal(JSON.stringify(g.MARKET_IDS), '["us","uk"]');
  for (const id of ['us', 'uk']) {
    const m = g.MARKETS[id];
    assert.equal(m.id, id);
    assert.ok(m.themes.length >= 18, id + ' themes'); assert.ok(m.lines.length >= 12, id + ' lines'); assert.ok(m.subs.length >= 4); assert.ok(m.tops.length >= 3);
    assert.ok(Object.keys(m.seasons).length >= 8, id + ' seasons');
    assert.equal(new Set(m.themes.map(t => t.id)).size, m.themes.length, 'theme id trung');
    for (const t of m.themes) { assert.match(t.paper, HEX, t.id); assert.match(t.ink, HEX, t.id); assert.match(t.accent, HEX, t.id); assert.ok(m.fonts[t.font], id + ':' + t.id + ' font'); }
    for (const [k, s] of Object.entries(m.seasons)) {
      assert.ok(s.name && s.heads.length >= 2 && s.subs.length >= 2 && s.tops.length >= 1 && s.motifs.length >= 2, id + ':' + k);
      for (const p of s.pals) assert.ok(m.themes.some(t => t.id === p), id + ':' + k + ':' + p);
    }
    for (const f of m.fontIds) assert.ok(m.fonts[f], id + ':' + f);
    for (const f of Object.values(m.fonts)) { assert.match(f.head, /\{s\}px/); assert.match(f.sub, /\{s\}px/); assert.equal(typeof f.upper, 'boolean'); }
    assert.equal(m.footer, 'LOTUS SMOCK FACTORY');
    assert.ok(['pink', 'navy'].includes(m.logo) && ['white', 'gold'].includes(m.logoOnDark));
    assert.ok(['pill', 'line'].includes(m.waStyle));
  }
  assert.equal(g.MARKETS.us.seasons.all.heads, g.MARKETS.us.lines);
});

test('setMarket gan lai bien toan cuc', () => {
  const g = loadSrc(['brand.js'], ['setMarket', 'MARKETS']);
  const us = g.setMarket('us'); assert.equal(us.themes[0].ink, '#D3215C'); assert.equal(us.logo, 'pink'); assert.equal(us.waStyle, 'pill');
  const uk = g.setMarket('uk'); assert.equal(uk.themes[0].ink, '#011E46'); assert.equal(uk.logo, 'navy'); assert.equal(uk.waStyle, 'line');
  assert.equal(g.setMarket('xx').id, 'us');
  const after = loadSrc(['brand.js'], ['THEMES', 'FONT_IDS', 'LINES', 'SEASONS', 'MARKET', 'FONTS', 'SUBS', 'TOPS']);
  assert.equal(after.MARKET.id, 'us'); assert.equal(after.THEMES, after.MARKET.themes); assert.equal(after.SEASONS, after.MARKET.seasons); assert.equal(after.FONTS, after.MARKET.fonts);
  assert.equal(after.LINES, after.MARKET.lines); assert.equal(after.FONT_IDS, after.MARKET.fontIds);
});

test('khong con chu KE, khong gia, MOQ 20', () => {
  const src = fs.readFileSync(new URL('../src/brand.js', import.meta.url), 'utf8');
  assert.doesNotMatch(src, /K-Embroidery|k-embroidery|Montserrat|15 PCS|15 pcs|\$\d/i);
  assert.match(src, /20 PCS\/STYLE/); assert.match(src, /20 PIECES PER STYLE/i);
});
