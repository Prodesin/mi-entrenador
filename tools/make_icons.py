#!/usr/bin/env python3
"""Genera los iconos de «Mi entrenador»: mancuerna blanca sobre azul intenso (sin texto, con margen maskable)."""
from PIL import Image, ImageDraw
import os

S = 2048
img = Image.new("RGB", (S, S))
px = img.load()
top, bot = (38, 120, 245), (9, 70, 190)
for y in range(S):
    t = y / (S - 1)
    c = tuple(round(top[i] + (bot[i] - top[i]) * t) for i in range(3))
    for x in range(S):
        px[x, y] = c
d = ImageDraw.Draw(img)
cx, cy = S / 2, S / 2
W = (255, 255, 255)
# Mancuerna inclinada dentro de la zona segura (≈ 60 % central)
layer = Image.new("RGBA", (S, S), (0, 0, 0, 0))
ld = ImageDraw.Draw(layer)
bar_h = 110
ld.rounded_rectangle((cx - 330, cy - bar_h / 2, cx + 330, cy + bar_h / 2), radius=40, fill=W)
for sx in (-1, 1):
    ld.rounded_rectangle((cx + sx * 330 - 60, cy - 330, cx + sx * 330 + 60, cy + 330), radius=48, fill=W) if False else None
    # disco interior (grande) y exterior (pequeño)
    x0 = cx + sx * 250
    ld.rounded_rectangle((x0 - 70, cy - 330, x0 + 70, cy + 330), radius=50, fill=W)
    x1 = cx + sx * 395
    ld.rounded_rectangle((x1 - 55, cy - 220, x1 + 55, cy + 220), radius=44, fill=W)
layer = layer.rotate(-35, resample=Image.BICUBIC, center=(cx, cy))
# sombra suave
shadow = Image.new("RGBA", (S, S), (0, 0, 0, 0))
shadow.paste((0, 20, 80, 90), mask=layer.split()[3])
from PIL import ImageFilter
shadow = shadow.filter(ImageFilter.GaussianBlur(28)).transform((S, S), Image.AFFINE, (1, 0, 0, 0, 1, -18))
img = Image.alpha_composite(img.convert("RGBA"), shadow)
img = Image.alpha_composite(img, layer).convert("RGB")
out = os.path.join(os.path.dirname(__file__), "..")
for name, size in (("icon-512.png", 512), ("icon-192.png", 192), ("apple-touch-icon.png", 180)):
    img.resize((size, size), Image.LANCZOS).save(os.path.join(out, name), optimize=True)
print("ok")
