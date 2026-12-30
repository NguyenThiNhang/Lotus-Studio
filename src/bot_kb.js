/* Lotus Bot: kho kiến thức tìm được bằng tiếng Việt có hoặc không dấu.
   Không AI: chuẩn hoá bỏ dấu (viNorm) dùng giống hệt lúc lập chỉ mục và lúc hỏi, xếp hạng BM25 nhỏ tự viết (vài trăm mục),
   khớp tiền tố và sai một ký tự (gõ nhầm/đảo chữ). Mục sinh lúc chạy (kbRuntimeDocs) lấy từ dữ liệu app nên luôn khớp app. */

/** Chữ thường, bỏ dấu tiếng Việt (NFD rồi bỏ dấu kết hợp), đ→d, gộp khoảng trắng. */
function viNorm(s) {
  return String(s || '').normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd')
    .replace(/\s+/g, ' ').trim();
}
/** Từ dừng ngắn: chỉ những từ đệm hay gặp trong câu hỏi; không bỏ các từ lệnh (mở, bật, tắt, đổi, tải…). */
const VI_STOP = new Set(['cho', 'toi', 'minh', 'giup', 'lam', 'nhu', 'nao', 'the', 'voi', 'la', 'cai', 'cac', 'nhe', 'oi', 'a', 'u', 'di', 'on', 'hay', 'thi', 'ma',
  'bot', 'lotus', 'ban', 'em', 'bao', 'nhieu', 'anh oi', 'xin', 'hoi', 'muon', 'can', 'duoc', 'khong', 'ko', 'k', 'gi', 'sao', 'de', 'o', 'dau', 'co', 'va', 'roi', 'cua', 'nay', 'kia', 'do', 'thay', 'xem']);
/** Tách âm tiết (tiếng Việt cách nhau bằng dấu cách); giữ số và ký tự & (Q&A), bỏ từ dừng. */
/** Như viNorm nhưng kèm bản đồ: map[i] = vị trí trong chuỗi gốc của ký tự thứ i trong chuỗi đã chuẩn hoá (để lấy lại chữ có dấu). */
function viNormMap(s) {
  const raw = String(s || ''), out = [], map = [];
  for (let i = 0; i < raw.length; i++) {
    const n = raw[i].normalize('NFC').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/đ/g, 'd');
    for (const ch of n) { const c = /\s/.test(ch) ? ' ' : ch; if (c === ' ' && (!out.length || out[out.length - 1] === ' ')) continue; out.push(c); map.push(i); }
  }
  while (out.length && out[out.length - 1] === ' ') { out.pop(); map.pop(); }
  return { norm: out.join(''), map };
}
function viTokens(s) {
  return viNorm(s).split(/[^a-z0-9&:]+/).filter(t => t && !VI_STOP.has(t));
}

const KB_FIELDS = { title: 3, aliases: 2.5, tags: 2, body: 1 };
/** Lập chỉ mục BM25 theo trường có trọng số. docs: [{id,title,aliases[],tags[],body}]. */
function kbIndex(docs) {
  const terms = new Map();            // term → Map(docIdx → weighted tf)
  const len = [];
  docs.forEach((d, i) => {
    let n = 0;
    for (const [f, w] of Object.entries(KB_FIELDS)) {
      const v = d[f]; const txt = Array.isArray(v) ? v.join(' ') : (v || '');
      for (const t of viTokens(txt)) { n++; let m = terms.get(t); if (!m) terms.set(t, m = new Map()); m.set(i, (m.get(i) || 0) + w); }
    }
    len.push(n || 1);
  });
  const avg = len.reduce((a, b) => a + b, 0) / (len.length || 1);
  return { docs, terms, len, avg, vocab: [...terms.keys()] };
}
/** Khoảng cách Damerau–Levenshtein tối đa 1 (chèn/xoá/thay/đảo một ký tự)? */
function near1(a, b) {
  if (a === b) return true;
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > 1) return false;
  if (la === lb) {
    let diff = [];
    for (let i = 0; i < la; i++) if (a[i] !== b[i]) { diff.push(i); if (diff.length > 2) return false; }
    return diff.length === 1 || (diff.length === 2 && diff[1] === diff[0] + 1 && a[diff[0]] === b[diff[1]] && a[diff[1]] === b[diff[0]]);
  }
  const [s, l] = la < lb ? [a, b] : [b, a];
  let i = 0, j = 0, skipped = false;
  while (i < s.length && j < l.length) { if (s[i] === l[j]) { i++; j++; } else { if (skipped) return false; skipped = true; j++; } }
  return true;
}
/** Các term trong chỉ mục khớp với một từ hỏi: chính xác 1, tiền tố 0.6 (từ hỏi ≥3 ký tự), sai một ký tự 0.5 (từ ≥4 ký tự). */
function expandTerm(idx, q) {
  const out = new Map();
  if (idx.terms.has(q)) out.set(q, 1);
  for (const t of idx.vocab) {
    if (out.has(t)) continue;
    if (q.length >= 3 && t.startsWith(q)) out.set(t, 0.6);
    else if (q.length >= 4 && t.length >= 4 && near1(q, t)) out.set(t, 0.5);
  }
  return out;
}
/** Tìm: trả [{doc, score}] giảm dần; mục khớp đủ mọi từ hỏi được nhân 1.8. */
function kbSearch(idx, q, limit = 5) {
  const qs = [...new Set(viTokens(q))];
  if (!qs.length || !idx.docs.length) return [];
  const N = idx.docs.length, k1 = 1.2, b = 0.4;   // b thấp: mục ngắn không được lợi quá nhiều
  const nq = viTokens(q).join(' ');
  const score = new Map(), hits = new Map();
  for (const qt of qs) {
    for (const [t, w] of expandTerm(idx, qt)) {
      const post = idx.terms.get(t); const df = post.size;
      const idf = Math.log(1 + (N - df + 0.5) / (df + 0.5));
      for (const [i, tf] of post) {
        const s = idf * (tf * (k1 + 1)) / (tf + k1 * (1 - b + b * idx.len[i] / idx.avg)) * w;
        score.set(i, (score.get(i) || 0) + s);
        let h = hits.get(i); if (!h) hits.set(i, h = new Set()); h.add(qt);
      }
    }
  }
  // khớp đủ mọi từ hỏi ×1.8; tiêu đề hoặc alias chứa nguyên cụm hỏi ×1.6 (cụm lệnh/alias viết đúng thắng mục chỉ nhắc tới)
  // ...hoặc câu hỏi chứa trọn một alias ≥2 âm tiết (người dùng gõ đúng cụm quen thuộc kèm thêm chữ)
  const phrase = i => { const d = idx.docs[i]; const T = viTokens(d.title).join(' '), al = (d.aliases || []).map(a => viTokens(a).join(' '));
    return nq.length >= 4 && (T.includes(nq) || al.some(a => a.includes(nq)) || al.some(a => a.includes(' ') && (' ' + nq + ' ').includes(' ' + a + ' '))); };
  // doc.weight (mặc định 1) hạ ưu tiên mục phụ (từng bước hướng dẫn) để mục viết tay thắng khi ngang điểm
  return [...score].map(([i, s]) => ({ doc: idx.docs[i], score: s * (hits.get(i).size === qs.length ? 1.8 : 1) * (phrase(i) ? 1.6 : 1) * (idx.docs[i].weight || 1) }))
    .sort((a, b) => b.score - a.score).slice(0, limit);
}
/** Trả lời: một mục khi vượt trội (≥1.5× mục nhì) hoặc chỉ có một; nhiều (≤3) khi sít sao; không khi trống. */
function kbAnswer(idx, q) {
  const r = kbSearch(idx, q, 3);
  if (!r.length) return { kind: 'none' };
  if (r.length === 1 || r[0].score >= 1.5 * r[1].score) return { kind: 'one', doc: r[0].doc };
  // các ứng viên cùng trỏ về một hành động/chủ đề hướng dẫn (mục chính + từng bước của nó) thì coi là một
  if (r[0].doc.action && r.every(x => x.doc.action === r[0].doc.action)) return { kind: 'one', doc: r[0].doc };
  return { kind: 'many', docs: r.map(x => x.doc) };
}

/* ---- Mục sinh lúc chạy từ dữ liệu của app, nên luôn khớp app: mùa lễ và câu chữ theo mùa, bảng màu, bố cục, kiểu chữ,
   hoạ tiết, chủ đề hướng dẫn (và từng bước), mã lỗi của Lotus Bot, loạt bài UK, khổ. Thiếu dữ liệu nào thì bỏ qua phần đó. ---- */
const KB_UK_SERIES = ['Teaser', 'Full image', 'Letter', 'Photo + caption', 'Why choose', 'USP', 'CTA', 'Q&A', 'How to order', 'QC', 'Product',
  'Common problems', 'Sourcing', 'Collage', 'In store', 'Story', 'Collection', 'Swatches'];
const KB_SERIES_HINT = { Teaser: 'bài nhá hàng trước bộ sưu tập', 'Full image': 'một ảnh toàn khung, chữ ít', Letter: 'thư ngỏ gửi boutique', 'Photo + caption': 'ảnh kèm chú thích ngắn',
  'Why choose': 'vì sao chọn Lotus', USP: 'điểm mạnh riêng (tay nghề, MOQ, mock-up)', CTA: 'lời mời nhắn WhatsApp', 'Q&A': 'một câu hỏi, một câu trả lời', 'How to order': 'bốn bước đặt hàng',
  QC: 'kiểm tra chất lượng', Product: 'giới thiệu một sản phẩm', 'Common problems': 'vấn đề boutique hay gặp và cách Lotus xử lý', Sourcing: 'tìm xưởng và nguồn vải', Collage: 'ghép nhiều ảnh',
  'In store': 'sản phẩm trên kệ cửa hàng khách', Story: 'kể chuyện kiểu ghi chú iPhone', Collection: 'bộ sưu tập (Blush in Bloom)', Swatches: 'bảng mẫu vải' };
function kbRuntimeDocs() {
  // const/let ở mức script không nằm trên globalThis, nên đọc từng tên bằng typeof
  const g = {
    MARKETS: typeof MARKETS !== 'undefined' ? MARKETS : null, SK_NAMES: typeof SK_NAMES !== 'undefined' ? SK_NAMES : null, TS_NAMES: typeof TS_NAMES !== 'undefined' ? TS_NAMES : null,
    DC_NAMES: typeof DC_NAMES !== 'undefined' ? DC_NAMES : null, BOT_HELP: typeof BOT_HELP !== 'undefined' ? BOT_HELP : null, BOT_ERRORS: typeof BOT_ERRORS !== 'undefined' ? BOT_ERRORS : null,
    FORMATS: typeof FORMATS !== 'undefined' ? FORMATS : null,
  };
  const out = [], push = d => out.push({ tags: [], aliases: [], action: null, topic: 'app-data', ...d });
  const markets = g.MARKETS || {};
  for (const [mid, m] of Object.entries(markets)) {
    const M = mid.toUpperCase();
    for (const [sid, s] of Object.entries(m.seasons || {})) {
      if (sid === 'all') continue;
      push({ id: `season-${mid}-${sid}`, title: `Mùa ${s.name} (${M})`, tags: ['mùa', mid], aliases: [`${sid} ${mid}`, `${viNorm(s.name)} ${mid}`, 'mua le'],
        body: `Tiêu đề gợi ý: ${(s.heads || []).join(' · ')}. Dòng phụ: ${(s.subs || []).join(' · ')}. Dòng nhỏ trên: ${(s.tops || []).join(' · ')}. Bảng màu đi kèm: ${(s.pals || []).join(', ')}. Chọn trong "Thị trường, khổ và tông màu" khi đang ở ${M}.` });
    }
    for (const t of m.themes || []) push({ id: `theme-${mid}-${t.id}`, title: `Tông màu ${t.name} (${M})`, tags: ['màu', mid], aliases: [`${viNorm(t.name)} ${mid}`, `bang mau ${t.id}`],
      body: `Nền ${t.bg}, chữ ${t.fg}, nhấn ${t.accent}${t.dark ? ', nền tối (dùng logo trắng)' : ''}. Áp cho nhóm Khám phá và Series page; mẫu Canva giữ màu gốc.` });
    const lines = m.lines || [], subs = m.subs || [], tops = m.tops || [];
    if (lines.length) push({ id: `copy-${mid}-lines`, title: `Câu tiêu đề có sẵn (${M})`, tags: ['nội dung', mid], aliases: [`tieu de ${mid}`, `cau co san ${mid}`], body: lines.join(' · ') });
    if (subs.length) push({ id: `copy-${mid}-subs`, title: `Dòng phụ có sẵn (${M})`, tags: ['nội dung', mid], aliases: [`dong phu ${mid}`, `sub ${mid}`], body: subs.join(' · ') });
    if (tops.length) push({ id: `copy-${mid}-tops`, title: `Dòng nhỏ trên có sẵn (${M})`, tags: ['nội dung', mid], aliases: [`dong nho ${mid}`, `kicker ${mid}`], body: tops.join(' · ') });
  }
  for (const [k, v] of Object.entries(g.SK_NAMES || {})) push({ id: `layout-${k}`, title: `Bố cục ${v}`, tags: ['bố cục', 'khám phá'], aliases: [viNorm(v), `bo cuc ${k}`],
    body: `Bố cục "${v}" trong nhóm Khám phá. Đổi riêng bố cục bằng nút ở mục "Đổi từng phần của mẫu", hoặc 🎲 để đổi cả mẫu.` });
  for (const [k, v] of Object.entries(g.TS_NAMES || {})) push({ id: `textstyle-${k}`, title: `Kiểu chữ ${v}`, tags: ['kiểu chữ', 'khám phá'], aliases: [viNorm(v), `kieu chu ${k}`],
    body: `Kiểu chữ "${v}" trong nhóm Khám phá: cách xếp tiêu đề, dòng phụ và dòng nhỏ trên. Đổi riêng kiểu chữ ở mục "Đổi từng phần của mẫu".` });
  for (const [k, v] of Object.entries(g.DC_NAMES || {})) push({ id: `decor-${k}`, title: `Hoạ tiết ${v}`, tags: ['hoạ tiết', 'khám phá'], aliases: [viNorm(v), `hoa tiet ${k}`],
    body: `Hoạ tiết "${v}" vẽ quanh ảnh hoặc nền trong nhóm Khám phá. Lấy cảm hứng từ vải và đường smock của Lotus. Đổi riêng ở mục "Đổi từng phần của mẫu".` });
  for (const [k, h] of Object.entries(g.BOT_HELP || {})) {
    push({ id: `help-${k}`, title: h.title, tags: ['hướng dẫn'], aliases: [viNorm(h.title), `huong dan ${k}`], action: `help:${k}`, weight: 0.9, body: (h.steps || []).map((s, i) => `${i + 1}. ${s}`).join('\n') });
    (h.steps || []).forEach((s, i) => push({ id: `help-${k}-${i + 1}`, title: `${h.title}: bước ${i + 1}`, tags: ['hướng dẫn'], aliases: [viNorm(s).slice(0, 40), `${viNorm(h.title)} buoc ${i + 1}`], action: `help:${k}`, weight: 0.6, body: s }));
  }
  for (const [code, [quip, how]] of Object.entries(g.BOT_ERRORS || {})) push({ id: `error-${code}`, title: `Lỗi ${code.replace(/_/g, ' ')}`, tags: ['lỗi', 'bot'], aliases: [`loi ${code.replace(/_/g, ' ')}`, code], body: `${quip} ${how}` });
  if (g.MARKETS) for (const s of KB_UK_SERIES) push({ id: `series-uk-${viNorm(s).replace(/[^a-z0-9]+/g, '-')}`, title: `Loạt bài ${s} (UK)`, tags: ['canva', 'uk', 'loạt'], aliases: [viNorm(s), `loat ${viNorm(s)}`],
    body: `Loạt "${s}" trong kho mẫu Canva UK: ${KB_SERIES_HINT[s] || ''}. Bấm tên loạt ở dãy nút trên kho mẫu, hoặc bảo tôi "mở loạt ${s}".` });
  for (const [k, [w, h]] of Object.entries(g.FORMATS || {})) push({ id: `format-${k.replace(':', '-')}`, title: `Khổ ${k} (${w}×${h})`, tags: ['khổ'], aliases: [`kho ${k}`, `${w}x${h}`],
    body: `Khổ ${k}: ${w}×${h}, xuất gấp đôi (${w * 2}×${h * 2}). ${k === '4:5' ? 'Khổ chuẩn bài đăng của Lotus.' : k === '9:16' ? 'Cho story và Reels.' : 'Ảnh vuông.'}` });
  return out;
}
