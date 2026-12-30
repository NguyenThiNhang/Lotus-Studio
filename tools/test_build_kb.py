import unittest
from build_kb import parse_kb, validate, banned_phrase

SAMPLE = """### Bật chia sẻ link trong Canva
id: canva-share-link
tags: canva, chia sẻ
aliases: bat chia se; share link; link ai cung sua duoc
action: help:share-link
Trong Canva bấm Chia sẻ → Bất kỳ ai có liên kết → Có thể chỉnh sửa.
Sao chép liên kết rồi dán vào ô của Lotus Bot.
---
### Tải ảnh này
id: export-one
tags: xuất
aliases: tai anh; luu anh
Bấm "Tải ảnh này" để lưu JPG về máy. App không in giá lên ảnh.
"""


class Parse(unittest.TestCase):
    def test_parses_entries(self):
        docs = parse_kb(SAMPLE, "canva")
        self.assertEqual([d["id"] for d in docs], ["canva-share-link", "export-one"])
        d = docs[0]
        self.assertEqual(d["title"], "Bật chia sẻ link trong Canva")
        self.assertEqual(d["tags"], ["canva", "chia sẻ"])
        self.assertEqual(d["aliases"], ["bat chia se", "share link", "link ai cung sua duoc"])
        self.assertEqual(d["action"], "help:share-link")
        self.assertEqual(d["topic"], "canva")
        self.assertTrue(d["body"].startswith("Trong Canva") and d["body"].endswith("Lotus Bot."))
        self.assertIsNone(docs[1]["action"])

    def test_duplicate_id_rejected(self):
        docs = parse_kb(SAMPLE, "a") + parse_kb(SAMPLE, "b")
        with self.assertRaises(ValueError):
            validate(docs)

    def test_price_banned_but_negation_allowed(self):
        self.assertIsNone(banned_phrase("App không in giá lên ảnh, không báo giá."))
        self.assertIsNotNone(banned_phrase("Giá từ $15 một chiếc"))
        self.assertIsNotNone(banned_phrase("Chỉ 120 USD"))
        self.assertIsNotNone(banned_phrase("giá rất tốt"))
        validate(parse_kb(SAMPLE, "x"))
        with self.assertRaises(ValueError):
            validate(parse_kb(SAMPLE.replace("không in giá", "giá $20"), "x"))

    def test_needs_two_aliases(self):
        with self.assertRaises(ValueError):
            validate(parse_kb(SAMPLE.replace("aliases: tai anh; luu anh", "aliases: tai anh"), "x"))


if __name__ == "__main__":
    unittest.main()
