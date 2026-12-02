"""
ABISMO: gerador de modelos 3D para o Roblox (Blender 4.x / 5.x)

COMO USAR NO BLENDER
  1. Abra o Blender e vá na aba "Scripting" (lá em cima).
  2. Clique em "Open" (Abrir), escolha este arquivo e clique em "Run Script" (▶).
  3. Todos os modelos aparecem na cena, organizados em fileiras, e o arquivo
     "Abismo_Assets.glb" é salvo na mesma pasta do .blend (ou na sua pasta de usuário).
  4. Importe o .glb no Roblox Studio (veja roblox/README.md).

Quer mudar algo? Edite as cores/formas aqui embaixo e rode de novo, ou modele à mão
por cima. Só mantenha o NOME de cada objeto (é assim que o jogo encontra o modelo).

LINHA DE COMANDO
  blender -b -P gerar_modelos.py -- --out Abismo_Assets.glb [--preview pasta_previas]

Convenções: frente do modelo = +Y no Blender (vira -Z no Roblox), em cima = +Z.
As cores ficam numa pequena textura-paleta, então tudo vira 1 textura só no Roblox.
"""

import math
import os
import random
import sys

import bmesh
import bpy
from mathutils import Euler, Matrix, Quaternion, Vector

GRID = 16  # paleta 16x16 cores
SWATCH = 8  # pixels por cor


def rgb(r, g, b):
    return (r, g, b)


def lerp_color(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


WHITE = rgb(245, 245, 245)
BLACK = rgb(15, 15, 22)
PUPIL = rgb(10, 10, 14)


# ---------------------------------------------------------------------------
# Paleta de cores -> textura
# ---------------------------------------------------------------------------
class Palette:
    def __init__(self):
        self.colors = []
        self.index = {}

    def get(self, color):
        key = tuple(int(max(0, min(255, c))) for c in color)
        if key not in self.index:
            if len(self.colors) >= GRID * GRID:
                raise RuntimeError("Paleta cheia: use menos cores diferentes.")
            self.index[key] = len(self.colors)
            self.colors.append(key)
        return self.index[key]

    @staticmethod
    def uv(idx):
        col, row = idx % GRID, idx // GRID
        return ((col + 0.5) / GRID, 1.0 - (row + 0.5) / GRID)

    def build_image(self, path):
        size = GRID * SWATCH
        old = bpy.data.images.get("AbismoPalette")
        if old:
            bpy.data.images.remove(old)
        img = bpy.data.images.new("AbismoPalette", size, size, alpha=False)
        pixels = [0.5] * (size * size * 4)
        for idx, (r, g, b) in enumerate(self.colors):
            col, row = idx % GRID, idx // GRID
            for py in range(SWATCH):
                y = size - 1 - (row * SWATCH + py)
                for px in range(SWATCH):
                    i = (y * size + col * SWATCH + px) * 4
                    pixels[i : i + 4] = [r / 255, g / 255, b / 255, 1.0]
        img.pixels.foreach_set(pixels)
        img.filepath_raw = path
        img.file_format = "PNG"
        img.save()
        return img


# ---------------------------------------------------------------------------
# Construtor de malhas (tudo vira uma malha só por modelo)
# ---------------------------------------------------------------------------
class Builder:
    def __init__(self, palette):
        self.bm = bmesh.new()
        self.palette = palette
        self.layer = self.bm.faces.layers.int.new("pal")

    def _tag(self, faces, color):
        idx = self.palette.get(color)
        for face in faces:
            face[self.layer] = idx

    def blob(self, center, radii, color, rot=(0, 0, 0), segs=20, rings=14, profile=None, wobble=0.0):
        """Elipsoide com polo no eixo Y. profile(t) afina a seção ao longo de Y (t=0 atrás, 1 na frente)."""
        ret = bmesh.ops.create_uvsphere(self.bm, u_segments=segs, v_segments=rings, radius=1.0)
        verts = ret["verts"]
        faces = {f for v in verts for f in v.link_faces}
        for v in verts:
            x, y, z = v.co.x, v.co.z, -v.co.y  # polo Z -> Y
            if profile:
                s = profile((y + 1) / 2)
                x *= s
                z *= s
            if wobble:
                k = 1 + wobble * math.sin(x * 5.1 + y * 3.7) * math.cos(z * 4.3 + y * 2.1)
                x, y, z = x * k, y * k, z * k
            v.co = Vector((x * radii[0], y * radii[1], z * radii[2]))
        matrix = Matrix.Translation(Vector(center)) @ Euler(tuple(math.radians(a) for a in rot)).to_matrix().to_4x4()
        bmesh.ops.transform(self.bm, matrix=matrix, verts=verts)
        self._tag(faces, color)
        return verts

    def tube(self, points, radii, color, sides=12, caps=True):
        """Tubo que segue uma lista de pontos, com raio variável."""
        points = [Vector(p) for p in points]
        n = len(points)
        tangent0 = (points[1] - points[0]).normalized()
        helper = Vector((0, 0, 1)) if abs(tangent0.z) < 0.9 else Vector((1, 0, 0))
        normal = tangent0.cross(helper).normalized()
        previous = tangent0
        rings = []
        for i, point in enumerate(points):
            if i == 0:
                tangent = tangent0
            elif i == n - 1:
                tangent = (points[i] - points[i - 1]).normalized()
            else:
                tangent = (points[i + 1] - points[i - 1]).normalized()
            axis = previous.cross(tangent)
            if axis.length > 1e-6:
                normal = Quaternion(axis.normalized(), previous.angle(tangent)) @ normal
            previous = tangent
            binormal = tangent.cross(normal).normalized()
            radius = max(radii[i], 0.01)
            ring = []
            for k in range(sides):
                a = 2 * math.pi * k / sides
                ring.append(self.bm.verts.new(point + (normal * math.cos(a) + binormal * math.sin(a)) * radius))
            rings.append(ring)
        faces = []
        for i in range(n - 1):
            a, b = rings[i], rings[i + 1]
            for k in range(sides):
                k2 = (k + 1) % sides
                faces.append(self.bm.faces.new((a[k], a[k2], b[k2], b[k])))
        if caps:
            faces.append(self.bm.faces.new(list(reversed(rings[0]))))
            faces.append(self.bm.faces.new(rings[-1]))
        self._tag(faces, color)

    def cone(self, base, tip, radius, color, sides=10):
        self.tube([base, tip], [radius, 0.01], color, sides)

    def eye(self, center, radius, direction, iris=None):
        center = Vector(center)
        d = Vector(direction).normalized()
        self.blob(center, (radius, radius, radius), WHITE, segs=14, rings=10)
        if iris:
            self.blob(center + d * radius * 0.6, (radius * 0.62,) * 3, iris, segs=12, rings=8)
        self.blob(center + d * radius * 0.72, (radius * 0.48,) * 3, PUPIL, segs=12, rings=8)
        self.blob(center + d * radius * 0.95 + Vector((0, 0, radius * 0.3)), (radius * 0.16,) * 3, WHITE, segs=8, rings=6)

    def to_object(self, name, location):
        bm = self.bm
        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        uv_layer = bm.loops.layers.uv.new("UVMap")
        for face in bm.faces:
            u, v = Palette.uv(face[self.layer])
            for loop in face.loops:
                loop[uv_layer].uv = (u, v)
        mesh = bpy.data.meshes.new(name)
        bm.to_mesh(mesh)
        bm.free()
        for poly in mesh.polygons:
            poly.use_smooth = True
        obj = bpy.data.objects.new(name, mesh)
        obj.location = location
        bpy.context.scene.collection.objects.link(obj)
        return obj


# ---------------------------------------------------------------------------
# Perfis de corpo
# ---------------------------------------------------------------------------
def fish_profile(t):
    # cauda afinando atrás, cabeça redonda na frente
    return max(0.16, math.sin(math.pi / 2 * min(1.0, t / 0.55)) ** 0.9)


def squid_profile(t):
    return max(0.05, math.sin(math.pi / 2 * t) ** 0.8)


def shell_profile(t):
    return max(0.3, math.sin(math.pi * t) ** 0.45)


# ---------------------------------------------------------------------------
# Criaturas (mesmos Ids de src/shared/Config/Creatures.luau)
# ---------------------------------------------------------------------------
def fish(b, c, opt):
    light = lerp_color(c, WHITE, 0.55)
    fin = opt.get("fin", lerp_color(c, WHITE, 0.25))
    b.blob((0, 0, 0), (0.62, 1.45, 0.82), c, segs=28, rings=20, profile=fish_profile)
    b.blob((0, 0.08, -0.2), (0.56, 1.3, 0.64), light, segs=24, rings=16, profile=fish_profile)
    if opt.get("stripes"):
        for y in (0.55, -0.05, -0.6):
            k = fish_profile((y / 1.45 + 1) / 2) * math.sqrt(max(0.0, 1 - (y / 1.45) ** 2))
            b.blob((0, y, 0), (0.62 * k * 1.04, 0.1, 0.82 * k * 1.04), WHITE, segs=20, rings=10)
    # cauda (duas lâminas abertas para trás)
    for side in (1, -1):
        b.blob((0, -1.72, 0.3 * side), (0.04, 0.55, 0.2), fin, rot=(-42 * side, 0, 0))
    b.blob((0, 0.05, 0.78), (0.05, 0.62, 0.36), fin, rot=(-12, 0, 0))
    b.blob((0, -0.5, -0.66), (0.05, 0.36, 0.2), fin, rot=(15, 0, 0))
    for side in (1, -1):
        b.blob((0.6 * side, 0.45, -0.25), (0.32, 0.2, 0.05), fin, rot=(0, -25 * side, -30 * side))
    b.blob((0, 1.38, -0.12), (0.13, 0.05, 0.05), lerp_color(c, rgb(120, 20, 30), 0.6))
    for side in (1, -1):
        b.eye((0.42 * side, 0.92, 0.22), 0.2, (0.75 * side, 0.65, 0.1))


def angler(b, c, opt):
    glow = opt.get("glow", rgb(255, 240, 150))
    dark = lerp_color(c, BLACK, 0.5)
    b.blob((0, 0, 0), (0.85, 1.25, 0.85), c, segs=28, rings=20, profile=lambda t: max(0.25, math.sin(math.pi * t ** 0.6) ** 0.5))
    b.blob((0, 0.78, -0.35), (0.72, 0.55, 0.42), rgb(35, 10, 18))
    for i in range(-3, 4):
        x = i * 0.17
        b.cone((x, 1.05, -0.05), (x, 1.12, -0.38), 0.06, WHITE, sides=6)
        b.cone((x, 1.0, -0.72), (x, 1.07, -0.45), 0.05, WHITE, sides=6)
    for side in (1, -1):
        b.blob((0, -1.35, 0.3 * side), (0.05, 0.42, 0.4), dark, rot=(35 * side, 0, 0))
        b.blob((0.75 * side, 0.1, -0.2), (0.35, 0.22, 0.05), dark, rot=(0, 0, -30 * side))
    b.tube([(0, 0.55, 0.78), (0, 0.9, 1.35), (0, 1.45, 1.5), (0, 1.85, 1.25)], [0.05, 0.045, 0.04, 0.035], dark, sides=8)
    b.blob((0, 1.9, 1.1), (0.2, 0.2, 0.2), glow, segs=14, rings=10)
    for side in (1, -1):
        b.eye((0.5 * side, 0.65, 0.4), 0.17, (0.7 * side, 0.6, 0.3))


def eel(b, c, opt):
    glow = opt.get("glow")
    light = lerp_color(c, WHITE, 0.45)
    pts, radii = [], []
    count = 16
    for i in range(count):
        t = i / (count - 1)
        y = 1.6 - t * 5.2
        pts.append((0.32 * math.sin(t * 7.0), y, 0.08 * math.sin(t * 5.0)))
        radii.append(0.42 * (1 - t) ** 0.6 + 0.04)
    b.tube(pts, radii, c, sides=14)
    b.blob((0, 1.55, 0.0), (0.4, 0.55, 0.36), c)
    b.blob((0, 1.75, -0.12), (0.26, 0.3, 0.14), light)
    # crista nas costas
    crest = [(p[0], p[1], p[2] + radii[i] * 0.8) for i, p in enumerate(pts[2:-2], start=2)]
    b.tube(crest, [0.07] * len(crest), lerp_color(c, WHITE, 0.25), sides=6)
    if glow:
        for i in range(2, count - 2, 2):
            p = Vector(pts[i])
            for side in (1, -1):
                b.blob(p + Vector((radii[i] * 0.85 * side, 0, 0.05)), (0.09, 0.09, 0.09), glow, segs=8, rings=6)
    for side in (1, -1):
        b.eye((0.28 * side, 1.85, 0.16), 0.13, (0.7 * side, 0.6, 0.3))


def jelly(b, c, opt):
    glow = opt.get("glow", lerp_color(c, WHITE, 0.4))
    b.blob((0, 0, 0.45), (1.15, 1.15, 0.85), c, segs=28, rings=18, profile=None)
    b.blob((0, 0, 0.1), (1.05, 1.05, 0.25), lerp_color(c, BLACK, 0.15))
    b.blob((0, 0, 0.5), (0.55, 0.55, 0.45), glow)
    random.seed(7)
    for i in range(10):
        a = i / 10 * 2 * math.pi
        r = 0.55 + 0.35 * (i % 2)
        length = 2.2 + random.random() * 1.2
        pts = []
        for k in range(8):
            t = k / 7
            pts.append((math.cos(a) * r + 0.18 * math.sin(t * 6 + i), math.sin(a) * r + 0.18 * math.cos(t * 5 + i), 0.05 - t * length))
        b.tube(pts, [0.08 * (1 - t / 8) + 0.02 for t in range(8)], glow if i % 2 else lerp_color(c, WHITE, 0.3), sides=6)
    for i in range(4):
        a = i / 4 * 2 * math.pi + 0.4
        pts = [(math.cos(a) * 0.2, math.sin(a) * 0.2, -0.1 - t * 0.35) for t in range(5)]
        b.tube(pts, [0.16, 0.18, 0.16, 0.12, 0.06], lerp_color(c, WHITE, 0.5), sides=8)


def squid(b, c, opt):
    light = lerp_color(c, WHITE, 0.35)
    b.blob((0, -0.75, 0), (0.6, 1.55, 0.6), c, segs=26, rings=20, profile=squid_profile)
    for side in (1, -1):
        b.blob((0.45 * side, -1.75, 0), (0.55, 0.45, 0.05), light, rot=(0, 0, 25 * side))
    b.blob((0, 0.75, 0), (0.55, 0.5, 0.52), c)
    for i in range(8):
        a = i / 8 * 2 * math.pi
        pts = []
        for k in range(7):
            t = k / 6
            pts.append((math.cos(a) * (0.25 + 0.15 * t), 1.0 + t * 2.0, math.sin(a) * (0.25 + 0.15 * t) + 0.25 * math.sin(t * 4 + i)))
        b.tube(pts, [0.13 - 0.016 * k for k in range(7)], light if i % 2 else c, sides=7)
    for side in (1, -1):
        b.eye((0.46 * side, 0.82, 0.12), 0.22, (1 * side, 0.2, 0.1))


def ray(b, c, opt):
    light = lerp_color(c, WHITE, 0.5)
    dark = lerp_color(c, BLACK, 0.35)
    b.blob((0, 0, 0), (2.1, 1.25, 0.24), c, segs=32, rings=18, profile=lambda t: max(0.25, math.sin(math.pi * t ** 0.75) ** 0.4))
    b.blob((0, 0.05, -0.06), (1.95, 1.15, 0.2), light, segs=28, rings=14, profile=lambda t: max(0.25, math.sin(math.pi * t ** 0.75) ** 0.4))
    b.blob((0, 0.2, 0.12), (0.55, 0.95, 0.25), dark)
    b.tube([(0, -1.0, 0), (0, -2.2, 0.05), (0, -3.4, 0.2)], [0.13, 0.07, 0.02], dark, sides=8)
    random.seed(3)
    for _ in range(9):
        x = random.uniform(-1.4, 1.4)
        y = random.uniform(-0.6, 0.6)
        b.blob((x, y, 0.18 * (1 - abs(x) / 2.1) + 0.02), (0.16, 0.16, 0.05), light, segs=10, rings=6)
    for side in (1, -1):
        b.eye((0.33 * side, 0.85, 0.2), 0.13, (0.3 * side, 0.3, 1))


def crab(b, c, opt):
    dark = lerp_color(c, BLACK, 0.3)
    light = lerp_color(c, WHITE, 0.3)
    b.blob((0, 0, 0), (1.15, 0.85, 0.48), c, segs=26, rings=16, wobble=0.04)
    b.blob((0, 0, -0.2), (1.0, 0.75, 0.32), light)
    for side in (1, -1):
        b.tube([(0.8 * side, 0.4, 0), (1.25 * side, 0.85, 0.1), (1.35 * side, 1.25, 0.15)], [0.14, 0.13, 0.12], c, sides=8)
        b.blob((1.4 * side, 1.55, 0.18), (0.42, 0.55, 0.32), c)
        b.blob((1.25 * side, 2.0, 0.22), (0.12, 0.35, 0.12), dark, rot=(0, 0, 15 * side))
        b.blob((1.55 * side, 1.98, 0.18), (0.14, 0.35, 0.14), c, rot=(0, 0, -15 * side))
        for k in range(3):
            y = 0.35 - k * 0.38
            b.tube([(0.95 * side, y, -0.05), (1.55 * side, y - 0.05, 0.2), (1.95 * side, y - 0.1, -0.55)], [0.1, 0.08, 0.04], dark, sides=6)
        b.tube([(0.25 * side, 0.55, 0.3), (0.3 * side, 0.7, 0.75)], [0.06, 0.05], c, sides=6)
        b.eye((0.3 * side, 0.72, 0.85), 0.14, (0.3 * side, 1, 0.2))


def star(b, c, opt):
    light = lerp_color(c, WHITE, 0.55)
    b.blob((0, 0, 0), (0.55, 0.55, 0.25), c)
    for i in range(5):
        a = i / 5 * 2 * math.pi + math.pi / 2
        d = Vector((math.cos(a), math.sin(a), 0))
        pts = [d * 0.2, d * 0.8 + Vector((0, 0, 0.04)), d * 1.4 + Vector((0, 0, 0.1)), d * 1.85 + Vector((0, 0, 0.22))]
        b.tube(pts, [0.42, 0.3, 0.18, 0.06], c, sides=10)
        for k in (0.6, 1.0, 1.4):
            b.blob(d * k + Vector((0, 0, 0.2 - k * 0.05)), (0.07, 0.07, 0.07), light, segs=8, rings=6)
    for side in (1, -1):
        b.eye((0.18 * side, 0.1, 0.22), 0.12, (0, 0.3, 1))


def turtle(b, c, opt):
    shell = lerp_color(c, rgb(120, 80, 40), 0.35)
    plate = lerp_color(shell, BLACK, 0.3)
    skin = c
    b.blob((0, 0, 0.15), (1.25, 1.45, 0.62), shell, segs=28, rings=18, profile=shell_profile)
    b.blob((0, 0, -0.12), (1.15, 1.35, 0.3), lerp_color(c, WHITE, 0.45), profile=shell_profile)
    random.seed(5)
    for i in range(7):
        a = i / 6 * 2 * math.pi
        r = 0 if i == 0 else 0.65
        b.blob((math.cos(a) * r, math.sin(a) * r * 1.1, 0.55 if i == 0 else 0.42), (0.36, 0.4, 0.15), plate, segs=8, rings=6)
    b.blob((0, 1.65, 0.05), (0.38, 0.48, 0.34), skin)
    for side in (1, -1):
        b.blob((1.25 * side, 0.65, -0.1), (0.85, 0.32, 0.07), skin, rot=(0, 0, -25 * side))
        b.blob((0.95 * side, -1.05, -0.1), (0.45, 0.22, 0.06), skin, rot=(0, 0, 25 * side))
        b.eye((0.24 * side, 1.9, 0.18), 0.1, (0.7 * side, 0.7, 0.2))
    b.cone((0, -1.35, -0.05), (0, -1.75, -0.1), 0.12, skin)


def orb(b, c, opt):
    light = lerp_color(c, WHITE, 0.5)
    b.blob((0, 0, 0), (0.9, 0.9, 0.9), c, segs=28, rings=20, wobble=0.06)
    b.blob((0, 0, 0), (0.55, 0.55, 0.55), light)
    random.seed(11)
    for i in range(14):
        phi = math.acos(1 - 2 * (i + 0.5) / 14)
        theta = math.pi * (1 + 5 ** 0.5) * i
        d = Vector((math.cos(theta) * math.sin(phi), math.sin(theta) * math.sin(phi), math.cos(phi)))
        b.cone(d * 0.7, d * (1.6 + random.random() * 0.6), 0.16, light if i % 2 else c, sides=6)
    for i in range(10):
        a = i / 10 * 2 * math.pi
        b.blob((math.cos(a) * 2.1, math.sin(a) * 2.1, 0.3 * math.sin(a * 2)), (0.13,) * 3, WHITE, segs=8, rings=6)


def eyeball(b, c, opt):
    dark = lerp_color(c, BLACK, 0.45)
    b.blob((0, 0, 0), (1, 1, 1), rgb(236, 226, 214), segs=28, rings=20)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        b.tube([(math.cos(a) * 0.5, 0.3, math.sin(a) * 0.5), (math.cos(a) * 0.75, 0.55, math.sin(a) * 0.75)], [0.03, 0.02], rgb(200, 60, 60), sides=5)
    b.blob((0, 0.82, 0), (0.55, 0.25, 0.55), c)
    b.blob((0, 0.98, 0), (0.27, 0.1, 0.27), PUPIL)
    b.blob((0.18, 1.0, 0.2), (0.08, 0.04, 0.08), WHITE)
    for i in range(6):
        a = i / 6 * 2 * math.pi
        pts = [(math.cos(a) * 0.4, -0.85, math.sin(a) * 0.4)]
        for k in range(1, 6):
            t = k / 5
            pts.append((math.cos(a) * (0.4 + t * 0.5) + 0.2 * math.sin(t * 6 + i), -0.85 - t * 2.0, math.sin(a) * (0.4 + t * 0.5)))
        b.tube(pts, [0.12, 0.1, 0.08, 0.06, 0.04, 0.02], dark, sides=6)


SHAPES = {
    "fish": fish,
    "angler": angler,
    "eel": eel,
    "jelly": jelly,
    "squid": squid,
    "ray": ray,
    "crab": crab,
    "star": star,
    "turtle": turtle,
    "orb": orb,
    "eye": eyeball,
}

# Id, formato, cor, opções extras (espelha Creatures.luau)
CREATURES = [
    ("PeixeBolha", "fish", rgb(255, 200, 60), {}),
    ("CaranguejoCoral", "crab", rgb(255, 95, 70), {}),
    ("PeixeListrado", "fish", rgb(255, 130, 40), {"stripes": True}),
    ("EstrelaSaltitante", "star", rgb(255, 110, 160), {}),
    ("EnguiaFita", "eel", rgb(130, 210, 90), {}),
    ("PolvoMusgo", "squid", rgb(120, 150, 70), {}),
    ("RaiaPintada", "ray", rgb(90, 145, 210), {}),
    ("TartarugaAncia", "turtle", rgb(95, 135, 85), {}),
    ("LanternaAzul", "angler", rgb(45, 85, 165), {"glow": rgb(120, 200, 255)}),
    ("LulaDeVidro", "squid", rgb(175, 225, 255), {}),
    ("RaiaSombra", "ray", rgb(40, 40, 70), {}),
    ("MedusaAurora", "jelly", rgb(120, 255, 200), {"glow": rgb(200, 255, 235)}),
    ("EnguiaRubi", "eel", rgb(230, 20, 55), {"glow": rgb(255, 120, 140)}),
    ("BocaDeAbismo", "angler", rgb(60, 30, 40), {"glow": rgb(255, 230, 120)}),
    ("MedusaCoroa", "jelly", rgb(255, 120, 220), {"glow": rgb(255, 200, 240)}),
    ("SerpenteEletrica", "eel", rgb(70, 190, 255), {"glow": rgb(200, 245, 255)}),
    ("LulaTita", "squid", rgb(200, 40, 45), {}),
    ("OlhoErrante", "eye", rgb(255, 70, 90), {}),
    ("CaranguejoTita", "crab", rgb(125, 120, 145), {}),
    ("RaiaEspectral", "ray", rgb(205, 205, 255), {}),
    ("LeviataBebe", "eel", rgb(40, 60, 95), {"glow": rgb(255, 90, 60)}),
    ("PeixeEstelar", "fish", rgb(255, 240, 185), {"fin": rgb(255, 210, 120)}),
    ("MedusaNebulosa", "jelly", rgb(150, 80, 255), {"glow": rgb(230, 200, 255)}),
    ("CoracaoDoAbismo", "orb", rgb(255, 40, 90), {}),
]


# ---------------------------------------------------------------------------
# Submarino
# ---------------------------------------------------------------------------
def submarine(palette):
    body = rgb(255, 150, 40)
    stripe = rgb(245, 245, 245)
    metal = rgb(55, 62, 80)
    metal_light = rgb(130, 140, 160)
    neon = rgb(90, 235, 255)
    lamp = rgb(255, 246, 205)

    b = Builder(palette)
    sub_profile = lambda t: max(0.32, math.sin(math.pi * (0.15 + t * 0.85)) ** 0.5)
    b.blob((0, 0, 0), (1.75, 3.0, 1.62), body, segs=36, rings=26, profile=sub_profile)
    b.blob((0, 0, -0.35), (1.79, 2.7, 0.28), stripe, segs=36, rings=16, profile=sub_profile)
    # anel do casco e rebites
    b.tube([(0, -0.6, 0), (0, -0.45, 0)], [1.78, 1.78], metal_light, sides=36)
    for i in range(16):
        a = i / 16 * 2 * math.pi
        b.blob((math.cos(a) * 1.8, -0.53, math.sin(a) * 1.8), (0.07,) * 3, metal, segs=6, rings=4)
    # base da cabine
    b.tube([(0, 0.9, 0.95), (0, 0.9, 1.25)], [1.25, 1.2], metal_light, sides=28)
    # holofote
    b.tube([(0, 2.6, -0.6), (0, 3.25, -0.6)], [0.55, 0.62], metal, sides=18)
    b.blob((0, 3.25, -0.6), (0.52, 0.08, 0.52), lamp, segs=16, rings=8)
    # barbatanas
    b.blob((0, -2.45, 1.2), (0.12, 0.9, 0.8), body, rot=(-20, 0, 0))
    b.blob((0, -2.45, -1.05), (0.12, 0.7, 0.55), body, rot=(20, 0, 0))
    for side in (1, -1):
        b.blob((1.25 * side, -2.5, 0), (0.85, 0.65, 0.1), body, rot=(0, 0, 10 * side))
    # hélice
    b.tube([(0, -2.9, 0), (0, -3.25, 0)], [0.45, 0.3], metal, sides=14)
    b.blob((0, -3.3, 0), (0.15, 0.15, 0.15), metal_light)
    for i in range(2):
        b.blob((0, -3.3, 0), (0.14, 0.08, 0.8), metal_light, rot=(0, 45 + i * 90, 0), segs=10, rings=8)
    # propulsores laterais
    for side in (1, -1):
        b.blob((1.95 * side, -0.3, -0.6), (0.45, 1.1, 0.45), metal, segs=18, rings=12)
        b.tube([(1.95 * side, -1.35, -0.6), (1.95 * side, -1.5, -0.6)], [0.34, 0.34], neon, sides=14)
        b.tube([(1.55 * side, -0.3, -0.45), (1.75 * side, -0.3, -0.5)], [0.2, 0.2], metal, sides=8)
    # escotilhas
    for side in (1, -1):
        for k, y in enumerate((0.2, -1.2)):
            b.tube([(1.6 * side, y, 0.15), (1.72 * side, y, 0.15)], [0.42, 0.42], metal_light, sides=18)
            b.tube([(1.68 * side, y, 0.15), (1.76 * side, y, 0.15)], [0.3, 0.3], neon, sides=16)
    # antena e periscópio
    b.tube([(0, -1.0, 1.4), (0, -1.1, 2.6)], [0.07, 0.05], metal, sides=6)
    b.blob((0, -1.1, 2.65), (0.12, 0.12, 0.12), rgb(255, 60, 70), segs=8, rings=6)
    obj = b.to_object("Submarino", (0, 0, 0))

    glass = Builder(palette)
    glass.blob((0, 0.9, 1.25), (1.2, 1.45, 1.15), rgb(170, 230, 255), segs=28, rings=18)
    glass_obj = glass.to_object("Submarino_Vidro", (0, 0, 0))
    return [obj, glass_obj]


# ---------------------------------------------------------------------------
# Cenário: palmeira e rochas
# ---------------------------------------------------------------------------
def palm(palette, name, seed):
    random.seed(seed)
    trunk = rgb(150, 105, 65)
    trunk_dark = rgb(110, 75, 45)
    leaf = rgb(70, 170, 70)
    leaf_dark = rgb(45, 125, 55)
    b = Builder(palette)
    height = 9.0
    lean = random.uniform(0.8, 1.8)
    pts = []
    for k in range(10):
        t = k / 9
        pts.append(Vector((lean * t ** 2, 0, t * height)))
    for k in range(9):
        a, c = pts[k], pts[k + 1]
        b.tube([a, a.lerp(c, 0.85)], [0.5 - k * 0.025, 0.45 - k * 0.025], trunk if k % 2 == 0 else trunk_dark, sides=12)
        b.tube([a.lerp(c, 0.85), c], [0.42 - k * 0.025, 0.38 - k * 0.025], trunk_dark, sides=12)
    top = pts[-1]
    for i in range(3):
        a = i / 3 * 2 * math.pi
        b.blob(top + Vector((math.cos(a) * 0.35, math.sin(a) * 0.35, -0.35)), (0.32,) * 3, rgb(120, 80, 40), segs=10, rings=8)
    fronds = 8
    for i in range(fronds):
        a = i / fronds * 2 * math.pi + random.uniform(-0.15, 0.15)
        d = Vector((math.cos(a), math.sin(a), 0))
        length = random.uniform(3.6, 4.6)
        droop = random.uniform(1.4, 2.4)
        spine = []
        for k in range(9):
            t = k / 8
            spine.append(top + d * (t * length) + Vector((0, 0, 0.9 * math.sin(t * math.pi * 0.6) - droop * t ** 2)))
        b.tube(spine, [0.08] * 9, leaf_dark, sides=5)
        side_dir = Vector((-d.y, d.x, 0))
        for k in range(1, 8):
            t = k / 8
            p = spine[k]
            w = 0.9 * math.sin(t * math.pi) + 0.15
            for s in (1, -1):
                tip = p + side_dir * w * s + Vector((0, 0, -0.35 * w))
                b.tube([p, p.lerp(tip, 0.5) + Vector((0, 0, 0.05)), tip], [0.16, 0.12, 0.02], leaf if (k + i) % 2 else leaf_dark, sides=4)
    return b.to_object(name, (0, 0, 0))


def rock(palette, name, seed):
    random.seed(seed)
    stone = rgb(125, 120, 112)
    stone_dark = rgb(95, 90, 85)
    moss = rgb(95, 150, 70)
    b = Builder(palette)
    ret = bmesh.ops.create_icosphere(b.bm, subdivisions=3, radius=1.0)
    verts = ret["verts"]
    ox, oy, oz = random.uniform(0, 10), random.uniform(0, 10), random.uniform(0, 10)
    for v in verts:
        n = v.co.normalized()
        bump = 1 + 0.18 * math.sin(n.x * 4 + ox) * math.cos(n.y * 5 + oy) + 0.1 * math.sin(n.z * 7 + oz)
        v.co = Vector((n.x * 1.4, n.y * 1.1, n.z * 0.8)) * bump
        if v.co.z < -0.3:
            v.co.z = -0.3 - (v.co.z + 0.3) * 0.2
    bmesh.ops.recalc_face_normals(b.bm, faces=b.bm.faces)
    faces = {f for v in verts for f in v.link_faces}
    for f in faces:
        f.normal_update()
        if f.normal.z > 0.75:
            color = moss
        elif (f.index if f.index >= 0 else 0) % 3 == 0:
            color = stone_dark
        else:
            color = stone
        f[b.layer] = palette.get(color)
    obj = b.to_object(name, (0, 0, 0))
    for poly in obj.data.polygons:
        poly.use_smooth = False
    return obj


# ---------------------------------------------------------------------------
# Montagem da cena, material e exportação
# ---------------------------------------------------------------------------
def clear_scene():
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        bpy.data.meshes.remove(mesh)
    for mat in list(bpy.data.materials):
        bpy.data.materials.remove(mat)


def make_material(image):
    mat = bpy.data.materials.new("AbismoMaterial")
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    bsdf = nodes.get("Principled BSDF")
    tex = nodes.new("ShaderNodeTexImage")
    tex.image = image
    tex.interpolation = "Closest"
    mat.node_tree.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.55
    return mat


def build_all():
    clear_scene()
    palette = Palette()
    objects = []

    for i, (cid, shape, color, opt) in enumerate(CREATURES):
        b = Builder(palette)
        SHAPES[shape](b, color, opt)
        col, row = i % 6, i // 6
        objects.append(b.to_object(cid, (col * 7.0, row * 8.0, 0)))

    for obj in submarine(palette):
        obj.location = (-12, 0, 0)
        objects.append(obj)

    objects.append(palm(palette, "Palmeira", 1))
    objects[-1].location = (-12, 12, -2)
    objects.append(palm(palette, "Palmeira2", 2))
    objects[-1].location = (-18, 12, -2)
    for k in range(3):
        objects.append(rock(palette, "Rocha%d" % (k + 1), 10 + k))
        objects[-1].location = (-12 - k * 4, 24, 0)
    return palette, objects


def output_dir():
    if bpy.data.filepath:
        return os.path.dirname(bpy.data.filepath)
    return os.path.expanduser("~")


def parse_args():
    argv = sys.argv[sys.argv.index("--") + 1 :] if "--" in sys.argv else []
    args = {"out": None, "preview": None}
    i = 0
    while i < len(argv):
        if argv[i] in ("--out", "--preview") and i + 1 < len(argv):
            args[argv[i][2:]] = argv[i + 1]
            i += 2
        else:
            i += 1
    return args


def export(path, palette, objects):
    folder = os.path.dirname(os.path.abspath(path))
    image = palette.build_image(os.path.join(folder, "AbismoPalette.png"))
    material = make_material(image)
    for obj in objects:
        obj.data.materials.clear()
        obj.data.materials.append(material)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format="GLB",
        use_selection=False,
        export_apply=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print("[ABISMO] Exportado:", path, "| cores na paleta:", len(palette.colors))
    for obj in objects:
        tris = sum(len(p.vertices) - 2 for p in obj.data.polygons)
        aviso = "  <-- ACIMA DO LIMITE DO ROBLOX (20.000)" if tris > 20000 else ""
        print("   %-20s %6d triângulos%s" % (obj.name, tris, aviso))


def render_previews(folder, objects):
    os.makedirs(folder, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = "CYCLES"
    scene.cycles.device = "CPU"
    scene.cycles.samples = 12
    scene.render.resolution_x = 520
    scene.render.resolution_y = 400
    scene.render.film_transparent = False
    world = bpy.data.worlds.get("World") or bpy.data.worlds.new("World")
    scene.world = world
    world.use_nodes = True
    world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.05, 0.12, 0.22, 1)
    world.node_tree.nodes["Background"].inputs["Strength"].default_value = 0.6

    sun_data = bpy.data.lights.new("Sun", type="SUN")
    sun_data.energy = 3.5
    sun = bpy.data.objects.new("Sun", sun_data)
    sun.rotation_euler = Euler((math.radians(50), math.radians(10), math.radians(30)))
    scene.collection.objects.link(sun)

    cam_data = bpy.data.cameras.new("Cam")
    cam = bpy.data.objects.new("Cam", cam_data)
    scene.collection.objects.link(cam)
    scene.camera = cam

    def shoot(name, target, distance, elevation=25, azimuth=-35):
        bpy.context.view_layer.update()
        corners = [target.matrix_world @ Vector(c) for c in target.bound_box]
        center = sum(corners, Vector()) / 8
        size = max((max(c[i] for c in corners) - min(c[i] for c in corners)) for i in range(3))
        el, az = math.radians(elevation), math.radians(azimuth)
        offset = Vector((math.sin(az) * math.cos(el), math.cos(az) * math.cos(el), math.sin(el))) * size * distance
        cam.location = center + offset
        cam.rotation_euler = (-offset).to_track_quat("-Z", "Y").to_euler()
        for obj in objects:
            obj.hide_render = obj is not target and not (target.name == "Submarino" and obj.name == "Submarino_Vidro")
        scene.render.filepath = os.path.join(folder, name + ".png")
        bpy.ops.render.render(write_still=True)

    for obj in objects:
        if obj.name in ("Submarino_Vidro",):
            continue
        shoot(obj.name, obj, 1.5, azimuth=40, elevation=24)


def main():
    args = parse_args()
    palette, objects = build_all()
    out = args["out"] or os.path.join(output_dir(), "Abismo_Assets.glb")
    export(out, palette, objects)
    if args["preview"]:
        render_previews(args["preview"], objects)


main()
