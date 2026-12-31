/* Lotus Bot — Worker Cloudflare cho Lotus Studio: dien mau vao trang trong cua thiet ke Canva ma sale dan link.
   Moi sale tu dang nhap Canva MOT LAN (quyet dinh 30/12/2026: tai khoan bot co dinh khong ghi duoc vao thiet ke cua nguoi khac,
   ke ca khi da bat chia se link). Luong: app mo popup /auth/start?origin=<app>&nonce=<N> → trang thai PKCE nam trong cookie ky HMAC
   (khong ghi KV, nen ai goi bua cung khong ton quota) → Canva → /auth/callback doi code lay token, luu KV sess:<sid> (30 ngay,
   refresh xoay), tra sid cho app bang postMessage toi dung origin VA ghi claim:<sha256(N)> (5 phut, mot lan) de app lay qua
   POST /auth/claim khi popup mat opener hay bi chan (mo tab moi van duoc). App goi /status, /fill, /logout voi
   Authorization: Bearer <sid>. Secrets: CANVA_CLIENT_ID, CANVA_CLIENT_SECRET, LOTUS_ADMIN_CODE (tuy chon). Vars: ALLOWED_ORIGIN (phan cach dau phay),
   BLOCKED_DESIGNS (id mau goc, khong dien), RATE_LIMIT (/IP/gio, mac dinh 30), MAX_SCAN (trang quet toi da, 40). KV: SESSIONS.
   PHIEN CHUNG CUA XUONG (31/12/2026): quan tri dang nhap tai khoan Canva cua xuong roi POST /auth/share (Bearer sid rieng + header
   x-lotus-admin = LOTUS_ADMIN_CODE) → Worker chep phien sang sess:shared. Tu do /fill KHONG can sid: sale chi dan link file ma tai khoan
   xuong da tao va chia se "ai co link cung sua duoc" (API lam viec nhan danh chu file nen luon vao duoc). Co sid rieng thi thu rieng
   truoc, bi 403/404 tren thiet ke thi thu lai bang phien chung. /auth/unshare xoa phien chung. /logout rieng khong dong phien chung. */
import { CANVA_API, CanvaError, fillDesign } from './fill.js';
import { parseDesignId } from './blank.js';

const CANVA_AUTH = 'https://www.canva.com/api/oauth/authorize';
const SCOPES = 'design:content:read design:content:write design:meta:read';
const STATE_COOKIE = 'oauth_state', SESSION_TTL = 60 * 60 * 24 * 30, CLAIM_TTL = 300, STATE_TTL = 600;
const ID_RE = /^[A-Za-z0-9_-]{20,}$/;

export const b64url = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rand = n => b64url(crypto.getRandomValues(new Uint8Array(n)));
const enc = s => new TextEncoder().encode(s);
export const sha256 = async s => b64url(new Uint8Array(await crypto.subtle.digest('SHA-256', enc(s))));
export async function pkce() {
  const verifier = rand(64);   // 86 ky tu trong [A-Za-z0-9-_]
  return { verifier, challenge: await sha256(verifier) };
}
export function parseCookies(h) {
  const out = {}; for (const part of String(h || '').split(';')) { const i = part.indexOf('='); if (i > 0) out[part.slice(0, i).trim()] = part.slice(i + 1).trim(); } return out;
}
async function hmac(env, data) {
  const k = await crypto.subtle.importKey('raw', enc('lotus-bot-state:' + env.CANVA_CLIENT_SECRET), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return b64url(new Uint8Array(await crypto.subtle.sign('HMAC', k, enc(data))));
}
const timingSafeEqual = (a, b) => { a = String(a || ''); b = String(b || ''); if (a.length !== b.length) return false; let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i); return d === 0; };
/** Trang thai dang nhap nam trong cookie HttpOnly, ky HMAC bang client secret: state.verifier.origin.nonceHash.exp.sig (khong ghi KV). */
export async function sealState(env, s) {
  const body = [s.state, s.verifier, b64url(enc(s.appOrigin || '')), s.nonceHash || '', String(s.exp)].join('.');
  return body + '.' + await hmac(env, body);
}
export async function openState(env, cookie) {
  const parts = String(cookie || '').split('.'); if (parts.length !== 6) return null;
  const body = parts.slice(0, 5).join('.'); if (!timingSafeEqual(parts[5], await hmac(env, body))) return null;
  const [state, verifier, origin, nonceHash, exp] = parts; if (Number(exp) < Date.now()) return null;
  let appOrigin = ''; try { appOrigin = new TextDecoder().decode(Uint8Array.from(atob(origin.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))); } catch (e) { return null; }
  return { state, verifier, appOrigin, nonceHash };
}
const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json; charset=utf-8', ...headers } });
const page = (html, status = 200, extra = {}) => new Response(html, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', 'set-cookie': `${STATE_COOKIE}=; Path=/auth; Max-Age=0; HttpOnly; Secure; SameSite=Lax`, ...extra } });
const allowedList = env => String(env.ALLOWED_ORIGIN || '').split(',').map(s => s.trim().replace(/\/+$/, '')).filter(Boolean);
const allowed = (env, origin) => !!origin && allowedList(env).includes(origin.replace(/\/+$/, ''));
const cors = origin => ({ 'access-control-allow-origin': origin, 'access-control-allow-methods': 'POST, GET, OPTIONS', 'access-control-allow-headers': 'content-type, authorization', 'vary': 'Origin' });
const shell = (title, body) => `<!doctype html><meta charset="utf-8"><title>Lotus Bot</title><body style="font:16px system-ui;padding:32px;text-align:center;background:#FDFAF0;color:#011E46"><h2>${title}</h2><p>${body}</p>`;

async function tokenRequest(env, deps, form) {
  let r; try { r = await deps.fetch(CANVA_API + '/oauth/token', { method: 'POST', headers: { 'Authorization': 'Basic ' + btoa(env.CANVA_CLIENT_ID + ':' + env.CANVA_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form).toString() }); }
  catch (e) { throw Object.assign(new Error('Canva token: ' + e.message), { status: 0 }); }
  const j = await r.json().catch(() => ({}));
  if (!r.ok || !j.access_token) throw Object.assign(new Error('Canva token: ' + (j.code || r.status) + ' ' + (j.message || '')), { status: r.status, code: j.code || '' });
  return { access_token: j.access_token, refresh_token: j.refresh_token, expires_at: Date.now() + (Number(j.expires_in) || 3600) * 1000 - 60000 };
}
/** Phien Canva cua MOT sale (sess:<sid>): tu refresh khi het han hoac con duoi minTtl ms (refresh token xoay, luu lai, gia han 30 ngay).
    Refresh loi → doc lai KV sau mot nhip: worker khac co the vua refresh xong (tranh dua). Van loi: Canva tu choi refresh token
    (400/401, invalid_grant) → phien chet, tra null; con lai (mang, 5xx, 429) → nem loi code canva_busy, KHONG dang xuat sale. */
export const SHARED = 'shared';   // phien chung cua xuong: sess:shared (khong bao gio tu Bearer: Bearer doi >= 20 ky tu)
export async function userSession(env, deps, sid, { minTtl = 0 } = {}) {
  if (!sid || (sid !== SHARED && !ID_RE.test(sid))) return null;
  const key = 'sess:' + sid;
  const read = async () => { const raw = await env.SESSIONS.get(key); if (!raw) return null; try { return JSON.parse(raw); } catch (e) { return null; } };
  let s = await read(); if (!s) return null;
  if (s.expires_at <= Date.now() + minTtl) {
    try { s = { ...s, ...(await tokenRequest(env, deps, { grant_type: 'refresh_token', refresh_token: s.refresh_token })) }; }
    catch (e) {
      if (deps.sleep) await deps.sleep(300);
      const again = await read(); if (again && again.access_token !== s.access_token && again.expires_at > Date.now()) return again;
      if (e.status === 400 || e.status === 401) { await env.SESSIONS.delete(key); return null; }
      throw Object.assign(new Error(e.message), { code: 'canva_busy' });
    }
    await env.SESSIONS.put(key, JSON.stringify(s), { expirationTtl: SESSION_TTL });
  }
  return s;
}
const listVar = v => String(v || '').split(',').map(x => x.trim()).filter(Boolean);
/** Gioi han so lan /fill moi IP moi gio (KV, dem mem): chong lam dung. */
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
    if (!env.SESSIONS || !env.CANVA_CLIENT_ID || !env.CANVA_CLIENT_SECRET) return json({ error: 'worker_not_configured', detail: 'Thieu KV SESSIONS hoac secret CANVA_CLIENT_ID / CANVA_CLIENT_SECRET (xem worker/README.md)' }, 500);

    if (url.pathname === '/auth/start') {
      // origin cua app de postMessage sid ve dung noi: phai nam trong ALLOWED_ORIGIN (la → 400, khong bao gio gui sid toi origin la)
      const want = (url.searchParams.get('origin') || '').replace(/\/+$/, ''), list = allowedList(env);
      if (want && !list.includes(want)) return page(shell('Không mở được từ địa chỉ này', 'Mở Lotus Studio ở đúng địa chỉ đã đăng ký (' + list.join(', ') + ') rồi bấm "Đăng nhập Canva" lại.'), 400);
      const nonce = url.searchParams.get('nonce') || '';
      const { verifier, challenge } = await pkce(), state = rand(24);
      const cookie = await sealState(env, { state, verifier, appOrigin: want || list[0] || '', nonceHash: ID_RE.test(nonce) ? await sha256(nonce) : '', exp: Date.now() + STATE_TTL * 1000 });
      const q = new URLSearchParams({ code_challenge: challenge, code_challenge_method: 'S256', scope: SCOPES, response_type: 'code', client_id: env.CANVA_CLIENT_ID, state, redirect_uri: self + '/auth/callback' });
      return new Response(null, { status: 302, headers: { location: CANVA_AUTH + '?' + q, 'cache-control': 'no-store', 'set-cookie': `${STATE_COOKIE}=${cookie}; Path=/auth; Max-Age=${STATE_TTL}; HttpOnly; Secure; SameSite=Lax` } });
    }
    if (url.pathname === '/auth/callback') {
      if (url.searchParams.get('error')) return page(shell('Chưa đăng nhập', 'Bạn đã huỷ ở Canva. Đóng cửa sổ này, muốn thử lại thì bấm "Đăng nhập Canva" trong app.') + '<script>setTimeout(function(){window.close()},1500);</script>');
      const code = url.searchParams.get('code'), state = url.searchParams.get('state');
      const st = await openState(env, parseCookies(request.headers.get('cookie'))[STATE_COOKIE]);
      if (!code || !state || !st || !timingSafeEqual(st.state, state)) return page(shell('Phiên đăng nhập không hợp lệ hoặc đã hết hạn', 'Đóng cửa sổ này, quay lại app và bấm "Đăng nhập Canva" lại.'), 400);
      let tok; try { tok = await tokenRequest(env, deps, { grant_type: 'authorization_code', code, code_verifier: st.verifier, redirect_uri: self + '/auth/callback' }); }
      catch (e) { return page(shell('Không lấy được token Canva', e.message + '. Đóng cửa sổ này và thử lại sau.'), 502); }
      const sid = rand(32);
      await env.SESSIONS.put('sess:' + sid, JSON.stringify(tok), { expirationTtl: SESSION_TTL });
      if (st.nonceHash) await env.SESSIONS.put('claim:' + st.nonceHash, sid, { expirationTtl: CLAIM_TTL });   // app lay bang POST /auth/claim (khi popup mat opener)
      // sid ve app qua postMessage toi DUNG origin da khai; cua so tu dong. Khong in sid ra man hinh.
      const html = shell('🪷 Đã đăng nhập Canva', 'Cửa sổ này tự đóng; Lotus Bot điền tiếp ngay. Nếu không tự đóng, đóng tay rồi quay lại app.') +
        `<script>try{if(window.opener)window.opener.postMessage(${JSON.stringify({ lotusBotSid: sid })},${JSON.stringify(st.appOrigin)});}catch(e){}setTimeout(function(){window.close()},800);</script>`;
      return page(html);
    }

    // cac route goi tu app (cross-origin): chi cho origin da khai, kiem tra TRUOC khi dong den phien
    if (!allowed(env, origin)) return json({ error: 'forbidden_origin' }, 403);
    const h = cors(origin);
    if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: h });
    if (url.pathname === '/auth/claim' && request.method === 'POST') {
      let nonce = ''; try { nonce = String((await request.json()).nonce || ''); } catch (e) {}
      if (!ID_RE.test(nonce)) return json({ error: 'bad_nonce' }, 400, h);
      const key = 'claim:' + await sha256(nonce), sid = await env.SESSIONS.get(key);
      if (!sid) return json({ ready: false }, 200, h);
      await env.SESSIONS.delete(key);
      return json({ ready: true, sid }, 200, { ...h, 'cache-control': 'no-store' });
    }
    const bm = /^Bearer\s+([A-Za-z0-9_-]{20,})$/.exec(request.headers.get('authorization') || ''), sid = bm ? bm[1] : '', authUrl = self + '/auth/start';
    if (url.pathname === '/logout' && request.method === 'POST') {
      if (sid) {
        const raw = await env.SESSIONS.get('sess:' + sid); await env.SESSIONS.delete('sess:' + sid);
        let tok = null; try { tok = raw && JSON.parse(raw).refresh_token; } catch (e) {}
        if (tok) await deps.fetch(CANVA_API + '/oauth/revoke', { method: 'POST', headers: { 'Authorization': 'Basic ' + btoa(env.CANVA_CLIENT_ID + ':' + env.CANVA_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ token: tok }).toString() }).catch(() => {});
      }
      return json({ ok: true }, 200, h);
    }
    if (url.pathname === '/status') {
      let s = null, busy = false, sh = null; try { s = await userSession(env, deps, sid); } catch (e) { busy = true; }
      try { sh = await userSession(env, deps, SHARED); } catch (e) { sh = { busy: true }; }
      const own = !!(s || busy);
      return json(own || sh ? { ready: true, shared: !!sh, own } : { ready: false, auth_url: authUrl }, 200, h);
    }
    if ((url.pathname === '/auth/share' || url.pathname === '/auth/unshare') && request.method === 'POST') {
      // quan tri: chep phien rieng (tai khoan Canva cua xuong) thanh phien chung; ma quan tri la secret LOTUS_ADMIN_CODE
      if (!env.LOTUS_ADMIN_CODE) return json({ error: 'share_not_configured', detail: 'Worker chua dat LOTUS_ADMIN_CODE (wrangler secret put LOTUS_ADMIN_CODE)' }, 503, h);
      if (!timingSafeEqual(request.headers.get('x-lotus-admin'), env.LOTUS_ADMIN_CODE)) return json({ error: 'bad_admin_code', detail: 'Ma quan tri sai' }, 403, h);
      if (url.pathname === '/auth/unshare') { await env.SESSIONS.delete('sess:' + SHARED); return json({ ok: true, shared: false }, 200, h); }
      let s = null; try { s = await userSession(env, deps, sid); } catch (e) { return json({ error: 'canva_busy', detail: e.message }, 503, h); }
      if (!s) return json({ error: 'login', detail: 'Dang nhap tai khoan Canva cua xuong trong app truoc, roi moi chia se', auth_url: authUrl }, 401, h);
      await env.SESSIONS.put('sess:' + SHARED, JSON.stringify(s), { expirationTtl: SESSION_TTL });
      return json({ ok: true, shared: true }, 200, h);
    }
    if (url.pathname === '/fill' && request.method === 'POST') {
      if (await rateLimited(env, request)) return json({ error: 'too_many', detail: 'Nhieu yeu cau qua trong mot gio, thu lai sau' }, 429, h);
      // phien rieng (neu co sid) roi phien chung cua xuong; mot lan dien co the mat vai phut: lam moi truoc neu sap het han
      const cands = [];
      let busy = null;
      try { const s = await userSession(env, deps, sid, { minTtl: 10 * 60e3 }); if (s) cands.push(['own', s]); } catch (e) { busy = e; }
      try { const s = await userSession(env, deps, SHARED, { minTtl: 10 * 60e3 }); if (s) cands.push([SHARED, s]); } catch (e) { busy = busy || e; }
      if (!cands.length && busy) return json({ error: 'canva_busy', detail: 'Canva chua lam moi duoc phien, thu lai sau: ' + busy.message }, 503, h);
      if (!cands.length) return json({ error: 'login', detail: 'Ban chua dang nhap Canva trong app (hoac phien da het han) va xuong chua mo phien chung', auth_url: authUrl }, 401, h);
      let fd; try { fd = await request.formData(); } catch (e) { return json({ error: 'bad_form', detail: 'Form khong hop le' }, 400, h); }
      const file = fd.get('file'), title = String(fd.get('title') || 'Lotus Studio'), designId = parseDesignId(String(fd.get('design_url') || ''));
      if (!file || typeof file.arrayBuffer !== 'function') return json({ error: 'no_file', detail: 'Thieu file PPTX' }, 400, h);
      if (!designId) return json({ error: 'bad_link', detail: 'Link khong phai link thiet ke Canva' }, 400, h);
      if (listVar(env.BLOCKED_DESIGNS).includes(designId)) return json({ error: 'design_blocked', detail: 'Thiet ke nay la mau goc cua Lotus, Lotus Bot khong dien vao' }, 403, h);
      const buf = await file.arrayBuffer();
      for (let i = 0; i < cands.length; i++) {
        const [via, s] = cands[i];
        try { return json({ ...(await fillDesign(deps, s.access_token, { designId, file: buf, title, tempFolderId: '', maxScan: Number(env.MAX_SCAN) || undefined })), via }, 200, h); }
        catch (e) {
          // thiet ke khong thuoc tai khoan nay → thu tai khoan tiep theo (phien chung); loi khac tra ngay
          if (e instanceof CanvaError && (e.code === 'share_required' || e.code === 'design_not_found') && i < cands.length - 1) continue;
          if (e instanceof CanvaError) return json({ error: e.code, detail: e.detail, via }, e.status, h);
          return json({ error: 'canva_failed', detail: e.message, via }, 502, h);
        }
      }
    }
    return json({ error: 'not_found' }, 404, h);
  },
};
