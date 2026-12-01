"""Build site/ for a static host (Netlify):  python tools/build_site.py [https://your-site.netlify.app]

Copies only what the page uses (never raw/, dist/ or tools/), adds a _headers file for caching,
and, given the site's address, makes the share-preview links absolute so Facebook, Zalo and
other link previews can find the image.
"""
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "site"
URL = sys.argv[1].rstrip("/") if len(sys.argv) > 1 else ""

src = (ROOT / "index.html").read_text(encoding="utf-8")
code = ["css/style.css", "js/audio.js", "js/fx.js", "js/i18n.js", "js/main.js"]
refs = src + "".join((ROOT / f).read_text(encoding="utf-8") for f in code)
assets = sorted(p.relative_to(ROOT).as_posix() for d in ("assets/img", "assets/layers", "assets/video")
                for p in (ROOT / d).iterdir() if p.is_file())
used = [f for f in assets if f in refs]
# small-screen variants (<name>-m.webp, see tools/make_mobile.py) are chosen at runtime, so ship one beside every original that ships
used += [f for f in assets if f.endswith("-m.webp") and f not in used and f.replace("-m.webp", ".webp") in used]
files = code + ["assets/og.jpg"] + sorted(used)

if URL:
    src = src.replace('content="assets/og.jpg"', f'content="{URL}/assets/og.jpg"')
    if 'property="og:url"' not in src:
        src = src.replace('<meta property="og:type" content="website">',
                          f'<meta property="og:type" content="website">\n<meta property="og:url" content="{URL}/">')
    if 'rel="canonical"' not in src:
        src = src.replace("<title>", f'<link rel="canonical" href="{URL}/">\n<title>', 1)

if OUT.exists():
    shutil.rmtree(OUT)
OUT.mkdir()
(OUT / "index.html").write_text(src, encoding="utf-8")
for f in files:
    dst = OUT / f
    dst.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(ROOT / f, dst)

# pictures, sound-free video and fonts rarely change; the page, styles and scripts are always revalidated
(OUT / "_headers").write_text("""/*
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Permissions-Policy: camera=(), microphone=(), geolocation=()
/assets/*
  Cache-Control: public, max-age=604800, stale-while-revalidate=86400
""", encoding="utf-8")

size = sum(p.stat().st_size for p in OUT.rglob("*") if p.is_file())
print(f"site/: {len(files) + 2} files, {size / 1e6:.1f} MB" + (f", links for {URL}" if URL else ""))
missing = [f for f in files if not (ROOT / f).exists()]
if missing:
    sys.exit(f"missing: {missing}")
