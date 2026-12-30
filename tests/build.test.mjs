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
  assert.match(html, /font-family:"Amoresa Aged";src:url\(assets\/fonts\//);
  assert.match(html, /font-family:"UTM Avo";[^}]*assets\/fonts\/UTMAvo\.ttf/);
  assert.match(html, /<title>Lotus Studio<\/title>/);
  assert.doesNotMatch(html, /KE_LOGO|fonts\.googleapis\.com|K-Embroidery|Montserrat|Cormorant/);
  assert.ok(!fs.existsSync(path.join(ROOT, 'assets', 'logo-k-embroidery.png')));
});
