"""Second step after render-shelf.py: saves the cabinet pictures for the site and works out, as
percentages of the picture, where each trophy can be clicked and where it stands.

    python scripts/fit-shelf.py RENDERS_DIR [octagon]
"""
import json
import pathlib
import sys

from PIL import Image

PAGE_W, PAGE_H, FOOT = 720, 1000, 962


def place(picture, size, x, y, kw, kh):
    """The part of `picture` that starts at `x`, `y`, shrunk by `kw` and `kh` to `size`. Parts
    beyond its edges are clear."""
    pad = 64
    wide = Image.new("RGBA", (picture.width + 2 * pad, picture.height + 2 * pad))
    wide.paste(picture, (pad, pad))
    x, y = x + pad, y + pad
    return wide.resize(size, Image.LANCZOS, box=(x, y, x + size[0] * kw, y + size[1] * kh))


source, root = pathlib.Path(sys.argv[1]), pathlib.Path(__file__).parent.parent
name = "shelf-octagon" if "octagon" in sys.argv[2:] else "shelf"
pictures = root / "public" / name
pictures.mkdir(exist_ok=True)
places, shape = {}, {}
for layout, sizes in {"wide": (2600, 1500), "tall": (1240, 720)}.items():
    data = json.loads((source / f"{layout}.json").read_text())
    cups = json.loads((source / f"{layout}-cups.json").read_text())
    shelf = Image.open(source / f"{layout}-full.png")
    flat = Image.new("RGB", shelf.size, (14, 20, 40))
    flat.paste(shelf, (0, 0), shelf)
    pc = lambda values: [round(v * 100, 3) for v in values]
    left, top, right, bottom = data["opening"]
    shape[layout] = dict(aspect=round(data["aspect"], 4), opening=pc([left, top, right - left, bottom - top]))
    for slug, p in data["places"].items():
        # The trophy cut out of this very picture, set on a page like the ones in public/inter-iit.
        # Where that page lies on the shelf follows from where it was cut, to the pixel.
        cx, cy, full_w, full_h = cups[slug]
        cut = Image.open(source / f"{layout}-cup-{slug}.png").convert("RGBA")
        l, t, r, b = cut.getchannel("A").point(lambda v: 255 * (v > 6)).getbbox()
        trophy = cut.crop((l, t, r, b))
        trophy_w, trophy_h = trophy.size
        k = min((FOOT - 12) / trophy.height, (PAGE_W - 16) / trophy.width)
        trophy = trophy.resize((round(trophy.width * k), round(trophy.height * k)), Image.LANCZOS)
        page = Image.new("RGBA", (PAGE_W, PAGE_H))
        px, py = (PAGE_W - trophy.width) // 2, FOOT - trophy.height
        page.paste(trophy, (px, py))
        page.save(pictures / f"{layout}-cup-{slug}.webp", quality=90)
        # The cabinet's picture shows this same cut-out, so the two cannot differ in the least.
        k_w, k_h = full_w / flat.width, full_h / flat.height
        ox, oy = int((cx + l) / k_w) - 1, int((cy + t) / k_h) - 1
        size = (int(trophy_w / k_w) + 4, int(trophy_h / k_h) + 4)
        own = place(cut, size, ox * k_w - cx, oy * k_h - cy, k_w, k_h)
        flat.paste(own, (ox, oy), own)
        stand = [(cx + l - px / k) / full_w, (cy + t - py / k) / full_h, PAGE_W / k / full_w, PAGE_H / k / full_h]
        zl, zt, zr, zb = p["zone"]
        gl, gt, gr, gb = p["gap"]
        Image.open(source / f"{layout}-without-{slug}.png").convert("RGB").save(pictures / f"{layout}-without-{slug}.webp", quality=86)
        places.setdefault(slug, {})[layout] = dict(
            zone=pc([zl, zt, zr - zl, zb - zt]),
            edge=round((p["edge"] - zt) / (zb - zt) * 100, 2),
            gap=pc([gl, gt, gr - gl, gb - gt]),
            stand=pc(stand),
        )
    for width in sizes:
        flat.resize((width, round(width * shelf.height / shelf.width)), Image.LANCZOS).save(pictures / f"{layout}-{width}.webp", quality=86)
(root / f"components/hall/{name}.json").write_text(json.dumps(dict(shape=shape, places=places), indent=1) + "\n")
