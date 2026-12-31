import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { pkce, b64url, parseCookies, userSession, sealState, openState, sha256 } from '../src/index.js';

const ORIGIN = 'https://nguyenthinhang.github.io', ORIGIN2 = 'https://lotus.example';
const env = (o = {}) => ({ CANVA_CLIENT_ID: 'cid', CANVA_CLIENT_SECRET: 'sec', ALLOWED_ORIGIN: ORIGIN + ', ' + ORIGIN2, BLOCKED_DESIGNS: 'DAHcWtjYV7E, DAG9uJleEgY', SESSIONS: mem(), ...o });
function mem() { const m = new Map(), puts = []; return { puts, get: async k => m.get(k) ?? null, put: async (k, v, o) => { m.set(k, v); puts.push([k, o]); }, delete: async k => { m.delete(k); } }; }
const req = (path, init = {}) => new Request('https://w.example' + path, init);
const deps = (fetch) => ({ fetch, sleep: async () => {} });
const tokenOk = async (url) => { if (url === 'https://api.canva.com/rest/v1/oauth/token') return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 14400 }), { status: 200 }); throw new Error('unexpected ' + url); };
const SID = 'sid-123456789012345678901234', NONCE = 'nonce-abcdefghijklmnopqrstuvwxyz0123456789';
const sess = (e, sid = SID, s = {}) => e.SESSIONS.put('sess:' + sid, JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3, ...s }));
const H = { origin: ORIGIN, authorization: 'Bearer ' + SID };
const start = async (e, q = '?origin=' + encodeURIComponent(ORIGIN)) => { const st = await worker.fetch(req('/auth/start' + q), e); const state = new URL(st.headers.get('location')).searchParams.get('state'); const cookie = (st.headers.get('set-cookie') || '').split(';')[0]; return { st, state, cookie }; };

test('pkce: verifier 43-128 ky tu, challenge = base64url(sha256(verifier))', async () => {
  const { verifier, challenge } = await pkce();
  assert.ok(verifier.length >= 43 && verifier.length <= 128); assert.match(verifier, /^[A-Za-z0-9\-._~]+$/);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  assert.equal(challenge, b64url(digest)); assert.doesNotMatch(challenge, /[+/=]/);
});
test('parseCookies', () => { assert.deepEqual(parseCookies('a=1; sid=abc'), { a: '1', sid: 'abc' }); assert.deepEqual(parseCookies(''), {}); });
test('sealState/openState: cookie ky HMAC; sua mot ky tu hay het han → null; secret khac → null', async () => {
  const e = env(); const s = { state: 'st', verifier: 'v'.repeat(43), appOrigin: ORIGIN, nonceHash: 'nh', exp: Date.now() + 60e3 };
  const c = await sealState(e, s); const o = await openState(e, c);
  assert.deepEqual(o, { state: 'st', verifier: s.verifier, appOrigin: ORIGIN, nonceHash: 'nh' });
  assert.equal(await openState(e, c.slice(0, -1) + (c.endsWith('A') ? 'B' : 'A')), null);
  assert.equal(await openState({ ...e, CANVA_CLIENT_SECRET: 'other' }, c), null);
  assert.equal(await openState(e, await sealState(e, { ...s, exp: Date.now() - 1 })), null);
  assert.equal(await openState(e, ''), null);
});

test('/auth/start: ai cung mo duoc → 302 Canva voi PKCE, scope doc+ghi khong folder:write, cookie state ky; KHONG ghi KV; origin la → 400', async () => {
  const e = env();
  const { st, state, cookie } = await start(e);
  assert.equal(st.status, 302); const u = new URL(st.headers.get('location'));
  assert.equal(u.origin + u.pathname, 'https://www.canva.com/api/oauth/authorize');
  assert.equal(u.searchParams.get('client_id'), 'cid'); assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  const scope = u.searchParams.get('scope').split(' '); for (const s of ['design:content:read', 'design:content:write', 'design:meta:read']) assert.ok(scope.includes(s), s); assert.ok(!scope.includes('folder:write'));
  assert.equal(u.searchParams.get('redirect_uri'), 'https://w.example/auth/callback');
  assert.match(st.headers.get('set-cookie'), /oauth_state=.*HttpOnly/);
  const o = await openState(e, cookie.split('=')[1]); assert.equal(o.state, state); assert.equal(o.appOrigin, ORIGIN); assert.equal(o.nonceHash, '');
  assert.equal(e.SESSIONS.puts.length, 0, 'khong ghi KV khi chua dang nhap');
  assert.equal((await worker.fetch(req('/auth/start?origin=https://evil.example'), e)).status, 400);
  const o2 = await openState(e, (await start(e, '?origin=' + encodeURIComponent(ORIGIN2) + '&nonce=' + NONCE)).cookie.split('=')[1]);
  assert.equal(o2.appOrigin, ORIGIN2); assert.equal(o2.nonceHash, await sha256(NONCE));
});
test('/auth/callback: can cookie state khop (thieu hay lech → 400); tao sess:<sid> 30 ngay; HTML postMessage sid toi DUNG origin app; claim theo nonce; no-store; khong cookie sid', async () => {
  const e = env(); const { state, cookie } = await start(e, '?origin=' + encodeURIComponent(ORIGIN2) + '&nonce=' + NONCE);
  assert.equal((await worker.fetch(req('/auth/callback?code=C&state=' + state), e, deps(tokenOk))).status, 400, 'thieu cookie');
  const other = (await start(e)).cookie;
  assert.equal((await worker.fetch(req('/auth/callback?code=C&state=' + state, { headers: { cookie: other } }), e, deps(tokenOk))).status, 400, 'cookie cua phien khac');
  const ok = await worker.fetch(req('/auth/callback?code=C&state=' + state, { headers: { cookie } }), e, deps(tokenOk));
  assert.equal(ok.status, 200); const html = await ok.text();
  const sid = /lotusBotSid":"([A-Za-z0-9_-]+)"/.exec(html)[1]; assert.ok(sid.length >= 32);
  assert.ok(html.includes('postMessage(' + JSON.stringify({ lotusBotSid: sid }) + ',' + JSON.stringify(ORIGIN2) + ')'), 'target origin = origin app da chon');
  assert.ok(!html.includes(JSON.stringify(ORIGIN)));
  const s = JSON.parse(await e.SESSIONS.get('sess:' + sid)); assert.equal(s.access_token, 'AT'); assert.equal(s.refresh_token, 'RT');
  assert.deepEqual(e.SESSIONS.puts.find(p => p[0] === 'sess:' + sid)[1], { expirationTtl: 2592000 });
  assert.equal(await e.SESSIONS.get('claim:' + await sha256(NONCE)), sid);
  assert.equal(ok.headers.get('cache-control'), 'no-store'); assert.doesNotMatch(ok.headers.get('set-cookie') || '', /sid=/);
  assert.match(ok.headers.get('set-cookie') || '', /oauth_state=;/);
  const denied = await worker.fetch(req('/auth/callback?error=access_denied&state=' + state, { headers: { cookie } }), e, deps(tokenOk));
  assert.equal(denied.status, 200); assert.match(await denied.text(), /huỷ.*window\.close/s);
});
test('/auth/claim: chi origin cho phep; nonce chua co → ready:false; co → tra sid MOT lan roi xoa; nonce xau → 400', async () => {
  const e = env(); await e.SESSIONS.put('claim:' + await sha256(NONCE), SID);
  const call = (nonce, origin = ORIGIN) => worker.fetch(req('/auth/claim', { method: 'POST', body: JSON.stringify({ nonce }), headers: { origin, 'content-type': 'application/json' } }), e);
  assert.equal((await call(NONCE, 'https://evil.example')).status, 403);
  assert.deepEqual(await (await call('nonce-khac-000000000000000000000000')).json(), { ready: false });
  assert.deepEqual(await (await call(NONCE)).json(), { ready: true, sid: SID });
  assert.deepEqual(await (await call(NONCE)).json(), { ready: false }, 'mot lan');
  assert.equal((await call('ngan')).status, 400);
});
test('/status: khong phien → ready:false + auth_url; Bearer sid hop le → ready:true; Canva ban khi refresh → van ready; CORS + Vary; OPTIONS 204; evil origin 403 khong ACAO', async () => {
  const e = env();
  let r = await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e);
  assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.ready, false); assert.equal(j.auth_url, 'https://w.example/auth/start');
  assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN); assert.equal(r.headers.get('vary'), 'Origin');
  await sess(e);
  r = await worker.fetch(req('/status', { headers: H }), e); assert.equal((await r.json()).ready, true);
  r = await worker.fetch(req('/status', { headers: { origin: ORIGIN, authorization: 'Bearer sid-khong-co-trong-kv-00000000' } }), e); assert.equal((await r.json()).ready, false);
  await sess(e, SID, { expires_at: Date.now() - 1 });
  r = await worker.fetch(req('/status', { headers: H }), e, deps(async () => new Response('{}', { status: 503 }))); assert.equal((await r.json()).ready, true, 'Canva 503 → khong bao dang xuat');
  const evil = await worker.fetch(req('/status', { headers: { origin: 'https://evil.example', authorization: 'Bearer ' + SID } }), e);
  assert.equal(evil.status, 403); assert.equal(evil.headers.get('access-control-allow-origin'), null);
  const pre = await worker.fetch(req('/fill', { method: 'OPTIONS', headers: { origin: ORIGIN } }), e); assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-headers'), /authorization/i);
});
test('userSession: het han → refresh bang Basic auth, luu refresh_token moi (TTL 30 ngay); invalid_grant → xoa phien, null; mang/5xx → nem canva_busy, phien giu nguyen; khong sid → null', async () => {
  const e = env(); await sess(e, SID, { access_token: 'OLD', expires_at: Date.now() - 1 });
  const calls = [];
  const f = async (url, init) => { calls.push([url, init]); return new Response(JSON.stringify({ access_token: 'NEW', refresh_token: 'RT2', expires_in: 14400 }), { status: 200 }); };
  const s = await userSession(e, deps(f), SID);
  assert.equal(s.access_token, 'NEW'); assert.equal(calls[0][0], 'https://api.canva.com/rest/v1/oauth/token'); assert.equal(calls[0][1].headers['Authorization'], 'Basic ' + btoa('cid:sec'));
  assert.match(String(calls[0][1].body), /grant_type=refresh_token/); assert.equal(JSON.parse(await e.SESSIONS.get('sess:' + SID)).refresh_token, 'RT2');
  assert.deepEqual(e.SESSIONS.puts.at(-1)[1], { expirationTtl: 2592000 });
  await sess(e, SID, { access_token: 'OLD', expires_at: Date.now() - 1 });
  await assert.rejects(() => userSession(e, deps(async () => new Response('{}', { status: 503 })), SID), e2 => e2.code === 'canva_busy');
  assert.ok(await e.SESSIONS.get('sess:' + SID), 'phien van con sau loi tam');
  await assert.rejects(() => userSession(e, deps(async () => { throw new TypeError('fetch failed'); }), SID), e2 => e2.code === 'canva_busy');
  assert.equal(await userSession(e, deps(async () => new Response('{"code":"invalid_grant"}', { status: 400 })), SID), null);
  assert.equal(await e.SESSIONS.get('sess:' + SID), null, 'invalid_grant → xoa phien');
  assert.equal(await userSession(e, deps(f), ''), null); assert.equal(await userSession(e, deps(f), 'khong-co'), null);
});
test('userSession: sap het han (trong minTtl) → refresh truoc; refresh loi nhung KV da co token moi (worker khac vua refresh) → dung token moi', async () => {
  const e = env(); await sess(e, SID, { access_token: 'SOON', expires_at: Date.now() + 5 * 60e3 });
  const s0 = await userSession(e, deps(async () => { throw new Error('khong duoc goi'); }), SID); assert.equal(s0.access_token, 'SOON');
  const s1 = await userSession(e, deps(async () => new Response(JSON.stringify({ access_token: 'NEW', refresh_token: 'RT2', expires_in: 14400 }), { status: 200 })), SID, { minTtl: 10 * 60e3 }); assert.equal(s1.access_token, 'NEW');
  await sess(e, SID, { access_token: 'OLD', expires_at: Date.now() - 1 });
  const f = async () => { await sess(e, SID, { access_token: 'OTHER', refresh_token: 'RT9' }); return new Response('{"code":"invalid_grant"}', { status: 400 }); };
  assert.equal((await userSession(e, deps(f), SID)).access_token, 'OTHER');
});
test('/fill: chua dang nhap → 401 login + auth_url; Canva ban khi refresh → 503 canva_busy; co phien: thieu file → 400; link sai → 400 bad_link; /import khong con', async () => {
  const e = env();
  const fd = () => { const d = new FormData(); d.set('title', 'T'); d.set('design_url', 'https://www.canva.com/design/DAHfOAfFp8E/edit'); d.set('file', new Blob([1]), 'a.pptx'); return d; };
  let r = await worker.fetch(req('/fill', { method: 'POST', body: fd(), headers: { origin: ORIGIN } }), e, deps(tokenOk));
  assert.equal(r.status, 401); const j = await r.json(); assert.equal(j.error, 'login'); assert.equal(j.auth_url, 'https://w.example/auth/start');
  await sess(e, SID, { expires_at: Date.now() - 1 });
  r = await worker.fetch(req('/fill', { method: 'POST', body: fd(), headers: H }), e, deps(async () => new Response('{}', { status: 502 }))); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'canva_busy');
  await sess(e);
  const noFile = new FormData(); noFile.set('design_url', 'https://www.canva.com/design/DAHfOAfFp8E/edit');
  r = await worker.fetch(req('/fill', { method: 'POST', body: noFile, headers: H }), e, deps(tokenOk)); assert.equal(r.status, 400); assert.equal((await r.json()).error, 'no_file');
  const bad = fd(); bad.set('design_url', 'https://example.com/x');
  r = await worker.fetch(req('/fill', { method: 'POST', body: bad, headers: H }), e, deps(tokenOk)); assert.equal(r.status, 400); assert.equal((await r.json()).error, 'bad_link');
  assert.equal((await worker.fetch(req('/import', { method: 'POST', headers: H }), e)).status, 404);
});
test('/fill va /logout tu origin la hoac khong origin, du co Bearer hop le → 403, khong goi Canva, phien con nguyen', async () => {
  const e = env(); await sess(e); let calls = 0; const d = deps(async () => { calls++; return new Response('{}'); });
  const fd = new FormData(); fd.set('design_url', 'https://www.canva.com/design/DAHfOAfFp8E/edit'); fd.set('file', new Blob([1]), 'a.pptx');
  for (const headers of [{ origin: 'https://evil.example', authorization: 'Bearer ' + SID }, { authorization: 'Bearer ' + SID }]) {
    assert.equal((await worker.fetch(req('/fill', { method: 'POST', body: fd, headers }), e, d)).status, 403);
    assert.equal((await worker.fetch(req('/logout', { method: 'POST', headers }), e, d)).status, 403);
  }
  assert.equal(calls, 0); assert.ok(await e.SESSIONS.get('sess:' + SID));
});
test('/fill: thiet ke trong BLOCKED_DESIGNS → 403 design_blocked, khong goi Canva', async () => {
  const e = env(); await sess(e);
  const fd = new FormData(); fd.set('title', 'T'); fd.set('design_url', 'https://www.canva.com/design/DAG9uJleEgY/edit'); fd.set('file', new Blob([1]), 'a.pptx');
  const r = await worker.fetch(req('/fill', { method: 'POST', body: fd, headers: H }), e, deps(async () => { throw new Error('khong duoc goi'); }));
  assert.equal(r.status, 403); assert.equal((await r.json()).error, 'design_blocked');
});
test('/fill: gioi han so lan moi IP moi gio (RATE_LIMIT) → 429 too_many', async () => {
  const e = env({ RATE_LIMIT: '2' }); await sess(e);
  const call = () => { const fd = new FormData(); fd.set('design_url', 'https://example.com/x'); fd.set('file', new Blob([1]), 'a.pptx'); return worker.fetch(req('/fill', { method: 'POST', body: fd, headers: { ...H, 'cf-connecting-ip': '1.2.3.4' } }), e, deps(tokenOk)); };
  assert.equal((await call()).status, 400); assert.equal((await call()).status, 400);
  const r = await call(); assert.equal(r.status, 429); assert.equal((await r.json()).error, 'too_many');
});
test('/logout xoa phien va thu hoi refresh token o Canva (best effort); sau do /status ready:false', async () => {
  const e = env(); await sess(e); const calls = [];
  const r = await worker.fetch(req('/logout', { method: 'POST', headers: H }), e, deps(async (url, init) => { calls.push([url, String(init.body)]); return new Response('{}'); }));
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true });
  assert.equal(await e.SESSIONS.get('sess:' + SID), null);
  assert.equal(calls[0][0], 'https://api.canva.com/rest/v1/oauth/revoke'); assert.match(calls[0][1], /token=RT/);
  assert.equal((await (await worker.fetch(req('/status', { headers: H }), e)).json()).ready, false);
  assert.equal((await worker.fetch(req('/logout', { method: 'POST', headers: H }), e, deps(async () => { throw new Error('mang'); }))).status, 200, 'revoke loi mang van ok');
});
test('thieu secret → 500 worker_not_configured; khong con doi ADMIN_KEY', async () => {
  const e = env(); delete e.CANVA_CLIENT_SECRET;
  assert.equal((await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e)).status, 500);
  assert.equal((await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), env())).status, 200);
});

/* ---------- phien chung cua xuong (31/12/2026): sale khong can dang nhap, chi dan link file xuong da chia se ---------- */
const ADMIN = { ...H, 'x-lotus-admin': 'ma-xuong' };
const fdOf = (url = 'https://www.canva.com/design/DAHfOAfFp8E/edit') => { const d = new FormData(); d.set('title', 'T'); d.set('design_url', url); d.set('file', new Blob([1]), 'a.pptx'); return d; };
test('/auth/share: can Bearer phien rieng + x-lotus-admin dung LOTUS_ADMIN_CODE → chep phien sang sess:shared (30 ngay); ma sai → 403; chua dat ma → 503; /auth/unshare xoa', async () => {
  const e = env({ LOTUS_ADMIN_CODE: 'ma-xuong' }); await sess(e, SID, { access_token: 'OWN', refresh_token: 'ROWN' });
  let r = await worker.fetch(req('/auth/share', { method: 'POST', headers: { ...H, 'x-lotus-admin': 'sai' } }), e); assert.equal(r.status, 403); assert.equal((await r.json()).error, 'bad_admin_code');
  r = await worker.fetch(req('/auth/share', { method: 'POST', headers: { origin: ORIGIN, 'x-lotus-admin': 'ma-xuong' } }), e); assert.equal(r.status, 401, 'quan tri phai dang nhap rieng truoc');
  r = await worker.fetch(req('/auth/share', { method: 'POST', headers: ADMIN }), e); assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ok: true, shared: true });
  const s = JSON.parse(await e.SESSIONS.get('sess:shared')); assert.equal(s.access_token, 'OWN'); assert.equal(s.refresh_token, 'ROWN');
  assert.deepEqual(e.SESSIONS.puts.find(p => p[0] === 'sess:shared')[1], { expirationTtl: 2592000 });
  assert.ok(await e.SESSIONS.get('sess:' + SID), 'phien rieng van con');
  r = await worker.fetch(req('/auth/unshare', { method: 'POST', headers: ADMIN }), e); assert.equal(r.status, 200); assert.equal(await e.SESSIONS.get('sess:shared'), null);
  const e2 = env(); await sess(e2);
  r = await worker.fetch(req('/auth/share', { method: 'POST', headers: ADMIN }), e2); assert.equal(r.status, 503); assert.equal((await r.json()).error, 'share_not_configured');
  assert.equal((await worker.fetch(req('/auth/share', { method: 'POST', headers: { ...ADMIN, origin: 'https://evil.example' } }), e)).status, 403);
});
test('/status: co phien chung → ready:true, shared:true (khong can sid); co ca phien rieng → own:true; /logout rieng khong dong phien chung', async () => {
  const e = env(); await e.SESSIONS.put('sess:shared', JSON.stringify({ access_token: 'SH', refresh_token: 'RSH', expires_at: Date.now() + 3600e3 }));
  let j = await (await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e)).json(); assert.deepEqual(j, { ready: true, shared: true, own: false });
  await sess(e);
  j = await (await worker.fetch(req('/status', { headers: H }), e)).json(); assert.deepEqual(j, { ready: true, shared: true, own: true });
  await worker.fetch(req('/logout', { method: 'POST', headers: H }), e, deps(async () => new Response('{}')));
  assert.ok(await e.SESSIONS.get('sess:shared'), 'logout rieng giu phien chung');
  j = await (await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e)).json(); assert.equal(j.shared, true); assert.equal(j.own, false);
});
test('/fill: khong sid nhung co phien chung → dien bang token chung (via shared); co phien rieng bi 403 tren thiet ke → thu lai bang phien chung; ca hai deu 403 → share_required', async () => {
  const e = env(); await e.SESSIONS.put('sess:shared', JSON.stringify({ access_token: 'SH', refresh_token: 'RSH', expires_at: Date.now() + 3600e3 }));
  const seen = [];
  const canva = (allow) => async (url, init) => {
    const tok = (init && init.headers && init.headers.Authorization || '').replace('Bearer ', ''); seen.push([tok, url.replace('https://api.canva.com/rest/v1', '')]);
    if (/\/pages\?/.test(url)) return allow.includes(tok) ? new Response(JSON.stringify({ items: [{ index: 1, thumbnail: { url: 'https://t.example/1.png', width: 1, height: 1 } }] })) : new Response(JSON.stringify({ code: 'permission_denied', message: 'Not allowed' }), { status: 403 });
    if (/t\.example/.test(url)) return new Response(new Uint8Array([0]), { status: 500 });   // thumbnail hong → coi la co noi dung → chen cuoi
    if (/\/imports$/.test(url)) return new Response(JSON.stringify({ job: { id: 'j1', status: 'success', result: { designs: [{ id: 'DAtmp0000000' }] } } }));
    if (/\/designs\/DAtmp0000000$/.test(url)) return new Response(JSON.stringify({ design: { id: 'DAtmp0000000', page_count: 1 } }));
    if (/\/merges$/.test(url)) return new Response(JSON.stringify({ job: { id: 'm1', status: 'success', result: { design: { id: 'DAHfOAfFp8E', page_count: 2 } } } }));
    if (/\/designs\/DAHfOAfFp8E$/.test(url)) return new Response(JSON.stringify({ design: { id: 'DAHfOAfFp8E', page_count: 2 } }));
    return new Response('{}', { status: 404 });
  };
  let r = await worker.fetch(req('/fill', { method: 'POST', body: fdOf(), headers: { origin: ORIGIN } }), e, deps(canva(['SH'])));
  let j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(j.ok, true); assert.equal(j.via, 'shared'); assert.equal(seen[0][0], 'SH');
  await sess(e, SID, { access_token: 'OWN' }); seen.length = 0;
  r = await worker.fetch(req('/fill', { method: 'POST', body: fdOf(), headers: H }), e, deps(canva(['SH'])));
  j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); assert.equal(j.via, 'shared'); assert.equal(seen[0][0], 'OWN', 'thu phien rieng truoc'); assert.ok(seen.some(s => s[0] === 'SH'));
  seen.length = 0;
  r = await worker.fetch(req('/fill', { method: 'POST', body: fdOf(), headers: H }), e, deps(canva(['OWN'])));
  j = await r.json(); assert.equal(j.via, 'own'); assert.ok(!seen.some(s => s[0] === 'SH'), 'phien rieng duoc thi khong dung phien chung');
  r = await worker.fetch(req('/fill', { method: 'POST', body: fdOf(), headers: H }), e, deps(canva([])));
  assert.equal(r.status, 403); assert.equal((await r.json()).error, 'share_required');
});
