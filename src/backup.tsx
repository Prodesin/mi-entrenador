/* «Más»: copia de seguridad (exportar / importar con validación), enlaces a las apps hermanas y privacidad. */
import { useRef, useState } from "preact/hooks";
import { Button, ConfirmDialog, Text, toast, useGrokTheme } from "./kit";
import { replaceAll, snapshot, storageAvailable } from "./store";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const isObj = (v: unknown): v is Record<string, unknown> => !!v && typeof v === "object" && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === "string";
const isNum = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const isDate = (v: unknown): v is string => isStr(v) && ISO.test(v) && !Number.isNaN(Date.parse(v));
const optNum = (v: unknown) => v === undefined || isNum(v);
const MEAL_IDS = ["desayuno", "media", "comida", "merienda", "cena"];

const arr = (check: (x: Record<string, unknown>) => boolean) => (v: unknown) =>
  Array.isArray(v) && v.length <= 20000 && v.every((x) => isObj(x) && check(x));
const isItem = (x: Record<string, unknown>) =>
  isStr(x.name) && isStr(x.amount) && isNum(x.kcal) && isNum(x.p) && isNum(x.c) && isNum(x.f);

const isDone = (v: unknown) =>
  Array.isArray(v) && v.length <= 40 && v.every((e) => isObj(e) && isStr(e.id) && (e.base === undefined || isStr(e.base)));
/** { clave: texto } con pocas claves (sustituciones permanentes). */
const isStrMap = (v: unknown) => isObj(v) && Object.keys(v).length <= 100 && Object.values(v).every(isStr);

/** Validadores por clave. Las claves desconocidas se ignoran. */
const VALIDATORS: Record<string, (v: unknown) => boolean> = {
  "day-logs": arr(
    (x) =>
      isDate(x.date) && isNum(x.walkMin) && typeof x.strength === "boolean" && isStr(x.glucoseBefore) && isStr(x.glucoseAfter) &&
      (x.exercises === undefined || isDone(x.exercises)) && optNum(x.walkKm) && optNum(x.kcalActive) && optNum(x.kcalTotal) && optNum(x.elevM) && optNum(x.hrAvg) && (x.pace === undefined || isStr(x.pace)),
  ),
  "weight-logs": arr((x) => isDate(x.date) && isNum(x.kg) && x.kg > 20 && x.kg < 400),
  "cal-logs": arr((x) => isStr(x.id) && isDate(x.date) && isStr(x.meal) && MEAL_IDS.includes(x.meal) && isItem(x)),
  "cal-agua": arr((x) => isDate(x.date) && isNum(x.glasses)),
  "nutri-logs": arr((x) => isDate(x.date) && Array.isArray(x.items) && x.items.every(isStr)),
  "cal-custom": arr((x) => isStr(x.id) && isStr(x.name) && isNum(x.kcal) && isNum(x.p) && isNum(x.c)),
  "cal-favs": arr((x) => isStr(x.id) && isStr(x.name) && Array.isArray(x.items) && x.items.every((i) => isObj(i) && isItem(i))),
  "plan-inicio": isDate,
  "sustituciones-plan": isStrMap,
  "sustituciones-dia": (v) => isObj(v) && Object.keys(v).length <= 5000 && Object.values(v).every(isStrMap),
  "borrados-registros": (v) => Array.isArray(v) && v.every(isDate),
  "borrados-pesos": (v) => Array.isArray(v) && v.every(isDate),
};

const LABELS: Record<string, string> = {
  "day-logs": "días de actividad",
  "weight-logs": "pesos",
  "cal-logs": "alimentos apuntados",
  "cal-agua": "días de agua",
  "nutri-logs": "días de hábitos",
  "cal-custom": "alimentos propios",
  "cal-favs": "comidas favoritas",
};

export type ParsedBackup = { data: Record<string, unknown>; summary: string[]; ignored: number };

/** Valida el texto de una copia. Lanza Error con un mensaje en español si no sirve. */
export function parseBackup(text: string): ParsedBackup {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error("El archivo no es un JSON válido.");
  }
  if (!isObj(json) || json.app !== "mi-entrenador" || !isObj(json.data)) {
    throw new Error("Este archivo no es una copia de Mi entrenador.");
  }
  if (isNum(json.schema) && json.schema > 1) {
    throw new Error("La copia es de una versión más reciente de la app. Actualiza Mi entrenador e inténtalo de nuevo.");
  }
  const data: Record<string, unknown> = {};
  const summary: string[] = [];
  let ignored = 0;
  for (const [key, value] of Object.entries(json.data)) {
    const check = VALIDATORS[key];
    if (!check) {
      ignored += 1;
      continue;
    }
    if (!check(value)) throw new Error(`Los datos de «${key}» no son válidos; no se ha importado nada.`);
    data[key] = value;
    if (LABELS[key] && Array.isArray(value)) summary.push(`${value.length} ${LABELS[key]}`);
  }
  if (!Object.keys(data).length) throw new Error("La copia no contiene datos de Mi entrenador.");
  return { data, summary, ignored };
}

function stamp(): string {
  const d = new Date();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function exportBackup(): void {
  const payload = { app: "mi-entrenador", schema: 1, exportedAt: new Date().toISOString(), data: snapshot() };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `mi-entrenador-${stamp()}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast("Copia de seguridad exportada.");
}

function Block({ heading, children }: { heading: string; children: unknown }) {
  const theme = useGrokTheme();
  return (
    <section className="ep-card ep-panel" style={{ background: theme.bg.elevated, border: `1px solid ${theme.border.subtle}`, fontFamily: theme.font.family }}>
      <div className="ep-panel__head">
        <div style={{ ...theme.font.label, color: theme.text.secondary, fontWeight: theme.weight.semibold, textTransform: "uppercase", letterSpacing: "0.06em" }}>{heading}</div>
      </div>
      <div style={{ marginTop: 8 }}>{children as never}</div>
    </section>
  );
}

export function BackupPanel() {
  const file = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [wipe, setWipe] = useState(false);

  async function onFile(e: Event) {
    const input = e.currentTarget as HTMLInputElement;
    const f = input.files?.[0];
    input.value = "";
    if (!f) return;
    try {
      if (f.size > 8 * 1024 * 1024) throw new Error("El archivo es demasiado grande para ser una copia.");
      setPending(parseBackup(await f.text()));
    } catch (err) {
      toast((err as Error).message || "No se pudo leer el archivo.", true);
    }
  }

  return (
    <Block heading="Copia de seguridad">
      <Text>Tus datos están solo en este dispositivo. Exporta una copia de vez en cuando y antes de borrar los datos de Safari.</Text>
      <div className="btn-row">
        <Button label="Exportar copia" variant="primary" onClick={exportBackup} />
        <Button label="Importar copia" onClick={() => file.current?.click()} />
        <Button label="Borrar mis datos" onClick={() => setWipe(true)} />
      </div>
      <input ref={file} type="file" accept="application/json,.json" hidden onChange={onFile} />
      {!storageAvailable() ? <Text>Aviso: este navegador no deja guardar datos; lo que apuntes se perderá al cerrar.</Text> : null}
      <ConfirmDialog
        open={!!pending}
        title="¿Importar la copia?"
        body={
          <p>
            Se reemplazarán tus datos actuales por los de la copia{pending && pending.summary.length ? `: ${pending.summary.join(", ")}` : ""}. Esta acción no se puede
            deshacer.
          </p>
        }
        confirmLabel="Importar"
        danger
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (pending) {
            replaceAll(pending.data);
            toast("Copia importada correctamente.");
          }
          setPending(null);
        }}
      />
      <ConfirmDialog
        open={wipe}
        title="¿Borrar todos tus datos?"
        body={<p>Se borrarán de este dispositivo tus registros, pesos, comidas y hábitos. Los datos precargados de la app volverán a aparecer. Exporta antes una copia si la quieres.</p>}
        confirmLabel="Borrar"
        danger
        onCancel={() => setWipe(false)}
        onConfirm={() => {
          replaceAll({});
          setWipe(false);
          toast("Datos borrados.");
        }}
      />
    </Block>
  );
}

export function LinksPanel() {
  return (
    <Block heading="Más apps">
      <a className="link-row" href="https://prodesin.github.io/mi-menu/" target="_blank" rel="noopener">
        <span>
          <b>Mi menú</b>
          <small>Menú semanal con macros y lista de la compra</small>
        </span>
        <i aria-hidden="true">›</i>
      </a>
      <a className="link-row" href="https://prodesin.github.io/mi-tension/" target="_blank" rel="noopener">
        <span>
          <b>Mi tensión</b>
          <small>Registro de tensión arterial</small>
        </span>
        <i aria-hidden="true">›</i>
      </a>
      <a className="link-row" href="https://prodesin.github.io/mi-salud/" target="_blank" rel="noopener">
        <span>
          <b>Mi salud</b>
          <small>Panel diario: tensión, peso, glucosa y medicación</small>
        </span>
        <i aria-hidden="true">›</i>
      </a>
      <a className="link-row" href="https://prodesin.github.io/mi-plato/" target="_blank" rel="noopener">
        <span>
          <b>Mi plato</b>
          <small>Dime qué comes y te lo corrijo</small>
        </span>
        <i aria-hidden="true">›</i>
      </a>
    </Block>
  );
}

export function PrivacyPanel() {
  return (
    <Block heading="Privacidad y avisos">
      <Text>
        Mi entrenador no usa servidor, cuentas ni analítica. Lo que apuntas se guarda solo en este dispositivo (localStorage). Los datos precargados (registros y pesos
        iniciales) forman parte del código público de la app.
      </Text>
      <div className="notice">
        <Text>
          Orientativo: no sustituye a tu médico ni a tu endocrino. Con diabetes tipo 2 o tensión alta, consulta antes de subir la intensidad o cambiar la dieta. Si hay
          mareo, dolor en el pecho o palpitaciones, para y descansa.
        </Text>
      </div>
    </Block>
  );
}
