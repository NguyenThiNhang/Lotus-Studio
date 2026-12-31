/* Lotus Bot: "sự sống" không cần máy chủ. Bảng lời theo ngữ cảnh (giờ, lễ Việt, rảnh tay, quay lại tab, copy, đêm) với ưu tiên và thời gian nghỉ
   để không lải nhải; tâm trạng theo ngày (mục tiêu ảnh chưa đủ thì càng về chiều càng lo); ngủ 23h–6h; streak có đóng băng; huy hiệu khai báo;
   "khi bạn đi vắng". Mọi thứ đọc/ghi trí nhớ trên máy (bot_memory.js). Lời vui, trêu nhẹ; không chê ai, không nhắc giá. */
const DAY_MS = 86_400_000;
/** Lễ Việt theo ngày dương: Tết và Trung thu tra bảng (âm lịch), còn lại cố định. Trả id hoặc null. */
const VN_TET = { 2026: '02-17', 2027: '02-06', 2028: '01-26', 2029: '02-13', 2030: '02-03' };
const VN_MIDAUTUMN = { 2026: '09-25', 2027: '09-15', 2028: '10-03', 2029: '09-22', 2030: '09-12' };
function vnHoliday(date) {
  const y = date.getFullYear(), md = `${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  const near = (key, before, after) => { if (!key) return false; const t = new Date(`${y}-${key}T00:00:00`), d0 = new Date(`${y}-${md}T00:00:00`); const diff = Math.round((d0 - t) / DAY_MS); return diff >= -before && diff <= after; };
  if (near(VN_TET[y], 2, 5)) return 'tet';
  if (near(VN_MIDAUTUMN[y], 1, 0)) return 'midautumn';
  return { '01-01': 'newyear', '03-08': 'women', '04-30': 'liberation', '05-01': 'labour', '06-01': 'children', '09-02': 'national', '10-20': 'vnwomen', '11-20': 'teachers', '12-24': 'christmas', '12-25': 'christmas' }[md] || null;
}
const HOLIDAY_SAY = {
  tet: ['Tết đến rồi! Khách Tây không biết mình nghỉ đâu, đăng một bài báo lịch xưởng nhé.', 'Chúc mừng năm mới, Tết này doanh số nở như sen tháng sáu.', 'Tết mà vẫn làm ảnh, chăm thế này khách nào nỡ không đặt.'],
  midautumn: ['Trung thu vui vẻ! Bánh nướng một tay, chuột một tay là chuẩn sale.', 'Trăng tròn, ảnh cũng phải tròn trịa: nhớ kiểm tra khổ 4:5.'],
  women: ['8/3 vui vẻ! Hôm nay bạn là nhân vật chính, ảnh để tôi lo (một nửa).', 'Chúc 8/3 rực rỡ như bảng màu Valentine của US.'],
  vnwomen: ['20/10 vui vẻ! Xưởng toàn tay nghề phụ nữ, bài hôm nay khoe tay nghề đi.', 'Chúc 20/10. Xoa đầu tôi một cái lấy may nào.'],
  national: ['Mùng 2/9 nghỉ lễ, mở app làm gì đấy? Thôi, đã mở thì làm cho đẹp.'], children: ['1/6 rồi, sản phẩm của mình là cho các bé, đăng bài đáng yêu nhất đi.'],
  teachers: ['20/11: hôm nay tôi làm thầy, bạn làm trò, hỏi gì cũng được.'], christmas: ['Merry Christmas! Bộ CHRISTMAS COLLECTION chắc đăng từ tháng 8 rồi nhỉ?'], newyear: ['Năm mới! Streak về 0 chưa? Chưa thì giữ lấy.'],
  liberation: ['Nghỉ lễ 30/4 mà vẫn mở app, tôi nể.'], labour: ['Ngày Lao động, bạn lao động, tôi… cũng lao động.'],
};
/** Bảng lời theo ngữ cảnh. on: time | holiday | idle | return | copy | night | section. when(ctx) lọc thêm; prio cao thắng; cooldown ms mỗi id. */
const BOT_EVENTS = [
  { id: 'holiday', on: 'holiday', prio: 9, cooldown: 12 * 3600_000, when: c => !!vnHoliday(c.date), say: c => HOLIDAY_SAY[vnHoliday(c.date)] || [] },
  { id: 'morning', on: 'time', prio: 3, cooldown: 6 * 3600_000, when: c => c.hour >= 6 && c.hour < 11, say: ['Chào buổi sáng! Khách Mỹ đang ngủ, khách Anh vừa dậy: lên bài UK trước là vừa.', 'Sáng sớm đã mở app, hôm nay chắc chốt đơn.', 'Buổi sáng tốt lành. Cà phê một tay, ảnh một tay.'] },
  { id: 'noon', on: 'time', prio: 3, cooldown: 6 * 3600_000, when: c => c.hour >= 11 && c.hour < 14, say: ['Trưa rồi, làm nốt ảnh này rồi đi ăn nhé.', 'Giờ này nắng đẹp, chụp thêm vài tấm sản phẩm đi.'] },
  { id: 'afternoon', on: 'time', prio: 3, cooldown: 6 * 3600_000, when: c => c.hour >= 14 && c.hour < 18, say: ['Chiều rồi. Khách Anh sắp tan làm, khách Mỹ sắp dậy: giờ vàng để đăng.', 'Buổi chiều nhẹ nhàng, ảnh cũng nên nhẹ nhàng: tông kem đi.'] },
  { id: 'evening', on: 'time', prio: 3, cooldown: 6 * 3600_000, when: c => c.hour >= 18 && c.hour < 23, say: ['Tối rồi, khách Mỹ đang online đấy. Bài US lên là vừa.', 'Buổi tối, đèn vàng, chọn tông màu sáng kẻo ảnh tối.'] },
  { id: 'night', on: 'night', prio: 4, cooldown: 2 * 3600_000, say: ['Khuya rồi… tôi lim dim đây, có gì cứ gõ, tôi trả lời nhỏ nhỏ.', 'Giờ này làm ảnh là chăm thật, nhưng mắt bạn cũng cần ngủ như tôi.'] },
  { id: 'idle', on: 'idle', prio: 1, cooldown: 3 * 60_000, say: ['Rảnh tay à? Thử bấm 🎲 xem ra mẫu gì.', 'Nghĩ gì mà lâu thế, hay để tôi gợi ý: hỏi tôi "hôm nay làm gì rồi".', 'Chuột đứng yên 20 giây rồi. Tôi đếm đấy.', 'Lúc rảnh thế này xoa đầu tôi một cái cũng được.', 'Bạn ngồi im, tôi cũng ngồi im, khách thì không ngồi im đâu.'] },
  { id: 'return', on: 'return', prio: 5, cooldown: 10 * 60_000, say: ['Ơ, quay lại rồi à. Tôi vẫn đứng đây, chưa héo.', 'Đi đâu về đấy? Ảnh vẫn nguyên, không ai động vào.', 'Chào mừng trở lại. Tab này nhớ bạn lắm.'] },
  { id: 'copy', on: 'copy', prio: 2, cooldown: 5 * 60_000, say: ['Chép rồi đấy, dán vào Zalo gửi khách luôn đi.', 'Ctrl+C ngọt. Giờ Ctrl+V ở đâu đó nhé.'] },
  { id: 'sec-text', on: 'section', prio: 2, cooldown: 30 * 60_000, when: c => c.section === 'text', say: ['Sửa chữ nhớ giữ số liệu đã chốt: MOQ 20, 45–60 ngày.', 'Chữ dài quá ô thì tôi tự co cỡ chữ (tối đa còn 55%), dài nữa thì cắt đuôi "…"; gọn vẫn đẹp hơn.'] },
  { id: 'sec-cover', on: 'section', prio: 2, cooldown: 30 * 60_000, when: c => c.section === 'cover', say: ['Che mặt là phép lịch sự với phụ huynh, kéo miếng che tới đúng mặt bé nhé.'] },
];
const lifePick = a => a[Math.floor(Math.random() * a.length)];
/** Chọn một lời: đúng loại sự kiện, qua bộ lọc when, hết thời gian nghỉ; ưu tiên cao thắng. Cập nhật state.last[id]. Trả {id, text} hoặc null. */
function pickMessage(ctx, state, now, events) {
  events = events || BOT_EVENTS; now = now == null ? Date.now() : now; state.last = state.last || {};
  const ok = events.filter(e => e.on === ctx.on && (!e.when || e.when(ctx)) && (state.last[e.id] == null || now - state.last[e.id] >= e.cooldown)).sort((a, b) => b.prio - a.prio);
  if (!ok.length) return null;
  const e = ok[0], say = typeof e.say === 'function' ? e.say(ctx) : e.say; if (!say || !say.length) return null;
  state.last[e.id] = now; return { id: e.id, text: lifePick(say) };
}
/** Tâm trạng theo ngày: chưa đủ mục tiêu thì sáng bình thường, trưa lo, chiều toát mồ hôi, tối hoảng; gần đủ (≥60 %) bớt một bậc; đủ thì thư giãn. */
const MOOD_LEVELS = ['calm', 'concerned', 'sweaty', 'panic'];
function dayMood(now, done, goal) {
  if (!goal) return 'calm'; if (done >= goal) return 'relaxed';
  const h = now.getHours(); let lvl = h < 12 ? 0 : h < 15 ? 1 : h < 18 ? 2 : 3;
  if (done >= goal * 0.6) lvl = Math.max(0, lvl - 1);
  return MOOD_LEVELS[lvl];
}
const lifeMood = m => ({ relaxed: 'happy', calm: 'happy', concerned: 'think', sweaty: 'dizzy', panic: 'scared' })[m] || 'happy';
function isAsleep(now) { const h = now.getHours(); return h >= 23 || h < 6; }
/* ---- streak ---- */
const dayNum = s => { const [y, m, d] = String(s).split('-').map(Number); return Date.UTC(y, m - 1, d) / DAY_MS; };
/** Cập nhật streak với ngày hôm nay (YYYY-MM-DD). Liên tiếp +1; cách một ngày dùng đóng băng nếu có; xa hơn về 1. Mỗi 7 ngày liên tiếp tặng 1 đóng băng (tối đa 1). */
function streakUpdate(s, today) {
  s = { last: '', count: 0, freeze: 0, best: 0, ...s }; if (s.last === today) return { ...s, milestone: 0 };
  let count;
  if (!s.last) count = 1; else { const gap = dayNum(today) - dayNum(s.last); if (gap === 1) count = s.count + 1; else if (gap === 2 && s.freeze > 0) { s.freeze--; count = s.count + 1; } else count = 1; }
  const out = { ...s, last: today, count, best: Math.max(s.best || 0, count), milestone: [7, 30, 100].includes(count) ? count : 0 };
  if (count > 0 && count % 7 === 0) out.freeze = Math.min(1, (out.freeze || 0) + 1);
  return out;
}
/** Gọi khi có ảnh tải xong: cập nhật streak trong trí nhớ theo ngày của đồng hồ bot; mốc 7/30/100 thì ăn mừng. */
function streakTouch() {
  if (typeof memLoad !== 'function') return 0;
  const m = memLoad(), today = dayKey(new Date(memClock.now())), s = streakUpdate(m.streak, today);
  m.streak = { last: s.last, count: s.count, freeze: s.freeze, best: s.best }; memSave();
  if (s.milestone && typeof document !== 'undefined' && !(typeof botQuiet === 'function' && botQuiet())) { const host = document.getElementById('botMascot'); if (host && typeof botBubble === 'function') document.body.append(botBubble(host, `🎉 Streak ${s.milestone} ngày! ${s.milestone === 7 ? 'Tặng bạn một lần đóng băng.' : 'Hoa sen cúi đầu.'}`)); }
  return s.milestone;
}
/* ---- huy hiệu ---- */
const hourOf = ts => new Date(ts).getHours();
const BADGES = [
  { id: 'first-export', title: 'Ảnh đầu tiên', check: m => m.events.some(e => e.t === 'export') },
  { id: 'ten-exports', title: '10 ảnh', check: m => m.events.filter(e => e.t === 'export').reduce((a, e) => a + (e.n || 1), 0) >= 10 },
  { id: 'hundred-exports', title: '100 ảnh', check: m => m.events.filter(e => e.t === 'export').reduce((a, e) => a + (e.n || 1), 0) >= 100 },
  { id: 'both-markets', title: 'Hai thị trường', check: m => ['us', 'uk'].every(k => m.events.some(e => e.t === 'export' && e.market === k)) },
  { id: 'first-fill', title: 'Điền Canva lần đầu', check: m => m.events.some(e => e.t === 'fill') },
  { id: 'first-pptx', title: 'PPTX nhiều lớp', check: m => m.events.some(e => e.t === 'pptx') },
  { id: 'streak-7', title: 'Streak 7 ngày', check: m => (m.streak.best || 0) >= 7 },
  { id: 'streak-30', title: 'Streak 30 ngày', check: m => (m.streak.best || 0) >= 30 },
  { id: 'petter', title: 'Xoa đầu 10 lần', check: m => (m.mascot.pets || 0) >= 10 },
  { id: 'thrower', title: 'Ném bot 3 lần (tôi nhớ đấy)', check: m => (m.mascot.throws || 0) >= 3 },
  { id: 'early-bird', title: 'Dậy sớm', check: m => m.events.some(e => e.t === 'export' && hourOf(e.ts) < 8) },
  { id: 'night-owl', title: 'Cú đêm', check: m => m.events.some(e => e.t === 'export' && hourOf(e.ts) >= 22) },
  { id: 'macro-maker', title: 'Tay chơi macro', check: m => Object.keys(m.macros || {}).length >= 1 },
  { id: 'explorer', title: 'Đọc 10 chủ đề hướng dẫn', check: m => Object.keys(m.explained || {}).length >= 10 },
];
/** Trao huy hiệu mới (chưa có trong trí nhớ và đã đạt). Trả danh sách huy hiệu vừa trao. */
function newBadges(mem) {
  const m = mem || (typeof memLoad === 'function' ? memLoad() : null); if (!m) return [];
  const got = [];
  for (const b of BADGES) if (!m.badges.includes(b.id) && b.check(m)) { m.badges.push(b.id); got.push(b); }
  if (got.length && typeof memSave === 'function' && !mem) memSave();
  return got;
}
/** "Khi bạn đi vắng": vắng hơn 6 giờ thì tóm tắt lần trước làm gì, streak, nhắc việc sắp tới. */
function awayReport(now, mem) {
  const m = mem || (typeof memLoad === 'function' ? memLoad() : null); if (!m || !m.lastSeen) return null;
  now = now || new Date(memClock.now()); const hours = (now.getTime() - m.lastSeen) / 3600_000; if (hours < 6) return null;
  const lastDay = new Date(m.lastSeen); lastDay.setHours(0, 0, 0, 0); const next = lastDay.getTime() + DAY_MS;
  const ex = (m.events || []).filter(e => e.t === 'export' && e.ts >= lastDay.getTime() && e.ts < next).reduce((a, e) => a + (e.n || 1), 0);
  const h = Math.round(hours), when = h >= 48 ? `${Math.round(h / 24)} ngày` : `${h} giờ`;
  const streak = m.streak && m.streak.count ? ` Streak đang ${m.streak.count} ngày${m.streak.freeze ? ' (có đóng băng)' : ''}.` : '';
  const rem = (m.reminders || []).length ? ` Có ${m.reminders.length} nhắc việc đang chờ.` : '';
  return `Bạn đi vắng ${when}. Lần trước: ${ex} ảnh đã tải.${streak}${rem} Giờ làm tiếp nhé.`;
}
/* ---- nối vào trang: chạy một lần sau DOMContentLoaded (studio.js gọi botLifeStart nếu có) ---- */
const lifeState = { last: {}, idleSince: 0, hiddenAt: 0 };
function botLifeStart() {
  if (typeof document === 'undefined' || typeof memLoad !== 'function') return;
  const host = () => document.getElementById('botMascot');
  const quiet = () => (typeof botQuiet === 'function' && botQuiet()) || !!document.querySelector('.botBubble');
  const bubble = text => { const h = host(); if (h && text && !quiet() && typeof botBubble === 'function') document.body.append(botBubble(h, text)); };
  const todayExports = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return memLoad().events.filter(e => e.t === 'export' && e.ts >= d.getTime()).reduce((a, e) => a + (e.n || 1), 0); };
  const setMood = () => { const h = host(); if (!h || document.querySelector('.botGhost') || h.classList.contains('lifted')) return; if (typeof isScared === 'function' && isScared()) return;
    const mood = isAsleep(new Date()) ? 'sleepy' : lifeMood(dayMood(new Date(), todayExports(), memLoad().goal || 0)); if (h.dataset) { if (h.dataset.mood === mood) return; h.dataset.mood = mood; } h.innerHTML = botSvg(30, mood); };
  // chào theo lễ / giờ, và báo cáo khi đi vắng
  setTimeout(() => { const away = awayReport(new Date()); const now = new Date(); const greet = pickMessage({ on: 'holiday', date: now }, lifeState) || (isAsleep(now) ? pickMessage({ on: 'night' }, lifeState) : pickMessage({ on: 'time', hour: now.getHours(), date: now }, lifeState)); bubble(away || (greet && greet.text)); setMood(); }, 2500);
  // rảnh tay 20 s → một câu (có nghỉ 3 phút)
  const touch = () => { lifeState.idleSince = Date.now(); }; ['pointermove', 'keydown', 'pointerdown', 'touchstart'].forEach(ev => document.addEventListener(ev, touch, { passive: true })); touch();
  setInterval(() => { if (document.hidden || isAsleep(new Date())) return; if (Date.now() - lifeState.idleSince > 20_000) { const m = pickMessage({ on: 'idle' }, lifeState); if (m) bubble(m.text); lifeState.idleSince = Date.now(); } }, 5000);
  // quay lại tab sau > 60 s
  document.addEventListener('visibilitychange', () => { if (document.hidden) lifeState.hiddenAt = Date.now(); else if (lifeState.hiddenAt && Date.now() - lifeState.hiddenAt > 60_000) { const m = pickMessage({ on: 'return' }, lifeState); if (m) setTimeout(() => bubble(m.text), 800); } });
  document.addEventListener('copy', () => { const m = pickMessage({ on: 'copy' }, lifeState); if (m) bubble(m.text); });
  // mở một mục trong trình sửa → lời nhắc theo mục
  document.addEventListener('toggle', e => { const d = e.target; if (!d || !d.open || !d.querySelector) return; const t = (d.querySelector('summary') || {}).textContent || ''; const sec = /^Chữ/.test(t) ? 'text' : /^Che mặt/.test(t) ? 'cover' : null; if (sec) { const m = pickMessage({ on: 'section', section: sec }, lifeState); if (m) bubble(m.text); } }, true);
  // tâm trạng theo ngày + huy hiệu mới, mỗi phút
  setInterval(() => { setMood(); const got = newBadges(); if (got.length) { if (typeof toast === 'function') toast('🏅 Huy hiệu mới: ' + got.map(b => b.title).join(', ')); memLog('badge', { ids: got.map(b => b.id) }); } }, 60_000);
}
