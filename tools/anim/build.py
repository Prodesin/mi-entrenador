"""Genera los clips webp de «Mi entrenador».  Uso: python3 build.py [id ...] [--sheet] [--frames N]"""
import sys, os, io, math, time
import numpy as np
from multiprocessing import Pool
from PIL import Image
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import engine as en
from engine import Cam, build_prims, background, render_frame, bounds, MATS
from exercises import EXS

NF = 66
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), "..", ".."))
OUT = os.path.join(ROOT, "assets")
H_BASE = (206, 44, 36)


def prims_at(name, u):
    fn, yaw, hot, pitch = EXS[name]
    pose = fn(u)
    pulse = pose.get("pulse", 1.0)
    k = 0.80 + 0.20 * pulse if "pulse" in pose else 1.0
    MATS["H"]["alb"] = tuple(c * k for c in H_BASE)
    return build_prims(pose, hot), pose


def fit(name):
    fn, yaw, hot, pitch = EXS[name]
    unit = Cam(yaw, pitch, 1.0, 0, 0)
    x0 = y0 = 1e9
    x1 = y1 = -1e9
    for i in range(0, NF, 4):
        pr, _ = prims_at(name, i / NF)
        a, b, c, d = bounds(pr, unit)
        x0, x1, y0, y1 = min(x0, a), max(x1, b), min(y0, c), max(y1, d)
    w, h = x1 - x0, y1 - y0
    scale = min((W - 2 * 10) / w, (570 - 64) / h, 285)
    ox = 180 - scale * (x0 + x1) / 2
    oy = 570 + scale * y0
    return Cam(yaw, pitch, scale, ox, oy)


W = 360


def frame_job(args):
    name, i, cam_args = args
    cam = Cam(*cam_args)
    pr, _ = prims_at(name, i / NF)
    bg = background(cam)
    return i, render_frame(cam, pr, bg)


def save(name, frames, q=86):
    path = os.path.join(OUT, name + ".webp")
    dur = [83 if k % 3 else 84 for k in range(len(frames))]
    frames[0].convert("RGBA").save(path, save_all=True, append_images=[f.convert("RGBA") for f in frames[1:]],
                                   duration=dur, loop=0, quality=q, method=4)
    return path


if __name__ == "__main__":
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    sheet = "--sheet" in sys.argv
    names = args or list(EXS)
    os.makedirs("/tmp/w/sheets", exist_ok=True)
    with Pool(8) as pool:
        for name in names:
            t0 = time.time()
            cam = fit(name)
            ca = (cam.yaw, cam.pitch, cam.scale, cam.ox, cam.oy)
            idx = [0, 11, 22, 33, 44, 55] if sheet else list(range(NF))
            res = dict(pool.map(frame_job, [(name, i, ca) for i in idx]))
            if sheet:
                sh = Image.new("RGB", (W * 6, 636))
                for k, i in enumerate(idx):
                    sh.paste(res[i].convert("RGB"), (W * k, 0))
                sh.save(f"/tmp/w/sheets/{name}.png")
                print(name, "sheet", f"{time.time()-t0:.1f}s", "scale %.0f" % cam.scale)
            else:
                p = save(name, [res[i] for i in range(NF)])
                print(name, os.path.getsize(p) // 1024, "KB", f"{time.time()-t0:.1f}s")
