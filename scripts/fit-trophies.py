"""Second step after render-trophies.py: scales each trophy to the same height on the same
foot line and saves it for the site.

    python scripts/fit-trophies.py RENDERS_DIR public/inter-iit
"""
import pathlib
import sys

from PIL import Image

WIDTH, HEIGHT, FOOT = 720, 1000, 962

source, out = map(pathlib.Path, sys.argv[1:3])
for file in sorted(source.glob("*-*.png")):
    trophy = Image.open(file).convert("RGBA")
    # The outline, leaving out the faint fringe a render has around it.
    trophy = trophy.crop(trophy.getchannel("A").point(lambda a: 255 * (a > 12)).getbbox())
    scale = min((FOOT - 12) / trophy.height, (WIDTH - 16) / trophy.width)
    trophy = trophy.resize((round(trophy.width * scale), round(trophy.height * scale)), Image.LANCZOS)
    page = Image.new("RGBA", (WIDTH, HEIGHT))
    page.paste(trophy, ((WIDTH - trophy.width) // 2, FOOT - trophy.height))
    page.save(out / f"{file.stem}.webp", quality=88)
    print(file.stem, trophy.size)
