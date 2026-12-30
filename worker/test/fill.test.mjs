import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fillDesign, CanvaError } from '../src/fill.js';

const API = 'https://api.canva.com/rest/v1';
const J = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json' } });
const page = (n, blank) => ({ id: 'p' + n, page_number: n, thumbnail: { url: 'https://thumb/' + n + '/' + (blank ? 'BLANK' : 'CONTENT') } });
const blank = bytes => new TextDecoder().decode(bytes) === 'BLANK';

/** Fake Canva: pages la mang [blank?] co the thay doi (insert/delete), ghi lai moi loi goi. */
function canva(blanks, opts = {}) {
  const calls = [], st = { pages: blanks.map((b, i) => page(i + 1, b)), merges: 0 };
  const renumber = () => st.pages.forEach((p, i) => { p.page_number = i + 1; });
  const fetch = async (url, init = {}) => {
    calls.push([url, init]);
    const u = new URL(url);
    if (u.hostname === 'thumb') { const kind = u.pathname.split('/')[2]; if (opts.thumbFail && u.pathname.startsWith('/' + opts.thumbFail + '/')) return new Response('nope', { status: 403 }); return new Response(kind); }
    if (u.pathname === '/rest/v1/designs/DAHcWtjYV7E/pages') {
      if (opts.pages403) return J({ code: 'permission_denied' }, 403);
      const off = Number(u.searchParams.get('offset') || 1), lim = Number(u.searchParams.get('limit') || 50);
      if (off > st.pages.length) return J({ code: 'offset_too_large', message: 'offset too large' }, 400);
      return J({ items: st.pages.slice(off - 1, off - 1 + lim) });
    }
    if (u.pathname === '/rest/v1/imports') return J({ job: { id: 'I1', status: 'success', result: { designs: [{ id: 'DTEMP00001', title: 'tmp', urls: { edit_url: 'e' } }] } } });
    if (u.pathname === '/rest/v1/merges' && init.method === 'POST') {
      const b = JSON.parse(init.body); st.merges++;
      for (const op of b.operations) {
        if (op.type === 'insert_pages') { const at = op.after_page_number == null ? st.pages.length : op.after_page_number; if (!opts.insertNoop) st.pages.splice(at, 0, { id: 'new', page_number: 0, thumbnail: { url: 'https://thumb/new/CONTENT' } }); }
        if (op.type === 'delete_pages') { for (const n of [...op.page_numbers].sort((a, b) => b - a)) st.pages.splice(n - 1, 1); }
      }
      renumber();
      return J({ job: { id: 'M' + st.merges, status: 'in_progress' } });
    }
    if (u.pathname.startsWith('/rest/v1/merges/M')) return J({ job: { id: u.pathname.split('/').pop(), status: 'success', result: { design: { id: 'DAHcWtjYV7E', title: 'Bai dang thang 1', page_count: opts.reportCount != null ? opts.reportCount : st.pages.length } } } });
    if (u.pathname === '/rest/v1/folders/move') return new Response(null, { status: 204 });
    throw new Error('unexpected ' + url);
  };
  return { calls, st, deps: { fetch, sleep: async () => {}, blank } };
}
const ops = c => c.calls.filter(([u, i]) => u === API + '/merges' && i.method === 'POST').map(([, i]) => JSON.parse(i.body).operations[0]);
const args = { designId: 'DAHcWtjYV7E', file: new Uint8Array([80, 75]), title: 'Lotus_UK_c17' };

test('trang 3 trong → nhap PPTX, chen sau trang 2, KHONG xoa gi (thumbnail khong chung minh duoc trang trong) → page_number 3, kept_blank', async () => {
  const c = canva([false, false, true, false]);
  const r = await fillDesign(c.deps, 'AT', args);
  assert.deepEqual({ ...r }, { ok: true, design_id: 'DAHcWtjYV7E', page_number: 3, appended: false, kept_blank: true, title: 'Bai dang thang 1', page_count: 5 });
  const o = ops(c); assert.equal(o.length, 1);
  assert.deepEqual(o[0], { type: 'insert_pages', source: { type: 'design', design_id: 'DTEMP00001' }, after_page_number: 2 });
  const mergeBody = JSON.parse(c.calls.find(([u, i]) => u === API + '/merges' && i.method === 'POST')[1].body);
  assert.equal(mergeBody.type, 'modify_existing_design'); assert.equal(mergeBody.design_id, 'DAHcWtjYV7E');
  assert.equal(c.st.pages.length, 5); assert.equal(c.st.pages[2].id, 'new'); assert.equal(c.st.pages[3].id, 'p3');
  const imp = c.calls.find(([u]) => u === API + '/imports')[1]; assert.equal(imp.headers['Authorization'], 'Bearer AT');
  const thumbs = c.calls.filter(([u]) => u.startsWith('https://thumb/'));
  assert.deepEqual(thumbs.map(([u]) => u.split('/')[3]), ['1', '2', '3']);   // chi tai toi trang trong dau tien
  assert.ok(thumbs.every(([, i]) => i && i.signal), 'tai thumbnail co timeout (AbortSignal)');
  assert.equal(c.calls.filter(([u]) => u.startsWith(API + '/designs/DAHcWtjYV7E/pages')).length, 1, 'khong liet ke lai sau khi chen');
});
test('khong trang nao trong → chen cuoi (khong after_page_number), appended, page_number = n+1', async () => {
  const c = canva([false, false]);
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.appended, true); assert.equal(r.page_number, 3); assert.equal(r.kept_blank, false); assert.equal(r.page_count, 3);
  const o = ops(c); assert.equal(o.length, 1); assert.equal(o[0].type, 'insert_pages'); assert.equal('after_page_number' in o[0], false);
});
test('merge bao thanh cong nhung page_count khong tang dung 1 → loi insert_unverified (khong bao "da dien")', async () => {
  const c = canva([true, false], { reportCount: 2 });
  await assert.rejects(fillDesign(c.deps, 'AT', args), e => e instanceof CanvaError && e.code === 'insert_unverified');
});
test('thumbnail loi (403) → trang do coi la co noi dung, tiep trang sau', async () => {
  const c = canva([true, true], { thumbFail: '1' });
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.page_number, 2); assert.equal(r.appended, false);
});
test('pages 403 → share_required; 403 o /imports → canva_failed (khong doi sang share_required)', async () => {
  const c = canva([false], { pages403: true });
  await assert.rejects(fillDesign(c.deps, 'AT', args), e => e instanceof CanvaError && e.code === 'share_required');
  const c2 = canva([true]); const f = c2.deps.fetch;
  c2.deps.fetch = async (url, init) => (url === API + '/imports' ? J({ code: 'permission_denied', message: 'scope' }, 403) : f(url, init));
  await assert.rejects(fillDesign(c2.deps, 'AT', args), e => e instanceof CanvaError && e.code === 'canva_failed');
});
test('phan trang: dung 200 trang → offset 201 tra 400 offset_too_large = het danh sach, khong loi; 250 trang goi 2 lan', async () => {
  const exact = canva(Array.from({ length: 200 }, () => false));
  const r = await fillDesign(exact.deps, 'AT', args); assert.equal(r.appended, true); assert.equal(r.page_number, 201);
  const big = canva(Array.from({ length: 250 }, (_, i) => i === 249));
  const r2 = await fillDesign(big.deps, 'AT', { ...args, maxScan: 300 }); assert.equal(r2.page_number, 250);
  const lists = big.calls.filter(([u]) => u.startsWith(API + '/designs/DAHcWtjYV7E/pages')).map(([u]) => new URL(u).searchParams.get('offset'));
  assert.deepEqual(lists, ['1', '201']);
});
test('maxScan: qua so trang quet toi da ma chua thay trang trong → chen cuoi, khong tai them thumbnail', async () => {
  const c = canva(Array.from({ length: 60 }, (_, i) => i === 55));
  const r = await fillDesign(c.deps, 'AT', { ...args, maxScan: 40 });
  assert.equal(r.appended, true); assert.equal(r.page_number, 61);
  assert.equal(c.calls.filter(([u]) => u.startsWith('https://thumb/')).length, 40);
});
test('tempFolderId → don thiet ke tam vao thu muc; loi don bo qua', async () => {
  const c = canva([true]);
  const r = await fillDesign(c.deps, 'AT', { ...args, tempFolderId: 'FOLD' });
  assert.equal(r.ok, true);
  const mv = c.calls.find(([u]) => u === API + '/folders/move'); assert.ok(mv); assert.deepEqual(JSON.parse(mv[1].body), { to_folder_id: 'FOLD', item_id: 'DTEMP00001' });
});
