/* Nạp các file trong src/ vào một sandbox node:vm có stub DOM tối thiểu, trả về các biến toàn cục được yêu cầu.
   Dùng: loadSrc(['brand.js', 'studio.js'], ['MARKETS', 'setMarket'], { 'lotus-studio:pref': '{"market":"uk"}' }) */
import vm from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SRC = path.join(path.dirname(fileURLToPath(import.meta.url)), '..', 'src');

const noop = () => {};
export function stubCtx() {
  return new Proxy({}, {
    get(_, k) {
      if (k === 'measureText') return s => ({ width: 10 * String(s).length });
      if (k === 'getImageData') return (a, b, w, h) => ({ data: new Uint8ClampedArray(Math.max(4, (w | 0) * (h | 0) * 4)), width: w, height: h });
      if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop: noop });
      if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h });
      if (k === 'canvas') return null;
      return typeof k === 'string' ? noop : undefined;
    },
    set: () => true,
  });
}
export function stubCanvas(w = 1, h = 1) {
  const c = { width: w, height: h, naturalWidth: w, naturalHeight: h, toDataURL: () => 'data:,', toBlob: f => f && f(null), style: {} };
  c.getContext = () => stubCtx();
  return c;
}
function stubEl(tag) {
  if (tag === 'canvas') return stubCanvas();
  const kids = [];
  const e = { tagName: tag, style: { cssText: '' }, children: kids, textContent: '', innerHTML: '', className: '', ariaLabel: '', title: '', id: '', htmlFor: '', value: '', checked: false, files: [],
    append: (...k) => kids.push(...k), appendChild: k => kids.push(k), replaceChildren: (...k) => kids.splice(0, kids.length, ...k), remove: noop,
    setAttribute: noop, getAttribute: () => null, addEventListener: noop, removeEventListener: noop, querySelector: () => null, querySelectorAll: () => [],
    focus: noop, click: noop, getBoundingClientRect: () => ({ width: 100, height: 100, left: 0, top: 0 }), setPointerCapture: noop, scrollIntoView: noop, classList: { added: [], add(...c) { this.added.push(...c); }, remove: noop, toggle: noop, contains: () => false } };
  return e;
}

export function loadSrc(files, names, storage = {}, extra = {}) {
  const store = new Map(Object.entries(storage));
  const localStorage = { getItem: k => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k), clear: () => store.clear() };
  const document = { createElement: stubEl, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], body: stubEl('body'), head: stubEl('head'),
    fonts: { load: async () => [] }, addEventListener: noop, removeEventListener: noop };
  const sandbox = { console, Math, JSON, Date, Map, Set, Promise, Array, Object, String, Number, Boolean, RegExp, Error, parseInt, parseFloat, isNaN, isFinite, setTimeout, clearTimeout, setInterval, clearInterval,
    Float32Array, Uint8Array, Uint8ClampedArray, Int32Array, Uint32Array, ArrayBuffer, DataView, TextEncoder, TextDecoder, Blob, FormData,
    document, localStorage, navigator: { clipboard: null, userAgent: 'test' }, location: { href: 'http://localhost/', search: '' },
    Image: function () { return { set src(v) { this.width = this.naturalWidth = 1600; this.height = this.naturalHeight = 730; if (this.onload) setTimeout(() => this.onload()); } }; },
    URL: { createObjectURL: () => 'blob:x', revokeObjectURL: noop }, performance: { now: () => 0 }, requestAnimationFrame: f => setTimeout(f, 0),
    Path2D: class Path2D { constructor(d) { this.d = d; this.parts = []; } addPath(p, m) { this.parts.push([p, m]); } rect() {} roundRect() {} },
    DOMMatrix: class DOMMatrix { constructor(a) { this.a = a; } },
    LOTUS_LOGOS: { pink: 'data:,', navy: 'data:,', gold: 'data:,', white: 'data:,' }, KE_LOGO: 'data:,', ...extra };
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.self = sandbox;
  sandbox.window.addEventListener = noop;
  // __out nhận một hàm đọc biến lúc gọi, nên g.THEMES luôn là giá trị hiện tại (sau setMarket) chứ không phải bản chụp lúc nạp
  let live = null; sandbox.__out = f => { live = f; };
  const code = files.map(f => fs.readFileSync(path.join(SRC, f), 'utf8')).join('\n;\n') + `\n;__out(() => ({${names.join(',')}}));`;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox, { filename: files.join('+') });
  return new Proxy({}, { get: (_, k) => live()[k], ownKeys: () => Object.keys(live()), getOwnPropertyDescriptor: (_, k) => ({ value: live()[k], enumerable: true, configurable: true }) });
}
