/* Lotus Bot: chat nhẹ không AI. Bộ định tuyến lệnh đi trước (bảng ý định BOT_INTENTS + rút slot), không khớp thì tra kho kiến thức
   (bot_kb.js), không có nữa thì ghi câu hỏi lại để quản trị bổ sung. Máy trạng thái một bước: hỏi đúng một slot còn thiếu (30 s),
   hoặc xin xác nhận việc khó hoàn tác (15 s). Trả lời luôn kèm mood để linh vật diễn. */
const SLOT_TTL = 30_000, CONFIRM_TTL = 15_000;
const YES = /^(co|ok|oke|okay|dong y|yes|y|u|um|uh|duoc|lam di|lam|lam luon|chac|chac chan|xac nhan|dung roi|dung vay|cu lam)$/;
// 'dung' vừa là "đúng" vừa là "đừng/dừng" khi bỏ dấu: luôn coi là KHÔNG, và kiểm tra NO trước YES.
const NO = /^(khong|ko|k|thoi|thoi di|huy|bo|no|dung lai|dung|khoan|chua|de sau|thoi khoi)$/;
const QUESTION = /(\bla gi\b|\bnhu nao\b|\bnhu the nao\b|\bthe nao\b|\btai sao\b|\bvi sao\b|\bo dau\b|\bbao nhieu\b|\bkhi nao\b|\bcach nao\b|\?$|\bko\?|\bkhong\?)/;
/** Bộ rút slot: mỗi loại là danh sách [regex trên chữ đã chuẩn hoá, giá trị] theo thứ tự ưu tiên, hoặc một hàm. */
const SLOT_TYPES = {
  market: [[/\b(uk|anh quoc|chau au|eu|england|london)\b/, 'uk'], [/\b(us|my|hoa ky|america|usa)\b/, 'us']],
  format: [[/\b(9:16|story|stories|reels)\b/, '9:16'], [/\b(1:1|vuong|square)\b/, '1:1'], [/\b(4:5|doc|chuan)\b/, '4:5']],
  toggle: [[/\b(tat|an|bo|khong|off)\b/, 'off'], [/\b(bat|mo|hien|len|on|co)\b/, 'on']],
  section: [[/\b(che mat|mieng che|cover)\b/, 'cover'], [/\b(mau va anh sang|anh sang|mau anh|sang toi|color|mau sac anh)\b/, 'color'], [/\b(o anh|anh|hinh|photo)\b/, 'photos'], [/\b(chu|text|dong chu|cau chu)\b/, 'text'],
    [/\b(logo|whatsapp)\b/, 'logo'], [/\b(mau|template|kho mau|doi tung phan)\b/, 'templates'], [/\b(canva)\b/, 'canva'], [/\b(tai|xuat|export)\b/, 'export']],
  logo: [[/\b(hong|pink)\b/, 'pink'], [/\b(navy|xanh)\b/, 'navy'], [/\b(vang|gold)\b/, 'gold'], [/\b(trang|white)\b/, 'white']],
  n: t => { const m = t.replace(/\d+:\d+/g, ' ').match(/\b(\d{1,5})\b/); return m ? Number(m[1]) : undefined; },
  time: t => { const m = t.match(/\b(\d{1,2})\s*(?:[:h]|gio|g)\s*(\d{0,2})\s*(sang|trua|chieu|toi|dem)?\b/); if (!m) return undefined; let h = Math.min(23, Number(m[1])); const mi = Math.min(59, Number(m[2] || 0)), buoi = m[3] || '';
    if (h < 12 && /^(chieu|toi|dem)$/.test(buoi)) h += 12; else if (h <= 2 && buoi === 'trua') h += 12;   // buổi phải đứng SAU giờ: "3h chiều" → 15:00; "nhắc tôi 9 giờ" thì 'tôi' không phải buổi tối
    return `${String(h).padStart(2, '0')}:${String(mi).padStart(2, '0')}`; },
  phone: t => { const m = t.match(/\+?\d[\d .-]{7,}\d/); return m ? m[0].replace(/\s+/g, ' ').trim() : undefined; },
  series: t => { const list = typeof KB_UK_SERIES !== 'undefined' ? KB_UK_SERIES : []; const n = ' ' + t + ' '; return list.find(s => n.includes(' ' + viNorm(s) + ' ')) || list.find(s => t.includes(viNorm(s))); },
  q: (t, m) => { let q = m && m.groups && m.groups.q ? m.groups.q : undefined; if (q == null) return undefined;
    q = q.replace(m && m.stripMarket ? /\b(uk|us|anh quoc|chau au|eu|my|hoa ky|nhe|nha|di|giup|voi|cho toi|cho minh|dum|ho)\b/g : /\b(nhe|nha|giup|voi|cho toi|cho minh|dum|ho)\b/g, ' ').replace(/\s+/g, ' ').trim(); if (!q) return undefined;
    if (m && m.rawQ) { const want = q.split(' '), out = []; for (const tok of m.rawQ.split(/\s+/)) { const c = tok.replace(/[!.,?]+$/, ''), i = want.indexOf(viNorm(c)); if (i >= 0) { want.splice(i, 1); out.push(c); } } if (out.length) return out.join(' '); }   // trả chữ có dấu như người dùng gõ
    return q; },
};
function extractSlot(type, text, m) {
  const def = SLOT_TYPES[type]; if (!def) return undefined;
  if (typeof def === 'function') return def(text, m);
  for (const [rx, v] of def) if (rx.test(text)) return v;
  return undefined;
}
const jaccard = (a, b) => { const A = new Set(a), B = new Set(b); let i = 0; for (const x of A) if (B.has(x)) i++; return i / (A.size + B.size - i || 1); };
/** Khớp câu với bảng ý định. Trả {id, intent, slots, score, missing} hoặc null. Câu hỏi (…là gì, như nào?) chỉ khớp ý định đánh dấu question. */
function matchIntent(text, intents) {
  intents = intents || (typeof BOT_INTENTS !== 'undefined' ? BOT_INTENTS : []);
  const nm = viNormMap(text); let t = nm.norm; while (t && /[!.,]$/.test(t)) t = t.slice(0, -1); t = t.trimEnd(); if (!t) return null; const raw = String(text);
  const isQ = QUESTION.test(t), toks = viTokens(t);
  let best = null;
  for (const it of intents) {
    if (isQ && !it.question) continue;
    let score = 0, m = null;
    for (const p of it.patterns) { const r = new RegExp(p, 'id').exec(t); if (r && (!m || r[0].length > m[0].length)) m = r; }
    if (m) score = 1 + m[0].length / t.length;
    else { const ex = Math.max(...it.examples.map(e => jaccard(toks, viTokens(e)))); if (ex >= 0.75) score = ex; }
    if (score > 0 && (!best || score > best.score)) best = { it, score, m };
  }
  if (!best) return null;
  if (best.m) { best.m.stripMarket = (best.it.slots || []).includes('market'); const g = best.m.indices && best.m.indices.groups && best.m.indices.groups.q; if (g) best.m.rawQ = raw.slice(nm.map[g[0]], nm.map[g[1] - 1] + 1); }
  const slots = {}; for (const s of best.it.slots || []) { const v = extractSlot(s, t, best.m); if (v !== undefined) slots[s] = v; }
  if (best.m && best.m.groups) for (const [k, v] of Object.entries(best.m.groups)) if (v && slots[k] === undefined) { const vv = extractSlot(k, v, best.m) ?? v; if (vv !== undefined) slots[k] = vv; }
  const missing = (best.it.required || []).filter(s => slots[s] === undefined);
  return { id: best.it.id, intent: best.it, slots, score: best.score, missing };
}
const SLOT_ASK = {
  market: { text: 'Thị trường nào?', chips: [['🇺🇸 US', 'us'], ['🇬🇧 UK', 'uk']] }, format: { text: 'Khổ nào?', chips: [['4:5 Dọc', '4:5'], ['1:1 Vuông', '1:1'], ['9:16 Story', '9:16']] },
  toggle: { text: 'Bật hay tắt?', chips: [['Bật', 'bật'], ['Tắt', 'tắt']] }, logo: { text: 'Bản logo nào?', chips: [['Hồng', 'hồng'], ['Navy', 'navy'], ['Vàng', 'vàng'], ['Trắng', 'trắng']] },
  section: { text: 'Mục nào?', chips: [['Ảnh', 'ảnh'], ['Chữ', 'chữ'], ['Logo', 'logo'], ['Che mặt', 'che mặt'], ['Màu', 'màu và ánh sáng']] },
  series: { text: 'Loạt nào?', chips: [['Q&A', 'q&a'], ['How to order', 'how to order'], ['Full image', 'full image'], ['Teaser', 'teaser']] },
  q: { text: 'Cụ thể là gì?' }, time: { text: 'Mấy giờ? (ví dụ 9:00)' }, phone: { text: 'Số nào? Gõ cả mã nước, ví dụ +84 912 345 678.' }, n: { text: 'Bao nhiêu?' },
};
const say = (mood, text, extra = {}) => ({ mood, text, ...extra });
class BotChat {
  constructor(o = {}) {
    this.ctx = o.ctx || (typeof botAppCtx === 'function' ? botAppCtx() : {}); this.intents = o.intents || (typeof BOT_INTENTS !== 'undefined' ? BOT_INTENTS : []);
    this.actions = o.actions || (typeof BOT_ACTIONS !== 'undefined' ? BOT_ACTIONS : {}); this.now = o.now || (() => Date.now());
    this.log = o.log || ((t, m) => { if (typeof memLog === 'function') memLog(t, m); }); this.onRun = o.onRun || null;   // onRun(id, slots): macro ghi lại
    this.pending = null; this._kb = null;
  }
  kb() { if (!this._kb) { const docs = [...((typeof KB_DOCS !== 'undefined' && KB_DOCS.docs) || []), ...(typeof kbRuntimeDocs === 'function' ? kbRuntimeDocs() : [])]; this._kb = kbIndex(docs); } return this._kb; }
  docReply(doc) {
    const chips = [{ label: '👍 Hữu ích', send: `feedback:+:${doc.id}` }, { label: '👎 Chưa đúng', send: `feedback:-:${doc.id}` }];
    if (doc.action && /^help:/.test(doc.action)) chips.push({ label: 'Mở hướng dẫn', send: `help:${doc.action.slice(5)}` });
    if (doc.action && /^run:/.test(doc.action)) chips.push({ label: 'Làm luôn', send: `run:${doc.action.slice(4)}` });
    if (doc.action && /^tour:/.test(doc.action)) chips.push({ label: 'Bắt đầu tour', send: `run:start-tour:${doc.action.slice(5)}` });
    this.log('explained', { id: doc.id });
    return say('happy', `${doc.title}\n${doc.body}`, { doc, chips });
  }
  kbReply(q) {
    const a = kbAnswer(this.kb(), q);
    if (a.kind === 'one') return this.docReply(a.doc);
    if (a.kind === 'many') return say('think', 'Ý bạn là…?', { docs: a.docs, chips: a.docs.map(d => ({ label: d.title, send: `doc:${d.id}` })) });
    this.log('unmatched', { q });
    const near = kbSearch(this.kb(), q, 3).map(r => r.doc);
    return say('think', 'Câu này tôi chưa biết, đã ghi lại để quản trị bổ sung. Thử gõ ngắn hơn với từ khoá chính, hoặc bấm "?" cạnh mục bạn đang làm.' + (near.length ? ' Gần nhất tôi có:' : ''), { chips: near.map(d => ({ label: d.title, send: `doc:${d.id}` })) });
  }
  async run(intent, slots, confirmed = false) {
    const a = this.actions[intent.action] || null;
    if (!a) { if (/^doc:/.test(intent.action)) { const d = this.kb().docs.find(d => d.id === intent.action.slice(4)); if (d) return this.docReply(d); } return say('think', 'Việc này tôi chưa làm được, nhưng đã ghi lại.'); }
    if (!confirmed && (a.destructive || (a.confirmIf && a.confirmIf(slots, this.ctx)))) {
      this.pending = { kind: 'confirm', intent, slots, until: this.now() + CONFIRM_TTL };
      return say('think', (a.confirmText ? a.confirmText(slots, this.ctx) : 'Chắc chứ?'), { confirm: true, chips: [{ label: 'Có', send: 'có' }, { label: 'Không', send: 'không' }] });
    }
    let text; try { text = await a.run(slots, this.ctx, this); } catch (e) { return say('dizzy', 'Ôi, việc này làm tôi vấp: ' + (e && e.message || e)); }
    if (text && typeof text === 'object') return text;   // hành động tự trả reply
    const safe = { ...slots }; delete safe.phone;   // số điện thoại không vào trí nhớ hay macro
    if (this.onRun) this.onRun(intent.id, safe); else if (typeof macroRecordStep === 'function') macroRecordStep(intent.id, safe);
    this.log('action', { id: intent.id, slots: safe });
    return say(a.mood || 'happy', text || 'Xong.', { action: intent.id, undo: !!a.undoable && !!this.actions.undo });
  }
  ask(m) { const s = m.missing[0], ask = SLOT_ASK[s] || { text: `Cho tôi biết ${s}?` }; this.pending = { kind: 'slot', intent: m.intent, slots: m.slots, slot: s, until: this.now() + SLOT_TTL };
    return say('think', ask.text, { chips: (ask.chips || []).map(([label, send]) => ({ label, send })) }); }
  async handle(text) {
    const raw = String(text || '').trim(); if (!raw) return say('think', 'Bạn gõ gì đó đi đã, tôi không đọc được suy nghĩ (chưa).');
    if (/^feedback:[+-]:/.test(raw)) { const ok = raw[9] === '+'; this.log('feedback', { id: raw.slice(11), ok }); return say(ok ? 'wink' : 'think', ok ? 'Cảm ơn, tôi ghi nhớ câu này trả lời được.' : 'Đã ghi lại là chưa đúng. Quản trị sẽ sửa; tạm thời thử hỏi cách khác hoặc bấm "?" cạnh mục đó.'); }
    if (/^doc:/.test(raw)) { const d = this.kb().docs.find(d => d.id === raw.slice(4)); return d ? this.docReply(d) : say('think', 'Mục này không còn.'); }
    if (/^help:/.test(raw)) { this.ctx.openHelp && this.ctx.openHelp(raw.slice(5)); return say('happy', 'Mở hướng dẫn rồi.'); }
    if (/^run:/.test(raw)) { const [, id, arg] = raw.split(':'); const it = this.intents.find(i => i.id === id); if (!it) return say('think', 'Lệnh này không có.'); const slots = {}; if (arg) { const s0 = (it.slots || [])[0]; if (s0) slots[s0] = extractSlot(s0, viNorm(arg)) ?? arg; } const missing = (it.required || []).filter(s => slots[s] === undefined); if (missing.length) return this.ask({ intent: it, slots, missing }); return this.run(it, slots); }
    const t = viNorm(raw);
    if (this.pending && this.pending.until < this.now()) this.pending = null;
    const p = this.pending;
    if (p && p.kind === 'confirm') { this.pending = null; if (NO.test(t)) return say('wink', 'Thôi, không làm nữa.'); if (YES.test(t)) return this.run(p.intent, p.slots, true); }
    if (p && p.kind === 'slot') { this.pending = null; const v = extractSlot(p.slot, t, null) ?? (p.slot === 'q' ? raw : undefined); if (v !== undefined) { const slots = { ...p.slots, [p.slot]: v }; const missing = (p.intent.required || []).filter(s => slots[s] === undefined); if (missing.length) return this.ask({ intent: p.intent, slots, missing }); return this.run(p.intent, slots); } }
    const m = matchIntent(raw, this.intents);
    if (m) { if (m.missing.length) return this.ask(m); return this.run(m.intent, m.slots); }
    return this.kbReply(raw);
  }
}
