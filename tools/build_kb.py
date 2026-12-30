"""Biên dịch kho kiến thức của Lotus Bot: kb/*.md → kb/kb.json.

Định dạng một mục (các mục cách nhau bằng một dòng `---`):
    ### Tiêu đề
    id: ma-duy-nhat
    tags: a, b
    aliases: cach goi khac; cach goi khong dau
    action: help:share-link        (tuỳ chọn)
    Thân bài, nhiều dòng.

Kiểm tra: id duy nhất, ≥2 aliases, không có giá/tiền (trừ câu phủ định "không in/ghi/báo/bịa/có giá").
"""
import hashlib
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
KB_DIR = ROOT / "kb"
OUT = KB_DIR / "kb.json"
META = ("id", "tags", "aliases", "action")
NEG = re.compile(r"(không|chưa|không hề|đừng|cấm|khỏi)\s+(tự\s+)?(in|ghi|báo|bịa|có|thêm|nói|nhắc|để|viết|bàn|hỏi|hiện|đưa|gõ|chèn)\s+(\w+\s+){0,2}giá", re.I)
BANNED = [re.compile(p, re.I) for p in (r"\$\s?\d", r"\d\s?\$", r"\bUSD\b", r"\bGBP\b", r"£", r"\bEUR\b", r"€", r"\d+\s?(đô|đồng|k)\b/\w", r"\bgiá\b")]


def banned_phrase(text):
    """Trả về đoạn vi phạm (chuỗi) hoặc None. Từ 'giá' chỉ được phép trong câu phủ định (không in/ghi/báo giá)."""
    t = text
    for m in list(NEG.finditer(t)):
        t = t.replace(m.group(0), " " * len(m.group(0)))
    for rx in BANNED:
        m = rx.search(t)
        if m:
            return m.group(0)
    return None


def parse_kb(text, topic):
    docs = []
    for block in re.split(r"^\s*---\s*$", text, flags=re.M):
        lines = [l.rstrip() for l in block.strip().splitlines()]
        if not lines:
            continue
        if not lines[0].startswith("### "):
            raise ValueError(f"[{topic}] mục không bắt đầu bằng '### ': {lines[0][:60]!r}")
        d = {"id": "", "title": lines[0][4:].strip(), "tags": [], "aliases": [], "action": None, "topic": topic, "body": ""}
        i = 1
        while i < len(lines) and re.match(r"^(id|tags|aliases|action):", lines[i]):
            k, v = lines[i].split(":", 1)
            v = v.strip()
            if k == "tags":
                d["tags"] = [x.strip() for x in v.split(",") if x.strip()]
            elif k == "aliases":
                d["aliases"] = [x.strip() for x in v.split(";") if x.strip()]
            elif k == "action":
                d["action"] = v or None
            else:
                d["id"] = v
            i += 1
        d["body"] = "\n".join(l for l in lines[i:]).strip()
        docs.append(d)
    return docs


def validate(docs):
    seen = set()
    for d in docs:
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]{2,60}", d["id"]):
            raise ValueError(f"id không hợp lệ: {d['id']!r} ({d['title']})")
        if d["id"] in seen:
            raise ValueError(f"id trùng: {d['id']}")
        seen.add(d["id"])
        if len(d["aliases"]) < 2:
            raise ValueError(f"{d['id']}: cần ≥2 aliases")
        if not d["body"]:
            raise ValueError(f"{d['id']}: thiếu thân bài")
        bad = banned_phrase(" ".join([d["title"], d["body"], *d["aliases"]]))
        if bad:
            raise ValueError(f"{d['id']}: có giá/tiền: {bad!r}")
    return docs


def build(root=KB_DIR):
    docs = []
    for f in sorted(Path(root).glob("*.md")):
        docs += parse_kb(f.read_text(encoding="utf-8"), f.stem)
    validate(docs)
    raw = json.dumps(docs, ensure_ascii=False, sort_keys=True)
    return {"version": hashlib.sha1(raw.encode("utf-8")).hexdigest()[:8], "count": len(docs), "docs": docs}


def main():
    data = build()
    OUT.write_text(json.dumps(data, ensure_ascii=False, indent=0) + "\n", encoding="utf-8", newline="\n")
    print(f"kb.json: {data['count']} muc, version {data['version']}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
