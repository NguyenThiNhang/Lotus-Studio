/* Lotus Canva Worker — cầu nối "Gửi vào Canva" cho Lotus Studio (Cloudflare Worker, không thư viện).
   /auth/start → Canva OAuth (PKCE) → /auth/callback lưu token vào KV theo cookie sid → POST /import nhận PPTX, gọi Canva Connect
   POST /v1/imports, chờ job xong, trả edit_url. Secrets: CANVA_CLIENT_ID, CANVA_CLIENT_SECRET. Vars: ALLOWED_ORIGIN (phân cách bằng dấu phẩy). KV: SESSIONS. */

const CANVA_AUTH = 'https://www.canva.com/api/oauth/authorize';
const CANVA_API = 'https://api.canva.com/rest/v1';
const SCOPES = 'design:content:write design:meta:read folder:write';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const COOKIE = 'sid';

export const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
export async function pkce() {
  const verifier = rand(64);   // 86 ký tự trong [A-Za-z0-9-_]
  const challenge = b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))));
  return { verifier, challenge };
}
export function parseCookies(h) {
  const out = {}; for (const part of String(h || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); } return out;
}
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const allowed = (env, origin) => !!origin && String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean).includes(origin.replace(/\/+$/, ''));
const cors = origin => ({ 'access-control-allow-origin': origin, 'access-control-allow-credentials': 'true', 'access-control-allow-methods': 'POST, GET, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'vary': 'Origin' });
const allowedList = env => String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const STATE_COOKIE = 'oauth_state';

async function tokenRequest(env, deps, form) {
  const r = await deps.fetch(CANVA_API + '/oauth/token', { method: 'POST', headers: { 'Authorization': 'Basic ' + btoa(env.CANVA_CLIENT_ID + ':' + env.CANVA_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() });
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw new Error('Canva token: ' + (j.code || r.status) + ' ' + (j.message || ''));
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 };
}
async function session(env, deps, sid) {
  if (!sid) return null;
  const raw = await env.SESSIONS.get('sess:' + sid); if (!raw) return null;
  let s = JSON.parse(raw);
  if (s.expires_at <= Date.now()) {
    s = { ...s, ...(await tokenRequest(env, deps, { grant_type: 'refresh_token', refresh_token: s.refresh_token })) };
    await env.SESSIONS.put('sess:' + sid, JSON.stringify(s), { expirationTtl: 60 * 60 * 24 * 30 });
  }
  return s;
}
async function importPptx(env, deps, s, bytes, title, folderId) {
  const meta = JSON.stringify({ title_base64: btoa(unescape(encodeURIComponent(title.slice(0, 50) || 'Lotus Studio'))), mime_type: PPTX });
  let r = await deps.fetch(CANVA_API + '/imports', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/octet-stream', 'Import-Metadata': meta }, body: bytes });
  let j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error('Canva imports: ' + (j.code || r.status) + ' ' + (j.message || ''));
  let job = j.job;
  for (let i = 0; i < 40 && job && job.status === 'in_progress'; i++) {
    await deps.sleep(1500);
    r = await deps.fetch(CANVA_API + '/imports/' + job.id, { headers: { 'Authorization': 'Bearer ' + s.access_token } });
    j = await r.json().catch(() => ({})); if (!r.ok) throw new Error('Canva job: ' + (j.code || r.status)); job = j.job;
  }
  if (!job || job.status !== 'success') throw new Error('Canva import ' + (job ? job.status : '?') + ': ' + (job && job.error ? job.error.code + ' ' + job.error.message : 'quá thời gian chờ'));
  const d = (job.result && job.result.designs && job.result.designs[0]) || {};
  if (folderId && d.id) await deps.fetch(CANVA_API + '/folders/move', { method: 'POST', headers: { 'Authorization': 'Bearer ' + s.access_token, 'Content-Type': 'application/json' }, body: JSON.stringify({ to_folder_id: folderId, item_id: d.id }) }).catch(() => {});
  return { design_id: d.id, edit_url: d.urls && d.urls.edit_url, view_url: d.urls && d.urls.view_url, title: d.title };
}

export default {
  async fetch(request, env, ctx) {
    const deps = ctx && typeof ctx.fetch === 'function' ? ctx : { fetch: (...a) => globalThis.fetch(...a), sleep: ms => new Promise(r => setTimeout(r, ms)) };
    const url = new URL(request.url), origin = request.headers.get('origin'), self = url.origin;
    if (!env.SESSIONS || !env.CANVA_CLIENT_ID || !env.CANVA_CLIENT_SECRET) return json({ error: 'worker_not_configured', detail: 'Thiếu KV SESSIONS hoặc secret CANVA_CLIENT_ID / CANVA_CLIENT_SECRET (xem worker/README.md)' }, 500);
    if (url.pathname === '/auth/start') {
      const { verifier, challenge } = await pkce(), state = rand(24);
      const want = (url.searchParams.get('origin') || '').replace(/\/+$/, ''), list = allowedList(env), appOrigin = list.includes(want) ? want : (list[0] || '');
      await env.SESSIONS.put('pkce:' + state, JSON.stringify({ verifier, appOrigin, t: Date.now() }), { expirationTtl: 600 });
      const q = new URLSearchParams({ code_challenge: challenge, code_challenge_method: 'S256', scope: SCOPES, response_type: 'code', client_id: env.CANVA_CLIENT_ID, state, redirect_uri: self + '/auth/callback' });
      // state còn được ghim vào trình duyệt này bằng cookie (chống login-CSRF: kẻ khác không thể ép trình duyệt này nhận phiên Canva của họ)
      return new Response(null, { status: 302, headers: { location: CANVA_AUTH + '?' + q, 'set-cookie': `${STATE_COOKIE}=${state}; Path=/auth; Max-Age=600; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (url.pathname === '/auth/callback') {
      const code = url.searchParams.get('code'), state = url.searchParams.get('state');
      const raw = state && await env.SESSIONS.get('pkce:' + state);
      const bound = parseCookies(request.headers.get('cookie'))[STATE_COOKIE] === state;
      if (!code || !raw || !bound) return new Response('Phiên đăng nhập không hợp lệ hoặc đã hết hạn. Đóng cửa sổ này và bấm Gửi vào Canva lại.', { status: 400, headers: { 'content-type': 'text/plain; charset=utf-8' } });
      await env.SESSIONS.delete('pkce:' + state);
      let tok; try { tok = await tokenRequest(env, deps, { grant_type: 'authorization_code', code, code_verifier: JSON.parse(raw).verifier, redirect_uri: self + '/auth/callback' }); }
      catch (e) { return new Response('Không lấy được token Canva: ' + e.message, { status: 502, headers: { 'content-type': 'text/plain; charset=utf-8' } }); }
      const appOrigin = JSON.parse(raw).appOrigin || allowedList(env)[0] || '';
      const sid = rand(32);
      await env.SESSIONS.put('sess:' + sid, JSON.stringify(tok), { expirationTtl: 60 * 60 * 24 * 30 });
      const html = `<!doctype html><meta charset="utf-8"><title>Lotus · Canva</title><body style="font:16px system-ui;padding:32px;text-align:center"><h2>Đã kết nối Canva ✓</h2><p>Cửa sổ này tự đóng; quay lại app và bấm <b>Gửi vào Canva</b> lần nữa.</p><script>try{if(window.opener)window.opener.postMessage({lotusCanvaSid:${JSON.stringify(sid)}},${JSON.stringify(appOrigin)});}catch(e){}setTimeout(()=>window.close(),1200)</script>`;
      const h = new Headers({ 'content-type': 'text/html; charset=utf-8' });
      h.append('set-cookie', `${COOKIE}=${sid}; Path=/; Max-Age=${60 * 60 * 24 * 30}; HttpOnly; Secure; SameSite=None`);   // dự phòng cho trình duyệt còn cho cookie bên thứ ba
      h.append('set-cookie', `${STATE_COOKIE}=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`);
      return new Response(html, { status: 200, headers: h });
    }
    // các route còn lại gọi từ app (cross-origin): chỉ cho origin đã khai
    if (!allowed(env, origin)) return json({ error: 'forbidden_origin' }, 403);
    const h = cors(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    const auth = request.headers.get('authorization') || '', m = /^Bearer\s+([A-Za-z0-9_-]{20,})$/.exec(auth);
    const sid = m ? m[1] : parseCookies(request.headers.get('cookie'))[COOKIE];
    if (url.pathname === '/logout') { if (sid) await env.SESSIONS.delete('sess:' + sid); return json({ ok: true }, 200, h); }
    let s; try { s = await session(env, deps, sid); } catch (e) { s = null; }
    if (!s) return json({ error: 'login', auth_url: self + '/auth/start' }, 401, h);
    if (url.pathname === '/me') return json({ ok: true }, 200, h);
    if (url.pathname === '/import' && request.method === 'POST') {
      let fd; try { fd = await request.formData(); } catch (e) { return json({ error: 'bad_form' }, 400, h); }
      const file = fd.get('file'), title = String(fd.get('title') || 'Lotus Studio'), folder = fd.get('folder_id');
      if (!file || typeof file.arrayBuffer !== 'function') return json({ error: 'no_file' }, 400, h);
      try { return json(await importPptx(env, deps, s, await file.arrayBuffer(), title, folder ? String(folder) : ''), 200, h); }
      catch (e) { return json({ error: 'canva_failed', detail: e.message }, 502, h); }
    }
    return json({ error: 'not_found' }, 404, h);
  },
};
