"""Renders the Hall of Fame cabinet with the trophies standing in it, using the models in
render-trophies.py.

    python scripts/render-shelf.py studio.hdr OUTPUT_DIR wide|tall full|gaps|cups [--octagon] [--samples 256] [--width 2400]

"gaps" is, for each trophy, the piece of the cabinet around it with that trophy taken out;
"cups" is each trophy by itself, seen by the same camera in the same light, so that the one taken
out is the one on the shelf. Each run also writes LAYOUT.json, saying where everything is in the picture as
fractions of its size. fit-shelf.py turns the results into what the site uses.
"""
import importlib.util
import json
import math
import os
import pathlib
import sys

import bpy  # first: it brings bmesh with it
import bmesh
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector

spec = importlib.util.spec_from_file_location("trophies", pathlib.Path(__file__).with_name("render-trophies.py"))
models = importlib.util.module_from_spec(spec)
spec.loader.exec_module(models)

hdri, out, layout, state = sys.argv[1:5]
OCTAGON = "--octagon" in sys.argv
CUP = 960
SAMPLES, WIDTH = models.option("--samples", 256), models.option("--width", 2400)

# The middle of the cabinet: three shelves, alike on both sides, with the 12.0 trophy at the centre.
# From left to right and down, each meet goes from gold to bronze.
MIDDLE = [["xterra-2026", "rime-2026", "ebullient-2025"], ["adobe-2025", "meet-12", "jilo-2025"], ["isro-2025", "devrev-2023-agent", "adobe-2023"]]
# With --octagon: eight problem statements, each in a box of its own, in a ring around the
# 12.0 trophy. Its box is taller than the ones beside it, by the same amount above and below.
RING = list(zip(*MIDDLE))
PANEL = 0.14
# A bay is one opening: its left and right, its ceiling, its depth, and its shelves from the top down.
# A shelf is what stands on it, the room above it, and the widest and tallest a trophy may be.


def ring(left, right, top, side, small, height, deep):
    """The three columns of the middle, `side` being the width of the outer two, `small` the room
    above and below the centre, and `height` that of a problem statement's trophy."""
    room = top / 3 - EDGE
    centre = 3 * room - 2 * small
    middle = right - left - 2 * (side + PANEL)
    columns = [(left, side, [room] * 3), (left + side + PANEL, middle, [small, centre, small]), (right - side, side, [room] * 3)]
    bays = [
        (x, x + w, top, deep, [([slug], r, w * 0.8, height if slug != "meet-12" else r - 0.18, w) for slug, r in zip(slugs, rooms)])
        for slugs, (x, w, rooms) in zip(RING, columns)
    ]
    ceiling = top - small - EDGE
    return bays, [(left + side, 0, top), (right - side - PANEL, 0, top)], (left + side + PANEL, right - side - PANEL, ceiling - centre, ceiling)


if OCTAGON:
    if layout == "wide":
        EDGE, SIDE, TOP, FOOT, INNER = 0.42, 0.2, 0.2, 0.14, 15.7
        height, end = 8.22, 3.72
        middle, walls, octagon = ring(-INNER / 2 + end + PANEL, INNER / 2 - end - PANEL, height, 2.36, 1.86, 1.7, 1.95)
        bays = [
            (-INNER / 2, -INNER / 2 + end, height, 2.9, [(["meet-15"], height - EDGE, 4.05, 6.9, end)]),
            *middle,
            (INNER / 2 - end, INNER / 2, height, 2.9, [(["meet-14"], height - EDGE, 4.05, 6.9, end)]),
        ]
        walls += [(-INNER / 2 + end, 0, height), (INNER / 2 - end - PANEL, 0, height)]
    else:
        EDGE, SIDE, TOP, FOOT, INNER = 0.5, 0.16, 0.18, 0.12, 5.74
        low, big = 7.64, 3.75
        height = low + big + EDGE
        half_ = INNER / 2
        middle, walls, octagon = ring(-half_, half_, low, 1.8, 1.66, 1.5, 1.95)
        bays = [
            (-half_, -PANEL / 2, height, 1.95, [(["meet-15"], big, 2.5, 3.5, half_ - PANEL / 2)]),
            (PANEL / 2, half_, height, 1.95, [(["meet-14"], big, 2.5, 3.5, half_ - PANEL / 2)]),
            *middle,
        ]
        walls += [(-PANEL / 2, low, height)]
else:
    if layout == "wide":
        EDGE, SIDE, TOP, FOOT, INNER = 0.42, 0.2, 0.2, 0.14, 15.7
        rooms = [2.12, 2.72, 2.12]
        height = sum(rooms) + 3 * EDGE
        end = 4.5
        shelves = [(row, room, 1.78, room - 0.2, 2.06) for row, room in zip(MIDDLE, rooms)]
        bays = [
            (-INNER / 2, -INNER / 2 + end, height, 2.9, [(["meet-15"], height - EDGE, 4.05, 6.8, end)]),
            (-INNER / 2 + end + PANEL, INNER / 2 - end - PANEL, height, 1.95, shelves),
            (INNER / 2 - end, INNER / 2, height, 2.9, [(["meet-14"], height - EDGE, 4.05, 6.8, end)]),
        ]
        walls = [(-INNER / 2 + end, 0, height), (INNER / 2 - end - PANEL, 0, height)]
    else:
        EDGE, SIDE, TOP, FOOT, INNER = 0.5, 0.16, 0.18, 0.12, 5.74
        rooms = [1.92, 2.3, 1.92]
        low, big = sum(rooms) + 3 * EDGE, 3.75
        height = low + big + EDGE
        half_ = INNER / 2
        bays = [
            (-half_, -PANEL / 2, height, 1.95, [(["meet-15"], big, 2.5, 3.5, half_ - PANEL / 2)]),
            (PANEL / 2, half_, height, 1.95, [(["meet-14"], big, 2.5, 3.5, half_ - PANEL / 2)]),
            (-half_, half_, low, 1.95, [(row, room, 1.62, room - 0.2, 1.86) for row, room in zip(MIDDLE, rooms)]),
        ]
        walls = [(-PANEL / 2, low, height)]
TOTAL_W, TOTAL_H = INNER + 2 * SIDE, FOOT + TOP + height
DEPTH = 3.0
WARM, WALL = (1.0, 0.78, 0.38), (1.0, 0.6, 0.16)

bpy.ops.wm.read_factory_settings(use_empty=True)
make = models.Trophy()
lacquer = models.material("lacquer", (0.006, 0.013, 0.045), 0, 0.32, coat=0.3)
board = models.material("board", (0.008, 0.018, 0.06), 0, 0.2, coat=0.35)
back = models.material("back", (0.13, 0.125, 0.16), 0, 0.8)
brass = models.material("brass", (0.9, 0.6, 0.22), 1, 0.25)
glow = bpy.data.materials.new("glow")
glow.use_nodes = True
glow.node_tree.nodes["Principled BSDF"].inputs["Emission Color"].default_value = (*WARM, 1)
glow.node_tree.nodes["Principled BSDF"].inputs["Emission Strength"].default_value = 14


def box(x0, x1, y0, y1, z0, z1, mat, edge=0.012):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1)
    bmesh.ops.scale(bm, vec=(x1 - x0, y1 - y0, z1 - z0), verts=bm.verts)
    if edge:
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=edge, segments=3, profile=0.6, affect="EDGES")
    mesh = bpy.data.meshes.new("box")
    bm.to_mesh(mesh)
    bm.free()
    mesh.shade_smooth()
    mesh.set_sharp_from_angle(angle=math.radians(50))
    return make.add("box", mesh, mat, ((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2))


def spot(at, aim, power, angle, blend=0.7, size=0.05, color=WARM):
    light = bpy.data.lights.new("spot", "SPOT")
    light.energy, light.color, light.spot_size, light.spot_blend, light.shadow_soft_size = power, color, math.radians(angle), blend, size
    o = bpy.data.objects.new("spot", light)
    o.location = at
    o.rotation_euler = (Vector(aim) - Vector(at)).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)


half = INNER / 2
box(-half - SIDE, -half, 0, DEPTH + 0.1, 0, TOTAL_H, lacquer, 0.03)
box(half, half + SIDE, 0, DEPTH + 0.1, 0, TOTAL_H, lacquer, 0.03)
box(-half, half, 0, DEPTH + 0.1, TOTAL_H - TOP, TOTAL_H, lacquer, 0.03)
box(-half, half, 0, DEPTH + 0.1, 0, FOOT, lacquer, 0.03)
# A fine brass line around the opening.
for x in (-half, half - 0.022):
    box(x, x + 0.022, -0.012, 0.03, FOOT, TOTAL_H - TOP, brass, 0.004)
for z in (FOOT, TOTAL_H - TOP - 0.022):
    box(-half, half, -0.012, 0.03, z, z + 0.022, brass, 0.004)
for x, z0, z1 in walls:
    box(x, x + PANEL, 0.05, DEPTH, FOOT + z0, FOOT + z1, lacquer, 0.014)

# The centre's corners are cut, which makes its opening an octagon.
if OCTAGON:
    ox0, ox1, oz0, oz1 = octagon
    cut = (ox1 - ox0) * 0.17
    for x, sx in ((ox0, 1), (ox1, -1)):
        for z, sz in ((oz0 + FOOT, 1), (oz1 + FOOT, -1)):
            mesh, bm = bpy.data.meshes.new("corner"), bmesh.new()
            rows = [[bm.verts.new(v) for v in ((x, y, z), (x + sx * cut, y, z), (x, y, z + sz * cut))] for y in (0.06, 0.5)]
            bm.faces.new(rows[0])
            bm.faces.new(rows[1])
            for k in range(3):
                bm.faces.new((rows[0][k], rows[0][(k + 1) % 3], rows[1][(k + 1) % 3], rows[1][k]))
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            bm.to_mesh(mesh)
            bm.free()
            make.add("corner", mesh, board)
            line = box(-cut * 0.707, cut * 0.707, 0.045, 0.07, -0.009, 0.009, brass, 0.003)
            line.location = (x + sx * cut / 2, 0.0575, z + sz * cut / 2)
            line.rotation_euler = (0, sx * sz * math.pi / 4, 0)

places = []
for x0, x1, top, deep, shelves in bays:
    ceiling = FOOT + top
    box(x0, x1, deep, deep + 0.1, ceiling - sum(room + EDGE for _, room, *_ in shelves), ceiling, back, 0)
    for slugs, room, widest, tallest, pitch in shelves:
        floor = ceiling - room
        box(x0, x1, 0.06, deep, floor - EDGE, floor, board, 0.014)
        box(x0, x1, 0.05, 0.07, floor - 0.03, floor - 0.012, brass, 0.003)
        for i, slug in enumerate(slugs):
            x = (x0 + x1) / 2 + (i - (len(slugs) - 1) / 2) * pitch
            if room > 3.5:  # Set a little outwards, since the view from the middle draws it inwards.
                x += math.copysign(0.08 if layout == "wide" else 0.03, x)
            design, lines = models.TROPHIES[slug]
            before = set(bpy.data.objects)
            getattr(make, design)(lines)
            bpy.context.view_layer.update()
            parts = [o for o in bpy.data.objects if o not in before]
            corners = [o.matrix_world @ Vector(c) for o in parts if o.type != "EMPTY" for c in o.bound_box]
            w, h = 2 * max(abs(c.x) for c in corners), max(c.z for c in corners)
            size = min(widest / w, tallest / h)
            stand = bpy.data.objects.new("stand", None)
            bpy.context.collection.objects.link(stand)
            for o in parts:
                if not o.parent:  # What is on a plate stays on it.
                    o.parent = stand
            middle = deep * 0.52
            stand.location, stand.scale = (x, middle, floor), (size,) * 3
            places.append(dict(slug=slug, parts=parts, x=x, y=middle, w=w * size, h=h * size, floor=floor, ceiling=ceiling, pitch=pitch))
            # Its lamps: a warm spot in the ceiling, a little in front, aimed at the cup, and one
            # that throws a yellow pool on the wall behind it.
            front = 0.36 * deep / 1.95
            k, large = room * room, room > 3.5
            spot((x, front, ceiling - 0.03), (x, middle, floor + h * size * 0.55), (17 if large else 26) * k, 62)
            spot((x, deep - 0.5, ceiling - 0.03), (x, deep, floor + room * 0.42), (24 if large else 22) * k, 84 if large else 72, 0.9, color=WALL)
            ring = make.turned([(0.0, ceiling - 0.012), (0.06, ceiling - 0.012)], mat=glow, around=40)
            ring.location = (x, front, 0)
            rim = make.turned([(0.06, ceiling - 0.02), (0.085, ceiling - 0.02), (0.085, ceiling)], mat=brass, around=40)
            rim.location = (x, front, 0)
        ceiling = floor - EDGE

models.hdri = hdri
models.studio()
scene = bpy.context.scene
scene.world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.42
for o in list(bpy.data.objects):  # The portrait studio's lamps stay out; two broad, faint ones light the front.
    if o.type == "LIGHT" and o.data.type == "AREA":
        bpy.data.objects.remove(o)
for x in (-10, 10):
    light = bpy.data.lights.new("front", "AREA")
    light.shape, light.size, light.size_y, light.energy = "RECTANGLE", 4, 9, 260
    o = bpy.data.objects.new("front", light)
    o.location = (x, -10, TOTAL_H * 0.6)
    o.rotation_euler = (Vector((0, 0.8, TOTAL_H * 0.5)) - o.location).to_track_quat("-Z", "Y").to_euler()
    bpy.context.collection.objects.link(o)

# A level camera with a shifted lens keeps every edge of the cabinet straight.
camera, away = scene.camera, 32
eye = TOTAL_H * 0.68
camera.location, camera.rotation_euler = (0, -away, eye), (math.pi / 2, 0, 0)
camera.data.sensor_fit, camera.data.sensor_width = "HORIZONTAL", 36
camera.data.lens = 36 * away / TOTAL_W
camera.data.shift_y = (TOTAL_H / 2 - eye) / TOTAL_W
scene.render.resolution_x, scene.render.resolution_y = WIDTH, round(WIDTH * TOTAL_H / TOTAL_W)
scene.cycles.samples = SAMPLES
scene.cycles.max_bounces, scene.cycles.sample_clamp_indirect = 8, 6
bpy.context.view_layer.update()


def seen(x, y, z):
    p = world_to_camera_view(scene, camera, Vector((x, y, z)))
    return p.x, 1 - p.y


found = {}
for p in places:
    y = p["y"]
    left, top = seen(p["x"] - p["w"] / 2, y, p["floor"] + p["h"])
    right, _ = seen(p["x"] + p["w"] / 2, y, p["floor"])
    _, foot = seen(p["x"], y - 0.3 * p["h"] / 3.4 * 1.2, p["floor"])
    zl, zt = seen(p["x"] - p["pitch"] / 2, 0.06, p["ceiling"])
    zr, zb = seen(p["x"] + p["pitch"] / 2, 0.06, p["floor"] - EDGE)
    _, edge = seen(0, 0.06, p["floor"])
    side = p["pitch"] * 0.62
    gl, gt = seen(p["x"] - side, 0.06, p["ceiling"])
    gr, gb = seen(p["x"] + side, 0.06, p["floor"] - 0.03)
    p["gap"] = [max(gl, 0), gt, min(gr, 1), gb]
    found[p["slug"]] = dict(gap=p["gap"], trophy=[left, top, right, foot], zone=[zl, zt, zr, zb], edge=edge)
x0, y0 = seen(-half, 0, TOTAL_H - TOP)
x1, y1 = seen(half, 0, FOOT)
folder = pathlib.Path(out).resolve()
(folder / f"{layout}.json").write_text(json.dumps(dict(aspect=TOTAL_W / TOTAL_H, opening=[x0, y0, x1, y1], places=found)))
if state == "full":
    scene.render.filepath = str(folder / f"{layout}-full.png")
    bpy.ops.render.render(write_still=True)
elif state == "cups":
    r = scene.render
    r.use_border = r.use_crop_to_border = True
    cups = {}
    for p in places:
        # Large enough for the trophy to be CUP pixels tall. Everything else stays where it is for
        # light, shadow and reflections, and is only left out of the picture.
        left, top, right, foot = found[p["slug"]]["trophy"]
        r.resolution_x = round(CUP / (foot - top) * TOTAL_W / TOTAL_H)
        r.resolution_y = round(r.resolution_x * TOTAL_H / TOTAL_W)
        W, H = r.resolution_x, r.resolution_y
        dx, dy = (right - left) * 0.2, (foot - top) * 0.07
        x0, x1 = max(0, int((left - dx) * W)), min(W - 1, int((right + dx) * W))
        y0, y1 = max(0, int((top - dy) * H)), min(H - 1, int((foot + dy) * H))
        r.border_min_x, r.border_max_x = (x0 + 0.5) / W, (x1 + 0.5) / W
        r.border_min_y, r.border_max_y = (H - y1 + 0.5) / H, (H - y0 + 0.5) / H
        for o in bpy.data.objects:
            o.visible_camera = o in p["parts"]
        cups[p["slug"]] = [x0, y0, W, H]
        r.filepath = str(folder / f"{layout}-cup-{p['slug']}.png")
        bpy.ops.render.render(write_still=True)
    (folder / f"{layout}-cups.json").write_text(json.dumps(cups))
else:
    scene.render.use_border = scene.render.use_crop_to_border = True
    for p in places:
        r = scene.render
        r.border_min_x, r.border_max_y, r.border_max_x, r.border_min_y = p["gap"][0], 1 - p["gap"][1], p["gap"][2], 1 - p["gap"][3]
        for o in p["parts"]:
            o.hide_render = True
        r.filepath = str(folder / f"{layout}-without-{p['slug']}.png")
        bpy.ops.render.render(write_still=True)
        for o in p["parts"]:
            o.hide_render = False
print("rendered", layout, state, flush=True)
