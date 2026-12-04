// Comprueba que CADA ejercicio tiene su animación: sale con código ≠ 0 si falta alguna.
// Los ids salen del propio código (type ExerciseId y CLIPS en src/app.tsx), no de una lista manual.
import { readFileSync, existsSync, statSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const src = readFileSync(join(root, "src/app.tsx"), "utf8");
const errors = [];

const typeBlock = src.match(/type ExerciseId =([\s\S]*?);/);
if (!typeBlock) throw new Error("No encuentro `type ExerciseId` en src/app.tsx");
const ids = [...typeBlock[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);
if (ids.length < 32) errors.push(`Solo ${ids.length} ids en ExerciseId (se esperaban ≥ 32)`);

const clipsBlock = src.match(/const CLIPS:\s*([^=]+)=\s*\{([\s\S]*?)\n\};/);
if (!clipsBlock) throw new Error("No encuentro `const CLIPS` en src/app.tsx");
if (/Partial/.test(clipsBlock[1])) errors.push("CLIPS no debe ser Partial<Record<…>>");
const clips = new Map([...clipsBlock[2].matchAll(/"([^"]+)":\s*"asset:([^"]+)"/g)].map((m) => [m[1], m[2]]));

// Lee tamaño y nº de fotogramas de un WebP (RIFF) sin dependencias.
function webpInfo(buf) {
  if (buf.toString("ascii", 0, 4) !== "RIFF" || buf.toString("ascii", 8, 12) !== "WEBP") return null;
  let off = 12, w = 0, h = 0, frames = 0, animated = false;
  while (off + 8 <= buf.length) {
    const tag = buf.toString("ascii", off, off + 4);
    const size = buf.readUInt32LE(off + 4);
    const d = off + 8;
    if (tag === "VP8X") {
      animated = !!(buf[d] & 0x02);
      w = 1 + buf.readUIntLE(d + 4, 3);
      h = 1 + buf.readUIntLE(d + 7, 3);
    } else if (tag === "ANMF") frames++;
    off = d + size + (size & 1);
  }
  return { w, h, frames, animated };
}

const seen = new Map();
for (const id of ids) {
  const file = clips.get(id);
  if (!file) { errors.push(`${id}: sin entrada en CLIPS`); continue; }
  const path = join(root, "assets", file);
  if (!existsSync(path)) { errors.push(`${id}: no existe assets/${file}`); continue; }
  if (seen.has(file)) errors.push(`${id}: reutiliza assets/${file} de ${seen.get(file)}`);
  seen.set(file, id);
  const info = webpInfo(readFileSync(path));
  if (!info) { errors.push(`${id}: assets/${file} no es un WebP`); continue; }
  if (!info.animated || info.frames !== 66) errors.push(`${id}: assets/${file} tiene ${info.frames} fotogramas (se esperaban 66, animado)`);
  if (info.w !== 360 || info.h !== 636) errors.push(`${id}: assets/${file} mide ${info.w}×${info.h}, se esperaba 360×636`);
}
// Frames y sin monigotes: 66 fotogramas; ningún clip antiguo referenciado ni presente en assets/.
const OLD = "press-suelo flexiones-inclinadas aperturas-suelo aperturas-inclinadas remo-dos-manos remo-pecho-apoyado extension-triceps patada-triceps goblet zancada-estatica sentadilla-bulgara zancada-atras puente-gluteos puente-una-pierna curl-martillo curl-concentrado press-arnold elevaciones-laterales plancha-suelo plancha-lateral bird-dog".split(" ").map((s) => s + ".webp");
for (const o of OLD) {
  if (existsSync(join(root, "assets", o))) errors.push(`assets/${o}: clip antiguo (monigote) todavía presente`);
  if ([...seen.keys()].includes(o)) errors.push(`CLIPS referencia el clip antiguo ${o}`);
}
// sw.js: MEDIA_FILES debe coincidir con CLIPS (se usa para purgar la caché de medios).
const swSrc = readFileSync(join(root, "sw.js"), "utf8");
const swList = swSrc.match(/const MEDIA_FILES = \[([\s\S]*?)\]/);
const swFiles = swList ? [...swList[1].matchAll(/'([^']+)'/g)].map((m) => m[1]).sort() : [];
if (JSON.stringify(swFiles) !== JSON.stringify([...seen.keys()].sort())) errors.push("sw.js MEDIA_FILES no coincide con CLIPS de src/app.tsx");
for (const id of clips.keys()) if (!ids.includes(id)) errors.push(`CLIPS tiene un id desconocido: ${id}`);

if (errors.length) {
  console.error("✗ check-clips:\n  " + errors.join("\n  "));
  process.exit(1);
}
const total = [...seen.keys()].reduce((a, f) => a + statSync(join(root, "assets", f)).size, 0);
console.log(`✓ check-clips: ${ids.length}/${ids.length} ejercicios con WebP animado 360×636 (${(total / 1048576).toFixed(1)} MB en total)`);
