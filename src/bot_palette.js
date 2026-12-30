/* Lotus Bot: bảng lệnh nhanh (Ctrl+K) và macro. Bảng lệnh gom mọi việc bot làm được (sổ hành động), chủ đề hướng dẫn, tour và macro của
   bạn; gõ vài chữ có dấu hay không để lọc, mũi tên chọn, Enter chạy. Macro = ghi lại dãy lệnh đã chạy qua bot rồi phát lại; lưu trong trí nhớ. */
function paletteItems() {
  const out = [];
  const chat = typeof botChatGet === 'function' ? botChatGet() : null;
  const sendTo = text => (chat ? (closePalette(), typeof openBot === 'function' && openBot(''), chat.handle(text).then(r => { if (typeof botChatLog !== 'undefined') { botChatLog.push({ me: true, text }); botChatLog.push({ text: r.text, mood: r.mood, chips: r.chips || [] }); } if (typeof openBot === 'function') openBot(''); })) : null);
  for (const [id, a] of Object.entries(typeof BOT_ACTIONS !== 'undefined' ? BOT_ACTIONS : {})) {
    if (['greet', 'thanks', 'tease', 'list-commands'].includes(id)) continue;
    out.push({ kind: 'action', id, label: a.label, hint: a.hint || '', run: () => sendTo(`run:${id}`) });
  }
  for (const [k, h] of Object.entries(typeof BOT_HELP !== 'undefined' ? BOT_HELP : {})) out.push({ kind: 'help', id: k, label: 'Hướng dẫn: ' + h.title, hint: '?', run: () => { closePalette(); if (typeof openBot === 'function') openBot(k); } });
  for (const [k, label] of [['first', 'Tour: lần đầu dùng app'], ['canva', 'Tour: điền vào Canva']]) out.push({ kind: 'tour', id: k, label, hint: 'từng bước', run: () => { closePalette(); if (typeof startTour === 'function') startTour(k); } });
  for (const name of macroList()) out.push({ kind: 'macro', id: name, label: 'Macro: ' + name, hint: 'chạy lại', run: () => sendTo(`chạy macro ${name}`) });
  return out;
}
/** Lọc: trống → 8 mục đầu; có chữ → mục có nhãn/gợi ý chứa cụm đã chuẩn hoá, rồi mục mà mọi từ hỏi là tiền tố của một từ trong nhãn. */
function filterItems(items, q) {
  const nq = viNorm(q);
  if (!nq) return items.slice(0, 8);
  const toks = viTokens(nq), text = i => viNorm(i.label + ' ' + i.hint + ' ' + i.id.replace(/-/g, ' '));
  const score = i => { const t = text(i); if (t.includes(nq)) return 2 + nq.length / t.length; const words = t.split(' '); return toks.length && toks.every(x => words.some(w => w.startsWith(x))) ? 1 : 0; };
  return items.map(i => [score(i), i]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0]).slice(0, 8).map(([, i]) => i);
}
let botPaletteEl = null;
function closePalette() { if (botPaletteEl) { botPaletteEl.remove(); botPaletteEl = null; } }
function openPalette() {
  closePalette();
  const items = paletteItems(), box = el('div', { className: 'botPalette', role: 'dialog', ariaLabel: 'Bảng lệnh Lotus Bot' });
  const inp = el('input', { type: 'text', className: 'botPaletteInput', placeholder: 'Gõ việc cần làm… (đổi thị trường, tải ảnh, điền canva, macro)', ariaLabel: 'Tìm lệnh', autocomplete: 'off' });
  const list = el('div', { className: 'botPaletteList', role: 'listbox' });
  let cur = 0, shown = [];
  const draw = () => { shown = filterItems(items, inp.value); cur = Math.min(cur, Math.max(0, shown.length - 1));
    list.replaceChildren(...shown.map((i, k) => { const b = el('button', { type: 'button', className: 'botPaletteItem' + (k === cur ? ' on' : ''), role: 'option' }, el('span', { textContent: i.label }), el('small', { textContent: i.hint })); b.setAttribute('aria-selected', String(k === cur)); b.onclick = () => i.run(); return b; }));
    if (!shown.length) list.replaceChildren(el('p', { className: 'sub', textContent: 'Không có lệnh nào khớp. Thử gõ ngắn hơn, hoặc hỏi Lotus Bot ở ô chat.' })); };
  inp.oninput = () => { cur = 0; draw(); };
  inp.onkeydown = e => { if (e.key === 'ArrowDown') { e.preventDefault(); cur = (cur + 1) % Math.max(1, shown.length); draw(); } else if (e.key === 'ArrowUp') { e.preventDefault(); cur = (cur - 1 + shown.length) % Math.max(1, shown.length); draw(); } else if (e.key === 'Enter') { e.preventDefault(); if (shown[cur]) shown[cur].run(); } else if (e.key === 'Escape') { e.preventDefault(); closePalette(); } };
  const back = el('div', { className: 'botPaletteBack' }); back.onclick = closePalette;
  box.append(el('div', { className: 'botPaletteHead' }, typeof botSvg === 'function' ? el('span', { innerHTML: botSvg(24, 'wink') }) : '', inp, el('kbd', { textContent: 'Esc' })), list);
  const wrap = el('div', { className: 'botPaletteWrap' }, back, box);
  draw(); botPaletteEl = wrap;
  if (typeof document !== 'undefined' && document.body) { document.body.append(wrap); if (inp.focus) inp.focus(); }
  return wrap;
}
/* ---- macro ---- */
let macroRec = null;   // { name, steps: [{id, slots}] } khi đang ghi
const macroName = n => viNorm(n || 'macro').replace(/\s+/g, '-').slice(0, 30) || 'macro';
function macroStart(name) { name = macroName(name); macroRec = { name, steps: [] }; return name; }
/** BotChat gọi sau mỗi lệnh chạy xong. Bỏ qua chính các lệnh macro để không ghi đệ quy. */
function macroRecordStep(id, slots) { if (!macroRec || /^macro-/.test(id)) return; macroRec.steps.push({ id, slots: { ...slots } }); }
function macroStop() { if (!macroRec) return null; const { name, steps } = macroRec; macroRec = null; if (typeof memLoad === 'function') { memLoad().macros[name] = steps; memSave(); } return name; }
function macroList() { return typeof memLoad === 'function' ? Object.keys(memLoad().macros || {}) : []; }
/** Chạy lại macro: runner mặc định là phiên chat của trang (bỏ qua xác nhận cho việc thường; việc phá hoại bị bỏ qua, không tự chạy). */
async function macroRun(name, runner) {
  name = macroName(name); const steps = (typeof memLoad === 'function' ? memLoad().macros[name] : null); if (!steps) return 0;
  const chat = runner || (typeof botChatGet === 'function' ? botChatGet() : null); if (!chat) return 0;
  const intents = typeof BOT_INTENTS !== 'undefined' ? BOT_INTENTS : []; let n = 0;
  for (const st of steps) { const it = intents.find(i => i.id === st.id); if (!it) continue; const a = typeof BOT_ACTIONS !== 'undefined' ? BOT_ACTIONS[it.action] : null; if (a && a.destructive) continue; if ((it.required || []).some(k => (st.slots || {})[k] === undefined)) continue; await chat.run(it, st.slots || {}, true); n++; }
  if (typeof memLog === 'function') memLog('macro', { name, n });
  return n;
}
