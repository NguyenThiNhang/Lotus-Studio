import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const FILES = ['brand.js', 'canvas_tpl.js', 'studio.js', 'gen.js', 'series.js', 'bot.js', 'canva_ui.js', 'pptx.js'];
const boot = () => loadSrc(FILES, ['BOT_HELP', 'botSvg', 'botSay', 'helpButton', 'botPanel', 'botFab', 'BOT_MOODS'], { 'lotus-studio:pref': '{"market":"uk"}' });
const TOPICS = ['photos', 'market', 'whatsapp', 'templates', 'canva-gallery', 'editor-photo', 'editor-text', 'logo', 'cover', 'export', 'pptx', 'canva-fill', 'share-link', 'video'];
const textOf = n => (typeof n === 'string' ? n : (n.textContent || '') + (n.children || []).map(textOf).join(' '));

test('BOT_HELP: du 14 chu de, moi chu de co title, quip (cau treu), steps 3-7 cau tieng Viet, khong nhac gia', () => {
  const g = boot();
  for (const t of TOPICS) {
    const h = g.BOT_HELP[t]; assert.ok(h, 'thieu chu de ' + t);
    assert.ok(h.title && h.quip && Array.isArray(h.steps), t);
    assert.ok(h.steps.length >= 3 && h.steps.length <= 7, t + ' steps ' + h.steps.length);
    for (const s of [h.quip, ...h.steps]) { assert.ok(s.length > 10 && s.length < 220, t + ': ' + s); assert.doesNotMatch(s, /\$|giá|USD|GBP/i, t + ' nhac gia: ' + s); }
  }
});
test('botSvg: SVG co role=img, aria-label Lotus Bot, 4 mood cho hinh khac nhau', () => {
  const g = boot();
  assert.deepEqual([...g.BOT_MOODS], ['happy', 'wink', 'tease', 'think']);
  const svgs = g.BOT_MOODS.map(m => g.botSvg(48, m));
  for (const s of svgs) { assert.match(s, /^<svg/); assert.match(s, /role="img"/); assert.match(s, /aria-label="Lotus Bot[^"]*"/); assert.match(s, /width="48"/); }
  assert.equal(new Set(svgs).size, 4);
  assert.match(g.botSvg(32), /width="32"/);
});
test('botSay: khung thoai co linh vat (mood) va loi; helpButton: nut tron ? co aria-label theo chu de', () => {
  const g = boot();
  const say = g.botSay('tease', 'Link này mà là Canva thì tôi là hoa hồng.');
  assert.equal(say.className, 'botSay'); assert.ok(say.innerHTML.includes('<svg') || textOf(say).includes('hoa hồng'));
  assert.ok(textOf(say).includes('hoa hồng'));
  const b = g.helpButton('editor-text');
  assert.equal(b.tagName, 'button'); assert.equal(b.className, 'help'); assert.equal(b.textContent, '?');
  assert.ok(b.ariaLabel.startsWith('Lotus Bot giải thích: ') && b.ariaLabel.includes(g.BOT_HELP['editor-text'].title));
  assert.equal(g.helpButton('khong-co'), '');   // chu de khong co → khong hien nut
});
test('botPanel: hop co linh vat, o tim, danh sach chu de, noi dung buoc cua chu de dang chon; botFab tra nut noi', () => {
  const g = boot();
  const p = g.botPanel('share-link');
  assert.equal(p.className, 'botPanel');
  const txt = textOf(p);
  for (const s of g.BOT_HELP['share-link'].steps) assert.ok(txt.includes(s), s);
  assert.ok(txt.includes(g.BOT_HELP['share-link'].quip));
  for (const t of TOPICS) assert.ok(txt.includes(g.BOT_HELP[t].title), 'danh sach thieu ' + t);
  const fab = g.botFab(); assert.equal(fab.className, 'botFab'); assert.ok(fab.ariaLabel.includes('Lotus Bot'));
});
