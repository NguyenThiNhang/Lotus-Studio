/* Lotus Studio — "Gửi vào Canva": đẩy file PPTX nhiều lớp lên Canva qua Worker trung gian (worker/), Worker gọi Canva Connect API
   POST /v1/imports bằng token OAuth của sale. Chưa cấu hình địa chỉ Worker thì chỉ còn nút Tải PPTX (nhập tay vào Canva). */

const workerBase = () => String(PREF.canvaWorker || '').trim().replace(/\/+$/, '');
const setWorkerBase = u => { PREF.canvaWorker = String(u || '').trim().replace(/\/+$/, ''); savePref(); };
/* Phiên Canva: Worker trả mã phiên (sid) cho app qua postMessage từ cửa sổ đăng nhập; app lưu và gửi kèm Authorization Bearer.
   Không dựa vào cookie bên thứ ba (Firefox/Safari chặn cookie của workers.dev khi gọi từ github.io). */
function onCanvaAuthMessage(ev) {
  const base = workerBase(); if (!base) return;
  const ok = ev.origin === base.replace(/^(https?:\/\/[^/]+).*$/, '$1');
  if (!ok || !ev.data || typeof ev.data.lotusCanvaSid !== 'string') return;
  PREF.canvaSid = ev.data.lotusCanvaSid; savePref();
  if (typeof toast === 'function') toast('Đã kết nối Canva, bấm "Gửi vào Canva" lần nữa');
}
if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') window.addEventListener('message', onCanvaAuthMessage);

/** Gửi blob PPTX lên Worker → {edit_url, design_id}. Lỗi 401: err.authUrl = trang đăng nhập Canva của Worker. */
async function pushToCanva(blob, title, opts = {}) {
  const base = workerBase();
  if (!base) throw new Error('Chưa cấu hình địa chỉ Worker "Gửi vào Canva" (mục Cài đặt bên dưới). Bạn vẫn tải PPTX rồi nhập vào Canva bằng tay được.');
  const f = opts.fetch || ((...a) => fetch(...a));
  const fd = new FormData(); fd.set('title', String(title).slice(0, 50)); fd.set('file', blob, String(title).slice(0, 50) + '.pptx');
  const headers = PREF.canvaSid ? { Authorization: 'Bearer ' + PREF.canvaSid } : {};
  let r; try { r = await f(base + '/import', { method: 'POST', body: fd, headers, credentials: 'include' }); }
  catch (e) { throw new Error('Không gọi được Worker (' + base + '): ' + e.message); }
  let j = {}; try { j = await r.json(); } catch (e) {}
  if (r.status === 401) { PREF.canvaSid = ''; savePref(); const err = new Error('Cần đăng nhập Canva'); err.authUrl = (j.auth_url || base + '/auth/start') + (typeof location !== 'undefined' && location.origin ? '?origin=' + encodeURIComponent(location.origin) : ''); throw err; }
  if (!r.ok) throw new Error(j.detail || j.error || ('Worker trả lỗi ' + r.status));
  return j;
}

function canvaPushButton(s, page, out) {
  return mkBtn('☁ Gửi vào Canva', async () => {
    out.replaceChildren(el('p', { textContent: 'Đang đóng gói và gửi vào Canva...' }));
    try {
      const title = exportName(s, (PS.photos[s.main] || { name: 'anh' }).name).replace(/\.jpg$/, '');
      const blob = await pptxForSpec(s), r = await pushToCanva(blob, title);
      out.replaceChildren(el('h3', { textContent: 'Đã gửi vào Canva' }), el('p', {}, el('a', { className: 'btn', href: r.edit_url, target: '_blank', rel: 'noopener', textContent: 'Mở thiết kế trong Canva ↗' })),
        el('p', { className: 'sub', textContent: 'Thiết kế nằm trong Dự án của tài khoản Canva bạn đã đăng nhập ở bước kết nối. Link mở trực tiếp có hạn 30 ngày; trong Canva thì giữ mãi.' }));
    } catch (e) {
      if (e.authUrl) {
        const w = window.open(e.authUrl, 'lotus-canva-auth', 'width=560,height=720');
        out.replaceChildren(el('p', { className: 'sub', role: 'alert', textContent: 'Đăng nhập Canva trong cửa sổ vừa mở (lần đầu). Xong, cửa sổ tự đóng; bấm "Gửi vào Canva" lần nữa.' }),
          w ? '' : el('p', {}, el('a', { className: 'btn line', href: e.authUrl, target: '_blank', rel: 'noopener', textContent: 'Mở trang đăng nhập Canva' })));
      } else out.replaceChildren(el('p', { className: 'err', role: 'alert', textContent: 'Không gửi được vào Canva: ' + e.message }));
    }
  }, 'btn');
}
function canvaSettingsBox() {
  const inp = el('input', { type: 'url', className: 'txt', value: workerBase(), placeholder: 'https://lotus-canva.<tên>.workers.dev', ariaLabel: 'Địa chỉ Worker Gửi vào Canva' });
  inp.onchange = () => { setWorkerBase(inp.value); toast(workerBase() ? 'Đã lưu địa chỉ Worker' : 'Đã xoá địa chỉ Worker'); };
  return groupBox('Cài đặt "Gửi vào Canva"', !workerBase(), el('div', { className: 'field' }, el('label', { textContent: 'Địa chỉ Worker (quản trị cấp, dán một lần)' }), inp),
    el('p', { className: 'sub', textContent: 'Worker là cầu nối tới Canva (xem worker/README.md trong mã nguồn). Chưa có thì dùng nút Tải PPTX rồi kéo file vào Canva.' }));
}
