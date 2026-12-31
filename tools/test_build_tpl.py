import unittest
from build_tpl import prune_page, roles_for, refine_roles, skip_reason, family_sig, title_of


def text_el(chars, size=40, top=100, left=100, w=500, h=60, color='#011e46', ref='YAHWvG0rN-U,1'):
    return {"id": "LB1", "locator_id": "PB-LB1", "top": top, "left": left, "width": w, "height": h, "rotation": 0, "opacity": 1,
            "isLocked": False, "type": "text",
            "textRegions": [{"characters": chars, "formatting": {"fontSize": size, "fontWeight": "normal", "fontStyle": "normal",
                                                                  "color": color, "textAlign": "start", "decoration": "none",
                                                                  "strikethrough": "none", "link": "", "listMarker": "none",
                                                                  "listLevel": 0, "lineHeight": 1.4, "letterSpacing": 0, "fontRef": ref}}]}


def img_el(mid, top=0, left=0, w=1080, h=1350, recol=None):
    m = {"type": "image", "mediaId": mid, "imageBox": {"top": -10.123456, "left": 0, "width": w, "height": h + 20, "rotation": 0}}
    if recol:
        m["recoloring"] = recol
    return {"id": "LB2", "locator_id": "PB-LB2", "top": top, "left": left, "width": w, "height": h, "rotation": 12.3456789, "opacity": 0.5,
            "isLocked": False, "type": "rect", "fill": {"media": m, "isMediaReplaceable": True, "flipX": True, "flipY": False},
            "stroke": {"weight": 4, "color": {"type": "solid", "color": "#f0c485"}}}


def page(els, bg='#ffffff'):
    return {"type": "fixed", "id": "PB", "dimensions": {"width": 1080, "height": 1350},
            "background": {"color": {"type": "solid", "color": bg}}, "elements": els, "isEditable": True, "locator_id": "PB"}


class Prune(unittest.TestCase):
    def test_keeps_geometry_rounds_and_drops_ids(self):
        p = prune_page(page([img_el('MAHxxx'), text_el('hello')]), 'uk:17')
        self.assertEqual(p['src'], 'uk:17')
        self.assertEqual((p['w'], p['h']), (1080, 1350))
        self.assertEqual(p['bg'], {'color': '#ffffff'})
        r = p['els'][0]
        self.assertEqual(r['t'], 'rect')
        self.assertEqual(r['rot'], 12.35)
        self.assertEqual(r['op'], 0.5)
        self.assertEqual(r['img']['id'], 'MAHxxx')
        self.assertEqual(r['img']['box'], [0, -10.12, 1080, 1370, 0])
        self.assertEqual(r['img']['flip'], [1, 0])
        self.assertEqual(r['st'], [4, '#f0c485'])
        self.assertNotIn('id', r)
        self.assertNotIn('locator_id', r)
        t = p['els'][1]
        self.assertEqual(t['t'], 'text')
        self.assertNotIn('rot', t)
        self.assertNotIn('op', t)
        self.assertEqual(t['runs'][0], {'s': 'hello', 'f': 'YAHWvG0rN-U,1', 'sz': 40, 'c': '#011e46', 'al': 'start', 'lh': 1.4})

    def test_shape_line_group(self):
        sh = {"id": "s", "locator_id": "x", "top": 1, "left": 2, "width": 64, "height": 64, "rotation": 0, "opacity": 1, "isLocked": False,
              "type": "shape", "viewBox": {"top": 0, "left": 0, "width": 64, "height": 64},
              "paths": [{"d": "M0 0H64V64H0z", "fill": {"color": {"type": "solid", "color": "#f2f3ee"}},
                         "stroke": {"weight": 0, "color": {"type": "solid", "color": "#000000"}}, "cornerRounding": 21}],
              "textContents": [{"textRegions": []}], "nineSlice": {}}
        ln = {"id": "l", "locator_id": "x", "top": 601.88, "left": 226.38, "width": 627.23, "height": 3, "rotation": 0, "opacity": 1,
              "isLocked": False, "type": "line", "stroke": {"weight": 3, "color": {"type": "solid", "color": "#333333"}},
              "geometry": "straight", "start": {"marker": "NONE", "top": 603.38, "left": 226.38}, "end": {"marker": "NONE", "top": 603.38, "left": 853.61}}
        g = {"id": "g", "locator_id": "x", "top": 0, "left": 0, "width": 100, "height": 100, "rotation": 0, "opacity": 1, "isLocked": False,
             "type": "group", "children": [text_el('in group')]}
        u = {"id": "u", "locator_id": "x", "top": 0, "left": 0, "width": 100, "height": 100, "rotation": 0, "opacity": .4, "isLocked": False,
             "type": "unsupported"}
        p = prune_page(page([sh, ln, g, u]), 'us2:3')
        self.assertEqual(p['els'][0]['vb'], [64, 64])
        self.assertEqual(p['els'][0]['paths'][0], {'d': 'M0 0H64V64H0z', 'fill': '#f2f3ee', 'cr': 21})
        self.assertEqual(p['els'][1]['a'], [226.38, 603.38])
        self.assertEqual(p['els'][1]['b'], [853.61, 603.38])
        self.assertEqual(p['els'][1]['st'], [3, '#333333'])
        self.assertEqual(p['els'][2]['t'], 'group')
        self.assertEqual(p['els'][2]['kids'][0]['runs'][0]['s'], 'in group')
        self.assertEqual(len(p['els']), 3)   # unsupported dropped


class Roles(unittest.TestCase):
    def test_roles(self):
        p = prune_page(page([img_el('MAHbcSnobCk', 1155, 367, 345, 152), img_el('MAHphoto', 100, 100, 600, 700),
                             img_el('MAHtex', 0, 0, 1080, 1350, recol={'#000000': '#011e46'}),
                             text_el('whatsapp: +84 84 444 4867'), text_el('Only $12 per piece'), text_el('Hand smocked')]), 'uk:1')
        r = roles_for(p, logos={'MAHbcSnobCk'}, usage={'MAHphoto': 1, 'MAHtex': 1, 'MAHbcSnobCk': 36})
        self.assertEqual(r, {'0': 'logo', '1': 'photo', '2': 'decor', '3': 'wa', '4': 'price'})

    def test_recurring_media_is_decor_and_small_is_decor(self):
        p = prune_page(page([img_el('MAHbg', 0, 0, 1080, 1350), img_el('MAHicon', 10, 10, 40, 40)]), 'uk:2')
        self.assertEqual(roles_for(p, logos=set(), usage={'MAHbg': 6, 'MAHicon': 1}), {'0': 'decor', '1': 'decor'})


class LogoText(unittest.TestCase):
    """Chữ tên xưởng nằm trong/cạnh ô logo → 'logotext' (app ẩn khi đã thay logo đầy đủ, tránh in tên xưởng hai lần)."""

    def test_factory_name_next_to_logo_is_logotext(self):
        p = prune_page(page([img_el('MAHbcSnobCk', 1028, 417, 240, 106),
                             text_el('lotus smock factory', 28, top=1064, left=495, w=323, h=33),      # giao ô logo (uk:22)
                             text_el('EST · 2010 · VIETNAM', 14, top=1150, left=417, w=240, h=20),     # cách ô logo 16px
                             text_el('lotus smock factory', 28, top=1210, left=301, w=476, h=32),      # xa ô logo: giữ là chữ thường
                             text_el('From Sketch', 160, top=1100, left=108, w=663, h=194),           # cạnh logo nhưng không phải tên xưởng
                             text_el('4', 60, top=1040, left=660, w=60, h=60),                         # số trang cạnh logo: không phải tên xưởng
                             text_el('lotus', 88, top=1140, left=417, w=365, h=105)]), 'uk:22')        # một chữ 'lotus' làm tiêu đề: giữ
        r = refine_roles(p, roles_for(p, logos={'MAHbcSnobCk'}, usage={'MAHbcSnobCk': 36}))
        self.assertEqual(r, {"0": "logo", "1": "logotext", "2": "logotext"})

    def test_logotext_inside_group_and_hand_smocked(self):
        g = {"id": "g", "locator_id": "x", "top": 400, "left": 40, "width": 1000, "height": 520, "rotation": 0, "opacity": 1, "isLocked": False,
             "type": "group", "children": [img_el('MAG9iGvu_9I', 439, 43, 993, 519), text_el('Hand Smocked', 23, top=693, left=491, w=238, h=28)]}
        p = prune_page(page([g, text_el('Hand smocked since 2010', 30, top=1300, left=100, w=800, h=40)]), 'us1:47')
        r = refine_roles(p, roles_for(p, logos={'MAG9iGvu_9I'}, usage={}))
        self.assertEqual(r, {'0.0': 'logo', '0.1': 'logotext'})

    def test_logo_image_wrapping_whatsapp_text_becomes_decor(self):
        g = {"id": "g", "locator_id": "x", "top": 1114, "left": 19, "width": 548, "height": 154, "rotation": 0, "opacity": 1, "isLocked": False,
             "type": "group", "children": [img_el('MAGNiPg5Lek', 1114, 19, 548, 154), text_el('whatsapp: +84 84 444 4867', 47, top=1135, left=159, w=376, h=112)]}
        p = prune_page(page([g, img_el('MAGNiPg5Lek', 26, 340, 398, 200)]), 'us2:64')
        r = refine_roles(p, roles_for(p, logos={'MAGNiPg5Lek'}, usage={}))
        self.assertEqual(r, {'0.0': 'decor', '0.1': 'wa', '1': 'logo'})

    def test_refine_keeps_other_roles_and_is_idempotent(self):
        p = prune_page(page([img_el('MAHphoto', 100, 100, 600, 700), text_el('Only $12', 20)]), 'uk:3')
        r0 = roles_for(p, logos=set(), usage={})
        r1 = refine_roles(p, dict(r0))
        self.assertEqual(r1, r0)
        self.assertEqual(refine_roles(p, dict(r1)), r1)
        q = prune_page(page([img_el('MAHbcSnobCk', 1028, 417, 240, 106), text_el('lotus smock factory', 28, top=1064, left=495, w=323, h=33)]), 'uk:22')
        stale = {'0': 'logo', '1': 'logotext'}
        q['els'][1]['runs'][0]['s'] = 'Our story'   # chữ đổi nội dung → role logotext cũ phải bị bỏ khi tính lại
        self.assertEqual(refine_roles(q, stale), {'0': 'logo'})


class Skip(unittest.TestCase):
    def test_skip_rules(self):
        self.assertEqual(skip_reason(prune_page(page([text_el('Bộ nhận diện page UK:')]), 'uk:1'), None), 'tieng-viet')
        self.assertEqual(skip_reason(prune_page(page([]), 'uk:2'), None), 'trong')
        a = prune_page(page([text_el('same')]), 'uk:3')
        b = prune_page(page([text_el('same')]), 'uk:4')
        self.assertEqual(skip_reason(b, a), 'trung')
        self.assertIsNone(skip_reason(prune_page(page([text_el('Q&A')]), 'uk:5'), a))
        self.assertEqual(skip_reason(prune_page(page([text_el('Tem dán sản phẩm')]), 'uk:6'), None), 'tieng-viet')
        self.assertIsNone(skip_reason(prune_page(page([text_el('Hand appliqué café')]), 'uk:7'), None))

    def test_family_and_title(self):
        p = prune_page(page([text_el('small', 20), text_el('BIG TITLE', 90), img_el('MAHp', 0, 0, 500, 500)]), 'uk:7')
        self.assertEqual(title_of(p), 'BIG TITLE')
        p2 = prune_page(page([text_el('whatsapp: +84 84 444 4867', size=60), text_el('Real title', size=30)]), 'uk:44')
        self.assertEqual(title_of(p2, {'0': 'wa'}), 'Real title')
        self.assertEqual(family_sig(p), 'bg|text@2,2:12x2 text@2,2:12x2 rect@0,0:12x12')


if __name__ == '__main__':
    unittest.main()
