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
