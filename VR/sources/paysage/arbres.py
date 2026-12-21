"""Génère des arbres feuillus par colonisation de l'espace et rend trois vues
orthographiques par arbre (0°, 60°, 120°), au cadrage des plans de model.js :
7,52 m de large sur 9,4 m de haut, le sol à 0,56 m du bas de l'image."""
import sys,os; sys.path.insert(0,os.path.dirname(os.path.abspath(__file__))); from chemins import *
import bpy, bmesh, math, sys, json, time
import numpy as np
from scipy.spatial import cKDTree

OUT = sys.argv[sys.argv.index('--') + 1] if '--' in sys.argv else SORTIE
ONLY = [int(a) for a in sys.argv[sys.argv.index('--') + 2:]] if '--' in sys.argv and len(sys.argv) > sys.argv.index('--') + 2 else None
W, H = 640, 800          # pixels d'une vue
CARD_W, CARD_H, GROUND = 7.52, 9.4, 0.56

VARIANTS = [
    # graine, centre du houppier, rayons, hauteur du fût, nombre de lobes, points d'attraction, teinte
    dict(seed=11, center=(0, 0, 4.95), radii=(3.0, 3.0, 3.35), trunk=1.5, lobes=11, points=2600, hue=(0.055, 0.13, 0.022)),
    dict(seed=23, center=(0, 0, 5.05), radii=(2.35, 2.35, 3.4), trunk=1.4, lobes=10, points=2200, hue=(0.048, 0.118, 0.026)),
    dict(seed=37, center=(0, 0, 4.75), radii=(3.15, 3.05, 3.05), trunk=1.5, lobes=12, points=2600, hue=(0.062, 0.135, 0.022)),
    dict(seed=58, center=(0, 0, 4.3), radii=(2.5, 2.5, 2.9), trunk=1.2, lobes=9, points=2000, hue=(0.075, 0.15, 0.03)),
]


def unit(v):
    n = np.linalg.norm(v, axis=-1, keepdims=True)
    return v / np.maximum(n, 1e-9)


def attraction(rng, v):
    c, r = np.array(v['center']), np.array(v['radii'])
    # Lobes : boules posées près de la surface de l'ellipsoïde, pour une silhouette nuageuse.
    dirs = unit(rng.normal(size=(v['lobes'], 3)) * [1, 1, .9] + [0, 0, .08])
    lobe_c = c + dirs * r * rng.uniform(.5, .74, (v['lobes'], 1))
    lobe_r = rng.uniform(1.1, 1.8, v['lobes']) * r.mean() / 3
    pts = []
    while len(pts) < v['points']:
        p = rng.uniform(-1, 1, (4000, 3))
        p = p[(p ** 2).sum(1) <= 1] * r + c
        near = np.linalg.norm(p[:, None] - lobe_c[None], axis=2) < lobe_r[None]
        core = np.linalg.norm((p - c) / r, axis=1) < .6
        p = p[near.any(1) | core]
        pts.extend(p.tolist())
    return np.array(pts[:v['points']])


def colonize(rng, v, step=.2, influence=1.5, kill=.42):
    A = attraction(rng, v)
    nodes = [np.array([0., 0., -.7])]
    parent = [-1]
    z = -.7
    while z < v['trunk']:
        z += step
        lean = rng.normal(0, .012, 2)
        nodes.append(nodes[-1] + [lean[0], lean[1], step])
        parent.append(len(nodes) - 2)
    # Le fût monte jusqu'à portée des premiers points du houppier.
    while np.linalg.norm(A - nodes[-1], axis=1).min() > influence * .6 and nodes[-1][2] < v['center'][2]:
        lean = rng.normal(0, .012, 2)
        nodes.append(nodes[-1] + [lean[0], lean[1], step])
        parent.append(len(nodes) - 2)
    alive = np.ones(len(A), bool)
    for it in range(260):
        N = np.array(nodes)
        tree = cKDTree(N)
        idx_alive = np.where(alive)[0]
        if not len(idx_alive):
            break
        d, near = tree.query(A[idx_alive], distance_upper_bound=influence)
        ok = np.isfinite(d)
        if not ok.any():
            break
        grow = {}
        for a, n in zip(idx_alive[ok], near[ok]):
            grow.setdefault(n, []).append(A[a])
        added = 0
        for n, targets in grow.items():
            dirs = unit(np.array(targets) - N[n]).sum(0)
            dirs = unit(dirs + [0, 0, .25] + rng.normal(0, .18, 3))
            nodes.append(N[n] + dirs * step)
            parent.append(n)
            added += 1
        N = np.array(nodes)
        tree = cKDTree(N)
        hit = tree.query_ball_point(A[idx_alive], kill)
        for a, h in zip(idx_alive, hit):
            if h:
                alive[a] = False
        if not added:
            break
    return np.array(nodes), np.array(parent)


def radii(nodes, parent):
    n = len(nodes)
    children = [[] for _ in range(n)]
    for i, p in enumerate(parent):
        if p >= 0:
            children[p].append(i)
    r = np.zeros(n)
    order = sorted(range(n), key=lambda i: -nodes[i][2])  # du haut vers le bas, approximatif
    # Tri topologique : on traite un nœud quand tous ses enfants sont faits.
    pending = [len(c) for c in children]
    stack = [i for i in range(n) if pending[i] == 0]
    while stack:
        i = stack.pop()
        if not children[i]:
            r[i] = .011
        else:
            r[i] = (sum(r[c] ** 2.4 for c in children[i])) ** (1 / 2.4)
        p = parent[i]
        if p >= 0:
            pending[p] -= 1
            if pending[p] == 0:
                stack.append(p)
    trunk_scale = .17 / r[0]
    return np.clip(r * trunk_scale, .007, .2), children


def tube_mesh(nodes, parent, r, children, sides=8):
    """Anneaux partagés le long de chaque branche : pas de marches entre segments."""
    verts, faces = [], []
    ring_of = {}

    frame = {}

    def ring(i, d, rad, ref=None):
        if ref is None:
            ref = np.array([1., 0, 0]) if abs(d[0]) < .9 else np.array([0, 1., 0])
        x = unit(ref - d * (ref @ d)); y = np.cross(d, x)
        frame[len(verts)] = x
        base = len(verts)
        for k in range(sides):
            t = 2 * math.pi * k / sides
            verts.append(nodes[i] + (x * math.cos(t) + y * math.sin(t)) * rad)
        return base

    def join(a, b):
        for k in range(sides):
            k2 = (k + 1) % sides
            faces.append((a + k, a + k2, b + k2, b + k))

    for i, p in enumerate(parent):
        if p < 0:
            continue
        d = unit(nodes[i] - nodes[p])
        main = max(children[p], key=lambda c: r[c]) == i
        if main and p in ring_of:
            start = ring_of[p]
        else:
            # Départ d'une branche : petit anneau à sa base, sans évasement.
            start = ring(p, d, r[i] * 1.1)
        end = ring(i, d, r[i], frame[start])
        ring_of[i] = end
        join(start, end)
    return verts, faces


def leaf_mesh(rng, nodes, r, children, v):
    # Feuilles autour des rameaux fins, plus serrées en bout de branche.
    tips = [i for i in range(len(nodes)) if r[i] < .045 and nodes[i][2] > v['trunk'] + .2]
    shape = np.array([[0, 0], [.035, .03], [.045, .075], [.0, .13], [-.045, .075], [-.035, .03]])
    verts, faces, cols = [], [], []
    c0 = np.array(v['hue'])
    for i in tips:
        k = 70 if not children[i] else 12
        for _ in range(k):
            pos = nodes[i] + rng.normal(0, .2, 3)
            n = unit(rng.normal(0, 1, 3) + [0, 0, .9] + unit(pos - np.array(v['center'])) * .6)
            stem = unit(np.cross(n, rng.normal(0, 1, 3)))
            side = np.cross(n, stem)
            s = rng.uniform(.65, 1.05)
            base = len(verts)
            for px, py in shape * s:
                verts.append(pos + side * px + stem * py)
            faces.append(tuple(range(base, base + len(shape))))
            patch = 1 + .22 * math.sin(pos[0] * 2.1 + v['seed']) * math.sin(pos[1] * 1.9) + .16 * (pos[2] - v['center'][2]) / v['radii'][2]
            tint = c0 * patch * rng.uniform(.7, 1.3) + rng.normal(0, .008, 3)
            cols.append(np.clip(np.append(tint, 1), 0, 1))
    return verts, faces, cols


def build(v):
    rng = np.random.default_rng(v['seed'])
    nodes, parent = colonize(rng, v)
    r, children = radii(nodes, parent)
    tv, tf = tube_mesh(nodes, parent, r, children)
    lv, lf, lc = leaf_mesh(rng, nodes, r, children, v)
    return tv, tf, lv, lf, lc, len(nodes)


def new_mesh(name, verts, faces):
    m = bpy.data.meshes.new(name)
    m.from_pydata([tuple(p) for p in verts], [], faces)
    m.update()
    o = bpy.data.objects.new(name, m)
    bpy.context.scene.collection.objects.link(o)
    return o


def materials():
    bark = bpy.data.materials.new('Écorce'); bark.use_nodes = True
    b = bark.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (.04, .034, .028, 1); b.inputs['Roughness'].default_value = .9
    leaf = bpy.data.materials.new('Feuille'); leaf.use_nodes = True
    nt = leaf.node_tree; p = nt.nodes['Principled BSDF']
    attr = nt.nodes.new('ShaderNodeAttribute'); attr.attribute_name = 'teinte'; attr.attribute_type = 'GEOMETRY'
    nt.links.new(attr.outputs['Color'], p.inputs['Base Color'])
    p.inputs['Roughness'].default_value = .55
    tr = nt.nodes.new('ShaderNodeBsdfTranslucent')
    nt.links.new(attr.outputs['Color'], tr.inputs['Color'])
    mix = nt.nodes.new('ShaderNodeMixShader'); mix.inputs['Fac'].default_value = .25
    out = nt.nodes['Material Output']
    nt.links.new(p.outputs['BSDF'], mix.inputs[1]); nt.links.new(tr.outputs['BSDF'], mix.inputs[2])
    nt.links.new(mix.outputs['Shader'], out.inputs['Surface'])
    return bark, leaf


def scene_setup():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = 'CYCLES'; s.cycles.device = 'CPU'; s.cycles.samples = 48
    s.cycles.use_denoising = True
    s.render.resolution_x, s.render.resolution_y = W, H
    s.render.film_transparent = True
    s.view_settings.view_transform = 'Standard'
    s.render.image_settings.file_format = 'PNG'; s.render.image_settings.color_mode = 'RGBA'
    world = bpy.data.worlds.new('Ciel'); s.world = world; world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (.62, .68, .74, 1); bg.inputs['Strength'].default_value = .3
    sun = bpy.data.objects.new('Soleil', bpy.data.lights.new('Soleil', 'SUN'))
    sun.data.energy = 5.2; sun.data.angle = math.radians(8)
    s.collection.objects.link(sun)
    cam = bpy.data.objects.new('Caméra', bpy.data.cameras.new('Caméra'))
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = CARD_H
    s.collection.objects.link(cam); s.camera = cam
    return s, sun, cam


def render(index, v):
    s, sun, cam = scene_setup()
    bark, leaf = materials()
    t0 = time.time()
    tv, tf, lv, lf, lc, n = build(v)
    trunk = new_mesh('Branches', tv, tf); trunk.data.materials.append(bark)
    leaves = new_mesh('Feuilles', lv, lf); leaves.data.materials.append(leaf)
    att = leaves.data.color_attributes.new('teinte', 'FLOAT_COLOR', 'FACE')
    att.data.foreach_set('color', np.array(lc, dtype=np.float32).ravel())
    for poly in trunk.data.polygons:
        poly.use_smooth = True
    print(f'arbre {index} : {n} nœuds, {len(lf)} feuilles, {time.time()-t0:.0f} s', flush=True)
    centre_z = CARD_H / 2 - GROUND
    for k in range(3):
        a = math.radians(60 * k)
        # La caméra regarde le plan k de face ; le soleil vient d'au-dessus, côté caméra.
        d = np.array([math.sin(a), -math.cos(a), 0])
        cam.location = (d[0] * 30, d[1] * 30, centre_z)
        cam.rotation_euler = (math.pi / 2, 0, a)
        sa = a + math.radians(-35)
        sun.rotation_euler = (math.radians(34), 0, sa)
        s.render.filepath = f'{OUT}/arbre{index}_{k}.png'
        t0 = time.time()
        bpy.ops.render.render(write_still=True)
        print(f'  vue {k} : {time.time()-t0:.0f} s', flush=True)


if __name__ == '__main__':
    import os
    os.makedirs(OUT, exist_ok=True)
    for i, v in enumerate(VARIANTS):
        if ONLY is None or i in ONLY:
            render(i, v)
