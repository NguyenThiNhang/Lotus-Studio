import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js', 'lotus_bot.js'];
const boot = (extra = {}) => loadSrc(FILES, ['fillViaBot', 'parseDesignId', 'lotusBotFillBox', 'PREF', 'PS', 'savePref', 'LOTUS_BOT_URL', 'setBotUrl', 'botUrl', 'el', 'localStorage'], { 'lotus-studio:pref': '{"market":"uk","canvaWorker":"https://old.example","canvaSid":"S9"}' }, extra);
const textOf = n => (typeof n === 'string' ? n : (n.textContent || '') + (n.children || []).map(textOf).join(' '));
const flat = n => [n, ...(n.children || []).flatMap(flat)].filter(x => typeof x !== 'string');

test('parseDesignId: link Canva → id; link khac → null', () => {
  const g = boot();
  assert.equal(g.parseDesignId('https://www.canva.com/design/DAHcWtjYV7E/abc/edit?utm=1'), 'DAHcWtjYV7E');
  assert.equal(g.parseDesignId('https://example.com/x'), null);
});
test('fillViaBot: gui multipart file,title,design_url toi <base>/fill, khong Authorization; tra JSON ket qua', async () => {
  const g = boot(); g.setBotUrl('https://lotus-bot.example.workers.dev/');
  const calls = [];
  const r = await g.fillViaBot(new Blob(['x']), 'Lotus_UK_c17', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async (url, init) => { calls.push([url, init]); return { ok: true, status: 200, json: async () => ({ ok: true, page_number: 3, appended: false, kept_blank: true, edit_url: 'https://evil.example/x' }) }; } });
  assert.equal(r.page_number, 3);
  assert.equal(r.edit_url, 'https://www.canva.com/design/DAHcWtjYV7E/edit', 'edit_url dung tu id da kiem tra, khong tin chuoi Worker tra');
  assert.equal(calls[0][0], 'https://lotus-bot.example.workers.dev/fill'); assert.equal(calls[0][1].method, 'POST');
  assert.ok(!calls[0][1].headers || !calls[0][1].headers.Authorization); assert.notEqual(calls[0][1].credentials, 'include');
  const fd = calls[0][1].body; assert.ok(fd instanceof FormData); assert.equal(fd.get('title'), 'Lotus_UK_c17'); assert.equal(fd.get('design_url'), 'https://www.canva.com/design/DAHcWtjYV7E/edit'); assert.ok(fd.get('file'));
});
test('fillViaBot: loi Worker → Error co code (share_required, bot_not_ready); link sai → bad_link khong goi mang; chua co dia chi → not_configured', async () => {
  const g = boot(); g.setBotUrl('');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: () => { throw new Error('khong duoc goi'); } }), e => e.code === 'not_configured');
  g.setBotUrl('https://b.example');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://example.com', { fetch: () => { throw new Error('khong duoc goi'); } }), e => e.code === 'bad_link');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => ({ ok: false, status: 403, json: async () => ({ error: 'share_required', detail: 'x' }) }) }), e => e.code === 'share_required');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => ({ ok: false, status: 503, json: async () => ({ error: 'bot_not_ready' }) }) }), e => e.code === 'bot_not_ready');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => { throw new TypeError('Failed to fetch'); } }), e => e.code === 'network');
});
test('lotusBotFillBox: o link nho PREF.canvaLink, nut ? share-link; khong co dia chi bot → khong co nut goi, van co huong dan', () => {
  const g = boot(); g.setBotUrl(''); g.PREF.canvaLink = 'https://www.canva.com/design/DAHcWtjYV7E/edit';
  const box = g.lotusBotFillBox({ tpl: 'uk-1', main: 0, photos: {}, texts: {}, covers: [] }, { id: 'uk-1', els: [], meta: {} }, g.el('div'));
  const nodes = flat(box);
  const inp = nodes.find(n => n.tagName === 'input'); assert.ok(inp, 'co o link'); assert.equal(inp.value, 'https://www.canva.com/design/DAHcWtjYV7E/edit');
  const lab = nodes.find(n => n.tagName === 'label'); assert.ok(lab && lab.htmlFor && lab.htmlFor === inp.id, 'label tro dung o link (htmlFor = id), nut ? khong thanh control cua label');
  assert.ok(nodes.some(n => n.tagName === 'button' && n.className === 'help'), 'co nut ? huong dan');
  assert.ok(!nodes.some(n => typeof n.textContent === 'string' && /Nhờ Lotus Bot/.test(n.textContent)), 'chua cau hinh → khong co nut goi bot');
  assert.match(textOf(box), /Lotus Bot/);
  g.setBotUrl('https://b.example');
  const box2 = g.lotusBotFillBox({ tpl: 'uk-1', main: 0, photos: {}, texts: {}, covers: [] }, { id: 'uk-1', els: [], meta: {} }, g.el('div'));
  assert.ok(flat(box2).some(n => n.tagName === 'button' && /Nhờ Lotus Bot/.test(n.textContent)), 'co nut goi bot');
});
test('pref cu canvaWorker/canvaSid bi bo khi luu; khong con onCanvaAuthMessage', () => {
  const g = boot(); g.savePref();
  const saved = JSON.parse(g.localStorage.getItem('lotus-studio:pref'));
  assert.equal('canvaSid' in saved, false); assert.equal('canvaWorker' in saved, false);
  assert.equal(typeof g.onCanvaAuthMessage, 'undefined');
});
