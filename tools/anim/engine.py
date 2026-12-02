"""Mini motor 3D (numpy + Pillow) para las animaciones de «Mi entrenador».
Figura masculina de anatomía muscular (elipsoides con fibras), músculos activos en rojo,
suelo de madera y pared lisa. Cámara ortográfica, z-buffer, sombreado difuso + brillo."""
import math
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

W0, H0 = 360, 636
SS = 2


def nrm(v):
    v = np.asarray(v, float)
    return v / (np.linalg.norm(v) + 1e-12)


def V(*a):
    return np.array(a, float)


def ort(z, hint):
    """Matriz con columnas (x,y,z) ortonormales; z fijo, y lo más cercano a hint."""
    z = nrm(z)
    y = np.asarray(hint, float) - z * (np.asarray(hint, float) @ z)
    if np.linalg.norm(y) < 1e-6:
        y = V(0, 1, 0) - z * z[1]
        if np.linalg.norm(y) < 1e-6:
            y = V(1, 0, 0) - z * z[0]
    y = nrm(y)
    x = np.cross(y, z)
    return np.stack([x, y, z], axis=1)


# ---------------------------------------------------------------- materiales
MATS = {
    "M": dict(alb=(206, 206, 210), spec=0.10, fib=0.085),   # músculo en reposo (blanco/gris)
    "H": dict(alb=(206, 44, 36), spec=0.22, fib=0.14),      # músculo que trabaja (rojo)
    "S": dict(alb=(222, 178, 152), spec=0.12, fib=0.0),     # piel
    "K": dict(alb=(26, 26, 28), spec=0.30, fib=0.0),        # pantalón corto
    "HAIR": dict(alb=(74, 62, 56), spec=0.10, fib=0.0),
    "EYE": dict(alb=(40, 32, 30), spec=0.0, fib=0.0),
    "DB": dict(alb=(34, 34, 37), spec=0.45, fib=0.0),       # discos de mancuerna
    "STEEL": dict(alb=(150, 152, 158), spec=0.8, fib=0.0),
    "PAD": dict(alb=(30, 30, 33), spec=0.35, fib=0.0),      # banco
    "FRAME": dict(alb=(52, 52, 57), spec=0.35, fib=0.0),
}
LIGHT = nrm([-0.45, 0.62, 0.64])
HALF = nrm(LIGHT + V(0, 0, 1))


class Cam:
    def __init__(self, yaw, pitch, scale, ox, oy):
        cy, sy = math.cos(math.radians(yaw)), math.sin(math.radians(yaw))
        cp, sp = math.cos(math.radians(pitch)), math.sin(math.radians(pitch))
        Ry = np.array([[cy, 0, sy], [0, 1, 0], [-sy, 0, cy]])
        Rp = np.array([[1, 0, 0], [0, cp, -sp], [0, sp, cp]])
        self.R = Rp @ Ry
        self.yaw, self.pitch, self.sinp = yaw, pitch, sp
        self.scale, self.ox, self.oy = scale, ox, oy      # px/m y origen en px (sin supermuestreo)

    @property
    def S(self):
        return self.scale * SS

    def cam(self, p):          # metros -> unidades de cámara (px a SS), X der, Y arriba, W hacia el espectador
        return self.S * (self.R @ np.asarray(p, float))

    def px(self, p):
        c = self.cam(p)
        return self.ox * SS + c[0], self.oy * SS - c[1]


# ---------------------------------------------------------------- primitivas
class Buf:
    def __init__(self, bg):
        self.h, self.w = bg.shape[:2]
        self.col = bg.copy()
        self.dep = np.full((self.h, self.w), -1e9, np.float32)

    def commit(self, sl, hit, t, col):
        d = self.dep[sl]
        upd = hit & (t > d)
        if not upd.any():
            return
        d[upd] = t[upd]
        c = self.col[sl]
        c[upd] = col[upd]


def shade(alb, n, spec, shin=26.0, pulse=1.0):
    diff = np.clip((n * LIGHT).sum(-1), 0, 1)
    hemi = 0.5 + 0.5 * n[..., 1]
    base = 0.27 + 0.58 * diff + 0.15 * hemi
    rim = np.clip(1 - n[..., 2], 0, 1) ** 3
    col = alb * base[..., None] + (255 * 0.07) * rim[..., None]
    if spec > 0:
        col = col + 255 * spec * (np.clip((n * HALF).sum(-1), 0, 1) ** shin)[..., None] * (0.35 + 0.65 * diff[..., None])
    return np.clip(col, 0, 255)


def _window(buf, cam, cc, hx, hy):
    x0 = int(math.floor(cam.ox * SS + cc[0] - hx)) - 1
    x1 = int(math.ceil(cam.ox * SS + cc[0] + hx)) + 2
    y0 = int(math.floor(cam.oy * SS - cc[1] - hy)) - 1
    y1 = int(math.ceil(cam.oy * SS - cc[1] + hy)) + 2
    x0, y0 = max(x0, 0), max(y0, 0)
    x1, y1 = min(x1, buf.w), min(y1, buf.h)
    if x1 <= x0 or y1 <= y0:
        return None
    xs = (np.arange(x0, x1) + 0.5 - cam.ox * SS)[None, :]
    ys = (cam.oy * SS - (np.arange(y0, y1) + 0.5))[:, None]
    return (slice(y0, y1), slice(x0, x1)), xs, ys


def draw_ellipsoid(buf, cam, p, pulse=1.0):
    c, Rm, rad, mat = p["c"], p["R"], p["r"], p["mat"]
    cc = cam.cam(c)
    M = cam.S * (cam.R @ Rm) @ np.diag(rad)
    hx, hy = np.linalg.norm(M[0]), np.linalg.norm(M[1])
    win = _window(buf, cam, cc, hx, hy)
    if win is None:
        return
    sl, xs, ys = win
    A = np.linalg.inv(M)
    dx, dy, dz = xs - cc[0], ys - cc[1], -cc[2]
    a0 = [A[i, 0] * dx + A[i, 1] * dy + A[i, 2] * dz for i in range(3)]
    b = A[:, 2]
    Aq = float(b @ b)
    Bq = a0[0] * b[0] + a0[1] * b[1] + a0[2] * b[2]
    Cq = a0[0] ** 2 + a0[1] ** 2 + a0[2] ** 2 - 1
    disc = Bq * Bq - Aq * Cq
    hit = disc > 0
    if not hit.any():
        return
    t = (-Bq + np.sqrt(np.maximum(disc, 0))) / Aq
    u = [a0[i] + t * b[i] for i in range(3)]
    n = np.stack([A[0, i] * u[0] + A[1, i] * u[1] + A[2, i] * u[2] for i in range(3)], -1)
    n = n / (np.linalg.norm(n, axis=-1, keepdims=True) + 1e-9)
    m = MATS[mat]
    alb = np.array(m["alb"], float)
    if p.get("tint") is not None:
        alb = alb * p["tint"]
    if m["fib"] > 0:
        th = np.arctan2(u[1], u[0])
        st = np.sin(th * 11 + u[2] * 1.7 + 0.6 * np.sin(u[2] * 4.3 + th * 3))
        alb = alb[None, None, :] * (1 + m["fib"] * st)[..., None]
        if mat == "H":
            alb = alb * (1 - 0.18 * np.clip(u[2] ** 2 * 0.0 + (1 - np.abs(u[2])) * 0, 0, 1))[..., None]
    else:
        alb = np.broadcast_to(alb, n.shape)
    col = shade(alb, n, m["spec"])
    buf.commit(sl, hit, t.astype(np.float32), col)


def draw_cyl(buf, cam, p):
    c, ax, r, hl, mat = p["c"], nrm(p["axis"]), p["r"], p["hl"], p["mat"]
    cc = cam.cam(c)
    a = cam.R @ ax
    # extensión proyectada aproximada
    ext = cam.S * (hl * np.abs(a[:2]) + r * np.sqrt(np.maximum(1 - a[:2] ** 2, 0)))
    win = _window(buf, cam, cc, ext[0], ext[1])
    if win is None:
        return
    sl, xs, ys = win
    S = cam.S
    rr, hh = r * S, hl * S
    qx, qy, qz = xs - cc[0], ys - cc[1], np.full_like(xs + ys, -cc[2])
    qa = qx * a[0] + qy * a[1] + qz * a[2]
    qpx, qpy, qpz = qx - qa * a[0], qy - qa * a[1], qz - qa * a[2]
    dpx, dpy, dpz = -a[2] * a[0], -a[2] * a[1], 1 - a[2] * a[2]
    A2 = dpx * dpx + dpy * dpy + dpz * dpz
    B2 = qpx * dpx + qpy * dpy + qpz * dpz
    C2 = qpx ** 2 + qpy ** 2 + qpz ** 2 - rr * rr
    disc = B2 * B2 - A2 * C2
    tbest = np.full(qa.shape, -1e9)
    nbest = np.zeros(qa.shape + (3,))
    if A2 > 1e-9:
        ok = disc > 0
        ts = (-B2 + np.sqrt(np.maximum(disc, 0))) / A2
        axp = qa + ts * a[2]
        side = ok & (np.abs(axp) <= hh)
        nx = qpx + ts * dpx
        ny = qpy + ts * dpy
        nz = qpz + ts * dpz
        nn = np.stack([nx, ny, nz], -1)
        tbest = np.where(side, ts, tbest)
        nbest = np.where(side[..., None], nn, nbest)
    if abs(a[2]) > 1e-6:
        for sgn in (1, -1):
            tc = (sgn * hh - qa) / a[2]
            hx_ = qx + 0 * tc
            px = qpx + tc * dpx
            py = qpy + tc * dpy
            pz = qpz + tc * dpz
            capok = (px * px + py * py + pz * pz <= rr * rr) & (tc > tbest)
            tbest = np.where(capok, tc, tbest)
            nbest = np.where(capok[..., None], (sgn * a)[None, None, :], nbest)
    hit = tbest > -1e8
    if not hit.any():
        return
    n = nbest / (np.linalg.norm(nbest, axis=-1, keepdims=True) + 1e-9)
    m = MATS[mat]
    col = shade(np.broadcast_to(np.array(m["alb"], float), n.shape), n, m["spec"])
    buf.commit(sl, hit, tbest.astype(np.float32), col)


def draw_box(buf, cam, p):
    c, Rm, half, mat = p["c"], p["R"], np.asarray(p["half"], float), p["mat"]
    cc = cam.cam(c)
    Rc = cam.R @ Rm
    hx = cam.S * np.sum(np.abs(Rc[0]) * half)
    hy = cam.S * np.sum(np.abs(Rc[1]) * half)
    win = _window(buf, cam, cc, hx, hy)
    if win is None:
        return
    sl, xs, ys = win
    S = cam.S
    # rayo en espacio de la caja: o' = Rc^T (p - c)
    Rt = Rc.T
    dx, dy = xs - cc[0], ys - cc[1]
    h = half * S
    tmin = np.full(np.broadcast(dx, dy).shape, -1e9)
    tmax = np.full(tmin.shape, 1e9)
    axis_of_max = np.zeros(tmin.shape, int)
    for i in range(3):
        o = Rt[i, 0] * dx + Rt[i, 1] * dy + Rt[i, 2] * (-cc[2])
        d = Rt[i, 2]
        if abs(d) < 1e-9:
            inside = np.abs(o) <= h[i]
            tmin = np.where(inside, tmin, 1e9)
            continue
        t1 = (-h[i] - o) / d
        t2 = (h[i] - o) / d
        lo, hi = np.minimum(t1, t2), np.maximum(t1, t2)
        tmin = np.maximum(tmin, lo)
        newmax = hi < tmax
        axis_of_max = np.where(newmax, i, axis_of_max)
        tmax = np.minimum(tmax, hi)
    hit = tmax >= tmin
    if not hit.any():
        return
    t = tmax
    # normal en la cara de salida hacia el espectador
    n = np.zeros(t.shape + (3,))
    uloc = []
    for i in range(3):
        o = Rt[i, 0] * dx + Rt[i, 1] * dy + Rt[i, 2] * (-cc[2])
        uloc.append((o + t * Rt[i, 2]) / h[i])
    for i in range(3):
        sg = np.sign(Rt[i, 2]) if abs(Rt[i, 2]) > 1e-9 else 1.0
        sel = axis_of_max == i
        nl = np.zeros(3); nl[i] = sg
        nw = Rc @ nl
        n[sel] = nw
    # biselado: aclara los bordes
    e = np.sort(np.abs(np.stack(uloc, -1)), -1)
    edge = np.clip((e[..., 1] - 0.90) / 0.10, 0, 1)
    m = MATS[mat]
    alb = np.array(m["alb"], float)
    col = shade(np.broadcast_to(alb, n.shape), n, m["spec"])
    col = col * (1 + 0.55 * edge[..., None])
    buf.commit(sl, hit, np.where(hit, t, -1e9).astype(np.float32), np.clip(col, 0, 255))


def draw_prim(buf, cam, p):
    k = p["k"]
    if k == "e":
        draw_ellipsoid(buf, cam, p)
    elif k == "c":
        draw_cyl(buf, cam, p)
    else:
        draw_box(buf, cam, p)


# ---------------------------------------------------------------- constructores
def E(c, z, hint, rad, mat, **kw):
    d = dict(k="e", c=np.asarray(c, float), R=ort(z, hint), r=np.asarray(rad, float), mat=mat)
    d.update(kw)
    return d


def SPH(c, r, mat):
    return dict(k="e", c=np.asarray(c, float), R=np.eye(3), r=np.array([r, r, r]), mat=mat)


def CYL(c, axis, r, hl, mat):
    return dict(k="c", c=np.asarray(c, float), axis=nrm(axis), r=r, hl=hl, mat=mat)


def BOX(c, axes, half, mat, floor=True):
    """axes: matriz 3x3 con columnas = ejes locales."""
    return dict(k="b", c=np.asarray(c, float), R=np.asarray(axes, float), half=half, mat=mat, floor=floor)


def LIMB(A, B, pole, t0, t1, rl, rp, mat, off=0.0, name=None):
    A, B = np.asarray(A, float), np.asarray(B, float)
    d = B - A
    L = np.linalg.norm(d)
    pn = nrm(pole)
    c = A + d * (t0 + t1) / 2 + pn * off
    return E(c, d, pn, (rl, rp, L * (t1 - t0) / 2), mat)


def dumbbell(c, axis):
    ax = nrm(axis)
    out = [CYL(c, ax, 0.0155, 0.095, "STEEL")]
    for sg in (-1, 1):
        out.append(CYL(c + ax * sg * 0.105, ax, 0.088, 0.017, "DB"))
        out.append(CYL(c + ax * sg * 0.142, ax, 0.074, 0.017, "DB"))
        out.append(CYL(c + ax * sg * 0.172, ax, 0.034, 0.014, "DB"))
    return out


# ---------------------------------------------------------------- cinemática
UA, FA, TH, SH_ = 0.30, 0.33, 0.44, 0.43


def ik(S, T, l1, l2, pole):
    S, T = np.asarray(S, float), np.asarray(T, float)
    d = T - S
    L = np.linalg.norm(d)
    u = d / (L + 1e-12)
    Lc = min(max(L, abs(l1 - l2) + 1e-3), l1 + l2 - 1e-3)
    a = (Lc * Lc + l1 * l1 - l2 * l2) / (2 * Lc)
    h = math.sqrt(max(l1 * l1 - a * a, 0))
    pole = np.asarray(pole, float)
    pp = pole - u * (pole @ u)
    if np.linalg.norm(pp) < 1e-6:
        pp = V(0, 1, 0) - u * u[1]
        if np.linalg.norm(pp) < 1e-6:
            pp = V(1, 0, 0)
    pp = nrm(pp)
    return S + u * a + pp * h, S + u * Lc


def arm_from_elbow(S, E_, dirn, fa=FA):
    """Devuelve (objetivo de mano, polo) coherentes con un codo concreto."""
    S = np.asarray(S, float)
    E_ = S + nrm(np.asarray(E_, float) - S) * UA
    T = E_ + nrm(dirn) * fa
    u = nrm(T - S)
    pole = (E_ - S) - u * ((E_ - S) @ u)
    return T, pole


def build_prims(pose, hot, pulse=1.0):
    P = np.asarray(pose["P"], float)
    s = nrm(pose["s"])
    f0 = np.asarray(pose["f"], float)
    f = nrm(f0 - s * (f0 @ s))
    r = nrm(np.cross(f, s))
    hd = math.radians(pose.get("hd", 0.0))
    sh_ = nrm(s * math.cos(hd) - f * math.sin(hd))
    fh = nrm(f * math.cos(hd) + s * math.sin(hd))
    N = P + s * 0.50
    out = []

    def mat(name):
        return "H" if name in hot else "M"

    def tint(name):
        return None

    # ---- torso
    out.append(E(P - s * 0.03, s, f, (0.175, 0.12, 0.13), "K"))
    out.append(E(P + s * 0.17, s, f, (0.148, 0.10, 0.17), "M"))
    out.append(E(P + s * 0.37, s, f, (0.205, 0.125, 0.16), "M"))
    out.append(E(N - s * 0.055, r, f, (0.08, 0.075, 0.235), "M"))
    # pectorales
    for sg in (1, -1):
        out.append(E(P + s * 0.405 + f * 0.092 + r * sg * 0.100, r * sg, f, (0.048, 0.082, 0.108), mat("pecs")))
    # abdominales (recto abdominal)
    for k_, hh in enumerate((0.115, 0.195, 0.275)):
        for sg in (1, -1):
            out.append(E(P + s * hh + f * 0.088 + r * sg * 0.034, s, f, (0.030, 0.022, 0.036), mat("core")))
    # oblicuos
    for sg in (1, -1):
        out.append(E(P + s * 0.20 + r * sg * 0.122 + f * 0.012, s, f, (0.040, 0.078, 0.125), mat("core")))
    # dorsales y trapecios
    for sg in (1, -1):
        out.append(E(P + s * 0.33 + r * sg * 0.125 - f * 0.065, s, f, (0.075, 0.046, 0.17), mat("lats")))
        out.append(E(N - s * 0.04 + r * sg * 0.085 - f * 0.035, r * sg, s, (0.05, 0.065, 0.095), mat("traps")))
    # glúteos
    for sg in (1, -1):
        if "glutes" in hot:
            out.append(E(P - f * 0.05 - s * 0.05 + r * sg * 0.085, s, f, (0.10, 0.09, 0.095), "H"))
    # ---- cuello y cabeza
    Hc = N + sh_ * 0.165 + fh * 0.0
    out.append(E(N + s * 0.04 + sh_ * 0.02, sh_, f, (0.052, 0.054, 0.075), "S"))
    out.append(E(Hc + fh * 0.022 - sh_ * 0.012, sh_, fh, (0.071, 0.077, 0.102), "S"))
    out.append(E(Hc + sh_ * 0.022 - fh * 0.014, sh_, fh, (0.073, 0.097, 0.106), "HAIR"))
    out.append(E(Hc - sh_ * 0.012 - fh * 0.002, sh_, fh, (0.071, 0.088, 0.088), "S"))
    out.append(E(Hc + fh * 0.098 - sh_ * 0.012, sh_, fh, (0.017, 0.019, 0.024), "S"))
    for sg in (1, -1):
        out.append(SPH(Hc + fh * 0.086 + sh_ * 0.020 + r * sg * 0.031, 0.0085, "EYE"))
        out.append(E(Hc - fh * 0.004 + r * sg * 0.071 - sh_ * 0.005, fh, sh_, (0.012, 0.028, 0.018), "S"))
    # ---- brazos
    shoulders = {"R": N + r * 0.195 - s * 0.04, "L": N - r * 0.195 - s * 0.04}
    hips = {"R": P + r * 0.095 - s * 0.03, "L": P - r * 0.095 - s * 0.03}
    hands = {}
    elbows = {}
    for side in ("R", "L"):
        S_ = shoulders[side]
        T = pose["hands"][side]
        pole = pose["epole"][side]
        Eb, Hd = ik(S_, T, UA, FA, pole)
        elbows[side] = Eb
        hands[side] = Hd
        pl = np.asarray(pole, float)
        pu = pl - nrm(Hd - S_) * (pl @ nrm(Hd - S_))
        if np.linalg.norm(pu) < 1e-6:
            pu = r
        pu = nrm(pu)
        fdir = nrm(Hd - Eb)
        out.append(LIMB(S_, Eb, pu, 0.0, 1.0, 0.050, 0.048, "M"))
        out.append(E(S_ + (Eb - S_) * 0.20 + nrm(S_ - N) * 0.012, Eb - S_, pu, (0.078, 0.074, 0.125), mat("delts")))
        out.append(LIMB(S_, Eb, -pu, 0.22, 0.86, 0.044, 0.040, mat("biceps"), off=0.0))
        out.append(LIMB(S_, Eb, pu, 0.18, 0.90, 0.046, 0.044, mat("triceps"), off=0.0))
        out.append(SPH(Eb, 0.040, "M"))
        out.append(LIMB(Eb, Hd, pu, 0.0, 0.84, 0.047, 0.040, mat("forearm")))
        out.append(E(Eb + fdir * 0.315, fdir, pu, (0.046, 0.030, 0.056), "S"))
        out.append(SPH(Eb + fdir * 0.27, 0.030, "S"))
    # ---- piernas
    knees = {}
    ankles = {}
    for side in ("R", "L"):
        Hp = hips[side]
        T = pose["ankles"][side]
        kp = pose["kpole"][side]
        Kn, An = ik(Hp, T, TH, SH_, kp)
        knees[side] = Kn
        ankles[side] = An
        kpn = np.asarray(kp, float)
        ax = nrm(Kn - Hp)
        pu = kpn - ax * (kpn @ ax)
        pu = nrm(pu) if np.linalg.norm(pu) > 1e-6 else r
        out.append(LIMB(Hp, Kn, pu, 0.0, 1.0, 0.092, 0.088, "M"))
        out.append(LIMB(Hp, Kn, pu, 0.10, 0.95, 0.082, 0.066, mat("quads"), off=0.020))
        out.append(LIMB(Hp, Kn, pu, 0.10, 0.95, 0.078, 0.062, mat("hams"), off=-0.026))
        out.append(LIMB(Hp, Kn, pu, -0.08, 0.42, 0.104, 0.100, "K"))
        out.append(SPH(Kn, 0.054, "M"))
        ax2 = nrm(An - Kn)
        pu2 = kpn - ax2 * (kpn @ ax2)
        pu2 = nrm(pu2) if np.linalg.norm(pu2) > 1e-6 else r
        out.append(LIMB(Kn, An, pu2, 0.02, 0.97, 0.054, 0.050, "M"))
        out.append(LIMB(Kn, An, pu2, 0.06, 0.62, 0.058, 0.052, mat("calves"), off=-0.026))
        out.append(SPH(An, 0.036, "M"))
        fd = nrm(pose.get("fd", {}).get(side, V(0, 0, 1) if abs(f[1]) < 0.5 else f))
        out.append(E(An + fd * 0.075 + V(0, -0.038, 0), fd, V(0, -1, 0), (0.042, 0.040, 0.122), "S"))
    # ---- material
    for d in pose.get("db", []):
        if d["at"] == "mid":
            c = (hands["R"] + hands["L"]) / 2
        else:
            c = hands[d["at"]]
        out += dumbbell(c + np.asarray(d.get("off", (0, 0, 0)), float), d["axis"])
    out += pose.get("props", [])
    pose["_hands"], pose["_elbows"], pose["_knees"], pose["_ankles"] = hands, elbows, knees, ankles
    return out


# ---------------------------------------------------------------- fondo
_rng = np.random.RandomState(11)
_PL = _rng.rand(512)
_PL2 = _rng.rand(512)


def background(cam, wall_z=3.0):
    h, w = H0 * SS, W0 * SS
    ys, xs = np.mgrid[0:h, 0:w].astype(np.float32)
    X = (xs + 0.5 - cam.ox * SS)
    Y = (cam.oy * SS - (ys + 0.5))
    S = cam.S
    sinp = max(cam.sinp, 1e-3)
    # pared
    v = ys / h
    wall = np.zeros((h, w, 3), np.float32)
    base = np.array([218, 208, 202], np.float32)
    g = 1.04 - 0.14 * v[..., None] + 0.03 * np.cos((xs / w - 0.35) * 2.2)[..., None]
    wall[:] = base * g
    # suelo: punto del plano y=0 bajo cada píxel
    zp = -(Y / S) / sinp                      # z' (cámara) del suelo
    xp = X / S
    cy_, sy_ = math.cos(math.radians(cam.yaw)), math.sin(math.radians(cam.yaw))
    wx = zp   # tablas en profundidad (verticales en pantalla), independientes del giro
    wz = xp
    PW = 0.16
    row = np.floor(wz / PW).astype(np.int64)
    off = _PL[(row * 37) & 511] * 1.3
    plank_len = 2.6
    col_i = np.floor((wx + off) / plank_len).astype(np.int64)
    pid = (row * 131 + col_i * 17) & 511
    tone = 0.95 + 0.10 * _PL2[pid]
    fx = (wx + off) / plank_len - col_i
    fz = wz / PW - row
    grain = 0.5 + 0.5 * np.sin(wz * 190 + _PL[pid] * 40 + np.sin(wx * 7 + pid) * 1.4)
    grain2 = np.sin(wz * 530 + wx * 9 + pid)
    c0 = np.array([207, 168, 118], np.float32)
    floor = c0 * (tone * (0.975 + 0.035 * grain + 0.008 * grain2))[..., None]
    seam = np.minimum(np.minimum(fz, 1 - fz) * PW * S, np.minimum(fx, 1 - fx) * plank_len * S)
    seam = np.clip(1 - seam / (0.9 * SS), 0, 1)
    floor = floor * (1 - 0.22 * seam)[..., None]
    vign = np.clip(1.06 - 0.20 * ((xs / w - 0.5) ** 2 * 3.2), 0.8, 1.1)
    floor = floor * vign[..., None]
    is_floor = zp > -wall_z
    img = np.where(is_floor[..., None], floor, wall)
    # sombra de contacto en la base de la pared
    dist = (zp + wall_z) * S * sinp
    sh = np.exp(-np.clip(dist, 0, None) / (14 * SS)) * is_floor
    img = img * (1 - 0.18 * sh)[..., None]
    return img.astype(np.float32)


def shadow_layer(cam, prims, strength=0.42):
    h, w = H0 * SS, W0 * SS
    im = Image.new("L", (w, h), 0)
    dr = ImageDraw.Draw(im)
    items = []
    for p in prims:
        if p["k"] == "e":
            c = p["c"]
            if c[1] > 1.5:
                continue
            rr = float(np.max(p["r"]))
            if rr < 0.03:
                continue
            op = 0.55 * math.exp(-max(c[1], 0) / 0.8)
            items.append((op, c, rr * 1.15))
        elif p["k"] == "b" and p.get("floor"):
            continue
    items.sort(key=lambda a: a[0])
    for op, c, rr in items:
        cx, cy = cam.px(V(c[0], 0.0, c[2]))
        rx, ry = rr * cam.S, rr * cam.S * max(cam.sinp, 0.2)
        dr.ellipse([cx - rx, cy - ry, cx + rx, cy + ry], fill=int(255 * op))
    for p in prims:
        if p["k"] == "b" and p.get("floor"):
            c, R_, hf = p["c"], p["R"], np.asarray(p["half"])
            pts = []
            for sx in (-1, 1):
                for sz in (-1, 1):
                    q = c + R_ @ (np.array([sx, 0, sz]) * hf) if False else None
            # proyecta la huella: usa los 8 vértices con y=0
            pts3 = []
            for sx in (-1, 1):
                for sy in (-1, 1):
                    for sz in (-1, 1):
                        q = c + R_ @ (np.array([sx, sy, sz]) * hf)
                        pts3.append((q[0], q[2]))
            pp = [cam.px(V(a, 0.0, b)) for a, b in pts3]
            # envolvente convexa sencilla
            pp = sorted(pp)
            def cross(o, a, b):
                return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0])
            lo, up = [], []
            for q in pp:
                while len(lo) >= 2 and cross(lo[-2], lo[-1], q) <= 0:
                    lo.pop()
                lo.append(q)
            for q in reversed(pp):
                while len(up) >= 2 and cross(up[-2], up[-1], q) <= 0:
                    up.pop()
                up.append(q)
            hull = lo[:-1] + up[:-1]
            if len(hull) >= 3:
                dr.polygon(hull, fill=int(255 * 0.45))
    im = im.filter(ImageFilter.GaussianBlur(7 * SS))
    return np.asarray(im, np.float32) / 255.0 * strength * 2.0


def render_frame(cam, prims, bg, hot_pulse=None):
    sh = shadow_layer(cam, prims)
    base = bg * (1 - np.clip(sh, 0, 0.6))[..., None]
    buf = Buf(base)
    for p in prims:
        draw_prim(buf, cam, p)
    img = Image.fromarray(np.clip(buf.col, 0, 255).astype(np.uint8))
    return img.resize((W0, H0), Image.LANCZOS)


# ---------------------------------------------------------------- límites (encuadre)
def bounds(prims, cam_unit):
    xs, ys = [], []
    R = cam_unit.R
    for p in prims:
        if p["k"] == "e":
            Rc = R @ p["R"] @ np.diag(p["r"])
            c = R @ p["c"]
            hx, hy = np.linalg.norm(Rc[0]), np.linalg.norm(Rc[1])
        elif p["k"] == "c":
            a = R @ p["axis"]
            c = R @ p["c"]
            hx = p["hl"] * abs(a[0]) + p["r"] * math.sqrt(max(1 - a[0] ** 2, 0))
            hy = p["hl"] * abs(a[1]) + p["r"] * math.sqrt(max(1 - a[1] ** 2, 0))
        else:
            Rc = R @ p["R"]
            c = R @ p["c"]
            hx = float(np.sum(np.abs(Rc[0]) * p["half"]))
            hy = float(np.sum(np.abs(Rc[1]) * p["half"]))
        xs += [c[0] - hx, c[0] + hx]
        ys += [c[1] - hy, c[1] + hy]
    return min(xs), max(xs), min(ys), max(ys)
