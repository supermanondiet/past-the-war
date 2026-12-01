"""
Small-screen variants and the social card.

assets/img/<name>.webp     -> assets/img/<name>-m.webp      (1200 px wide panels & environments)
assets/layers/<name>.webp  -> assets/layers/<name>-m.webp   (1280 px wide parallax cut-outs, alpha kept)
dist/thumb.png             -> assets/og.jpg                 (1200x630 share image)

Phones decode a quarter of the pixels (2400x1350 RGBA is ~13 MB of GPU memory per layer),
so the ink-wash backgrounds stay soft and the page stays smooth.
Sprites that are already small (planes, bomb, blast, title lettering) are left alone.

Usage:  python tools/make_mobile.py
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SKIP = {"plane_side", "plane_below", "bomb", "blast", "title"}   # already small: no gain


def shrink(src: Path, width: int, quality: int):
    if src.stem.endswith("-m") or src.stem in SKIP:
        return None
    out = src.with_name(src.stem + "-m.webp")
    im = Image.open(src)
    if im.width > width:
        im = im.resize((width, round(im.height * width / im.width)), Image.LANCZOS)
    alpha = im.mode == "RGBA"
    im.save(out, "WEBP", quality=quality, method=6, **({"exact": True} if alpha else {}))
    return src.stat().st_size, out.stat().st_size


def main():
    before = after = 0
    for d, w, q in (("assets/img", 1200, 78), ("assets/layers", 1280, 80)):
        for f in sorted((ROOT / d).glob("*.webp")):
            r = shrink(f, w, q)
            if r:
                before += r[0]; after += r[1]
                print(f"{f.relative_to(ROOT).as_posix():38s} {r[0] // 1024:5d} KB -> {r[1] // 1024:4d} KB")
    print(f"total {before / 1e6:.1f} MB -> {after / 1e6:.1f} MB")

    thumb = ROOT / "dist" / "thumb.png"
    if thumb.exists():
        Image.open(thumb).convert("RGB").resize((1200, 630), Image.LANCZOS).save(ROOT / "assets" / "og.jpg", "JPEG", quality=84, optimize=True, progressive=True)
        print("assets/og.jpg", (ROOT / "assets" / "og.jpg").stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
