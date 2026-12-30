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
  'bot', 'lotus', 'ban', 'em', 'anh oi', 'xin', 'hoi', 'muon', 'can', 'duoc', 'khong', 'ko', 'k', 'gi', 'sao', 'de', 'o', 'dau', 'co', 'va', 'roi', 'cua', 'nay', 'kia', 'do', 'thay', 'xem']);
/** Tách âm tiết (tiếng Việt cách nhau bằng dấu cách); giữ số và ký tự & (Q&A), bỏ từ dừng. */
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
  const N = idx.docs.length, k1 = 1.2, b = 0.75;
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
  return [...score].map(([i, s]) => ({ doc: idx.docs[i], score: hits.get(i).size === qs.length ? s * 1.8 : s }))
    .sort((a, b) => b.score - a.score).slice(0, limit);
}
/** Trả lời: một mục khi vượt trội (≥1.5× mục nhì) hoặc chỉ có một; nhiều (≤3) khi sít sao; không khi trống. */
function kbAnswer(idx, q) {
  const r = kbSearch(idx, q, 3);
  if (!r.length) return { kind: 'none' };
  if (r.length === 1 || r[0].score >= 1.5 * r[1].score) return { kind: 'one', doc: r[0].doc };
  return { kind: 'many', docs: r.map(x => x.doc) };
}
