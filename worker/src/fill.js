/* Lotus Bot — dien mau vao trang trong cua thiet ke Canva (Connect API, tai khoan co dinh).
   fillDesign(deps, token, {designId, file, title, tempFolderId}):
     1. liet ke trang (Get design pages, phan trang 200) → 2. tai thumbnail tung trang, isBlank → trang trong dau tien p
     3. nhap PPTX thanh thiet ke tam T (Import API) → 4. Merge modify_existing_design: insert_pages tu T sau p-1 (khong co p: chen cuoi)
     5. co p: liet ke lai, chi xoa trang p+1 khi tong trang = cu+1 VA trang p+1 van trong; khong dat → giu, kept_blank
     6. don T vao tempFolderId (loi bo qua). Khong bao gio dong vao trang co noi dung. */
import { isBlank } from './blank.js';

export const CANVA_API = 'https://api.canva.com/rest/v1';
const PPTX = 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
const POLL_MAX = 40, POLL_MS = 1500;

export class CanvaError extends Error {
  constructor(code, detail, status) { super(detail || code); this.code = code; this.detail = detail || code; this.status = status || 502; }
}
const auth = token => ({ 'Authorization': 'Bearer ' + token });
async function readJson(r) { try { return await r.json(); } catch (e) { return {}; } }
function mapError(r, j, what) {
  if (r.status === 403) return new CanvaError('share_required', 'Canva khong cho Lotus Bot vao thiet ke nay (' + (j.message || 'permission_denied') + ')', 403);
  if (r.status === 404) return new CanvaError('design_not_found', 'Khong tim thay thiet ke (' + (j.message || '404') + ')', 404);
  if (r.status === 402 || r.status === 429) return new CanvaError('canva_busy', 'Canva dang qua tai hoac het han muc (' + (j.code || r.status) + ')', 502);
  if (r.status === 400 && /page_not_found|document type|unsupported/i.test((j.code || '') + ' ' + (j.message || ''))) return new CanvaError('unsupported_design', 'Thiet ke nay khong phai loai trang co dinh (' + (j.message || j.code) + ')', 400);
  return new CanvaError('canva_failed', 'Canva ' + what + ': ' + (j.code || r.status) + ' ' + (j.message || ''), 502);
}

export async function listPages(deps, token, designId) {
  const out = [];
  for (let offset = 1; offset <= 500; offset += 200) {
    const r = await deps.fetch(`${CANVA_API}/designs/${designId}/pages?offset=${offset}&limit=200`, { headers: auth(token) });
    const j = await readJson(r);
    if (!r.ok) throw mapError(r, j, 'pages');
    const items = j.items || [];
    out.push(...items);
    if (items.length < 200) break;
  }
  return out;
}

/** Trang trong dau tien (so trang 1-based) hoac null. Thumbnail loi / khong giai ma duoc → coi la co noi dung. */
export async function firstBlank(deps, pages, from = 1) {
  const blank = deps.blank || isBlank;
  for (const p of pages) {
    if (p.page_number < from) continue;
    if (await pageBlank(deps, p, blank)) return p.page_number;
  }
  return null;
}
async function pageBlank(deps, p, blank) {
  const url = p && p.thumbnail && p.thumbnail.url;
  if (!url) return false;
  try { const r = await deps.fetch(url); if (!r.ok) return false; return !!blank(new Uint8Array(await r.arrayBuffer())); } catch (e) { return false; }
}

async function poll(deps, token, path, job, what) {
  for (let i = 0; i < POLL_MAX && job && job.status === 'in_progress'; i++) {
    await deps.sleep(POLL_MS);
    const r = await deps.fetch(`${CANVA_API}/${path}/${job.id}`, { headers: auth(token) });
    const j = await readJson(r); if (!r.ok) throw mapError(r, j, what); job = j.job;
  }
  if (!job || job.status !== 'success') throw new CanvaError('canva_failed', 'Canva ' + what + ' ' + (job ? job.status : '?') + ': ' + (job && job.error ? job.error.code + ' ' + job.error.message : 'qua thoi gian cho'), 502);
  return job;
}

export async function importPptx(deps, token, bytes, title) {
  const meta = JSON.stringify({ title_base64: btoa(unescape(encodeURIComponent(String(title || 'Lotus Studio').slice(0, 50)))), mime_type: PPTX });
  const r = await deps.fetch(CANVA_API + '/imports', { method: 'POST', headers: { ...auth(token), 'Content-Type': 'application/octet-stream', 'Import-Metadata': meta }, body: bytes });
  const j = await readJson(r); if (!r.ok) throw mapError(r, j, 'imports');
  const job = await poll(deps, token, 'imports', j.job, 'import');
  const d = (job.result && job.result.designs && job.result.designs[0]) || {};
  if (!d.id) throw new CanvaError('canva_failed', 'Canva import khong tra ve thiet ke', 502);
  return { design_id: d.id, title: d.title };
}

async function merge(deps, token, designId, op) {
  const body = JSON.stringify({ type: 'modify_existing_design', design_id: designId, operations: [op] });
  const r = await deps.fetch(CANVA_API + '/merges', { method: 'POST', headers: { ...auth(token), 'Content-Type': 'application/json' }, body });
  const j = await readJson(r); if (!r.ok) throw mapError(r, j, 'merges');
  const job = await poll(deps, token, 'merges', j.job, 'merge');
  return (job.result && job.result.design) || {};
}

export async function fillDesign(deps, token, { designId, file, title, tempFolderId }) {
  const pages = await listPages(deps, token, designId);
  const p = await firstBlank(deps, pages);
  const temp = await importPptx(deps, token, file, title);
  const insert = { type: 'insert_pages', source: { type: 'design', design_id: temp.design_id } };
  if (p != null) insert.after_page_number = p - 1;
  const design = await merge(deps, token, designId, insert);
  let kept_blank = false, page_number = p != null ? p : pages.length + 1;
  if (p != null) {
    // chi xoa trang trong cu (gio o vi tri p+1) khi so trang tang dung 1 va no van trong
    const after = await listPages(deps, token, designId);
    const victim = after.find(x => x.page_number === p + 1);
    const ok = after.length === pages.length + 1 && victim && await pageBlank(deps, victim, deps.blank || isBlank);
    if (ok) await merge(deps, token, designId, { type: 'delete_pages', page_numbers: [p + 1] });
    else kept_blank = true;
  }
  if (tempFolderId) await deps.fetch(CANVA_API + '/folders/move', { method: 'POST', headers: { ...auth(token), 'Content-Type': 'application/json' }, body: JSON.stringify({ to_folder_id: tempFolderId, item_id: temp.design_id }) }).catch(() => {});
  return { ok: true, design_id: designId, page_number, appended: p == null, kept_blank, title: design.title || '', edit_url: 'https://www.canva.com/design/' + designId + '/edit' };
}
