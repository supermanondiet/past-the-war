"""Build a labelled contact sheet: python tools/contact.py <dir> <out.jpg> [id1,id2,...]"""
import sys
from pathlib import Path
from PIL import Image, ImageDraw

src = Path(sys.argv[1])
files = [src / (h + ".png") for h in sys.argv[3].split(",")] if len(sys.argv) > 3 else sorted(src.glob("*.png"))
files = [f for f in files if f.exists()]
cols, tw, th = 4, 480, 270
rows = (len(files) + cols - 1) // cols
sheet = Image.new("RGB", (cols * tw, rows * (th + 24)), "white")
d = ImageDraw.Draw(sheet)
for i, f in enumerate(files):
    im = Image.open(f).convert("RGB")
    im.thumbnail((tw, th))
    x, y = (i % cols) * tw, (i // cols) * (th + 24)
    sheet.paste(im, (x, y + 24))
    d.text((x + 6, y + 5), f"{i}: {f.stem}", fill="black")
sheet.save(sys.argv[2], quality=85)
print(sheet.size, len(files))
