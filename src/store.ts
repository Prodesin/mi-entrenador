/* Almacén local de «Mi entrenador».
 * Todo el estado vive en UNA clave raíz de localStorage ("mi-entrenador:v1") con versión de esquema:
 *   { "schema": 1, "data": { "day-logs": [...], "weight-logs": [...], ... } }
 * Sustituye a useCanvasState / usePersistentCanvasState del canvas original. Varias instancias del
 * mismo hook comparten valor (suscripciones) y se sincronizan entre pestañas con el evento «storage». */
import { useCallback, useEffect, useReducer } from "preact/hooks";

export const ROOT_KEY = "mi-entrenador:v1";
export const SCHEMA = 1;

type Root = { schema: number; data: Record<string, unknown> };

let root: Root | null = null;
const listeners = new Map<string, Set<() => void>>();
let memoryOnly = false; // localStorage no disponible (modo privado muy restrictivo): se trabaja en memoria

function emptyRoot(): Root {
  return { schema: SCHEMA, data: {} };
}

function readRoot(): Root {
  try {
    const raw = window.localStorage.getItem(ROOT_KEY);
    if (!raw) return emptyRoot();
    const parsed = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && parsed.data && typeof parsed.data === "object" && !Array.isArray(parsed.data)) {
      // Aquí irían las migraciones si SCHEMA sube (parsed.schema < SCHEMA).
      return { schema: SCHEMA, data: parsed.data as Record<string, unknown> };
    }
  } catch {
    // JSON corrupto o sin acceso: se parte de cero (no se pisa hasta que haya una escritura).
  }
  return emptyRoot();
}

function getRoot(): Root {
  if (!root) root = readRoot();
  return root;
}

function persist(): boolean {
  if (memoryOnly) return false;
  try {
    window.localStorage.setItem(ROOT_KEY, JSON.stringify(getRoot()));
    return true;
  } catch {
    memoryOnly = true; // sin espacio o bloqueado
    return false;
  }
}

function notify(key?: string) {
  if (key) listeners.get(key)?.forEach((fn) => fn());
  else listeners.forEach((set) => set.forEach((fn) => fn()));
}

export function getValue<T>(key: string, fallback: T): T {
  const v = getRoot().data[key];
  return v === undefined ? fallback : (v as T);
}

export function setValue<T>(key: string, value: T): void {
  getRoot().data[key] = value;
  persist();
  notify(key);
}

/** Datos crudos (para exportar). */
export function snapshot(): Record<string, unknown> {
  return JSON.parse(JSON.stringify(getRoot().data));
}

/** Sustituye todo el estado (importación o borrado total). */
export function replaceAll(data: Record<string, unknown>): void {
  root = { schema: SCHEMA, data };
  persist();
  notify();
}

export function storageAvailable(): boolean {
  return !memoryOnly;
}

if (typeof window !== "undefined") {
  window.addEventListener("storage", (e) => {
    if (e.key === ROOT_KEY || e.key === null) {
      root = null;
      notify();
    }
  });
}

type Action<T> = T | ((prev: T) => T);

/** Estado persistente compartido. El tercer parámetro (fusión del canvas) ya no hace falta: solo hay una fuente. */
export function usePersistentCanvasState<T>(
  key: string,
  defaultValue: T,
  _merge?: unknown,
): [T, (action: Action<T>) => void] {
  const [, force] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    let set = listeners.get(key);
    if (!set) listeners.set(key, (set = new Set()));
    set.add(force as () => void);
    return () => {
      set!.delete(force as () => void);
    };
  }, [key]);
  const set = useCallback(
    (action: Action<T>) => {
      const prev = getValue<T>(key, defaultValue);
      const next = typeof action === "function" ? (action as (p: T) => T)(prev) : action;
      setValue(key, next);
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [key],
  );
  return [getValue<T>(key, defaultValue), set];
}
