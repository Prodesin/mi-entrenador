# Mi entrenador

PWA estática e instalable: plan de fuerza de 12 semanas (mancuernas de 5 kg y banco), caminata diaria, nutrición, contador de calorías, escáner de productos, registro de actividad y peso. Port fiel de la página «Entrenador personal» (canvas) de Jorge.

- Publicación: <https://prodesin.github.io/mi-entrenador/>
- Apps hermanas: [Mi menú](https://prodesin.github.io/mi-menu/) · [Mi tensión](https://prodesin.github.io/mi-tension/)

## Qué hace

- **Hoy**: saludo, entreno del día, anillos (calorías, proteína, movimiento), accesos rápidos, agua, hábitos, peso y consejo.
- **Entreno**: plan semanal de 12 semanas con 6 fases, plan del día con sesión completa o exprés, botón **«Cambiar»** para sustituir ejercicios por alternativas equivalentes (mancuernas de 5 kg, banco o peso corporal) para hoy o de forma permanente, y **temporizador/cuenta atrás** con animación de cada ejercicio, progresión y normas de seguridad. **Guía de ejercicios** con 32 animaciones y cartelas para alternativas.
- **Comida**: contador de calorías (base de alimentos, añadir comida, comidas del día, favoritas, alimentos propios, agua, últimos 7 días, cómo se calcula), **escáner/buscador de productos** con nota, Nutri-Score, NOVA y aditivos, y «Qué comer hoy» (método de la mano, plato, tomas, hábitos, meta de peso, qué limitar).
- **Progreso**: metas semanales, racha, registro diario (caminata, fuerza, glucosa, datos del reloj) y peso con gráfica e IMC.
- **Más**: rutina libre de 10 min, estiramientos, copia de seguridad, enlaces y avisos.

Layout adaptado al iPhone Duo (exterior, interior, vertical y apaisado) y al iPhone normal: navegación en un rail vertical a la derecha, una columna en el exterior y dos en el interior; claro y oscuro.

## Instalar en el iPhone

1. Abre <https://prodesin.github.io/mi-entrenador/> en **Safari**.
2. Toca **Compartir**.
3. Elige **«Añadir a pantalla de inicio»**.

Funciona sin conexión tras la primera visita. Las animaciones (≈ 25 MB) se guardan al verlas por primera vez.

## Copia de seguridad y privacidad

Lo que apuntas se guarda **solo en el dispositivo** (`localStorage`, clave `mi-entrenador:v1`, con versión de esquema). No hay servidor, cuentas ni analítica. En **Más → Copia de seguridad** puedes **Exportar** un JSON con fecha e **Importar** otro (se valida y se pide confirmación). Los datos precargados (`REGISTROS`, `PESOS`, `INITIAL_WEIGHTS`) están en el código, que es **público**; se fusionan por fecha al leer, sin duplicarse. Si borras un día o peso precargado, se recuerda para que no reaparezca.

## Estructura

```
src/app.tsx          App (el TSX original adaptado: datos, planes, paneles)
src/kit.tsx          Kit que sustituye a `cursor/pages` (Button, Input, LineChart, tema claro/oscuro…)
src/store.ts         Estado persistente en localStorage (sustituye a useCanvasState)
src/backup.tsx       Exportar/importar, enlaces y privacidad
src/main.tsx         Arranque, service worker, lado del rail
build.mjs            Compilación con esbuild (preact + preact/compat) → app.js
index.html, styles.css, app.js, sw.js, manifest.webmanifest
icon-192.png, icon-512.png, apple-touch-icon.png   (tools/make_icons.py)
assets/*.webp        Animaciones de los ejercicios (32 clips, 360×636, 66 fotogramas). Los 21 más recientes llevan sufijo `-v2`
                     para invalidar la caché de los móviles (MEDIA_CACHE no depende de CACHE_VERSION).
tools/mp4_to_webp.py Conversor mp4 → webp (ffmpeg + Pillow). TODOS los 32 clips salen de vídeos con este
                     pipeline (los mp4 de origen no están en el repo).
tools/anim/          Generador procedural 3D antiguo: ya no se usa para ningún clip.
```

## Compilar

```sh
npm install && npm run build   # genera app.js
npm run check                  # tipos (opcional)
```

Probar en local: `python3 -m http.server 8771` y abrir <http://localhost:8771/>.

**Al publicar, sube `CACHE_VERSION` en `sw.js`** para que los móviles actualicen la caché.

> **Aviso.** Orientativo: no sustituye a tu médico ni a tu endocrino.
