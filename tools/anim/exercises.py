"""Poses (cinemática) de los 21 ejercicios nuevos. p = 0..1 (ida y vuelta suave), u = fase del bucle 0..1."""
import math
import numpy as np
from engine import V, nrm, BOX, ort, UA, FA, TH, SH_, ik, arm_from_elbow

D = math.radians
SGN = {"R": 1, "L": -1}


def lerp(a, b, t):
    return np.asarray(a, float) + (np.asarray(b, float) - np.asarray(a, float)) * t


def sm(x):
    x = min(max(x, 0.0), 1.0)
    return x * x * (3 - 2 * x)


def frame(s, f):
    s = nrm(s)
    f = nrm(np.asarray(f, float) - s * (np.asarray(f, float) @ s))
    return s, f, nrm(np.cross(f, s))


def shoulder(P, s, f, side):
    s, f, r = frame(s, f)
    return P + s * 0.5 + r * 0.195 * SGN[side] - s * 0.04


def hip(P, s, f, side):
    s, f, r = frame(s, f)
    return P + r * 0.095 * SGN[side] - s * 0.03


# ------------------------------------------------------------ material
def bench_x(cx, cz=0.0, length=1.2):
    """Banco plano con el largo en X."""
    I = np.eye(3)
    out = [BOX((cx, 0.395, cz), I, (length / 2, 0.035, 0.14), "PAD")]
    for sx in (-1, 1):
        x = cx + sx * (length / 2 - 0.14)
        out.append(BOX((x, 0.19, cz), I, (0.03, 0.17, 0.03), "FRAME"))
        out.append(BOX((x, 0.022, cz), I, (0.035, 0.022, 0.23), "FRAME"))
    return out


def bench_z(cx, cz=0.0, length=1.2):
    """Banco plano con el largo en Z."""
    I = np.eye(3)
    out = [BOX((cx, 0.395, cz), I, (0.14, 0.035, length / 2), "PAD")]
    for sz in (-1, 1):
        z = cz + sz * (length / 2 - 0.14)
        out.append(BOX((cx, 0.19, z), I, (0.03, 0.17, 0.03), "FRAME"))
        out.append(BOX((cx, 0.022, z), I, (0.23, 0.022, 0.035), "FRAME"))
    return out


def rod(A, B, th=0.03, mat="FRAME"):
    A, B = np.asarray(A, float), np.asarray(B, float)
    d = B - A
    return BOX((A + B) / 2, ort(d, V(0, 0, 1)), (th, th, np.linalg.norm(d) / 2), mat)


# ------------------------------------------------------------ bases de pose
def base_pose(P, s, f, hd=0.0):
    return dict(P=np.asarray(P, float), s=nrm(s), f=np.asarray(f, float), hd=hd, hands={}, epole={}, ankles={}, kpole={}, fd={}, db=[], props=[])


def stand_legs(pose, width=0.17, toe=0.3, f0=V(0, 0, 1), r0=V(-1, 0, 0)):
    for sd, sg in SGN.items():
        pose["ankles"][sd] = V(0, 0.08, 0) + r0 * sg * width
        pose["kpole"][sd] = f0 + r0 * sg * 0.3
        pose["fd"][sd] = nrm(f0 + r0 * sg * toe)


def seated_pose(hd=0.0):
    pose = base_pose(V(0, 0.55, 0), V(0, 1, 0), V(0, 0, 1), hd)
    r = V(-1, 0, 0)
    for sd, sg in SGN.items():
        pose["ankles"][sd] = V(0, 0.09, 0.47) + r * sg * 0.15
        pose["kpole"][sd] = V(0, 1, 0.25) + r * sg * 0.1
        pose["fd"][sd] = V(0, 0, 1)
    pose["props"] = bench_z(0, -0.40, 1.24)
    return pose


def hands_on_hips(pose):
    P, s, f = pose["P"], nrm(pose["s"]), pose["f"]
    s, f, r = frame(s, f)
    for sd, sg in SGN.items():
        pose["hands"][sd] = P + s * 0.10 + r * sg * 0.25 + f * 0.01
        pose["epole"][sd] = r * sg * 1.0 - f * 0.35


def p_of(u):
    return 0.5 - 0.5 * math.cos(2 * math.pi * u)


# ============================================================ 1 press en el suelo
def press_suelo(u):
    p = p_of(u)
    P = V(0, 0.12, 0)
    pose = base_pose(P, V(-1, 0, 0), V(0, 1, 0))
    for sd, sg in SGN.items():
        S = shoulder(P, V(-1, 0, 0), V(0, 1, 0), sd)
        pose["hands"][sd] = lerp(V(S[0], 0.375, sg * 0.40), V(S[0], 0.725, sg * 0.21), p)
        pose["epole"][sd] = V(0, -0.4, sg)
        pose["ankles"][sd] = V(0.42, 0.08, sg * 0.16)
        pose["kpole"][sd] = V(0.0, 1, sg * 0.2)
        pose["fd"][sd] = V(1, 0, 0)
        pose["db"].append(dict(at=sd, axis=V(0, 0, 1)))
    return pose


# ============================================================ 2 flexiones inclinadas
def flexiones_inclinadas(u):
    p = p_of(u)
    A = V(-0.80, 0.11, 0)
    top = D(40)
    al = lerp(top, D(26), p)
    s = V(math.cos(al), math.sin(al), 0)
    f = V(math.sin(al), -math.cos(al), 0)
    P = A + s * 0.89
    pose = base_pose(P, s, f, hd=40)
    st = V(math.cos(top), math.sin(top), 0)
    ft = V(math.sin(top), -math.cos(top), 0)
    Pt = A + st * 0.89
    xh = shoulder(Pt, st, ft, "R")[0] + 0.02
    for sd, sg in SGN.items():
        pose["hands"][sd] = V(xh, 0.47, sg * 0.20)
        pose["epole"][sd] = V(-1, 0.25, sg * 0.5)
        pose["ankles"][sd] = V(A[0], A[1], sg * 0.10)
        pose["kpole"][sd] = V(0, 0.5, 0)
        pose["fd"][sd] = nrm(V(0.55, -0.83, 0))
    pose["props"] = bench_z(xh, 0, 0.78)
    return pose


# ============================================================ 3 aperturas en el suelo
def aperturas_suelo(u):
    p = p_of(u)
    P = V(0, 0.12, 0)
    s0, f0 = V(-1, 0, 0), V(0, 1, 0)
    pose = base_pose(P, s0, f0)
    phi = D(8 + 62 * p)
    Dd = 0.56
    for sd, sg in SGN.items():
        S = shoulder(P, s0, f0, sd)
        pose["hands"][sd] = S + V(0, math.cos(phi) * Dd, sg * math.sin(phi) * Dd)
        pose["epole"][sd] = V(0, -math.sin(phi), sg * math.cos(phi))
        pose["ankles"][sd] = V(0.42, 0.08, sg * 0.16)
        pose["kpole"][sd] = V(0, 1, sg * 0.2)
        pose["fd"][sd] = V(1, 0, 0)
        pose["db"].append(dict(at=sd, axis=V(1, 0, 0)))
    return pose


# ============================================================ 4 aperturas en banco inclinado
def aperturas_inclinadas(u):
    p = p_of(u)
    be = D(40)
    s = V(-math.cos(be), math.sin(be), 0)
    f = V(math.sin(be), math.cos(be), 0)
    P = V(0.02, 0.55, 0)
    pose = base_pose(P, s, f)
    phi = D(8 + 62 * p)
    Dd = 0.56
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = S + f * math.cos(phi) * Dd + V(0, 0, sg * math.sin(phi) * Dd)
        pose["epole"][sd] = -f * math.sin(phi) + V(0, 0, sg * math.cos(phi))
        pose["ankles"][sd] = V(0.42, 0.08, sg * 0.20)
        pose["kpole"][sd] = V(0.3, 1, sg * 0.2)
        pose["fd"][sd] = V(1, 0, 0)
        pose["db"].append(dict(at=sd, axis=s))
    I = np.eye(3)
    padc = P + s * 0.36 - f * 0.152
    pose["props"] = [
        BOX(padc, np.stack([V(0, 0, 1), f, s], 1), (0.14, 0.035, 0.42), "PAD"),
        BOX((0.14, 0.395, 0), I, (0.17, 0.035, 0.14), "PAD"),
        BOX((0.30, 0.022, 0), I, (0.035, 0.022, 0.24), "FRAME"),
        BOX((-0.62, 0.022, 0), I, (0.035, 0.022, 0.24), "FRAME"),
        BOX((0.14, 0.18, 0), I, (0.03, 0.16, 0.03), "FRAME"),
    ]
    pose["props"].append(rod(V(-0.55, 0.03, 0), padc + s * 0.2 - f * 0.05, 0.028))
    return pose


# ============================================================ 5 remo con dos mancuernas
def remo_dos_manos(u):
    p = p_of(u)
    lam = D(60)
    s = V(math.sin(lam), math.cos(lam), 0)
    f = V(math.cos(lam), -math.sin(lam), 0)
    P = V(-0.16, 0.92, 0)
    pose = base_pose(P, s, f, hd=40)
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = lerp(S + V(0.02, -0.60, sg * 0.01), S + V(-0.07, -0.30, sg * 0.02), p)
        pose["epole"][sd] = V(-1, 0.1 + 0.0, sg * 0.3)
        pose["ankles"][sd] = V(0.0, 0.08, sg * 0.11)
        pose["kpole"][sd] = V(1, 0.1, 0)
        pose["fd"][sd] = V(1, 0, 0)
        pose["db"].append(dict(at=sd, axis=V(0, 0, 1)))
    return pose


# ============================================================ 6 remo con el pecho apoyado
def remo_pecho_apoyado(u):
    p = p_of(u)
    be = D(40)
    s = V(math.cos(be), math.sin(be), 0)
    f = V(math.sin(be), -math.cos(be), 0)
    P = V(0.0, 0.66, 0)
    pose = base_pose(P, s, f, hd=45)
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = lerp(S + V(0.01, -0.62, sg * 0.02), S + V(-0.04, -0.30, sg * 0.03), p)
        pose["epole"][sd] = V(-0.6, 1.0, sg * 0.3)
        pose["ankles"][sd] = V(-0.68, 0.10, sg * 0.11)
        pose["kpole"][sd] = V(0.5, 0.5, 0)
        pose["fd"][sd] = nrm(V(-0.6, -0.8, 0))
        pose["db"].append(dict(at=sd, axis=V(0, 0, 1)))
    I = np.eye(3)
    padc = P + s * 0.30 + f * 0.153
    base_x = padc[0]
    pose["props"] = [
        BOX(padc, np.stack([V(0, 0, 1), f, s], 1), (0.14, 0.035, 0.27), "PAD"),
        rod(V(base_x, 0.04, 0), padc + f * 0.035, 0.03),
        BOX((base_x, 0.022, 0), I, (0.035, 0.022, 0.24), "FRAME"),
        
    ]
    return pose


# ============================================================ 7 extensión de tríceps sobre la cabeza
def extension_triceps(u):
    p = p_of(u)
    pose = seated_pose()
    P, s, f = pose["P"], V(0, 1, 0), V(0, 0, 1)
    r = V(-1, 0, 0)
    Dc = lerp(V(0, 1.58, -0.02), V(0, 1.21, -0.19), p)
    for sd, sg in SGN.items():
        pose["hands"][sd] = Dc + r * sg * 0.04
        pose["epole"][sd] = V(0, 1, 0.45) + r * sg * 0.25
    pose["db"].append(dict(at="mid", axis=V(0, 1, 0), off=V(0, -0.085, 0)))
    return pose


# ============================================================ 8 patada de tríceps
def patada_triceps(u):
    p = p_of(u)
    ang = D(6)
    s = V(math.cos(ang), math.sin(ang), 0)
    f = V(math.sin(ang), -math.cos(ang), 0)
    P = V(-0.15, 0.93, 0)
    pose = base_pose(P, s, f, hd=40)
    SR = shoulder(P, s, f, "R")
    E = SR + V(-1, 0.05, 0) * UA
    th = D(8 + 80 * p)
    T, pole = arm_from_elbow(SR, E, V(-math.sin(th), -math.cos(th), 0))
    pose["hands"]["R"], pose["epole"]["R"] = T, pole
    pose["db"].append(dict(at="R", axis=V(0, 0, 1)))
    pose["hands"]["L"] = V(0.40, 0.47, -0.12)
    pose["epole"]["L"] = V(-1, 0.2, -0.5)
    pose["ankles"]["L"] = V(-0.58, 0.49, -0.10)
    pose["kpole"]["L"] = V(0.4, -1, 0)
    pose["fd"]["L"] = nrm(V(-1, -0.1, 0))
    pose["ankles"]["R"] = V(-0.40, 0.09, 0.20)
    pose["kpole"]["R"] = V(1, 0.3, 0.1)
    pose["fd"]["R"] = V(1, 0, 0)
    pose["props"] = bench_x(0.1, -0.10, 1.2)
    return pose


# ============================================================ 9 sentadilla goblet
def goblet(u):
    p = p_of(u)
    P = lerp(V(0, 0.985, 0), V(0, 0.50, -0.26), p)
    lam = D(2 + 28 * p)
    s = V(0, math.cos(lam), math.sin(lam))
    f = V(0, -math.sin(lam), math.cos(lam))
    pose = base_pose(P, s, f, hd=lam * 180 / math.pi * 0.8)
    r = V(-1, 0, 0)
    stand_legs(pose, 0.17, 0.35)
    Dc = P + s * 0.36 + f * 0.20
    for sd, sg in SGN.items():
        pose["hands"][sd] = Dc + s * 0.085 + r * sg * 0.05
        pose["epole"][sd] = -s + r * sg * 0.5
    pose["db"].append(dict(at="mid", axis=s, off=-s * 0.085))
    return pose


# ============================================================ 10 sentadilla split (zancada estática)
def zancada_estatica(u):
    p = p_of(u)
    lam = D(6)
    s = V(math.sin(lam), math.cos(lam), 0)
    f = V(math.cos(lam), -math.sin(lam), 0)
    P = lerp(V(0.0, 0.86, 0), V(0.0, 0.55, 0), p)
    pose = base_pose(P, s, f)
    pose["ankles"]["R"] = V(0.42, 0.08, 0.10)
    pose["kpole"]["R"] = V(1, 0.1, 0)
    pose["fd"]["R"] = V(1, 0, 0)
    pose["ankles"]["L"] = V(-0.55, 0.18, -0.10)
    pose["kpole"]["L"] = V(-0.2, -1, 0)
    pose["fd"]["L"] = nrm(V(0.6, -0.8, 0))
    hands_on_hips(pose)
    return pose


# ============================================================ 11 sentadilla búlgara
def sentadilla_bulgara(u):
    p = p_of(u)
    lam = lerp(D(10), D(18), p)
    s = V(math.sin(lam), math.cos(lam), 0)
    f = V(math.cos(lam), -math.sin(lam), 0)
    P = lerp(V(-0.10, 0.86, 0), V(-0.12, 0.55, 0), p)
    pose = base_pose(P, s, f)
    pose["ankles"]["R"] = V(0.35, 0.08, 0.10)
    pose["kpole"]["R"] = V(1, 0.1, 0)
    pose["fd"]["R"] = V(1, 0, 0)
    pose["ankles"]["L"] = V(-0.60, 0.495, -0.10)
    pose["kpole"]["L"] = V(0.0, -1, 0)
    pose["fd"]["L"] = nrm(V(-1, -0.05, 0))
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = S + V(0.02, -0.60, sg * 0.04)
        pose["epole"][sd] = V(-1, 0, 0)
        pose["db"].append(dict(at=sd, axis=V(1, 0, 0)))
    pose["props"] = bench_z(-0.85, 0, 1.1)
    return pose


# ============================================================ 12 zancada hacia atrás
def zancada_atras(u):
    p = p_of(u)
    st = sm(p * 1.6)
    dn = sm((p - 0.12) / 0.88)
    s = V(math.sin(D(5)), math.cos(D(5)), 0)
    f = V(math.cos(D(5)), -math.sin(D(5)), 0)
    P = lerp(V(0.25, 0.985, 0), V(0.22, 0.58, 0), dn)
    pose = base_pose(P, s, f)
    pose["ankles"]["R"] = V(0.25, 0.08, 0.095)
    pose["kpole"]["R"] = V(1, 0.1, 0)
    pose["fd"]["R"] = V(1, 0, 0)
    xl = lerp(0.25, -0.45, st)
    yl = 0.08 + 0.12 * st + 0.10 * math.sin(math.pi * st)
    pose["ankles"]["L"] = V(float(xl), float(yl), -0.095)
    pose["kpole"]["L"] = V(-0.2, -1, 0)
    pose["fd"]["L"] = nrm(lerp(V(1, 0, 0), V(0.6, -0.8, 0), st))
    hands_on_hips(pose)
    return pose


# ============================================================ 13/14 puentes de glúteos
def _puente(u, una):
    p = p_of(u)
    ga = D(38 * p)
    N = V(-0.50, 0.14, 0)
    P = N + V(math.cos(ga), math.sin(ga), 0) * 0.5
    s = V(-math.cos(ga), -math.sin(ga), 0)
    f = V(-math.sin(ga), math.cos(ga), 0)
    pose = base_pose(P, s, f, hd=-38 * p * 0.9)
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = V(0.12, 0.05, sg * 0.30)
        pose["epole"][sd] = V(0, 1, sg)
        pose["ankles"][sd] = V(0.45, 0.08, sg * 0.15)
        pose["kpole"][sd] = V(0.2, 1, sg * 0.1)
        pose["fd"][sd] = V(1, 0, 0)
    if una:
        d = nrm(-s * 0.9 + f * 0.45)
        pose["ankles"]["R"] = hip(P, s, f, "R") + d * 0.855
        pose["fd"]["R"] = d
        pose["kpole"]["R"] = f
    return pose


def puente_gluteos(u):
    return _puente(u, False)


def puente_una_pierna(u):
    return _puente(u, True)


# ============================================================ 15 curl martillo
def curl_martillo(u):
    p = p_of(u)
    pose = seated_pose()
    P, s, f = pose["P"], V(0, 1, 0), V(0, 0, 1)
    r = V(-1, 0, 0)
    th = D(5 + 130 * p)
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        E = S - s * UA + f * 0.02
        d = -s * math.cos(th) + f * math.sin(th)
        T, pole = arm_from_elbow(S, E, d)
        pose["hands"][sd], pose["epole"][sd] = T, pole
        pose["db"].append(dict(at=sd, axis=f * math.cos(th) + s * math.sin(th)))
    return pose


# ============================================================ 16 curl concentrado
def curl_concentrado(u):
    p = p_of(u)
    lam = D(42)
    s = V(0, math.cos(lam), math.sin(lam))
    f = V(0, -math.sin(lam), math.cos(lam))
    P = V(0, 0.55, 0)
    pose = base_pose(P, s, f, hd=lam * 180 / math.pi * 0.85)
    r = V(-1, 0, 0)
    kp = {}
    for sd, sg in SGN.items():
        pose["ankles"][sd] = V(0, 0.09, 0.50) + r * sg * 0.34
        pose["kpole"][sd] = V(0, 0.4, 1) + r * sg * 0.6
        pose["fd"][sd] = nrm(V(0, 0, 1) + r * sg * 0.4)
    pose["props"] = bench_z(0, -0.40, 1.24)
    hR = hip(P, s, f, "R")
    kR, _ = ik(hR, pose["ankles"]["R"], TH, SH_, pose["kpole"]["R"])
    hL = hip(P, s, f, "L")
    kL, _ = ik(hL, pose["ankles"]["L"], TH, SH_, pose["kpole"]["L"])
    S = shoulder(P, s, f, "R")
    Edes = hR * 0.5 + kR * 0.5 + V(0.07, 0.09, 0.0)
    E = S + nrm(Edes - S) * UA
    down = V(0, -1, 0)
    q = 0.92 * p
    d = nrm(down * (1 - q) + nrm(S - E) * q)
    T, pole = arm_from_elbow(S, E, d)
    pose["hands"]["R"], pose["epole"]["R"] = T, pole
    pose["db"].append(dict(at="R", axis=V(-1, 0, 0)))
    pose["hands"]["L"] = hL * 0.5 + kL * 0.5 + V(0, 0.10, 0)
    pose["epole"]["L"] = -r * 0.8 + V(0, -0.3, 0)
    return pose


# ============================================================ 17 press Arnold
def press_arnold(u):
    p = p_of(u)
    pose = seated_pose()
    P, s, f = pose["P"], V(0, 1, 0), V(0, 0, 1)
    r = V(-1, 0, 0)
    psi = math.pi * p
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        out = r * sg
        h0 = S + s * 0.16 + f * 0.19 - out * 0.09
        h1 = S + s * 0.60 - out * 0.02
        # trayectoria: sube y se abre (codos a los lados a mitad)
        h = lerp(h0, h1, p) + out * 0.09 * math.sin(math.pi * p)
        pose["hands"][sd] = h
        pose["epole"][sd] = nrm(-s * 0.8 + f * 0.5 * (1 - p) + out * 0.8 * p)
        ax = r * math.cos(psi) + f * math.sin(psi) * sg * -1
        pose["db"].append(dict(at=sd, axis=ax))
    return pose


# ============================================================ 18 elevaciones laterales
def elevaciones_laterales(u):
    p = p_of(u)
    P = V(0, 0.985, 0)
    s, f = V(0, 1, 0), V(0, 0, 1)
    pose = base_pose(P, s, f)
    r = V(-1, 0, 0)
    stand_legs(pose, 0.12, 0.2)
    phi = D(8 + 80 * p)
    Dd = 0.56
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        pose["hands"][sd] = S + r * sg * math.sin(phi) * Dd - s * math.cos(phi) * Dd + f * 0.04
        pose["epole"][sd] = -f * 0.8 - s * 0.3
        pose["db"].append(dict(at=sd, axis=f))
    return pose


# ============================================================ 19 plancha en el suelo
def plancha_suelo(u):
    A = V(-1.0, 0.11, 0)
    br = 0.0065 * math.sin(2 * math.pi * u * 2)
    al = None
    # ángulo para que el hombro quede a 0.345 m
    a = D(9)
    for _ in range(12):
        s = V(math.cos(a), math.sin(a), 0)
        f = V(math.sin(a), -math.cos(a), 0)
        P = A + s * 0.89
        Sy = shoulder(P, s, f, "R")[1]
        a += (0.345 - Sy) / 1.35
    a0 = a
    a = a0 + br
    s = V(math.cos(a), math.sin(a), 0)
    f = V(math.sin(a), -math.cos(a), 0)
    P = A + s * 0.89
    s0 = V(math.cos(a0), math.sin(a0), 0)
    f0 = V(math.sin(a0), -math.cos(a0), 0)
    P0 = A + s0 * 0.89
    pose = base_pose(P, s, f, hd=45)
    for sd, sg in SGN.items():
        S0 = shoulder(P0, s0, f0, sd)
        pose["hands"][sd] = V(S0[0] + 0.30, 0.045, sg * 0.125)
        pose["epole"][sd] = V(-0.3, -1, 0)
        pose["ankles"][sd] = V(A[0], A[1], sg * 0.10)
        pose["kpole"][sd] = V(0, 0.5, 0)
        pose["fd"][sd] = nrm(V(0.55, -0.83, 0))
    pose["pulse"] = 0.5 + 0.5 * math.sin(2 * math.pi * u * 2)
    return pose


# ============================================================ 20 plancha lateral
def plancha_lateral(u):
    Am = V(-0.95, 0.145, 0)
    a = D(17)
    for _ in range(14):
        s = V(math.cos(a), math.sin(a), 0)
        f = V(0, 0, 1)
        P = Am + s * 0.89
        Sy = shoulder(P, s, f, "L")[1]
        a += (0.345 - Sy) / 1.3
    a0 = a
    s0 = V(math.cos(a0), math.sin(a0), 0)
    f = V(0, 0, 1)
    P0 = Am + s0 * 0.89
    SL0 = shoulder(P0, s0, f, "L")
    a = a0 + D(0.5) * math.sin(2 * math.pi * u * 2)
    s = V(math.cos(a), math.sin(a), 0)
    P = Am + s * 0.89
    pose = base_pose(P, s, f, hd=0)
    SL = shoulder(P, s, f, "L")
    SR = shoulder(P, s, f, "R")
    Eg = V(SL0[0], 0.045, SL0[2])
    T, pole = arm_from_elbow(SL, Eg, V(0, 0, 1))
    pose["hands"]["L"], pose["epole"]["L"] = T, pole
    pose["hands"]["R"] = SR + V(0.0, 0.60, 0.03)
    pose["epole"]["R"] = V(0, 0, -1)
    pose["ankles"]["L"] = V(Am[0], 0.09, 0)
    pose["ankles"]["R"] = V(Am[0], 0.20, 0.0)
    for sd in SGN:
        pose["kpole"][sd] = V(0, 0, 1)
        pose["fd"][sd] = V(0, 0, 1)
    pose["pulse"] = 0.5 + 0.5 * math.sin(2 * math.pi * u * 2)
    return pose


# ============================================================ 21 bird dog
def bird_dog(u):
    def env(x):
        return 0.5 - 0.5 * math.cos(4 * math.pi * x)
    e1 = env(u) if u < 0.5 else 0.0
    e2 = env(u - 0.5) if u >= 0.5 else 0.0
    e = {"R": e1, "L": e2}      # brazo R + pierna L; luego brazo L + pierna R
    eleg = {"L": e1, "R": e2}
    P = V(-0.45, 0.60, 0)
    s = V(1, 0.02, 0)
    f = V(0.0, -1, 0)
    pose = base_pose(P, s, f, hd=35)
    for sd, sg in SGN.items():
        S = shoulder(P, s, f, sd)
        h0 = V(S[0] + 0.0, 0.05, S[2])
        h1 = S + V(0.62, 0.04, 0)
        pose["hands"][sd] = lerp(h0, h1, e[sd])
        pose["epole"][sd] = V(-1, 0.3, 0)
        Hp = hip(P, s, f, sd)
        a0 = V(-0.88, 0.07, Hp[2])
        a1 = Hp + V(-0.855, 0.06, 0)
        pose["ankles"][sd] = lerp(a0, a1, eleg[sd])
        pose["kpole"][sd] = V(0.5, -1, 0)
        pose["fd"][sd] = nrm(lerp(V(-1, -0.15, 0), V(-1, -0.3, 0), eleg[sd]))
    return pose


# nombre: (fn, yaw, hot, pitch)
EXS = {
    "press-suelo": (press_suelo, 38, {"pecs", "delts", "triceps"}, 24),
    "flexiones-inclinadas": (flexiones_inclinadas, -45, {"pecs", "delts", "triceps"}, 13),
    "aperturas-suelo": (aperturas_suelo, 70, {"pecs", "delts"}, 30),
    "aperturas-inclinadas": (aperturas_inclinadas, 58, {"pecs", "delts"}, 18),
    "remo-dos-manos": (remo_dos_manos, -30, {"lats", "traps", "biceps"}, 13),
    "remo-pecho-apoyado": (remo_pecho_apoyado, -42, {"lats", "traps", "biceps"}, 16),
    "extension-triceps": (extension_triceps, 28, {"triceps"}, 13),
    "patada-triceps": (patada_triceps, -30, {"triceps"}, 13),
    "goblet": (goblet, 25, {"quads", "glutes"}, 13),
    "zancada-estatica": (zancada_estatica, -30, {"quads", "glutes"}, 13),
    "sentadilla-bulgara": (sentadilla_bulgara, -30, {"quads", "glutes"}, 13),
    "zancada-atras": (zancada_atras, -30, {"quads", "glutes"}, 13),
    "puente-gluteos": (puente_gluteos, 28, {"glutes", "hams"}, 13),
    "puente-una-pierna": (puente_una_pierna, 28, {"glutes", "hams"}, 13),
    "curl-martillo": (curl_martillo, 35, {"biceps", "forearm"}, 13),
    "curl-concentrado": (curl_concentrado, 18, {"biceps", "forearm"}, 13),
    "press-arnold": (press_arnold, 25, {"delts", "triceps"}, 13),
    "elevaciones-laterales": (elevaciones_laterales, 25, {"delts", "traps"}, 13),
    "plancha-suelo": (plancha_suelo, -32, {"core", "delts"}, 22),
    "plancha-lateral": (plancha_lateral, -25, {"core", "delts"}, 18),
    "bird-dog": (bird_dog, -25, {"core", "glutes", "delts"}, 16),
}
