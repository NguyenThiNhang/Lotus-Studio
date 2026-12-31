import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadSrc } from './load.mjs';

const g = loadSrc(['bot_kb.js'], ['viNorm', 'viTokens', 'kbIndex', 'kbSearch', 'kbAnswer']);
const DOCS = [
  { id: 'export', title: 'Tải ảnh này', aliases: ['tai anh', 'luu anh', 'download'], tags: ['xuất'], body: 'Bấm nút Tải ảnh này để lưu JPG 2160×2700 về máy.' },
  { id: 'market', title: 'Đổi thị trường US / UK', aliases: ['doi sang us', 'doi sang uk', 'chuyen thi truong'], tags: ['thị trường'], body: 'Chip 🇺🇸 US và 🇬🇧 UK đổi bảng màu, font, logo và kho mẫu.' },
  { id: 'canva', title: 'Điền vào Canva', aliases: ['dien canva', 'nho bot dien'], tags: ['canva'], body: 'Dán link thiết kế Canva đã bật chia sẻ rồi bấm nút Nhờ Lotus Bot.' },
  { id: 'wa', title: 'Số WhatsApp và tên sale', aliases: ['whatsapp', 'so dien thoai'], tags: ['logo'], body: 'Mỗi sale tự nhập số, app nhớ trên máy.' },
  { id: 'uk', title: 'Quy tắc màu UK', aliases: ['mau uk', 'navy vang'], tags: ['uk', 'màu'], body: 'Navy và vàng cam chỉ làm màu chữ và điểm nhấn, tổng thể sáng.' },
];

test('viNorm bỏ dấu, đ→d, gộp khoảng trắng, NFD = NFC', () => {
  assert.equal(g.viNorm('Tải  ảnh'), 'tai anh');
  assert.equal(g.viNorm('Đổi thị trường'), 'doi thi truong');
  assert.equal(g.viNorm('Tải ảnh'.normalize('NFD')), g.viNorm('Tải ảnh'.normalize('NFC')));
  assert.equal(g.viNorm('  Q&A  '), 'q&a');
});

test('viTokens bỏ stopword ngắn, giữ số và từ lệnh', () => {
  assert.deepEqual([...g.viTokens('cho tôi tải 5 ảnh uk nhé')], ['tai', '5', 'anh', 'uk']);
  assert.deepEqual([...g.viTokens('mở mục chữ')], ['mo', 'muc', 'chu']);
  assert.deepEqual([...g.viTokens('cho tôi với nhé')], []);
});

test('kbSearch: không dấu, prefix, fuzzy và trọng số alias', () => {
  const idx = g.kbIndex(DOCS);
  assert.equal(g.kbSearch(idx, 'tai anh uk')[0].doc.id, 'export');
  assert.equal(g.kbSearch(idx, 'cnava')[0].doc.id, 'canva');          // đảo chữ
  assert.equal(g.kbSearch(idx, 'what')[0].doc.id, 'wa');              // tiền tố
  assert.equal(g.kbSearch(idx, 'doi sang us')[0].doc.id, 'market');
  assert.ok(g.kbSearch(idx, 'tai anh').every(r => r.score > 0));
});

test('kbAnswer: một / nhiều / không', () => {
  const idx = g.kbIndex(DOCS);
  assert.equal(g.kbAnswer(idx, 'dien vao canva').kind, 'one');
  assert.equal(g.kbAnswer(idx, 'dien vao canva').doc.id, 'canva');
  const many = g.kbAnswer(idx, 'mau');                                 // màu UK vs. kho mẫu: nhiều ứng viên
  assert.ok(many.kind === 'many' || many.kind === 'one');
  if (many.kind === 'many') assert.ok(many.docs.length >= 2 && many.docs.length <= 3);
  assert.equal(g.kbAnswer(idx, '').kind, 'none');
  assert.equal(g.kbAnswer(idx, 'cho tôi với').kind, 'none');
  assert.equal(g.kbAnswer(idx, 'xyzxyz').kind, 'none');
});

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const KB = JSON.parse(fs.readFileSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'kb', 'kb.json'), 'utf8'));

test('kb.json: ≥170 mục, id duy nhất, mỗi mục ≥2 aliases', () => {
  assert.ok(KB.docs.length >= 170, 'docs ' + KB.docs.length);
  assert.equal(new Set(KB.docs.map(d => d.id)).size, KB.docs.length);
  for (const d of KB.docs) assert.ok(d.aliases.length >= 2 && d.body && d.title, d.id);
  assert.match(KB.version, /^[0-9a-f]{8}$/);
});

test('kbRuntimeDocs sinh ≥100 mục từ dữ liệu app; cộng kb.json ≥300', () => {
  const g2 = loadSrc(['brand.js', 'gen.js', 'bot.js', 'lotus_bot.js', 'bot_kb.js'], ['kbRuntimeDocs', 'kbIndex', 'kbSearch']);
  const rt = [...g2.kbRuntimeDocs()];
  assert.ok(rt.length >= 100, 'runtime ' + rt.length);
  assert.equal(new Set(rt.map(d => d.id)).size, rt.length);
  for (const d of rt) assert.ok(d.id && d.title && d.body && d.aliases.length >= 1, JSON.stringify(d).slice(0, 80));
  const all = [...KB.docs, ...rt];
  assert.ok(all.length >= 300, 'tổng ' + all.length);
  const idx = g2.kbIndex(all);
  assert.equal(g2.kbSearch(idx, 'dang nhap canva')[0].doc.id, 'canva-login');
  assert.equal(g2.kbSearch(idx, 'share link')[0].doc.id, 'canva-login');
  // quy tắc tài khoản: thiết kế của ai thì người đó đăng nhập; file mới của chính mình → dán link là xong, link edit của người khác không đủ
  assert.equal(g2.kbSearch(idx, 'tao file moi roi dan link')[0].doc.id, 'canva-quy-tac-tai-khoan');
  assert.equal(g2.kbSearch(idx, 'link edit cua nguoi khac')[0].doc.id, 'canva-quy-tac-tai-khoan');
  assert.equal(g2.kbSearch(idx, 'id ung dung khach khong hop le')[0].doc.id, 'canva-id-ung-dung');
  assert.equal(g2.kbSearch(idx, 'may khac khong vao duoc')[0].doc.id, 'canva-id-ung-dung');
  assert.equal(g2.kbSearch(idx, 'phien chung cua xuong')[0].doc.id, 'canva-phien-chung');
  assert.equal(g2.kbSearch(idx, 'file xuong chia se')[0].doc.id, 'canva-phien-chung');
  assert.equal(g2.kbSearch(idx, 'bien the mau')[0].doc.id, 'canva-bien-the');
  assert.equal(g2.kbSearch(idx, 'logo bi chen chu')[0].doc.id, 'canva-chu-dai-logo-sach');
  // kết quả chạy thử thật 31/12/2026: đăng nhập + điền vào file trắng đã kiểm, hỏi "đã test chưa" ra đúng mục
  assert.equal(g2.kbSearch(idx, 'da test chua')[0].doc.id, 'canva-da-thu-that');
  assert.equal(g2.kbSearch(idx, 'popup bi chan')[0].doc.id, 'canva-da-thu-that');
  assert.match(g2.kbSearch(idx, 'valentine us')[0].doc.id, /^season-us-valentine/);
  assert.match(g2.kbSearch(idx, 'loi share required')[0].doc.id, /err-share-required|error-share_required/);
  assert.match(g2.kbSearch(idx, 'hoa tiet gingham')[0].doc.id, /decor-gingham/);
});

test('kbRuntimeDocs không có dữ liệu app thì trả mảng rỗng, không ném lỗi', () => {
  const g3 = loadSrc(['bot_kb.js'], ['kbRuntimeDocs']);
  assert.deepEqual([...g3.kbRuntimeDocs()], []);
});
