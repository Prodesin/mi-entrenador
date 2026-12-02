"""Prueba de navegador: cada ejercicio muestra su <img> webp (no la cartela), sin errores de consola ni desbordes.
Uso: /workspace/pwenv/bin/python tools/ui_check.py [--shots]"""
import http.server, os, re, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = "/workspace/mi-entrenador-capturas"
SHOTS = "--shots" in sys.argv
src = open(os.path.join(ROOT, "src/app.tsx"), encoding="utf8").read()
ids = re.findall(r'"([^"]+)"', re.search(r"type ExerciseId =([\s\S]*?);", src).group(1))
clips = dict(re.findall(r'"([^"]+)":\s*"asset:([^"]+)"', re.search(r"const CLIPS:[^=]+=\s*\{([\s\S]*?)\n\};", src).group(1)))
assert len(ids) == 32 and all(i in clips for i in ids)


class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k):
        super().__init__(*a, directory=ROOT, **k)

    def log_message(self, *a):
        pass


srv = socketserver.TCPServer(("127.0.0.1", 0), H)
port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{port}/"
fails = []
VIEWS = [(466, 678, "light"), (678, 466, "light"), (951, 669, "light"), (669, 951, "light"), (390, 844, "light"),
         (466, 678, "dark"), (951, 669, "dark")]


def check_ex(page, tag):
    for i in ids:
        page.locator("#guia select").select_option(i)
        page.wait_for_timeout(60)
        img = page.locator(".exg__anim img")
        src_ = img.get_attribute("src") or ""
        ok = src_.endswith("assets/" + clips[i])
        if page.locator(".exg__anim .placecard, .placecard").count():
            ok = False
        if not ok:
            fails.append(f"{tag} {i}: src={src_} placecard={page.locator('.placecard').count()}")
    # todas las imágenes cargadas de verdad
    page.wait_for_timeout(200)


with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    for (w, h, scheme) in VIEWS:
        tag = f"{w}x{h}-{scheme}"
        ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, color_scheme=scheme)
        page = ctx.new_page()
        errs = []
        page.on("console", lambda m: errs.append(m.text) if m.type in ("error", "warning") else None)
        page.on("pageerror", lambda e: errs.append(str(e)))
        page.on("requestfailed", lambda r: errs.append("requestfailed " + r.url))
        page.goto(URL)
        page.wait_for_load_state("networkidle")
        page.click("#tab-entreno")
        page.get_by_role("tab", name="Ejercicios").click() if page.get_by_role("tab", name="Ejercicios").count() else page.get_by_text("Ejercicios", exact=True).first.click()
        page.wait_for_timeout(300)
        check_ex(page, tag)
        # imágenes realmente decodificadas (todas las del guía, una a una)
        bad = []
        for k, i in enumerate(ids):
            page.locator("#guia select").select_option(i)
            page.wait_for_function("() => { const im=document.querySelector('.exg__anim img'); return im && im.complete && im.naturalWidth>0 }", timeout=8000)
            nw = page.evaluate("() => document.querySelector('.exg__anim img').naturalWidth")
            if nw != 360:
                bad.append(i)
        if bad:
            fails.append(f"{tag}: imágenes sin decodificar/tamaño: {bad}")
        ov = page.evaluate("() => [document.documentElement.scrollWidth, innerWidth]")
        if ov[0] > ov[1] + 1:
            fails.append(f"{tag}: desborde horizontal {ov}")
        # hoja «Cambiar» en el plan
        page.get_by_role("tab", name="Mi plan").click() if page.get_by_role("tab", name="Mi plan").count() else page.get_by_text("Mi plan", exact=True).first.click()
        page.wait_for_timeout(300)
        btn = page.locator("button:has-text('Cambiar')").first
        if btn.count():
            btn.click()
            page.wait_for_timeout(500)
            d = page.locator("dialog.k-sheet[open]")
            bb = d.bounding_box()
            if not bb or bb["y"] < -1 or bb["y"] + bb["height"] > h + 1 or bb["x"] < -1 or bb["x"] + bb["width"] > w + 1:
                fails.append(f"{tag}: hoja Cambiar fuera de pantalla {bb}")
            last = page.locator("dialog.k-sheet[open] button:has-text('Usar siempre')").last
            last.scroll_into_view_if_needed()
            page.wait_for_timeout(150)
            lb = last.bounding_box()
            if not lb or lb["y"] + lb["height"] > h + 1 or lb["y"] < 0:
                fails.append(f"{tag}: «Usar siempre» no visible tras desplazar {lb}")
            if SHOTS and tag in ("678x466-light",):
                page.screenshot(path=f"{OUT}/cambiar-scroll-678x466.png")
        if errs:
            fails.append(f"{tag}: consola: {sorted(set(errs))[:5]}")
        print("ok" if not [f for f in fails if f.startswith(tag)] else "FALLO", tag)
        ctx.close()
    br.close()

if fails:
    print("\n".join("✗ " + f for f in fails))
    sys.exit(1)
print(f"✓ ui_check: 32 ejercicios con <img> de su webp en {len(VIEWS)} vistas, sin cartela, sin errores de consola ni desbordes")
