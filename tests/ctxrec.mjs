/* Canvas 2D context ghi lại mọi lời gọi: rec.calls = [[tên, ...đối số]], rec.props = [[tên, giá trị]] theo thứ tự. measureText = 10px/ký tự. */
export function recCtx() {
  const calls = [], props = [], state = { globalAlpha: 1, font: '', fillStyle: '#000', lineWidth: 1 };
  const ctx = new Proxy({}, {
    get(_, k) {
      if (k === 'calls') return calls;
      if (k === 'props') return props;
      if (k === 'measureText') return s => ({ width: 10 * String(s).length });
      if (k === 'canvas') return { width: 1080, height: 1350 };
      if (k in state) return state[k];
      if (typeof k !== 'string') return undefined;
      return (...a) => { calls.push([k, ...a]); };
    },
    set(_, k, v) { state[k] = v; props.push([k, v]); return true; },
    has(_, k) { return k === 'letterSpacing' ? false : true; },
  });
  return ctx;
}
export const named = (ctx, name) => ctx.calls.filter(c => c[0] === name);
