import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const g = loadSrc(['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'canva_ui.js', 'pptx.js', 'canva_push.js'], ['pushToCanva', 'workerBase', 'PREF', 'PS', 'setWorkerBase'], { 'lotus-studio:pref': '{"market":"uk"}' });

test('chua cau hinh Worker: pushToCanva bao loi ro, khong goi mang', async () => {
  assert.equal(g.workerBase(), '');
  await assert.rejects(() => g.pushToCanva(new Blob(['x']), 'T', { fetch: () => { throw new Error('khong duoc goi'); } }), /Chưa cấu hình/);
});
test('co Worker: gui multipart toi /import, tra edit_url; 401 → can dang nhap (auth_url)', async () => {
  g.setWorkerBase('https://lotus.example.workers.dev/');
  assert.equal(g.workerBase(), 'https://lotus.example.workers.dev');
  const calls = [];
  const ok = { ok: true, status: 200, json: async () => ({ edit_url: 'https://www.canva.com/design/DAX/edit', design_id: 'DAX' }) };
  const r = await g.pushToCanva(new Blob(['x']), 'Lotus_UK_c17', { fetch: async (url, init) => { calls.push([url, init]); return ok; } });
  assert.equal(r.edit_url, 'https://www.canva.com/design/DAX/edit');
  assert.equal(calls[0][0], 'https://lotus.example.workers.dev/import'); assert.equal(calls[0][1].method, 'POST'); assert.equal(calls[0][1].credentials, 'include');
  assert.ok(calls[0][1].body instanceof FormData); assert.equal(calls[0][1].body.get('title'), 'Lotus_UK_c17'); assert.ok(calls[0][1].body.get('file'));
  const need = { ok: false, status: 401, json: async () => ({ error: 'login', auth_url: 'https://lotus.example.workers.dev/auth/start' }) };
  await assert.rejects(() => g.pushToCanva(new Blob(['x']), 'T', { fetch: async () => need }), e => e.authUrl === 'https://lotus.example.workers.dev/auth/start');
  const bad = { ok: false, status: 500, json: async () => ({ error: 'canva_failed', detail: 'quota' }) };
  await assert.rejects(() => g.pushToCanva(new Blob(['x']), 'T', { fetch: async () => bad }), /quota/);
});
