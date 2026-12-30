/* Lotus Bot: trí nhớ trên máy. Một khoá localStorage ('lotus-bot:mem'), xuất ra file lotus-bot-memory.json và nhập lại được trên máy khác
   (quyết định của chủ dự án: không có máy chủ, không gửi gì đi). Lưu: việc đã làm (không lưu ảnh), chủ đề đã giải thích, câu chưa trả lời được,
   phản hồi hữu ích/chưa đúng, macro, mục tiêu ngày, streak, huy hiệu, nhắc việc, trạng thái linh vật, cờ tạm dừng/ẩn, tour, chấm gợi ý. */
const MEM_KEY = 'lotus-bot:mem', MEM_V = 1, MEM_MAX = { events: 500, unmatched: 100, feedback: 200 };
const memClock = { now: () => Date.now() };
function memDefault() {
  return { v: MEM_V, created: memClock.now(), name: '', goal: 3, events: [], explained: {}, unmatched: [], feedback: [], macros: {}, mascot: { throws: 0, pets: 0, taps: 0 },
    streak: { last: '', count: 0, freeze: 0, best: 0 }, badges: [], reminders: [], hidden: 0, paused: false, tours: {}, hints: {}, lastSeen: 0 };
}
let memCache = null;
/** Tab khác vừa ghi trí nhớ: bỏ bản đệm để lần đọc/ghi sau lấy bản mới, không ghi đè nhau. */
function memInvalidate() { memCache = null; }
if (typeof addEventListener === 'function') addEventListener('storage', e => { if (e && e.key === MEM_KEY) memInvalidate(); });
function memLoad() {
  if (memCache) return memCache;
  try { const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(MEM_KEY) : null; const m = raw ? JSON.parse(raw) : null; memCache = m && m.v === MEM_V ? { ...memDefault(), ...m } : memDefault(); }
  catch (e) { memCache = memDefault(); }
  return memCache;
}
function memSave() { try { if (typeof localStorage !== 'undefined') localStorage.setItem(MEM_KEY, JSON.stringify(memLoad())); } catch (e) { /* đầy bộ nhớ: bỏ qua, lần sau lưu lại */ } }
function memSet(k, v) { memLoad()[k] = v; memSave(); }
const dayKey = d => { d = d || new Date(memClock.now()); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
/** Ghi một sự kiện. type: export | fill | pptx | action | explained | unmatched | feedback | throw | pet | tap | ... meta không chứa ảnh hay số điện thoại. */
function memLog(type, meta = {}) {
  const m = memLoad(), ts = memClock.now();
  if (type === 'unmatched') { m.unmatched.push({ q: String(meta.q || '').replace(/\+?\d[\d .-]{5,}\d/g, '•••').slice(0, 120), ts }); /* số điện thoại bị che */ if (m.unmatched.length > MEM_MAX.unmatched) m.unmatched.splice(0, m.unmatched.length - MEM_MAX.unmatched); }
  else if (type === 'feedback') { m.feedback.push({ id: meta.id, ok: !!meta.ok, ts }); if (m.feedback.length > MEM_MAX.feedback) m.feedback.splice(0, m.feedback.length - MEM_MAX.feedback); }
  else if (type === 'explained') { m.explained[meta.id] = ts; }
  else { m.events.push({ t: type, ...meta, ts }); if (m.events.length > MEM_MAX.events) m.events.splice(0, m.events.length - MEM_MAX.events); }
  memSave();
}
function memExport() { return JSON.stringify({ ...memLoad(), app: 'Lotus Studio', exported: memClock.now() }, null, 1); }
/** Nhập file đã xuất: chỉ nhận v=1 có mảng events; gộp lịch sử không trùng (ts+loại), lấy giá trị mới hơn cho phần còn lại; sai thì giữ nguyên. */
function memImport(json) {
  let inc; try { inc = typeof json === 'string' ? JSON.parse(json) : json; } catch (e) { return { ok: false, error: 'File không đọc được (không phải JSON).' }; }
  if (!inc || typeof inc !== 'object' || inc.v !== MEM_V || !Array.isArray(inc.events)) return { ok: false, error: 'Đây không phải file trí nhớ của Lotus Bot (hoặc phiên bản khác).' };
  const isObj = x => !!x && typeof x === 'object' && !Array.isArray(x);
  for (const k of ['unmatched', 'feedback', 'badges', 'reminders']) if (inc[k] !== undefined && !Array.isArray(inc[k])) return { ok: false, error: `File hỏng ở phần "${k}", không nhập.` };
  for (const k of ['explained', 'macros', 'mascot', 'streak', 'tours', 'hints']) if (inc[k] !== undefined && !isObj(inc[k])) return { ok: false, error: `File hỏng ở phần "${k}", không nhập.` };
  if (inc.name !== undefined && typeof inc.name !== 'string') return { ok: false, error: 'File hỏng ở phần "name", không nhập.' };
  if (inc.goal !== undefined && typeof inc.goal !== 'number') return { ok: false, error: 'File hỏng ở phần "goal", không nhập.' };
  // gộp vào bản sao; xong hết mới thay bản đang dùng, nên lỗi giữa chừng không để lại trí nhớ nửa vời
  const m = JSON.parse(JSON.stringify(memLoad())), key = e => `${e.ts}|${e.t}`;
  const seen = new Set(m.events.map(key)); for (const e of inc.events) if (isObj(e) && typeof e.ts === 'number' && !seen.has(key(e))) { m.events.push(e); seen.add(key(e)); }
  m.events.sort((a, b) => a.ts - b.ts); if (m.events.length > MEM_MAX.events) m.events.splice(0, m.events.length - MEM_MAX.events);
  for (const k of ['unmatched', 'feedback']) { const s = new Set(m[k].map(x => JSON.stringify(x))); for (const x of inc[k] || []) if (!s.has(JSON.stringify(x))) m[k].push(x); }
  for (const [k, v] of Object.entries(inc.explained || {})) m.explained[k] = Math.max(m.explained[k] || 0, v);
  Object.assign(m.macros, inc.macros || {}); Object.assign(m.tours, inc.tours || {}); Object.assign(m.hints, inc.hints || {});
  for (const k of ['throws', 'pets', 'taps']) m.mascot[k] = Math.max(m.mascot[k] || 0, (inc.mascot || {})[k] || 0);
  if (inc.streak) { const a = m.streak, b = inc.streak, newer = String(b.last || '') >= String(a.last || ''); m.streak = { last: newer ? b.last : a.last, count: newer ? (b.count || 0) : a.count, freeze: Math.max(a.freeze || 0, b.freeze || 0), best: Math.max(a.best || 0, b.best || 0, a.count || 0, b.count || 0) }; }
  m.badges = [...new Set([...m.badges, ...(inc.badges || [])])];
  const ids = new Set(m.reminders.map(r => r.id)); for (const r of inc.reminders || []) if (isObj(r) && r.id && r.at && !ids.has(r.id)) { m.reminders.push({ id: r.id, at: r.at, text: String(r.text || '').slice(0, 80), fired: '' }); ids.add(r.id); }
  if (typeof inc.name === 'string' && inc.name) m.name = inc.name.slice(0, 40);
  if (typeof inc.goal === 'number' && inc.goal > 0) m.goal = Math.min(50, Math.round(inc.goal));
  if (inc.created && (!m.created || inc.created < m.created)) m.created = inc.created;
  memCache = m; memSave(); return { ok: true };
}
function memClear() { memCache = memDefault(); memSave(); }
function memSummary(sinceTs = 0) { const by = {}; let n = 0; for (const e of memLoad().events) if (e.ts >= sinceTs) { n++; by[e.t] = (by[e.t] || 0) + 1; } return { count: n, byType: by }; }
/** Nhắc việc trong app: {at:'HH:MM', text}. dueReminders(now) trả những nhắc tới giờ (trong 30 phút sau giờ hẹn) chưa nổ hôm nay, và đánh dấu đã nổ. */
function addReminder(r) { const m = memLoad(); m.reminders.push({ id: 'r' + memClock.now().toString(36) + Math.random().toString(36).slice(2, 5), at: r.at, text: String(r.text || '').slice(0, 80), fired: '' }); memSave(); return m.reminders.at(-1); }
function removeReminder(id) { const m = memLoad(); m.reminders = m.reminders.filter(r => r.id !== id); memSave(); }
function dueReminders(now, mem) {
  const m = mem || memLoad(); now = now || new Date(memClock.now()); const today = dayKey(now), cur = now.getHours() * 60 + now.getMinutes(), out = [];
  for (const r of m.reminders) { const [h, mi] = String(r.at).split(':').map(Number); const at = h * 60 + (mi || 0); if (r.fired !== today && cur >= at && cur - at <= 30) { r.fired = today; out.push(r); } }
  if (out.length) memSave(); return out;
}
/** Tóm tắt hôm nay bằng lời (dùng cho lệnh "hôm nay tôi làm gì rồi"). */
function memReport() {
  const m = memLoad(), d = new Date(memClock.now()); d.setHours(0, 0, 0, 0);
  const s = memSummary(d.getTime()), ex = m.events.filter(e => e.t === 'export' && e.ts >= d.getTime()).reduce((a, e) => a + (e.n || 1), 0), fill = (s.byType.fill || 0), acts = (s.byType.action || 0);
  const parts = [`Hôm nay: ${ex} ảnh đã tải`, fill ? `${fill} lần điền Canva` : '', acts ? `${acts} việc tôi làm giúp` : ''].filter(Boolean);
  const streak = m.streak.count ? ` Streak ${m.streak.count} ngày.` : '';
  const goal = m.goal ? (ex >= m.goal ? ' Đủ mục tiêu ngày rồi, thư giãn thôi.' : ` Còn ${m.goal - ex} ảnh nữa là đủ mục tiêu ${m.goal}.`) : '';
  return parts.join(', ') + '.' + streak + goal;
}
/* ---- nút trong app ---- */
function memDownload() {
  if (typeof document === 'undefined') return;
  const blob = new Blob([memExport()], { type: 'application/json' }), a = document.createElement('a');
  a.href = URL.createObjectURL(blob); a.download = 'lotus-bot-memory.json'; document.body.append(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(a.href); }, 1000);
  memLog('mem-export', {});
}
function memImportPick(done) {
  if (typeof document === 'undefined') return;
  const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'application/json,.json';
  inp.onchange = async () => { const f = inp.files && inp.files[0]; if (!f) return; const r = memImport(await f.text()); if (typeof toast === 'function') toast(r.ok ? '🪷 Đã nhập trí nhớ' : r.error); if (done) done(r); };
  inp.click();
}
/** Thẻ "Trí nhớ" trong hộp Lotus Bot: tóm tắt, tên, mục tiêu ngày, nhắc việc, xuất/nhập/xoá, dòng riêng tư. */
function botMemoryPane() {
  const m = memLoad(), pane = el('div', { className: 'botPane botMem' });
  const sum = el('p', { className: 'sub', textContent: memReport() });
  const name = el('input', { type: 'text', className: 'txt', value: m.name || '', placeholder: 'Tên bạn (để tôi gọi cho thân)', ariaLabel: 'Tên bạn' }); name.onchange = () => memSet('name', name.value.trim());
  const goal = el('input', { type: 'number', className: 'txt', value: m.goal || 3, min: 1, max: 50, ariaLabel: 'Mục tiêu ảnh mỗi ngày' }); goal.onchange = () => memSet('goal', Math.max(1, Math.min(50, Number(goal.value) || 3)));
  const remList = el('ul', { className: 'botRem' });
  const drawRem = () => remList.replaceChildren(...memLoad().reminders.map(r => { const x = el('button', { type: 'button', className: 'x', textContent: '×', ariaLabel: 'Bỏ nhắc ' + r.text }); x.onclick = () => { removeReminder(r.id); drawRem(); }; return el('li', {}, el('span', { textContent: `${r.at} · ${r.text}` }), x); }));
  const at = el('input', { type: 'time', className: 'txt', value: '09:00', ariaLabel: 'Giờ nhắc' }), txt = el('input', { type: 'text', className: 'txt', placeholder: 'Nhắc gì? (vd đăng bài UK)', ariaLabel: 'Nội dung nhắc' });
  const add = el('button', { type: 'button', className: 'btn line', textContent: '+ Thêm nhắc' }); add.onclick = () => { if (!at.value) return; addReminder({ at: at.value, text: txt.value.trim() || 'đến giờ rồi' }); txt.value = ''; drawRem(); };
  drawRem();
  const exp = el('button', { type: 'button', className: 'btn', textContent: '⬇ Xuất trí nhớ' }); exp.onclick = () => memDownload();
  const imp = el('button', { type: 'button', className: 'btn line', textContent: '⬆ Nhập trí nhớ' }); imp.onclick = () => memImportPick(() => { sum.textContent = memReport(); drawRem(); });
  const clr = el('button', { type: 'button', className: 'btn line danger', textContent: 'Xoá trí nhớ' }); clr.onclick = () => { if (typeof confirm !== 'function' || confirm('Quên sạch lịch sử, macro, streak, huy hiệu, nhắc việc? Không hoàn tác được.')) { memClear(); sum.textContent = memReport(); drawRem(); if (typeof toast === 'function') toast('Lotus Bot đã quên hết.'); } };
  const badges = el('p', { className: 'sub', textContent: m.badges.length ? 'Huy hiệu: ' + m.badges.join(', ') : 'Chưa có huy hiệu. Tải ảnh đầu tiên là có.' });
  const stats = el('p', { className: 'sub', textContent: `${m.events.length} việc đã nhớ · ${Object.keys(m.explained).length} chủ đề đã giải thích · ${m.unmatched.length} câu chưa trả lời được · ${m.feedback.length} phản hồi` });
  pane.append(sum, badges, el('label', { textContent: 'Tên sale' }, name), el('label', { textContent: 'Mục tiêu ảnh mỗi ngày' }, goal),
    el('h4', { textContent: 'Nhắc việc (khi app đang mở)' }), remList, el('div', { className: 'bar' }, at, txt, add),
    el('h4', { textContent: 'Trí nhớ của Lotus Bot' }), stats, el('div', { className: 'bar' }, exp, imp, clr),
    el('p', { className: 'sub', textContent: 'Trí nhớ nằm trong trình duyệt này, không gửi đi đâu. Xuất ra file để mang sang máy khác hoặc giữ phòng khi xoá dữ liệu trình duyệt.' }));
  return pane;
}
