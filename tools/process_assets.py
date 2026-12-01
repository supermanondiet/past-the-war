"""
Asset pipeline for PAST THE WAR.

raw/<name>.png  ->  assets/img/<name>.webp      (full-frame panels & environments, greyscale, web-sized)
raw/cut_<name>.png -> assets/layers/<name>.webp (ink-on-white cut-outs converted to transparent ink)

Usage:  python tools/process_assets.py
"""
from pathlib import Path
from PIL import Image, ImageOps, ImageFilter
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "raw"
IMG = ROOT / "assets" / "img"
LAY = ROOT / "assets" / "layers"
IMG.mkdir(parents=True, exist_ok=True)
LAY.mkdir(parents=True, exist_ok=True)

MAX_W = 2400


def to_grey(im: Image.Image) -> Image.Image:
    """Strict greyscale (The Boat palette): drop any colour cast, gentle contrast lift."""
    g = ImageOps.grayscale(im.convert("RGB"))
    g = ImageOps.autocontrast(g, cutoff=0.4)
    return g


def resize(im: Image.Image, max_w=MAX_W) -> Image.Image:
    if im.width > max_w:
        h = round(im.height * max_w / im.width)
        im = im.resize((max_w, h), Image.LANCZOS)
    return im


def process_panel(src: Path):
    im = Image.open(src)
    g = resize(to_grey(im))
    out = IMG / (src.stem + ".webp")
    g.convert("RGB").save(out, "WEBP", quality=82, method=6)
    print(f"panel  {src.name:40s} -> {out.relative_to(ROOT)}  {g.size}  {out.stat().st_size//1024} KB")


def process_cutout(src: Path, max_w=MAX_W):
    """White paper -> transparent. Ink darkness becomes alpha, colour becomes pure ink black.
    Composited over white this reproduces the original wash; over grey it darkens like real ink."""
    name = src.stem[len("cut_"):]
    g = to_grey(Image.open(src))
    g = resize(g, max_w)
    a = np.asarray(g).astype(np.float32) / 255.0
    # paper point: anything this light is treated as blank paper
    paper = np.percentile(a, 97)
    paper = max(paper, 0.85)
    alpha = np.clip((paper - a) / (paper - 0.02), 0, 1)
    alpha = alpha ** 0.9
    # feather the image border so no hard edge appears in parallax
    h, w = alpha.shape
    fy = np.minimum(np.arange(h), np.arange(h)[::-1]) / max(1, h * 0.015)
    fx = np.minimum(np.arange(w), np.arange(w)[::-1]) / max(1, w * 0.015)
    edge = np.clip(np.minimum.outer(fy, fx), 0, 1)
    alpha *= edge
    rgba = np.zeros((h, w, 4), dtype=np.uint8)
    rgba[..., 0:3] = 12  # warm ink black
    rgba[..., 3] = (alpha * 255).astype(np.uint8)
    out = LAY / (name + ".webp")
    Image.fromarray(rgba, "RGBA").save(out, "WEBP", quality=85, method=6)
    print(f"cutout {src.name:40s} -> {out.relative_to(ROOT)}  {(w, h)}  {out.stat().st_size//1024} KB")


def main():
    for src in sorted(RAW.glob("*.png")):
        if src.stem.startswith("cut_"):
            # sprites stay small
            small = any(k in src.stem for k in ("bomb", "b52", "title", "blast"))
            process_cutout(src, 1400 if small else MAX_W)
        else:
            process_panel(src)


if __name__ == "__main__":
    main()
