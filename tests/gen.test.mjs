import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'studio.js', 'gen.js'];
const NAMES = ['SK_IDS', 'TEXT_STYLES', 'DECORS', 'MOTIF', 'SK_NAMES', 'TS_NAMES', 'DC_NAMES', 'genCount', 'setMarket', 'THEMES', 'genSpec', 'SEASONS', 'SKELETONS', 'FORMATS', 'R_BOT'];

test('du so luong truc cho moi thi truong', () => {
  const g = loadSrc(FILES, NAMES);
  assert.ok(g.SK_IDS.length >= 30, 'bo cuc ' + g.SK_IDS.length); assert.ok(g.TEXT_STYLES.length >= 14, 'kieu chu'); assert.ok(g.DECORS.length >= 16, 'hoa tiet');
  for (const k of g.SK_IDS) assert.ok(g.SK_NAMES[k], k); for (const k of g.TEXT_STYLES) assert.ok(g.TS_NAMES[k], k); for (const k of g.DECORS) assert.ok(g.DC_NAMES[k], k);
  for (const m of ['lotus', 'pearl', 'tulip', 'sprig', 'leaf', 'tree', 'flag', 'bunting', 'apple', 'crown', 'lace']) assert.equal(typeof g.MOTIF[m], 'function', m);
  for (const id of ['us', 'uk']) { g.setMarket(id); for (const s of Object.values(g.SEASONS)) for (const m of s.motifs) assert.equal(typeof g.MOTIF[m], 'function', id + ':' + m); }
  g.setMarket('us'); const us = g.genCount(); g.setMarket('uk'); assert.ok(us > 1e6 && g.genCount() > 1e6);
});

test('genSpec xac dinh va hop le theo thi truong', () => {
  const g = loadSrc(FILES, NAMES);
  for (const id of ['us', 'uk']) { g.setMarket(id);
    for (const season of Object.keys(g.SEASONS)) for (let seed = 1; seed < 40; seed++) {
      const a = g.genSpec(seed, season, '4:5'), b = g.genSpec(seed, season, '4:5'); assert.equal(JSON.stringify(a), JSON.stringify(b));
      assert.ok(g.THEMES.some(t => t.id === a.theme), id + ':' + a.theme); assert.ok(g.SEASONS[season].heads.includes(a.a)); assert.ok(g.SKELETONS[a.sk], a.sk);
    } }
});

test('moi bo cuc tra ve vung anh va vung chu trong khung, o moi kho', () => {
  const g = loadSrc(FILES, NAMES);
  for (const sk of g.SK_IDS) for (const [W, H] of Object.values(g.FORMATS)) for (const shape of ['rect', 'arch', 'scallop', 'circle']) {
    const L = g.SKELETONS[sk](W, H, shape, () => .5);
    assert.ok(L.photos.length >= 1, sk); assert.ok(L.text.w > 100 && L.text.h >= 60, sk + ' text ' + W + 'x' + H);
    assert.ok(L.text.y >= 0 && L.text.y + L.text.h <= H + 1, sk + ' text out ' + W + 'x' + H);
    for (const p of L.photos) assert.ok(p.w > 40 && p.h > 40 && p.x >= -1 && p.y >= -1 && p.x + p.w <= W + 1 && p.y + p.h <= H + 1, sk + ' photo out ' + W + 'x' + H + ' ' + JSON.stringify(p));
    if (L.labels) assert.equal(L.labels.length, L.photos.length, sk + ' labels');
  }
});
