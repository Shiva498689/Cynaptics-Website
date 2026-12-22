"""Renders the Hall of Fame trophies with Blender's Cycles.

Needs Python 3.13 with `pip install bpy` and a studio HDRI (Poly Haven's
studio_small_08, CC0):

    python scripts/render-trophies.py studio.hdr OUTPUT_DIR [slug ...] [--samples 220] [--height 1100]

Then run fit-trophies.py on OUTPUT_DIR. To add a trophy, add a line to TROPHIES.
"""
import math
import os
import sys

import bpy  # first: it brings bmesh with it
import bmesh
import numpy as np

# slug: (design, lines on the plate). Both designs are modelled on the real ones, from the photos of
# the Tech Meet 14.0 trophies: "overall" for the meet, "medal" for a problem statement.
TROPHIES = {
    "meet-15": ("overall", ["INTER IIT", "TECH MEET 15.0", "OVERALL", "2ND RUNNER UP"]),
    "meet-14": ("overall", ["INTER IIT", "TECH MEET 14.0", "OVERALL", "2ND RUNNER UP"]),
    "meet-12": ("overall", ["INTER IIT", "TECH MEET 12.0", "OVERALL", "7TH PLACE"]),
    "rime-2026": ("medal", ["INTER IIT", "TECH MEET 15.0", "RIME", "SILVER"]),
    "xterra-2026": ("medal", ["INTER IIT", "TECH MEET 15.0", "XTERRA", "GOLD"]),
    "ebullient-2025": ("medal", ["INTER IIT", "TECH MEET 14.0", "EBULLIENT", "GOLD"]),
    "adobe-2025": ("medal", ["INTER IIT", "TECH MEET 14.0", "ADOBE", "SILVER"]),
    "jilo-2025": ("medal", ["INTER IIT", "TECH MEET 14.0", "JILO HEALTH", "SILVER"]),
    "isro-2025": ("medal", ["INTER IIT", "TECH MEET 14.0", "ISRO", "BRONZE"]),
    "devrev-2023-agent": ("medal", ["INTER IIT", "TECH MEET 12.0", "DEVREV", "SILVER"]),
    "adobe-2023": ("medal", ["INTER IIT", "TECH MEET 12.0", "ADOBE", "BRONZE"]),
}


def option(name, default):
    return int(sys.argv[sys.argv.index(name) + 1]) if name in sys.argv else default


hdri, out = sys.argv[1:3]
SAMPLES, HEIGHT = option("--samples", 220), option("--height", 1100)
wanted = [a for a in sys.argv[3:] if a in TROPHIES] or list(TROPHIES)


def material(name, color, metallic, roughness, wear=0.0, coat=0.0, bump=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    n, link = m.node_tree.nodes, m.node_tree.links.new
    p = n["Principled BSDF"]
    p.inputs["Base Color"].default_value = (*color, 1)
    p.inputs["Metallic"].default_value = metallic
    p.inputs["Roughness"].default_value = roughness
    p.inputs["Coat Weight"].default_value = coat
    p.inputs["Coat Roughness"].default_value = 0.04
    where = n.new("ShaderNodeTexCoord")
    if wear:  # Polish is never even: cloudy patches where it is a little duller.
        noise, spread = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeMapRange")
        noise.inputs["Scale"].default_value, noise.inputs["Detail"].default_value = 5, 8
        spread.inputs["From Min"].default_value, spread.inputs["From Max"].default_value = 0.35, 0.7
        spread.inputs["To Min"].default_value, spread.inputs["To Max"].default_value = roughness, roughness + wear
        link(where.outputs["Object"], noise.inputs["Vector"])
        link(noise.outputs["Fac"], spread.inputs["Value"])
        link(spread.outputs["Result"], p.inputs["Roughness"])
    if bump:  # Hand finishing: a barely visible unevenness that breaks up reflections.
        noise, b = n.new("ShaderNodeTexNoise"), n.new("ShaderNodeBump")
        noise.inputs["Scale"].default_value = 9
        b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = bump, 0.02
        link(where.outputs["Object"], noise.inputs["Vector"])
        link(noise.outputs["Fac"], b.inputs["Height"])
        link(b.outputs["Normal"], p.inputs["Normal"])
    return m


def scrollwork(size=640):
    """One repeat of the raised ornament, as heights from 0 to 1: a pair of leafy scrolls around a
    beaded bud, mirrored left and right."""
    across, up = np.meshgrid((np.arange(size) + 0.5) / size, (np.arange(size) + 0.5) / size)
    height = np.zeros((size, size))

    def blob(x, y, r, tall=1.0, stretch=1.0, angle=0.0):
        for at in (x, 1 - x):
            for shift in (-1, 0, 1):
                turn = angle if at == x else math.pi - angle
                dx, dy = across - at - shift, up - y
                u, v = dx * math.cos(turn) + dy * math.sin(turn), dy * math.cos(turn) - dx * math.sin(turn)
                d = (u / stretch) ** 2 + v ** 2
                np.maximum(height, tall * np.sqrt(np.clip(1 - d / r ** 2, 0, 1)), out=height)

    for cx, cy, r0, start, way in ((0.21, 0.63, 0.2, -2.0, 1), (0.23, 0.24, 0.155, 2.2, -1)):
        for k in range(90):  # A scroll winding inwards, with leaves along its outside.
            s = k / 89
            a, r = start + way * s * 9.5, r0 * (1 - s) ** 0.75 + 0.012
            x, y = cx + r * math.cos(a), cy + r * math.sin(a)
            blob(x, y, 0.017 + 0.024 * (1 - s), 0.9)
            if k % 7 == 3 and s < 0.62:
                blob(x + 0.04 * math.cos(a), y + 0.04 * math.sin(a), 0.026, 0.75, 2.2, a + way * 0.8)
    for row in range(7):
        for col in range(3):  # The bud.
            blob(0.5 + (col + (row % 2) / 2) * 0.042, 0.33 + row * 0.052, 0.024 * (1 - 0.06 * abs(row - 3)), 1.0)
    for k in range(9):
        blob(0.5 - 0.105 * math.sin(math.pi * (k + 0.5) / 9) - 0.02, 0.27 + k * 0.053, 0.02, 0.7, 1.7, math.pi / 2)
    for k in range(20):
        blob(k / 20, 0.035, 0.018, 0.7)
        blob(k / 20, 0.965, 0.018, 0.7)
    return height


def emboss(m, repeats, rows, depth, dark):
    """Raised ornament with darkened hollows, like stamped and antiqued metal."""
    n, link = m.node_tree.nodes, m.node_tree.links.new
    p, picture = n["Principled BSDF"], bpy.data.images.get("scrollwork")
    if not picture:
        height = scrollwork()
        picture = bpy.data.images.new("scrollwork", *height.shape[::-1], float_buffer=True, is_data=True)
        picture.pixels.foreach_set(np.repeat(height[..., None], 4, axis=2).astype(np.float32).ravel())
        picture.pack()
    where, lay, image, ramp, b = n.new("ShaderNodeTexCoord"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexImage"), n.new("ShaderNodeValToRGB"), n.new("ShaderNodeBump")
    image.image, image.interpolation = picture, "Cubic"
    lay.inputs["Scale"].default_value = (repeats, rows, 1)
    lay.inputs["Location"].default_value = (0.5 + 0.25 * repeats, 0, 0)
    color = tuple(p.inputs["Base Color"].default_value)
    ramp.color_ramp.elements[0].color = (*(c * dark for c in color[:3]), 1)
    ramp.color_ramp.elements[1].color, ramp.color_ramp.elements[1].position = color, 0.45
    b.inputs["Strength"].default_value, b.inputs["Distance"].default_value = 1, depth
    link(where.outputs["UV"], lay.inputs["Vector"])
    link(lay.outputs["Vector"], image.inputs["Vector"])
    link(image.outputs["Color"], ramp.inputs["Fac"])
    link(image.outputs["Color"], b.inputs["Height"])
    link(ramp.outputs["Color"], p.inputs["Base Color"])
    link(b.outputs["Normal"], p.inputs["Normal"])
    return m


def smooth(points, steps=10):
    """A curve through the points (Catmull-Rom)."""
    p = [points[0], *points, points[-1]]
    line = []
    for i in range(1, len(p) - 2):
        for s in range(steps):
            t = s / steps
            line.append(tuple(
                0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3)
                for a, b, c, d in zip(p[i - 1], p[i], p[i + 1], p[i + 2])
            ))
    return [*line, points[-1]]


class Trophy:
    def __init__(self):
        gold, silver = (1.0, 0.68, 0.22), (0.86, 0.87, 0.9)
        self.gold = material("gold", gold, 1, 0.08, wear=0.1, bump=0.04)
        self.satin = material("satin", (1.0, 0.64, 0.18), 1, 0.24, wear=0.08)
        self.silver = material("silver", silver, 1, 0.1, wear=0.1, bump=0.04)
        self.gold_relief = emboss(material("gold relief", gold, 1, 0.17), 12, 1, 0.014, 0.3)
        self.silver_relief = emboss(material("silver relief", silver, 1, 0.17), 6, 1, 0.026, 0.42)
        self.black = material("black", (0.006, 0.006, 0.007), 0, 0.3, coat=0.2)
        self.wood = material("wood", (0.085, 0.008, 0.006), 0, 0.2, wear=0.08, coat=0.7)
        self.panel = material("panel", (0.012, 0.01, 0.009), 0.2, 0.3)
        self.yellow = material("yellow", (0.85, 0.55, 0.01), 0.1, 0.35)
        self.ribbons = [material("ribbon", c, 0, 0.42) for c in ((0.55, 0.008, 0.02), (0.03, 0.03, 0.42), (0.85, 0.85, 0.88))]

    def add(self, name, mesh, mat, at=(0, 0, 0), turn=(0, 0, 0)):
        o = bpy.data.objects.new(name, mesh)
        o.location, o.rotation_euler = at, turn
        mesh.materials.append(mat)
        bpy.context.collection.objects.link(o)
        return o

    def turned(self, *sections, mat=None, ribs=None, knurl=None, around=360):
        """Spun from outlines of (radius, height). Each section is a smooth curve; edges fall
        between sections. `ribs` = (count, depth, from, to) gives it lobes between two heights, `knurl`
        = (count, depth) covers it in small raised diamonds."""
        line = [q for s in sections for q in (smooth(s, 40 if knurl else 10) if len(s) > 2 else s)]
        mesh = bpy.data.meshes.new("turned")
        verts, faces = [], []
        for r, z in line:
            for k in range(around):
                a = 2 * math.pi * k / around
                f = 1.0
                if ribs and ribs[2] < z < ribs[3]:
                    t = (z - ribs[2]) / (ribs[3] - ribs[2])
                    f += ribs[1] * math.sin(math.pi * t) ** 0.6 * (abs(math.cos(a * ribs[0] / 2)) ** 0.55 - 0.75)
                if knurl:
                    f += knurl[1] * abs(math.sin(a * knurl[0] / 2 + z * knurl[0] * 1.6) * math.sin(a * knurl[0] / 2 - z * knurl[0] * 1.6))
                verts.append((max(r, 1e-4) * f * math.cos(a), max(r, 1e-4) * f * math.sin(a), z))
        for j in range(len(line) - 1):
            for k in range(around):
                n = (k + 1) % around
                faces.append((j * around + k, j * around + n, (j + 1) * around + n, (j + 1) * around + k))
        mesh.from_pydata(verts, [], faces)
        # Around it from 0 to 1, and up it from 0 to 1.
        low, high = min(z for _, z in line), max(z for _, z in line)
        spread = mesh.uv_layers.new(name="around")
        for face in mesh.polygons:
            k = face.index % around
            for loop, (across, v) in zip(face.loop_indices, zip((k, k + 1, k + 1, k), face.vertices)):
                spread.data[loop].uv = (across / around, (verts[v][2] - low) / ((high - low) or 1))
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(38))
        return self.add("turned", mesh, mat or self.gold)

    def beads(self, count, r, size, z, mat=None):
        bm = bmesh.new()
        for k in range(count):
            a = 2 * math.pi * k / count
            made = bmesh.ops.create_uvsphere(bm, u_segments=16, v_segments=10, radius=size)
            bmesh.ops.translate(bm, verts=made["verts"], vec=(r * math.cos(a), r * math.sin(a), z))
        mesh = bpy.data.meshes.new("beads")
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        self.add("beads", mesh, mat or self.gold)

    def prism(self, sides, low, high, z0, z1, mat, edge=0.012, turn=0.0):
        """A block with flat sides, `low` and `high` being the distance from its middle to a side."""
        bm = bmesh.new()
        r = 1 / math.cos(math.pi / sides)
        corner = lambda k: math.pi / sides + 2 * math.pi * k / sides + turn
        rows = [[bm.verts.new((d * r * math.cos(corner(k)), d * r * math.sin(corner(k)), z)) for k in range(sides)] for d, z in ((low, z0), (high, z1))]
        bm.faces.new(rows[0][::-1])
        bm.faces.new(rows[1])
        for k in range(sides):
            n = (k + 1) % sides
            bm.faces.new((rows[0][k], rows[0][n], rows[1][n], rows[1][k]))
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=edge, segments=4, profile=0.6, affect="EDGES")
        mesh = bpy.data.meshes.new("prism")
        bm.to_mesh(mesh)
        bm.free()
        mesh.shade_smooth()
        mesh.set_sharp_from_angle(angle=math.radians(35))
        return self.add("prism", mesh, mat)

    def tube(self, points, thick, mat, ends=(0.5, 0.5), bumps=0, flat=1.0, both=True):
        """A bar along (x, z) points, on both sides. `ends` is how thin it gets, `bumps` a row of
        scallops along its outer side, `flat` its depth against its width."""
        line = smooth(points, 24)
        for side in (1, -1) if both else (1,):
            bm = bmesh.new()
            rings, last = [], len(line) - 1
            for i, (x, z) in enumerate(line):
                (xa, za), (xb, zb) = line[max(i - 1, 0)], line[min(i + 1, last)]
                size = math.hypot(xb - xa, zb - za) or 1
                nx, nz = -(zb - za) / size, (xb - xa) / size
                t = i / last
                r = thick * (ends[0] * (1 - t) + ends[1] * t + (1 - (ends[0] + ends[1]) / 2) * math.sin(math.pi * t))
                if bumps:
                    r *= 0.92
                scallop = lambda a: 1 + (0.42 * abs(math.sin(math.pi * bumps * t)) * max(math.cos(a), 0) ** 0.5 if bumps else 0)
                rings.append([bm.verts.new(((x + nx * r * scallop(a) * math.cos(a)) * side, r * flat * math.sin(a), z + nz * r * scallop(a) * math.cos(a))) for a in (2 * math.pi * k / 20 for k in range(20))])
            for a, b in zip(rings, rings[1:]):
                for k in range(20):
                    bm.faces.new((a[k], a[(k + 1) % 20], b[(k + 1) % 20], b[k]))
            bm.faces.new(rings[0])
            bm.faces.new(rings[-1])
            bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
            mesh = bpy.data.meshes.new("tube")
            bm.to_mesh(mesh)
            bm.free()
            mesh.shade_smooth()
            self.add("tube", mesh, mat)

    def ribbon(self, x, z, length, lean, mat, phase, width=0.062, y=-0.1):
        """A satin strip hanging from a handle."""
        verts, faces, rows = [], [], 60
        for i in range(rows + 1):
            t = i / rows
            cx, cy = x + lean * t ** 1.3 + 0.016 * math.sin(5 * t + phase), y - 0.05 * t + 0.022 * math.sin(7 * t + phase * 2)
            twist = 0.55 * math.sin(3.2 * t + phase)
            for s in (-0.5, 0, 0.5):
                verts.append((cx + s * width * math.cos(twist), cy + s * width * math.sin(twist) + (0.006 if s else 0), z - length * t - (0.03 * s if i == rows else 0)))
        for i in range(rows):
            for k in (0, 1):
                a = i * 3 + k
                faces.append((a, a + 1, a + 4, a + 3))
        mesh = bpy.data.meshes.new("ribbon")
        mesh.from_pydata(verts, [], faces)
        mesh.shade_smooth()
        self.add("ribbon", mesh, mat)

    def plate(self, w, h, z, front, tilt, lines):
        """A black plate with a thin gold frame, its lines between two laurel branches."""
        group = bpy.data.objects.new("plate", None)
        bpy.context.collection.objects.link(group)
        group.location, group.rotation_euler = (0, -front, z), (-tilt, 0, 0)
        def put(o, x, y, up, turn=(math.pi / 2, 0, 0)):
            o.location, o.rotation_euler, o.parent = (x, y, up), turn, group
            return o
        def bar(x, up, bw, bh, mat, deep):
            bm = bmesh.new()
            bmesh.ops.create_cube(bm, size=1)
            bmesh.ops.scale(bm, vec=(bw, deep, bh), verts=bm.verts)
            mesh = bpy.data.meshes.new("bar")
            bm.to_mesh(mesh)
            bm.free()
            put(self.add("bar", mesh, mat), x, 0, up, (0, 0, 0))
        bar(0, 0, w, h, self.panel, 0.016)
        for s in (-1, 1):
            bar(s * (w / 2 - 0.012), 0, 0.005, h - 0.024, self.satin, 0.02)
            bar(0, s * (h / 2 - 0.012), w - 0.024, 0.005, self.satin, 0.02)
            for k in range(9):  # The branch bends around the lines; its leaves come in pairs.
                a = math.radians(-62 + k * 15.5)
                cx, cy = s * w * (0.27 + 0.165 * math.cos(a)), h * 0.37 * math.sin(a)
                for lean in (-0.6, 0.6):
                    c = bpy.data.curves.new("leaf", "CURVE")
                    c.dimensions, c.fill_mode, c.extrude = "2D", "BOTH", 0.001
                    p = c.splines.new("BEZIER")
                    p.bezier_points.add(1)
                    size = h * 0.105
                    for q, (u, v) in zip(p.bezier_points, ((0, 0), (0, size))):
                        q.co = (u, v, 0)
                    p.bezier_points[0].handle_left, p.bezier_points[0].handle_right = (size * 0.33, size * 0.3, 0), (-size * 0.33, size * 0.3, 0)
                    p.bezier_points[1].handle_left, p.bezier_points[1].handle_right = (-size * 0.2, size * 0.75, 0), (size * 0.2, size * 0.75, 0)
                    p.use_cyclic_u = True
                    leaf = self.add("leaf", c, self.satin)
                    put(leaf, cx, -0.0105, cy)
                    leaf.rotation_mode = "XYZ"
                    leaf.rotation_euler = (math.pi / 2, -(s * a + s * lean), 0)
        for text, up, size, room in zip(lines, *(((0.34, 0.215, 0.0, -0.24), (0.1, 0.1, 0.23, 0.15), (0.3, 0.4, 0.62, 0.5)) if len(lines) == 4 else ((0.27, 0.03, -0.22), (0.14, 0.19, 0.12), (0.4, 0.62, 0.56)))):
            c = bpy.data.curves.new("text", "FONT")
            c.body, c.align_x, c.align_y, c.size, c.offset = text, "CENTER", "CENTER", h * size * 1.25, 0.0012
            o = put(self.add("text", c, self.satin), 0, -0.0105, h * up)
            bpy.context.view_layer.update()
            if o.dimensions.x > w * room:
                o.scale = (w * room / o.dimensions.x,) * 3

    def crown(self, count, r, z, h, mat):
        """Upright leaves around the rim, leaning outwards."""
        verts, faces = [], []
        for k in range(count):
            a0, start = 2 * math.pi * k / count, len(verts)
            for i in range(9):
                t = i / 8
                half = math.pi / count * 1.04 * (1 - t ** 2.6) ** 0.7
                for j in range(9):
                    s = j / 4 - 1
                    a = a0 + s * half
                    out = r + 0.1 * t ** 1.5 + 0.02 * (1 - s * s) + 0.012 * abs(math.sin(s * math.pi * 2.5)) * (1 - t * 0.6)
                    verts.append((out * math.cos(a), out * math.sin(a), z + h * t))
            for i in range(8):
                for j in range(8):
                    q = start + i * 9 + j
                    faces.append((q, q + 1, q + 10, q + 9))
        mesh = bpy.data.meshes.new("crown")
        mesh.from_pydata(verts, [], faces)
        mesh.shade_smooth()
        self.add("crown", mesh, mat)

    def overall(self, lines):
        self.prism(4, 0.5, 0.485, 0, 0.055, self.black)
        self.prism(4, 0.445, 0.425, 0.055, 0.72, self.black)
        self.plate(0.76, 0.54, 0.39, 0.443, math.atan2(0.02, 0.665), lines)
        self.prism(6, 0.345, 0.335, 0.72, 0.765, self.yellow, 0.006)
        self.prism(6, 0.29, 0.25, 0.765, 1.24, self.black)
        self.prism(6, 0.31, 0.3, 1.24, 1.285, self.black)
        self.turned([(0.27, 1.285), (0.272, 1.31)], [(0.262, 1.312), (0.285, 1.37), (0.272, 1.43), (0.235, 1.468)], mat=self.gold_relief)
        self.turned([(0.215, 1.465), (0.222, 1.53), (0.205, 1.6), (0.16, 1.65)], mat=self.silver, knurl=(44, 0.05))
        self.turned([(0.15, 1.645), (0.152, 1.72), (0.135, 1.78), (0.09, 1.81)], [(0.09, 1.812), (0.05, 1.815)])
        self.turned([(0.068, 1.81), (0.08, 1.98)], mat=self.black)
        self.turned([(0.05, 1.955), (0.13, 1.985), (0.21, 2.06), (0.262, 2.15)], ribs=(26, 0.16, 1.956, 2.16))
        self.turned([(0.258, 2.148), (0.3, 2.25), (0.325, 2.37), (0.335, 2.5)], mat=self.silver_relief)
        self.turned([(0.345, 2.5), (0.348, 2.52)], [(0.336, 2.522), (0.338, 2.572)], mat=self.silver)
        self.turned([(0.362, 2.572), (0.368, 2.58)], [(0.368, 2.582), (0.368, 2.665)], [(0.36, 2.672), (0.3, 2.674)])
        self.crown(20, 0.35, 2.668, 0.145, self.silver)
        self.turned([(0.33, 2.67), (0.335, 2.74), (0.31, 2.82), (0.27, 2.87)], mat=self.gold_relief)
        self.turned([(0.272, 2.868), (0.272, 2.885)], [(0.25, 2.887), (0.25, 2.905)], [(0.228, 2.907), (0.17, 2.955), (0.122, 3.04), (0.1, 3.15), (0.094, 3.2)], [(0.088, 3.203), (0.05, 3.205)])
        self.turned([(0.068, 3.2), (0.05, 3.36)], mat=self.black)
        self.turned([(0.056, 3.355), (0.056, 3.37)], [(0.02, 3.372), (0.036, 3.4), (0.016, 3.425)], [(0.02, 3.426), (0.044, 3.455), (0.018, 3.485)], [(0.014, 3.487), (0.024, 3.505), (0.012, 3.522)], [(0.012, 3.524), (0.018, 3.54), (0.009, 3.555)], [(0.01, 3.556), (0.012, 3.58), (0.001, 3.61)])
        self.tube([(0.7, 2.665), (0.625, 2.675), (0.565, 2.62), (0.53, 2.53), (0.49, 2.43), (0.44, 2.335), (0.4, 2.26), (0.375, 2.18), (0.385, 2.11), (0.41, 2.05)], 0.04, self.satin, (0.35, 0.5), bumps=12, flat=0.75)
        self.tube([(0.33, 2.51), (0.385, 2.49), (0.435, 2.42), (0.445, 2.36), (0.415, 2.3), (0.36, 2.275), (0.31, 2.28)], 0.028, self.satin, (0.9, 0.9))

    def medal(self, lines):
        for x in (-0.36, 0.36):
            for y in (-0.36, 0.36):
                foot = self.turned([(0.012, 0), (0.03, 0.02), (0.02, 0.05), (0.045, 0.085), (0.05, 0.12)], around=40)
                foot.location = (x, y, 0)
        self.prism(4, 0.43, 0.43, 0.1, 0.165, self.gold_relief, 0.02)
        self.prism(4, 0.4, 0.375, 0.165, 0.235, self.wood)
        self.prism(4, 0.345, 0.315, 0.235, 0.62, self.wood)
        self.plate(0.57, 0.33, 0.427, 0.333, math.atan2(0.03, 0.385), lines)
        self.prism(4, 0.335, 0.335, 0.62, 0.65, self.wood, 0.01)
        self.turned([(0.262, 0.65), (0.25, 0.86)], [(0.245, 0.865), (0.1, 0.866)], mat=self.wood)
        self.turned([(0.232, 0.865), (0.232, 0.885)], [(0.222, 0.887), (0.218, 0.97), (0.215, 1.045)], [(0.225, 1.047), (0.225, 1.065), (0.1, 1.067)], mat=self.gold_relief)
        for r, z in ((0.19, 1.066), (0.165, 1.13), (0.138, 1.19), (0.11, 1.248)):
            self.turned([(r * 0.93, z), (r, z + 0.014), (r, z + 0.034), (r * 0.9, z + 0.05), (r * 0.8, z + 0.064)], mat=self.silver)
        self.turned([(0.09, 1.31), (0.062, 1.36), (0.052, 1.43), (0.06, 1.5), (0.082, 1.54)], [(0.09, 1.542), (0.09, 1.562), (0.04, 1.565)], mat=self.silver)
        self.turned([(0.045, 1.56), (0.12, 1.62), (0.2, 1.76), (0.265, 1.92), (0.305, 2.06)], ribs=(14, 0.11, 1.565, 2.055))
        self.turned([(0.318, 2.06), (0.318, 2.075)])
        self.turned([(0.31, 2.076), (0.33, 2.16), (0.338, 2.24)], mat=self.gold_relief)
        self.turned([(0.345, 2.24), (0.345, 2.255)], [(0.336, 2.256), (0.338, 2.34)], [(0.345, 2.342), (0.3, 2.35)])
        self.beads(54, 0.335, 0.017, 2.36, self.silver)
        self.turned([(0.31, 2.35), (0.318, 2.4), (0.3, 2.47), (0.305, 2.54)], [(0.33, 2.545), (0.33, 2.562)], mat=self.silver)
        self.turned([(0.35, 2.562), (0.366, 2.585), (0.366, 2.61), (0.35, 2.63)], mat=self.gold_relief)
        self.turned([(0.345, 2.63), (0.22, 2.66), (0.13, 2.7), (0.105, 2.75)], [(0.118, 2.752), (0.118, 2.77)], [(0.1, 2.772), (0.092, 2.82), (0.1, 2.865)], [(0.118, 2.867), (0.156, 2.895), (0.156, 2.91), (0.09, 2.935), (0.062, 2.96)])
        self.turned([(0.05, 2.955), (0.07, 2.975), (0.05, 2.995)], [(0.05, 2.997), (0.082, 3.08), (0.086, 3.15), (0.062, 3.26), (0.038, 3.36), (0.034, 3.42)], [(0.046, 3.425), (0.048, 3.445), (0.03, 3.465), (0.001, 3.472)], mat=self.silver, ribs=(8, 0.1, 3.0, 3.3))
        self.tube([(0.31, 2.2), (0.4, 2.215), (0.49, 2.28), (0.56, 2.38), (0.605, 2.5), (0.612, 2.66)], 0.034, self.silver, (0.8, 0.12), flat=0.8)
        self.tube([(0.47, 2.2), (0.56, 2.27), (0.625, 2.37), (0.655, 2.48), (0.635, 2.6)], 0.024, self.silver, (0.3, 0.12))
        self.tube([(0.612, 2.66), (0.685, 2.54), (0.722, 2.42), (0.725, 2.29), (0.68, 2.16), (0.59, 2.06), (0.48, 1.97), (0.38, 1.9), (0.27, 1.85)], 0.04, self.silver, (0.12, 0.7), flat=0.8)
        self.tube([(0.38, 2.25), (0.44, 2.2), (0.44, 2.14), (0.39, 2.13)], 0.026, self.silver, (0.7, 0.7))
        self.tube([(0.25, 1.84), (0.3, 1.8), (0.315, 1.73), (0.28, 1.66), (0.285, 1.58), (0.3, 1.52)], 0.026, self.silver, (0.8, 0.12))
        for side in (-1, 1):
            for i, (dx, length, lean) in enumerate(((0.0, 1.17, 0.0), (0.062, 1.27, 0.035), (0.118, 1.08, 0.075), (0.03, 0.98, -0.03))):
                self.ribbon(side * (0.4 + dx * 0.55), 2.2, length, side * lean, self.ribbons[i % 3], i * 1.7 + (side > 0) * 0.9, y=-0.06 - 0.022 * (3 - i))
        for side in (-1, 1):  # The knot they hang from.
            bm = bmesh.new()
            bmesh.ops.create_uvsphere(bm, u_segments=20, v_segments=12, radius=0.05)
            mesh = bpy.data.meshes.new("knot")
            bm.to_mesh(mesh)
            bm.free()
            mesh.shade_smooth()
            knot = self.add("knot", mesh, self.ribbons[0], (side * 0.425, -0.07, 2.2))
            knot.scale = (1.1, 0.8, 0.7)


def studio():
    scene = bpy.context.scene
    world = bpy.data.worlds.new("studio")
    scene.world = world
    world.use_nodes = True
    n, link = world.node_tree.nodes, world.node_tree.links.new
    env, turn, where = n.new("ShaderNodeTexEnvironment"), n.new("ShaderNodeMapping"), n.new("ShaderNodeTexCoord")
    env.image = bpy.data.images.load(os.path.abspath(hdri))
    turn.inputs["Rotation"].default_value[2] = math.radians(150)
    link(where.outputs["Generated"], turn.inputs["Vector"])
    link(turn.outputs["Vector"], env.inputs["Vector"])
    link(env.outputs["Color"], n["Background"].inputs["Color"])
    n["Background"].inputs["Strength"].default_value = 0.7

    def soft_box(at, size, power, color=(1, 1, 1)):
        light = bpy.data.lights.new("box", "AREA")
        light.shape, light.size, light.size_y, light.energy, light.color = "RECTANGLE", *size, power, color
        o = bpy.data.objects.new("box", light)
        o.location = at
        bpy.context.collection.objects.link(o)
        aim = o.constraints.new("TRACK_TO")
        aim.target, aim.track_axis, aim.up_axis = target, "TRACK_NEGATIVE_Z", "UP_Y"

    target = bpy.data.objects.new("aim", None)
    target.location = (0, 0, 1.7)
    bpy.context.collection.objects.link(target)
    soft_box((-4.2, -3.2, 3.6), (1.1, 4.5), 260, (1, 0.97, 0.92))
    soft_box((4.4, -1.6, 2.6), (0.7, 4.5), 150)
    soft_box((0, -1.5, 6.5), (3, 1.2), 130)
    camera = bpy.data.objects.new("camera", bpy.data.cameras.new("camera"))
    camera.location = (0, -13.6, 2.95)
    camera.rotation_euler = (math.atan2(13.6, 2.95 - 1.77), 0, 0)
    camera.data.sensor_fit, camera.data.sensor_height, camera.data.lens = "VERTICAL", 24, 80
    bpy.context.collection.objects.link(camera)
    scene.camera = camera

    scene.render.engine = "CYCLES"
    scene.cycles.samples, scene.cycles.use_denoising = SAMPLES, True
    scene.cycles.max_bounces = 10
    scene.render.film_transparent = True
    scene.render.resolution_x, scene.render.resolution_y = round(HEIGHT * 0.72), HEIGHT
    scene.render.threads_mode, scene.render.threads = "FIXED", int(os.environ.get("OMP_NUM_THREADS", max(2, (os.cpu_count() or 4) - 3)))
    scene.view_settings.view_transform = "AgX"
    scene.view_settings.look = "AgX - High Contrast"
    scene.view_settings.use_curve_mapping = False
    scene.view_settings.exposure = 0.15
    scene.render.image_settings.file_format, scene.render.image_settings.color_mode = "PNG", "RGBA"


if __name__ == "__main__":
    for slug in wanted:
        bpy.ops.wm.read_factory_settings(use_empty=True)
        design, lines = TROPHIES[slug]
        studio()
        getattr(Trophy(), design)(lines)
        bpy.context.scene.render.filepath = os.path.join(os.path.abspath(out), slug + ".png")
        bpy.ops.render.render(write_still=True)
        print("rendered", slug, flush=True)
