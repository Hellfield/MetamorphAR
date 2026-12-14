# MetamorphAR - shape keys por region para el cuerpo neutro (MetamorphAR_Body).
# Base: mezcla 50 % de GEO-body_female_realistic y GEO-body_male_realistic
# (Blender Studio Human Base Meshes v1.4.1, CC0), con los ojos unidos a la malla.
# Ejecutar dentro de Blender: ns = {}; exec(open(ruta).read(), ns); ns['run']()
# Los porcentajes son rangos geometricos elegidos a mano, NO calibrados en cm.
import bpy, bmesh, math
from mathutils import Vector

BODY = 'MetamorphAR_Body'
BODY_VERTS = 10582          # vertices del cuerpo; el resto son los ojos
NECK_Z = 1.40               # base del cuello (la cabeza no se estira con la altura)

# Esqueleto aproximado medido sobre la malla neutra (frente = -Y, pies en z = 0)
def skeleton():
    V = Vector
    segs = []
    T = [V((0, -0.015, 0.86)), V((0, -0.04, 1.00)), V((0, -0.045, 1.10)),
         V((0, -0.035, 1.25)), V((0, -0.02, 1.38))]
    segs += [(a, b, 'torso') for a, b in zip(T, T[1:])]
    segs += [(V((0, -0.02, 1.38)), V((0, -0.04, 1.47)), 'neck')]
    H = [V((0, -0.04, 1.47)), V((0, -0.035, 1.55)), V((0, -0.03, 1.66))]
    segs += [(a, b, 'head') for a, b in zip(H, H[1:])]
    for sx in (1, -1):
        A = lambda x, y, z: V((x * sx, y, z))
        segs += [
            (V((0, -0.02, 1.38)), A(0.170, 0.000, 1.360), 'shoulder'),
            (A(0.170, 0.000, 1.360), A(0.255, 0.013, 1.100), 'uarm'),
            (A(0.255, 0.013, 1.100), A(0.355, -0.040, 0.880), 'farm'),
            (A(0.355, -0.040, 0.880), A(0.390, -0.095, 0.800), 'hand'),
            (A(0.390, -0.095, 0.800), A(0.415, -0.100, 0.755), 'hand'),
            (V((0, -0.015, 0.86)), A(0.090, -0.015, 0.840), 'hipj'),
            (A(0.090, -0.015, 0.840), A(0.115, -0.010, 0.490), 'thigh'),
            (A(0.115, -0.010, 0.490), A(0.148, 0.040, 0.090), 'shin'),
            (A(0.148, 0.040, 0.090), A(0.150, 0.070, 0.035), 'foot'),
            (A(0.148, 0.040, 0.090), A(0.180, -0.120, 0.020), 'foot'),
        ]
    return segs


def closest(p, a, b):
    ab = b - a
    t = max(0.0, min(1.0, (p - a).dot(ab) / ab.length_squared))
    return a + ab * t


def band(z, c, h):
    d = abs(z - c) / h
    return 0.0 if d >= 1 else 0.5 * (1 + math.cos(math.pi * d))


def ss(e0, e1, x):
    t = max(0.0, min(1.0, (x - e0) / (e1 - e0)))
    return t * t * (3 - 2 * t)


def torso_axis_y(me):
    """Centro antero-posterior del tronco por altura, medido con cortes horizontales."""
    table = []
    for i in range(0, 15):
        z = 0.80 + i * 0.04
        bm = bmesh.new()
        bm.from_mesh(me)
        r = bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:],
                                   plane_co=(0, 0, z), plane_no=(0, 0, 1))
        lim = 0.17 if z > 0.95 else 0.25
        ys = [v.co.y for v in r['geom_cut'] if isinstance(v, bmesh.types.BMVert) and abs(v.co.x) < lim]
        bm.free()
        if ys:
            table.append((z, (min(ys) + max(ys)) / 2))
    def f(z):
        if z <= table[0][0]:
            return table[0][1]
        for (z0, y0), (z1, y1) in zip(table, table[1:]):
            if z <= z1:
                t = (z - z0) / (z1 - z0)
                return y0 + (y1 - y0) * t
        return table[-1][1]
    return f


def run():
    body = bpy.data.objects[BODY]
    me = body.data
    if me.shape_keys:
        body.shape_key_clear()
    me.update()
    segs = skeleton()
    ay = torso_axis_y(me)
    info = []
    for i, v in enumerate(me.vertices):
        p = v.co.copy()
        if i >= BODY_VERTS:  # ojos: van con la cabeza
            c = closest(p, segs[0][0], segs[0][1])
            best = (None, Vector((0, -0.035, p.z)), 'eye')
            info.append((p, best[1], 'eye'))
            continue
        n = v.normal
        best = None
        for a, b, l in segs:
            c = closest(p, a, b)
            r = p - c
            d = r.length
            ok = d < 1e-6 or r.normalized().dot(n) > 0.2
            key = (0 if ok else 1, d)
            if best is None or key < best[0]:
                best = (key, c, l)
        lbl = best[2]
        # cabeza y cuello por zona: evita que la boca o las cuencas de los ojos (normales hacia
        # dentro) se asignen a otro segmento
        if p.z > 1.45 and abs(p.x) < 0.13:
            lbl = 'head'
        elif p.z > 1.38 and abs(p.x) < 0.08 and lbl not in ('head',):
            lbl = 'neck'
        info.append((p, best[1], lbl))

    nb = [[] for _ in me.vertices]
    for e in me.edges:
        i, j = e.vertices
        nb[i].append(j)
        nb[j].append(i)

    def smooth(w, it=25):
        for _ in range(it):
            w = [0.5 * w[i] + 0.5 * sum(w[j] for j in nb[i]) / len(nb[i]) if nb[i] else w[i]
                 for i in range(len(w))]
        return w

    TG = {'torso', 'shoulder', 'hipj'}
    W = {}
    # bandas medidas en la malla neutra: pecho 1.24 m, cintura (minima) 1.04 m, cadera 0.85 m
    for key, (c, h, lbls) in {'chest': (1.24, 0.12, TG), 'waist': (1.04, 0.09, TG),
                              'hips': (0.85, 0.10, TG | {'thigh'})}.items():
        W[key] = smooth([band(p.z, c, h) * ((1 - ss(0.15, 0.22, abs(p.x))) if l == 'shoulder' else 1)
                         if l in lbls else 0.0 for p, cp, l in info])
    W['thighs'] = smooth([band(p.z, 0.68, 0.18) if l in ('thigh', 'hipj') else 0.0 for p, cp, l in info])
    W['arms'] = smooth([band(p.z, 1.22, 0.14) if l in ('uarm', 'shoulder') and abs(p.x) > 0.15 else 0.0
                        for p, cp, l in info])
    LW = {'torso': 1, 'hipj': 1, 'shoulder': 1, 'thigh': .8, 'uarm': .6, 'farm': .35, 'shin': .4,
          'neck': .35, 'head': 0.0, 'eye': 0.0, 'hand': .03, 'foot': .03}
    W['weight'] = smooth([LW[l] for p, cp, l in info])

    body.shape_key_add(name='Basis', from_mix=False)

    def mk(name, fn, smooth_iters=12):
        k = body.shape_key_add(name=name, from_mix=False)
        delta = [fn(i, p, cp, l) - p for i, (p, cp, l) in enumerate(info)]
        # suaviza el campo de desplazamientos (no las posiciones) para evitar
        # pliegues donde cambian las etiquetas, p. ej. axila y hombro
        for _ in range(smooth_iters):
            new = []
            for i, d in enumerate(delta):
                if i >= BODY_VERTS or not nb[i]:
                    new.append(d)
                    continue
                avg = sum((delta[j] for j in nb[i]), Vector()) / len(nb[i])
                new.append(d.lerp(avg, 0.5))
            delta = new
        for i, (p, cp, l) in enumerate(info):
            k.data[i].co = p + delta[i]
        k.slider_min = 0
        k.slider_max = 1

    AX = lambda p: Vector((p.x, p.y - ay(p.z), 0))  # radial desde el eje del tronco

    def rad(p, cp, l):
        if l in ('torso', 'hipj'):
            return AX(p)
        if l == 'shoulder':
            return AX(p).lerp(p - cp, ss(0.11, 0.19, abs(p.x)))
        return p - cp

    for key, (up, dn) in {'chest': (.25, .2), 'waist': (.30, .2), 'hips': (.25, .2)}.items():
        w = W[key]
        mk(key + '_plus', lambda i, p, cp, l, w=w, f=up: p + AX(p) * f * w[i])
        mk(key + '_minus', lambda i, p, cp, l, w=w, f=dn: p - AX(p) * f * w[i])
    for key, (up, dn) in {'thighs': (.30, .2), 'arms': (.35, .2)}.items():
        w = W[key]
        mk(key + '_plus', lambda i, p, cp, l, w=w, f=up: p + (p - cp) * f * w[i])
        mk(key + '_minus', lambda i, p, cp, l, w=w, f=dn: p - (p - cp) * f * w[i])
    w = W['weight']
    mk('weight_plus', lambda i, p, cp, l: p + rad(p, cp, l) * 0.28 * w[i]
       + Vector((0, min(p.y - ay(p.z), 0) * 0.35 * band(p.z, 1.00, 0.13) * (1 if l == 'torso' else 0), 0)))
    mk('weight_minus', lambda i, p, cp, l: p - rad(p, cp, l) * 0.15 * w[i])

    def hfn(f):
        def g(i, p, cp, l):
            q = p.copy()
            q.z = p.z * (1 + f) if p.z < NECK_Z else p.z + NECK_Z * f
            return q
        return g

    mk('height_plus', hfn(0.15), 0)
    mk('height_minus', hfn(-0.15), 0)
    me.shape_keys.name = 'MetamorphAR_BodyKeys'
    return [k.name for k in me.shape_keys.key_blocks]
