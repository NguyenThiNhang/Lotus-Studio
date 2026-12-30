import unittest, zipfile, io, json, os, tempfile
from PIL import Image
from pptx_assets import emu_px, slide_items, match_assets, extract, file_name, encode_bitmap

SLIDE = '''<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree>
<p:pic><p:nvPicPr><p:cNvPr id="2" name="P"/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/></p:blipFill><p:spPr><a:xfrm rot="120000"><a:off x="952500" y="1905000"/><a:ext cx="2857500" cy="3810000"/></a:xfrm></p:spPr></p:pic>
<p:sp><p:nvSpPr><p:cNvPr name="Freeform 3" id="3"/></p:nvSpPr><p:spPr><a:xfrm flipH="false" flipV="false" rot="0"><a:off x="4762500" y="5715000"/><a:ext cx="952500" cy="952500"/></a:xfrm><a:custGeom><a:pathLst/></a:custGeom><a:blipFill><a:blip r:embed="rId3"/><a:stretch><a:fillRect l="0" t="-6792" r="0" b="0"/></a:stretch></a:blipFill></p:spPr></p:sp>
<p:sp><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="100" cy="100"/></a:xfrm></p:spPr><p:txBody><a:p><a:r><a:rPr sz="4000"><a:latin typeface="Hello Paris"/></a:rPr><a:t>Why choose us</a:t></a:r></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>'''
RELS = '''<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image7.png"/><Relationship Id="rId3" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image8.jpg"/></Relationships>'''
PNG = bytes([137, 80, 78, 71, 13, 10, 26, 10]) + b'\0' * 20
PAGES = [{'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {}, 'meta': {'roles': {}}, 'els': [
    {'t': 'rect', 'x': 100, 'y': 200, 'w': 300, 'h': 400, 'rot': 2, 'img': {'id': 'MAHdecor', 'box': [0, 0, 300, 400, 0], 'rc': {'#000000': '#ffc266'}}},
    {'t': 'text', 'x': 0, 'y': 0, 'w': 300, 'h': 50, 'runs': [{'s': 'Why choose us', 'f': 'YAFcfknkruY,0', 'sz': 40, 'c': '#000', 'al': 'start', 'lh': 1}]}]}]

def make_pptx():
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        z.writestr('ppt/slides/slide1.xml', SLIDE); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS); z.writestr('ppt/media/image7.png', PNG); z.writestr('ppt/media/image8.jpg', PNG)
    return b.getvalue()

class T(unittest.TestCase):
    def test_emu_and_items(self):
        self.assertEqual(emu_px(952500), 100)
        with zipfile.ZipFile(io.BytesIO(make_pptx())) as z:
            items = slide_items(z, 1)
        self.assertEqual(items['pics'], [{'x': 100, 'y': 200, 'w': 300, 'h': 400, 'rot': 2, 'file': 'ppt/media/image7.png'},
                                         {'x': 500, 'y': 600, 'w': 100, 'h': 100, 'rot': 0, 'file': 'ppt/media/image8.jpg'}])
        self.assertEqual(items['fonts'], [('Why choose us', 'Hello Paris')])
    def test_blipfill_shape_matches_decor(self):
        # Canva xuat anh thanh p:sp + a:custGeom + a:blipFill (khong phai p:pic)
        page = {'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {}, 'meta': {'roles': {}}, 'els': [
            {'t': 'shape', 'x': 500, 'y': 600, 'w': 100, 'h': 100, 'img': {'id': 'MAHstar', 'box': [0, 0, 100, 100, 0]}}]}
        with zipfile.ZipFile(io.BytesIO(make_pptx())) as z:
            files, _ = match_assets(page, slide_items(z, 1))
        self.assertEqual(files, {'MAHstar': 'ppt/media/image8.jpg'})
    def test_file_name_short_for_long_recolor_keys(self):
        self.assertEqual(file_name('MAHdecor_000000-ffc266', '.png'), 'MAHdecor_000000-ffc266.png')
        long = 'MADKCPN0ph4_2a384c-011e46_e75a59-79000d_eff4f3-cfb18b'
        fn = file_name(long, '.png')
        self.assertLessEqual(len(fn), 32); self.assertTrue(fn.startswith('MADKCPN0ph4_') and fn.endswith('.png'))
        self.assertNotEqual(fn, file_name(long + '_000000-ffffff', '.png'))
    def test_photo_and_logo_roles_are_skipped(self):
        # o anh / logo do sale thay -> khong lay bitmap; chi lay decor (va phan tu chua gan role)
        page = {'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {}, 'meta': {'roles': {'0': 'photo', '1.0': 'logo'}}, 'els': [
            {'t': 'rect', 'x': 100, 'y': 200, 'w': 300, 'h': 400, 'img': {'id': 'MAHphoto', 'box': [0, 0, 300, 400, 0]}},
            {'t': 'group', 'x': 500, 'y': 600, 'w': 100, 'h': 100, 'kids': [{'t': 'shape', 'x': 500, 'y': 600, 'w': 100, 'h': 100, 'img': {'id': 'MAHlogo', 'box': [0, 0, 100, 100, 0]}}]}]}
        with zipfile.ZipFile(io.BytesIO(make_pptx())) as z:
            files, _ = match_assets(page, slide_items(z, 1))
        self.assertEqual(files, {})
    def test_extract_downscales_large_bitmaps(self):
        big = io.BytesIO(); Image.new('RGBA', (3000, 600), (255, 0, 0, 128)).save(big, 'PNG')
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('ppt/slides/slide1.xml', SLIDE); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS); z.writestr('ppt/media/image7.png', big.getvalue()); z.writestr('ppt/media/image8.jpg', PNG)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.pptx'); open(p, 'wb').write(b.getvalue())
            out = os.path.join(d, 'canva'); extract(p, PAGES, 'uk', out, max_px=1350)
            # gioi han = min(max_px, 2 x kich thuoc hien thi lon nhat cua img.box trong trang) -> box 300x400 => 800 px
            with Image.open(os.path.join(out, 'MAHdecor_000000-ffc266.png')) as im:
                self.assertEqual(im.size, (800, 160)); self.assertEqual(im.mode, 'RGBA')
    def test_group_children_use_parent_transform(self):
        # p:grpSp: con nam trong khong gian chOff/chExt -> quy ve toa do slide (nhom 200x200 tai 100,100 chua khong gian con 400x400)
        slide = SLIDE.replace('</p:spTree>', '''<p:grpSp><p:grpSpPr><a:xfrm rot="0"><a:off x="952500" y="952500"/><a:ext cx="1905000" cy="1905000"/><a:chOff x="0" y="0"/><a:chExt cx="3810000" cy="3810000"/></a:xfrm></p:grpSpPr>
<p:sp><p:spPr><a:xfrm rot="0"><a:off x="1905000" y="0"/><a:ext cx="1905000" cy="1905000"/></a:xfrm><a:custGeom/><a:blipFill><a:blip r:embed="rId3"/></a:blipFill></p:spPr></p:sp></p:grpSp></p:spTree>''')
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('ppt/slides/slide1.xml', slide); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS)
        with zipfile.ZipFile(io.BytesIO(b.getvalue())) as z:
            items = slide_items(z, 1)
        self.assertEqual(items['pics'][-1], {'x': 200, 'y': 100, 'w': 100, 'h': 100, 'rot': 0, 'file': 'ppt/media/image8.jpg'})
    def test_background_image_matches_full_slide_picture(self):
        slide = SLIDE.replace('<p:pic>', '<p:sp><p:spPr><a:xfrm rot="0"><a:off x="0" y="0"/><a:ext cx="10287000" cy="12858750"/></a:xfrm><a:custGeom/><a:blipFill><a:blip r:embed="rId3"/></a:blipFill></p:spPr></p:sp><p:pic>')
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('ppt/slides/slide1.xml', slide); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS)
        page = {'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {'color': '#fff', 'img': {'id': 'MAGbg', 'box': [-135, 0, 1350, 1350, 0]}}, 'meta': {'roles': {}}, 'els': []}
        with zipfile.ZipFile(io.BytesIO(b.getvalue())) as z:
            files, _ = match_assets(page, slide_items(z, 1))
        self.assertEqual(files, {'MAGbg': 'ppt/media/image8.jpg'})
    def test_extract_page_offset_for_chunked_exports(self):
        pages = [dict(PAGES[0], src='us2:61')]
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.pptx'); open(p, 'wb').write(make_pptx())
            out = os.path.join(d, 'canva'); n = extract(p, pages, 'us2', out, page_offset=60)
            self.assertEqual(n, 1)
    def test_opaque_bitmap_saved_as_jpeg(self):
        big = io.BytesIO(); Image.new('RGB', (2000, 500), (10, 20, 30)).save(big, 'PNG')
        b = io.BytesIO()
        with zipfile.ZipFile(b, 'w') as z:
            z.writestr('ppt/slides/slide1.xml', SLIDE); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS); z.writestr('ppt/media/image7.png', big.getvalue()); z.writestr('ppt/media/image8.jpg', PNG)
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.pptx'); open(p, 'wb').write(b.getvalue())
            out = os.path.join(d, 'canva'); extract(p, PAGES, 'uk', out)
            m = json.load(open(os.path.join(out, 'manifest.json'), encoding='utf-8'))
            self.assertEqual(m['files'], {'MAHdecor_000000-ffc266': 'MAHdecor_000000-ffc266.jpg'})
            with Image.open(os.path.join(out, 'MAHdecor_000000-ffc266.jpg')) as im:
                self.assertEqual(im.format, 'JPEG'); self.assertEqual(im.size, (800, 200))   # 2 x box 300x400
    def test_shape_image_fill_matches_cropped_picture_inside_element(self):
        # Canva xuat phan anh nhin thay (da cat theo hinh) nam trong khung phan tu -> ghi crop de dung lai bitmap du img.box
        page = {'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {}, 'meta': {'roles': {}}, 'els': [
            {'t': 'shape', 'x': 97.87, 'y': 1051.36, 'w': 135.64, 'h': 157.57, 'vb': [430.4, 500], 'paths': [
                {'d': 'M0 0h1v1z', 'fill': '#fff'}, {'d': 'M0 0h1v1z', 'img': {'id': 'MAHframe', 'box': [6.15, 7.31, 121.33, 121.33, 0]}}]}]}
        items = {'pics': [{'x': 0, 'y': 0, 'w': 1080, 'h': 1350, 'rot': 0, 'file': 'ppt/media/bg.png'},
                          {'x': 104, 'y': 1059, 'w': 121, 'h': 116, 'rot': 0, 'file': 'ppt/media/image69.png'}], 'fonts': []}
        files, _ = match_assets(page, items)
        self.assertEqual(files['MAHframe']['file'], 'ppt/media/image69.png')
        dx, dy, pw, ph, bw, bh = files['MAHframe']['crop']
        self.assertAlmostEqual(dx, -0.02, places=1); self.assertAlmostEqual(dy, 0.33, places=1)
        self.assertEqual((pw, ph), (121, 116)); self.assertEqual((bw, bh), (121.33, 121.33))
    def test_encode_bitmap_recomposes_cropped_picture_into_full_box(self):
        src = io.BytesIO(); Image.new('RGBA', (242, 232), (255, 0, 0, 255)).save(src, 'PNG')
        data, ext = encode_bitmap(src.getvalue(), '.png', 1350, crop=[0, 1, 121, 116, 121.33, 121.33])
        with Image.open(io.BytesIO(data)) as im:
            self.assertEqual(ext, '.png'); self.assertEqual(im.size, (243, 243))
            self.assertEqual(im.getpixel((10, 10))[3], 255); self.assertEqual(im.getpixel((10, 242))[3], 0)
    def test_match(self):
        with zipfile.ZipFile(io.BytesIO(make_pptx())) as z:
            items = slide_items(z, 1)
        files, fonts = match_assets(PAGES[0], items)
        self.assertEqual(files, {'MAHdecor_000000-ffc266': 'ppt/media/image7.png'})
        self.assertEqual(fonts, {'YAFcfknkruY': 'Hello Paris'})
    def test_extract_writes_manifest(self):
        with tempfile.TemporaryDirectory() as d:
            p = os.path.join(d, 'x.pptx'); open(p, 'wb').write(make_pptx())
            out = os.path.join(d, 'canva'); n = extract(p, PAGES, 'uk', out)
            m = json.load(open(os.path.join(out, 'manifest.json'), encoding='utf-8'))
            self.assertEqual(n, 1); self.assertEqual(m['files'], {'MAHdecor_000000-ffc266': 'MAHdecor_000000-ffc266.png'}); self.assertEqual(m['fonts'], {'YAFcfknkruY': 'Hello Paris'})
            self.assertTrue(os.path.exists(os.path.join(out, 'MAHdecor_000000-ffc266.png')))

if __name__ == '__main__': unittest.main()
