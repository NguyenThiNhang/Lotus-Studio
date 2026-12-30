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
    if (u.pathname.startsWith('/rest/v1/merges/M')) return J({ job: { id: u.pathname.split('/').pop(), status: 'success', result: { design: { id: 'DAHcWtjYV7E', title: 'Bai dang thang 1', page_count: st.pages.length } } } });
    if (u.pathname === '/rest/v1/folders/move') return new Response(null, { status: 204 });
    throw new Error('unexpected ' + url);
  };
  return { calls, st, deps: { fetch, sleep: async () => {}, blank } };
}
const ops = c => c.calls.filter(([u, i]) => u === API + '/merges' && i.method === 'POST').map(([, i]) => JSON.parse(i.body).operations[0]);
const args = { designId: 'DAHcWtjYV7E', file: new Uint8Array([80, 75]), title: 'Lotus_UK_c17' };

test('trang 3 trong → nhap PPTX, chen sau trang 2, kiem tra lai, xoa trang 4 (trang trong cu) → page_number 3', async () => {
  const c = canva([false, false, true, false]);
  const r = await fillDesign(c.deps, 'AT', args);
  assert.deepEqual({ ...r }, { ok: true, design_id: 'DAHcWtjYV7E', page_number: 3, appended: false, kept_blank: false, title: 'Bai dang thang 1', edit_url: 'https://www.canva.com/design/DAHcWtjYV7E/edit' });
  const o = ops(c); assert.equal(o.length, 2);
  assert.deepEqual(o[0], { type: 'insert_pages', source: { type: 'design', design_id: 'DTEMP00001' }, after_page_number: 2 });
  assert.deepEqual(o[1], { type: 'delete_pages', page_numbers: [4] });
  const mergeBody = JSON.parse(c.calls.find(([u, i]) => u === API + '/merges' && i.method === 'POST')[1].body);
  assert.equal(mergeBody.type, 'modify_existing_design'); assert.equal(mergeBody.design_id, 'DAHcWtjYV7E');
  assert.equal(c.st.pages.length, 4); assert.equal(c.st.pages[2].id, 'new');
  const imp = c.calls.find(([u]) => u === API + '/imports')[1]; assert.equal(imp.headers['Authorization'], 'Bearer AT');
  // thumbnail: chi tai toi trang trong dau tien (1, 2, 3), khong tai trang 4 truoc khi chen
  const thumbs = c.calls.filter(([u]) => u.startsWith('https://thumb/')).map(([u]) => u.split('/')[3]);
  assert.deepEqual(thumbs.slice(0, 3), ['1', '2', '3']);
});
test('khong trang nao trong → chen cuoi (khong after_page_number), khong xoa, appended, page_number = n+1', async () => {
  const c = canva([false, false]);
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.appended, true); assert.equal(r.page_number, 3); assert.equal(r.kept_blank, false);
  const o = ops(c); assert.equal(o.length, 1); assert.equal(o[0].type, 'insert_pages'); assert.equal('after_page_number' in o[0], false);
});
test('sau khi chen so trang khong tang dung 1 → KHONG xoa, kept_blank', async () => {
  const c = canva([true, false], { insertNoop: true });
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.kept_blank, true); assert.equal(r.page_number, 1); assert.equal(ops(c).length, 1);
});
test('sau khi chen, trang tai vi tri p+1 khong con trong → KHONG xoa', async () => {
  const c = canva([true, false]);
  // thumbnail cua trang trong tra noi dung o lan kiem tra thu hai
  let seen = 0; const f = c.deps.fetch;
  c.deps.fetch = async (url, init) => { if (url === 'https://thumb/1/BLANK') { seen++; if (seen > 1) return new Response('CONTENT'); } return f(url, init); };
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.kept_blank, true); assert.equal(ops(c).length, 1);
});
test('thumbnail loi (403) → trang do coi la co noi dung, tiep trang sau', async () => {
  const c = canva([true, true], { thumbFail: '1' });
  const r = await fillDesign(c.deps, 'AT', args);
  assert.equal(r.page_number, 2); assert.equal(r.appended, false);
});
test('pages 403 → CanvaError share_required; phan trang >200 trang goi 2 lan', async () => {
  const c = canva([false], { pages403: true });
  await assert.rejects(fillDesign(c.deps, 'AT', args), e => e instanceof CanvaError && e.code === 'share_required');
  const big = canva(Array.from({ length: 250 }, (_, i) => i === 249));
  const r = await fillDesign(big.deps, 'AT', args);
  assert.equal(r.page_number, 250);
  const lists = big.calls.filter(([u]) => u.startsWith(API + '/designs/DAHcWtjYV7E/pages')).map(([u]) => new URL(u).searchParams.get('offset'));
  assert.deepEqual(lists.slice(0, 2), ['1', '201']);
});
test('tempFolderId → don thiet ke tam vao thu muc; loi don bo qua', async () => {
  const c = canva([true]);
  const r = await fillDesign(c.deps, 'AT', { ...args, tempFolderId: 'FOLD' });
  assert.equal(r.ok, true);
  const mv = c.calls.find(([u]) => u === API + '/folders/move'); assert.ok(mv); assert.deepEqual(JSON.parse(mv[1].body), { to_folder_id: 'FOLD', item_id: 'DTEMP00001' });
});
