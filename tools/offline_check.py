"""Tras abrir la app una vez con red, las 32 animaciones deben estar en MEDIA_CACHE y verse sin red."""
import http.server, os, re, socketserver, sys, threading, time
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f"http://127.0.0.1:{port}/"
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    ctx = br.new_context(viewport={"width": 466, "height": 678})
    pg = ctx.new_page(); pg.goto(URL); pg.wait_for_load_state("networkidle")
    t0 = time.time(); n = 0
    while time.time() - t0 < 60:
        n = pg.evaluate("async () => { const c = await caches.open('mi-entrenador-media'); return (await c.keys()).length }")
        if n >= 32: break
        time.sleep(1)
    print("webp en MEDIA_CACHE:", n, f"({time.time()-t0:.0f}s tras cargar)")
    assert n >= 32, "prefetch incompleto"
    ctx.set_offline(True)
    pg.reload(); pg.wait_for_load_state("domcontentloaded")
    pg.click("#tab-entreno"); pg.get_by_text("Ejercicios", exact=True).first.click()
    ids = pg.evaluate("() => [...document.querySelectorAll('#guia select option')].map(o => o.value)")
    bad = []
    for i in ids:
        pg.locator("#guia select").select_option(i)
        try: pg.wait_for_function("() => { const im=document.querySelector('.exg__anim img'); return im && im.complete && im.naturalWidth===360 }", timeout=4000)
        except Exception: bad.append(i)
    print("sin red:", len(ids) - len(bad), "/", len(ids), "animaciones se ven", "FALLAN: " + str(bad) if bad else "")
    br.close(); sys.exit(1 if bad else 0)
