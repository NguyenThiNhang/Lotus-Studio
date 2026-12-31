import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js', 'lotus_bot.js'];
const boot = (extra = {}) => loadSrc(FILES, ['fillViaBot', 'parseDesignId', 'lotusBotFillBox', 'PREF', 'PS', 'savePref', 'LOTUS_BOT_URL', 'setBotUrl', 'botUrl', 'el', 'localStorage', 'botSid', 'setBotSid', 'onLotusBotMessage', 'botLogout', 'botAuthUrl', 'botLogin', 'botNonce', 'botStatus', 'botShare', 'BOT_STATE'], { 'lotus-studio:pref': '{"market":"uk","canvaWorker":"https://old.example","canvaSid":"S9"}' }, extra);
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
  assert.ok(!calls[0][1].headers || !calls[0][1].headers.Authorization, 'chua dang nhap → khong Bearer'); assert.notEqual(calls[0][1].credentials, 'include', 'khong dung cookie');
  const fd = calls[0][1].body; assert.ok(fd instanceof FormData); assert.equal(fd.get('title'), 'Lotus_UK_c17'); assert.equal(fd.get('design_url'), 'https://www.canva.com/design/DAHcWtjYV7E/edit'); assert.ok(fd.get('file'));
});
test('fillViaBot: loi Worker → Error co code (share_required, login); link sai → bad_link khong goi mang; chua co dia chi → not_configured', async () => {
  const g = boot(); g.setBotUrl('off'); assert.equal(g.botUrl(), '', "PREF.botUrl = 'off' tat bot tren may nay du brand.js co LOTUS_BOT_URL");
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: () => { throw new Error('khong duoc goi'); } }), e => e.code === 'not_configured');
  g.setBotUrl('https://b.example');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://example.com', { fetch: () => { throw new Error('khong duoc goi'); } }), e => e.code === 'bad_link');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => ({ ok: false, status: 403, json: async () => ({ error: 'share_required', detail: 'x' }) }) }), e => e.code === 'share_required');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => ({ ok: false, status: 401, json: async () => ({ error: 'login' }) }) }), e => e.code === 'login');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHcWtjYV7E/edit', { fetch: async () => { throw new TypeError('Failed to fetch'); } }), e => e.code === 'network');
});
test('lotusBotFillBox: o link nho PREF.canvaLink, nut ? canva-fill; khong co dia chi bot → khong co nut goi, van co huong dan', () => {
  const g = boot(); g.setBotUrl('off'); g.PREF.canvaLink = 'https://www.canva.com/design/DAHcWtjYV7E/edit';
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

test('dang nhap Canva: co sid → Authorization Bearer; 401 login → Error code login co authUrl mang origin app, sid bi xoa', async () => {
  const g = boot(); g.setBotUrl('https://b.example'); g.setBotSid('sid-abcdefghijklmnopqrstuvwxyz012345');
  const calls = [];
  await g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHfOAfFp8E/edit', { fetch: async (url, init) => { calls.push([url, init]); return { ok: true, status: 200, json: async () => ({ ok: true, page_number: 1 }) }; } });
  assert.equal(calls[0][1].headers.Authorization, 'Bearer sid-abcdefghijklmnopqrstuvwxyz012345');
  assert.equal(JSON.parse(g.localStorage.getItem('lotus-studio:pref')).lotusBotSid, 'sid-abcdefghijklmnopqrstuvwxyz012345', 'sid nho tren may');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHfOAfFp8E/edit', { fetch: async () => ({ ok: false, status: 401, json: async () => ({ error: 'login', auth_url: 'https://b.example/auth/start' }) }) }),
    e => e.code === 'login' && e.authUrl === 'https://b.example/auth/start?origin=' + encodeURIComponent('http://localhost'));
  assert.equal(g.botSid(), '', '401 → quen sid cu');
  assert.equal(g.botAuthUrl(), 'https://b.example/auth/start?origin=' + encodeURIComponent('http://localhost'));
});
test('onLotusBotMessage: chi nhan sid tu dung origin Worker; botLogout goi /logout voi Bearer roi quen sid', async () => {
  const g = boot(); g.setBotUrl('https://lotus-bot.x.workers.dev');
  g.onLotusBotMessage({ origin: 'https://evil.example', data: { lotusBotSid: 'sid-evil000000000000000000000000' } }); assert.equal(g.botSid(), '');
  g.onLotusBotMessage({ origin: 'https://lotus-bot.x.workers.dev', data: { lotusBotSid: 'sid-good00000000000000000000000000' } }); assert.equal(g.botSid(), 'sid-good00000000000000000000000000');
  g.onLotusBotMessage({ origin: 'https://lotus-bot.x.workers.dev', data: { lotusBotSid: 'ngan' } }); assert.equal(g.botSid(), 'sid-good00000000000000000000000000', 'sid khong hop le bi bo qua');
  const calls = []; await g.botLogout({ fetch: async (url, init) => { calls.push([url, init]); return { ok: true, json: async () => ({ ok: true }) }; } });
  assert.equal(calls[0][0], 'https://lotus-bot.x.workers.dev/logout'); assert.equal(calls[0][1].headers.Authorization, 'Bearer sid-good00000000000000000000000000'); assert.equal(g.botSid(), '');
});
test('lotusBotFillBox: chua dang nhap → nut "Đăng nhập Canva"; da dang nhap → "Đăng xuất"; nhan khong con doi bat chia se link', () => {
  const g = boot(); g.setBotUrl('https://b.example'); g.PS.spec = { tpl: 'x', main: 0, photos: {}, covers: [], layout: 'canva' }; g.PS.photos = [];
  const btns = box => flat(box).filter(n => n.tagName === 'button').map(n => n.textContent);
  const b1 = g.lotusBotFillBox(g.PS.spec, {}, g.el('div')); assert.ok(btns(b1).some(t => /Đăng nhập Canva/.test(t)), btns(b1).join('|'));
  assert.ok(!flat(b1).some(n => typeof n.textContent === 'string' && /Bất kỳ ai có link/.test(n.textContent)));
  g.setBotSid('sid-good00000000000000000000000000');
  const b2 = g.lotusBotFillBox(g.PS.spec, {}, g.el('div')); assert.ok(btns(b2).some(t => /Đăng xuất/.test(t)), btns(b2).join('|'));
});

test('fillViaBot: 503 canva_busy KHONG xoa sid (chi 401 moi xoa)', async () => {
  const g = boot(); g.setBotUrl('https://b.example'); g.setBotSid('sid-abcdefghijklmnopqrstuvwxyz012345');
  await assert.rejects(() => g.fillViaBot(new Blob(['x']), 'T', 'https://www.canva.com/design/DAHfOAfFp8E/edit', { fetch: async () => ({ ok: false, status: 503, json: async () => ({ error: 'canva_busy' }) }) }), e => e.code === 'canva_busy');
  assert.equal(g.botSid(), 'sid-abcdefghijklmnopqrstuvwxyz012345');
});
test('botLogin: mo popup voi nonce; sid ve qua /auth/claim (khong can opener) → xong; popup bi chan → blocked + url de mo tab moi; dong popup ma chua co sid → null sau vai nhip', async () => {
  const g = boot(); g.setBotUrl('https://b.example');
  const opened = []; let polls = 0;
  const f = async (url, init) => { polls++; assert.equal(url, 'https://b.example/auth/claim'); const n = JSON.parse(init.body).nonce; return { ok: true, json: async () => (polls >= 2 ? { ready: true, sid: 'sid-from-claim-' + n.slice(0, 20) } : { ready: false }) }; };
  const L = g.botLogin({ open: u => { opened.push(u); return { closed: false }; }, fetch: f, every: 5 });
  assert.equal(L.blocked, false); assert.match(opened[0], /^https:\/\/b\.example\/auth\/start\?origin=.*&nonce=[A-Za-z0-9_-]{32,}$/);
  const sid = await L.done; assert.ok(sid && sid.startsWith('sid-from-claim-')); assert.equal(g.botSid(), sid); assert.ok(polls >= 2);
  g.setBotSid('');
  const B = g.botLogin({ open: () => null, fetch: async () => ({ ok: true, json: async () => ({ ready: false }) }), every: 5 });
  assert.equal(B.blocked, true); assert.match(B.url, /nonce=/);
  const w = { closed: false }; let n2 = 0;
  const C = g.botLogin({ open: () => w, fetch: async () => { n2++; if (n2 === 2) w.closed = true; return { ok: true, json: async () => ({ ready: false }) }; }, every: 5, closeGrace: 20 });
  assert.equal(await C.done, null); assert.equal(g.botSid(), '');
  B.cancel();
});
test('botNonce: 32+ ky tu an toan, moi lan khac nhau', () => { const g = boot(); const a = g.botNonce(), b = g.botNonce(); assert.match(a, /^[A-Za-z0-9_-]{32,}$/); assert.notEqual(a, b); });

/* ---------- phien chung cua xuong: sale chi dan link, khong dang nhap ---------- */
test('botStatus: GET /status (Bearer neu co sid) → BOT_STATE.shared/own; loi mang → giu nguyen, khong nem', async () => {
  const g = boot(); g.setBotUrl('https://b.example'); const calls = [];
  const st = await g.botStatus({ fetch: async (url, init) => { calls.push([url, init]); return { ok: true, json: async () => ({ ready: true, shared: true, own: false }) }; } });
  assert.equal(calls[0][0], 'https://b.example/status'); assert.ok(!calls[0][1].headers || !calls[0][1].headers.Authorization);
  assert.equal(st.shared, true); assert.equal(g.BOT_STATE.shared, true); assert.equal(g.BOT_STATE.own, false);
  g.setBotSid('sid-good00000000000000000000000000');
  await g.botStatus({ fetch: async (url, init) => { calls.push([url, init]); return { ok: true, json: async () => ({ ready: true, shared: false, own: true }) }; } });
  assert.equal(calls[1][1].headers.Authorization, 'Bearer sid-good00000000000000000000000000'); assert.equal(g.BOT_STATE.shared, false); assert.equal(g.BOT_STATE.own, true);
  await g.botStatus({ fetch: async () => { throw new TypeError('Failed to fetch'); } }); assert.equal(g.BOT_STATE.own, true, 'loi mang giu trang thai cu');
});
test('botShare: POST /auth/share voi Bearer sid + x-lotus-admin; ma sai → Error code bad_admin_code; chua dang nhap → login', async () => {
  const g = boot(); g.setBotUrl('https://b.example'); g.setBotSid('sid-good00000000000000000000000000'); const calls = [];
  const r = await g.botShare('ma-xuong', { fetch: async (url, init) => { calls.push([url, init]); return { ok: true, status: 200, json: async () => ({ ok: true, shared: true }) }; } });
  assert.equal(calls[0][0], 'https://b.example/auth/share'); assert.equal(calls[0][1].method, 'POST'); assert.equal(calls[0][1].headers.Authorization, 'Bearer sid-good00000000000000000000000000'); assert.equal(calls[0][1].headers['x-lotus-admin'], 'ma-xuong');
  assert.equal(r.shared, true); assert.equal(g.BOT_STATE.shared, true);
  await assert.rejects(() => g.botShare('sai', { fetch: async () => ({ ok: false, status: 403, json: async () => ({ error: 'bad_admin_code' }) }) }), e => e.code === 'bad_admin_code');
  g.setBotSid('');
  await assert.rejects(() => g.botShare('ma-xuong', { fetch: async () => { throw new Error('khong duoc goi'); } }), e => e.code === 'login');
});
test('lotusBotFillBox: xuong da mo phien chung → dong "dán link file xưởng chia sẻ", khong bat dang nhap; van co nut dang nhap rieng va nut Quản trị', () => {
  const g = boot(); g.setBotUrl('https://b.example'); g.PS.spec = { tpl: 'x', main: 0, photos: {}, covers: [], layout: 'canva' }; g.PS.photos = [];
  g.BOT_STATE.shared = true; g.BOT_STATE.checked = true;
  const box = g.lotusBotFillBox(g.PS.spec, {}, g.el('div')); const txt = textOf(box);
  assert.match(txt, /Xưởng đã mở Canva chung/); assert.match(txt, /chia sẻ/);
  const btns = flat(box).filter(n => n.tagName === 'button').map(n => n.textContent);
  assert.ok(btns.some(t => /Quản trị/.test(t)), btns.join('|')); assert.ok(btns.some(t => /tài khoản riêng/i.test(t)), btns.join('|'));
  g.BOT_STATE.shared = false;
  const b2 = g.lotusBotFillBox(g.PS.spec, {}, g.el('div')); assert.doesNotMatch(textOf(b2), /Xưởng đã mở Canva chung/);
  assert.ok(flat(b2).filter(n => n.tagName === 'button').some(n => /Quản trị/.test(n.textContent)), 'nut quan tri luon co (nho, cho chu xuong)');
});
