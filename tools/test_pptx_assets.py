import unittest, zipfile, io, json, os, tempfile
from pptx_assets import emu_px, slide_items, match_assets, extract

SLIDE = '''<?xml version="1.0"?><p:sld xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"><p:cSld><p:spTree>
<p:pic><p:nvPicPr><p:cNvPr id="2" name="P"/></p:nvPicPr><p:blipFill><a:blip r:embed="rId2"/></p:blipFill><p:spPr><a:xfrm rot="120000"><a:off x="952500" y="1905000"/><a:ext cx="2857500" cy="3810000"/></a:xfrm></p:spPr></p:pic>
<p:sp><p:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="100" cy="100"/></a:xfrm></p:spPr><p:txBody><a:p><a:r><a:rPr sz="4000"><a:latin typeface="Hello Paris"/></a:rPr><a:t>Why choose us</a:t></a:r></a:p></p:txBody></p:sp>
</p:spTree></p:cSld></p:sld>'''
RELS = '''<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="../media/image7.png"/></Relationships>'''
PNG = bytes([137, 80, 78, 71, 13, 10, 26, 10]) + b'\0' * 20
PAGES = [{'src': 'uk:1', 'w': 1080, 'h': 1350, 'bg': {}, 'meta': {'roles': {}}, 'els': [
    {'t': 'rect', 'x': 100, 'y': 200, 'w': 300, 'h': 400, 'rot': 2, 'img': {'id': 'MAHdecor', 'box': [0, 0, 300, 400, 0], 'rc': {'#000000': '#ffc266'}}},
    {'t': 'text', 'x': 0, 'y': 0, 'w': 300, 'h': 50, 'runs': [{'s': 'Why choose us', 'f': 'YAFcfknkruY,0', 'sz': 40, 'c': '#000', 'al': 'start', 'lh': 1}]}]}]

def make_pptx():
    b = io.BytesIO()
    with zipfile.ZipFile(b, 'w') as z:
        z.writestr('ppt/slides/slide1.xml', SLIDE); z.writestr('ppt/slides/_rels/slide1.xml.rels', RELS); z.writestr('ppt/media/image7.png', PNG)
    return b.getvalue()

class T(unittest.TestCase):
    def test_emu_and_items(self):
        self.assertEqual(emu_px(952500), 100)
        with zipfile.ZipFile(io.BytesIO(make_pptx())) as z:
            items = slide_items(z, 1)
        self.assertEqual(items['pics'], [{'x': 100, 'y': 200, 'w': 300, 'h': 400, 'rot': 2, 'file': 'ppt/media/image7.png'}])
        self.assertEqual(items['fonts'], [('Why choose us', 'Hello Paris')])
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
