"""Kiểm chồng lấn trong kho mẫu: chữ đè logo, chữ đè chữ (theo hộp bao, tính cả ô trong group).
Dùng: py -X utf8 tools/check_overlap.py [uk|us] → in các trang có lỗi, thoát 1 nếu có chữ đè logo."""
import json, sys
from pathlib import Path

def boxes(page):
    roles = (page.get('meta') or {}).get('roles') or {}
    out = []
    def visit(el, key, ox, oy):
        x, y = ox + el.get('x', 0), oy + el.get('y', 0)
        if el.get('t') == 'group':
            for j, k in enumerate(el.get('kids') or []): visit(k, f'{key}.{j}', x, y)
            return
        kind = 'logo' if roles.get(key) == 'logo' else ('text' if el.get('t') == 'text' and any(r.get('s', '').strip() for r in el.get('runs') or []) else None)
        if kind: out.append((kind, key, x, y, el.get('w', 0), el.get('h', 0)))
    for i, el in enumerate(page['els']): visit(el, str(i), 0, 0)
    return out

def inter(a, b):
    w = min(a[2] + a[4], b[2] + b[4]) - max(a[2], b[2]); h = min(a[3] + a[5], b[3] + b[5]) - max(a[3], b[3])
    return max(0, w) * max(0, h)

def check(page, pad=6):
    """Trả về [(loại, keyA, keyB, tỉ lệ)] với tỉ lệ = phần giao / hộp nhỏ hơn. pad: co hộp chữ lại vì Canva chừa lề."""
    bs = [(k, key, x + pad, y + pad, max(1, w - 2 * pad), max(1, h - 2 * pad)) if k == 'text' else (k, key, x, y, w, h) for k, key, x, y, w, h in boxes(page)]
    bad = []
    for i, a in enumerate(bs):
        for b in bs[i + 1:]:
            if a[0] == 'logo' and b[0] == 'logo': continue
            r = inter(a, b) / max(1, min(a[4] * a[5], b[4] * b[5]))
            kind = 'logo' if 'logo' in (a[0], b[0]) else 'text'
            if r > (0.02 if kind == 'logo' else 0.25): bad.append((kind, a[1], b[1], round(r, 2)))
    return bad

if __name__ == '__main__':
    root = Path(__file__).resolve().parent.parent
    mk = sys.argv[1:] or ['uk', 'us']
    logo_bad = 0
    for m in mk:
        pages = json.load(open(root / 'tpl' / f'{m}.json', encoding='utf-8'))
        nl = nt = 0
        for p in pages:
            bad = check(p)
            l = [b for b in bad if b[0] == 'logo']; t = [b for b in bad if b[0] == 'text']
            nl += bool(l); nt += bool(t)
            if l: print(m, p['src'], 'CHU DE LOGO', l)
        print(f'{m}: {len(pages)} trang · chữ đè logo: {nl} trang · hộp chữ giao nhau >25%: {nt} trang')
        logo_bad += nl
    sys.exit(1 if logo_bad else 0)
