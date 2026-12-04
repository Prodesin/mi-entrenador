#!/usr/bin/env python3
"""mp4 (480x848, 24 fps, ~6 s) -> WebP animado 360x636, 66 fotogramas, ~83 ms, bucle infinito.

Pipeline (mismo formato que los 11 clips originales, que eran 66 fotogramas a ~12 fps = 5,5 s):
  ffmpeg: se muestrea TODO el vídeo (de 0 a su duración) en 66 fotogramas equiespaciados
  (fps = 66/duración, ≈ 10,9) y scale=360:636 lanczos. Como el primer y el último fotograma del vídeo son
  la misma postura, el fotograma 66 «sería» el 0: el bucle es continuo y no hay salto. Esto reproduce
  la velocidad de los originales con ~10 % de aceleración sobre el vídeo.
  Pillow: WebP con pérdida (VP8, RGBA), quality 82, method 4, loop=0, duraciones 83/84 ms alternas.
Si el resultado pesa más de --max-kb, baja la calidad de 2 en 2 hasta que quepa.

Uso: tools/mp4_to_webp.py entrada.mp4 salida.webp [--quality 82] [--max-kb 1100]
"""
import argparse, os, subprocess, sys, tempfile, glob
from PIL import Image

def convert(src, dst, quality=82, max_kb=1100):
    with tempfile.TemporaryDirectory() as tmp:
        dur = float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                                             "-of", "csv=p=0", src]).decode().strip())
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", src,
                        "-vf", f"fps=66/{dur:.6f}:start_time=0,scale=360:636:flags=lanczos", "-frames:v", "66",
                        os.path.join(tmp, "%03d.png")], check=True)
        frames = [Image.open(f).convert("RGBA") for f in sorted(glob.glob(os.path.join(tmp, "*.png")))]
        if len(frames) != 66:
            sys.exit(f"{src}: {len(frames)} fotogramas (se esperaban 66)")
        durations = [83 if i % 2 == 0 else 84 for i in range(66)]  # media 83,5 ms ≈ 12 fps
        q = quality
        while True:
            frames[0].save(dst, save_all=True, append_images=frames[1:], duration=durations,
                           loop=0, quality=q, method=4)
            if os.path.getsize(dst) <= max_kb * 1024 or q <= 50:
                return q, os.path.getsize(dst)
            q -= 2

if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("src"); ap.add_argument("dst")
    ap.add_argument("--quality", type=int, default=82)
    ap.add_argument("--max-kb", type=int, default=1100)
    a = ap.parse_args()
    q, size = convert(a.src, a.dst, a.quality, a.max_kb)
    print(f"{a.dst}: quality={q} {size/1024:.0f} KB")
