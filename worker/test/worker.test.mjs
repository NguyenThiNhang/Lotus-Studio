import { test } from 'node:test';
import assert from 'node:assert/strict';
import worker, { pkce, b64url, parseCookies } from '../src/index.js';

const env = () => ({ CANVA_CLIENT_ID: 'cid', CANVA_CLIENT_SECRET: 'sec', ALLOWED_ORIGIN: 'https://nguyenthinhang.github.io', SESSIONS: mem() });
function mem() { const m = new Map(); return { get: async k => m.get(k) ?? null, put: async (k, v) => { m.set(k, v); }, delete: async k => { m.delete(k); } }; }
const req = (path, init = {}) => new Request('https://w.example' + path, init);

test('pkce: verifier 43-128 ky tu, challenge = base64url(sha256(verifier))', async () => {
  const { verifier, challenge } = await pkce();
  assert.ok(verifier.length >= 43 && verifier.length <= 128); assert.match(verifier, /^[A-Za-z0-9\-._~]+$/);
  const digest = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier)));
  assert.equal(challenge, b64url(digest)); assert.doesNotMatch(challenge, /[+/=]/);
});
test('parseCookies', () => { assert.deepEqual(parseCookies('a=1; sid=abc'), { a: '1', sid: 'abc' }); assert.deepEqual(parseCookies(''), {}); });
test('/auth/start chuyen huong toi Canva voi PKCE, state, scope; luu verifier theo state', async () => {
  const e = env(), r = await worker.fetch(req('/auth/start'), e);
  assert.equal(r.status, 302); const u = new URL(r.headers.get('location'));
  assert.equal(u.origin + u.pathname, 'https://www.canva.com/api/oauth/authorize');
  assert.equal(u.searchParams.get('client_id'), 'cid'); assert.equal(u.searchParams.get('code_challenge_method'), 'S256'); assert.equal(u.searchParams.get('response_type'), 'code');
  assert.match(u.searchParams.get('scope'), /design:content:write/); assert.equal(u.searchParams.get('redirect_uri'), 'https://w.example/auth/callback');
  const st = u.searchParams.get('state'); assert.ok(st && await e.SESSIONS.get('pkce:' + st));
});
test('/import khong co phien → 401 + auth_url; CORS chi cho origin cho phep', async () => {
  const e = env(), r = await worker.fetch(req('/import', { method: 'POST', headers: { origin: 'https://nguyenthinhang.github.io' } }), e);
  assert.equal(r.status, 401); const j = await r.json(); assert.equal(j.auth_url, 'https://w.example/auth/start');
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://nguyenthinhang.github.io'); assert.equal(r.headers.get('access-control-allow-credentials'), 'true');
  const bad = await worker.fetch(req('/import', { method: 'POST', headers: { origin: 'https://evil.example' } }), e);
  assert.equal(bad.status, 403);
  const pre = await worker.fetch(req('/import', { method: 'OPTIONS', headers: { origin: 'https://nguyenthinhang.github.io' } }), e);
  assert.equal(pre.status, 204); assert.match(pre.headers.get('access-control-allow-methods'), /POST/);
});
test('/import co phien: goi Canva POST /v1/imports voi Import-Metadata, poll toi success, tra edit_url', async () => {
  const e = env(); await e.SESSIONS.put('sess:S1', JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_at: Date.now() + 3600e3 }));
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push([url, init]);
    if (url === 'https://api.canva.com/rest/v1/imports') return new Response(JSON.stringify({ job: { id: 'J1', status: 'in_progress' } }), { status: 200 });
    if (url === 'https://api.canva.com/rest/v1/imports/J1') return new Response(JSON.stringify({ job: { id: 'J1', status: 'success', result: { designs: [{ id: 'DAX', title: 'T', urls: { edit_url: 'https://www.canva.com/design/DAX/edit' } }] } } }), { status: 200 });
    throw new Error('unexpected ' + url);
  };
  const fd = new FormData(); fd.set('title', 'Lotus_UK_c17'); fd.set('file', new Blob([new Uint8Array([80, 75, 3, 4])], { type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' }), 'a.pptx');
  const r = await worker.fetch(req('/import', { method: 'POST', body: fd, headers: { origin: 'https://nguyenthinhang.github.io', cookie: 'sid=S1' } }), e, { fetch: fakeFetch, sleep: async () => {} });
  assert.equal(r.status, 200); const j = await r.json(); assert.equal(j.edit_url, 'https://www.canva.com/design/DAX/edit'); assert.equal(j.design_id, 'DAX');
  const [url, init] = calls[0]; assert.equal(url, 'https://api.canva.com/rest/v1/imports'); assert.equal(init.method, 'POST');
  assert.equal(init.headers['Authorization'], 'Bearer AT'); assert.equal(init.headers['Content-Type'], 'application/octet-stream');
  assert.deepEqual(JSON.parse(init.headers['Import-Metadata']), { title_base64: btoa('Lotus_UK_c17'), mime_type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  assert.ok(init.body instanceof ArrayBuffer || ArrayBuffer.isView(init.body));
});
test('/import: token het han → refresh bang Basic auth roi goi tiep', async () => {
  const e = env(); await e.SESSIONS.put('sess:S2', JSON.stringify({ access_token: 'OLD', refresh_token: 'RT', expires_at: Date.now() - 1 }));
  const calls = [];
  const fakeFetch = async (url, init) => {
    calls.push([url, init]);
    if (url === 'https://api.canva.com/rest/v1/oauth/token') return new Response(JSON.stringify({ access_token: 'NEW', refresh_token: 'RT2', expires_in: 14400 }), { status: 200 });
    if (url === 'https://api.canva.com/rest/v1/imports') return new Response(JSON.stringify({ job: { id: 'J', status: 'success', result: { designs: [{ id: 'D', urls: { edit_url: 'u' } }] } } }), { status: 200 });
    throw new Error('unexpected ' + url);
  };
  const fd = new FormData(); fd.set('title', 'T'); fd.set('file', new Blob([1]), 'a.pptx');
  const r = await worker.fetch(req('/import', { method: 'POST', body: fd, headers: { origin: 'https://nguyenthinhang.github.io', cookie: 'sid=S2' } }), e, { fetch: fakeFetch, sleep: async () => {} });
  assert.equal(r.status, 200);
  assert.equal(calls[0][0], 'https://api.canva.com/rest/v1/oauth/token'); assert.equal(calls[0][1].headers['Authorization'], 'Basic ' + btoa('cid:sec'));
  assert.match(String(calls[0][1].body), /grant_type=refresh_token/); assert.match(String(calls[0][1].body), /refresh_token=RT/);
  assert.equal(calls[1][1].headers['Authorization'], 'Bearer NEW');
  assert.equal(JSON.parse(await e.SESSIONS.get('sess:S2')).refresh_token, 'RT2');
});
test('review: state gan voi trinh duyet (cookie oauth_state); callback tra sid cho app qua postMessage; /import nhan Authorization Bearer', async () => {
  const e = env();
  const st = await worker.fetch(req('/auth/start?origin=https://nguyenthinhang.github.io'), e);
  const sc = st.headers.get('set-cookie') || ''; assert.match(sc, /oauth_state=/); assert.match(sc, /HttpOnly/);
  const state = new URL(st.headers.get('location')).searchParams.get('state'), stateCookie = sc.split(';')[0];
  const fakeFetch = async (url) => { if (url === 'https://api.canva.com/rest/v1/oauth/token') return new Response(JSON.stringify({ access_token: 'AT', refresh_token: 'RT', expires_in: 14400 }), { status: 200 }); throw new Error('unexpected ' + url); };
  // khong co cookie state → tu choi (login CSRF)
  const bad = await worker.fetch(req('/auth/callback?code=C&state=' + state), e, { fetch: fakeFetch, sleep: async () => {} });
  assert.equal(bad.status, 400);
  const st2 = await worker.fetch(req('/auth/start?origin=https://nguyenthinhang.github.io'), e);
  const state2 = new URL(st2.headers.get('location')).searchParams.get('state'), cookie2 = (st2.headers.get('set-cookie') || '').split(';')[0];
  const ok = await worker.fetch(req('/auth/callback?code=C&state=' + state2, { headers: { cookie: cookie2 } }), e, { fetch: fakeFetch, sleep: async () => {} });
  assert.equal(ok.status, 200); const html = await ok.text();
  const m = html.match(/postMessage\(\{\s*lotusCanvaSid:\s*"([^"]+)"\s*\},\s*"([^"]+)"\)/); assert.ok(m, 'co postMessage sid'); assert.equal(m[2], 'https://nguyenthinhang.github.io');
  assert.match(ok.headers.get('set-cookie'), /oauth_state=;.*Max-Age=0/);
  const r = await worker.fetch(req('/me', { headers: { origin: 'https://nguyenthinhang.github.io', authorization: 'Bearer ' + m[1] } }), e, { fetch: fakeFetch, sleep: async () => {} });
  assert.equal(r.status, 200);
  const pre = await worker.fetch(req('/import', { method: 'OPTIONS', headers: { origin: 'https://nguyenthinhang.github.io' } }), e);
  assert.match(pre.headers.get('access-control-allow-headers'), /authorization/i);
  // origin khong duoc phep trong ?origin → dung origin cho phep dau tien
  const st3 = await worker.fetch(req('/auth/start?origin=https://evil.example'), e);
  assert.equal(st3.status, 302);
});
