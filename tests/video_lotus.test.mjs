// Engine video dựng lại từ 34 video thành phẩm của Lotus (31/12/2026): nhịp cắt, chuyển cảnh, chữ, outro theo đúng bản Lotus,
// không còn hiệu ứng kiểu KE (glitch, whip, flash, spin, sọc, vệt sáng, hạt phim...). Viết đỏ trước rồi mới sửa engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { loadSrc } from './load.mjs';

const ENG = fs.readFileSync(new URL('../video/src/engine.js', import.meta.url), 'utf8');
const NAMES = ['PACES', 'TRANS', 'SEG_FX', 'LOOKS', 'TEXT_STYLES', 'TEXT_ANIMS', 'INTROS', 'OUTROS', 'MOVES', 'CENTROIDS', 'generate', 'layout', 'totalLength', 'HOOKS', 'CAPTIONS', 'OUTRO_LINES', 'TYPES'];
function eng() {
  // engine.js không nằm trong src/: nạp qua sandbox của load.mjs bằng cách ghi tạm vào src rồi xoá
  const tmp = new URL('../src/_engine_tmp.js', import.meta.url);
  fs.writeFileSync(tmp, 'const BRAND = {dark:"#011E46", accent:"#D3215C", whatsappIcon:"#25D366", number:"", logo:{left:80, top:70, width:430, opacity:.95}, whatsapp:{right:80, top:110, size:32, opacity:.8}};\nconst ASSETS = {};\nconst AI = {on:false};\n' + ENG.replace('/*__CLASSIFIER__*/', 'const CLASSIFIER = {};'));
  try { return loadSrc(['_engine_tmp.js'], NAMES, {}, {MB: {}}); } finally { fs.unlinkSync(tmp); }
}
const clip = (id, duration, type, fps = 30) => ({id, duration, type, fps, motion: Array.from({length: Math.ceil(duration * 2)}, (_, i) => 5 + (i % 4)), photo: false});
const CLIPS = [clip('a', 30, 'B'), clip('b', 25, 'C', 60), clip('c', 18, 'A'), clip('d', 40, 'D')];
const lens = e => e.body.map(s => s.len);
const median = a => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };

test('khong con hieu ung kieu KE trong engine video', () => {
  const g = eng();
  for (const k of ['whip', 'flash', 'spin', 'glitch', 'blinds', 'iris', 'wipe', 'zoom', 'push', 'slide']) assert.ok(!(k in g.TRANS), 'TRANS con ' + k);
  for (const k of ['punch', 'flashIn', 'shake', 'bw', 'mirror']) assert.ok(!(k in g.SEG_FX), 'SEG_FX con ' + k);
  for (const k of ['warm', 'golden', 'contrast', 'faded', 'cinema', 'teal', 'mono']) assert.ok(!(k in g.LOOKS), 'LOOKS con ' + k);
  for (const k of ['stack', 'bar', 'band', 'duo', 'tag', 'box', 'marker', 'pill', 'outline']) assert.ok(!(k in g.TEXT_STYLES), 'TEXT_STYLES con ' + k);
  for (const k of ['dark', 'stripes', 'wipe', 'zoom']) assert.ok(!(k in g.INTROS), 'INTROS con ' + k);
  for (const k of ['cta', 'red', 'stack', 'site']) assert.ok(!(k in g.OUTROS), 'OUTROS con ' + k);
  for (const k of ['push', 'drift', 'tiltUp', 'tiltDown']) assert.ok(!(k in g.MOVES), 'MOVES con ' + k);
  assert.doesNotMatch(ENG, /FX_NAMES|letterbox|leak|grain|vignette|intensityName/);
  assert.deepEqual(Object.keys(g.PACES), ['slow', 'mid', 'fast']);
  assert.ok('cut' in g.TRANS && 'fade' in g.TRANS && 'dip' in g.TRANS);
  assert.ok('card' in g.OUTROS && 'split' in g.OUTROS && 'wash' in g.OUTROS);
  assert.ok('caption' in g.TEXT_STYLES && 'plate' in g.TEXT_STYLES && 'small' in g.TEXT_STYLES && 'title' in g.TEXT_STYLES);
  assert.doesNotMatch(ENG, /15%|DISCOUNT/i, 'outro khong ghi giam gia');
  assert.ok(g.OUTRO_LINES.length >= 2 && g.HOOKS.length >= 5 && g.CAPTIONS.length >= 5);
  for (const t of [...g.HOOKS, ...g.CAPTIONS, ...g.OUTRO_LINES]) assert.doesNotMatch(t, /\$|£|€|\d+ ?%|price/i, t);
});

test('bo phan loai dung tam cum do tren canh Lotus', () => {
  const g = eng(); const C = g.CENTROIDS;
  assert.ok(C.A[0] < 4 && C.B[0] > 8 && C.B[0] < 16 && C.C[0] > 18, JSON.stringify(C));
  assert.ok(Math.abs(C.mean[0] - 15.46) < .1);
});

test('nhip thong tha: it canh, canh dai, chi cat thang va mo chong', () => {
  const g = eng();
  for (let seed = 1; seed <= 30; seed++) {
    const e = g.generate(seed, CLIPS, {pace: 'slow', outro: true});
    assert.ok(e.body.length >= 1 && e.body.length <= 4, 'so canh ' + e.body.length);
    assert.ok(median(lens(e)) >= 5, 'canh ngan: ' + lens(e));
    const T = g.totalLength(e.body); assert.ok(T >= 15 && T <= 42, 'tong ' + T);
    for (const s of e.body) { assert.ok(['cut', 'fade'].includes(s.trans)); assert.ok(['still', 'zoomIn', 'zoomOut'].includes(s.move)); assert.equal(s.fx, 'none'); }
    assert.equal(e.pace, 'slow'); assert.ok(!e.fx || !Object.values(e.fx).some(Boolean));
  }
});

test('nhip vua (mac dinh): 6-12 canh ~2 s, phan lon cat thang', () => {
  const g = eng(); let cuts = 0, all = 0;
  for (let seed = 1; seed <= 30; seed++) {
    const e = g.generate(seed, CLIPS, {outro: true});
    assert.ok(e.body.length >= 5 && e.body.length <= 13, 'so canh ' + e.body.length);
    const m = median(lens(e)); assert.ok(m >= 1.4 && m <= 4.5, 'median ' + m);
    const T = g.totalLength(e.body); assert.ok(T >= 16 && T <= 34, 'tong ' + T);
    e.body.forEach((s, i) => { if (i) { all++; if (s.trans === 'cut') cuts++; } assert.ok(['cut', 'fade', 'dip'].includes(s.trans)); });
    assert.equal(e.pace, 'mid');
  }
  assert.ok(cuts / all >= .6, 'ty le cat thang ' + (cuts / all));
});

test('nhip nhanh: canh dau 3-5 s roi nhat cat 0.4-0.9 s, chi cat thang', () => {
  const g = eng();
  for (let seed = 1; seed <= 30; seed++) {
    const e = g.generate(seed, CLIPS, {pace: 'fast', outro: true});
    assert.ok(e.body.length >= 14, 'so canh ' + e.body.length);
    assert.ok(e.body[0].len >= 2.5 && e.body[0].len <= 5.5, 'canh dau ' + e.body[0].len);
    const rest = lens(e).slice(1); assert.ok(median(rest) <= .95 && median(rest) >= .35, 'median ' + median(rest));
    for (const s of e.body) { assert.equal(s.trans, 'cut'); assert.equal(s.speed, 1); }
    const T = g.totalLength(e.body); assert.ok(T >= 16 && T <= 40, 'tong ' + T);
  }
});

test('chu: caption hong, hook o hong dau video, loat 365 co dem; outro the kem 2.8 s; intro khong nen toi', () => {
  const g = eng();
  const e = g.generate(5, CLIPS, {outro: true, intro: true, dayNo: '27', hook: true, account: 'lotussmockfactory', watermark: false});
  assert.equal(e.outro.dur, 2.8); assert.ok(['card', 'split', 'wash'].includes(e.outro.style));
  assert.ok(['logo', 'card'].includes(e.intro.style));
  const small = e.texts.find(t => t.style === 'small'); assert.ok(small && /27 \/ 365/.test(small.text), JSON.stringify(e.texts));
  const plate = e.texts.find(t => t.style === 'plate'); assert.ok(plate && g.HOOKS.includes(plate.text) && plate.start < 1 && plate.end <= 6);
  for (const t of e.texts) assert.ok(['fade', 'rise', 'none', 'type', 'words'].includes(t.anim), t.anim);
  const e2 = g.generate(6, CLIPS, {outro: true, hair: 'bishop', account: 'x'});
  assert.ok(e2.texts.some(t => t.style === 'title' && /Bishop/.test(t.text)) && e2.texts.some(t => t.style === 'account'));
  const e3 = g.generate(7, CLIPS, {outro: true});
  assert.ok(e3.texts.some(t => t.style === 'caption' && g.CAPTIONS.includes(t.text)));
  const L = g.layout(e); assert.ok(L.total > L.bodyEnd && L.introEnd > 0);
});

test('anh tinh: vua khung, chi zoom/lia nhe; clip 60 fps nhip vua co the quay cham', () => {
  const g = eng();
  const photos = [{...clip('p', 4, 'A'), photo: true}, {...clip('q', 4, 'A'), photo: true}, clip('b', 25, 'C', 60)];
  let slow = 0;
  for (let seed = 1; seed <= 40; seed++) {
    const e = g.generate(seed, photos, {outro: true});
    for (const s of e.body) { if (s.clip === 'p' || s.clip === 'q') { assert.equal(s.fit, 'contain'); assert.ok(s.amt <= .06); assert.ok(['still', 'zoomIn', 'zoomOut', 'panL', 'panR'].includes(s.move)); } if (s.speed === .5) slow++; }
  }
  assert.ok(slow > 0, 'khong co doan quay cham nao');
});
