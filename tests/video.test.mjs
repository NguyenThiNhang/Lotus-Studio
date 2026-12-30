import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';

const RE = /K-Embroidery|k-embroidery|KE Studio|KE_|ke_[a-z]|ke-studio|kembroidery|15 pcs|MOQ 15|montserrat|#438D41|#243F93|#1B2A4A|#14203A/i;
const files = ['video/src/engine.js', 'video/src/ui.js', 'video/src/media.js', 'video/src/capcut.js', 'video/src/capcut_fix.js', 'video/src/style.html', 'video/src/video.html', 'build.py'];
test('module video khong con chuoi KE, co MOQ 20 va lotussmock.com, js hop le', () => {
  const bad = [];
  for (const f of files) fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8').split('\n').forEach((ln, i) => { const t = ln.trim(); if (RE.test(ln) && !(/gốc/.test(ln) && (t.startsWith('/*') || t.startsWith('//') || t.startsWith('#') || t.startsWith('*') || f === 'build.py' && i < 4))) bad.push(f + ':' + (i + 1) + ': ' + t.slice(0, 100)); });
  assert.deepEqual(bad, []);
  const eng = fs.readFileSync(new URL('../video/src/engine.js', import.meta.url), 'utf8');
  assert.match(eng, /MOQ 20 pcs\/style/); assert.match(eng, /lotussmock\.com/); assert.match(eng, /lotus_marks/); assert.match(eng, /lotus-studio:pref/);
  for (const f of files.filter(f => f.endsWith('.js'))) execFileSync('node', ['--check', new URL('../' + f, import.meta.url).pathname.replace(/^\/([A-Z]:)/, '$1')]);
});
