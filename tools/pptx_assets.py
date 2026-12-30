"""Lay bitmap hoa tiet tu file PPTX xuat tu Canva (export-design, mot slide = mot trang) va khop voi phan tu trong tpl/<market>.json.

usage: py tools/pptx_assets.py <file.pptx> <tpl/uk.json> <uk|us2|us1> [assets/canva] [page_offset]
  page_offset: khi Canva xuat theo dot (vd trang 61-120 -> 60)
  -> assets/canva/<file>.png|jpg + manifest.json {files: {elKey: file}, fonts: {fontRef: ten font}}
Chi lay phan tu decor (bo qua role photo/logo vi sale thay bang anh cua minh); bitmap thu nho ve <= 1350 px canh dai, khong alpha -> JPEG (can Pillow).
elKey = mediaId, hoac mediaId_<from>-<to> khi co recoloring (giong elKey trong src/canvas_tpl.js). Chay nhieu lan (UK, US2, US1) thi manifest gop lai.
Khop picture <-> phan tu theo vi tri/kich thuoc (±4 px); font theo chu giong het trong run."""
import sys, os, re, io, json, zipfile, shutil, hashlib, math
import xml.etree.ElementTree as ET
from PIL import Image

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


def file_name(key, ext):
    """Ten file ngan (<=32 ky tu) cho elKey: key recolor dai -> mediaId_ + 8 hex sha1(key). Manifest giu anh xa elKey -> file."""
    safe = re.sub(r'[^\w.-]', '_', key)
    if len(safe) + len(ext) <= 32:
        return safe + ext
    return safe.split('_')[0][:12] + '_' + hashlib.sha1(key.encode()).hexdigest()[:8] + ext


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
    PIC, SP, GRP = '{%s}pic' % NS['p'], '{%s}sp' % NS['p'], '{%s}grpSp' % NS['p']

    def xfrm_of(node):
        xf = node.find('.//a:xfrm', NS)
        if xf is None or xf.find('a:off', NS) is None or xf.find('a:ext', NS) is None:
            return None
        off, ext = xf.find('a:off', NS), xf.find('a:ext', NS)
        return {'x': int(off.get('x')), 'y': int(off.get('y')), 'w': int(ext.get('cx')), 'h': int(ext.get('cy')), 'rot': int(xf.get('rot', 0)) / 60000, 'xf': xf}

    def walk(parent, tf):
        # tf: (ox, oy, sx, sy, rot) quy toa do con (EMU) ve slide; Canva xuat anh thanh p:sp + a:blipFill (khong dung p:pic), doc ca hai
        for node in parent:
            if node.tag == GRP:
                g = xfrm_of(node.find('p:grpSpPr', NS)) if node.find('p:grpSpPr', NS) is not None else None
                sub = tf
                if g is not None:
                    cho, che = g['xf'].find('a:chOff', NS), g['xf'].find('a:chExt', NS)
                    chx, chy = (int(cho.get('x')), int(cho.get('y'))) if cho is not None else (0, 0)
                    chw, chh = (int(che.get('cx')), int(che.get('cy'))) if che is not None else (g['w'], g['h'])
                    sx = g['w'] / chw if chw else 1; sy = g['h'] / chh if chh else 1
                    ox, oy, psx, psy, prot = tf
                    sub = (ox + (g['x'] - 0) * psx - chx * sx * psx, oy + (g['y'] - 0) * psy - chy * sy * psy, psx * sx, psy * sy, prot + g['rot'])
                walk(node, sub)
            elif node.tag == PIC or (node.tag == SP and node.find('p:spPr/a:blipFill', NS) is not None):
                blip = node.find('.//a:blip', NS); b = xfrm_of(node)
                if blip is None or b is None:
                    continue
                ox, oy, sx, sy, prot = tf
                rid = blip.get('{%s}embed' % NS['r'])
                pics.append({'x': emu_px(ox + b['x'] * sx), 'y': emu_px(oy + b['y'] * sy), 'w': emu_px(b['w'] * sx), 'h': emu_px(b['h'] * sy),
                             'rot': round(prot + b['rot'], 2), 'file': rels.get(rid, '')})

    tree = root.find('p:cSld/p:spTree', NS)
    if tree is not None:
        walk(tree, (0, 0, 1, 1, 0))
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


def _flat(els, prefix=''):
    """(key, el) cho moi phan tu la (khong phai group); key = 'i' hoac 'i.j' nhu elKey trong src/canvas_tpl.js."""
    for i, el in enumerate(els):
        key = prefix + str(i)
        if el.get('t') == 'group':
            yield from _flat(el.get('kids', []), key + '.')
        else:
            yield key, el


SKIP_ROLES = ('photo', 'logo')


def match_assets(page, items):
    files, fonts = {}, {}
    used = set()
    roles = (page.get('meta') or {}).get('roles') or {}
    bg = (page.get('bg') or {}).get('img')
    if bg and bg.get('id'):
        for i, pc in enumerate(items['pics']):
            if pc['file'] and abs(pc['x']) <= TOL and abs(pc['y']) <= TOL and abs(pc['w'] - page['w']) <= TOL and abs(pc['h'] - page['h']) <= TOL:
                used.add(i); files[el_key(bg)] = pc['file']; break
    for key, el in _flat(page['els']):
        imgs = _imgs(el)
        if not imgs or roles.get(key) in SKIP_ROLES:
            continue
        best = None
        for i, pc in enumerate(items['pics']):
            if i in used or not pc['file']:
                continue
            if abs(pc['x'] - el['x']) <= TOL and abs(pc['y'] - el['y']) <= TOL and abs(pc['w'] - el['w']) <= TOL and abs(pc['h'] - el['h']) <= TOL:
                best = i; break
        if best is None:
            # Hinh do anh: Canva xuat phan anh nhin thay (cat theo hinh) nam gon trong khung phan tu -> ghi crop so voi img.box
            cands = [(pc['w'] * pc['h'], i) for i, pc in enumerate(items['pics'])
                     if i not in used and pc['file'] and abs(pc['rot'] - (el.get('rot') or 0)) <= 1
                     and pc['x'] >= el['x'] - TOL and pc['y'] >= el['y'] - TOL
                     and pc['x'] + pc['w'] <= el['x'] + el['w'] + TOL and pc['y'] + pc['h'] <= el['y'] + el['h'] + TOL
                     and not (abs(pc['x']) <= TOL and abs(pc['y']) <= TOL and abs(pc['w'] - page['w']) <= TOL and abs(pc['h'] - page['h']) <= TOL)]
            if not cands:
                continue
            best = max(cands)[1]; pc = items['pics'][best]; box = imgs[0].get('box') or [0, 0, el['w'], el['h'], 0]
            used.add(best)
            files[el_key(imgs[0])] = {'file': pc['file'], 'crop': [round(pc['x'] - (el['x'] + box[0]), 2), round(pc['y'] - (el['y'] + box[1]), 2), pc['w'], pc['h'], box[2], box[3]]}
            continue
        used.add(best)
        files[el_key(imgs[0])] = items['pics'][best]['file']
    texts = {}
    for _, el in _flat(page['els']):
        for r in el.get('runs', []) or []:
            if r.get('s') and r.get('f'):
                texts.setdefault(r['s'].strip(), str(r['f']).split(',')[0])
    for text, face in items['fonts']:
        ref = texts.get(text.strip())
        if ref and face:
            fonts.setdefault(ref, face)
    return files, fonts


def encode_bitmap(data, ext, max_px, crop=None):
    """(bytes, ext) de ghi: thu nho canh dai nhat ve <= max_px; anh khong co alpha -> JPEG, co alpha -> PNG. max_px=None hoac khong giai ma duoc (svg/emf): giu nguyen.
    crop=[dx, dy, pw, ph, bw, bh] (px trang): bitmap la phan cat (pw x ph) dat tai (dx, dy) trong khung img.box (bw x bh) -> dung lai bitmap du khung, ngoai vung cat trong suot."""
    if not max_px and not crop:
        return data, ext
    try:
        im = Image.open(io.BytesIO(data)); im.load()
    except Exception:
        return data, ext
    if crop:
        dx, dy, pw, ph, bw, bh = crop
        k = im.size[0] / pw if pw else 1
        full = Image.new('RGBA', (max(1, round(bw * k)), max(1, round(bh * k))), (0, 0, 0, 0))
        full.paste(im.convert('RGBA'), (round(dx * k), round(dy * k)))
        im = full
    w, h = im.size
    if not max_px:
        max_px = max(w, h)
    if max(w, h) > max_px:
        k = max_px / max(w, h)
        im = im.resize((max(1, round(w * k)), max(1, round(h * k))), Image.LANCZOS)
    alpha = im.mode in ('RGBA', 'LA', 'P') and (im.mode != 'P' or 'transparency' in im.info)
    if alpha and im.mode != 'P':
        alpha = im.getchannel('A').getextrema()[0] < 255
    out = io.BytesIO()
    if alpha:
        im.save(out, 'PNG', optimize=True); return out.getvalue(), '.png'
    im.convert('RGB').save(out, 'JPEG', quality=88, optimize=True); return out.getvalue(), '.jpg'


def display_px(pages):
    """elKey -> canh hien thi lon nhat (px trang) cua img.box trong moi trang; anh nen = ca trang."""
    disp = {}
    for p in pages:
        for _, el in _flat(p['els']):
            for img in _imgs(el):
                b = img.get('box') or [0, 0, el['w'], el['h']]
                disp[el_key(img)] = max(disp.get(el_key(img), 0), b[2], b[3])
        bg = (p.get('bg') or {}).get('img')
        if bg and bg.get('id'):
            disp[el_key(bg)] = max(disp.get(el_key(bg), 0), p['w'], p['h'])
    return disp


def extract(pptx, pages, src_dir, out_dir, max_px=1350, page_offset=0):
    """page_offset: file xuat theo dot (vd trang 61-120) -> slide 1 ung voi trang 1+page_offset.
    Moi bitmap thu ve <= min(max_px, 2 x canh hien thi lon nhat cua no trong kho, toi thieu 256)."""
    os.makedirs(out_dir, exist_ok=True)
    disp = display_px(pages)
    mpath = os.path.join(out_dir, 'manifest.json')
    manifest = json.load(open(mpath, encoding='utf-8')) if os.path.exists(mpath) else {'files': {}, 'fonts': {}}
    n_written = 0
    with zipfile.ZipFile(pptx) as z:
        names = set(z.namelist())
        by_src = {p['src']: p for p in pages}
        slide_count = len([n for n in names if re.match(r'ppt/slides/slide\d+\.xml$', n)])
        for n in range(1, slide_count + 1):
            page = by_src.get('%s:%d' % (src_dir, n + page_offset))
            if not page:
                continue
            files, fonts = match_assets(page, slide_items(z, n))
            for key, f in files.items():
                crop = None
                if isinstance(f, dict):
                    crop, f = f['crop'], f['file']
                if key in manifest['files'] or f not in names:
                    continue
                cap = min(max_px, max(256, math.ceil(2 * disp.get(key, max_px)))) if max_px else None
                data, ext = encode_bitmap(z.read(f), os.path.splitext(f)[1].lower() or '.png', cap, crop)
                fn = file_name(key, ext)
                with open(os.path.join(out_dir, fn), 'wb') as dst:
                    dst.write(data)
                manifest['files'][key] = fn; n_written += 1
            for ref, face in fonts.items():
                manifest['fonts'].setdefault(ref, face)
    with open(mpath, 'w', encoding='utf-8') as f:
        json.dump(manifest, f, ensure_ascii=False, indent=0, sort_keys=True)
    return n_written


if __name__ == '__main__':
    pptx, tpl, src_dir = sys.argv[1], sys.argv[2], sys.argv[3]
    out = sys.argv[4] if len(sys.argv) > 4 else 'assets/canva'
    offset = int(sys.argv[5]) if len(sys.argv) > 5 else 0
    pages = json.load(open(tpl, encoding='utf-8'))
    n = extract(pptx, pages, src_dir, out, page_offset=offset)
    m = json.load(open(os.path.join(out, 'manifest.json'), encoding='utf-8'))
    print('wrote', n, 'files; manifest now', len(m['files']), 'files,', len(m['fonts']), 'fonts')
