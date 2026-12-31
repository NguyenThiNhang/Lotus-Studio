"""Font giao dien: Jost/Alice tren Google Fonts khong co bo tieng Viet, nen chu co dau roi sang font he thong.
Giao dien dung Be Vietnam Pro (than) + Lora (tieu de) co unicode-range VIET/LATIN; Alice/Jost giu cho mau anh tieng Anh."""
import importlib.util, re, unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
spec = importlib.util.spec_from_file_location("build", ROOT / "build.py")
build = importlib.util.module_from_spec(spec); spec.loader.exec_module(build)


class FontsCss(unittest.TestCase):
    def faces(self, family):
        return re.findall(r"@font-face\{font-family:" + re.escape(family) + r";[^}]*\}", build.fonts_css())

    def test_be_vietnam_pro_co_bo_viet_va_latin_2_do_dam(self):
        faces = self.faces('"Be Vietnam Pro"')
        self.assertEqual(len(faces), 4)
        for w in ("400", "600"):
            self.assertTrue(any(f"font-weight:{w};" in f and f"unicode-range:{build.VIET};" in f and "data:font/woff2;base64," in f for f in faces), w)
            self.assertTrue(any(f"font-weight:{w};" in f and f"unicode-range:{build.LATIN};" in f for f in faces), w)

    def test_lora_bien_thien_400_700_co_bo_viet_va_latin(self):
        faces = self.faces("Lora")
        self.assertEqual(len(faces), 2)
        self.assertTrue(any(f"unicode-range:{build.VIET};" in f and "font-weight:400 700;" in f for f in faces))
        self.assertTrue(any(f"unicode-range:{build.LATIN};" in f and "font-weight:400 700;" in f for f in faces))

    def test_alice_jost_van_nhung_cho_mau_tieng_anh(self):
        css = build.fonts_css()
        self.assertIn("@font-face{font-family:Alice;", css)
        self.assertIn("@font-face{font-family:Jost;", css)

    def test_utm_avo_nhung_san_woff_2_do_dam_amoresa_van_cho_nguoi_dung_chep(self):
        css = build.fonts_css()
        faces = self.faces('"UTM Avo"')
        self.assertEqual(len(faces), 2)
        for w in ("400", "700"):
            self.assertTrue(any(f"font-weight:{w};" in f and "data:font/woff;base64," in f and "format('woff')" in f for f in faces), w)
        self.assertNotIn("assets/fonts/UTMAvo", css)
        self.assertIn('@font-face{font-family:"Amoresa Aged";src:url(assets/fonts/AmoresaAged.woff2)', css)

    def test_giao_dien_dung_bien_ui_khong_goi_thang_jost_alice(self):
        html = (ROOT / "src" / "index.html").read_text(encoding="utf-8")
        style = html[html.index("<style>"):html.index("</style>")]
        self.assertIn('--ui-sans:"Be Vietnam Pro", Jost, "Segoe UI", sans-serif;', style)
        self.assertIn('--ui-serif:Lora, Alice, Georgia, serif;', style)
        self.assertEqual(re.findall(r"[^-]\b(?:Jost|Alice)\b[^\"]", style.replace('--ui-sans:"Be Vietnam Pro", Jost, "Segoe UI", sans-serif;', "").replace("--ui-serif:Lora, Alice, Georgia, serif;", "")), [])
        self.assertRegex(style, r"body \{[^}]*font:15px/1\.5 var\(--ui-sans\)")
        self.assertRegex(style, r"h3 \{[^}]*font:600 22px/1\.2 var\(--ui-serif\)")


if __name__ == "__main__":
    unittest.main()
