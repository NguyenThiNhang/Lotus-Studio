"""Rut gon trang Canva da trich (canva/<dir>/pNNN.json) thanh du lieu mau cua app.

usage: py tools/build_tpl.py <canva_root> <out_dir>
  -> <out_dir>/uk.json, <out_dir>/us.json (mang trang), <out_dir>/catalog.json (meta theo src)
Doc them tpl/catalog.overrides.json (neu co): {"logos": {"uk": [...], "us": [...]}, "series": {"uk:17": "Q&A", "uk:17-21": "Q&A"},
"skip": {"us2:344": "ghi-chu"}, "roles": {"uk:44": {"3": "wa"}}}.
"""
import json, os, re, sys, glob, collections

SOURCES = [('uk', 'uk'), ('us', 'us2'), ('us', 'us1')]
# chỉ các chữ riêng của tiếng Việt (bỏ à á è é ì í ò ó ù ú ý vì có trong tiếng Pháp/Tây Ban Nha: appliqué, café)
VI = re.compile('[ăâđêôơưảãạằắẳẵặầấẩẫậẻẽẹềếểễệỉĩịỏõọồốổỗộờớởỡợủũụừứửữựỷỹỵ]', re.I)
PHONE = re.compile(r'\+?\d[\d .-]{8,}\d')
PRICE = re.compile(r'[$£€]\s?\d|\d\s?[$£€]|\bprice\b|\bgiá\b|\busd\b|\bgbp\b', re.I)
GRID = 40


def num(x):
    if isinstance(x, bool) or x is None:
        return x
    r = round(float(x), 2)
    return int(r) if r == int(r) else r


def color(c):
    return (c or {}).get('color') if isinstance(c, dict) else c


def media(m):
    if not m:
        return None
    ib = m.get('imageBox') or {}
    out = {'id': m.get('mediaId'), 'box': [num(ib.get('left', 0)), num(ib.get('top', 0)), num(ib.get('width', 0)), num(ib.get('height', 0)), num(ib.get('rotation', 0))]}
    if m.get('recoloring'):
        out['rc'] = m['recoloring']
    return out


def stroke(s):
    if s and num(s.get('weight', 0)):
        return [num(s['weight']), color(s.get('color'))]
    return None


def run_of(r):
    f = r.get('formatting', {})
    o = {'s': r.get('characters', ''), 'f': f.get('fontRef'), 'sz': num(f.get('fontSize', 0)), 'c': f.get('color'), 'al': f.get('textAlign', 'start'), 'lh': num(f.get('lineHeight', 1))}
    if f.get('fontWeight') == 'bold':
        o['b'] = 1
    if f.get('fontStyle') == 'italic':
        o['i'] = 1
    if num(f.get('letterSpacing', 0)):
        o['ls'] = num(f['letterSpacing'])
    if f.get('listMarker', 'none') != 'none':
        o['lm'] = f['listMarker']
        o['ll'] = f.get('listLevel', 0)
    if f.get('decoration', 'none') != 'none':
        o['dec'] = f['decoration']
    return o


def prune_el(e):
    t = e.get('type')
    if t in ('unsupported', 'embed', 'table'):
        return None
    o = {'t': t, 'x': num(e.get('left', 0)), 'y': num(e.get('top', 0)), 'w': num(e.get('width', 0)), 'h': num(e.get('height', 0))}
    if num(e.get('rotation', 0)):
        o['rot'] = num(e['rotation'])
    if num(e.get('opacity', 1)) != 1:
        o['op'] = num(e['opacity'])
    if t == 'text':
        o['runs'] = [run_of(r) for r in e.get('textRegions', [])]
    elif t == 'rect':
        f = e.get('fill') or {}
        if f.get('media'):
            o['img'] = media(f['media'])
            if f.get('flipX') or f.get('flipY'):
                o['img']['flip'] = [1 if f.get('flipX') else 0, 1 if f.get('flipY') else 0]
        elif f.get('color'):
            o['fill'] = color(f['color'])
        st = stroke(e.get('stroke'))
        if st:
            o['st'] = st
    elif t == 'shape':
        vb = e.get('viewBox') or {}
        o['vb'] = [num(vb.get('width', 64)), num(vb.get('height', 64))]
        if num(vb.get('top', 0)) or num(vb.get('left', 0)):
            o['vbo'] = [num(vb.get('left', 0)), num(vb.get('top', 0))]
        ps = []
        for p in e.get('paths', []):
            q = {'d': p.get('d', '')}
            f = p.get('fill') or {}
            if f.get('media'):
                q['img'] = media(f['media'])
            elif f.get('color'):
                q['fill'] = color(f['color'])
            st = stroke(p.get('stroke'))
            if st:
                q['st'] = st
            if num(p.get('cornerRounding', 0)):
                q['cr'] = num(p['cornerRounding'])
            ps.append(q)
        o['paths'] = ps
        runs = [run_of(r) for tc in e.get('textContents', []) for r in tc.get('textRegions', [])]
        if runs:
            o['runs'] = runs
    elif t == 'line':
        s, en = e.get('start') or {}, e.get('end') or {}
        o['a'] = [num(s.get('left', o['x'])), num(s.get('top', o['y']))]
        o['b'] = [num(en.get('left', o['x'] + o['w'])), num(en.get('top', o['y']))]
        o['st'] = stroke(e.get('stroke')) or [1, '#000000']
    elif t == 'group':
        o['kids'] = [k for k in (prune_el(c) for c in e.get('children', [])) if k]
    return o


def prune_page(page, src):
    d = page.get('dimensions') or {}
    bg = page.get('background') or {}
    b = {}
    if bg.get('color'):
        b['color'] = color(bg['color'])
    if bg.get('media'):
        b['img'] = media(bg['media'])
        if bg.get('flipX') or bg.get('flipY'):
            b['img']['flip'] = [1 if bg.get('flipX') else 0, 1 if bg.get('flipY') else 0]
    out = {'src': src, 'w': num(d.get('width', 1080)), 'h': num(d.get('height', 1350)), 'bg': b, 'els': []}
    dropped = []
    for e in page.get('elements', []):
        p = prune_el(e)
        if p:
            out['els'].append(p)
        elif e.get('type') != 'unsupported':
            dropped.append(e.get('type'))
    if dropped:
        out['dropped'] = dropped
    return out


def _imgs(el):
    if el.get('img'):
        yield el['img']
    for p in el.get('paths', []) or []:
        if p.get('img'):
            yield p['img']


def _text(el):
    return ''.join(r['s'] for r in el.get('runs', []) or [])


def role_of(el, page, logos, usage):
    imgs = list(_imgs(el))
    if imgs:
        ids = [m['id'] for m in imgs]
        if any(i in logos for i in ids):
            return 'logo'
        if any(usage.get(i, 0) >= 4 for i in ids) or any(m.get('rc') for m in imgs):
            return 'decor'
        if el['w'] * el['h'] >= 0.06 * page['w'] * page['h']:
            return 'photo'
        return 'decor'
    if el['t'] == 'text' or (el['t'] == 'shape' and el.get('runs')):
        s = _text(el)
        if 'whatsapp' in s.lower() or PHONE.search(s):
            return 'wa'
        if PRICE.search(s):
            return 'price'
    return None


def roles_for(page, logos, usage):
    out = {}
    for i, el in enumerate(page['els']):
        if el['t'] == 'group':
            for j, k in enumerate(el.get('kids', [])):
                r = role_of(k, page, logos, usage)
                if r:
                    out['%d.%d' % (i, j)] = r
        else:
            r = role_of(el, page, logos, usage)
            if r:
                out[str(i)] = r
    return out


def _all_text(page):
    for el in page['els']:
        yield _text(el)
        for k in el.get('kids', []) or []:
            yield _text(k)


def _body(page):
    return json.dumps({'bg': page['bg'], 'els': page['els']}, sort_keys=True)


def skip_reason(page, prev):
    if not page['els'] and not page['bg'].get('img'):
        return 'trong'
    if any(VI.search(t) for t in _all_text(page)):
        return 'tieng-viet'
    if prev is not None and _body(prev) == _body(page):
        return 'trung'
    if page.get('dropped'):
        return 'bang'
    return None


def family_sig(page):
    parts = ['bgi' if page['bg'].get('img') else 'bg']
    for el in page['els']:
        parts.append('%s@%d,%d:%dx%d' % (el['t'], el['x'] // GRID, el['y'] // GRID, round(el['w'] / GRID), round(el['h'] / GRID)))
    return parts[0] + '|' + ' '.join(parts[1:])


def title_of(page, roles=None):
    """Chữ to nhất làm tiêu đề; bỏ phần tử có vai trò wa/price (không để số WhatsApp hay giá lọt vào tiêu đề)."""
    roles = roles or {}
    best, size = '', -1
    for i, el in enumerate(page['els']):
        for j, cand in enumerate([el] + list(el.get('kids', []) or [])):
            key = str(i) if j == 0 else '%d.%d' % (i, j - 1)
            if roles.get(key) in ('wa', 'price'):
                continue
            for r in cand.get('runs', []) or []:
                if r['s'].strip() and r['sz'] > size:
                    size, best = r['sz'], _text(cand)
    return best.strip().split('\n')[0][:60]


def load_overrides(out_dir):
    fp = os.path.join(out_dir, 'catalog.overrides.json')
    if os.path.exists(fp):
        with open(fp, encoding='utf-8') as f:
            return json.load(f)
    return {}


def expand_series(spec):
    out = {}
    for key, val in (spec or {}).items():
        d, rng = key.split(':')
        if '-' in rng:
            a, b = rng.split('-')
            for n in range(int(a), int(b) + 1):
                out['%s:%d' % (d, n)] = val
        else:
            out[key] = val
    return out


def usage_counts(src_root):
    usage = collections.defaultdict(set)

    def walk(els, key):
        for e in els:
            m = (e.get('fill') or {}).get('media')
            if m:
                usage[m['mediaId']].add(key)
            for p in e.get('paths', []) or []:
                pm = (p.get('fill') or {}).get('media')
                if pm:
                    usage[pm['mediaId']].add(key)
            if e.get('type') == 'group':
                walk(e.get('children', []), key)
    for _, d in SOURCES:
        for fp in glob.glob(os.path.join(src_root, d, 'p*.json')):
            with open(fp, encoding='utf-8') as f:
                page = json.load(f)
            bgm = (page.get('background') or {}).get('media')
            if bgm:
                usage[bgm['mediaId']].add(fp)
            walk(page.get('elements', []), fp)
    return {k: len(v) for k, v in usage.items()}


def main(src_root, out_dir):
    ov = load_overrides(out_dir)
    logos = {m: set(v) for m, v in (ov.get('logos') or {}).items()}
    series = expand_series(ov.get('series'))
    skip_ov = dict(ov.get('skip') or {})
    roles_ov = ov.get('roles') or {}
    usage = usage_counts(src_root)
    catalog, out = {}, {'uk': [], 'us': []}
    for market, d in SOURCES:
        prev = None
        files = sorted(glob.glob(os.path.join(src_root, d, 'p*.json')))
        for fp in files:
            n = int(os.path.basename(fp)[1:4])
            src = '%s:%d' % (d, n)
            with open(fp, encoding='utf-8') as f:
                page = prune_page(json.load(f), src)
            reason = skip_ov[src] if src in skip_ov else skip_reason(page, prev)
            prev = page
            roles = roles_for(page, logos.get(market, set()), usage)
            roles.update(roles_ov.get(src, {}))
            meta = {'market': market, 'family': family_sig(page), 'title': title_of(page, roles), 'series': series.get(src, ''), 'roles': roles,
                    'n': len(page['els'])}
            if reason:
                meta['skip'] = reason
            catalog[src] = meta
            if reason:
                continue
            for key, role in roles.items():
                el = page['els'][int(key.split('.')[0])]
                if '.' in key:
                    el = el['kids'][int(key.split('.')[1])]
                if role in ('wa', 'price') and el.get('runs'):
                    el['runs'] = [dict(el['runs'][0], s='{{wa}}' if role == 'wa' else '')]
            page['meta'] = {k: meta[k] for k in ('family', 'title', 'series', 'roles')}
            out[market].append(page)
    os.makedirs(out_dir, exist_ok=True)
    for market, pages in out.items():
        with open(os.path.join(out_dir, market + '.json'), 'w', encoding='utf-8') as f:
            json.dump(pages, f, ensure_ascii=False, separators=(',', ':'))
        fams = collections.Counter(p['meta']['family'] for p in pages)
        print(market, 'pages', len(pages), 'families', len(fams), 'skipped', sum(1 for s, m in catalog.items() if m['market'] == market and m.get('skip')),
              'bytes', os.path.getsize(os.path.join(out_dir, market + '.json')))
    with open(os.path.join(out_dir, 'catalog.json'), 'w', encoding='utf-8') as f:
        json.dump(catalog, f, ensure_ascii=False, indent=0)
    print('skip reasons', collections.Counter(m.get('skip') for m in catalog.values() if m.get('skip')))
    print('roles', collections.Counter(r for m in catalog.values() for r in m['roles'].values()))


if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
