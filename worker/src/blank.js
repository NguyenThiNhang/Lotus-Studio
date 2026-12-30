/* Lotus Bot — nhan dien trang trong tu anh thu nho (Get design pages) va lay ma thiet ke tu link Canva.
   isBlank: giai ma JPEG (jpeg-js) / PNG (upng-js); trang trong = >= 99% diem anh lech <= 14/255 o ca ba kenh so voi mau trung vi.
   Khong giai ma duoc (bytes rac, HTML loi) -> false: coi la CO noi dung, de khong bao gio xoa nham. */
import jpeg from 'jpeg-js';
import UPNG from 'upng-js';

export const BLANK_TOL = 14, BLANK_RATIO = 0.99;

function decode(bytes) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (u8.length < 8) return null;
  try {
    if (u8[0] === 0xff && u8[1] === 0xd8) { const j = jpeg.decode(u8, { useTArray: true, maxMemoryUsageInMB: 64 }); return { w: j.width, h: j.height, data: j.data }; }
    if (u8[0] === 0x89 && u8[1] === 0x50) { const p = UPNG.decode(u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength)); const rgba = new Uint8Array(UPNG.toRGBA8(p)[0]); return { w: p.width, h: p.height, data: rgba }; }
  } catch (e) { return null; }
  return null;
}

export function isBlank(bytes) {
  const im = decode(bytes);
  if (!im || !im.w || !im.h) return false;
  const n = im.w * im.h, d = im.data;
  const med = [0, 1, 2].map(c => { const hist = new Uint32Array(256); for (let i = c; i < n * 4; i += 4) hist[d[i]]++; let acc = 0; for (let v = 0; v < 256; v++) { acc += hist[v]; if (acc * 2 >= n) return v; } return 255; });
  let ok = 0;
  for (let i = 0; i < n * 4; i += 4) if (Math.abs(d[i] - med[0]) <= BLANK_TOL && Math.abs(d[i + 1] - med[1]) <= BLANK_TOL && Math.abs(d[i + 2] - med[2]) <= BLANK_TOL) ok++;
  return ok / n >= BLANK_RATIO;
}

export function parseDesignId(url) {
  const m = /design\/(D[A-Za-z0-9_-]{10})(?![A-Za-z0-9_-])/.exec(String(url || ''));
  return m ? m[1] : null;
}
