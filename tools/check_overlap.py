"""Kiểm chồng lấn trong kho mẫu: chữ đè logo, chữ đè chữ (theo hộp bao, tính cả ô trong group).
Dùng: py -X utf8 tools/check_overlap.py [uk|us] → in các trang có lỗi, thoát 1 nếu có chữ đè logo."""
import json, sys
from pathlib import Path

# Logo app vẽ vào ô (containBox): file assets/logo-lotus-*.png 1600×730, viền trong suốt 21px mỗi cạnh (đo bằng alpha > 20).
LOGO_W, LOGO_H, LOGO_PAD = 1600, 730, 21
LOGO_CLEAR = 0.06    # derive() chừa khoảng thở 6% mỗi cạnh ô logo (LOGO_CLEAR trong src/canvas_tpl.js)
WATERMARK_OP = 0.5   # logo mờ (op < 0.5) là hình chìm nền: chữ nằm trên là ý đồ bản gốc, không tính đè
# Trang bản gốc có chữ trang trí đè lên logo (ý đồ thiết kế, không sửa dữ liệu): chỉ cảnh báo, không tính lỗi
KNOWN = {'us2:77': 'chữ S khổng lồ màu nhạt làm nền, đè lên logo ở bản gốc',
         'us2:173': 'logo mờ 60% đặt giữa trang, chữ mô tả hai cột chạm mép logo ở bản gốc',
         'us2:328': 'chữ Q&A khổng lồ phủ cả đầu trang, nằm trên logo ở bản gốc'}

def logo_ink(x, y, w, h):
    """Hộp mực thật của logo khi contain-fit vào ô w×h (trừ khoảng thở LOGO_CLEAR và viền trong suốt của file PNG)."""
    x, y, w, h = x + w * LOGO_CLEAR, y + h * LOGO_CLEAR, w * (1 - 2 * LOGO_CLEAR), h * (1 - 2 * LOGO_CLEAR)
    k = min(w / LOGO_W, h / LOGO_H); cw, ch = LOGO_W * k, LOGO_H * k; pad = LOGO_PAD * k
    return (x + (w - cw) / 2 + pad, y + (h - ch) / 2 + pad, max(1, cw - 2 * pad), max(1, ch - 2 * pad))

def text_ink(el, x, y, w, h, pad=6):
    """Hộp mực của chữ: co ngang `pad` (Canva chừa lề), co dọc nửa khoảng giãn dòng + 5% cỡ chữ (chữ bắt đầu dưới mép khung)."""
    runs = [r for r in el.get('runs') or [] if r.get('s', '').strip()]
    sz = max([r.get('sz', 0) for r in runs] or [0]); lh = (runs[0].get('lh') or 1) if runs else 1
    top = max(0, (lh - 1) * sz / 2 + 0.05 * sz); bot = max(0, (lh - 1) * sz / 2 - 0.05 * sz)
    return (x + pad, y + top, max(1, w - 2 * pad), max(1, h - top - bot))

def boxes(page):
    roles = (page.get('meta') or {}).get('roles') or {}
    out = []
    def visit(el, key):
        x, y = el.get('x', 0), el.get('y', 0)   # con trong group cũng dùng toạ độ tuyệt đối (xem drawEl)
        if el.get('t') == 'group':
            for j, k in enumerate(el.get('kids') or []): visit(k, f'{key}.{j}')
            return
        role = roles.get(key)
        if role == 'logotext': return   # chữ tên xưởng cạnh logo: app ẩn khi đã thay logo đầy đủ (derive)
        if role == 'logo' and (el.get('op') if el.get('op') is not None else 1) < WATERMARK_OP: return
        kind = 'logo' if role == 'logo' else ('text' if el.get('t') == 'text' and any(r.get('s', '').strip() for r in el.get('runs') or []) else None)
        if kind == 'logo': out.append((kind, key) + logo_ink(x, y, el.get('w', 0), el.get('h', 0)))
        elif kind: out.append((kind, key) + text_ink(el, x, y, el.get('w', 0), el.get('h', 0)))
    for i, el in enumerate(page['els']): visit(el, str(i))
    return out

def inter(a, b):
    w = min(a[2] + a[4], b[2] + b[4]) - max(a[2], b[2]); h = min(a[3] + a[5], b[3] + b[5]) - max(a[3], b[3])
    return max(0, w) * max(0, h)

def check(page):
    """Trả về [(loại, keyA, keyB, tỉ lệ)] với tỉ lệ = phần giao / hộp nhỏ hơn (hộp mực: xem logo_ink/text_ink)."""
    bs = boxes(page)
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
            nt += bool(t)
            if l and p['src'] in KNOWN: print(m, p['src'], 'ban goc (bo qua):', KNOWN[p['src']], l); continue
            nl += bool(l)
            if l: print(m, p['src'], 'CHU DE LOGO', l)
        print(f'{m}: {len(pages)} trang · chữ đè logo: {nl} trang · hộp chữ giao nhau >25%: {nt} trang')
        logo_bad += nl
    sys.exit(1 if logo_bad else 0)
