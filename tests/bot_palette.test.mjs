import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadSrc } from './load.mjs';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const BOT_INTENTS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'src', 'bot_intents.json'), 'utf8'));
const KB_DOCS = JSON.parse(fs.readFileSync(path.join(HERE, '..', 'kb', 'kb.json'), 'utf8'));
const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js', 'lotus_bot.js', 'bot_kb.js', 'bot_actions.js', 'bot_chat.js', 'bot_memory.js', 'bot_palette.js'];
const boot = () => loadSrc(FILES, ['paletteItems', 'filterItems', 'openPalette', 'macroStart', 'macroStop', 'macroRun', 'macroList', 'macroRecordStep', 'BotChat', 'memLoad', 'botPaletteEl'], {}, { BOT_INTENTS, KB_DOCS });

test('paletteItems gồm hành động, chủ đề hướng dẫn, tour; filterItems lọc không dấu, tối đa 8', () => {
  const g = boot(); const items = [...g.paletteItems()];
  assert.ok(items.length >= 40, 'items ' + items.length);
  assert.ok(items.some(i => i.kind === 'action' && i.id === 'fill-canva'));
  assert.ok(items.some(i => i.kind === 'help' && i.id === 'canva-login'));
  assert.ok(items.some(i => i.kind === 'tour'));
  const r = [...g.filterItems(items, 'dien canva')];
  assert.equal(r[0].id, 'fill-canva');
  assert.ok([...g.filterItems(items, 'thi truong')].some(i => i.id === 'set-market'));
  assert.ok([...g.filterItems(items, 'a')].length <= 8);
  assert.equal([...g.filterItems(items, '')].length, 8);
});

test('macro: ghi các bước lệnh, dừng thì lưu vào trí nhớ, chạy lại theo thứ tự; dừng khi không ghi → null', async () => {
  const g = boot();
  assert.equal(g.macroStop(), null);
  assert.equal(g.macroStart('sang'), 'sang');
  g.macroRecordStep('set-market', { market: 'uk' }); g.macroRecordStep('set-format', { format: '9:16' }); g.macroRecordStep('macro-stop', {});
  assert.equal(g.macroStop(), 'sang');
  assert.deepEqual(JSON.parse(JSON.stringify(g.memLoad().macros.sang)), [{ id: 'set-market', slots: { market: 'uk' } }, { id: 'set-format', slots: { format: '9:16' } }]);
  assert.deepEqual([...g.macroList()], ['sang']);
  const ran = [];
  const n = await g.macroRun('sang', { run: async (intent, slots) => { ran.push([intent.id, slots]); return { text: 'ok' }; } });
  assert.equal(n, 2); assert.equal(JSON.stringify(ran), JSON.stringify([['set-market', { market: 'uk' }], ['set-format', { format: '9:16' }]]));
  assert.equal(await g.macroRun('khong-co'), 0);
});

test('BotChat ghi bước vào macro đang ghi qua macroRecordStep', async () => {
  const g = boot(); const calls = [];
  const ctx = { setMarket: v => calls.push(v), photosCount: () => 1, inEditor: () => false, hasBot: () => false, market: () => 'us' };
  const chat = new g.BotChat({ ctx, log: () => {} });
  g.macroStart('m1'); await chat.handle('doi sang uk'); g.macroStop();
  assert.equal(g.memLoad().macros.m1.length, 1); assert.equal(g.memLoad().macros.m1[0].id, 'set-market');
});

test('openPalette dựng hộp có ô tìm và danh sách', () => {
  const g = boot(); const p = g.openPalette();
  const flat = e => [e, ...(e.children || []).flatMap(flat)];
  const all = flat(p);
  assert.ok(all.some(e => e.className === 'botPaletteInput')); assert.ok(all.some(e => e.className === 'botPaletteList'));
});
