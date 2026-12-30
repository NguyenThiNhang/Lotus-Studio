"""Lay bitmap hoa tiet tu file PPTX xuat tu Canva (export-design, mot slide = mot trang) va khop voi phan tu trong tpl/<market>.json.

usage: py tools/pptx_assets.py <file.pptx> <tpl/uk.json> <uk|us2|us1> [assets/canva]
  -> assets/canva/<elKey>.png|jpg + manifest.json {files: {elKey: file}, fonts: {fontRef: ten font}}
elKey = mediaId, hoac mediaId_<from>-<to> khi co recoloring (giong elKey trong src/canvas_tpl.js). Chay nhieu lan (UK, US2, US1) thi manifest gop lai.
Khop picture <-> phan tu theo vi tri/kich thuoc (±4 px); font theo chu giong het trong run."""
import sys, os, re, json, zipfile, shutil
import xml.etree.ElementTree as ET

EMU = 9525
NS = {'a': 'http://schemas.openxmlformats.org/drawingml/2006/main', 'p': 'http://schemas.openxmlformats.org/presentationml/2006/main',
      'r': 'http://schemas.openxmlformats.org/officeDocument/2006/relationships', 'rel': 'http://schemas.openxmlformats.org/package/2006/relationships'}
TOL = 4


def emu_px(v):
    return round(int(v) / EMU)


def el_key(img):
    if img.get('rc'):
        return img['id'] + '_' + '_'.join(a.lstrip('#') + '-' + b.lstrip('#') for a, b in img['rc'].items())
    return img['id']


def slide_items(z, n):
    """Picture va font cua slide n: {'pics': [{x,y,w,h,rot,file}], 'fonts': [(text, typeface)]}"""
    root = ET.fromstring(z.read('ppt/slides/slide%d.xml' % n))
    rels = {}
    try:
        for r in ET.fromstring(z.read('ppt/slides/_rels/slide%d.xml.rels' % n)):
            rels[r.get('Id')] = os.path.normpath(os.path.join('ppt/slides', r.get('Target'))).replace('\\', '/')
    except KeyError:
        pass
    pics = []
    for pic in root.iter('{%s}pic' % NS['p']):
        blip = pic.find('.//a:blip', NS); xf = pic.find('.//a:xfrm', NS)
        if blip is None or xf is None:
            continue
        off, ext = xf.find('a:off', NS), xf.find('a:ext', NS)
        rid = blip.get('{%s}embed' % NS['r'])
        pics.append({'x': emu_px(off.get('x')), 'y': emu_px(off.get('y')), 'w': emu_px(ext.get('cx')), 'h': emu_px(ext.get('cy')),
                     'rot': round(int(xf.get('rot', 0)) / 60000, 2), 'file': rels.get(rid, '')})
    fonts = []
    for r in root.iter('{%s}r' % NS['a']):
        t = r.find('a:t', NS); lat = r.find('.//a:latin', NS)
        if t is not None and lat is not None and t.text:
            fonts.append((t.text, lat.get('typeface')))
    return {'pics': pics, 'fonts': fonts}


def _imgs(el):
    out = []
    if el.get('img') and el['img'].get('id'):
        out.append(el['img'])
    for p in el.get('paths', []) or []:
        if p.get('img') and p['img'].get('id'):
            out.append(p['img'])
    return out


def _flat(els):
    for el in els:
        if el.get('t') == 'group':
            yield from _flat(el.get('kids', []))
        else:
            yield el


def match_assets(page, items):
    files, fonts = {}, {}
    used = set()
    for el in _flat(page['els']):
        imgs = _imgs(el)
        if not imgs:
            continue
        best = None
        for i, pc in enumerate(items['pics']):
            if i in used or not pc['file']:
                continue
            if abs(pc['x'] - el['x']) <= TOL and abs(pc['y'] - el['y']) <= TOL and abs(pc['w'] - el['w']) <= TOL and abs(pc['h'] - el['h']) <= TOL:
                best = i; break
        if best is None:
            continue
        used.add(best)
        files[el_key(imgs[0])] = items['pics'][best]['file']
    texts = {}
    for el in _flat(page['els']):
        for r in el.get('runs', []) or []:
            if r.get('s') and r.get('f'):
                texts.setdefault(r['s'].strip(), str(r['f']).split(',')[0])
    for text, face in items['fonts']:
        ref = texts.get(text.strip())
        if ref and face:
            fonts.setdefault(ref, face)
    return files, fonts


def extract(pptx, pages, src_dir, out_dir):
    os.makedirs(out_dir, exist_ok=True)
    mpath = os.path.join(out_dir, 'manifest.json')
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {'files': {}, 'fonts': {}}
    n_written = 0
    with zipfile.ZipFile(pptx) as z:
        names = set(z.namelist())
        by_src = {p['src']: p for p in pages}
        slide_count = len([n for n in names if re.match(r'ppt/slides/slide\d+\.xml$', n)])
        for n in range(1, slide_count + 1):
            page = by_src.get('%s:%d' % (src_dir, n))
            if not page:
                continue
            files, fonts = match_assets(page, slide_items(z, n))
            for key, f in files.items():
                if key in manifest['files'] or f not in names:
                    continue
                ext = os.path.splitext(f)[1].lower() or '.png'
                fn = re.sub(r'[^\w.-]', '_', key) + ext
                with z.open(f) as src, open(os.path.join(out_dir, fn), 'wb') as dst:
                    shutil.copyfileobj(src, dst)
                manifest['files'][key] = fn; n_written += 1
            for ref, face in fonts.items():
                manifest['fonts'].setdefault(ref, face)
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=0, sort_keys=True)
    return n_written


if __name__ == '__main__':
    pptx, tpl, src_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    out = sys.argv[4] if len(sys.argv) > 4 else 'assets/canva'
    pages = json.load(open(tpl, encoding='utf-8'))
    n = extract(pptx, pages, src_dir, out)
    m = json.load(open(os.path.join(out, 'manifest.json'), encoding='utf-8'))
    print('wrote', n, 'files; manifest now', len(m['files']), 'files,', len(m['fonts']), 'fonts')
