"""Normalise the pet sprites onto one 400x400 transparent canvas, feet bottom-centred, as WebP.

Input : design-src/pet/pet-*.png   (cut-outs from the mascot sheet; pet-point is a hi-res source)
Output: public/pet/pet-*.webp  (same scale for every pose so swapping poses never changes the pet's size)

Run: python3 scripts/normalize-pet.py   (needs Pillow)
"""
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "design-src" / "pet"
DEST = ROOT / "public" / "pet"
DEST.mkdir(parents=True, exist_ok=True)
CANVAS = 400
FOOT = 14          # px of padding under the feet
POINT_H = 352      # pet-point arrives ~2.6x too large; scale it to the height of pet-sit

for png in sorted(SRC.glob("pet-*.png")):
    im = Image.open(png).convert("RGBA")
    if png.stem == "pet-point":
        s = POINT_H / im.height
        im = im.resize((round(im.width * s), POINT_H), Image.LANCZOS)
    assert im.width <= CANVAS and im.height <= CANVAS - FOOT, f"{png.name} too large: {im.size}"
    out = Image.new("RGBA", (CANVAS, CANVAS), (0, 0, 0, 0))
    out.paste(im, ((CANVAS - im.width) // 2, CANVAS - FOOT - im.height), im)
    dest = DEST / (png.stem + ".webp")
    out.save(dest, "WEBP", quality=90, method=6)
    print(f"{dest.name:18} {im.size} -> {dest.stat().st_size // 1024} KB")
