/* Lotus Bot — Worker Cloudflare cho Lotus Studio: dien mau vao trang trong cua thiet ke Canva ma sale dan link.
   Chay bang MOT phien Canva co dinh (quan tri dang nhap mot lan): /auth/start?key=<ADMIN_KEY> → Canva OAuth (PKCE) →
   /auth/callback luu KV bot:session. App goi GET /status va POST /fill (multipart file, title, design_url).
   Secrets: CANVA_CLIENT_ID, CANVA_CLIENT_SECRET, ADMIN_KEY. Vars: ALLOWED_ORIGIN (phan cach dau phay), TEMP_FOLDER_ID, BLOCKED_DESIGNS (id mau goc, khong dien), RATE_LIMIT (/IP/gio, mac dinh 30), MAX_SCAN (trang quet toi da, 40). KV: SESSIONS. */
import { CANVA_API, CanvaError, fillDesign } from './fill.js';
import { parseDesignId } from './blank.js';

const CANVA_AUTH = 'https://www.canva.com/api/oauth/authorize';
const SCOPES = 'design:content:read design:content:write design:meta:read folder:write';
const SESSION_KEY = 'bot:session', STATE_COOKIE = 'oauth_state';

export const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
export async function pkce() {
  const verifier = rand(64);   // 86 ky tu trong [A-Za-z0-9-_]
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  return { verifier, challenge };
}
export function parseCookies(h) {
  const out = {}; for (const part of String(h || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); } return out;
}
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const text = (s, status = 200) => new Response(s, { status, headers: { 'content-type': 'text/plain; charset=utf-8' } });
const allowedList = env => String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const allowed = (env, origin) => !!origin && allowedList(env).includes(origin.replace(/\/+$/, ''));
const cors = origin => ({ 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET, OPTIONS', 'access-control-allow-headers': 'content-type', 'vary': 'Origin' });
const timingSafeEqual = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };

async function tokenRequest(env, deps, form) {
  const r = await deps.fetch(CANVA_API + '/oauth/token', { method: 'POST', headers: { 'Authorization': 'Basic ' + btoa(env.CANVA_CLIENT_ID + ':' + env.CANVA_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('Canva token: ' + (j.code || r.status) + ' ' + (j.message || ''));
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 };
}
/** Phien Canva co dinh cua Lotus Bot: tu refresh khi het han hoac con duoi minTtl ms (refresh token xoay, luu lai).
    Refresh loi → doc lai KV: worker khac co the vua refresh xong (tranh dua); van khong co → null. */
export async function botSession(env, deps, { minTtl = 0 } = {}) {
  const read = async () => { const raw = await env.SESSIONS.get(SESSION_KEY); if (!raw) return null; try { return JSON.parse(raw); } catch (e) { return null; } };
  let s = await read(); if (!s) return null;
  if (s.expires_at <= Date.now() + minTtl) {
    try { s = { ...s, ...(await tokenRequest(env, deps, { grant_type: 'refresh_token', refresh_token: s.refresh_token })) }; }
    catch (e) { const again = await read(); return again && again.access_token !== s.access_token && again.expires_at > Date.now() ? again : null; }
    await env.SESSIONS.put(SESSION_KEY, JSON.stringify(s));
  }
  return s;
}
const listVar = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
/** Gioi han so lan /fill moi IP moi gio (KV, dem mem): chong lam dung URL Worker (khong co dang nhap phia sale). */
async function rateLimited(env, request) {
  const limit = Number(env.RATE_LIMIT || 30); if (!(limit > 0)) return false;
  const ip = request.headers.get('cf-connecting-ip') || 'unknown', key = 'rl:' + ip + ':' + Math.floor(Date.now() / 3600e3);
  const n = Number(await env.SESSIONS.get(key) || 0) + 1;
  await env.SESSIONS.put(key, String(n), { expirationTtl: 3600 });
  return n > limit;
}

export default {
  async fetch(request, env, ctx) {
    const deps = ctx && typeof ctx.fetch === 'function' ? ctx : { fetch: (...a) => globalThis.fetch(...a), sleep: ms => new Promise(r => setTimeout(r, ms)) };
    const url = new URL(request.url), origin = request.headers.get('origin'), self = url.origin;
    if (!env.SESSIONS || !env.CANVA_CLIENT_ID || !env.CANVA_CLIENT_SECRET || !env.ADMIN_KEY) return json({ error: 'worker_not_configured', detail: 'Thieu KV SESSIONS hoac secret CANVA_CLIENT_ID / CANVA_CLIENT_SECRET / ADMIN_KEY (xem worker/README.md)' }, 500);

    if (url.pathname === '/auth/start') {
      if (!timingSafeEqual(url.searchParams.get('key'), env.ADMIN_KEY)) return text('Chi quan tri Lotus Bot moi dang nhap duoc (thieu hoac sai key).', 403);
      const { verifier, challenge } = await pkce(), state = rand(24);
      await env.SESSIONS.put('pkce:' + state, JSON.stringify({ verifier, t: Date.now() }), { expirationTtl: 600 });
      const q = new URLSearchParams({ code_challenge: challenge, code_challenge_method: 'S256', scope: SCOPES, response_type: 'code', client_id: env.CANVA_CLIENT_ID, state, redirect_uri: self + '/auth/callback' });
      return new Response(null, { status: 302, headers: { location: CANVA_AUTH + '?' + q, 'set-cookie': `${STATE_COOKIE}=${state}; Path=/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (url.pathname === '/auth/callback') {
      const code = url.searchParams.get('code'), state = url.searchParams.get('state');
      const raw = state && await env.SESSIONS.get('pkce:' + state);
      const bound = parseCookies(request.headers.get('cookie'))[STATE_COOKIE] === state;
      if (!code || !raw || !bound) return text('Phien dang nhap khong hop le hoac da het han. Mo lai /auth/start?key=... de dang nhap.', 400);
      await env.SESSIONS.delete('pkce:' + state);
      let tok; try { tok = await tokenRequest(env, deps, { grant_type: 'authorization_code', code, code_verifier: JSON.parse(raw).verifier, redirect_uri: self + '/auth/callback' }); }
      catch (e) { return text('Khong lay duoc token Canva: ' + e.message, 502); }
      await env.SESSIONS.put(SESSION_KEY, JSON.stringify(tok));
      const html = `<!doctype html><meta charset="utf-8"><title>Lotus Bot</title><body style="font:16px system-ui;padding:32px;text-align:center;background:#FDFAF0;color:#011E46"><h2>🪷 Lotus Bot đã đăng nhập Canva</h2><p>Từ giờ sale chỉ cần dán link thiết kế đã bật chia sẻ "có thể chỉnh sửa". Đóng cửa sổ này được rồi.</p>`;
      return new Response(html, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'set-cookie': `${STATE_COOKIE}=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax` } });
    }

    // cac route goi tu app (cross-origin): chi cho origin da khai
    if (!allowed(env, origin)) return json({ error: 'forbidden_origin' }, 403);
    const h = cors(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (url.pathname === '/status') return json({ ready: !!(await botSession(env, deps)) }, 200, h);
    if (url.pathname === '/fill' && request.method === 'POST') {
      if (await rateLimited(env, request)) return json({ error: 'too_many', detail: 'Nhieu yeu cau qua trong mot gio, thu lai sau' }, 429, h);
      const s = await botSession(env, deps, { minTtl: 10 * 60e3 });   // mot lan dien co the mat vai phut: lam moi truoc neu sap het han
      if (!s) return json({ error: 'bot_not_ready', detail: 'Lotus Bot chua duoc quan tri dang nhap Canva' }, 503, h);
      let fd; try { fd = await request.formData(); } catch (e) { return json({ error: 'bad_form', detail: 'Form khong hop le' }, 400, h); }
      const file = fd.get('file'), title = String(fd.get('title') || 'Lotus Studio'), designId = parseDesignId(String(fd.get('design_url') || ''));
      if (!file || typeof file.arrayBuffer !== 'function') return json({ error: 'no_file', detail: 'Thieu file PPTX' }, 400, h);
      if (!designId) return json({ error: 'bad_link', detail: 'Link khong phai link thiet ke Canva' }, 400, h);
      if (listVar(env.BLOCKED_DESIGNS).includes(designId)) return json({ error: 'design_blocked', detail: 'Thiet ke nay la mau goc cua Lotus, Lotus Bot khong dien vao' }, 403, h);
      try { return json(await fillDesign(deps, s.access_token, { designId, file: await file.arrayBuffer(), title, tempFolderId: env.TEMP_FOLDER_ID || '', maxScan: Number(env.MAX_SCAN) || undefined }), 200, h); }
      catch (e) {
        if (e instanceof CanvaError) return json({ error: e.code, detail: e.detail }, e.status, h);
        return json({ error: 'canva_failed', detail: e.message }, 502, h);
      }
    }
    return json({ error: 'not_found' }, 404, h);
  },
};
