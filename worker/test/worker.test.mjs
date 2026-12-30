import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { pkce, b64url, parseCookies, botSession } from '../src/index.js';

const ORIGIN = 'https://nguyenthinhang.github.io';
const env = () => ({ CANVA_CLIENT_ID: 'cid', CANVA_CLIENT_SECRET: 'sec', ADMIN_KEY: 'k-admin', ALLOWED_ORIGIN: ORIGIN, BLOCKED_DESIGNS: 'DAHcWtjYV7E, DAG9uJleEgY', SESSIONS: mem() });
function mem() { const m = new Map(); return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } }; }
const req = (path, init = {}) => new Request('https://w.example' + path, init);
const deps = (fetch) => ({ fetch, sleep: async () => {} });
const tokenOk = async (url) => { if (url === 'https://api.canva.com/rest/v1/oauth/token') return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 14400 }), { status: 200 }); throw new Error('unexpected ' + url); };

test('pkce: verifier 43-128 ky tu, challenge = base64url(sha256(verifier))', async () => {
  const { verifier, challenge } = await pkce();
  assert.ok(verifier.length >= 43 && verifier.length <= 128); assert.match(verifier, /^[A-Za-z0-9\-._~]+$/);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  assert.equal(challenge, b64url(digest)); assert.doesNotMatch(challenge, /[+/=]/);
});
test('parseCookies', () => { assert.deepEqual(parseCookies('a=1; sid=abc'), { a: '1', sid: 'abc' }); assert.deepEqual(parseCookies(''), {}); });

test('/auth/start: khong key hoac sai key → 403; dung key → 302 Canva voi PKCE, state cookie, scope doc+ghi', async () => {
  const e = env();
  assert.equal((await worker.fetch(req('/auth/start'), e)).status, 403);
  assert.equal((await worker.fetch(req('/auth/start?key=sai'), e)).status, 403);
  const r = await worker.fetch(req('/auth/start?key=k-admin'), e);
  assert.equal(r.status, 302); const u = new URL(r.headers.get('location'));
  assert.equal(u.origin + u.pathname, 'https://www.canva.com/api/oauth/authorize');
  assert.equal(u.searchParams.get('client_id'), 'cid'); assert.equal(u.searchParams.get('code_challenge_method'), 'S256');
  const scope = u.searchParams.get('scope'); for (const s of ['design:content:read', 'design:content:write', 'design:meta:read', 'folder:write']) assert.ok(scope.split(' ').includes(s), s);
  assert.equal(u.searchParams.get('redirect_uri'), 'https://w.example/auth/callback');
  const st = u.searchParams.get('state'); assert.ok(st && await e.SESSIONS.get('pkce:' + st));
  assert.match(r.headers.get('set-cookie'), /oauth_state=.*HttpOnly/);
});
test('/auth/callback: can cookie state (chong CSRF); luu bot:session; HTML bao Lotus Bot da dang nhap; khong postMessage', async () => {
  const e = env();
  const st = await worker.fetch(req('/auth/start?key=k-admin'), e);
  const state = new URL(st.headers.get('location')).searchParams.get('state'), cookie = (st.headers.get('set-cookie') || '').split(';')[0];
  assert.equal((await worker.fetch(req('/auth/callback?code=C&state=' + state), e, deps(tokenOk))).status, 400);
  const ok = await worker.fetch(req('/auth/callback?code=C&state=' + state, { headers: { cookie } }), e, deps(tokenOk));
  assert.equal(ok.status, 200); const html = await ok.text();
  assert.match(html, /Lotus Bot/); assert.doesNotMatch(html, /postMessage/);
  const s = JSON.parse(await e.SESSIONS.get('bot:session')); assert.equal(s.access_token, 'AT'); assert.equal(s.refresh_token, 'RT');
});
test('/status: ready theo bot:session; CORS chi cho origin cho phep; OPTIONS 204', async () => {
  const e = env();
  let r = await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e);
  assert.equal(r.status, 200); assert.deepEqual(await r.json(), { ready: false }); assert.equal(r.headers.get('access-control-allow-origin'), ORIGIN);
  await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3 }));
  r = await worker.fetch(req('/status', { headers: { origin: ORIGIN } }), e); assert.deepEqual(await r.json(), { ready: true });
  assert.equal((await worker.fetch(req('/status', { headers: { origin: 'https://evil.example' } }), e)).status, 403);
  const pre = await worker.fetch(req('/fill', { method: 'OPTIONS', headers: { origin: ORIGIN } }), e); assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-methods'), /POST/);
});
test('botSession: het han → refresh bang Basic auth, luu refresh_token moi; refresh loi → null', async () => {
  const e = env(); await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'OLD', refresh_token: 'RT', expires_at: Date.now() - 1 }));
  const calls = [];
  const f = async (url, init) => { calls.push([url, init]); return new Response(JSON.stringify({ access_token: 'NEW', refresh_token: 'RT2', expires_in: 14400 }), { status: 200 }); };
  const s = await botSession(e, deps(f));
  assert.equal(s.access_token, 'NEW'); assert.equal(calls[0][0], 'https://api.canva.com/rest/v1/oauth/token'); assert.equal(calls[0][1].headers['Authorization'], 'Basic ' + btoa('cid:sec'));
  assert.match(String(calls[0][1].body), /grant_type=refresh_token/); assert.equal(JSON.parse(await e.SESSIONS.get('bot:session')).refresh_token, 'RT2');
  await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'OLD', refresh_token: 'RT', expires_at: Date.now() - 1 }));
  assert.equal(await botSession(e, deps(async () => new Response('{"code":"invalid_grant"}', { status: 400 }))), null);
  assert.equal(await botSession({ ...e, SESSIONS: mem() }, deps(f)), null);
});
test('/fill: chua dang nhap → 503 bot_not_ready; co phien nhung thieu file → 400; link sai → 400 bad_link', async () => {
  const e = env();
  const fd = () => { const d = new FormData(); d.set('title', 'T'); d.set('design_url', 'https://www.canva.com/design/DAHcWtjYV7E/edit'); d.set('file', new Blob([1]), 'a.pptx'); return d; };
  let r = await worker.fetch(req('/fill', { method: 'POST', body: fd(), headers: { origin: ORIGIN } }), e, deps(tokenOk));
  assert.equal(r.status, 503); assert.equal((await r.json()).error, 'bot_not_ready');
  await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3 }));
  const noFile = new FormData(); noFile.set('design_url', 'https://www.canva.com/design/DAHcWtjYV7E/edit');
  r = await worker.fetch(req('/fill', { method: 'POST', body: noFile, headers: { origin: ORIGIN } }), e, deps(tokenOk)); assert.equal(r.status, 400); assert.equal((await r.json()).error, 'no_file');
  const bad = fd(); bad.set('design_url', 'https://example.com/x');
  r = await worker.fetch(req('/fill', { method: 'POST', body: bad, headers: { origin: ORIGIN } }), e, deps(tokenOk)); assert.equal(r.status, 400); assert.equal((await r.json()).error, 'bad_link');
  assert.equal((await worker.fetch(req('/import', { method: 'POST', headers: { origin: ORIGIN } }), e)).status, 404);   // route cu khong con
});

test('botSession: sap het han (trong minTtl) → refresh truoc; refresh loi nhung KV da co token moi (worker khac vua refresh) → dung token moi', async () => {
  const e = env(); await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'SOON', refresh_token: 'RT', expires_at: Date.now() + 5 * 60e3 }));
  const s0 = await botSession(e, deps(async () => { throw new Error('khong duoc goi'); }));   // minTtl mac dinh 0: con han → khong refresh
  assert.equal(s0.access_token, 'SOON');
  const s1 = await botSession(e, deps(async () => new Response(JSON.stringify({ access_token: 'NEW', refresh_token: 'RT2', expires_in: 14400 }), { status: 200 })), { minTtl: 10 * 60e3 });
  assert.equal(s1.access_token, 'NEW');
  await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'OLD', refresh_token: 'RT', expires_at: Date.now() - 1 }));
  const f = async () => { await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'OTHER', refresh_token: 'RT9', expires_at: Date.now() + 3600e3 })); return new Response('{"code":"invalid_grant"}', { status: 400 }); };
  assert.equal((await botSession(e, deps(f))).access_token, 'OTHER');
});
test('/fill: thiet ke trong BLOCKED_DESIGNS → 403 design_blocked, khong goi Canva', async () => {
  const e = env(); await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3 }));
  const fd = new FormData(); fd.set('title', 'T'); fd.set('design_url', 'https://www.canva.com/design/DAG9uJleEgY/edit'); fd.set('file', new Blob([1]), 'a.pptx');
  const r = await worker.fetch(req('/fill', { method: 'POST', body: fd, headers: { origin: ORIGIN } }), e, deps(async () => { throw new Error('khong duoc goi'); }));
  assert.equal(r.status, 403); assert.equal((await r.json()).error, 'design_blocked');
});
test('/fill: gioi han so lan moi IP moi gio (RATE_LIMIT) → 429 too_many', async () => {
  const e = { ...env(), RATE_LIMIT: '2' }; await e.SESSIONS.put('bot:session', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3 }));
  const call = () => { const fd = new FormData(); fd.set('design_url', 'https://example.com/x'); fd.set('file', new Blob([1]), 'a.pptx'); return worker.fetch(req('/fill', { method: 'POST', body: fd, headers: { origin: ORIGIN, 'cf-connecting-ip': '1.2.3.4' } }), e, deps(tokenOk)); };
  assert.equal((await call()).status, 400); assert.equal((await call()).status, 400);
  const r = await call(); assert.equal(r.status, 429); assert.equal((await r.json()).error, 'too_many');
});
