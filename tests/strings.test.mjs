import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';

const RE = /K-Embroidery|k-embroidery|KE Studio|ke-studio:|KE_|kho KE|kho content KE|Logo KE|MOQ là 15|15 pcs|Montserrat|Cormorant|#438D41|#243F93|#1B2A4A/i;
test('khong con chuoi KE trong app anh (tru ghi chu "goc")', () => {
  const bad = [];
  for (const f of fs.readdirSync(new URL('../src/', import.meta.url))) {
    fs.readFileSync(new URL('../src/' + f, import.meta.url), 'utf8').split('\n').forEach((ln, i) => { const t = ln.trim(); if (RE.test(ln) && !((t.startsWith('/*') || t.startsWith('//')) && /gốc/.test(ln))) bad.push(f + ':' + (i + 1) + ': ' + t.slice(0, 90)); });
  }
  assert.deepEqual(bad, []);
});
