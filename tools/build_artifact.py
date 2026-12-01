"""Build dist/index.html for publishing as a claude.ai artifact.

The artifact host wraps the page in its own <!doctype><html><head><body> skeleton,
so this strips ours, keeps <title>/<meta description>/<link> tags at the top, and
re-applies the <body> attributes from a tiny inline script.
Asset paths stay relative (css/, js/, assets/) and are published beside the page.
"""
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
src = (ROOT / "index.html").read_text(encoding="utf-8")

head = re.search(r"<head>(.*?)</head>", src, re.S).group(1)
body_tag = re.search(r"<body([^>]*)>", src).group(1)
body = re.search(r"<body[^>]*>(.*)</body>", src, re.S).group(1)

keep = []
for line in head.splitlines():
    s = line.strip()
    if not s or s.startswith("<meta charset") or s.startswith('<meta name="viewport"'):
        continue
    keep.append(s)
    if s.startswith("<title>"):
        keep.append('<link rel="artifact-thumbnail" href="thumb.png">')

cls = re.search(r'class="([^"]*)"', body_tag)
theme = re.search(r'data-theme="([^"]*)"', body_tag)
boot = "<script>document.body.className=%r;document.body.dataset.theme=%r;</script>" % (
    cls.group(1) if cls else "", theme.group(1) if theme else "dark")

out = "\n".join(keep) + "\n" + boot + "\n" + body.strip() + "\n"
(ROOT / "dist").mkdir(exist_ok=True)
(ROOT / "dist" / "index.html").write_text(out, encoding="utf-8")

files = ["css/style.css", "js/audio.js", "js/fx.js", "js/main.js", "js/i18n.js", "assets/og.jpg"]
for d in ("assets/img", "assets/layers", "assets/video"):
    files += sorted(p.relative_to(ROOT).as_posix() for p in (ROOT / d).iterdir() if p.is_file())
# only ship what the page or its scripts reference
refs = src + "".join((ROOT / f).read_text(encoding="utf-8") for f in files[:5])
used = [f for f in files if f in refs or f.startswith(("css/", "js/"))]
# small-screen variants (<name>-m.webp, see tools/make_mobile.py) ship beside every original that ships;
# the scripts pick some of them at runtime, so they never appear literally in the page
used += [f for f in files if f.endswith("-m.webp") and f not in used and f.replace("-m.webp", ".webp") in used]
(ROOT / "dist" / "files.txt").write_text("\n".join(used), encoding="utf-8")
print(len(out), "bytes;", len(used), "files;", round(sum((ROOT / f).stat().st_size for f in used) / 1e6, 1), "MB")
print("unused:", [f for f in files if f not in used])
