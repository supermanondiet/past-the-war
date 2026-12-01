"""Cloud bands -> seamless transparent ink tiles; B-52 -> trimmed transparent cut-out.

Usage: python tools/make_sky_layers.py
Reads raw/cloud_*.png and raw/plane_*.png, writes assets/layers/*.webp
"""
from pathlib import Path
from PIL import Image, ImageOps
import numpy as np

ROOT = Path(__file__).resolve().parent.parent
RAW, OUT = ROOT / "raw", ROOT / "assets" / "layers"


def ink_alpha(path, max_w):
    g = ImageOps.grayscale(Image.open(path).convert("RGB"))
    if g.width > max_w:
        g = g.resize((max_w, round(g.height * max_w / g.width)), Image.LANCZOS)
    a = np.asarray(g).astype(np.float32) / 255.0
    paper = max(np.percentile(a, 97), 0.85)
    alpha = np.clip((paper - a) / (paper - 0.03), 0, 1) ** 0.85
    return alpha


def save(alpha, name, tone=14):
    h, w = alpha.shape
    rgba = np.zeros((h, w, 4), np.uint8)
    rgba[..., :3] = tone
    rgba[..., 3] = (np.clip(alpha, 0, 1) * 255).astype(np.uint8)
    p = OUT / f"{name}.webp"
    Image.fromarray(rgba, "RGBA").save(p, "WEBP", quality=86, method=6)
    print(f"{name:16s} {w}x{h}  {p.stat().st_size // 1024} KB")


def seamless_x(alpha, overlap=0.24):
    h, w = alpha.shape
    o = int(w * overlap)
    ramp = np.linspace(0, 1, o, dtype=np.float32)[None, :]
    out = alpha[:, : w - o].copy()
    out[:, :o] = alpha[:, :o] * ramp + alpha[:, w - o:] * (1 - ramp)
    return out


def crop_rows(alpha, thresh=0.05, margin=0.06, feather=0.12):
    rows = np.where(alpha.mean(axis=1) > thresh)[0]
    if len(rows) == 0:
        return alpha
    h = alpha.shape[0]
    m = int(h * margin)
    top, bot = max(0, rows[0] - m), min(h, rows[-1] + m)
    a = alpha[top:bot].copy()
    fh = max(1, int(a.shape[0] * feather))
    fade = np.ones(a.shape[0], np.float32)
    fade[:fh] = np.linspace(0, 1, fh)
    fade[-fh:] = np.linspace(1, 0, fh)
    return a * fade[:, None]


def trim(alpha, thresh=0.05, pad=8):
    ys, xs = np.where(alpha > thresh)
    y0, y1 = max(0, ys.min() - pad), min(alpha.shape[0], ys.max() + pad)
    x0, x1 = max(0, xs.min() - pad), min(alpha.shape[1], xs.max() + pad)
    return alpha[y0:y1, x0:x1]


if __name__ == "__main__":
    for src in sorted(RAW.glob("cloud_*.png")):
        a = ink_alpha(src, 2400)
        a = crop_rows(seamless_x(a))
        save(a, src.stem, tone=20)
    for src in sorted(RAW.glob("plane_*.png")):
        a = trim(ink_alpha(src, 1800))
        save(a, src.stem, tone=10)
