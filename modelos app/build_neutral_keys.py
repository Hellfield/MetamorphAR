# MetamorphAR - shape keys por region para el cuerpo neutro (MetamorphAR_Body), v0.3.0.
# Base: mezcla 50 % de GEO-body_female_realistic y GEO-body_male_realistic
# (Blender Studio Human Base Meshes v1.4.1, CC0), con los ojos unidos a la malla.
# Ejecutar dentro de Blender: ns = {}; exec(open(ruta).read(), ns); ns['run']()
#
# Cada zona tiene un nivel (pecho, cintura, cadera, muslo, brazo) y su efecto baja
# a cero justo en el nivel vecino. Asi, mover una zona casi no cambia el contorno
# de las demas, y al mover varias la suma es continua, sin anillos.
#
# Los factores de RANGE son la amplitud geometrica con influencia 1, es decir, el
# limite del modelo. NO son una calibracion en cm: la app mide la malla y busca la
# influencia que corresponde a cada medida (src/modules/avatarFit.js).
import bpy, bmesh, math
from mathutils import Vector

BODY = 'MetamorphAR_Body'
BODY_VERTS = 10582          # vertices del cuerpo; el resto son los ojos
NECK_Z = 1.40               # base del cuello (la cabeza no se estira con la altura)

# Niveles medidos en la malla neutra (metros, pies en z = 0). Los contornos de
# avatarFit.js se miden en estos mismos niveles.
CHEST_Z = 1.21              # mitad del esternon, justo bajo la axila
WAIST_Z = 1.04              # entre la ultima costilla y la cresta iliaca
HIPS_Z = 0.85               # punto mas saliente de los gluteos
THIGH_Z = 0.68              # mitad del muslo
KNEE_Z = 0.47
ARM_Z = 1.23                # mitad del brazo
CHEST_HALF = 0.155          # medio ancho del torax junto a la axila
SHOULDER = (0.17, 1.36)     # articulacion del hombro (x, z)
ARM_RADIUS = 0.048
THIGH_RADIUS = 0.082
THIGH_X = 0.10              # distancia del eje del muslo al centro

# Cambio de radio con influencia 1, como fraccion: (mas, menos)
RANGE = {
    'chest': (0.38, 0.25),
    'waist': (0.66, 0.28),
    'hips': (0.46, 0.25),
    'thighs': (0.60, 0.32),
    'arms': (0.62, 0.38),
    'weight': (0.66, 0.24),
    'height': (0.26, 0.26),
}
# Reparto del volumen general (peso): en el tronco por altura y en el resto por
# zona. Es una decision de modelado: al subir crece mas la cintura que el pecho, la
# cadera o las extremidades, y casi nada la cabeza, las manos y los pies.
WEIGHT_TRUNK = [(HIPS_Z, .66), (WAIST_Z, 1.0), (CHEST_Z, .66), (NECK_Z, .45)]
WEIGHT_SHARE = {'thigh': .70, 'uarm': .75, 'farm': .45, 'shin': .40, 'neck': .40,
                'head': 0.0, 'eye': 0.0, 'hand': .05, 'foot': 0.0}
TRUNK = {'torso', 'shoulder', 'hipj'}
ARM = {'uarm', 'farm', 'hand'}
ZERO = Vector((0, 0, 0))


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


def ramp(z, a, b):
    """0 en a y 1 en b, con transicion de coseno; tambien sirve con a > b."""
    t = max(0.0, min(1.0, (z - a) / (b - a)))
    return 0.5 - 0.5 * math.cos(math.pi * t)


def tent(z, low, mid, high):
    """1 en mid; baja a 0 en low y en high."""
    return ramp(z, low, mid) if z <= mid else ramp(z, high, mid)


def side(p):
    return 1.0 if p.x >= 0 else -1.0


def trunk_share(z):
    """Parte del volumen general que le toca al tronco a cada altura."""
    if z <= WEIGHT_TRUNK[0][0]:
        return WEIGHT_TRUNK[0][1]
    for (z0, s0), (z1, s1) in zip(WEIGHT_TRUNK, WEIGHT_TRUNK[1:]):
        if z <= z1:
            return s0 + (s1 - s0) * ramp(z, z0, z1)
    return WEIGHT_TRUNK[-1][1]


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


def label_vertices(me):
    """Para cada vertice: posicion, punto mas cercano del esqueleto y zona del cuerpo."""
    segs = skeleton()
    info = []
    for i, v in enumerate(me.vertices):
        p = v.co.copy()
        if i >= BODY_VERTS:  # ojos: van con la cabeza
            info.append((p, Vector((0, -0.035, p.z)), 'eye'))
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
        # Correcciones por posicion: la boca y las cuencas de los ojos tienen normales
        # hacia dentro, los dedos quedan cerca del muslo y los del pie, de la tibia.
        if p.z > 1.45 and abs(p.x) < 0.13:
            lbl = 'head'
        elif p.z > 1.38 and abs(p.x) < 0.08 and lbl != 'head':
            lbl = 'neck'
        elif abs(p.x) > 0.25 and p.z < 1.0 and lbl not in ARM:
            lbl = 'hand'
        elif p.z < 0.09:
            lbl = 'foot'
        info.append((p, best[1], lbl))
    return info


def run():
    body = bpy.data.objects[BODY]
    me = body.data
    if me.shape_keys:
        body.shape_key_clear()
    me.update()
    axis_y = torso_axis_y(me)
    info = label_vertices(me)

    neighbours = [[] for _ in me.vertices]
    for e in me.edges:
        i, j = e.vertices
        neighbours[i].append(j)
        neighbours[j].append(i)

    def add_key(name, displace, smooth_iters=14, keep_head=True):
        key = body.shape_key_add(name=name, from_mix=False)
        delta = [displace(p, cp, l) for p, cp, l in info]
        # Suaviza el campo de desplazamientos (no las posiciones) para evitar pliegues
        # donde cambian las zonas, por ejemplo en la axila, el hombro y la ingle.
        for _ in range(smooth_iters):
            smooth = []
            for i, d in enumerate(delta):
                if i >= BODY_VERTS or not neighbours[i]:
                    smooth.append(d)
                    continue
                average = sum((delta[j] for j in neighbours[i]), Vector()) / len(neighbours[i])
                smooth.append(d.lerp(average, 0.5))
            delta = smooth
        for i, (p, _, _) in enumerate(info):
            # El cuello vuelve a su sitio antes de la barbilla: la cara no cambia.
            keep = ramp(p.z, 1.435, 1.375) if keep_head else 1
            key.data[i].co = p + delta[i] * keep
        key.slider_min = 0
        key.slider_max = 1

    def axial(p):
        """Del eje del tronco al vertice, en horizontal."""
        return Vector((p.x, p.y - axis_y(p.z), 0))

    def open_arm(p, shift, turn):
        """Separa el brazo del cuerpo: lo desplaza con el hombro y lo gira desde la articulacion."""
        drop = SHOULDER[1] - p.z
        return Vector((side(p) * (shift + turn * drop), 0, turn * (abs(p.x) - SHOULDER[0])))

    def beside_chest(p, amount):
        """El brazo se aparta lo mismo que se ensancha el torax a la altura de la axila."""
        return open_arm(p, amount * 0.55, amount * 0.45 / (SHOULDER[1] - CHEST_Z))

    def at_shoulder(p, trunk, limb):
        """En el hombro se pasa poco a poco del movimiento del tronco al del brazo."""
        return trunk.lerp(limb, ramp(abs(p.x), 0.11, 0.19))

    def chest(f):
        def d(p, cp, l):
            arm = beside_chest(p, CHEST_HALF * f)
            if l in ARM:
                return arm
            if l not in TRUNK:
                return ZERO
            trunk = axial(p) * f * tent(p.z, WAIST_Z, CHEST_Z, 1.43)
            return at_shoulder(p, trunk, arm) if l == 'shoulder' else trunk
        return d

    def waist(f, front):
        """front: cuanto mas crece por delante que por detras (0 = igual)."""
        def d(p, cp, l):
            if l in ARM:  # al ensanchar, los codos se apartan un poco de la cintura
                return open_arm(p, 0, 0.17 * max(f, 0))
            if l not in TRUNK:
                return ZERO
            r = axial(p)
            bias = 1 - front * r.y / r.length if r.length > 1e-6 else 1
            return r * f * bias * tent(p.z, HIPS_Z, WAIST_Z, CHEST_Z)
        return d

    def hips(f):
        def d(p, cp, l):
            if l not in TRUNK and l != 'thigh':
                return ZERO
            return axial(p) * f * tent(p.z, THIGH_Z, HIPS_Z, WAIST_Z)
        return d

    def thighs(f):
        def d(p, cp, l):
            if l not in ('thigh', 'hipj', 'shin'):
                return ZERO
            # Al engrosar, el eje se separa un poco: la cara interna crece menos.
            shift = Vector((side(p) * THIGH_RADIUS * max(f, 0) * 0.5, 0, 0))
            return ((p - cp) * f + shift) * tent(p.z, KNEE_Z, THIGH_Z, HIPS_Z)
        return d

    def arms(f):
        def d(p, cp, l):
            shift = Vector((side(p) * ARM_RADIUS * max(f, 0) * 0.8, 0, 0))
            if l == 'hand':
                return shift
            if l not in ARM and l != 'shoulder':
                return ZERO
            limb = (p - cp) * f * tent(p.z, 1.00, ARM_Z, 1.41) + shift
            return limb * ramp(abs(p.x), 0.13, 0.19) if l == 'shoulder' else limb
        return d

    def weight(f, belly):
        def d(p, cp, l):
            arm = beside_chest(p, CHEST_HALF * f * trunk_share(CHEST_Z))
            if l in TRUNK:
                trunk = axial(p) * f * trunk_share(p.z)
                if l == 'torso' and trunk.y * f < 0:  # abdomen
                    trunk.y += (p.y - axis_y(p.z)) * belly * tent(p.z, 0.84, 1.00, 1.20)
                if l == 'shoulder':
                    return at_shoulder(p, trunk, (p - cp) * f * WEIGHT_SHARE['uarm'] + arm)
                return trunk
            limb = (p - cp) * f * WEIGHT_SHARE[l]
            if l in ARM:
                return limb + arm
            if l == 'thigh':  # la pierna acompana a la cadera y vuelve a su sitio en la rodilla
                return limb + Vector((side(p) * THIGH_X * f * 0.4 * ramp(p.z, KNEE_Z, HIPS_Z), 0, 0))
            if l == 'shin':
                return limb * ramp(p.z, 0.07, 0.25)
            return limb
        return d

    def height(f):
        def d(p, cp, l):
            return Vector((0, 0, min(p.z, NECK_Z) * f))
        return d

    body.shape_key_add(name='Basis', from_mix=False)
    R = RANGE
    add_key('chest_plus', chest(R['chest'][0]))
    add_key('chest_minus', chest(-R['chest'][1]))
    add_key('waist_plus', waist(R['waist'][0], 0.25))
    add_key('waist_minus', waist(-R['waist'][1], 0))
    add_key('hips_plus', hips(R['hips'][0]))
    add_key('hips_minus', hips(-R['hips'][1]))
    add_key('thighs_plus', thighs(R['thighs'][0]))
    add_key('thighs_minus', thighs(-R['thighs'][1]))
    add_key('arms_plus', arms(R['arms'][0]))
    add_key('arms_minus', arms(-R['arms'][1]))
    add_key('weight_plus', weight(R['weight'][0], 0.35))
    add_key('weight_minus', weight(-R['weight'][1], 0))
    add_key('height_plus', height(R['height'][0]), smooth_iters=0, keep_head=False)
    add_key('height_minus', height(-R['height'][1]), smooth_iters=0, keep_head=False)
    me.shape_keys.name = 'MetamorphAR_BodyKeys'
    return [k.name for k in me.shape_keys.key_blocks]
