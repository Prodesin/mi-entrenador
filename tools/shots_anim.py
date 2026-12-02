import http.server, os, re, socketserver, threading
from playwright.sync_api import sync_playwright
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))
OUT = "/workspace/mi-entrenador-capturas"; os.makedirs(OUT, exist_ok=True)
class H(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *a, **k): super().__init__(*a, directory=ROOT, **k)
    def log_message(self, *a): pass
srv = socketserver.TCPServer(("127.0.0.1", 0), H); port = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
NEW = ["press-suelo","flexiones-inclinadas","aperturas-suelo","aperturas-inclinadas","remo-dos-manos","remo-pecho-apoyado","extension-triceps","patada-triceps","goblet","zancada-estatica","sentadilla-bulgara","zancada-atras","puente-gluteos","puente-una-pierna","curl-martillo","curl-concentrado","press-arnold","elevaciones-laterales","plancha-suelo","plancha-lateral","bird-dog"]
def shot(br, w, h, scheme, ids, name):
    ctx = br.new_context(viewport={"width": w, "height": h}, device_scale_factor=2, color_scheme=scheme)
    pg = ctx.new_page(); pg.goto(f"http://127.0.0.1:{port}/"); pg.wait_for_load_state("networkidle")
    pg.click("#tab-entreno"); pg.get_by_text("Ejercicios", exact=True).first.click(); pg.wait_for_timeout(300)
    for i in ids:
        pg.locator("#guia select").select_option(i)
        pg.wait_for_function("() => { const im=document.querySelector('.exg__anim img'); return im && im.complete && im.naturalWidth>0 }")
        pg.locator(".exg__anim").scroll_into_view_if_needed()
        pg.wait_for_timeout(1375 if i == "bird-dog" else 2750)
        pg.screenshot(path=f"{OUT}/{name(i)}")
    ctx.close()
with sync_playwright() as p:
    br = p.chromium.launch(executable_path="/usr/bin/google-chrome", headless=True, args=["--no-sandbox"])
    shot(br, 466, 678, "light", NEW, lambda i: f"anim-{i}-466x678.png")
    shot(br, 466, 678, "light", ["goblet"], lambda i: "anim-nuevas-466x678.png")
    shot(br, 951, 669, "light", ["goblet","plancha-lateral","press-arnold"], lambda i: f"anim-{i}-951x669.png")
    shot(br, 466, 678, "dark", ["goblet","puente-gluteos"], lambda i: f"anim-{i}-466x678-dark.png")
    shot(br, 951, 669, "dark", ["bird-dog"], lambda i: f"anim-{i}-951x669-dark.png")
    br.close()
