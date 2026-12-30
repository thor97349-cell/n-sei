"""Desdobra o cenário (xatlas) e pré-calcula a luz de cada luminária com o Cycles.
uso: bake.py cena.pkl saida_dir tamanho amostras"""
import sys, pickle, numpy as np, time, os
import xatlas, bpy, cv2
SRC, OUT, SZ, SP = sys.argv[1], sys.argv[2], int(sys.argv[3]), int(sys.argv[4])
C = pickle.load(open(SRC, 'rb')); s = C['S']
P, F = s['P'], s['F']
uvf = OUT + '/uv2.pkl'
import hashlib; key = hashlib.md5(P.tobytes() + F.tobytes() + str(SZ).encode()).hexdigest()
if os.path.exists(uvf) and pickle.load(open(uvf, 'rb'))['key'] == key: d = pickle.load(open(uvf, 'rb')); vm, F2, uv2 = d['vm'], d['F'], d['uv']
else:
    t = time.time(); at = xatlas.Atlas()
    # paredes/pisos com densidade cheia; miudezas com menos
    at.add_mesh(P.astype(np.float32), F.astype(np.uint32), s['N'].astype(np.float32))
    co = xatlas.ChartOptions(); co.max_iterations = 2; co.normal_deviation_weight = 1.0
    po = xatlas.PackOptions(); po.resolution = SZ; po.padding = 3; po.bilinear = True; po.create_image = False; po.texels_per_unit = 0
    lo, hi = 20., 160.
    for _ in range(9):   # maior densidade que cabe em uma folha
        mid = (lo + hi) / 2; po.texels_per_unit = mid; at.generate(co, po) if _ == 0 else at.generate(co, po)
        if at.atlas_count == 1 and max(at.width, at.height) <= SZ: lo = mid
        else: hi = mid
    po.texels_per_unit = lo; at.generate(co, po); vm, F2, uv2 = at[0]; uv2 = uv2 * np.array([at.width, at.height]) / SZ
    print('uv2', lo, 'tx/m', at.width, at.height, len(vm), time.time() - t); pickle.dump(dict(key=key, vm=vm, F=F2, uv=uv2), open(uvf, 'wb'))
# sondas de luz para objetos móveis
SALAS = {0: (0, 0, 5, 4.3), 1: (5.15, 0, 7.95, 2.95), 2: (8.1, 0, 9.5, 2.95), 3: (5.15, 3.1, 12, 4.25), 4: (5.9, 4.4, 7.7, 6.6), 5: (7.85, 4.4, 11.4, 7.6), 6: (9.65, 0, 13.2, 2.95), 7: (-3.2, 2.5, -.15, 5), 8: (12, 3.1, 20, 4.25)}
pr = []
for r, (x0, z0, x1, z1) in SALAS.items():
    nx, nz = max(2, round((x1 - x0) / .6)), max(2, round((z1 - z0) / .55))
    for i in range(nx):
        for j in range(nz):
            x, z = x0 + (i + .5) * (x1 - x0) / nx, z0 + (j + .5) * (z1 - z0) / nz
            for y in (.35, 1.05, 1.85):
                if any(c[0] - .02 < x < c[2] + .02 and c[1] - .02 < z < c[3] + .02 and y < c[4] + .05 for c in C['col']): continue
                pr.append((x, y, z, r))
pr = np.array(pr); print('sondas', len(pr))
B = lambda p: np.c_[p[:, 0], -p[:, 2], p[:, 1]]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'CYCLES'; sc.cycles.device = 'CPU'; sc.cycles.samples = SP; sc.cycles.max_bounces = 6; sc.cycles.diffuse_bounces = 5; sc.cycles.use_denoising = False
sc.cycles.caustics_reflective = False; sc.cycles.caustics_refractive = False; sc.cycles.sample_clamp_indirect = 3; sc.render.threads_mode = 'AUTO'
w = bpy.data.worlds.new('w'); sc.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
ALB = [.8, .5, .28, .6, .75, .45, .22, .5, .82, .75, .75, .25, .7, .5, .5, .5]
def malha(nome, P, N, F, uv, cor, img):
    me = bpy.data.meshes.new(nome); me.from_pydata(B(P).tolist(), [], F.tolist()); me.update()
    l = me.uv_layers.new(name='lm'); idx = F.reshape(-1); q = uv[idx].copy(); l.data.foreach_set('uv', q.astype(np.float32).reshape(-1))
    me.normals_split_custom_set_from_vertices(B(N).tolist())
    a = me.color_attributes.new('cor', 'FLOAT_COLOR', 'POINT'); a.data.foreach_set('color', np.c_[cor, np.ones(len(cor))].astype(np.float32).reshape(-1))
    m = bpy.data.materials.new(nome); m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); o = nt.nodes.new('ShaderNodeOutputMaterial'); d = nt.nodes.new('ShaderNodeBsdfDiffuse'); c = nt.nodes.new('ShaderNodeVertexColor'); c.layer_name = 'cor'
    nt.links.new(c.outputs[0], d.inputs[0]); nt.links.new(d.outputs[0], o.inputs[0]); t = nt.nodes.new('ShaderNodeTexImage'); t.image = img; nt.nodes.active = t; t.select = True
    me.materials.append(m); ob = bpy.data.objects.new(nome, me); sc.collection.objects.link(ob); return ob
img = bpy.data.images.new('lm', SZ, SZ, float_buffer=True); K = 5; n = len(pr) * 6; lado = int(np.ceil(np.sqrt(n))); PZ = lado * K; ip = bpy.data.images.new('pr', PZ, PZ, float_buffer=True)
cor = np.array(ALB)[s['L']][:, None] * s['T']; cor = np.clip(cor, 0, .85)
ob = malha('cena', P[vm], s['N'][vm], F2, uv2, cor[vm], img)
PP, NN, FF, UU = [], [], [], []
for i, (x, y, z, r) in enumerate(pr):
    for f in range(6):
        ax, sg = f // 2, 1 - 2 * (f % 2); n3 = np.zeros(3); n3[ax] = sg; u = np.roll(n3, 1) ; v = np.cross(n3, u); h = .012; c = np.array([x, y, z]) + n3 * h; k = len(PP); t = i * 6 + f; tx, ty = t % lado, t // lado
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)): PP.append(c + (a * u + b * v) * h); NN.append(n3); UU.append(((tx + .5 + a * .5) / lado, (ty + .5 + b * .5) / lado))
        FF += [[k, k + 1, k + 2], [k, k + 2, k + 3]]
op = malha('sondas', np.array(PP), np.array(NN), np.array(FF), np.array(UU), np.full((len(PP), 3), .5), ip)
# bloqueio da porta da frente
me = bpy.data.meshes.new('blq'); me.from_pydata(B(np.array([(-.07, 0, 3.2), (-.07, 0, 4.2), (-.07, 2.2, 4.2), (-.07, 2.2, 3.2)])).tolist(), [], [[0, 1, 2, 3]]); m = bpy.data.materials.new('blq'); m.use_nodes = True; me.materials.append(m); sc.collection.objects.link(bpy.data.objects.new('blq', me))
import mathutils
V = lambda x, y, z: mathutils.Vector((x, -z, y))
def ponto(x, y, z, e, r=.09): l = bpy.data.lights.new('p', 'POINT'); l.energy = e; l.shadow_soft_size = r; o = bpy.data.objects.new('p', l); o.location = V(x, y, z); sc.collection.objects.link(o); return o
def area(x, y, z, dx, dy, dz, w_, h_, e):
    l = bpy.data.lights.new('a', 'AREA'); l.shape = 'RECTANGLE'; l.size, l.size_y = w_, h_; l.energy = e; o = bpy.data.objects.new('a', l); o.location = V(x, y, z); o.rotation_euler = V(dx, dy, dz).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
def spot(p, a, e, ang, r=.12): l = bpy.data.lights.new('s', 'SPOT'); l.energy = e; l.spot_size = ang; l.spot_blend = .3; l.shadow_soft_size = r; o = bpy.data.objects.new('s', l); o.location = V(*p); o.rotation_euler = (V(*a) - V(*p)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(o); return o
L = C['luz']; y = 2.44; G = [
    [ponto(L['sala'][0], y, L['sala'][1], 60)],
    [ponto(.4, 1.62, .42, 22, .05)],
    [area(4.68, .92, 2.3, -1, 0, 0, 1.05, .6, 14)],
    [ponto(L['coz'][0], y, L['coz'][1], 40), ponto(L['area'][0], y, L['area'][1], 14)],
    [ponto(L['corr'][0], y, L['corr'][1], 22), ponto(L['corr2'][0], y, L['corr2'][1], 22)],
    [ponto(L['ban'][0], y, L['ban'][1], 26)],
    [ponto(12.94, .82, .26, 9, .05)],
    [area(2.5, 1.5, -.1, 0, -.15, 1, 2.5, 1.25, 7), area(9.6, 1.6, 1.5, -1, -.15, 0, 1.15, .95, 3), area(9.6, 1.5, 7.7, 0, -.15, -1, 1.35, 1.05, 3.5), area(11.4, 1.5, -.1, 0, -.15, 1, 1.55, 1.05, 3.5), spot((3.9, 4.6, -5), (2.5, 1.0, 1.4), 1500, .7), spot((12.6, 4.4, -5), (11.4, 1.0, 1.2), 1300, .5), spot((8.6, 4.2, 12.5), (9.6, 1.0, 6.2), 1300, .5), spot((14, 3.4, .8), (9, 1, 1.6), 900, .5)],
    [ponto(L['fil'][0], y, L['fil'][1], 38), ponto(L['hall'][0], y, L['hall'][1], 40), *[ponto(x, 2.08, 3.67, 7, .04) for x in (13.5, 16, 18.5)]]]
todos = [o for g in G for o in g]
def bake(o, im):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, margin=4 if o is ob else 0, use_clear=True)
    a = np.empty(im.size[0] * im.size[1] * 4, np.float32); im.pixels.foreach_get(a); return a.reshape(im.size[1], im.size[0], 4)[..., :3] @ np.array([.3, .55, .15])
sel = [int(a) for a in sys.argv[5].split(',')] if len(sys.argv) > 5 else range(9)
for g in sel:
    t = time.time()
    for o in todos: o.hide_render = o not in G[g]
    op.hide_render = True; ob.hide_render = False; a = bake(ob, img); op.hide_render = False; b = bake(op, ip)
    np.save(f'{OUT}/lm{g}.npy', a.astype(np.float16)); pb = b.reshape(lado, K, lado, K)[:, 1:4, :, 1:4].mean((1, 3)).reshape(-1)[:n].reshape(-1, 6); np.save(f'{OUT}/pr{g}.npy', pb.astype(np.float32))
    print('grupo', g, round(time.time() - t), 's  p99', np.percentile(a[a > 0], 99), flush=True)
np.save(OUT + '/pos.npy', pr); print('FIM', flush=True)
