import unittest
from check_overlap import boxes, check


def text(x, y, w, h, s='abc'):
    return {'t': 'text', 'x': x, 'y': y, 'w': w, 'h': h, 'runs': [{'s': s, 'sz': 20, 'lh': 1.2}]}


def logo(x, y, w, h, op=None):
    e = {'t': 'rect', 'x': x, 'y': y, 'w': w, 'h': h, 'img': {'id': 'MAHlogo', 'box': [0, 0, w, h, 0]}}
    if op is not None:
        e['op'] = op
    return e


class Boxes(unittest.TestCase):
    def test_group_kids_use_absolute_coordinates(self):
        page = {'els': [{'t': 'group', 'x': 100, 'y': 100, 'w': 500, 'h': 500, 'kids': [logo(100, 100, 200, 100), text(400, 400, 100, 50)]}],
                'meta': {'roles': {'0.0': 'logo'}}}
        b = {k: (x, y, x + w, y + h) for kind, k, x, y, w, h in boxes(page)}
        lx0, ly0, lx1, ly1 = b['0.0']   # hộp mực logo nằm trong ô 100..300 × 100..200 (không bị cộng thêm gốc group)
        self.assertTrue(100 <= lx0 < lx1 <= 300 and 100 <= ly0 < ly1 <= 200, b['0.0'])
        tx0, ty0, tx1, ty1 = b['0.1']
        self.assertTrue(400 <= tx0 < tx1 <= 500 and 400 <= ty0 < ty1 <= 450, b['0.1'])

    def test_logo_ink_models_contain_fit_with_clear_space(self):
        from check_overlap import logo_ink, text_ink
        x, y, w, h = logo_ink(0, 0, 493, 247)
        self.assertTrue(w / h > 2.1 and w / h < 2.3, 'tỉ lệ file logo 1600×730')
        self.assertTrue(x > 20 and y > 20 and x + w < 473 and y + h < 227, (x, y, w, h))
        tx, ty, tw, th = text_ink({'runs': [{'s': 'A', 'sz': 100, 'lh': 1.2}]}, 0, 0, 500, 120)
        self.assertEqual((tx, tw), (6, 488))
        self.assertAlmostEqual(ty, 15)        # nửa giãn dòng 10 + 5% cỡ chữ 5
        self.assertAlmostEqual(ty + th, 115)  # đáy: 120 - (10 - 5)

    def test_watermark_logo_is_skipped(self):
        page = {'els': [logo(0, 0, 300, 150, op=0.2), text(50, 50, 200, 40)], 'meta': {'roles': {'0': 'logo'}}}
        self.assertEqual(check(page), [])

    def test_logotext_and_decor_are_not_checked(self):
        page = {'els': [logo(417, 1028, 240, 106), text(495, 1064, 323, 33, 'lotus smock factory'), logo(19, 1114, 548, 154), text(159, 1135, 376, 112, '{{wa}}')],
                'meta': {'roles': {'0': 'logo', '1': 'logotext', '2': 'decor', '3': 'wa'}}}
        self.assertEqual(check(page), [])
        page['meta']['roles']['1'] = None
        self.assertEqual([b[0] for b in check(page)], ['logo'])

    def test_text_over_logo_and_text_over_text(self):
        page = {'els': [logo(0, 0, 300, 150), text(50, 50, 200, 40), text(60, 55, 200, 40), text(900, 900, 100, 30)], 'meta': {'roles': {'0': 'logo'}}}
        kinds = sorted(set(b[0] for b in check(page)))
        self.assertEqual(kinds, ['logo', 'text'])


if __name__ == '__main__':
    unittest.main()
