/* Lotus Studio — mẫu cố định theo series của page chính (BRAND.md mục 6), gắn thị trường: add(id, SERIES, vẽ, { market, a, b2, top }).
   Toạ độ trên khung g.W × g.H; g.B = đáy vùng vẽ (trên dải chữ chân + WhatsApp); SAFE = dải trắng đầu ảnh chứa logo (g.band()). */

// nhãn nhỏ dưới ảnh (SKETCH | REALITY, A | B) và callout có số chỉ vào chi tiết
const lbl = (g, text, cx, y, flip) => { if (!g.showText || !text) return; const w = g.width(text, 24) + 44; g.pill(flip ? g.t.paper : g.t.ink, cx - w / 2, y - 20, w, 40); g.text(text, cx, y, { size: 24, maxW: w, lines: 1, color: flip ? g.t.ink : g.t.paper }); };
const callout = (g, x, n, cx, cy, tx, ty, text) => { if (!g.showText) return; x.save(); x.strokeStyle = g.t.ink; x.lineWidth = 3; x.setLineDash([8, 6]); x.beginPath(); x.moveTo(cx, cy); x.lineTo(tx, ty); x.stroke(); x.setLineDash([]); x.fillStyle = g.t.paper; x.beginPath(); x.arc(tx, ty, 9, 0, 7); x.fill(); x.stroke(); x.restore();
  x.save(); x.fillStyle = g.t.dark ? g.t.paper : g.t.ink; x.shadowColor = 'rgba(0,0,0,.18)'; x.shadowBlur = 10; x.beginPath(); x.arc(cx, cy, 30, 0, 7); x.fill(); x.restore();
  g.text(String(n), cx, cy, { size: 30, maxW: 50, lines: 1, color: g.t.dark ? g.t.ink : g.t.paper }); if (text) g.text(text, cx, cy + 54, { kind: 'sub', size: 22, maxW: 190, lines: 1 }); };
const parts = (s, d) => { const p = String(s || '').split('|').map(v => v.trim()).filter(Boolean); return p.length > 1 ? p : d; };
const SK_RE = { us: ['SKETCH', 'REALITY'], uk: ['Sketch', 'Reality'] };

// ---------- dùng chung hai thị trường (vẽ giống nhau, chữ mặc định khác) ----------
const sketchReal = key => g => { const w = (g.W - 130) / 2, y = SAFE + 20, h = g.B - y - 250; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE);
  g.pic(50, y, w, h, 16); g.pic(g.W - 50 - w, y, w, h, 16); g.text('→', g.W / 2, y + h / 2, { size: 56, maxW: 80, lines: 1 });
  lbl(g, SK_RE[key][0], 50 + w / 2, y + h - 22); lbl(g, SK_RE[key][1], g.W - 50 - w / 2, y + h - 22);
  g.text(g.a, g.W / 2, g.B - 160, { size: 66, maxW: g.W - 120, lines: 2 }); g.text(g.b, g.W / 2, g.B - 70, { kind: 'sub', size: 36, maxW: g.W - 120, lines: 1 }); };
const production = dflt => (g, x) => { const pw = g.W * .6, y = SAFE + 20, h = g.B - y - 220; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(50, y, pw, h, 16);
  const p = parts(g.b, dflt); [0, 1, 2].forEach(i => callout(g, x, i + 1, g.W - 110, y + h * (.2 + i * .3), 50 + pw * (.78 - i * .14), y + h * (.28 + i * .22), p[i]));
  g.text(g.a, g.W / 2, g.B - 130, { size: 60, maxW: g.W - 120, lines: 1 }); g.text(g.c, g.W / 2, g.B - 60, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); };
const twoCol = (labels, flip) => g => { const y = SAFE + 150, w = (g.W - 130) / 2, h = g.B - y - 100; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE);
  g.text(g.a, g.W / 2, SAFE + 72, { size: 60, maxW: g.W - 120, lines: 1 }); g.pic(50, y, w, h, 16); g.pic(g.W - 50 - w, y, w, h, 16);
  const p = parts(g.b, labels); lbl(g, p[0], 50 + w / 2, y + h - 22, flip); lbl(g, p[1], g.W - 50 - w / 2, y + h - 22, flip);
  if (!String(g.b || '').includes('|')) g.text(g.b, g.W / 2, g.B - 50, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); };
const feedback = g => { const y = SAFE + 200, h = g.B - y - 90; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE);
  g.text(g.a, g.W / 2, SAFE + 70, { size: 60, maxW: g.W - 120, lines: 1 }); g.text(g.b, g.W / 2, SAFE + 140, { kind: 'sub', size: 34, maxW: g.W - 120, lines: 1 });
  const ctx = g.ctx; ctx.save(); ctx.translate(g.W / 2, y + h / 2); ctx.rotate(-.025); ctx.translate(-g.W / 2, -(y + h / 2)); ctx.shadowColor = 'rgba(0,0,0,.18)'; ctx.shadowBlur = 24; ctx.shadowOffsetY = 8; g.fill('#FFFFFF', 92, y - 18, g.W - 184, h + 36); ctx.shadowColor = 'transparent'; g.pic(110, y, g.W - 220, h); ctx.restore(); };
const readyShip = (shape, bandTop) => g => { const y = SAFE + (bandTop ? 150 : 140), w = (g.W - 130) / 2, h = g.B - y - 100;
  if (bandTop) { g.fill(g.t.dark ? g.t.accent : g.t.ink, 0, 0, g.W, SAFE + 120); g.text(g.a, g.W / 2, SAFE + 60, { size: 60, maxW: g.W - 120, lines: 1, color: g.t.dark ? g.t.ink : g.t.paper }); }
  else { g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.text(g.a, g.W / 2, SAFE + 68, { size: 60, maxW: g.W - 120, lines: 1 }); }
  g.pic(50, y, w, h, shape); g.pic(g.W - 50 - w, y, w, h, shape); g.text(g.b, g.W / 2, g.B - 50, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); };
const cover = (ribbon) => g => { if (ribbon) { const rh = SAFE + 130; g.fill(g.t.dark ? g.t.accent : g.t.ink, 0, 0, g.W, rh); g.text(g.c, g.W / 2, SAFE + 32, { kind: 'sub', size: 30, maxW: g.W - 120, lines: 1, color: g.t.dark ? g.t.ink : g.t.accent });
    g.text(g.a, g.W / 2, SAFE + 84, { size: 58, maxW: g.W - 120, lines: 1, color: g.t.dark ? g.t.ink : g.t.paper }); g.pic(40, rh + 24, g.W - 80, g.B - rh - 24 - 90, 16); g.text(g.b, g.W / 2, g.B - 46, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); return; }
  g.pic(0, 0, g.W, g.H); const h = g.H * .22, y = g.H * .4; if (g.showText) { g.ctx.save(); g.ctx.globalAlpha = .94; g.fill(g.t.paper, 0, y, g.W, h); g.ctx.restore(); }
  g.text(g.c, g.W / 2, y + h * .2, { kind: 'sub', size: 34, maxW: g.W - 160, lines: 1 }); g.text(g.a, g.W / 2, y + h * .52, { size: 76, maxW: g.W - 140, lines: 1 }); g.text(g.b, g.W / 2, y + h * .82, { kind: 'sub', size: 34, maxW: g.W - 160, lines: 1 }); };
const steps = (title, list) => g => { const w = g.W * .46; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(40, SAFE + 20, w, g.B - SAFE - 60, 16);
  const x0 = w + 80, cw = g.W - x0 - 40; g.text(g.a, x0 + cw / 2, SAFE + 90, { size: 48, maxW: cw, lines: 2 });
  const p = parts(g.b, list), y0 = SAFE + 220, gap = Math.min(120, (g.B - y0 - 40) / p.length);
  p.forEach((s, i) => { const y = y0 + i * gap; g.ctx.save(); g.ctx.fillStyle = g.t.dark ? g.t.paper : g.t.ink; g.ctx.beginPath(); g.ctx.arc(x0 + 24, y, 22, 0, 7); g.ctx.fill(); g.ctx.restore();
    g.text(title ? String(i + 1) : '✓', x0 + 24, y, { size: 22, maxW: 40, lines: 1, color: g.t.dark ? g.t.ink : g.t.paper }); g.text(s, x0 + 62, y, { kind: 'sub', size: 28, maxW: cw - 70, lines: 2, align: 'left', color: g.t.dark ? '#FFFFFF' : '#2B2B2B' }); }); };
const fullTag = g => { g.pic(0, 0, g.W, g.H); if (g.showText) { const w = Math.min(g.width(g.a, 46) + 130, g.W - 80); g.pill(g.t.dark ? g.t.paper : g.t.ink, (g.W - w) / 2, g.B - 150, w, 100); }
  g.text(g.a, g.W / 2, g.B - 100, { size: 46, maxW: g.W - 200, lines: 1, color: g.t.dark ? g.t.ink : g.t.paper }); g.ctx.save(); g.ctx.shadowColor = 'rgba(0,0,0,.5)'; g.ctx.shadowBlur = 10; g.text(g.b, g.W / 2, g.B - 30, { kind: 'sub', size: 30, maxW: g.W - 120, lines: 1, color: '#FFFFFF' }); g.ctx.restore(); };
const notes = (big) => g => { const px = g.W * .56, pw = g.W * .44 - 50; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE);
  g.ctx.save(); g.ctx.strokeStyle = hexA(g.t.ink, .14); g.ctx.lineWidth = 2; for (let yy = SAFE + 60; yy < g.B - 20; yy += 44) { g.ctx.beginPath(); g.ctx.moveTo(40, yy); g.ctx.lineTo(g.W - 40, yy); g.ctx.stroke(); } g.ctx.restore();
  g.pic(px, SAFE + 30, pw, (g.B - SAFE) * .5, big ? 'circle' : 16);
  g.text(g.c, 50, SAFE + 60, { kind: 'sub', size: 30, maxW: px - 90, lines: 1, align: 'left' }); g.text(g.a, 50, SAFE + 170, { size: big ? 110 : 64, maxW: px - 90, lines: 2, align: 'left' });
  g.text(g.b, 50, (SAFE + 260 + g.B) / 2, { kind: 'sub', size: 36, maxW: g.W - 100, lines: 4, align: 'left', color: g.t.dark ? g.t.paper : g.t.ink }); };   // chữ dài: màu mực cho dễ đọc trên giấy kẻ

// ---------- US – 12 mẫu ----------
add('us-sketch-reality', SERIES, sketchReal('us'), { market: 'us', a: 'FROM SKETCH TO REALITY', b2: 'From sketch to reality in 45–60 days' });
add('us-production-details', SERIES, production(['Hand smocking', 'French seams', 'Peter Pan collar']), { market: 'us', a: 'PRODUCTION DETAILS', b2: 'Hand smocking | French seams | Peter Pan collar', top: 'Low MOQs · Factory-direct · Free 2D mock-ups' });
add('us-wholesale-shipments', SERIES, fullTag, { market: 'us', a: '#WHOLESALE_SHIPMENTS', b2: 'Another boutique order on its way' });
add('us-customer-feedback', SERIES, feedback, { market: 'us', a: 'CUSTOMER FEEDBACK', b2: 'Real words from our boutique partners' });
add('us-ready-to-ship', SERIES, readyShip(16, true), { market: 'us', a: 'READY TO SHIP', b2: 'In stock now · ships in days' });
add('us-this-or-that', SERIES, twoCol(['A', 'B']), { market: 'us', a: 'THIS OR THAT', b2: 'Which one would your customers pick?' });
add('us-fabric-guide', SERIES, twoCol(['Cotton', 'Cotton-poly'], true), { market: 'us', a: 'FABRIC GUIDE', b2: 'Cotton | Cotton-poly' });
add('us-design-team', SERIES, g => { const y = SAFE + 150, w = (g.W - 100) / 3, h = g.B - y - 110; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.text(g.c, g.W / 2, SAFE + 36, { kind: 'sub', size: 30, maxW: g.W - 120, lines: 1 }); g.text(g.a, g.W / 2, SAFE + 92, { size: 56, maxW: g.W - 120, lines: 1 });
  [0, 1, 2].forEach(i => g.pic(30 + i * (w + 20), y, w, h, 14)); g.text(g.b, g.W / 2, g.B - 55, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); }, { market: 'us', a: 'YOUR DESIGN TEAM', b2: 'Your sketch, our hands · free 2D mock-up', top: 'Week theme' });
add('us-why-lotus', SERIES, steps(false, ['Low MOQ · 20 pcs/style', 'Free 2D mock-up', 'Factory-direct, hand smocked', '45–60 day lead time']), { market: 'us', a: 'WHY BRANDS CHOOSE LOTUS SMOCK', b2: 'Low MOQ · 20 pcs/style | Free 2D mock-up | Factory-direct, hand smocked | 45–60 day lead time' });
add('us-collection-cover', SERIES, cover(false), { market: 'us', a: 'NEW COLLECTION', b2: 'Let your boutique bloom', top: 'For Brands Only' });
add('us-for-brands', SERIES, fullTag, { market: 'us', a: 'FOR BRANDS ONLY', b2: 'Low MOQs · Factory-direct · Free 2D mock-ups' });
add('us-new-arrivals', SERIES, g => { const w = (g.W - 10) / 2, h = (g.B - SAFE - 10) / 2; g.band(); g.pic(0, SAFE, w, h); g.pic(w + 10, SAFE, w, h); g.pic(0, SAFE + h + 10, w, h); g.pic(w + 10, SAFE + h + 10, w, h);
  if (g.showText) { const pw = Math.min(g.width(g.a, 54) + 140, g.W - 100); g.ctx.save(); g.ctx.shadowColor = 'rgba(0,0,0,.25)'; g.ctx.shadowBlur = 20; g.pill(g.t.paper, (g.W - pw) / 2, (SAFE + g.B) / 2 - 60, pw, 120); g.ctx.restore(); }
  g.text(g.a, g.W / 2, (SAFE + g.B) / 2 - 12, { size: 54, maxW: g.W - 200, lines: 1 }); g.text(g.b, g.W / 2, (SAFE + g.B) / 2 + 34, { kind: 'sub', size: 26, maxW: g.W - 220, lines: 1 }); }, { market: 'us', a: 'NEW ARRIVALS', b2: 'Fresh smocked styles for your boutique' });

// ---------- UK/EU – 12 mẫu ----------
add('uk-heritage-cover', SERIES, g => { const y = SAFE + 20, h = g.B - y - 240; g.band(); g.fill(g.t.paper, 0, SAFE, g.W, g.B - SAFE); g.pic(140, y, g.W - 280, h, 'arch');
  g.text(g.a, g.W / 2, g.B - 150, { size: 72, maxW: g.W - 100, lines: 2 }); g.text(g.b, g.W / 2, g.B - 60, { kind: 'sub', size: 32, maxW: g.W - 120, lines: 1 }); }, { market: 'uk', a: 'Traditional Hand-Smocked Childrenswear', b2: 'Exclusively for UK & European boutiques' });
add('uk-sketch-reality', SERIES, sketchReal('uk'), { market: 'uk', a: 'From sketch to reality', b2: 'Hand smocked, hand embroidered, heirloom made' });
add('uk-production-details', SERIES, production(['Diamond smocking', 'Peter Pan collar', 'Petticoat']), { market: 'uk', a: 'The art of hand embroidery', b2: 'Diamond smocking | Peter Pan collar | Petticoat', top: 'Made by hand in Vietnam' });
add('uk-qa', SERIES, notes(true), { market: 'uk', a: 'Q&A', b2: 'What is your minimum order? 20 pieces per style, free 2D mock-up, 45–60 days.', top: 'Notes from the workshop' });
add('uk-notes', SERIES, notes(false), { market: 'uk', a: 'Notes from the workshop', b2: 'Taffeta, petticoats & Peter Pan collars, smocked by hand in Vietnam.', top: 'Est. 2010 · Vietnam' });
add('uk-how-to-order', SERIES, steps(true, ['Send your sketch', 'Free 2D mock-up', 'Sample approval', 'Bulk in 45–60 days']), { market: 'uk', a: 'HOW TO ORDER', b2: 'Send your sketch | Free 2D mock-up | Sample approval | Bulk in 45–60 days' });
add('uk-in-her-own-words', SERIES, feedback, { market: 'uk', a: 'In her own words', b2: 'From a boutique owner in the UK' });
add('uk-ready-to-ship', SERIES, readyShip('arch', false), { market: 'uk', a: 'Ready to ship', b2: 'In stock now · ships in days' });
add('uk-sibling-sets', SERIES, readyShip('arch', false), { market: 'uk', a: 'Sibling sets', b2: 'Matching smocked styles for brothers and sisters' });
add('uk-fabric-notes', SERIES, twoCol(['Taffeta', 'Cotton'], true), { market: 'uk', a: 'Fabric notes', b2: 'Taffeta | Cotton' });
add('uk-collection-cover', SERIES, cover(true), { market: 'uk', a: 'NEW COLLECTION', b2: 'Hand smocked, hand embroidered, heirloom made', top: 'Est. 2010 · Vietnam' });
add('uk-shipments', SERIES, fullTag, { market: 'uk', a: 'On its way', b2: 'Another boutique order leaving the workshop' });
