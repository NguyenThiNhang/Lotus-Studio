import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

test('build.py tao Lotus-Studio.html voi logo 4 ban va font nhung', () => {
  execFileSync('py', ['build.py'], { cwd: ROOT, stdio: 'pipe' });
  assert.ok(fs.existsSync(path.join(ROOT, 'dist', 'Lotus-Studio.html')));
  assert.ok(!fs.existsSync(path.join(ROOT, 'dist', 'KE-Studio.html')));
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  assert.equal(html, fs.readFileSync(path.join(ROOT, 'dist', 'Lotus-Studio.html'), 'utf8'));
  assert.match(html, /const LOTUS_LOGOS = \{"pink":"data:image\/png;base64,/);
  for (const k of ['navy', 'gold', 'white']) assert.match(html, new RegExp('"' + k + '":"data:image/png;base64,'));
  assert.match(html, /font-family:Alice;[^}]*data:font\/woff2;base64,/);
  assert.match(html, /font-family:"Great Vibes";[^}]*data:font\/woff2;base64,/);
  assert.match(html, /font-family:Jost;[^}]*data:font\/woff2;base64,/);
  // giao diện tiếng Việt: Be Vietnam Pro + Lora có bộ tiếng Việt (unicode-range), Jost/Alice chỉ còn cho mẫu ảnh
  assert.match(html, /font-family:"Be Vietnam Pro";font-style:normal;font-weight:600;[^}]*unicode-range:U\+0102-0103,[^}]*data:font\/woff2;base64,/);
  assert.match(html, /font-family:Lora;font-style:normal;font-weight:400 700;[^}]*unicode-range:U\+0102-0103,[^}]*data:font\/woff2;base64,/);
  assert.match(html, /--ui-sans:"Be Vietnam Pro", Jost, "Segoe UI", sans-serif; --ui-serif:Lora, Alice, Georgia, serif;/);
  assert.match(html, /body \{[^}]*font:15px\/1\.5 var\(--ui-sans\)/);
  assert.match(html, /font-family:"Amoresa Aged";src:url\(assets\/fonts\//);
  // UTM Avo (Thiên Minh, "free for everyone") nhúng sẵn 2 độ đậm dạng woff; không còn trỏ file ngoài
  assert.match(html, /font-family:"UTM Avo";font-style:normal;font-weight:400;[^}]*data:font\/woff;base64,/);
  assert.match(html, /font-family:"UTM Avo";font-style:normal;font-weight:700;[^}]*data:font\/woff;base64,/);
  assert.doesNotMatch(html, /assets\/fonts\/UTMAvo/);
  assert.match(html, /<title>Lotus Studio<\/title>/);
  assert.doesNotMatch(html, /KE_LOGO|fonts\.googleapis\.com|K-Embroidery|Montserrat|Cormorant/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets', 'logo-k-embroidery.png')));
  // giai đoạn 2: mã kho Canva, PPTX, Lotus Bot (linh vật + hướng dẫn + điền vào Canva) được ghép vào; dữ liệu tpl/ nạp lazy, không nhúng
  for (const k of ['function drawPage(', 'function canvaGallery(', 'function buildPptx(', 'function fillViaBot(', 'function botSvg(', 'const BOT_HELP', 'id="botMascot"', 'const KB_DOCS = {', 'function kbRuntimeDocs(', 'const BOT_INTENTS = [', 'class BotChat', 'const BOT_ACTIONS', 'function memImport(', 'function openPalette(', 'function pickMessage(', 'class Tour ']) assert.ok(html.includes(k), k);
  assert.doesNotMatch(html, /\/\*__(CANVAS_TPL|CANVA_UI|BOT|KB|BOT_KB|INTENTS|BOT_ACTIONS|BOT_CHAT|BOT_MEMORY|BOT_PALETTE|BOT_LIFE|BOT_TOUR|PPTX|CANVA_PUSH)__\*\//);
  assert.ok(!html.includes('pushToCanva') && !html.includes('canvaSettingsBox'), 'mã Gửi vào Canva cũ đã bỏ');
  assert.ok(html.length < 2.5e6, 'không nhúng tpl/*.json');
  for (const m of ['uk', 'us']) { const pages = JSON.parse(fs.readFileSync(path.join(ROOT, 'tpl', m + '.json'), 'utf8')); assert.ok(pages.length > 50 && pages.every(p => p.src && p.els && p.meta)); }
});

test('bundle: không có hai hàm cùng tên ở cấp ngoài (file sau sẽ đè file trước, vd nudge của phím tắt)', () => {
  const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const names = [...html.matchAll(/^(?:async )?function\s+([A-Za-z_$][\w$]*)/gm)].map(m => m[1]);
  const dup = [...new Set(names.filter((n, i) => names.indexOf(n) !== i))];
  assert.deepEqual(dup, []);
});
