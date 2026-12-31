"""Đóng gói Lotus Studio thành 1 file: dist/Lotus-Studio.html (logo 4 bản, font và biểu tượng nhúng sẵn, mở được trên mọi máy),
bản y hệt làm index.html cho GitHub Pages, và phần Tạo video thành video/index.html (gốc: KE Studio / video studio Vietlink).
Chạy: py build.py   (chỉ dùng thư viện có sẵn của Python)"""
import base64, json
from pathlib import Path

ROOT = Path(__file__).parent
DIST = ROOT / "dist"
A = ROOT / "assets"
F = A / "fonts"
LATIN = "U+0000-00FF,U+0131,U+0152-0153,U+02BB-02BC,U+02C6,U+02DA,U+02DC,U+0304,U+0308,U+0329,U+2000-206F,U+20AC,U+2122,U+2191,U+2193,U+2212,U+2215,U+FEFF,U+FFFD"
VIET = "U+0102-0103,U+0110-0111,U+0128-0129,U+0168-0169,U+01A0-01A1,U+01AF-01B0,U+0300-0301,U+0303-0304,U+0308-0309,U+0323,U+0329,U+1EA0-1EF9,U+20AB"


def face(family, weight, path, unicode_range=None, fmt="woff2"):
    rng = f"unicode-range:{unicode_range};" if unicode_range else ""
    return f"@font-face{{font-family:{family};font-style:normal;font-weight:{weight};font-display:swap;{rng}src:url({uri(path, 'font/' + fmt)}) format('{fmt}');}}"


def fonts_css():
    """Font nhúng (Alice, Jost, Great Vibes cho mẫu ảnh; Be Vietnam Pro, Lora cho giao diện tiếng Việt) + UTM Avo nhúng sẵn; Amoresa Aged (thương mại) người dùng tự chép vào assets/fonts/, có fallback."""
    css = face("Alice", 400, F / "alice-latin.woff2") + face("Jost", 400, F / "jost-latin.woff2")
    # giao diện tiếng Việt: Jost/Alice trên Google Fonts không có bộ tiếng Việt (chữ có dấu rơi sang font hệ thống) → Be Vietnam Pro (thân) + Lora (tiêu đề)
    for w in (400, 600):
        css += face('"Be Vietnam Pro"', w, F / f"bevietnampro-{w}-vietnamese.woff2", VIET) + face('"Be Vietnam Pro"', w, F / f"bevietnampro-{w}-latin.woff2", LATIN)
    css += face("Lora", "400 700", F / "lora-vietnamese.woff2", VIET) + face("Lora", "400 700", F / "lora-latin.woff2", LATIN)
    css += face('"Great Vibes"', 400, F / "greatvibes-vietnamese.woff2", VIET) + face('"Great Vibes"', 400, F / "greatvibes-latin.woff2", LATIN)
    css += '@font-face{font-family:"Amoresa Aged";src:url(assets/fonts/AmoresaAged.woff2) format("woff2"),url(assets/fonts/AmoresaAged.otf) format("opentype");font-display:swap}'
    # UTM Avo (Thiên Minh, ghi "Free for everyone" trong font, đủ dấu tiếng Việt): bản Việt hoá của ITC Avant Garde Gothic; nhúng woff (fonts.cdnfonts.com/s/13304)
    css += face('"UTM Avo"', 400, F / "UTMAvo.woff", fmt="woff") + face('"UTM Avo"', 700, F / "UTMAvoBold.woff", fmt="woff")
    return css


def main():
    logos = {k: uri(A / f"logo-lotus-{k}.png", "image/png") for k in ("pink", "navy", "gold", "white")}
    icon = uri(A / "icon.png", "image/png")
    html = (ROOT / "src" / "index.html").read_text(encoding="utf-8")
    src = {m: (ROOT / "src" / f).read_text(encoding="utf-8") for m, f in (("/*__BRAND__*/", "brand.js"), ("/*__CANVAS_TPL__*/", "canvas_tpl.js"), ("/*__STUDIO__*/", "studio.js"), ("/*__GEN__*/", "gen.js"), ("/*__SERIES__*/", "series.js"), ("/*__FABRIC__*/", "fabric.js"), ("/*__BLUR__*/", "blur.js"), ("/*__BOT__*/", "bot.js"), ("/*__BOT_KB__*/", "bot_kb.js"), ("/*__BOT_ACTIONS__*/", "bot_actions.js"), ("/*__BOT_CHAT__*/", "bot_chat.js"), ("/*__BOT_MEMORY__*/", "bot_memory.js"), ("/*__BOT_PALETTE__*/", "bot_palette.js"), ("/*__BOT_LIFE__*/", "bot_life.js"), ("/*__BOT_TOUR__*/", "bot_tour.js"), ("/*__CANVA_UI__*/", "canva_ui.js"), ("/*__PPTX__*/", "pptx.js"), ("/*__CANVA_PUSH__*/", "lotus_bot.js"), ("/*__KEYS__*/", "keys.js"))}
    kb = json.loads((ROOT / "kb" / "kb.json").read_text(encoding="utf-8"))
    intents = json.loads((ROOT / "src" / "bot_intents.json").read_text(encoding="utf-8"))
    for m in ("/*__LOGOS__*/", "/*__ICON__*/", "/*__FONTS__*/", "/*__KB__*/", "/*__INTENTS__*/", *src):
        assert m in html, m
    assert "</script" not in "".join(src.values()).lower(), "mã không được chứa thẻ </script>"
    for m, code in src.items():
        html = html.replace(m, code)
    html = html.replace("/*__INTENTS__*/", "const BOT_INTENTS = " + json.dumps(intents, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";")
    html = html.replace("/*__KB__*/", "const KB_DOCS = " + json.dumps(kb, ensure_ascii=False, separators=(",", ":")).replace("</", "<\\/") + ";")
    html = html.replace("/*__LOGOS__*/", json.dumps(logos, separators=(",", ":"))).replace("/*__ICON__*/", icon).replace("/*__FONTS__*/", fonts_css())
    DIST.mkdir(exist_ok=True)
    out = DIST / "Lotus-Studio.html"
    out.write_text(html, encoding="utf-8", newline="\n")
    # bản cho GitHub Pages: link web mở thẳng app
    (ROOT / "index.html").write_text(html, encoding="utf-8", newline="\n")
    print(out.name, "+ index.html", round(out.stat().st_size / 1024), "KB")
    build_video()


def uri(path, mime):
    return f"data:{mime};base64," + base64.b64encode(path.read_bytes()).decode()


def build_video():
    """Trang Tạo video: video/index.html. Phần video chạy cả trên trình duyệt (WebCodecs qua Mediabunny), cần https."""
    AV = ROOT / "assets" / "video"
    # vị trí logo / WhatsApp trên khung 1080x1920 (người dùng đổi được trong app); số WhatsApp không cố định: mỗi người tự nhập
    brand = {"dark": "#011E46", "accent": "#D3215C", "whatsappIcon": "#25D366", "number": "",
             "logo": {"left": 80, "top": 70, "width": 430, "opacity": 0.95},
             "whatsapp": {"right": 80, "top": 110, "size": 32, "opacity": 0.8}}
    # Lotus: logo hồng (như 34 video thành phẩm) giữa đầu khung trên cảnh sáng; bản trắng chỉ còn cho tiêu đề trang
    logo_white = uri(AV / "logo-white.png", "image/png")
    assets = {"logo": uri(ROOT / "assets" / "logo-lotus-pink.png", "image/png"), "icon": uri(AV / "whatsapp.svg", "image/svg+xml")}
    fonts = "".join(f"@font-face{{font-family:{fam};font-weight:{w};src:url({uri(F / fn, 'font/woff2')}) format('woff2');}}"
                    for fam, w, fn in (("BrandHeavy", 800, "alice-latin.woff2"), ("BrandBold", 700, "jost-latin.woff2")))
    V = ROOT / "video" / "src"
    vs = lambda n: (V / n).read_text(encoding="utf-8")
    html = vs("video.html")
    parts = {"/*__STYLE__*/": vs("style.html").replace("/*__FONTS__*/", fonts),
             "/*__ASSETS__*/": "const BRAND = " + json.dumps(brand, ensure_ascii=False) + ";\nconst ASSETS = " + json.dumps(assets) + ";",
             "/*__ENGINE__*/": vs("engine.js").replace("/*__CLASSIFIER__*/", "const CLASSIFIER = " + vs("classifier.json") + ";"),
             "/*__CAPCUT__*/": "const CAPCUT_T = " + vs("capcut_templates.json") + ";\n" + vs("capcut.js"),
             "/*__MEDIA__*/": vs("media.js") + "\n" + vs("capcut_fix.js"), "/*__UI__*/": vs("ui.js"),
             "/*__LOGO_SMALL__*/": logo_white}
    for marker, text in parts.items():
        assert html.count(marker) == 1, marker
        html = html.replace(marker, text)
    assert "</script" not in "".join(v for k, v in parts.items() if k not in ("/*__STYLE__*/",)).lower()
    out = ROOT / "video" / "index.html"
    out.write_text(html, encoding="utf-8", newline="\n")
    print("video/index.html", round(out.stat().st_size / 1024), "KB")


if __name__ == "__main__":
    main()
