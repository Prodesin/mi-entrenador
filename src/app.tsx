import {
  Button,
  Callout,
  ConfirmDialog,
  Grid,
  Image,
  Input,
  LineChart,
  Metrics,
  Page,
  Segmented,
  Select,
  Status,
  Steps,
  Table,
  Text,
  Toast,
  Toggle,
  toast,
  type ReactNode,
  useEffect,
  useGrokTheme,
  useMemo,
  usePersistentCanvasState,
  useRef,
  useState,
} from "./kit";
import { BackupPanel, LinksPanel, PrivacyPanel } from "./backup";

type RoutineId = "a" | "b" | "c";

type DayLog = {
  date: string;
  walkMin: number;
  strength: boolean;
  glucoseBefore: string;
  glucoseAfter: string;
  /** Ejercicios de fuerza realmente hechos ese día (con sustituciones). Opcional: los registros antiguos no lo tienen. */
  exercises?: DoneExercise[];
  walkKm?: number;
  kcalActive?: number;
  kcalTotal?: number;
  elevM?: number;
  pace?: string;
  hrAvg?: number;
};

type DoneExercise = { id: string; base?: string };

function fmtKm(n: number): string {
  return n.toFixed(2).replace(".", ",");
}

function walkSummary(log: DayLog): string {
  const parts: string[] = [];
  if (log.walkKm != null) parts.push(`${fmtKm(log.walkKm)} km`);
  if (log.kcalActive != null) parts.push(`${log.kcalActive} kcal`);
  if (log.pace) parts.push(`${log.pace} /km`);
  if (log.hrAvg != null) parts.push(`${log.hrAvg} lpm`);
  return parts.join(" · ");
}

type WeightEntry = {
  date: string;
  kg: number;
};

type TimerStep = {
  kind: "warmup" | "work" | "rest" | "cooldown";
  title: string;
  detail: string;
  seconds: number;
  round?: number;
  rounds?: number;
  nextLabel: string;
  exerciseId?: ExerciseId;
  hud?: { series: number; reps: number; repLabel: string };
};

type ExerciseId =
  | "press-banca"
  | "press-inclinado"
  | "remo"
  | "aperturas"
  | "fondos"
  | "sentadilla"
  | "step-up"
  | "hip-thrust"
  | "curl"
  | "press-militar"
  | "plancha"
  | "press-suelo"
  | "flexiones-inclinadas"
  | "aperturas-suelo"
  | "aperturas-inclinadas"
  | "remo-dos-manos"
  | "remo-pecho-apoyado"
  | "extension-triceps"
  | "patada-triceps"
  | "goblet"
  | "zancada-estatica"
  | "sentadilla-bulgara"
  | "zancada-atras"
  | "puente-gluteos"
  | "puente-una-pierna"
  | "curl-martillo"
  | "curl-concentrado"
  | "press-arnold"
  | "elevaciones-laterales"
  | "plancha-suelo"
  | "plancha-lateral"
  | "bird-dog";

type BenchExercise = {
  id: ExerciseId;
  title: string;
  equipment: string;
  muscles: string;
  reps: string;
  start: string;
  steps: string[];
  breath: string;
  mistakes: string[];
};

const HEIGHT_M = 1.8;
const START_DATE = "2026-11-01";
const START_KG = 92.7;
const INITIAL_WEIGHTS: WeightEntry[] = [{ date: START_DATE, kg: START_KG }];
const MONTHS = [
  "ene",
  "feb",
  "mar",
  "abr",
  "may",
  "jun",
  "jul",
  "ago",
  "sept",
  "oct",
  "nov",
  "dic",
];
const WEEKDAYS = ["L", "M", "X", "J", "V", "S", "D"];

const REGISTROS: DayLog[] = [
  {
    date: "2026-11-16",
    walkMin: 30,
    strength: true,
    glucoseBefore: "",
    glucoseAfter: "",
  },
  {
    date: "2026-11-17",
    walkMin: 30,
    strength: true,
    glucoseBefore: "",
    glucoseAfter: "",
  },
  {
    date: "2026-11-22",
    walkMin: 36,
    strength: false,
    glucoseBefore: "",
    glucoseAfter: "",
    walkKm: 3.98,
    kcalActive: 318,
    kcalTotal: 388,
    elevM: 70,
    pace: "8:56",
    hrAvg: 136,
  },
  {
    date: "2026-11-23",
    walkMin: 35,
    strength: true,
    glucoseBefore: "",
    glucoseAfter: "",
    walkKm: 4.01,
    kcalActive: 318,
    kcalTotal: 387,
    elevM: 69,
    pace: "8:49",
    hrAvg: 140,
  },
];

const PESOS: WeightEntry[] = [
  { date: "2026-11-16", kg: 93.3 },
  { date: "2026-11-17", kg: 93.3 },
];

const BASE_EXERCISES: BenchExercise[] = [
  {
    id: "press-banca",
    title: "Press de banca con mancuernas",
    equipment: "Banco plano y mancuernas de 5 kg",
    muscles: "Pecho, hombros y tríceps",
    reps: "8 a 10 repeticiones lentas, o 40 s con buena forma",
    start:
      "Acuéstate en el banco con los pies apoyados. Escápulas juntas, lumbar con una curva natural. Mancuernas a la altura del pecho, palmas mirando hacia delante o ligeramente hacia dentro.",
    steps: [
      "Empuja las mancuernas hacia arriba hasta casi estirar los brazos, sin bloquear los codos de golpe.",
      "Baja en 2 o 3 segundos hasta que los codos queden un poco por debajo de los hombros.",
      "Las muñecas se quedan firmes, en línea con el antebrazo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Arquear la espalda en exceso o levantar los pies.",
      "Bajar las mancuernas hacia la cara o rebotar en el pecho.",
      "Subir muy rápido y perder el control con 5 kg.",
    ],
  },
  {
    id: "press-inclinado",
    title: "Press inclinado con mancuernas",
    equipment: "Banco inclinado (30–45°) y mancuernas de 5 kg",
    muscles: "Pecho superior y hombros",
    reps: "8 a 10 repeticiones lentas, o 40 s",
    start:
      "Inclina el respaldo unos 30 a 45 grados. Espalda apoyada, pies en el suelo. Mancuernas a los lados del pecho alto, codos un poco por debajo de los hombros.",
    steps: [
      "Empuja hacia arriba y ligeramente hacia atrás, siguiendo la línea del pecho.",
      "No juntes las mancuernas chocando arriba; deja un pequeño espacio.",
      "Baja con control hasta la altura del pecho, no hasta los hombros atrasados.",
    ],
    breath: "Expulsa el aire al empujar y tómalo al bajar.",
    mistakes: [
      "Inclinar el banco demasiado (casi sentado) y cargar solo el hombro.",
      "Abrir los codos a 90° y forzar la articulación.",
      "Despegar la espalda del respaldo.",
    ],
  },
  {
    id: "remo",
    title: "Remo a una mano en el banco",
    equipment: "Banco plano y una mancuerna de 5 kg",
    muscles: "Espalda, hombro posterior y brazo",
    reps: "8 a 10 por lado, o 20 s a cada lado",
    start:
      "Apoya una rodilla y la mano del mismo lado en el banco. La otra pierna está firme en el suelo. Espalda casi paralela al suelo, cuello largo. La mancuerna cuelga con el brazo relajado.",
    steps: [
      "Lleva el codo hacia la cadera, pegado al cuerpo, como si metieras el codo en el bolsillo.",
      "Aprieta el omóplato arriba, sin girar el tronco.",
      "Baja la mancuerna despacio hasta la posición inicial y cambia de lado a la mitad del tiempo.",
    ],
    breath: "Expulsa el aire al tirar y tómalo al bajar.",
    mistakes: [
      "Redondear la espalda o encoger el cuello.",
      "Tirar con un vaivén del tronco en vez de con la espalda.",
      "Abrir el codo hacia fuera, lejos del cuerpo.",
    ],
  },
  {
    id: "aperturas",
    title: "Aperturas (flyes) con mancuernas",
    equipment: "Banco plano y mancuernas de 5 kg",
    muscles: "Pecho",
    reps: "8 a 10 repeticiones muy controladas, o 40 s",
    start:
      "Acuéstate en el banco, pies apoyados. Brazos casi estirados sobre el pecho, con una flexión suave de codos. Palmas mirándose.",
    steps: [
      "Abre los brazos en arco, como si abrazaras un barril, hasta notar el pecho (no hasta el suelo).",
      "Los codos se mantienen ligeramente flexionados todo el tiempo.",
      "Cierra el arco y vuelve a juntar las mancuernas arriba, sin chocarlas.",
    ],
    breath: "Toma aire al abrir y expúlsalo al cerrar.",
    mistakes: [
      "Estirar los codos del todo: carga la articulación, no el pecho.",
      "Bajar demasiado rápido o por debajo de la línea del banco.",
      "Doblar y estirar los brazos como en un press.",
    ],
  },
  {
    id: "fondos",
    title: "Fondos de tríceps en el banco",
    equipment: "Solo banco",
    muscles: "Tríceps y hombros",
    reps: "6 a 10 repeticiones, o 40 s, sin bajar en exceso",
    start:
      "Siéntate en el borde del banco, manos al lado de las caderas, dedos hacia delante o ligeramente hacia fuera. Estira las piernas o déjalas semiflexionadas. Despega el cuerpo del banco y quédate con los brazos casi estirados.",
    steps: [
      "Baja doblando los codos hacia atrás, pegados al cuerpo, hasta unos 90 grados.",
      "Los hombros no se encogen hacia las orejas.",
      "Empuja con las palmas y vuelve a subir sin bloquear los codos de golpe.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Bajar más de 90 grados si molesta el hombro.",
      "Separar los codos hacia fuera.",
      "Encoger el cuello o dejar caer la cabeza hacia delante.",
    ],
  },
  {
    id: "sentadilla",
    title: "Sentadilla al banco (box squat)",
    equipment: "Banco y, si quieres, mancuernas de 5 kg",
    muscles: "Piernas y glúteos",
    reps: "8 a 10 repeticiones, o 40 s",
    start:
      "Ponte de pie, a un paso del banco, pies a la anchura de las caderas. Si usas mancuernas, llévalas a los lados, brazos relajados. Pecho alto, mirada al frente.",
    steps: [
      "Empuja las caderas atrás y baja como si te fueras a sentar.",
      "Toca el banco con la cadera, sin dejarte caer ni rebotar.",
      "Levántate empujando el suelo con los talones, rodillas alineadas con las puntas de los pies.",
    ],
    breath: "Toma aire al bajar y expúlsalo al levantarte.",
    mistakes: [
      "Dejar que las rodillas se vayan hacia dentro.",
      "Sentarte de golpe y perder la tensión.",
      "Levantar los talones o encorvar la espalda.",
    ],
  },
  {
    id: "step-up",
    title: "Step-up al banco",
    equipment: "Banco estable y, si quieres, mancuernas de 5 kg",
    muscles: "Piernas y glúteos",
    reps: "6 a 8 por pierna, o 20 s a cada lado",
    start:
      "Coloca todo el pie de trabajo sobre el banco. El banco tiene que estar firme, sin ruedas. El otro pie queda en el suelo. Tronco erguido.",
    steps: [
      "Sube empujando con el pie de arriba, no impulsándote con el de abajo.",
      "Extiende la cadera arriba, sin trabar la rodilla de golpe.",
      "Baja despacio y cambia de pierna a la mitad del tiempo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Poner solo la punta del pie en el banco.",
      "Balancear el cuerpo o empujar con la pierna de abajo.",
      "Usar un banco inestable o demasiado alto si te cuesta el equilibrio.",
    ],
  },
  {
    id: "hip-thrust",
    title: "Hip thrust en el banco",
    equipment: "Banco. La mancuerna de 5 kg es opcional, sobre las caderas",
    muscles: "Glúteos e isquiotibiales",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "Siéntate en el suelo, con la parte alta de la espalda apoyada en el borde del banco. Pies firmes, a la anchura de las caderas, rodillas flexionadas. Barbilla ligeramente metida.",
    steps: [
      "Empuja las caderas hacia arriba hasta alinear hombros, cadera y rodillas.",
      "Aprieta los glúteos arriba un segundo, sin arquear la lumbar.",
      "Baja con control, sin dejar caer el cuerpo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Mirar al techo y romper el cuello.",
      "Empujar con la lumbar en vez de con los glúteos.",
      "Pies demasiado lejos o demasiado cerca del banco.",
    ],
  },
  {
    id: "curl",
    title: "Curl de bíceps sentado",
    equipment: "Banco y mancuernas de 5 kg",
    muscles: "Bíceps",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "Siéntate en el banco, espalda erguida, pies apoyados. Mancuernas a los lados, palmas hacia delante, codos pegados al tronco.",
    steps: [
      "Sube las mancuernas hacia los hombros sin mover los codos de sitio.",
      "No balancees la espalda ni los hombros.",
      "Baja en 2 o 3 segundos hasta estirar casi del todo, sin bloquear.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Lanzar el tronco hacia atrás para ayudar.",
      "Abrir los codos o adelantarlos.",
      "Subir rápido y dejar caer el peso.",
    ],
  },
  {
    id: "press-militar",
    title: "Press militar sentado",
    equipment: "Banco y mancuernas de 5 kg",
    muscles: "Hombros y tríceps",
    reps: "8 a 10 repeticiones, o 40 s",
    start:
      "Siéntate con la espalda apoyada si el banco tiene respaldo, o bien erguido. Mancuernas a la altura de los hombros, codos un poco por delante del cuerpo, no atrás del todo.",
    steps: [
      "Empuja las mancuernas hacia arriba hasta casi estirar los brazos.",
      "No choques las mancuernas arriba.",
      "Baja con control hasta la altura de las orejas o los hombros.",
    ],
    breath: "Expulsa el aire al empujar y tómalo al bajar.",
    mistakes: [
      "Arquear la lumbar para ayudar.",
      "Llevar los codos muy atrás, en línea con la espalda.",
      "Encoger el cuello o subir los hombros hacia las orejas.",
    ],
  },
  {
    id: "plancha",
    title: "Plancha inclinada en el banco",
    equipment: "Solo banco",
    muscles: "Core, hombros y brazos",
    reps: "20 a 40 s manteniendo la línea, o el tiempo del temporizador",
    start:
      "Pon las manos en el banco, a la anchura de los hombros. Estira las piernas atrás, de puntillas. El cuerpo forma una línea desde la cabeza hasta los talones.",
    steps: [
      "Aprieta abdomen y glúteos para que la cadera no se hunda ni se levante.",
      "Empuja el banco con las palmas y mantén los hombros lejos de las orejas.",
      "Respira de forma continua; si te cansas, baja de rodillas un momento y vuelve.",
    ],
    breath: "Respira con calma, sin aguantar el aire.",
    mistakes: [
      "Dejar caer la cadera o poner el culo muy alto.",
      "Encoger la cabeza entre los hombros.",
      "Bloquear los codos de forma rígida y tensa.",
    ],
  },
];

/* Alternativas: mismo músculo y mismo tipo de movimiento que el ejercicio del plan, con el material de Jorge
 * (mancuernas de 5 kg, banco o peso corporal). Aún no tienen animación propia: se muestra una cartela. */
const EXTRA_EXERCISES: BenchExercise[] = [
  {
    id: "press-suelo",
    title: "Press en el suelo con mancuernas",
    equipment: "Mancuernas de 5 kg y el suelo (sin banco)",
    muscles: "Pecho, hombros y tríceps",
    reps: "8 a 10 repeticiones lentas, o 40 s con buena forma",
    start:
      "Túmbate en el suelo boca arriba, rodillas flexionadas y pies apoyados. Mancuernas sobre el pecho, codos doblados y apoyados en el suelo.",
    steps: [
      "Empuja las mancuernas hacia el techo hasta casi estirar los brazos.",
      "Baja despacio, en 2 o 3 segundos, hasta que los codos rocen el suelo, sin dejarlos caer.",
      "Las muñecas se quedan firmes, en línea con el antebrazo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Rebotar con los codos en el suelo.",
      "Arquear la espalda o despegar los pies.",
      "Abrir demasiado los codos, en cruz.",
    ],
  },
  {
    id: "flexiones-inclinadas",
    title: "Flexiones con las manos en el banco",
    equipment: "Solo banco, con tu peso corporal",
    muscles: "Pecho, hombros y tríceps",
    reps: "6 a 10 repeticiones, o 30 s sin perder la línea",
    start:
      "Apoya las manos en el borde del banco, algo más anchas que los hombros. Estira las piernas atrás, de puntillas. Cuerpo recto de la cabeza a los talones. El banco tiene que estar firme.",
    steps: [
      "Baja el pecho hacia el banco doblando los codos, a unos 45° del cuerpo.",
      "Empuja con las palmas hasta estirar los brazos, sin bloquear los codos de golpe.",
      "Aprieta abdomen y glúteos para que la cadera no se hunda.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Dejar caer la cadera o subir el culo.",
      "Abrir los codos en cruz.",
      "Hacer medio recorrido y encoger el cuello.",
    ],
  },
  {
    id: "aperturas-suelo",
    title: "Aperturas en el suelo",
    equipment: "Mancuernas de 5 kg y el suelo (sin banco)",
    muscles: "Pecho",
    reps: "8 a 10 repeticiones muy controladas, o 40 s",
    start:
      "Túmbate en el suelo boca arriba, rodillas flexionadas y pies apoyados. Brazos casi estirados sobre el pecho, con una flexión suave de codos. Palmas mirándose.",
    steps: [
      "Abre los brazos en arco hasta que los codos rocen el suelo.",
      "Cierra el arco y junta las mancuernas arriba, sin chocarlas.",
      "Los codos se mantienen ligeramente flexionados todo el tiempo.",
    ],
    breath: "Toma aire al abrir y expúlsalo al cerrar.",
    mistakes: [
      "Estirar los codos del todo.",
      "Dejar caer los brazos contra el suelo.",
      "Doblar y estirar los brazos como en un press.",
    ],
  },
  {
    id: "aperturas-inclinadas",
    title: "Aperturas en banco inclinado",
    equipment: "Banco inclinado (30–45°) y mancuernas de 5 kg",
    muscles: "Pecho superior",
    reps: "8 a 10 repeticiones muy controladas, o 40 s",
    start:
      "Inclina el respaldo unos 30 grados. Espalda apoyada y pies en el suelo. Brazos casi estirados sobre el pecho, con una flexión suave de codos. Palmas mirándose.",
    steps: [
      "Abre los brazos en arco hasta notar el pecho, sin pasar la línea del banco.",
      "Cierra el arco y junta las mancuernas arriba, sin chocarlas.",
      "Los codos se mantienen ligeramente flexionados todo el tiempo.",
    ],
    breath: "Toma aire al abrir y expúlsalo al cerrar.",
    mistakes: [
      "Inclinar el banco demasiado y cargar el hombro.",
      "Estirar los codos del todo.",
      "Bajar rápido y sin control.",
    ],
  },
  {
    id: "remo-dos-manos",
    title: "Remo con las dos mancuernas",
    equipment: "Mancuernas de 5 kg (el banco no hace falta)",
    muscles: "Espalda, hombro posterior y brazo",
    reps: "8 a 10 repeticiones, o 40 s",
    start:
      "De pie, pies a la anchura de las caderas y rodillas algo flexionadas. Inclina el tronco hacia delante con la espalda recta. Mancuernas colgando bajo los hombros.",
    steps: [
      "Lleva los codos hacia las caderas, pegados al cuerpo, y aprieta los omóplatos.",
      "Baja las mancuernas despacio hasta estirar los brazos, sin redondear la espalda.",
      "El tronco se queda quieto durante toda la serie.",
    ],
    breath: "Expulsa el aire al tirar y tómalo al bajar.",
    mistakes: [
      "Redondear la espalda o encoger el cuello.",
      "Impulsarte con el tronco.",
      "Abrir los codos lejos del cuerpo.",
    ],
  },
  {
    id: "remo-pecho-apoyado",
    title: "Remo con el pecho apoyado en el banco",
    equipment: "Banco inclinado (30–45°) y mancuernas de 5 kg",
    muscles: "Espalda y hombro posterior",
    reps: "8 a 10 repeticiones, o 40 s",
    start:
      "Ajusta el banco a unos 30-45 grados y apoya el pecho en el respaldo, con la cabeza por encima del borde. Pies firmes en el suelo. Mancuernas colgando bajo los hombros.",
    steps: [
      "Tira de las mancuernas hacia las caderas, con los codos pegados al cuerpo.",
      "Aprieta los omóplatos arriba y baja despacio hasta estirar los brazos.",
      "El pecho no se despega del respaldo.",
    ],
    breath: "Expulsa el aire al tirar y tómalo al bajar.",
    mistakes: [
      "Despegar el pecho del respaldo.",
      "Encoger los hombros hacia las orejas.",
      "Tirar con impulso en vez de con la espalda.",
    ],
  },
  {
    id: "extension-triceps",
    title: "Extensión de tríceps por encima de la cabeza",
    equipment: "Una mancuerna de 5 kg y banco (o de pie)",
    muscles: "Tríceps",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "Siéntate erguido en el banco, o ponte de pie. Sujeta una mancuerna con las dos manos por un extremo y súbela sobre la cabeza, con los brazos casi estirados.",
    steps: [
      "Dobla los codos y baja la mancuerna por detrás de la cabeza, sin mover los brazos.",
      "Estira los codos para volver arriba, sin bloquearlos de golpe.",
      "Los codos apuntan al techo, sin abrirse a los lados.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Abrir los codos hacia fuera.",
      "Arquear la lumbar para ayudarte.",
      "Bajar tan rápido que la mancuerna tire de los hombros.",
    ],
  },
  {
    id: "patada-triceps",
    title: "Patada de tríceps con apoyo en el banco",
    equipment: "Banco y una mancuerna de 5 kg",
    muscles: "Tríceps",
    reps: "8 a 12 por lado, o 20 s a cada lado",
    start:
      "Apoya una rodilla y la mano del mismo lado en el banco. Espalda casi paralela al suelo. Con la otra mano, sujeta la mancuerna con el codo doblado y pegado al costado.",
    steps: [
      "Estira el brazo hacia atrás hasta dejarlo en línea con la espalda.",
      "Vuelve despacio, sin mover el codo de sitio.",
      "Cambia de lado a la mitad del tiempo.",
    ],
    breath: "Expulsa el aire al estirar y tómalo al volver.",
    mistakes: [
      "Balancear el brazo en vez de mover solo el codo.",
      "Redondear la espalda.",
      "Dejar caer el codo hacia abajo.",
    ],
  },
  {
    id: "goblet",
    title: "Sentadilla goblet con mancuerna",
    equipment: "Una mancuerna de 5 kg",
    muscles: "Piernas y glúteos",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "Sujeta una mancuerna con las dos manos, pegada al pecho. Pies algo más anchos que las caderas, puntas ligeramente abiertas. Pecho alto, mirada al frente.",
    steps: [
      "Empuja las caderas atrás y baja doblando las rodillas, con el pecho alto.",
      "Baja hasta donde llegues con la espalda recta, sin dolor.",
      "Sube empujando el suelo con los talones, con las rodillas alineadas con las puntas de los pies.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Dejar que las rodillas se vayan hacia dentro.",
      "Levantar los talones o encorvar la espalda.",
      "Dejar que la mancuerna se separe del pecho.",
    ],
  },
  {
    id: "zancada-estatica",
    title: "Sentadilla split (zancada estática)",
    equipment: "Peso corporal. Mancuernas de 5 kg si quieres",
    muscles: "Piernas y glúteos",
    reps: "6 a 8 por pierna, o 20 s a cada lado",
    start:
      "Da un paso largo hacia delante y deja el pie de atrás con el talón levantado. Pies a la anchura de las caderas, no en una cuerda floja. Tronco erguido. Apóyate en el banco si te falta equilibrio.",
    steps: [
      "Baja en vertical, doblando las dos rodillas, hasta que la de atrás casi roce el suelo.",
      "Sube empujando con el pie de delante, sin mover los pies de sitio.",
      "Cambia de pierna a la mitad del tiempo.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Dar un paso demasiado corto y cargar la rodilla.",
      "Inclinar el tronco hacia delante.",
      "Dejar que la rodilla de delante se vaya hacia dentro.",
    ],
  },
  {
    id: "sentadilla-bulgara",
    title: "Sentadilla búlgara con el pie en el banco",
    equipment: "Banco estable. Mancuernas de 5 kg si quieres",
    muscles: "Piernas y glúteos",
    reps: "6 a 8 por pierna, o 20 s a cada lado",
    start:
      "De espaldas al banco, a un paso largo. Apoya el empeine del pie de atrás en el banco. El pie de delante firme en el suelo. Tronco erguido. El banco tiene que estar firme, sin ruedas.",
    steps: [
      "Baja doblando la pierna de delante, con el tronco erguido.",
      "Sube empujando el suelo con el pie de delante, sin impulsarte con el de atrás.",
      "Cambia de pierna a la mitad del tiempo.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Poner el pie de delante demasiado cerca del banco.",
      "Dejar que la rodilla de delante se vaya hacia dentro.",
      "Usar un banco inestable.",
    ],
  },
  {
    id: "zancada-atras",
    title: "Zancada hacia atrás",
    equipment: "Peso corporal. Mancuernas de 5 kg si quieres",
    muscles: "Piernas y glúteos",
    reps: "6 a 8 por pierna, o 20 s a cada lado",
    start:
      "De pie, pies a la anchura de las caderas, tronco erguido. Apóyate en el banco con una mano si te falta equilibrio.",
    steps: [
      "Da un paso largo hacia atrás y baja hasta que la rodilla de atrás casi roce el suelo.",
      "Sube empujando con el pie de delante y vuelve a la posición de partida.",
      "Cambia de pierna a la mitad del tiempo.",
    ],
    breath: "Toma aire al bajar y expúlsalo al subir.",
    mistakes: [
      "Dar un paso corto y cargar la rodilla de delante.",
      "Inclinar el tronco hacia delante.",
      "Perder el equilibrio por ir demasiado rápido.",
    ],
  },
  {
    id: "puente-gluteos",
    title: "Puente de glúteos en el suelo",
    equipment: "Peso corporal. Una mancuerna de 5 kg sobre las caderas si quieres",
    muscles: "Glúteos e isquiotibiales",
    reps: "10 a 15 repeticiones, o 40 s",
    start:
      "Túmbate boca arriba con las rodillas flexionadas y los pies en el suelo, a la anchura de las caderas. Brazos a los lados.",
    steps: [
      "Empuja las caderas hacia arriba hasta alinear hombros, cadera y rodillas.",
      "Aprieta los glúteos arriba un segundo, sin arquear la lumbar.",
      "Baja con control, sin dejar caer el cuerpo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Empujar con la lumbar en vez de con los glúteos.",
      "Pies demasiado lejos o demasiado cerca de los glúteos.",
      "Subir tanto que se arquee la espalda.",
    ],
  },
  {
    id: "puente-una-pierna",
    title: "Puente de glúteos a una pierna",
    equipment: "Solo peso corporal, en el suelo",
    muscles: "Glúteos e isquiotibiales",
    reps: "6 a 10 por pierna, o 20 s a cada lado",
    start:
      "Túmbate boca arriba con las rodillas flexionadas y los pies en el suelo. Estira una pierna hacia el techo, o déjala doblada y en el aire.",
    steps: [
      "Empuja con el pie apoyado hasta subir la cadera, con la pelvis recta.",
      "Aprieta el glúteo arriba y baja con control.",
      "Cambia de pierna a la mitad del tiempo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Girar o dejar caer la cadera hacia un lado.",
      "Empujar con la lumbar.",
      "Bajar de golpe.",
    ],
  },
  {
    id: "curl-martillo",
    title: "Curl martillo sentado",
    equipment: "Banco y mancuernas de 5 kg",
    muscles: "Bíceps y antebrazo",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "Siéntate en el banco, espalda erguida y pies apoyados. Mancuernas a los lados, con las palmas mirando hacia el cuerpo y los codos pegados al tronco.",
    steps: [
      "Sube las mancuernas hacia los hombros, con las palmas hacia dentro y sin mover los codos.",
      "No balancees la espalda ni los hombros.",
      "Baja en 2 o 3 segundos hasta estirar casi del todo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Lanzar el tronco hacia atrás para ayudar.",
      "Girar las muñecas durante el movimiento.",
      "Subir rápido y dejar caer el peso.",
    ],
  },
  {
    id: "curl-concentrado",
    title: "Curl concentrado sentado",
    equipment: "Banco y una mancuerna de 5 kg",
    muscles: "Bíceps",
    reps: "8 a 12 por lado, o 20 s a cada lado",
    start:
      "Siéntate en el borde del banco con las piernas abiertas. Apoya el codo en la cara interna del muslo, con la mancuerna colgando entre las piernas.",
    steps: [
      "Sube la mancuerna hacia el hombro, con el codo apoyado en el muslo.",
      "Baja en 2 o 3 segundos hasta estirar casi del todo.",
      "Cambia de brazo a la mitad del tiempo.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Despegar el codo del muslo.",
      "Encorvar la espalda.",
      "Subir con impulso en vez de con el bíceps.",
    ],
  },
  {
    id: "press-arnold",
    title: "Press Arnold sentado",
    equipment: "Banco y mancuernas de 5 kg",
    muscles: "Hombros y tríceps",
    reps: "8 a 10 repeticiones, o 40 s",
    start:
      "Siéntate con la espalda apoyada. Mancuernas delante del pecho, a la altura de la barbilla, con las palmas mirándote y los codos doblados.",
    steps: [
      "Sube las mancuernas girando las palmas hacia delante, hasta casi estirar los brazos.",
      "Baja despacio girando las palmas de nuevo hacia ti.",
      "No choques las mancuernas arriba ni arquees la lumbar.",
    ],
    breath: "Expulsa el aire al empujar y tómalo al bajar.",
    mistakes: [
      "Arquear la lumbar para ayudar.",
      "Girar rápido y perder el control.",
      "Subir los hombros hacia las orejas.",
    ],
  },
  {
    id: "elevaciones-laterales",
    title: "Elevaciones laterales",
    equipment: "Mancuernas de 5 kg, de pie o sentado en el banco",
    muscles: "Hombros",
    reps: "8 a 12 repeticiones, o 40 s",
    start:
      "De pie, o sentado en el banco con la espalda erguida. Mancuernas a los lados, codos ligeramente flexionados y palmas hacia el cuerpo.",
    steps: [
      "Sube los brazos hacia los lados hasta la altura de los hombros, no más.",
      "Baja despacio, en 2 o 3 segundos, sin dejar caer las mancuernas.",
      "Los hombros se quedan lejos de las orejas.",
    ],
    breath: "Expulsa el aire al subir y tómalo al bajar.",
    mistakes: [
      "Subir las mancuernas por encima de los hombros.",
      "Balancear el tronco para ayudarte.",
      "Encoger el cuello.",
    ],
  },
  {
    id: "plancha-suelo",
    title: "Plancha en el suelo",
    equipment: "Solo peso corporal, en el suelo",
    muscles: "Core, hombros y brazos",
    reps: "20 a 40 s manteniendo la línea, o el tiempo del temporizador",
    start:
      "Apoya antebrazos y puntillas en el suelo, con los codos justo bajo los hombros. El cuerpo forma una línea desde la cabeza hasta los talones.",
    steps: [
      "Aprieta abdomen y glúteos para que la cadera no se hunda ni se levante.",
      "Mira al suelo, con el cuello largo y los hombros lejos de las orejas.",
      "Respira de forma continua; si te cansas, baja las rodillas un momento y vuelve.",
    ],
    breath: "Respira con calma, sin aguantar el aire.",
    mistakes: [
      "Dejar caer la cadera o poner el culo muy alto.",
      "Encoger la cabeza entre los hombros.",
      "Aguantar la respiración.",
    ],
  },
  {
    id: "plancha-lateral",
    title: "Plancha lateral",
    equipment: "Solo peso corporal, en el suelo",
    muscles: "Core y oblicuos",
    reps: "15 a 30 s por lado, o el tiempo del temporizador",
    start:
      "Échate de lado, con el codo bajo el hombro y los pies apilados (o uno delante del otro). Levanta la cadera del suelo.",
    steps: [
      "Sube la cadera hasta formar una línea recta de la cabeza a los pies.",
      "Mantén el abdomen firme y el hombro lejos de la oreja.",
      "Cambia de lado a la mitad del tiempo. Si cuesta, apoya la rodilla de abajo.",
    ],
    breath: "Respira con calma, sin aguantar el aire.",
    mistakes: [
      "Dejar caer la cadera hacia el suelo.",
      "Girar el pecho hacia delante o hacia atrás.",
      "Encoger el hombro hacia la oreja.",
    ],
  },
  {
    id: "bird-dog",
    title: "Bird dog (cuadrupedia con brazo y pierna)",
    equipment: "Solo peso corporal, en el suelo",
    muscles: "Core, espalda baja y glúteos",
    reps: "Mantén 15 a 30 s por lado, o el tiempo del temporizador",
    start:
      "A cuatro patas, manos bajo los hombros y rodillas bajo las caderas. Espalda recta, mirada al suelo.",
    steps: [
      "Estira a la vez un brazo hacia delante y la pierna contraria hacia atrás, hasta quedar en línea con la espalda.",
      "Mantén la posición sin girar la cadera.",
      "Vuelve despacio y cambia de lado a la mitad del tiempo.",
    ],
    breath: "Respira con calma, sin aguantar el aire.",
    mistakes: [
      "Arquear la lumbar o girar la cadera.",
      "Levantar la pierna más alto que la espalda.",
      "Moverte con impulso.",
    ],
  },
];

/** Alternativas equivalentes por ejercicio del plan (2 a 4). */
const ALTERNATIVES: Partial<Record<ExerciseId, ExerciseId[]>> = {
  "press-banca": ["press-suelo", "flexiones-inclinadas", "press-inclinado"],
  "press-inclinado": ["press-banca", "press-suelo", "flexiones-inclinadas"],
  "aperturas": ["aperturas-suelo", "aperturas-inclinadas"],
  "remo": ["remo-dos-manos", "remo-pecho-apoyado"],
  "fondos": ["extension-triceps", "patada-triceps"],
  "sentadilla": ["goblet", "zancada-estatica", "sentadilla-bulgara", "step-up"],
  "step-up": ["zancada-estatica", "sentadilla-bulgara", "zancada-atras"],
  "hip-thrust": ["puente-gluteos", "puente-una-pierna"],
  "curl": ["curl-martillo", "curl-concentrado"],
  "press-militar": ["press-arnold", "elevaciones-laterales"],
  "plancha": ["plancha-suelo", "plancha-lateral", "bird-dog"],
};

const EXERCISES: BenchExercise[] = [...BASE_EXERCISES, ...EXTRA_EXERCISES];

const ROUTINES: {
  id: RoutineId;
  label: string;
  subtitle: string;
  exerciseIds: ExerciseId[];
}[] = [
  {
    id: "a",
    label: "Día A",
    subtitle: "Pecho, hombros y tríceps",
    exerciseIds: [
      "press-banca",
      "press-inclinado",
      "aperturas",
      "fondos",
      "press-militar",
    ],
  },
  {
    id: "b",
    label: "Día B",
    subtitle: "Piernas, espalda y core",
    exerciseIds: ["sentadilla", "remo", "hip-thrust", "curl", "plancha"],
  },
  {
    id: "c",
    label: "Completo",
    subtitle: "Un poco de todo el cuerpo",
    exerciseIds: ["sentadilla", "press-banca", "remo", "hip-thrust", "fondos"],
  },
];

function todayISO(): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Madrid",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function isISODate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

function addDays(iso: string, days: number): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day + days));
  return date.toISOString().slice(0, 10);
}

function mondayOf(iso: string): string {
  const [year, month, day] = iso.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  const weekday = date.getUTCDay();
  const offset = weekday === 0 ? -6 : 1 - weekday;
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

function formatDay(iso: string): string {
  const [, month, day] = iso.split("-");
  return `${Number(day)} ${MONTHS[Number(month) - 1]}`;
}

function formatDayYear(iso: string): string {
  return `${formatDay(iso)} ${iso.slice(0, 4)}`;
}

function formatKg(kg: number): string {
  return `${kg.toFixed(1).replace(".", ",")} kg`;
}

function formatImc(kg: number): string {
  return (kg / (HEIGHT_M * HEIGHT_M)).toFixed(1).replace(".", ",");
}

function parseDecimal(value: string): number | null {
  const text = value.trim().replace(",", ".");
  if (!text) return null;
  const n = Number(text);
  return Number.isFinite(n) ? n : null;
}

function formatTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const minutes = Math.floor(safe / 60);
  return `${minutes}:${String(safe % 60).padStart(2, "0")}`;
}

function markColor(index: number, theme: ReturnType<typeof useGrokTheme>): string {
  const hues = theme.dataviz.categorical;
  if (index < hues.length) return hues[index] ?? theme.dataviz.other;
  if (index === hues.length) return theme.dataviz.other;
  if (index === hues.length + 1) return theme.dataviz.blue5;
  return theme.dataviz.sequential[theme.dataviz.sequential.length - 1] ?? theme.dataviz.other;
}

function exerciseById(id: ExerciseId): BenchExercise {
  return EXERCISES.find((item) => item.id === id) ?? EXERCISES[0];
}

function buildRoutineSteps(exerciseIds: ExerciseId[]): TimerStep[] {
  const list = exerciseIds.map((id) => exerciseById(id));
  const steps: TimerStep[] = [
    {
      kind: "warmup",
      title: "Calentamiento",
      detail: "Marcha en el sitio, círculos de brazos y mueve hombros y caderas.",
      seconds: 60,
      nextLabel: list[0].title,
    },
  ];
  for (let round = 1; round <= 2; round += 1) {
    for (let i = 0; i < list.length; i += 1) {
      const isLast = round === 2 && i === list.length - 1;
      const nextEx = i === list.length - 1 ? list[0].title : list[i + 1].title;
      steps.push({
        kind: "work",
        title: list[i].title,
        detail: list[i].breath,
        seconds: 40,
        round,
        nextLabel: isLast ? "Rutina terminada" : `Descanso · ${nextEx}`,
        exerciseId: list[i].id,
      });
      if (!isLast) {
        steps.push({
          kind: "rest",
          title: "Descanso",
          detail: `Siguiente: ${nextEx}`,
          seconds: 15,
          round,
          nextLabel: nextEx,
          exerciseId: i === list.length - 1 ? list[0].id : list[i + 1].id,
        });
      }
    }
  }
  return steps;
}

function mergeLogsWithEmbedded(stored: DayLog[], embedded: DayLog[]): DayLog[] {
  const map = new Map<string, DayLog>();
  for (const row of embedded) map.set(row.date, { ...row });
  for (const row of stored) {
    const prev = map.get(row.date);
    if (!prev) {
      map.set(row.date, row);
    } else {
      const defined = Object.fromEntries(
        Object.entries(row).filter(([, v]) => v !== undefined && v !== null && v !== ""),
      ) as Partial<DayLog>;
      map.set(row.date, {
        ...prev,
        ...defined,
        date: row.date,
        walkMin: Math.max(prev.walkMin, row.walkMin),
        strength: prev.strength || row.strength,
        glucoseBefore: row.glucoseBefore || prev.glucoseBefore,
        glucoseAfter: row.glucoseAfter || prev.glucoseAfter,
      });
    }
  }
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

function mergeWeightsWithEmbedded(
  stored: WeightEntry[],
  embedded: WeightEntry[],
): WeightEntry[] {
  const map = new Map<string, WeightEntry>();
  for (const row of embedded) map.set(row.date, { ...row });
  for (const row of stored) map.set(row.date, row);
  return [...map.values()].sort((a, b) => (a.date < b.date ? -1 : 1));
}

function upsertLog(
  logs: DayLog[],
  patch: Partial<DayLog> & { date: string },
): DayLog[] {
  const previous = logs.find((log) => log.date === patch.date);
  const next: DayLog = {
    ...(previous ?? {}),
    ...patch,
    date: patch.date,
    walkMin: patch.walkMin ?? previous?.walkMin ?? 0,
    strength: patch.strength ?? previous?.strength ?? false,
    glucoseBefore: patch.glucoseBefore ?? previous?.glucoseBefore ?? "",
    glucoseAfter: patch.glucoseAfter ?? previous?.glucoseAfter ?? "",
  };
  return [...logs.filter((log) => log.date !== patch.date), next].sort((a, b) =>
    a.date < b.date ? -1 : 1,
  );
}

function weekStats(logs: DayLog[], today: string) {
  const monday = mondayOf(today);
  const sunday = addDays(monday, 6);
  const week = logs.filter((log) => log.date >= monday && log.date <= sunday);
  return {
    monday,
    sunday,
    walks: week.filter((log) => log.walkMin > 0).length,
    strength: week.filter((log) => log.strength).length,
    minutes: week.reduce((sum, log) => sum + Math.max(0, log.walkMin), 0),
  };
}

function activityStreak(logs: DayLog[], today: string): number {
  const active = new Set(
    logs.filter((log) => log.walkMin > 0 || log.strength).map((log) => log.date),
  );
  let cursor = active.has(today) ? today : addDays(today, -1);
  if (!active.has(cursor)) return 0;
  let count = 0;
  while (active.has(cursor)) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

type SceneMeta = {
  series: number;
  reps: number;
  repLabel: string;
  group: string;
  gear: "MANCUERNAS" | "BANCO" | "SUELO" | "PESO CORPORAL";
  view: string;
};

const SCENES: Record<ExerciseId, SceneMeta> = {
  "press-banca": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying" },
  "press-inclinado": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying-incline" },
  "remo": { series: 2, reps: 10, repLabel: "REPS", group: "ESPALDA", gear: "MANCUERNAS", view: "row" },
  "aperturas": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying" },
  "fondos": { series: 2, reps: 8, repLabel: "REPS", group: "TRÍCEPS", gear: "BANCO", view: "dips" },
  "sentadilla": { series: 2, reps: 10, repLabel: "REPS", group: "PIERNAS", gear: "BANCO", view: "front" },
  "step-up": { series: 2, reps: 8, repLabel: "REPS", group: "PIERNAS", gear: "BANCO", view: "q3" },
  "hip-thrust": { series: 2, reps: 12, repLabel: "REPS", group: "GLÚTEOS", gear: "BANCO", view: "hip-thrust" },
  "curl": { series: 2, reps: 12, repLabel: "REPS", group: "BRAZOS", gear: "MANCUERNAS", view: "front" },
  "press-militar": { series: 2, reps: 10, repLabel: "REPS", group: "HOMBROS", gear: "MANCUERNAS", view: "q3" },
  "plancha": { series: 2, reps: 40, repLabel: "SEG", group: "CORE", gear: "BANCO", view: "plank" },
  "press-suelo": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying" },
  "flexiones-inclinadas": { series: 2, reps: 8, repLabel: "REPS", group: "PECHO", gear: "BANCO", view: "plank" },
  "aperturas-suelo": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying" },
  "aperturas-inclinadas": { series: 2, reps: 10, repLabel: "REPS", group: "PECHO", gear: "MANCUERNAS", view: "lying-incline" },
  "remo-dos-manos": { series: 2, reps: 10, repLabel: "REPS", group: "ESPALDA", gear: "MANCUERNAS", view: "row" },
  "remo-pecho-apoyado": { series: 2, reps: 10, repLabel: "REPS", group: "ESPALDA", gear: "MANCUERNAS", view: "row" },
  "extension-triceps": { series: 2, reps: 10, repLabel: "REPS", group: "TRÍCEPS", gear: "MANCUERNAS", view: "front" },
  "patada-triceps": { series: 2, reps: 10, repLabel: "REPS", group: "TRÍCEPS", gear: "MANCUERNAS", view: "row" },
  "goblet": { series: 2, reps: 10, repLabel: "REPS", group: "PIERNAS", gear: "MANCUERNAS", view: "front" },
  "zancada-estatica": { series: 2, reps: 8, repLabel: "REPS", group: "PIERNAS", gear: "PESO CORPORAL", view: "q3" },
  "sentadilla-bulgara": { series: 2, reps: 8, repLabel: "REPS", group: "PIERNAS", gear: "BANCO", view: "q3" },
  "zancada-atras": { series: 2, reps: 8, repLabel: "REPS", group: "PIERNAS", gear: "PESO CORPORAL", view: "q3" },
  "puente-gluteos": { series: 2, reps: 12, repLabel: "REPS", group: "GLÚTEOS", gear: "SUELO", view: "hip-thrust" },
  "puente-una-pierna": { series: 2, reps: 8, repLabel: "REPS", group: "GLÚTEOS", gear: "SUELO", view: "hip-thrust" },
  "curl-martillo": { series: 2, reps: 12, repLabel: "REPS", group: "BRAZOS", gear: "MANCUERNAS", view: "front" },
  "curl-concentrado": { series: 2, reps: 10, repLabel: "REPS", group: "BRAZOS", gear: "MANCUERNAS", view: "front" },
  "press-arnold": { series: 2, reps: 10, repLabel: "REPS", group: "HOMBROS", gear: "MANCUERNAS", view: "q3" },
  "elevaciones-laterales": { series: 2, reps: 10, repLabel: "REPS", group: "HOMBROS", gear: "MANCUERNAS", view: "front" },
  "plancha-suelo": { series: 2, reps: 40, repLabel: "SEG", group: "CORE", gear: "PESO CORPORAL", view: "plank" },
  "plancha-lateral": { series: 2, reps: 30, repLabel: "SEG", group: "CORE", gear: "PESO CORPORAL", view: "plank" },
  "bird-dog": { series: 2, reps: 30, repLabel: "SEG", group: "CORE", gear: "PESO CORPORAL", view: "plank" },
};

const pad2 = (n: number) => String(n).padStart(2, "0");

/** Un clip webp animado por ejercicio (assets/). `tools/check-clips.mjs` falla si falta alguno. */
const CLIPS: Record<ExerciseId, string> = {
  "press-banca": "asset:press-banca.webp",
  "press-inclinado": "asset:press-inclinado.webp",
  "remo": "asset:remo-una-mano.webp",
  "aperturas": "asset:aperturas.webp",
  "fondos": "asset:fondos-triceps.webp",
  "sentadilla": "asset:sentadilla-banco.webp",
  "step-up": "asset:step-up.webp",
  "hip-thrust": "asset:hip-thrust.webp",
  "curl": "asset:curl-sentado.webp",
  "press-militar": "asset:press-militar.webp",
  "plancha": "asset:plancha-inclinada.webp",
  "press-suelo": "asset:press-suelo-v2.webp",
  "flexiones-inclinadas": "asset:flexiones-inclinadas-v2.webp",
  "aperturas-suelo": "asset:aperturas-suelo-v2.webp",
  "aperturas-inclinadas": "asset:aperturas-inclinadas-v2.webp",
  "remo-dos-manos": "asset:remo-dos-manos-v2.webp",
  "remo-pecho-apoyado": "asset:remo-pecho-apoyado-v2.webp",
  "extension-triceps": "asset:extension-triceps-v2.webp",
  "patada-triceps": "asset:patada-triceps-v2.webp",
  "goblet": "asset:goblet-v2.webp",
  "zancada-estatica": "asset:zancada-estatica-v2.webp",
  "sentadilla-bulgara": "asset:sentadilla-bulgara-v2.webp",
  "zancada-atras": "asset:zancada-atras-v2.webp",
  "puente-gluteos": "asset:puente-gluteos-v2.webp",
  "puente-una-pierna": "asset:puente-una-pierna-v2.webp",
  "curl-martillo": "asset:curl-martillo-v2.webp",
  "curl-concentrado": "asset:curl-concentrado-v2.webp",
  "press-arnold": "asset:press-arnold-v2.webp",
  "elevaciones-laterales": "asset:elevaciones-laterales-v2.webp",
  "plancha-suelo": "asset:plancha-suelo-v2.webp",
  "plancha-lateral": "asset:plancha-lateral-v2.webp",
  "bird-dog": "asset:bird-dog-v2.webp",
};

/** Nombres de los clips (assets/), para el prefetch offline del service worker. */
export const CLIP_FILES: string[] = Object.values(CLIPS).map((c) => c.slice("asset:".length));

const HUD_FONT = "Impact, Haettenschweiler, 'Arial Narrow Bold', 'Arial Narrow', 'Helvetica Neue', sans-serif";

function Hud({ meta }: { meta: SceneMeta }) {
  const bandW = Math.max(122, meta.gear.length * 10.5 + 32);
  // Sin fuentes externas: Impact / Arial Narrow (pila del sistema) en lugar de Oswald y Bebas Neue.
  const title = { fontFamily: HUD_FONT, fontWeight: 700, fontStyle: "italic", letterSpacing: -0.5 };
  const hud = { fontFamily: HUD_FONT };
  const label = { fontFamily: HUD_FONT, fontWeight: 700, letterSpacing: 3.4 };
  return (
    <svg
      viewBox="0 0 360 636"
      aria-hidden
      style={{ position: "absolute", inset: 0, width: "100%", height: "100%", pointerEvents: "none" }}
    >
      <text x="16" y="36" fontSize="32" fill="#111111" style={title}>{meta.group}</text>
      <rect x="16" y="42" width={bandW} height="18" fill="#111111" />
      <text x={16 + bandW / 2} y="55.5" textAnchor="middle" fontSize="10" fill="#FFFFFF" textLength={bandW - 20} lengthAdjust="spacingAndGlyphs" style={{ fontFamily: HUD_FONT, fontWeight: 700 }}>
        {`•  ${meta.gear}  •`}
      </text>
      <text x="24" y="112" fontSize="54" fill="#111111" style={hud}>{pad2(meta.series)}</text>
      <text x="26" y="128" fontSize="10" fill="#111111" style={label}>SERIES</text>
      <text x="180" y="102" textAnchor="middle" fontSize="18" fill="#111111" style={{ fontFamily: HUD_FONT, fontWeight: 500 }}>x</text>
      <text x="336" y="112" textAnchor="end" fontSize="54" fill="#111111" style={hud}>{pad2(meta.reps)}</text>
      <text x="336" y="128" textAnchor="end" fontSize="10" fill="#111111" style={label}>{meta.repLabel}</text>
    </svg>
  );
}

/** Respaldo de emergencia (no se usa: todos los ejercicios tienen clip; lo vigila tools/check-clips.mjs y la prueba de navegador). */
function PlaceCard({ id }: { id: ExerciseId }) {
  const item = exerciseById(id);
  return (
    <div className="placecard" role="img" aria-label={`${item.title}. Sin animación todavía. ${item.muscles}.`}>
      <svg viewBox="0 0 120 60" aria-hidden className="placecard__ico">
        <rect x="6" y="26" width="10" height="8" rx="2" fill="currentColor" />
        <rect x="16" y="20" width="8" height="20" rx="2" fill="currentColor" />
        <rect x="24" y="28" width="72" height="4" rx="2" fill="currentColor" />
        <rect x="96" y="20" width="8" height="20" rx="2" fill="currentColor" />
        <rect x="104" y="26" width="10" height="8" rx="2" fill="currentColor" />
      </svg>
      <div className="placecard__t">{item.title}</div>
      <div className="placecard__m">{item.muscles}</div>
      <div className="placecard__n">Sin animación por ahora. Mira los pasos en «Ejercicios».</div>
    </div>
  );
}

/** Imagen fija del primer ejercicio (resumen de «Hoy»). */
function ExerciseStill({ id, ratio }: { id: ExerciseId; ratio: string }) {
  const clip = CLIPS[id];
  const item = exerciseById(id);
  if (clip) return <Image src={clip} alt={`Ejercicio: ${item.title}`} ratio={ratio} fit="cover" />;
  /* istanbul ignore next: respaldo */
  return (
    <div className="placecard placecard--mini" style={{ aspectRatio: ratio.replace("/", " / ") }} role="img" aria-label={`Ejercicio: ${item.title}`}>
      <div className="placecard__t">{SCENES[id].group}</div>
      <div className="placecard__m">{item.title}</div>
    </div>
  );
}

function ExerciseAnimation({
  id,
  playing,
  compact,
  hud,
}: {
  id: ExerciseId;
  playing: boolean;
  compact?: boolean;
  hud?: { series: number; reps: number; repLabel: string };
}) {
  const item = exerciseById(id);
  const meta: SceneMeta = { ...SCENES[id], ...(hud ?? {}) };
  const clip = CLIPS[id];
  return (
    <div
      data-playing={playing ? "1" : "0"}
      style={{
        position: "relative",
        width: "100%",
        maxWidth: compact ? 200 : 320,
        margin: compact ? "8px auto 0" : "0 auto",
        background: "#E5E5E5",
        borderRadius: compact ? 12 : 16,
        overflow: "hidden",
      }}
    >
      {clip ? (
        <Image src={clip} alt={`Animación: ${item.title}`} ratio="360/636" fit="cover" />
      ) : (
        <PlaceCard id={id} />
      )}
      <Hud meta={meta} />
    </div>
  );
}

function ExerciseGuide({ id, playing }: { id: ExerciseId; playing: boolean }) {
  const theme = useGrokTheme();
  const item = exerciseById(id);
  return (
    <div className="exg">
      <div className="exg__anim">
        <ExerciseAnimation id={id} playing={playing} />
      </div>
      <div className="exg__info">
      <div style={{ marginTop: 10, display: "flex", flexWrap: "wrap", gap: 8 }}>
        <Status tone="accent">{item.equipment}</Status>
      </div>
      <Hint>{item.muscles}</Hint>
      <More label="Cómo hacerlo bien">
        <SubHead>Posición inicial</SubHead>
        <Text>{item.start}</Text>
        <SubHead>Pasos</SubHead>
        <Steps steps={item.steps.map((step) => ({ title: step }))} />
        <Text>{`Respiración: ${item.breath}`}</Text>
        <Text>{`Ritmo: ${item.reps}`}</Text>
        <SubHead>Errores frecuentes</SubHead>
        <Steps steps={item.mistakes.map((step) => ({ title: step }))} />
      </More>
      <div
        style={{
          ...theme.font.caption,
          color: theme.text.tertiary,
          fontFamily: theme.font.family,
          marginTop: 4,
        }}
      >
        En rojo, los músculos que trabajan. Hazlo despacio y sin dolor.
      </div>
      </div>
    </div>
  );
}

function ProgressRing({
  ratio,
  color,
  size,
  thickness,
  valueText,
  caption,
}: {
  ratio: number;
  color: string;
  size: number;
  thickness: number;
  valueText: string;
  caption: string;
}) {
  const theme = useGrokTheme();
  const clamped = Math.max(0, Math.min(1, ratio));
  const radius = (size - thickness) / 2;
  const center = size / 2;
  const circumference = 2 * Math.PI * radius;
  return (
    <div style={{ position: "relative", width: size, height: size, margin: "0 auto" }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden>
        <circle cx={center} cy={center} r={radius} fill="none" stroke={theme.fill.secondary} strokeWidth={thickness} />
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth={thickness}
          strokeLinecap="round"
          strokeDasharray={`${circumference * clamped} ${circumference}`}
          transform={`rotate(-90 ${center} ${center})`}
        />
      </svg>
      <div
        style={{
          position: "absolute",
          inset: 0,
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: thickness + 4,
        }}
      >
        <div
          style={{
            ...(size >= 180 ? theme.font.heading1 : theme.font.heading3),
            color: theme.text.primary,
            fontWeight: theme.weight.semibold,
            fontFamily: theme.font.family,
          }}
        >
          {valueText}
        </div>
        <div style={{ ...theme.font.caption, color: theme.text.secondary, fontFamily: theme.font.family, marginTop: 2 }}>
          {caption}
        </div>
      </div>
    </div>
  );
}

function GoalRing({
  value,
  total,
  label,
  color,
}: {
  value: number;
  total: number;
  label: string;
  color: string;
}) {
  const theme = useGrokTheme();
  const done = value >= total;
  return (
    <div style={{ textAlign: "center", padding: "8px 0" }}>
      <ProgressRing
        ratio={total > 0 ? value / total : 0}
        color={color}
        size={140}
        thickness={10}
        valueText={`${value}/${total}`}
        caption={done ? "Meta hecha" : `Faltan ${total - value}`}
      />
      <div
        style={{
          ...theme.font.subtext,
          color: theme.text.primary,
          fontWeight: theme.weight.semibold,
          fontFamily: theme.font.family,
          marginTop: 8,
        }}
      >
        {label}
      </div>
    </div>
  );
}

function WeekStrip({ logs, monday }: { logs: DayLog[]; monday: string }) {
  const theme = useGrokTheme();
  const today = todayISO();
  const walkColor = markColor(0, theme);
  const strengthColor = markColor(1, theme);
  return (
    <div style={{ display: "flex", justifyContent: "space-between", gap: 4 }}>
      {WEEKDAYS.map((name, index) => {
        const date = addDays(monday, index);
        const log = logs.find((item) => item.date === date);
        const walked = (log?.walkMin ?? 0) > 0;
        const strength = log?.strength ?? false;
        const isToday = date === today;
        return (
          <div key={date} style={{ flex: 1, textAlign: "center" }}>
            <div
              style={{
                ...theme.font.caption,
                color: isToday ? theme.text.primary : theme.text.tertiary,
                fontWeight: isToday ? theme.weight.semibold : theme.weight.regular,
                fontFamily: theme.font.family,
              }}
            >
              {name}
            </div>
            <div style={{ display: "flex", justifyContent: "center", gap: 4, marginTop: 8 }}>
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: theme.radius.full,
                  background: walked ? walkColor : theme.fill.secondary,
                  display: "inline-block",
                }}
                title="Caminata"
              />
              <span
                style={{
                  width: 10,
                  height: 10,
                  borderRadius: theme.radius.full,
                  background: strength ? strengthColor : theme.fill.secondary,
                  display: "inline-block",
                }}
                title="Fuerza"
              />
            </div>
          </div>
        );
      })}
    </div>
  );
}

function IntroBanner({ streak }: { streak: number }) {
  const theme = useGrokTheme();
  const ink = theme.text.accentDeep;
  const blue = theme.dataviz.categorical[0] ?? theme.fill.accent;
  return (
    <div
      style={{
        display: "flex",
        flexWrap: "wrap",
        alignItems: "center",
        gap: 16,
        padding: 16,
        borderRadius: theme.radius.xl,
        background: theme.fill.accentSubtle,
      }}
    >
      <svg width="88" height="88" viewBox="0 0 88 88" aria-hidden style={{ flexShrink: 0 }}>
        <circle cx="44" cy="44" r="42" fill={`${blue}${theme.dataviz.areaAlpha}`} />
        <rect x="18" y="48" width="52" height="8" rx="2" fill={blue} />
        <rect x="22" y="56" width="5" height="16" fill={blue} />
        <rect x="61" y="56" width="5" height="16" fill={blue} />
        <circle cx="36" cy="28" r="6" fill="none" stroke={ink} strokeWidth="2.2" />
        <path d="M36 34v10M28 30h6M48 40h12" fill="none" stroke={ink} strokeWidth="2.2" strokeLinecap="round" />
        <path d="M28 40h8M52 36v-8M52 44v8" fill="none" stroke={theme.dataviz.categorical[1] ?? blue} strokeWidth="2.2" strokeLinecap="round" />
      </svg>
      <div style={{ flex: "1 1 180px", minWidth: 0 }}>
        <div
          style={{
            ...theme.font.heading3,
            color: theme.text.accent,
            fontWeight: theme.weight.semibold,
            fontFamily: theme.font.family,
          }}
        >
          Tu entrenador personal
        </div>
        <div
          style={{
            ...theme.font.body1,
            color: theme.text.accentDeep,
            fontFamily: theme.font.family,
            marginTop: 4,
          }}
        >
          Fuerza, caminar y comer bien, cada día.
        </div>
        {streak > 0 ? (
          <div style={{ marginTop: 10 }}>
            <Status tone="success">
              {streak === 1 ? "1 día de racha" : `${streak} días de racha`}
            </Status>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CountdownTimer({
  steps: stepsIn,
  doneLabel,
  startLabel,
  size,
  visible,
  onFinished,
}: {
  steps: TimerStep[];
  doneLabel: string;
  startLabel: string;
  size: number;
  visible: boolean;
  onFinished?: () => void;
}) {
  const theme = useGrokTheme();
  // Pasos «vivos». Si el padre cambia un ejercicio con el temporizador en marcha, se mezclan (ver más abajo).
  const [steps, setSteps] = useState(stepsIn);
  const stepsRef = useRef(steps);
  stepsRef.current = steps;
  const [index, setIndex] = useState(0);
  const [left, setLeft] = useState(stepsIn[0].seconds);
  const [running, setRunning] = useState(false);
  const [done, setDone] = useState(false);
  const [remainRatio, setRemainRatio] = useState(1);
  const indexRef = useRef(0);
  const endAtRef = useRef<number | null>(null);
  const finishedRef = useRef(onFinished);
  finishedRef.current = onFinished;
  const step = steps[index] ?? steps[0];
  const atStart = index === 0 && left === steps[0].seconds && !running && !done;

  const snap = useRef({ running, done, left });
  snap.current = { running, done, left };
  const firstRun = useRef(true);

  // El padre pasa pasos nuevos (p. ej. al cambiar un ejercicio):
  //  · sin empezar → se reconstruye todo;
  //  · en marcha (misma estructura) → se aplican a los bloques pendientes, sin tocar el cronómetro ni el
  //    paso actual. Solo si el paso actual aún no ha empezado a contar se actualiza también.
  useEffect(() => {
    if (firstRun.current) {
      firstRun.current = false;
      return;
    }
    const cur = stepsRef.current;
    const idx = indexRef.current;
    const { running: isRunning, done: isDone, left: secondsLeft } = snap.current;
    const counting = isRunning || secondsLeft < (cur[idx]?.seconds ?? 0);
    const started = isDone || idx > 0 || counting;
    const compatible = cur.length === stepsIn.length && cur.every((item, i) => item.kind === stepsIn[i].kind);
    if (!started || !compatible) {
      indexRef.current = 0;
      endAtRef.current = null;
      setSteps(stepsIn);
      setIndex(0);
      setLeft(stepsIn[0].seconds);
      setRemainRatio(1);
      setRunning(false);
      setDone(false);
      return;
    }
    const merged = stepsIn.map((next, i) => {
      if (i < idx || isDone) return cur[i];
      if (i > idx) return next;
      if (!counting) return next;
      return next.kind === "work" ? cur[i] : { ...next, seconds: cur[i].seconds };
    });
    setSteps(merged);
    if (!isDone && !counting && merged[idx].seconds !== cur[idx].seconds) setLeft(merged[idx].seconds);
  }, [stepsIn]);

  useEffect(() => {
    if (!running || done) return;
    const id = setInterval(() => {
      const endAt = endAtRef.current;
      if (endAt == null) return;
      const remainingMs = Math.max(0, endAt - Date.now());
      const duration = steps[indexRef.current]?.seconds ?? 1;
      setRemainRatio(Math.max(0, Math.min(1, remainingMs / (duration * 1000))));
      const remaining = Math.max(0, Math.ceil(remainingMs / 1000));
      if (remaining > 0) {
        setLeft(remaining);
        return;
      }
      const next = indexRef.current + 1;
      if (next >= steps.length) {
        setLeft(0);
        setRemainRatio(0);
        setRunning(false);
        setDone(true);
        endAtRef.current = null;
        finishedRef.current?.();
        return;
      }
      indexRef.current = next;
      setIndex(next);
      setLeft(steps[next].seconds);
      setRemainRatio(1);
      endAtRef.current = Date.now() + steps[next].seconds * 1000;
    }, 100);
    return () => clearInterval(id);
  }, [done, running, steps]);

  function start() {
    if (done) return;
    endAtRef.current = Date.now() + left * 1000;
    setRunning(true);
  }

  function pause() {
    setRunning(false);
    const endAt = endAtRef.current;
    if (endAt != null) {
      const remainingMs = Math.max(0, endAt - Date.now());
      setLeft(Math.max(0, Math.ceil(remainingMs / 1000)));
      const duration = step.seconds || 1;
      setRemainRatio(Math.max(0, Math.min(1, remainingMs / (duration * 1000))));
    }
    endAtRef.current = null;
  }

  function reset() {
    indexRef.current = 0;
    endAtRef.current = null;
    setIndex(0);
    setLeft(steps[0].seconds);
    setRemainRatio(1);
    setRunning(false);
    setDone(false);
  }

  const phaseLabel = done
    ? "Terminado"
    : step.kind === "warmup"
      ? "Calentamiento"
      : step.kind === "rest"
        ? "Descanso"
        : step.kind === "cooldown"
          ? "Estiramiento"
          : "Trabajo";
  const ringColor = done
    ? (theme.dataviz.categorical[2] ?? theme.dataviz.other)
    : step.kind === "warmup"
      ? markColor(1, theme)
      : step.kind === "rest" || step.kind === "cooldown"
        ? theme.dataviz.other
        : markColor(0, theme);
  const phaseTone =
    done ? "success" : step.kind === "rest" || step.kind === "cooldown" ? "neutral" : "accent";
  const hudStep =
    step.exerciseId != null ? step : steps.find((item) => item.exerciseId != null);
  const overall = done ? 1 : (index + (1 - remainRatio)) / steps.length;
  const demoId = step.exerciseId ?? steps.find((item) => item.exerciseId)?.exerciseId;

  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 10, padding: "8px 0 4px" }}>
      {demoId && step.kind !== "cooldown" ? (
        <ExerciseAnimation id={demoId} playing={visible && !done} compact hud={hudStep?.hud} />
      ) : null}
      <ProgressRing
        ratio={done ? 1 : remainRatio}
        color={ringColor}
        size={size}
        thickness={size >= 180 ? 12 : 10}
        valueText={done ? "0:00" : formatTime(left)}
        caption={phaseLabel}
      />
      <Status tone={phaseTone}>{phaseLabel}</Status>
      <div
        style={{
          ...theme.font.heading3,
          color: theme.text.primary,
          fontWeight: theme.weight.semibold,
          fontFamily: theme.font.family,
          textAlign: "center",
        }}
      >
        {done ? doneLabel : step.title}
      </div>
      {step.round ? <Text>{`Vuelta ${step.round} de ${step.rounds ?? 2}`}</Text> : null}
      {!done ? <Text>{step.detail}</Text> : null}
      {!done ? <Text>{`Siguiente: ${step.nextLabel}`}</Text> : null}
      <div style={{ width: "100%", maxWidth: 280, marginTop: 4 }}>
        <div style={{ height: 6, borderRadius: theme.radius.full, background: theme.fill.secondary, overflow: "hidden" }}>
          <div
            style={{
              width: `${Math.round(overall * 100)}%`,
              height: "100%",
              background: ringColor,
              borderRadius: theme.radius.full,
            }}
          />
        </div>
        <div
          style={{
            ...theme.font.caption,
            color: theme.text.tertiary,
            fontFamily: theme.font.family,
            marginTop: 6,
            textAlign: "center",
          }}
        >
          {done ? "Sesión completa" : `Paso ${index + 1} de ${steps.length}`}
        </div>
      </div>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 4, justifyContent: "center" }}>
        {running ? (
          <Button label="Pausar" onClick={pause} variant="primary" />
        ) : done ? (
          <Button label="Repetir" onClick={reset} variant="primary" />
        ) : (
          <Button label={atStart ? startLabel : "Continuar"} onClick={start} variant="primary" />
        )}
        <Button label="Reiniciar" onClick={reset} disabled={atStart} />
      </div>
    </div>
  );
}

type PlanKind = "A" | "B" | "C" | "walk" | "rest";

type Phase = {
  n: number;
  weeks: string;
  name: string;
  series: number;
  reps: number;
  plankSec: number;
  secPerRep: number;
  rest: number;
  tempo: string;
  focus: string;
  walk: number;
};

const PLAN_START_DEFAULT = "2026-11-23";
const PLAN_WEEKS = 12;
/** Se hacen de un lado y luego del otro: el temporizador cuenta el doble y se indica «por lado». */
const UNILATERAL: ExerciseId[] = [
  "remo",
  "step-up",
  "patada-triceps",
  "zancada-estatica",
  "sentadilla-bulgara",
  "zancada-atras",
  "puente-una-pierna",
  "curl-concentrado",
  "plancha-lateral",
  "bird-dog",
];
/** Se miden en segundos (isométricos), no en repeticiones. */
const TIMED: ExerciseId[] = ["plancha", "plancha-suelo", "plancha-lateral", "bird-dog"];
const isTimed = (id: ExerciseId) => TIMED.includes(id);
const isUnilateral = (id: ExerciseId) => UNILATERAL.includes(id);
const DAY_NAMES = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

const PHASES: Phase[] = [
  {
    n: 1,
    weeks: "1-2",
    name: "Adaptación",
    series: 3,
    reps: 10,
    plankSec: 20,
    secPerRep: 3,
    rest: 45,
    tempo: "1 s arriba, 2 s abajo",
    focus: "Aprende la técnica con calma. Acaba cada serie pudiendo hacer 3 o 4 más.",
    walk: 30,
  },
  {
    n: 2,
    weeks: "3-4",
    name: "Más repeticiones",
    series: 3,
    reps: 12,
    plankSec: 25,
    secPerRep: 3,
    rest: 45,
    tempo: "1 s arriba, 2 s abajo",
    focus: "Mismo peso, 2 repeticiones más por serie. Sigue dejando 2 o 3 en la recámara.",
    walk: 30,
  },
  {
    n: 3,
    weeks: "5-6",
    name: "Bajada lenta",
    series: 3,
    reps: 8,
    plankSec: 30,
    secPerRep: 5,
    rest: 45,
    tempo: "bajada lenta de 3 s",
    focus: "Menos repeticiones, pero bajando en 3 segundos: más trabajo con las mismas mancuernas.",
    walk: 35,
  },
  {
    n: 4,
    weeks: "7-8",
    name: "Pausas",
    series: 3,
    reps: 10,
    plankSec: 30,
    secPerRep: 4,
    rest: 45,
    tempo: "pausa de 1 s en el punto difícil",
    focus: "Para 1 segundo en el punto más difícil, sin rebotar. Más control y más fuerza.",
    walk: 35,
  },
  {
    n: 5,
    weeks: "9-10",
    name: "Menos descanso",
    series: 3,
    reps: 15,
    plankSec: 35,
    secPerRep: 3,
    rest: 30,
    tempo: "1 s arriba, 2 s abajo",
    focus: "15 repeticiones con descansos de 30 s. Si las 15 salen fáciles, toca subir de peso.",
    walk: 40,
  },
  {
    n: 6,
    weeks: "11-12",
    name: "Cuatro series",
    series: 4,
    reps: 12,
    plankSec: 40,
    secPerRep: 3,
    rest: 30,
    tempo: "1 s arriba, 2 s abajo",
    focus: "Una serie más. Al terminar, pasa a mancuernas de 6-8 kg y vuelve a la fase 2.",
    walk: 45,
  },
];

const WEEK_PLAN: { short: string; kind: PlanKind; title: string; walkDelta: number; note: string }[] = [
  {
    short: "L",
    kind: "A",
    title: "Fuerza A · tren superior",
    walkDelta: 0,
    note: "Fuerza por la mañana y, por la tarde, caminar a paso ligero, mejor después de comer o cenar.",
  },
  {
    short: "M",
    kind: "walk",
    title: "Caminar + movilidad",
    walkDelta: 0,
    note: "Paso ligero: puedes hablar, pero no cantar. Al volver, 5 minutos de movilidad: círculos de hombros, giros de cadera y tobillos.",
  },
  {
    short: "X",
    kind: "B",
    title: "Fuerza B · piernas y core",
    walkDelta: 0,
    note: "Fuerza por la mañana y, por la tarde, caminar a paso ligero, mejor después de comer o cenar.",
  },
  {
    short: "J",
    kind: "rest",
    title: "Descanso activo",
    walkDelta: -10,
    note: "Paseo tranquilo y algo de movilidad. El músculo se hace más fuerte mientras descansa.",
  },
  {
    short: "V",
    kind: "C",
    title: "Fuerza C · cuerpo completo",
    walkDelta: 0,
    note: "Fuerza por la mañana y, por la tarde, caminar a paso ligero, mejor después de comer o cenar.",
  },
  {
    short: "S",
    kind: "walk",
    title: "Caminata larga",
    walkDelta: 15,
    note: "La caminata más larga de la semana, a ritmo cómodo. Lleva agua y algo dulce por si acaso.",
  },
  {
    short: "D",
    kind: "rest",
    title: "Descanso",
    walkDelta: -10,
    note: "Día de descanso. Si te apetece, un paseo suave.",
  },
];

function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split("-").map(Number);
  const [by, bm, bd] = b.split("-").map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

function phaseForWeek(week: number): Phase {
  const idx = Math.min(PHASES.length - 1, Math.floor((Math.max(1, week) - 1) / 2));
  return PHASES[idx];
}

function sessionIds(kind: PlanKind, week: number): ExerciseId[] {
  if (kind === "A") {
    return ["press-banca", "remo", "press-militar", week % 2 === 1 ? "aperturas" : "curl"];
  }
  if (kind === "B") return ["sentadilla", "step-up", "hip-thrust", "plancha"];
  if (kind === "C") return ["sentadilla", "press-inclinado", "remo", "fondos"];
  return [];
}

function planHud(id: ExerciseId, phase: Phase) {
  return isTimed(id)
    ? { series: phase.series, reps: phase.plankSec, repLabel: "SEG" }
    : { series: phase.series, reps: phase.reps, repLabel: "REPS" };
}

function planWorkSeconds(id: ExerciseId, phase: Phase): number {
  const sides = isUnilateral(id) ? 2 : 1;
  if (isTimed(id)) return phase.plankSec * sides;
  return phase.reps * phase.secPerRep * sides;
}

/** «10 reps por lado», «30 s» … */
function planAmount(id: ExerciseId, phase: Phase): string {
  const side = isUnilateral(id) ? " por lado" : "";
  return isTimed(id) ? `${phase.plankSec} s${side}` : `${phase.reps} reps${side}`;
}

function buildPlanSteps(ids: ExerciseId[], phase: Phase): TimerStep[] {
  const list = ids.map((id) => exerciseById(id));
  const steps: TimerStep[] = [
    {
      kind: "warmup",
      title: "Calentamiento",
      detail: "Marcha en el sitio subiendo rodillas y braceando suave.",
      seconds: 120,
      nextLabel: "Movilidad",
      exerciseId: list[0].id,
      hud: planHud(list[0].id, phase),
    },
    {
      kind: "warmup",
      title: "Movilidad",
      detail: "Círculos de hombros y brazos, giros de cadera y 5 sentadillas al banco sin peso.",
      seconds: 90,
      nextLabel: list[0].title,
      exerciseId: list[0].id,
      hud: planHud(list[0].id, phase),
    },
  ];
  for (let round = 1; round <= phase.series; round += 1) {
    for (let i = 0; i < list.length; i += 1) {
      const ex = list[i];
      const isLast = round === phase.series && i === list.length - 1;
      const nextEx = i === list.length - 1 ? list[0] : list[i + 1];
      const amount = planAmount(ex.id, phase);
      steps.push({
        kind: "work",
        title: ex.title,
        detail: `${amount} · ${phase.tempo}`,
        seconds: planWorkSeconds(ex.id, phase),
        round,
        rounds: phase.series,
        nextLabel: isLast ? "Estiramiento" : `Descanso · ${nextEx.title}`,
        exerciseId: ex.id,
        hud: planHud(ex.id, phase),
      });
      if (!isLast) {
        steps.push({
          kind: "rest",
          title: "Descanso",
          detail: `Un sorbo de agua. Siguiente: ${nextEx.title}`,
          seconds: phase.rest,
          round,
          rounds: phase.series,
          nextLabel: nextEx.title,
          exerciseId: nextEx.id,
          hud: planHud(nextEx.id, phase),
        });
      }
    }
  }
  steps.push({
    kind: "cooldown",
    title: "Estiramiento",
    detail: "Pecho, hombros, cuádriceps, isquios y gemelos: 20-30 s cada uno, sin rebotes.",
    seconds: 120,
    nextLabel: "Sesión terminada",
  });
  return steps;
}

function stepsMinutes(steps: TimerStep[]): number {
  return Math.round(steps.reduce((sum, item) => sum + item.seconds, 0) / 60);
}

/* ------------------------------------------------------------------ */
/* Sustituir un ejercicio («Cambiar»)                                   */
/* ------------------------------------------------------------------ */
// Claves del almacén (dentro de data, esquema 1 sin cambios):
//  · "sustituciones-dia":  { [ámbito]: { [ejercicio del plan]: alternativa } }. El ámbito es la fecha de la
//    sesión del plan (aaaa-mm-dd) o «fecha#libre» para la rutina libre. Un valor igual al propio ejercicio
//    significa «hoy, el del plan» aunque haya un cambio permanente.
//  · "sustituciones-plan": { [ejercicio del plan]: alternativa }. Vale para todos los días.
type DaySubs = Record<string, Record<string, string>>;
type PlanSubs = Record<string, string>;
const EMPTY_DAY_SUBS: DaySubs = {};
const EMPTY_PLAN_SUBS: PlanSubs = {};

type Slot = {
  /** Ejercicio del plan original. */
  base: ExerciseId;
  /** Ejercicio que se hace de verdad. */
  id: ExerciseId;
  from: "dia" | "plan" | null;
  /** Cambio permanente vigente para este hueco (aunque hoy se haya vuelto al original). */
  habitual?: ExerciseId;
};

const isAlt = (base: ExerciseId, alt: unknown): alt is ExerciseId =>
  typeof alt === "string" && !!ALTERNATIVES[base]?.includes(alt as ExerciseId);

/** Aplica sustituciones del día y del plan (el día gana). Nunca deja dos huecos con el mismo ejercicio. */
function resolveSlots(bases: ExerciseId[], day: Record<string, string> | undefined, plan: PlanSubs): Slot[] {
  const slots: Slot[] = bases.map((base) => {
    const p = plan[base];
    const habitual = isAlt(base, p) ? p : undefined;
    const d = day?.[base];
    if (d === base) return { base, id: base, from: "dia", habitual };
    if (isAlt(base, d)) return { base, id: d, from: "dia", habitual };
    if (habitual) return { base, id: habitual, from: "plan", habitual };
    return { base, id: base, from: null };
  });
  for (let guard = 0; guard < slots.length; guard += 1) {
    const dup = slots.findIndex(
      (slot, i) => slot.id !== slot.base && slots.some((other, j) => j !== i && other.id === slot.id),
    );
    if (dup < 0) break;
    slots[dup] = { ...slots[dup], id: slots[dup].base, from: null };
  }
  return slots;
}

function slotNote(slot: Slot): string | null {
  if (slot.id !== slot.base) {
    return `${slot.from === "dia" ? "Solo hoy" : "Siempre"} · en lugar de ${exerciseById(slot.base).title}`;
  }
  if (slot.from === "dia" && slot.habitual) {
    return `Hoy, el del plan · lo habitual es ${exerciseById(slot.habitual).title}`;
  }
  return null;
}

const knownExercise = (id: string): BenchExercise | undefined => EXERCISES.find((item) => item.id === id);

/** «Zancada estática (en lugar de Step-up al banco)». Tolera ids desconocidos de copias futuras. */
function doneLine(item: DoneExercise): string {
  const title = knownExercise(item.id)?.title ?? item.id;
  const base = item.base ? (knownExercise(item.base)?.title ?? item.base) : null;
  return base ? `${title} (en lugar de ${base})` : title;
}

function strengthSummary(log: DayLog): string {
  const n = log.exercises?.length ?? 0;
  const swapped = log.exercises?.filter((item) => item.base).length ?? 0;
  if (!n) return "Sí";
  return swapped ? `Sí · ${n} ejercicios, ${swapped} cambiado${swapped === 1 ? "" : "s"}` : `Sí · ${n} ejercicios`;
}

function doneList(slots: Slot[]): DoneExercise[] {
  return slots.map((slot) => (slot.id !== slot.base ? { id: slot.id, base: slot.base } : { id: slot.id }));
}

function useSwaps(scope: string, bases: ExerciseId[]) {
  const [dayMap, setDayMap] = usePersistentCanvasState<DaySubs>("sustituciones-dia", EMPTY_DAY_SUBS);
  const [planMap, setPlanMap] = usePersistentCanvasState<PlanSubs>("sustituciones-plan", EMPTY_PLAN_SUBS);
  const [sheet, setSheet] = useState<ExerciseId | null>(null);
  const [ask, setAsk] = useState<ExerciseId | null>(null);
  const slots = resolveSlots(bases, dayMap[scope], planMap);

  function setDay(base: ExerciseId, alt: string | null) {
    setDayMap((prev) => {
      const cur = { ...(prev[scope] ?? {}) };
      if (alt == null) delete cur[base];
      else cur[base] = alt;
      const next = { ...prev };
      if (Object.keys(cur).length) next[scope] = cur;
      else delete next[scope];
      return next;
    });
  }
  function setPlan(base: ExerciseId, alt: string | null) {
    setPlanMap((prev) => {
      const next = { ...prev };
      if (alt == null) delete next[base];
      else next[base] = alt;
      return next;
    });
  }

  return {
    slots,
    sheet,
    ask,
    openSheet: (base: ExerciseId) => setSheet(base),
    closeSheet: () => setSheet(null),
    closeAsk: () => setAsk(null),
    /** «Usar hoy» / «Usar siempre». */
    choose(base: ExerciseId, alt: ExerciseId, how: "hoy" | "siempre") {
      if (how === "hoy") setDay(base, alt);
      else {
        setPlan(base, alt);
        setDay(base, null); // el cambio permanente se ve ya; si no, el del día lo taparía
      }
      setSheet(null);
      toast(how === "hoy" ? `Hoy: ${exerciseById(alt).title}.` : `Desde ahora: ${exerciseById(alt).title}.`);
    },
    /** «Deshacer». Si el cambio es permanente, pregunta antes. */
    undo(base: ExerciseId) {
      const slot = slots.find((item) => item.base === base);
      if (!slot || slot.id === base) return;
      setSheet(null);
      if (slot.from === "plan") {
        setAsk(base);
        return;
      }
      setDay(base, null);
      toast(`Vuelve ${exerciseById(slot.habitual && slot.habitual !== slot.id ? slot.habitual : base).title}.`);
    },
    undoToday(base: ExerciseId) {
      setDay(base, base);
      setAsk(null);
      toast(`Hoy vuelve ${exerciseById(base).title}.`);
    },
    undoAlways(base: ExerciseId) {
      setPlan(base, null);
      setDay(base, null);
      setAsk(null);
      toast(`Quitado del plan. Vuelve ${exerciseById(base).title}.`);
    },
  };
}

type Swaps = ReturnType<typeof useSwaps>;

function SwapActions({ slot, sw }: { slot: Slot; sw: Swaps }) {
  const title = exerciseById(slot.id).title;
  return (
    <div className="swap-actions">
      <button type="button" className="k-btn k-btn--soft" aria-label={`Cambiar ${title}`} onClick={() => sw.openSheet(slot.base)}>
        Cambiar
      </button>
      {slot.id !== slot.base ? (
        <button type="button" className="k-btn k-btn--soft" aria-label={`Deshacer el cambio de ${title}`} onClick={() => sw.undo(slot.base)}>
          Deshacer
        </button>
      ) : null}
    </div>
  );
}

function SwapNote({ slot }: { slot: Slot }) {
  const note = slotNote(slot);
  return note ? <div className="swap-note">{note}</div> : null;
}

/** Hoja con las alternativas + pregunta al deshacer un cambio permanente. */
function SwapDialogs({ sw }: { sw: Swaps }) {
  const ref = useRef<HTMLDialogElement>(null);
  const open = sw.sheet != null;
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      if (typeof d.showModal === "function") d.showModal();
      else d.setAttribute("open", "");
    } else if (!open && d.open) d.close();
  }, [open]);

  const base = sw.sheet;
  const slot = base ? sw.slots.find((item) => item.base === base) : undefined;
  const taken = new Set(sw.slots.filter((item) => item.base !== base).map((item) => item.id));
  const options = base
    ? (ALTERNATIVES[base] ?? []).filter((id) => !taken.has(id) && id !== slot?.id).slice(0, 4)
    : [];
  const askBase = sw.ask;

  return (
    <>
      <dialog
        ref={ref}
        className="k-sheet"
        aria-labelledby="swap-title"
        onCancel={(e) => {
          e.preventDefault();
          sw.closeSheet();
        }}
        onClick={(e) => {
          if (e.target === ref.current) sw.closeSheet();
        }}
      >
        {slot && base ? (
          <>
            <div className="k-sheet__head">
              <div className="k-sheet__titles">
                <h2 id="swap-title">Cambiar ejercicio</h2>
                <p>{`Ahora: ${exerciseById(slot.id).title}`}</p>
              </div>
              <button type="button" className="k-btn k-sheet__close" onClick={sw.closeSheet}>
                Cerrar
              </button>
            </div>
            <div className="k-sheet__body">
              <p className="k-sheet__hint">
                Mismo músculo y mismo tipo de movimiento, con tus mancuernas de 5 kg, el banco o tu peso. «Usar hoy» solo vale para esta sesión.
              </p>
              {slot.id !== base ? (
                <div className="swap-card swap-card--plan">
                  <div className="swap-card__t">{exerciseById(base).title}</div>
                  <div className="swap-card__eq">Es el ejercicio del plan.</div>
                  <div className="swap-card__acts">
                    <button type="button" className="k-btn" onClick={() => sw.undo(base)}>
                      Volver al ejercicio del plan
                    </button>
                  </div>
                </div>
              ) : null}
              {options.length === 0 ? <p className="k-sheet__hint">No hay más alternativas libres en esta sesión.</p> : null}
              <ul className="swap-list">
                {options.map((id) => {
                  const item = exerciseById(id);
                  return (
                    <li key={id} className="swap-card">
                      <div className="swap-card__t">
                        {item.title}
                        {isUnilateral(id) ? <span className="swap-card__tag">por lado</span> : null}
                        {isTimed(id) ? <span className="swap-card__tag">en segundos</span> : null}
                      </div>
                      <div className="swap-card__eq">{item.equipment}</div>
                      <p className="swap-card__how">{item.steps.slice(0, 2).join(" ")}</p>
                      <div className="swap-card__acts">
                        <button type="button" className="k-btn k-btn--primary" aria-label={`Usar hoy: ${item.title}`} onClick={() => sw.choose(base, id, "hoy")}>
                          Usar hoy
                        </button>
                        <button type="button" className="k-btn" aria-label={`Usar siempre: ${item.title}`} onClick={() => sw.choose(base, id, "siempre")}>
                          Usar siempre
                        </button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          </>
        ) : null}
      </dialog>
      <ConfirmDialog
        open={askBase != null}
        title="¿Deshacer el cambio?"
        body={
          <p>
            {askBase
              ? `Usas «${exerciseById(sw.slots.find((item) => item.base === askBase)?.id ?? askBase).title}» en lugar de «${exerciseById(askBase).title}». Puedes volver al del plan solo hoy, o quitarlo también del plan.`
              : ""}
          </p>
        }
        confirmLabel="Quitar del plan"
        secondaryLabel="Solo hoy"
        onSecondary={() => askBase && sw.undoToday(askBase)}
        onConfirm={() => askBase && sw.undoAlways(askBase)}
        onCancel={sw.closeAsk}
      />
    </>
  );
}

function PlanPanel({
  visible,
  logs,
  setLogs,
}: {
  visible: boolean;
  logs: DayLog[];
  setLogs: (action: DayLog[] | ((prev: DayLog[]) => DayLog[])) => void;
}) {
  const theme = useGrokTheme();
  const today = todayISO();
  const [start, setStart] = usePersistentCanvasState<string>("plan-inicio", PLAN_START_DEFAULT);
  const [startDraft, setStartDraft] = useState("");
  const startMonday = mondayOf(isISODate(start) ? start : PLAN_START_DEFAULT);
  const rawWeek = Math.floor(daysBetween(startMonday, today) / 7) + 1;
  const currentWeek = Math.max(1, rawWeek);
  const [weekPick, setWeekPick] = useState<string>("auto");
  const week = weekPick === "auto" ? currentWeek : Number(weekPick);
  const phase = phaseForWeek(week);
  const weekMonday = addDays(startMonday, (week - 1) * 7);
  const todayIdx = daysBetween(weekMonday, today);
  const [dayPick, setDayPick] = useState<number | null>(null);
  const dayIdx = dayPick ?? (todayIdx >= 0 && todayIdx < 7 ? todayIdx : 0);
  const day = WEEK_PLAN[dayIdx];
  const dayDate = addDays(weekMonday, dayIdx);
  const sw = useSwaps(dayDate, sessionIds(day.kind, week));
  const ids = sw.slots.map((slot) => slot.id);
  const idsKey = ids.join(",");
  const [mode, setMode] = useState<"full" | "express">("full");
  const fullSteps = useMemo(
    () => (idsKey ? buildPlanSteps(idsKey.split(",") as ExerciseId[], phase) : []),
    [idsKey, phase],
  );
  const expressSteps = useMemo(
    () => (idsKey ? buildRoutineSteps(idsKey.split(",") as ExerciseId[]) : []),
    [idsKey],
  );
  const steps = mode === "full" ? fullSteps : expressSteps;
  const walkMin = Math.max(15, phase.walk + day.walkDelta);
  const log = logs.find((item) => item.date === dayDate);
  const strengthDays = WEEK_PLAN.map((d, i) => ({ d, date: addDays(weekMonday, i) })).filter(
    (item) => item.d.kind === "A" || item.d.kind === "B" || item.d.kind === "C",
  );
  const strengthDone = strengthDays.filter(
    (item) => logs.find((l) => l.date === item.date)?.strength,
  ).length;

  function kindColor(kind: PlanKind): string {
    if (kind === "walk") return theme.dataviz.categorical[2] ?? theme.dataviz.other;
    if (kind === "rest") return theme.dataviz.other;
    return markColor(0, theme);
  }

  function badge(kind: PlanKind): string {
    if (kind === "walk") return "🚶";
    if (kind === "rest") return "💤";
    return kind;
  }

  function markStrength() {
    const exercises = doneList(sw.slots);
    setLogs((prev) => upsertLog(prev, { date: dayDate, strength: true, exercises }));
  }

  function markWalk() {
    setLogs((prev) => upsertLog(prev, { date: dayDate, walkMin }));
  }

  function saveStart() {
    const value = startDraft.trim();
    if (!isISODate(value)) return;
    setStart(mondayOf(value));
    setStartDraft("");
    setWeekPick("auto");
    setDayPick(null);
  }

  return (
    <Cols
      left={
        <>
<Panel o={1} heading="Plan semanal de fuerza" id="plan">
        <Hint>12 semanas · 3 días de fuerza · caminar a diario</Hint>
        {rawWeek < 1 ? (
          <Status tone="neutral">{`Empiezas el lunes ${formatDay(startMonday)}`}</Status>
        ) : null}
        <div
          style={{
            background: theme.fill.accentSubtle,
            borderRadius: theme.radius.xl,
            padding: 16,
            fontFamily: theme.font.family,
          }}
        >
          <div style={{ ...theme.font.caption, color: theme.text.accentDeep }}>
            {`Semana ${week} de ${PLAN_WEEKS} · Fase ${phase.n} de ${PHASES.length}`}
          </div>
          <div
            style={{
              ...theme.font.heading3,
              color: theme.text.accentDeep,
              fontWeight: theme.weight.semibold,
              marginTop: 2,
            }}
          >
            {phase.name}
          </div>
          <div style={{ ...theme.font.body1, color: theme.text.accentDeep, marginTop: 4 }}>
            {`${phase.series} series × ${phase.reps} reps · ${phase.tempo} · descanso ${phase.rest} s`}
          </div>
          <div style={{ ...theme.font.subtext, color: theme.text.accentDeep, marginTop: 6 }}>
            {phase.focus}
          </div>
          <div style={{ display: "flex", gap: 4, marginTop: 12 }}>
            {PHASES.map((p) => (
              <div
                key={p.n}
                title={p.name}
                style={{
                  flex: 1,
                  height: 6,
                  borderRadius: theme.radius.full,
                  background: p.n <= phase.n ? theme.text.accentDeep : theme.fill.secondary,
                }}
              />
            ))}
          </div>
        </div>
        {week > PLAN_WEEKS ? (
          <Callout tone="info" lead="Plan completado">
            Sube a 6-8 kg y repite desde la fase 2.
          </Callout>
        ) : null}
        <Select
          label="Semana"
          options={[
            { value: "auto", label: `Esta semana (${currentWeek})` },
            ...Array.from({ length: PLAN_WEEKS }, (_, i) => ({
              value: String(i + 1),
              label: `Semana ${i + 1} · ${phaseForWeek(i + 1).name}`,
            })),
          ]}
          value={weekPick}
          onChange={(value) => {
            setWeekPick(value);
            setDayPick(null);
          }}
        />
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4, marginTop: 4 }}>
          {WEEK_PLAN.map((d, i) => {
            const date = addDays(weekMonday, i);
            const isToday = date === today;
            const selected = i === dayIdx;
            const lg = logs.find((item) => item.date === date);
            const isStrength = d.kind === "A" || d.kind === "B" || d.kind === "C";
            const doneDay = isStrength ? !!lg?.strength : (lg?.walkMin ?? 0) > 0;
            const color = kindColor(d.kind);
            return (
              <button
                key={date}
                type="button"
                onClick={() => setDayPick(i)}
                aria-label={`${DAY_NAMES[i]}: ${d.title}`}
                style={{
                  cursor: "pointer",
                  textAlign: "center",
                  padding: "8px 0",
                  borderRadius: 12,
                  background: selected ? color : theme.fill.secondary,
                  color: selected ? "#FFFFFF" : theme.text.primary,
                  border: isToday ? `2px solid ${theme.text.primary}` : "2px solid transparent",
                  fontFamily: theme.font.family,
                }}
              >
                <div style={{ ...theme.font.caption, fontWeight: theme.weight.semibold }}>{d.short}</div>
                <div style={{ fontSize: 20, lineHeight: "26px", fontWeight: 700 }}>{badge(d.kind)}</div>
                <div style={{ ...theme.font.caption }}>{Number(date.slice(8))}</div>
                <div style={{ fontSize: 10, lineHeight: "12px", minHeight: 12, fontWeight: 700 }}>
                  {doneDay ? "✓" : isToday ? "HOY" : ""}
                </div>
              </button>
            );
          })}
        </div>
        <Hint>{`Fuerza esta semana: ${strengthDone}/3`}</Hint>
      </Panel>
<Panel o={3} heading="Progresión 12 semanas" id="fases" collapsible>
        <Table
          columns={["Semanas", "Fase", "Series × reps", "Descanso", "Caminar"]}
          rows={PHASES.map((p) => [
            p.weeks,
            `${p.n}. ${p.name}`,
            `${p.series} × ${p.reps}`,
            `${p.rest} s`,
            `${p.walk} min`,
          ])}
          align={["start", "start", "end", "end", "end"]}
        />
        <Hint>Sube a 6-8 kg cuando hagas 15 reps limpias y te sobren 2-3.</Hint>
      </Panel>
<Panel o={4} heading="Entrenar seguro" id="seguridad-plan" collapsible>
        <Steps
          steps={[
            { title: "Calienta siempre", detail: "3-4 minutos de marcha y movilidad antes de coger las mancuernas." },
            { title: "Esfuerzo 6-7 sobre 10", detail: "Termina cada serie pudiendo hacer 2 o 3 repeticiones más. Nunca al fallo." },
            { title: "Respira", detail: "Suelta el aire al hacer fuerza y no lo aguantes: es importante para la tensión." },
            { title: "Cuida el azúcar", detail: "No entrenes en ayunas si te suele bajar; toma algo ligero antes y ten algo dulce a mano." },
            { title: "Bebe agua", detail: "Antes, durante (en los descansos) y después de la sesión." },
            { title: "Para si algo va mal", detail: "Mareo, dolor en el pecho, palpitaciones o dolor en una articulación: para y descansa." },
            { title: "Camina después de comer", detail: "10-30 minutos tras la comida o la cena ayudan a bajar la glucosa." },
          ]}
        />
      </Panel>
        </>
      }
      right={
        <>
<Panel o={2} heading={`${DAY_NAMES[dayIdx]} ${formatDay(dayDate)} · ${day.title}`} id="plan-dia">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
          {ids.length > 0 ? (
            <Status tone={log?.strength ? "success" : "neutral"}>
              {log?.strength ? "Fuerza hecha" : "Fuerza pendiente"}
            </Status>
          ) : null}
          <Status tone={(log?.walkMin ?? 0) > 0 ? "success" : "neutral"}>
            {(log?.walkMin ?? 0) > 0
              ? `Caminata hecha · ${log?.walkMin} min`
              : `Caminar ${walkMin} min`}
          </Status>
        </div>
        <NutriMini dayIdx={dayIdx} />
        {ids.length > 0 ? (
          <>
            <Segmented
              options={[
                { value: "full", label: `Completa · ${stepsMinutes(fullSteps)} min` },
                { value: "express", label: `Exprés · ${stepsMinutes(expressSteps)} min` },
              ]}
              value={mode}
              onChange={setMode}
            />
            <Hint>
              {mode === "full"
                ? `${phase.series} vueltas · ${phase.tempo} · descanso ${phase.rest} s`
                : "2 vueltas · 40 s trabajo / 15 s descanso"}
            </Hint>
            <More label="Detalles de la sesión">
              <Text>{day.note}</Text>
              <Text>
                {mode === "full"
                  ? `Calentamiento 3,5 min, ${phase.series} vueltas al circuito (${phase.series} series de cada ejercicio, ${phase.tempo}) con ${phase.rest} s de descanso, y 2 min de estiramiento.`
                  : "Para días con prisa: 1 min de calentamiento y 2 vueltas de 40 s de trabajo y 15 s de descanso. Cuenta como sesión, pero haz la completa siempre que puedas."}
              </Text>
              <Text>12 semanas pensadas para tus 51 años y 93 kg: 3 días de fuerza no seguidos de unos 20-25 minutos, para que cada músculo trabaje 2 veces por semana con 48 horas de descanso.</Text>
            </More>
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10 }}>
              {sw.slots.map((slot, index) => {
                const id = slot.id;
                return (
                <div key={slot.base} style={{ fontFamily: theme.font.family }}>
                  <ExerciseAnimation
                    id={id}
                    playing={visible}
                    compact
                    hud={mode === "full" ? planHud(id, phase) : undefined}
                  />
                  <div
                    style={{
                      ...theme.font.subtext,
                      color: theme.text.primary,
                      fontWeight: theme.weight.semibold,
                      textAlign: "center",
                      marginTop: 6,
                    }}
                  >
                    {`${index + 1}. ${exerciseById(id).title}`}
                  </div>
                  <div style={{ ...theme.font.caption, color: theme.text.tertiary, textAlign: "center" }}>
                    {mode === "full"
                      ? `${phase.series} × ${planAmount(id, phase).replace(" reps", "")}`
                      : "2 × 40 s"}
                  </div>
                  <SwapNote slot={slot} />
                  <SwapActions slot={slot} sw={sw} />
                </div>
                );
              })}
            </div>
            <SwapDialogs sw={sw} />
            <CountdownTimer
              key={`${dayDate}-${mode}-${phase.n}`}
              steps={steps}
              doneLabel="¡Sesión terminada!"
              startLabel={mode === "full" ? "Iniciar sesión completa" : "Iniciar exprés"}
              size={170}
              visible={visible}
              onFinished={markStrength}
            />
          </>
        ) : null}
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          {ids.length > 0 ? (
            <Button
              label={log?.strength ? "Fuerza ya marcada" : "Marcar fuerza hecha"}
              onClick={markStrength}
              variant="primary"
              disabled={!!log?.strength}
            />
          ) : null}
          <Button label={`Caminata hecha (${walkMin} min)`} onClick={markWalk} />
        </div>
      </Panel>
        </>
      }
    />
  );
}

type NutriKind = "fuerza" | "caminar" | "descanso";
type NutriLog = { date: string; items: string[] };

const GOAL_START_DATE = "2026-11-23";
const GOAL_START_KG = 93.3;
const GOAL_KG = 88;
const GOAL_RATE = 0.5;
const NUTRI_GOOD = 7;

function nutriKind(kind: PlanKind): NutriKind {
  if (kind === "walk") return "caminar";
  if (kind === "rest") return "descanso";
  return "fuerza";
}

const NUTRI_KIND_LABEL: Record<NutriKind, string> = {
  fuerza: "Día de fuerza",
  caminar: "Día de caminar",
  descanso: "Día de descanso",
};

const HANDS: Record<NutriKind, { label: string; value: string; detail: string }[]> = {
  fuerza: [
    { label: "Proteína", value: "4 palmas", detail: "30-40 g por toma, unos 140 g al día" },
    { label: "Hidratos", value: "3 puños", detail: "Integrales, uno junto al entreno" },
    { label: "Verdura", value: "4+ puños", detail: "Medio plato en comida y cena" },
    { label: "Grasa buena", value: "3 pulgares", detail: "Aceite de oliva y frutos secos" },
  ],
  caminar: [
    { label: "Proteína", value: "4 palmas", detail: "30-40 g por toma, unos 140 g al día" },
    { label: "Hidratos", value: "2 puños", detail: "Mejor legumbre y fruta entera" },
    { label: "Verdura", value: "4+ puños", detail: "Medio plato en comida y cena" },
    { label: "Grasa buena", value: "3 pulgares", detail: "Aceite de oliva y frutos secos" },
  ],
  descanso: [
    { label: "Proteína", value: "4 palmas", detail: "El músculo se construye también hoy" },
    { label: "Hidratos", value: "1-2 puños", detail: "Sobre todo legumbre" },
    { label: "Verdura", value: "5+ puños", detail: "Llena el plato de verdura" },
    { label: "Grasa buena", value: "3 pulgares", detail: "Aceite de oliva y frutos secos" },
  ],
};

const PLATE: Record<NutriKind, { veg: number; prot: number; carb: number }> = {
  fuerza: { veg: 0.5, prot: 0.25, carb: 0.25 },
  caminar: { veg: 0.5, prot: 0.3, carb: 0.2 },
  descanso: { veg: 0.6, prot: 0.3, carb: 0.1 },
};

const TOMAS: Record<NutriKind, { title: string; detail: string }[]> = {
  fuerza: [
    {
      title: "Antes de entrenar",
      detail:
        "No entrenes en ayunas si te suele bajar el azúcar. Algo ligero 30-60 min antes: yogur natural con un poco de avena, o una tostada integral con queso fresco. Si la glucosa está por debajo de 100 mg/dl, toma una pieza de fruta antes de empezar.",
    },
    {
      title: "Después de entrenar",
      detail:
        "La toma más importante: 30-40 g de proteína (huevos, queso fresco, yogur griego natural o skyr) con un puño de hidrato integral y una fruta.",
    },
    {
      title: "Comida",
      detail:
        "Medio plato de verdura, una palma de proteína y un puño de hidrato (legumbre, patata cocida o arroz integral). Después, paseo de 10-15 min.",
    },
    {
      title: "Merienda",
      detail: "Proteína láctea (yogur natural o queso fresco) y un puñado pequeño de frutos secos sin sal.",
    },
    {
      title: "Cena",
      detail: "Verdura y proteína ligera (pescado, huevos o pulpo). Hidrato pequeño o ninguno.",
    },
  ],
  caminar: [
    {
      title: "Desayuno",
      detail: "Proteína (huevos, yogur natural o queso fresco) con pan integral o avena y una fruta entera.",
    },
    {
      title: "Comida",
      detail:
        "Medio plato de verdura, una palma de proteína y un puño de hidrato; hoy, mejor legumbre. Después, paseo de 10-15 min.",
    },
    {
      title: "Antes de caminar",
      detail: "Si vas a caminar mucho rato y tiendes a bajadas, lleva una fruta o unos frutos secos.",
    },
    {
      title: "Merienda",
      detail: "Yogur natural o queso fresco con unas nueces.",
    },
    {
      title: "Cena",
      detail: "Verdura y pescado o huevos. Sin hidrato o muy poco.",
    },
  ],
  descanso: [
    {
      title: "Desayuno",
      detail: "Proteína (huevos, yogur natural o queso fresco) y fruta; el pan integral, poco o nada.",
    },
    {
      title: "Comida",
      detail:
        "Verdura abundante, una palma de proteína y, si quieres hidrato, un puño pequeño de legumbre. Paseo tranquilo después.",
    },
    {
      title: "Merienda",
      detail: "Solo si hay hambre: yogur natural o queso fresco.",
    },
    {
      title: "Cena",
      detail: "Verdura y proteína ligera. Es el día con menos hidratos.",
    },
  ],
};

const NUTRI_DAYS: { focus: string; stars: string[] }[] = [
  {
    focus:
      "Hoy tren superior: proteína en cada toma y el hidrato bueno, sobre todo alrededor del entreno.",
    stars: ["Huevos", "Pollo o pavo", "Merluza", "Avena", "Pan integral", "Grelos", "Yogur natural", "Nueces"],
  },
  {
    focus: "Día de legumbre y pescado azul: fibra, omega 3 y saciedad para caminar con energía.",
    stars: ["Lentejas o garbanzos", "Sardinas o xarda", "Berza", "Pimiento y tomate", "Queso fresco", "Manzana o pera", "Aceite de oliva"],
  },
  {
    focus:
      "Hoy piernas, el entreno que más gasta: un poco más de hidrato integral y buena proteína para recuperar.",
    stars: ["Pulpo", "Ternera gallega magra", "Arroz integral o patata cocida", "Judías verdes", "Huevos", "Kiwi", "Skyr o yogur griego natural", "Almendras"],
  },
  {
    focus: "Descanso activo: menos hidratos, mucha verdura y la proteína de siempre.",
    stars: ["Merluza o rape", "Garbanzos (puño pequeño)", "Coliflor o brócoli", "Ensalada", "Queso fresco", "Nueces"],
  },
  {
    focus: "Cuerpo completo: proteína repartida en 4 tomas y legumbre en la comida.",
    stars: ["Huevos", "Pollo", "Fabas o alubias", "Quinoa o arroz integral", "Grelos", "Yogur natural", "Frutos rojos", "Aceite de oliva"],
  },
  {
    focus: "Caminata larga: pescado azul, fruta entera y agua. Lleva algo por si te baja el azúcar.",
    stars: ["Bonito o caballa", "Mejillones", "Patata cocida", "Ensalada", "Naranja o manzana", "Frutos secos sin sal"],
  },
  {
    focus: "Descanso: verdura de temporada y proteína ligera. Ojo con postres, pan y vino en la comida familiar.",
    stars: ["Pescado blanco o pulpo", "Huevos", "Berza, grelos o calabaza", "Lentejas", "Queso fresco", "Nueces"],
  },
];

const LIMITAR: { title: string; detail: string }[] = [
  { title: "Azúcar y dulces", detail: "Bollos, galletas, refrescos y zumos, aunque sean naturales: suben la glucosa de golpe." },
  { title: "Harinas refinadas", detail: "Pan blanco, pasta y arroz blancos: cámbialos por integrales y en su ración de puño." },
  { title: "Ultraprocesados", detail: "Precocinados, snacks, embutidos y salsas de bote." },
  { title: "Alcohol", detail: "Frena la pérdida de grasa, sube la tensión y puede bajar el azúcar horas después." },
  { title: "Sal", detail: "Por tu tensión: no añadas sal en la mesa y cuidado con quesos curados, conservas y embutido." },
  { title: "Fritos y rebozados", detail: "Mejor plancha, horno, vapor o cocido, con aceite de oliva en crudo." },
];

const NUTRI_ITEMS: { id: string; label: string }[] = [
  { id: "proteina", label: "Proteína en cada comida (una palma)" },
  { id: "verdura", label: "Verdura en comida y cena (medio plato)" },
  { id: "integral", label: "Hidratos integrales y en su ración" },
  { id: "legumbre", label: "Legumbre" },
  { id: "pescado", label: "Pescado" },
  { id: "agua", label: "2 litros de agua" },
  { id: "sin-dulces", label: "Sin dulces ni ultraprocesados" },
  { id: "sin-alcohol", label: "Sin alcohol" },
  { id: "paseo", label: "Paseo después de comer o cenar" },
  { id: "sal", label: "Sin sal añadida en la mesa" },
];

function nutriScore(logs: NutriLog[], date: string): number {
  return logs.find((l) => l.date === date)?.items.length ?? 0;
}

function nutriStreak(logs: NutriLog[], today: string): number {
  let cursor = nutriScore(logs, today) >= NUTRI_GOOD ? today : addDays(today, -1);
  let count = 0;
  while (nutriScore(logs, cursor) >= NUTRI_GOOD) {
    count += 1;
    cursor = addDays(cursor, -1);
  }
  return count;
}

function PlateSvg({ kind, size }: { kind: NutriKind; size: number }) {
  const theme = useGrokTheme();
  const p = PLATE[kind];
  const colors = [
    theme.dataviz.categorical[2] ?? theme.dataviz.other,
    theme.dataviz.categorical[0] ?? theme.dataviz.other,
    theme.dataviz.categorical[1] ?? theme.dataviz.other,
  ];
  const parts = [p.veg, p.prot, p.carb];
  const c = size / 2;
  const r = size / 2 - 6;
  let acc = 0;
  const paths = parts.map((frac, i) => {
    const a0 = acc * 2 * Math.PI - Math.PI / 2;
    acc += frac;
    const a1 = acc * 2 * Math.PI - Math.PI / 2;
    const large = frac > 0.5 ? 1 : 0;
    const d = `M ${c} ${c} L ${c + r * Math.cos(a0)} ${c + r * Math.sin(a0)} A ${r} ${r} 0 ${large} 1 ${c + r * Math.cos(a1)} ${c + r * Math.sin(a1)} Z`;
    return <path key={i} d={d} fill={colors[i]} stroke="#FFFFFF" strokeWidth={2} />;
  });
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label="Método del plato" style={{ flexShrink: 0 }}>
      <circle cx={c} cy={c} r={c - 1} fill={theme.fill.secondary} />
      {paths}
    </svg>
  );
}

function PlateLegend({ kind }: { kind: NutriKind }) {
  const theme = useGrokTheme();
  const p = PLATE[kind];
  const rows = [
    { label: "Verdura", frac: p.veg, color: theme.dataviz.categorical[2] ?? theme.dataviz.other },
    { label: "Proteína", frac: p.prot, color: theme.dataviz.categorical[0] ?? theme.dataviz.other },
    { label: "Hidrato integral", frac: p.carb, color: theme.dataviz.categorical[1] ?? theme.dataviz.other },
  ];
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 6, fontFamily: theme.font.family }}>
      {rows.map((row) => (
        <div key={row.label} style={{ display: "flex", alignItems: "center", gap: 8, ...theme.font.subtext, color: theme.text.primary }}>
          <span style={{ width: 12, height: 12, borderRadius: theme.radius.full, background: row.color, display: "inline-block" }} />
          {`${row.label} · ${Math.round(row.frac * 100)} %`}
        </div>
      ))}
    </div>
  );
}

function NutriMini({ dayIdx }: { dayIdx: number }) {
  const theme = useGrokTheme();
  const kind = nutriKind(WEEK_PLAN[dayIdx].kind);
  const info = NUTRI_DAYS[dayIdx];
  return (
    <div
      style={{
        border: `1px solid ${theme.fill.secondary}`,
        borderRadius: theme.radius.xl,
        padding: 14,
        margin: "8px 0",
        fontFamily: theme.font.family,
      }}
    >
      <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{`Nutrición · ${NUTRI_KIND_LABEL[kind]}`}</div>
      <div style={{ display: "flex", gap: 12, alignItems: "center", marginTop: 6 }}>
        <PlateSvg kind={kind} size={64} />
        <div style={{ ...theme.font.subtext, color: theme.text.primary }}>{info.focus}</div>
      </div>
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 10 }}>
        {HANDS[kind].map((h) => (
          <div key={h.label} style={{ background: theme.fill.secondary, borderRadius: 10, padding: "6px 8px" }}>
            <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{h.label}</div>
            <div style={{ ...theme.font.subtext, color: theme.text.primary, fontWeight: theme.weight.semibold }}>{h.value}</div>
          </div>
        ))}
      </div>
      {kind === "fuerza" ? (
        <div style={{ ...theme.font.caption, color: theme.text.secondary, marginTop: 8 }}>
          Después: 30-40 g de proteína + integral.
        </div>
      ) : null}
    </div>
  );
}

function NutricionPanel({
  weights,
  nutri,
  setNutri,
}: {
  weights: WeightEntry[];
  nutri: NutriLog[];
  setNutri: Setter<NutriLog[]>;
}) {
  const theme = useGrokTheme();
  const today = todayISO();
  const todayIdx = daysBetween(mondayOf(today), today);
  const [dayPick, setDayPick] = useState<number>(todayIdx);
  const day = WEEK_PLAN[dayPick];
  const kind = nutriKind(day.kind);
  const info = NUTRI_DAYS[dayPick];
  const [which, setWhich] = useState<"hoy" | "ayer">("hoy");
  const date = which === "hoy" ? today : addDays(today, -1);
  const checked = nutri.find((l) => l.date === date)?.items ?? [];
  const score = checked.length;
  const streak = nutriStreak(nutri, today);

  function toggleItem(id: string, on: boolean) {
    setNutri((prev) => {
      const cur = prev.find((l) => l.date === date)?.items ?? [];
      const items = on ? cur.filter((x) => x !== id).concat(id) : cur.filter((x) => x !== id);
      return [...prev.filter((l) => l.date !== date), { date, items }].sort((a, b) =>
        a.date < b.date ? -1 : 1,
      );
    });
  }

  const sorted = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const latest = sorted.length ? sorted[sorted.length - 1] : { date: GOAL_START_DATE, kg: GOAL_START_KG };
  const totalToLose = GOAL_START_KG - GOAL_KG;
  const lost = GOAL_START_KG - latest.kg;
  const ratio = Math.max(0, Math.min(1, lost / totalToLose));
  const weeksElapsed = Math.max(0, daysBetween(GOAL_START_DATE, today) / 7);
  const expected = Math.max(GOAL_KG, GOAL_START_KG - GOAL_RATE * weeksElapsed);
  const eta = addDays(GOAL_START_DATE, Math.ceil(totalToLose / GOAL_RATE) * 7);
  const onTrack = latest.kg <= expected + 0.3;
  const fmt = (n: number) => n.toFixed(1).replace(".", ",");

  return (
    <Cols
      left={
        <>
<Panel o={1} heading="Nutrición del día" id="nutri-dia">
        <More label="Cómo medir con la mano">
          <Text>
            No son menús: son los tipos de alimentos y las raciones que te tocan cada día según el
            entreno. Una palma de proteína, un puño de hidrato o verdura y un pulgar de grasa.
          </Text>
        </More>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(7, 1fr)", gap: 4 }}>
          {WEEK_PLAN.map((d, i) => {
            const selected = i === dayPick;
            const isToday = i === todayIdx;
            return (
              <button
                key={d.short}
                type="button"
                onClick={() => setDayPick(i)}
                aria-label={`${DAY_NAMES[i]}: ${d.title}`}
                style={{
                  cursor: "pointer",
                  textAlign: "center",
                  padding: "8px 0",
                  borderRadius: 12,
                  background: selected ? markColor(0, theme) : theme.fill.secondary,
                  color: selected ? "#FFFFFF" : theme.text.primary,
                  border: isToday ? `2px solid ${theme.text.primary}` : "2px solid transparent",
                  fontFamily: theme.font.family,
                }}
              >
                <div style={{ ...theme.font.caption, fontWeight: theme.weight.semibold }}>{d.short}</div>
                <div style={{ fontSize: 18, lineHeight: "24px" }}>
                  {d.kind === "walk" ? "🚶" : d.kind === "rest" ? "💤" : "💪"}
                </div>
                <div style={{ fontSize: 10, lineHeight: "12px", minHeight: 12, fontWeight: 700 }}>
                  {isToday ? "HOY" : ""}
                </div>
              </button>
            );
          })}
        </div>
        <div
          style={{
            ...theme.font.heading3,
            color: theme.text.primary,
            fontWeight: theme.weight.semibold,
            fontFamily: theme.font.family,
            marginTop: 8,
          }}
        >
          {`${DAY_NAMES[dayPick]} · ${day.title}`}
        </div>
        <Text>{info.focus}</Text>
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
          <PlateSvg kind={kind} size={130} />
          <PlateLegend kind={kind} />
        </div>
        <Metrics
          metrics={HANDS[kind].map((h) => ({ value: h.value, label: h.label, detail: h.detail }))}
        />
        <div style={{ marginTop: 12 }}>
          <Eyebrow>Estrellas de hoy</Eyebrow>
        </div>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          {info.stars.map((s) => (
            <span
              key={s}
              style={{
                ...theme.font.subtext,
                fontFamily: theme.font.family,
                color: theme.text.accentDeep,
                background: theme.fill.accentSubtle,
                borderRadius: theme.radius.full,
                padding: "4px 10px",
              }}
            >
              {s}
            </span>
          ))}
        </div>
      </Panel>
<Panel o={2} heading="Cómo repartirlo" id="nutri-tomas" collapsible>
        <Steps steps={TOMAS[kind]} />
        <Hint>Agua 2 L · camina 10-15 min tras comer</Hint>
      </Panel>
<Panel o={5} heading="Qué limitar" id="nutri-limitar" collapsible>
        <Steps steps={LIMITAR} />
      </Panel>
        </>
      }
      right={
        <>
<Panel o={3} heading="Hábitos del día" id="nutri-check">
        <Segmented
          options={[
            { value: "hoy", label: "Hoy" },
            { value: "ayer", label: "Ayer" },
          ]}
          value={which}
          onChange={setWhich}
        />
        <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap", marginTop: 8 }}>
          <ProgressRing
            ratio={score / NUTRI_ITEMS.length}
            color={score >= NUTRI_GOOD ? (theme.dataviz.categorical[2] ?? theme.dataviz.other) : markColor(0, theme)}
            size={120}
            thickness={10}
            valueText={`${score}/${NUTRI_ITEMS.length}`}
            caption="Puntos"
          />
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            <Status tone={score >= NUTRI_GOOD ? "success" : "neutral"}>
              {score >= NUTRI_GOOD ? "¡Día redondo!" : `Te faltan ${NUTRI_GOOD - score} para un buen día`}
            </Status>
            <Status tone={streak > 0 ? "success" : "neutral"}>
              {streak === 1 ? "Racha: 1 día" : `Racha: ${streak} días`}
            </Status>
            <div style={{ display: "flex", gap: 4 }}>
              {Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => {
                const s = nutriScore(nutri, d);
                return (
                  <span
                    key={d}
                    title={`${formatDay(d)}: ${s}/${NUTRI_ITEMS.length}`}
                    style={{
                      width: 14,
                      height: 14,
                      borderRadius: theme.radius.full,
                      display: "inline-block",
                      background:
                        s >= NUTRI_GOOD
                          ? (theme.dataviz.categorical[2] ?? theme.dataviz.other)
                          : s > 0
                            ? theme.dataviz.other
                            : theme.fill.secondary,
                    }}
                  />
                );
              })}
            </div>
          </div>
        </div>
        {NUTRI_ITEMS.map((item) => (
          <Toggle
            key={`${date}-${item.id}`}
            label={item.label}
            value={checked.includes(item.id)}
            onChange={(on) => toggleItem(item.id, on)}
          />
        ))}
        <Hint>{`Buen día: ${NUTRI_GOOD}/${NUTRI_ITEMS.length} · legumbre 3-4 y pescado 4+ por semana`}</Hint>
      </Panel>
<Panel o={4} heading="Meta de peso" id="nutri-meta">
        <Metrics
          metrics={[
            { value: formatKg(latest.kg), label: "Peso actual", detail: formatDayYear(latest.date) },
            { value: formatKg(GOAL_KG), label: "Meta inicial", detail: `Hacia el ${formatDayYear(eta)}` },
            {
              value: `${lost >= 0 ? "−" : "+"}${fmt(Math.abs(lost))} kg`,
              label: "Desde el inicio",
              detail: `Inicio ${fmt(GOAL_START_KG)} kg`,
            },
            { value: formatKg(expected), label: "Ritmo esperado hoy", detail: "−0,5 kg por semana" },
          ]}
        />
        <div style={{ height: 10, borderRadius: theme.radius.full, background: theme.fill.secondary, overflow: "hidden", marginTop: 8 }}>
          <div style={{ width: `${Math.round(ratio * 100)}%`, height: "100%", background: markColor(0, theme) }} />
        </div>
        <Hint>{`${Math.round(ratio * 100)} % · ${onTrack ? "a buen ritmo" : "algo por detrás"}`}</Hint>
        <More>
          <Text>
            {onTrack
              ? "Vas a buen ritmo: sigue así."
              : "Vas algo por detrás: revisa raciones de hidrato y dulces, y no te saltes los paseos."}
            {" Medio kilo por semana es lo sensato para perder grasa sin perder músculo. Pésate en ayunas y el mismo día de la semana."}
          </Text>
        </More>
      </Panel>
<Item o={6}>
<MedNote full="Estas pautas no sustituyen a tu médico ni a tu endocrino. Si vuelves a tomar Ozempic o cambias de medicación para la diabetes o la tensión, consúltalo antes: puede cambiar tu apetito y el riesgo de bajadas de azúcar.">
        Orientativo: no sustituye a tu médico.
      </MedNote>
</Item>
        </>
      }
    />
  );
}

type MealId = "desayuno" | "media" | "comida" | "merienda" | "cena";
// [nombre, kcal, proteína, hidratos, grasa] por 100 g (o 100 ml) y raciones "etiqueta:gramos;..."
type FoodRow = [string, number, number, number, number, string];
type Food = {
  key: string;
  name: string;
  norm: string;
  per100: boolean;
  kcal: number;
  p: number;
  c: number;
  f: number;
  portions: { label: string; grams: number }[];
  custom?: boolean;
};
type CalEntry = {
  id: string;
  date: string;
  meal: MealId;
  name: string;
  amount: string;
  kcal: number;
  p: number;
  c: number;
  f: number;
};
type CustomFood = { id: string; name: string; kcal: number; p: number; c: number };
type FavItem = { name: string; amount: string; kcal: number; p: number; c: number; f: number };
type FavMeal = { id: string; name: string; items: FavItem[] };
type WaterLog = { date: string; glasses: number };

const MEALS: { id: MealId; label: string; icon: string }[] = [
  { id: "desayuno", label: "Desayuno", icon: "☕" },
  { id: "media", label: "Media mañana", icon: "🍎" },
  { id: "comida", label: "Comida", icon: "🍽️" },
  { id: "merienda", label: "Merienda", icon: "🥛" },
  { id: "cena", label: "Cena", icon: "🌙" },
];

const FOODS: FoodRow[] = [
  // Pan, cereales y tubérculos
  ["Pan blanco (barra)", 261, 8.5, 51.5, 1.6, "1 rebanada:30;1/4 de barra:60;Bocadillo:100"],
  ["Pan integral", 252, 12.4, 42.7, 3.5, "1 rebanada:30;Bocadillo:80"],
  ["Pan de centeno", 259, 8.5, 48.3, 3.3, "1 rebanada:30"],
  ["Pan de molde integral", 252, 12.4, 42.7, 3.5, "1 rebanada:25;2 rebanadas:50"],
  ["Copos de avena", 379, 13.2, 67.7, 6.5, "3 cucharadas:30;1 taza pequeña:40"],
  ["Cereales de desayuno (copos de maíz)", 357, 7.5, 84, 0.4, "1 bol:30"],
  ["Galletas María", 436, 7, 74, 12, "4 galletas:28"],
  ["Croissant", 406, 8.2, 45.8, 21, "1 unidad:60"],
  ["Magdalena", 430, 6, 50, 23, "1 unidad:30"],
  ["Arroz blanco cocido", 130, 2.7, 28.2, 0.3, "1 puño:150;1 plato:200"],
  ["Arroz integral cocido", 123, 2.7, 25.6, 1, "1 puño:150;1 plato:200"],
  ["Arroz blanco crudo", 360, 6.6, 79, 0.6, "1 ración:80"],
  ["Pasta cocida", 158, 5.8, 30.9, 0.9, "1 puño:150;1 plato:200"],
  ["Pasta integral cocida", 149, 6, 30.1, 1.7, "1 puño:150;1 plato:200"],
  ["Pasta cruda", 371, 13, 75, 1.5, "1 ración:80"],
  ["Quinoa cocida", 120, 4.4, 21.3, 1.9, "1 puño:150"],
  ["Cuscús cocido", 112, 3.8, 23.2, 0.2, "1 puño:150"],
  ["Patata cocida", 87, 1.9, 20.1, 0.1, "1 mediana:150;1 puño:130"],
  ["Patatas fritas (caseras)", 312, 3.4, 41.4, 14.7, "1 ración:120"],
  ["Patatas fritas de bolsa", 536, 7, 53, 35, "1 bolsa pequeña:40"],
  ["Boniato asado", 90, 2, 20.7, 0.2, "1 mediano:150"],
  ["Castañas asadas", 245, 3.2, 53, 2.2, "10 castañas:85"],
  ["Harina de trigo", 364, 10.3, 76.3, 1, "1 cucharada:10"],
  ["Tortilla de trigo (wrap)", 306, 8.3, 50, 8, "1 unidad:60"],
  ["Pizza de queso", 266, 11, 33, 10, "1 porción:110"],
  ["Empanada gallega de atún", 211, 7, 28, 7.8, "1 porción:150"],
  // Legumbres
  ["Lentejas cocidas", 116, 9, 20.1, 0.4, "1 puño:150;1 plato:250"],
  ["Garbanzos cocidos", 164, 8.9, 27.4, 2.6, "1 puño:150;1 plato:250"],
  ["Alubias / fabas blancas cocidas", 139, 9.7, 25.1, 0.4, "1 puño:150;1 plato:250"],
  ["Alubias rojas cocidas", 127, 8.7, 22.8, 0.5, "1 puño:150;1 plato:250"],
  ["Guisantes cocidos", 84, 5.4, 15.6, 0.2, "1 ración:100"],
  ["Lentejas crudas", 352, 24.6, 63.4, 1.1, "1 ración:70"],
  ["Garbanzos crudos", 378, 20.5, 63, 6, "1 ración:70"],
  ["Hummus", 166, 7.9, 14.3, 9.6, "2 cucharadas:30"],
  ["Lentejas estofadas", 117, 5.7, 16.9, 3.4, "1 plato:320"],
  ["Fabada", 182, 10.6, 16.2, 8.5, "1 plato:300"],
  ["Caldo gallego", 62, 3, 9.2, 1.7, "1 plato:345;1 taza:250"],
  // Huevos y lácteos
  ["Huevo", 143, 12.6, 0.7, 9.5, "1 huevo M:55;1 huevo L:65;2 huevos:120"],
  ["Clara de huevo", 52, 10.9, 0.7, 0.2, "1 clara:33;3 claras:100"],
  ["Tortilla francesa", 154, 10.6, 0.6, 11.7, "De 2 huevos:120"],
  ["Tortilla de patatas", 197, 6.4, 13.4, 13.1, "1 pincho:120;1/4 de tortilla:150"],
  ["Leche entera", 61, 3.2, 4.8, 3.3, "1 vaso:250;1 chorrito:30"],
  ["Leche semidesnatada", 46, 3.3, 4.8, 1.6, "1 vaso:250;1 chorrito:30"],
  ["Leche desnatada", 34, 3.4, 5, 0.1, "1 vaso:250;1 chorrito:30"],
  ["Bebida de soja sin azúcar", 33, 3, 0.5, 1.8, "1 vaso:250"],
  ["Café con leche (semidesnatada, sin azúcar)", 23, 1.7, 2.4, 0.8, "1 taza:200;1 tazón:300"],
  ["Café solo / cortado", 2, 0.1, 0, 0, "1 taza:50"],
  ["Yogur natural", 61, 3.5, 4.7, 3.3, "1 yogur:125"],
  ["Yogur natural desnatado", 56, 5.7, 7.7, 0.2, "1 yogur:125"],
  ["Yogur griego natural", 139, 3.5, 4.4, 10, "1 yogur:125"],
  ["Skyr natural", 63, 11, 4, 0.2, "1 tarrina:150"],
  ["Queso fresco batido 0%", 46, 8, 3.5, 0.2, "3 cucharadas:100;1 tarrina:250"],
  ["Queso fresco (Burgos)", 175, 13, 3, 12, "1 tarrina:75;1 trozo:50"],
  ["Requesón / cottage", 98, 11.1, 3.4, 4.3, "3 cucharadas:100"],
  ["Queso Tetilla", 340, 19.7, 1.9, 28.2, "1 cuña:40;1 loncha:20"],
  ["Queso San Simón da Costa", 372, 23.3, 1.7, 30.3, "1 cuña:40;1 loncha:20"],
  ["Queso semicurado", 380, 25, 0.5, 31, "1 cuña:40;1 loncha:20"],
  ["Queso curado (manchego)", 440, 27, 0.5, 36, "1 cuña:40;1 loncha:20"],
  ["Queso en lonchas (edam)", 357, 25, 1.4, 27.8, "1 loncha:20"],
  ["Queso en lonchas light Larsa", 287, 28, 1, 19, "1 loncha:21;2 lonchas:42"],
  ["Mozzarella", 300, 22.2, 2.2, 22.4, "1/2 bola:60"],
  ["Queso parmesano rallado", 392, 35.8, 3.2, 25.8, "1 cucharada:10"],
  ["Mantequilla", 717, 0.9, 0.1, 81, "1 porción:10"],
  // Carnes y embutidos
  ["Pechuga de pollo a la plancha", 165, 31, 0, 3.6, "1 filete:150;1 palma:120"],
  ["Muslo de pollo asado (sin piel)", 179, 24.8, 0, 8.2, "1 muslo:100"],
  ["Pollo asado con piel", 239, 27.3, 0, 13.6, "1/4 de pollo:250"],
  ["Pechuga de pavo a la plancha", 147, 30.1, 0, 2.1, "1 filete:150;1 palma:120"],
  ["Fiambre de pechuga de pavo", 100, 18, 2, 2, "2 lonchas:30"],
  ["Filete de ternera a la plancha", 147, 25.3, 0, 5.3, "1 filete:150;1 palma:120"],
  ["Carne picada de ternera (15 % grasa, cocinada)", 250, 25.9, 0, 15.4, "1 ración:120;1 hamburguesa:100"],
  ["Lomo / solomillo de cerdo magro", 143, 26.2, 0, 3.5, "1 filete:150;1 palma:120"],
  ["Chuletas de cordero", 203, 27.8, 0, 9.3, "1 ración:180"],
  ["Conejo asado", 197, 29, 0, 8.1, "1 ración:150"],
  ["Lacón", 349, 21.5, 0, 29.2, "3 lonchas:50;1 ración:100"],
  ["Jamón serrano", 241, 30.5, 0, 13.3, "3 lonchas:30"],
  ["Jamón cocido (york)", 110, 18, 1.5, 3.5, "2 lonchas:30"],
  ["Chorizo", 455, 24, 2, 39, "3 rodajas:20;1 ración:50"],
  ["Bacon", 541, 37, 1.4, 42, "2 tiras:20"],
  ["Salchichas tipo frankfurt", 290, 11, 4, 26, "1 salchicha:45"],
  // Pescado y marisco
  ["Merluza a la plancha", 78, 17.2, 0, 0.8, "1 filete:150;1 rodaja:180"],
  ["Bacalao (fresco o desalado)", 82, 17.8, 0, 0.7, "1 lomo:150"],
  ["Rape", 76, 14.5, 0, 1.5, "1 ración:150"],
  ["Gallo / lenguado", 70, 12.4, 0, 1.9, "1 pieza:150"],
  ["Dorada al horno", 110, 20, 0, 3.5, "1 pieza:200"],
  ["Lubina", 97, 18.4, 0, 2, "1 pieza:200"],
  ["Trucha", 141, 19.9, 0, 6.2, "1 pieza:150"],
  ["Salmón", 208, 20, 0, 13, "1 lomo:150"],
  ["Sardinas", 208, 24.6, 0, 11.5, "4 sardinas:100;1 lata escurrida:85"],
  ["Caballa / xarda", 205, 18.6, 0, 13.9, "1 pieza:150"],
  ["Bonito / atún fresco", 144, 23.3, 0, 4.9, "1 rodaja:150"],
  ["Atún en lata al natural", 116, 25.5, 0, 0.8, "1 lata escurrida:56"],
  ["Atún en lata en aceite (escurrido)", 198, 29.1, 0, 8.2, "1 lata escurrida:56"],
  ["Pulpo cocido", 164, 29.8, 4.4, 2.1, "1 ración:150"],
  ["Pulpo á feira (con patata y aceite)", 125, 12, 7, 5.5, "1 ración:200"],
  ["Mejillones cocidos", 172, 23.8, 7.4, 4.5, "10 mejillones (carne):70"],
  ["Almejas cocidas", 148, 25.5, 5.1, 2, "1 ración:100"],
  ["Gambas / langostinos cocidos", 99, 24, 0.2, 0.3, "1 ración:100"],
  ["Calamar / chipirón", 92, 15.6, 3.1, 1.4, "1 ración:150"],
  ["Calamares a la romana", 170, 17.4, 7.9, 7.3, "1 ración:150"],
  ["Sepia", 79, 16.2, 0.8, 0.7, "1 ración:150"],
  ["Surimi", 95, 7.6, 15, 0.5, "4 barritas:60"],
  // Verduras y platos de verdura
  ["Grelos cocidos", 20, 1.1, 4.4, 0.2, "1 plato:200;1 puño:100"],
  ["Berza / repollo cocido", 23, 1.3, 5.5, 0.1, "1 plato:200;1 puño:100"],
  ["Repollo crudo", 25, 1.3, 5.8, 0.1, "1 puño:80"],
  ["Brócoli cocido", 35, 2.4, 7.2, 0.4, "1 plato:200;1 puño:100"],
  ["Coliflor cocida", 23, 1.8, 4.1, 0.5, "1 plato:200;1 puño:100"],
  ["Judías verdes cocidas", 35, 1.9, 7.9, 0.3, "1 plato:200;1 puño:100"],
  ["Espinacas cocidas", 23, 3, 3.8, 0.3, "1 plato:200"],
  ["Acelgas cocidas", 20, 1.9, 4.1, 0.1, "1 plato:200"],
  ["Lechuga", 15, 1.4, 2.9, 0.2, "1 plato de ensalada:100"],
  ["Tomate", 18, 0.9, 3.9, 0.2, "1 mediano:120"],
  ["Pimiento rojo", 31, 1, 6, 0.3, "1 mediano:150"],
  ["Pimiento verde", 20, 0.9, 4.6, 0.2, "1 mediano:120"],
  ["Cebolla", 40, 1.1, 9.3, 0.1, "1 mediana:110"],
  ["Zanahoria", 41, 0.9, 9.6, 0.2, "1 mediana:70"],
  ["Calabacín", 17, 1.2, 3.1, 0.3, "1 mediano:200"],
  ["Berenjena", 25, 1, 5.9, 0.2, "1 mediana:250"],
  ["Pepino", 15, 0.7, 3.6, 0.1, "1/2 pepino:100"],
  ["Champiñones", 22, 3.1, 3.3, 0.3, "1 ración:100"],
  ["Calabaza", 26, 1, 6.5, 0.1, "1 ración:150"],
  ["Puerro", 61, 1.5, 14.2, 0.3, "1 mediano:90"],
  ["Espárragos verdes", 20, 2.2, 3.9, 0.1, "1 manojo:150"],
  ["Alcachofa cocida", 51, 2.9, 11.4, 0.3, "2 alcachofas:120"],
  ["Ensalada mixta (con atún y huevo)", 83, 4.9, 3.6, 5.6, "1 plato:250"],
  ["Ensaladilla rusa", 183, 4.8, 12, 12.9, "1 ración:200"],
  ["Crema de verduras", 53, 1.1, 6.1, 2.9, "1 bol:300"],
  ["Gazpacho", 36, 0.8, 4, 2, "1 vaso:250"],
  ["Tomate frito", 80, 1.5, 10, 3.5, "2 cucharadas:30"],
  // Fruta
  ["Manzana", 52, 0.3, 13.8, 0.2, "1 mediana:180"],
  ["Pera", 57, 0.4, 15.2, 0.1, "1 mediana:170"],
  ["Plátano", 89, 1.1, 22.8, 0.3, "1 mediano (pelado):120"],
  ["Naranja", 47, 0.9, 11.8, 0.1, "1 mediana (pelada):150"],
  ["Mandarina", 53, 0.8, 13.3, 0.3, "1 unidad (pelada):75"],
  ["Kiwi", 61, 1.1, 14.7, 0.5, "1 unidad:75"],
  ["Fresas", 32, 0.7, 7.7, 0.3, "1 bol:150"],
  ["Arándanos / frutos rojos", 57, 0.7, 14.5, 0.3, "1 puñado:80"],
  ["Cerezas", 63, 1.1, 16, 0.2, "1 bol:150"],
  ["Uvas", 69, 0.7, 18.1, 0.2, "1 racimo pequeño:100"],
  ["Melón", 34, 0.8, 8.2, 0.2, "1 tajada:200"],
  ["Sandía", 30, 0.6, 7.6, 0.2, "1 tajada:250"],
  ["Melocotón", 39, 0.9, 9.5, 0.3, "1 mediano:150"],
  ["Piña", 50, 0.5, 13.1, 0.1, "1 rodaja:100"],
  ["Higos", 74, 0.8, 19.2, 0.3, "2 higos:100"],
  ["Aguacate", 160, 2, 8.5, 14.7, "1/2 aguacate:70"],
  ["Pasas", 299, 3.1, 79, 0.5, "1 puñado:30"],
  ["Zumo de naranja", 45, 0.7, 10.4, 0.2, "1 vaso:200"],
  // Frutos secos, grasas y dulces
  ["Nueces", 654, 15.2, 13.7, 65.2, "1 puñado:30;3 nueces:15"],
  ["Almendras", 579, 21.2, 21.6, 49.9, "1 puñado:25"],
  ["Avellanas", 628, 15, 16.7, 60.8, "1 puñado:25"],
  ["Cacahuetes tostados", 585, 24.4, 21.3, 49.7, "1 puñado:30"],
  ["Pistachos (pelados)", 562, 20.2, 27.2, 45.3, "1 puñado:30"],
  ["Anacardos", 553, 18.2, 30.2, 43.9, "1 puñado:30"],
  ["Crema de cacahuete", 588, 25, 20, 50, "1 cucharada:15"],
  ["Aceite de oliva", 884, 0, 0, 100, "1 cucharada:10;1 cucharadita:5"],
  ["Aceitunas verdes", 145, 1, 3.8, 15.3, "10 aceitunas:40"],
  ["Mayonesa", 680, 1, 0.6, 75, "1 cucharada:15"],
  ["Chocolate negro 70 %", 598, 7.8, 45.9, 42.6, "1 onza:10;2 onzas:20"],
  ["Chocolate con leche", 535, 7.7, 59.4, 29.7, "1 onza:10"],
  ["Mermelada", 278, 0.4, 68.9, 0.1, "1 cucharada:15"],
  ["Miel", 304, 0.3, 82.4, 0, "1 cucharada:20"],
  ["Azúcar", 387, 0, 100, 0, "1 sobre:8;1 cucharadita:5"],
  // Bebidas (por 100 ml)
  ["Vino tinto", 85, 0.1, 2.6, 0, "1 copa:150;1 taza:100"],
  ["Vino blanco (Albariño, Ribeiro...)", 82, 0.1, 2.6, 0, "1 copa:150;1 taza:100"],
  ["Cerveza", 43, 0.5, 3.6, 0, "1 caña:200;1 tercio:330"],
  ["Cerveza sin alcohol", 24, 0.3, 5, 0, "1 caña:200;1 tercio:330"],
  ["Refresco de cola", 42, 0, 10.6, 0, "1 lata:330"],
  ["Refresco zero", 2, 0.1, 0.3, 0, "1 lata:330"],
  ["Orujo / licor (40 %)", 231, 0, 0, 0, "1 chupito:30"],
];

const EMPTY_CAL: CalEntry[] = [];
const EMPTY_CUSTOM: CustomFood[] = [];
const EMPTY_FAVS: FavMeal[] = [];
const EMPTY_WATER: WaterLog[] = [];
const EMPTY_NUTRI: NutriLog[] = [];
const EMPTY_GONE: string[] = [];
const CAL_HEIGHT = 180;
const CAL_AGE = 51;
const CAL_DEFICIT = 500;
const CAL_PROTEIN = 140;
const CAL_MIN = 1600;
const WATER_GOAL = 10;
const HC_MEAL_MAX = 60;
const CAL_FACTORS: Record<NutriKind, { factor: number; carbs: number }> = {
  fuerza: { factor: 1.45, carbs: 200 },
  caminar: { factor: 1.375, carbs: 170 },
  descanso: { factor: 1.3, carbs: 130 },
};

const CAL_TIPS: Record<NutriKind, string[]> = {
  fuerza: [
    "Hoy toca fuerza: reparte la proteína en 4 tomas y toma hidrato integral justo después de entrenar.",
    "Después del entreno, huevos o skyr con fruta: el músculo aprovecha mejor la proteína en las horas siguientes.",
    "Si te notas flojo o tembloroso entrenando, para y toma algo dulce. Mejor no entrenar en ayunas.",
  ],
  caminar: [
    "Día de caminar: sal 10-15 minutos después de la comida principal, es cuando más baja la glucosa.",
    "Hoy, legumbre en la comida: llena, tiene proteína y sube poco el azúcar.",
    "Lleva agua al caminar y, si el paseo es largo, una fruta por si acaso.",
  ],
  descanso: [
    "Descanso: menos hidratos, pero la misma proteína. El músculo se construye hoy.",
    "Día de descanso: llena medio plato de verdura (grelos, berza, brócoli) en comida y cena.",
    "Cuidado con el pan, el postre y el vino en las comidas largas: cuentan más de lo que parece.",
  ],
};

function normText(s: string): string {
  return s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

function parsePortions(s: string): { label: string; grams: number }[] {
  if (!s) return [];
  return s.split(";").map((part) => {
    const i = part.lastIndexOf(":");
    return { label: part.slice(0, i), grams: Number(part.slice(i + 1)) };
  });
}

const FOOD_LIST: Food[] = FOODS.map((row, i) => ({
  key: `f${i}`,
  name: row[0],
  norm: normText(row[0]),
  per100: true,
  kcal: row[1],
  p: row[2],
  c: row[3],
  f: row[4],
  portions: parsePortions(row[5]),
}));

function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
}

function weekdayIdx(iso: string): number {
  return daysBetween(mondayOf(iso), iso);
}

function calTargets(kind: NutriKind, kg: number) {
  const cfg = CAL_FACTORS[kind];
  const bmr = 10 * kg + 6.25 * CAL_HEIGHT - 5 * CAL_AGE + 5;
  const tdee = bmr * cfg.factor;
  const kcal = Math.max(CAL_MIN, Math.round((tdee - CAL_DEFICIT) / 10) * 10);
  const fat = Math.round((kcal - CAL_PROTEIN * 4 - cfg.carbs * 4) / 9);
  return { bmr: Math.round(bmr), tdee: Math.round(tdee), kcal, protein: CAL_PROTEIN, carbs: cfg.carbs, fat, factor: cfg.factor };
}

function defaultMeal(): MealId {
  const now = new Date();
  const h = now.getHours() + now.getMinutes() / 60;
  if (h < 10.5) return "desayuno";
  if (h < 13) return "media";
  if (h < 16.5) return "comida";
  if (h < 19.5) return "merienda";
  return "cena";
}

function n0(n: number): string {
  return Math.round(n).toLocaleString("es-ES");
}

function hcTone(c: number): "success" | "warning" | "danger" {
  if (c > HC_MEAL_MAX) return "danger";
  if (c > 45) return "warning";
  return "success";
}

function MacroBar({
  label,
  value,
  target,
  unit,
  color,
  note,
}: {
  label: string;
  value: number;
  target: number;
  unit: string;
  color: string;
  note?: string;
}) {
  const theme = useGrokTheme();
  const ratio = target > 0 ? Math.min(1, value / target) : 0;
  const over = value > target;
  return (
    <div style={{ fontFamily: theme.font.family, marginTop: 10 }}>
      <div style={{ display: "flex", justifyContent: "space-between", ...theme.font.subtext, color: theme.text.primary }}>
        <span style={{ fontWeight: theme.weight.semibold }}>{label}</span>
        <span>{`${n0(value)} / ${n0(target)} ${unit}${over ? " · pasado" : ""}`}</span>
      </div>
      <div style={{ height: 8, borderRadius: theme.radius.full, background: theme.fill.secondary, overflow: "hidden", marginTop: 4 }}>
        <div style={{ width: `${Math.round(ratio * 100)}%`, height: "100%", background: color }} />
      </div>
      {note ? <div style={{ ...theme.font.caption, color: theme.text.tertiary, marginTop: 2 }}>{note}</div> : null}
    </div>
  );
}

function CaloriasPanel({
  weights,
  entries,
  setEntries,
  water,
  setWater,
}: {
  weights: WeightEntry[];
  entries: CalEntry[];
  setEntries: Setter<CalEntry[]>;
  water: WaterLog[];
  setWater: Setter<WaterLog[]>;
}) {
  const theme = useGrokTheme();
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [custom, setCustom] = usePersistentCanvasState<CustomFood[]>("cal-custom", EMPTY_CUSTOM);
  const [favs, setFavs] = usePersistentCanvasState<FavMeal[]>("cal-favs", EMPTY_FAVS);
  const [meal, setMeal] = useState<MealId>(defaultMeal());
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<Food | null>(null);
  const [grams, setGrams] = useState("");
  const [amountLabel, setAmountLabel] = useState("");
  const [showCustom, setShowCustom] = useState(false);
  const [cName, setCName] = useState("");
  const [cKcal, setCKcal] = useState("");
  const [cProt, setCProt] = useState("");
  const [cCarb, setCCarb] = useState("");
  const [flash, setFlash] = useState("");

  const sortedW = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const kg = sortedW.length ? sortedW[sortedW.length - 1].kg : GOAL_START_KG;
  const kindFor = (iso: string) => nutriKind(WEEK_PLAN[weekdayIdx(iso)].kind);
  const kind = kindFor(date);
  const target = calTargets(kind, kg);

  const dayEntries = entries.filter((e) => e.date === date);
  const totals = dayEntries.reduce(
    (acc, e) => ({ kcal: acc.kcal + e.kcal, p: acc.p + e.p, c: acc.c + e.c, f: acc.f + e.f }),
    { kcal: 0, p: 0, c: 0, f: 0 },
  );
  const remaining = target.kcal - totals.kcal;
  const glasses = water.find((w) => w.date === date)?.glasses ?? 0;

  const allFoods = useMemo<Food[]>(
    () => [
      ...custom.map((cf) => ({
        key: cf.id,
        name: cf.name,
        norm: normText(cf.name),
        per100: false,
        kcal: cf.kcal,
        p: cf.p,
        c: cf.c,
        f: 0,
        portions: [
          { label: "1 ración", grams: 1 },
          { label: "2 raciones", grams: 2 },
        ],
        custom: true,
      })),
      ...FOOD_LIST,
      ...PRODUCT_FOODS,
    ],
    [custom],
  );
  const words = normText(query.trim()).split(/\s+/).filter(Boolean);
  const results =
    words.length && query.trim().length >= 2
      ? allFoods
          .filter((fd) => words.every((w) => fd.norm.includes(w)))
          .sort((a, b) => Number(!a.norm.startsWith(words[0])) - Number(!b.norm.startsWith(words[0])))
          .slice(0, 8)
      : [];

  const qty = Number(grams.replace(",", "."));
  const factor = picked ? (picked.per100 ? qty / 100 : qty) : 0;
  const preview = picked && qty > 0 ? Math.round(picked.kcal * factor) : 0;

  function pick(fd: Food) {
    setPicked(fd);
    setQuery("");
    const first = fd.portions[0];
    if (first) {
      setGrams(String(first.grams));
      setAmountLabel(first.label);
    } else {
      setGrams("100");
      setAmountLabel("");
    }
  }

  function addPicked() {
    if (!picked || !(qty > 0)) return;
    const amount = picked.per100
      ? amountLabel
        ? `${amountLabel} (${qty} g)`
        : `${qty} g`
      : amountLabel || `${qty} ración${qty === 1 ? "" : "es"}`;
    const entry: CalEntry = {
      id: newId(),
      date,
      meal,
      name: picked.name,
      amount,
      kcal: picked.kcal * factor,
      p: picked.p * factor,
      c: picked.c * factor,
      f: picked.f * factor,
    };
    setEntries((prev) => [...prev, entry]);
    setFlash(`Añadido: ${picked.name} · ${n0(entry.kcal)} kcal`);
    setPicked(null);
    setGrams("");
    setAmountLabel("");
  }

  const recents = useMemo(() => {
    const seen = new Set<string>();
    const out: CalEntry[] = [];
    for (const e of [...entries].reverse()) {
      const k = `${e.name}|${e.amount}`;
      if (seen.has(k)) continue;
      seen.add(k);
      out.push(e);
      if (out.length >= 6) break;
    }
    return out;
  }, [entries]);

  function addRecent(e: CalEntry) {
    setEntries((prev) => [...prev, { ...e, id: newId(), date, meal }]);
    setFlash(`Añadido: ${e.name} · ${n0(e.kcal)} kcal`);
  }

  function removeEntry(id: string) {
    setEntries((prev) => prev.filter((e) => e.id !== id));
  }

  function saveCustom() {
    const kcal = Number(cKcal.replace(",", "."));
    if (!cName.trim() || !(kcal > 0)) return;
    const cf: CustomFood = {
      id: newId(),
      name: cName.trim(),
      kcal,
      p: Number(cProt.replace(",", ".")) || 0,
      c: Number(cCarb.replace(",", ".")) || 0,
    };
    setCustom((prev) => [...prev, cf]);
    setCName("");
    setCKcal("");
    setCProt("");
    setCCarb("");
    setShowCustom(false);
    pick({
      key: cf.id,
      name: cf.name,
      norm: normText(cf.name),
      per100: false,
      kcal: cf.kcal,
      p: cf.p,
      c: cf.c,
      f: 0,
      portions: [{ label: "1 ración", grams: 1 }],
      custom: true,
    });
  }

  function removeCustom(id: string) {
    setCustom((prev) => prev.filter((cf) => cf.id !== id));
    if (picked?.key === id) setPicked(null);
  }

  function saveFav(m: MealId) {
    const items = dayEntries.filter((e) => e.meal === m);
    if (!items.length) return;
    const label = MEALS.find((x) => x.id === m)?.label ?? "Comida";
    const names = items.map((e) => e.name.split(" (")[0]).slice(0, 3).join(" + ");
    const fav: FavMeal = {
      id: newId(),
      name: `${label}: ${names}${items.length > 3 ? "…" : ""}`,
      items: items.map((e) => ({ name: e.name, amount: e.amount, kcal: e.kcal, p: e.p, c: e.c, f: e.f })),
    };
    setFavs((prev) => [...prev, fav]);
    setFlash("Guardada en favoritas ⭐");
  }

  function addFav(fav: FavMeal) {
    const rows: CalEntry[] = fav.items.map((it) => ({ ...it, id: newId(), date, meal }));
    setEntries((prev) => [...prev, ...rows]);
    setFlash(`Añadida «${fav.name}» · ${n0(fav.items.reduce((s, it) => s + it.kcal, 0))} kcal`);
  }

  function removeFav(id: string) {
    setFavs((prev) => prev.filter((f) => f.id !== id));
  }

  function setGlasses(n: number) {
    const v = Math.max(0, Math.min(16, n));
    setWater((prev) => [...prev.filter((w) => w.date !== date), { date, glasses: v }].sort((a, b) => (a.date < b.date ? -1 : 1)));
  }

  const tips = CAL_TIPS[kind];
  const tip = tips[Number(date.slice(8)) % tips.length];
  const history = Array.from({ length: 7 }, (_, i) => addDays(today, i - 6)).map((d) => ({
    date: d,
    kcal: entries.filter((e) => e.date === d).reduce((s, e) => s + e.kcal, 0),
    target: calTargets(kindFor(d), kg).kcal,
  }));
  const histMax = Math.max(...history.map((h) => Math.max(h.kcal, h.target * 1.15)));
  const blue = markColor(0, theme);
  const carbColor = theme.dataviz.categorical[1] ?? theme.dataviz.other;
  const fatColor = theme.dataviz.categorical[2] ?? theme.dataviz.other;
  const chip = (active: boolean) => ({
    border: "none",
    cursor: "pointer",
    borderRadius: theme.radius.full,
    padding: "6px 12px",
    background: active ? theme.fill.accent : theme.fill.secondary,
    color: active ? "#FFFFFF" : theme.text.primary,
    fontFamily: theme.font.family,
    ...theme.font.subtext,
  });

  return (
    <Cols
      left={
        <>
<Panel o={1} heading="Contador de calorías" id="calorias">
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8 }}>
          <Button label="◀" onClick={() => setDate(addDays(date, -1))} />
          <div style={{ textAlign: "center", fontFamily: theme.font.family }}>
            <div style={{ ...theme.font.heading3, color: theme.text.primary, fontWeight: theme.weight.semibold }}>
              {date === today ? `Hoy · ${formatDay(date)}` : `${DAY_NAMES[weekdayIdx(date)]} ${formatDay(date)}`}
            </div>
            <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{`${NUTRI_KIND_LABEL[kind]} · ${WEEK_PLAN[weekdayIdx(date)].title}`}</div>
          </div>
          <Button label="▶" onClick={() => setDate(addDays(date, 1))} disabled={date >= today} />
        </div>
        {date !== today ? (
          <div style={{ textAlign: "center", marginTop: 6 }}>
            <Button label="Volver a hoy" onClick={() => setDate(today)} />
          </div>
        ) : null}
        <div
          style={{
            background: theme.fill.accentSubtle,
            borderRadius: theme.radius.xl,
            padding: 16,
            marginTop: 10,
            fontFamily: theme.font.family,
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 16, flexWrap: "wrap" }}>
            <ProgressRing
              ratio={Math.min(1, totals.kcal / target.kcal)}
              color={remaining < 0 ? theme.dataviz.other : blue}
              size={120}
              thickness={10}
              valueText={n0(totals.kcal)}
              caption="kcal"
            />
            <div style={{ flex: "1 1 140px" }}>
              <div style={{ ...theme.font.caption, color: theme.text.accentDeep }}>{`Objetivo de hoy: ${n0(target.kcal)} kcal`}</div>
              <div style={{ ...theme.font.heading3, color: theme.text.accentDeep, fontWeight: theme.weight.semibold }}>
                {remaining >= 0 ? `Te quedan ${n0(remaining)} kcal` : `Te has pasado ${n0(-remaining)} kcal`}
              </div>
              <div style={{ ...theme.font.caption, color: theme.text.accentDeep, marginTop: 4 }}>
                {`${dayEntries.length} alimento${dayEntries.length === 1 ? "" : "s"} apuntado${dayEntries.length === 1 ? "" : "s"}`}
              </div>
            </div>
          </div>
          <MacroBar label="Proteína" value={totals.p} target={target.protein} unit="g" color={blue} />
          <MacroBar
            label="Hidratos"
            value={totals.c}
            target={target.carbs}
            unit="g"
            color={carbColor}
            note={`Clave por tu diabetes: máximo ~${HC_MEAL_MAX} g por comida y siempre integrales.`}
          />
          <MacroBar label="Grasa" value={totals.f} target={target.fat} unit="g" color={fatColor} />
          <div style={{ marginTop: 12 }}>
            <div style={{ display: "flex", justifyContent: "space-between", ...theme.font.subtext, color: theme.text.primary }}>
              <span style={{ fontWeight: theme.weight.semibold }}>Agua</span>
              <span>{`${(glasses * 0.25).toFixed(2).replace(".", ",")} / 2,5 L`}</span>
            </div>
            <div style={{ display: "grid", gridTemplateColumns: `repeat(${WATER_GOAL}, minmax(0, 1fr))`, gap: 2, marginTop: 4 }}>
              {Array.from({ length: WATER_GOAL }, (_, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={`${i + 1} vasos`}
                  onClick={() => setGlasses(glasses === i + 1 ? i : i + 1)}
                  style={{
                    border: "none",
                    background: "transparent",
                    cursor: "pointer",
                    fontSize: 20,
                    padding: 0,
                    minWidth: 0,
                    minHeight: 44,
                    opacity: i < glasses ? 1 : 0.25,
                  }}
                >
                  💧
                </button>
              ))}
            </div>
            <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>Cada gota es un vaso de 250 ml. Toca para marcar.</div>
          </div>
        </div>
        <div
          style={{
            border: `1px solid ${theme.fill.secondary}`,
            borderRadius: theme.radius.xl,
            padding: 12,
            marginTop: 10,
            fontFamily: theme.font.family,
            ...theme.font.subtext,
            color: theme.text.primary,
          }}
        >
          <span style={{ fontWeight: theme.weight.semibold }}>Consejo: </span>
          {tip}
        </div>
      </Panel>
<Panel o={5} heading="Últimos 7 días" id="cal-historial">
        <svg viewBox="0 0 320 150" width="100%" role="img" aria-label="Calorías de los últimos 7 días frente al objetivo">
          {history.map((h, i) => {
            const x = 12 + i * 44;
            const barH = (h.kcal / histMax) * 110;
            const tY = 125 - (h.target / histMax) * 110;
            const isSel = h.date === date;
            return (
              <g key={h.date} onClick={() => setDate(h.date)} style={{ cursor: "pointer" }}>
                <rect x={x} y={125 - barH} width={28} height={Math.max(0, barH)} rx={4} fill={h.kcal > h.target ? theme.dataviz.other : blue} opacity={isSel ? 1 : 0.75} />
                <line x1={x - 4} x2={x + 32} y1={tY} y2={tY} stroke={theme.text.primary} strokeWidth={1.5} strokeDasharray="3 2" />
                {h.kcal > 0 ? (
                  <text x={x + 14} y={120 - barH} textAnchor="middle" fontSize="9" fill={theme.text.secondary} fontFamily={theme.font.family}>
                    {n0(h.kcal)}
                  </text>
                ) : null}
                <text x={x + 14} y={142} textAnchor="middle" fontSize="11" fill={isSel ? theme.text.primary : theme.text.tertiary} fontWeight={isSel ? 700 : 400} fontFamily={theme.font.family}>
                  {WEEKDAYS[weekdayIdx(h.date)]}
                </text>
              </g>
            );
          })}
        </svg>
        <Hint>Línea = objetivo · toca un día para verlo</Hint>
      </Panel>
<Panel o={6} heading="Cómo se calcula" id="cal-calculo" collapsible>
        <Text>
          {`Mifflin-St Jeor (hombre, ${CAL_AGE} años, ${CAL_HEIGHT} cm, ${String(kg).replace(".", ",")} kg): metabolismo basal ${n0(target.bmr)} kcal × ${String(target.factor).replace(".", ",")} (${NUTRI_KIND_LABEL[kind].toLowerCase()}) = ${n0(target.tdee)} kcal − ${CAL_DEFICIT} de déficit ≈ ${n0(target.kcal)} kcal. Proteína ${target.protein} g, hidratos ${target.carbs} g y grasa ${target.fat} g.`}
        </Text>
        <Steps
          steps={["fuerza", "caminar", "descanso"].map((k) => {
            const t = calTargets(k as NutriKind, kg);
            return {
              title: `${NUTRI_KIND_LABEL[k as NutriKind]}: ${n0(t.kcal)} kcal`,
              detail: `Basal ${n0(t.bmr)} × ${String(t.factor).replace(".", ",")} = ${n0(t.tdee)} − ${CAL_DEFICIT}. HC ${t.carbs} g · P ${t.protein} g · G ${t.fat} g`,
            };
          })}
        />
        <Text>
          {`Con diabetes tipo 2, no bajes de ${n0(CAL_MIN)} kcal ni hagas dietas extremas: aumentan el riesgo de bajadas de azúcar y de perder músculo. Si retomas Ozempic o cambias de medicación, revisa estos objetivos con tu médico. El objetivo se recalcula con tu último peso.`}
        </Text>
        <div style={{ ...theme.font.caption, color: theme.text.tertiary, fontFamily: theme.font.family, marginTop: 8 }}>
          {`${FOODS.length} alimentos. Valores por 100 g (bebidas por 100 ml), orientativos. Fuentes: BEDCA (AESAN), USDA FoodData Central, FEN, OCU y etiquetas de productores gallegos (Tetilla, San Simón da Costa). Las raciones son aproximadas: si puedes, pesa.`}
        </div>
      </Panel>
        </>
      }
      right={
        <>
<Panel o={2} heading="Añadir comida" id="cal-anadir">
        <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
          {MEALS.map((m) => (
            <button key={m.id} type="button" onClick={() => setMeal(m.id)} style={{ ...chip(meal === m.id), flex: "0 0 auto", whiteSpace: "nowrap" }}>
              {`${m.icon} ${m.label}`}
            </button>
          ))}
        </div>
        <Input label="Buscar alimento" value={query} onChange={setQuery} placeholder="Ej.: huevo, pulpo, pan integral…" />
        {query.trim() === "" && recents.length > 0 ? (
          <div style={{ marginTop: 8, fontFamily: theme.font.family }}>
            <div style={{ ...theme.font.label, color: theme.text.secondary, fontWeight: theme.weight.semibold, textTransform: "uppercase", letterSpacing: "0.06em" }}>
              Recientes · un toque para añadir
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
              {recents.map((e) => (
                <button key={e.id} type="button" onClick={() => addRecent(e)} style={{ ...chip(false), display: "inline-flex", gap: 6, alignItems: "center" }}>
                  <span style={{ fontWeight: theme.weight.semibold }}>+</span>
                  {`${e.name} · ${n0(e.kcal)} kcal`}
                </button>
              ))}
            </div>
          </div>
        ) : null}
        {results.length > 0 ? (
          <div style={{ border: `1px solid ${theme.fill.secondary}`, borderRadius: 12, overflow: "hidden", marginTop: 4 }}>
            {results.map((fd) => (
              <button
                key={fd.key}
                type="button"
                onClick={() => pick(fd)}
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  width: "100%",
                  gap: 8,
                  border: "none",
                  borderBottom: `1px solid ${theme.fill.secondary}`,
                  background: "transparent",
                  padding: "10px 12px",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: theme.font.family,
                  ...theme.font.subtext,
                  color: theme.text.primary,
                }}
              >
                <span>{`${fd.custom ? "★ " : ""}${fd.name}`}</span>
                <span style={{ color: theme.text.tertiary, whiteSpace: "nowrap" }}>
                  {fd.per100 ? `${n0(fd.kcal)} kcal/100 g` : `${n0(fd.kcal)} kcal/ración`}
                </span>
              </button>
            ))}
          </div>
        ) : query.trim().length >= 2 ? (
          <Hint>{NOT_FOUND_MSG}</Hint>
        ) : null}
        {picked ? (
          <div style={{ background: theme.fill.secondary, borderRadius: theme.radius.xl, padding: 12, marginTop: 8, fontFamily: theme.font.family }}>
            <div style={{ ...theme.font.body1, color: theme.text.primary, fontWeight: theme.weight.semibold }}>{picked.name}</div>
            <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>
              {picked.per100
                ? `Por 100 g: ${n0(picked.kcal)} kcal · P ${picked.p} g · HC ${picked.c} g · G ${picked.f} g`
                : `Por ración: ${n0(picked.kcal)} kcal · P ${picked.p} g · HC ${picked.c} g`}
            </div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
              {[...picked.portions, ...(picked.per100 ? [{ label: "", grams: 100 }] : [])].map((pt) => (
                <button
                  key={`${pt.label}-${pt.grams}`}
                  type="button"
                  onClick={() => {
                    setGrams(String(pt.grams));
                    setAmountLabel(pt.label);
                  }}
                  style={chip(Number(grams) === pt.grams && amountLabel === pt.label)}
                >
                  {pt.label ? (picked.per100 ? `${pt.label} · ${pt.grams} g` : pt.label) : "100 g"}
                </button>
              ))}
            </div>
            <Input
              label={picked.per100 ? "Gramos" : "Raciones"}
              value={grams}
              onChange={(v) => {
                setGrams(v);
                setAmountLabel("");
              }}
              type="number"
            />
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, marginTop: 8, flexWrap: "wrap" }}>
              <div style={{ ...theme.font.heading3, color: theme.text.primary, fontWeight: theme.weight.semibold }}>
                {`${n0(preview)} kcal · HC ${n0(picked.c * factor)} g`}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <Button label="Cancelar" onClick={() => setPicked(null)} />
                <Button
                  label={`Añadir a ${MEALS.find((m) => m.id === meal)?.label ?? ""}`}
                  onClick={addPicked}
                  variant="primary"
                  disabled={!(qty > 0)}
                />
              </div>
            </div>
          </div>
        ) : null}
        {flash ? <Status tone="success">{flash}</Status> : null}
        {favs.length > 0 ? (
          <div style={{ marginTop: 10, fontFamily: theme.font.family }}>
            <div style={{ ...theme.font.subtext, color: theme.text.tertiary }}>{`⭐ Favoritas: un toque y se añaden a ${MEALS.find((m) => m.id === meal)?.label ?? ""}`}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 6, marginTop: 6 }}>
              {favs.map((fav) => (
                <div key={fav.id} style={{ display: "flex", gap: 6, alignItems: "center" }}>
                  <button type="button" onClick={() => addFav(fav)} style={{ ...chip(false), flex: 1, textAlign: "left", borderRadius: 12 }}>
                    {`＋ ${fav.name} · ${n0(fav.items.reduce((s, it) => s + it.kcal, 0))} kcal`}
                  </button>
                  <button
                    type="button"
                    aria-label="Borrar favorita"
                    onClick={() => removeFav(fav.id)}
                    style={{ border: "none", background: "transparent", cursor: "pointer", color: theme.text.tertiary, fontSize: 16 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
            </div>
          </div>
        ) : null}
        <div style={{ marginTop: 10 }}>
          <Button label={showCustom ? "Cerrar alimento propio" : "＋ Alimento propio"} onClick={() => setShowCustom(!showCustom)} />
        </div>
        {showCustom ? (
          <div style={{ marginTop: 6 }}>
            <Input label="Nombre" value={cName} onChange={setCName} placeholder="Ej.: Bocadillo de la cafetería" />
            <Input label="Kcal por ración" value={cKcal} onChange={setCKcal} type="number" />
            <Input label="Proteína por ración (g, opcional)" value={cProt} onChange={setCProt} type="number" />
            <Input label="Hidratos por ración (g, opcional)" value={cCarb} onChange={setCCarb} type="number" />
            <div style={{ marginTop: 8 }}>
              <Button label="Guardar alimento" onClick={saveCustom} variant="primary" disabled={!cName.trim() || !cKcal} />
            </div>
          </div>
        ) : null}
        {custom.length > 0 ? (
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
            {custom.map((cf) => (
              <span key={cf.id} style={{ ...chip(false), display: "inline-flex", gap: 6, alignItems: "center", cursor: "default" }}>
                <span style={{ cursor: "pointer" }} onClick={() => pick({ key: cf.id, name: cf.name, norm: normText(cf.name), per100: false, kcal: cf.kcal, p: cf.p, c: cf.c, f: 0, portions: [{ label: "1 ración", grams: 1 }], custom: true })}>
                  {`★ ${cf.name}`}
                </span>
                <span role="button" aria-label="Borrar alimento propio" style={{ cursor: "pointer", color: theme.text.tertiary }} onClick={() => removeCustom(cf.id)}>
                  ✕
                </span>
              </span>
            ))}
          </div>
        ) : null}
      </Panel>
<Escaner o={3}
        mealLabel={MEALS.find((m) => m.id === meal)?.label ?? ""}
        onAdd={(item) => {
          setEntries((prev) => [...prev, { ...item, id: newId(), date, meal }]);
          setFlash(`Añadido: ${item.name} · ${n0(item.kcal)} kcal`);
        }}
      />
<Panel o={4} heading="Comidas del día" id="cal-comidas">
        {dayEntries.length === 0 ? <Text>Aún no has apuntado nada este día.</Text> : null}
        {MEALS.map((m) => {
          const items = dayEntries.filter((e) => e.meal === m.id);
          if (!items.length) return null;
          const sum = items.reduce((acc, e) => ({ kcal: acc.kcal + e.kcal, c: acc.c + e.c, p: acc.p + e.p }), { kcal: 0, c: 0, p: 0 });
          const tone = hcTone(sum.c);
          return (
            <div key={m.id} style={{ border: `1px solid ${theme.fill.secondary}`, borderRadius: theme.radius.xl, padding: 12, marginTop: 8, fontFamily: theme.font.family }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                <div style={{ ...theme.font.body1, color: theme.text.primary, fontWeight: theme.weight.semibold }}>
                  {`${m.icon} ${m.label} · ${n0(sum.kcal)} kcal`}
                </div>
                <Status tone={tone}>
                  {tone === "danger"
                    ? `HC ${n0(sum.c)} g · muchos`
                    : tone === "warning"
                      ? `HC ${n0(sum.c)} g · al límite`
                      : `HC ${n0(sum.c)} g · bien`}
                </Status>
              </div>
              {items.map((e) => (
                <div key={e.id} style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 0", borderTop: `1px solid ${theme.fill.secondary}`, marginTop: 6 }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...theme.font.subtext, color: theme.text.primary }}>{e.name}</div>
                    <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{`${e.amount} · P ${n0(e.p)} · HC ${n0(e.c)} · G ${n0(e.f)} g`}</div>
                  </div>
                  <div style={{ ...theme.font.subtext, color: theme.text.primary, fontWeight: theme.weight.semibold, whiteSpace: "nowrap" }}>{`${n0(e.kcal)} kcal`}</div>
                  <button
                    type="button"
                    aria-label={`Borrar ${e.name}`}
                    onClick={() => removeEntry(e.id)}
                    style={{ border: "none", background: "transparent", cursor: "pointer", color: theme.text.tertiary, fontSize: 16, padding: 4 }}
                  >
                    ✕
                  </button>
                </div>
              ))}
              <div style={{ marginTop: 6 }}>
                <Button label="⭐ Guardar como favorita" onClick={() => saveFav(m.id)} />
              </div>
            </div>
          );
        })}
        <Hint>{`Hidratos por comida: verde ≤45 g · ámbar ≤${HC_MEAL_MAX} g · rojo más`}</Hint>
      </Panel>
        </>
      }
    />
  );
}

// Productos de supermercado (datos de Open Food Facts, descargados el 20/11/2026).
// Fila: [código, nombre, marca, kcal, proteína, hidratos, azúcares, grasa, saturadas, sal, fibra,
//        gramos ración (0 = sin dato), texto ración, nutriscore a-e o "", NOVA 1-4 o 0, aditivos "e250 e451"]
// Valores por 100 g (o 100 ml). -1 = dato desconocido.
type ProductRow = [string, string, string, number, number, number, number, number, number, number, number, number, string, string, number, string];

const PRODUCTOS: ProductRow[] = [
  ["8410076472953", "Wraps de trigo", "Old El Paso", 302, 9.1, 53.2, 2.1, 5.2, 1.2, 1, 1.6, 58, "58 g", "c", 4, "e422 e450 e450i e471 e500 e500ii"],
  ["8480000809421", "Tortillas de trigo integrales", "Hacendado", 269, 9.3, 41, 2.1, 5.8, 1.9, 1.5, 8.5, 36, "36 g", "c", 4, "e202 e282 e296 e422 e471 e500 e500ii"],
  ["8410376026962", "Digestive Avena Choco", "Gullón", 479, 7.5, 61.2, 21.8, 21.1, 14.3, 1, 6.8, 14.7, "14,7 g", "e", 4, "e322 e322i e500 e500ii e503 e503ii"],
  ["8480000156112", "Avena crunchy", "Hacendado", 387, 13, 66, 4.6, 5.8, 1, 0.2, 11, 30, "30 g", "a", 3, "e307"],
  ["8412600028513", "Pan con Pipas de Girasol y Calabaza y Semillas de Amapola", "Bimbo", 272, 14, 30, 4.9, 8.6, 1.6, 1, 9.5, 42, "42 g", "a", 4, "e200 e202 e282 e300 e341 e472e e481"],
  ["8480000229663", "Corn flakes 0% azúcares añadidos", "Hacendado", 373, 6.7, 82, 0.9, 1.1, 0.4, 1, 4.4, 100, "100 g", "c", 3, "e306"],
  ["8480000837899", "Pan tostado 100% integral bajo en sal y en azúcares", "Hacendado", 388, 17.7, 61, 2.9, 5.7, 0.6, 0.2, 10.9, 13, "13 g", "a", 4, ""],
  ["8480000671400", "Crema de cacahuete", "Hacendado", 618, 30, 7, 3.6, 50, 6.8, 0, 9.9, 0, "", "a", 1, ""],
  ["8480000679727", "Pechuga de pavo finas lonchas", "Hacendado", 78, 17.8, 0.6, 0.6, 0.5, 0.2, 1.9, 0, 13, "13 g", "b", 4, "e250 e261 e301 e407 e451 e451i"],
  ["8480000592521", "Pechuga de pavo bajo en sal finas lonchas", "Hacendado", 76, 16.5, 1.3, 1.3, 0.5, 0.3, 1.4, -1, 100, "100 g", "a", 4, "e407 e451 e451i"],
  ["8410783344468", "Delizias pechuga de pavo", "Noel", 79, 16, 1.8, 0.5, 0.9, 0.3, 1.8, -1, 100, "100 g", "c", 4, "e250 e316 e326 e407 e410 e420 e451"],
  ["8480000224309", "Maxi pavo finas lonchas", "Hacendado", 53, 12.8, 6.8, 0.7, 0.5, 0.1, 2.3, -1, 0, "", "d", 4, "e250 e301 e407 e451 e451i"],
  ["8421384012014", "Jamón Serrano", "Incarlopsa", 248, 33.5, 1, 0.5, 12.2, 4.6, 3.6, -1, 9, "9 g", "e", 3, "e250 e252 e301 e331"],
  ["8480000860743", "Jamón cocido extra finas lonchas", "Hacendado", 101, 18.6, 0.9, 0.9, 2.5, 0.9, 1.9, -1, 10, "10 g", "c", 4, "e250 e261 e301 e407 e451"],
  ["8480000168832", "Crema de cacahuetes 100%", "Hacendado", 607, 30, 12, 5.3, 46.7, 6.7, 0, 8, 15, "15 g", "a", 1, ""],
  ["8480000171320", "Tomate frito", "Hacendado", 81, 1.4, 11.6, 7.2, 3, 0.4, 1, 0, 0, "", "b", 3, "e202"],
  ["8480000505453", "Havarti", "Hacendado", 396, 19, 1.3, 0.5, 35, 25, 1.2, -1, 30, "30 g", "d", 3, ""],
  ["8480000142139", "Digestive Avena", "Hacendado", 477, 7.5, 61, 18, 21, 2.3, 1.1, 6.8, 15.2, "1 galleta (15,2 g)", "d", 4, "e500 e500ii e503 e503ii"],
  ["8422174010029", "Gazpacho original", "Alvalle", 40, 0.9, 3.5, 3.3, 2.2, 0.4, 0.6, 1.2, 20, "20 ml", "a", 3, ""],
  ["8480000512239", "Queso untar light", "Hacendado", 130, 9, 4.8, 4.8, 8.3, 6, 0.7, -1, 100, "1 porción (100 g)", "c", 4, "e202 e410"],
  ["8437004606808", "Queso de Tetilla", "", 398, 20.8, 0.5, 0.5, 34.8, 26.2, 1.7, -1, 0, "", "d", 0, ""],
  ["8480000038524", "Guacamole", "Hacendado", 149, 1.9, 2, 1.4, 13.7, 3.8, 1.5, 5, 0, "", "c", 3, "e202 e301 e330 e331"],
  ["8410500002961", "Activia bífidus natural desnatado 0%", "Danone", 42, 4, 5, 5, 0.4, 0.2, 0.1, 0, 125, "125 g", "a", 3, ""],
  ["8410500021870", "Oikos yogur griego natural", "Danone", 118, 3.2, 4.9, 4.9, 9.5, 6.4, 0.1, -1, 110, "1 porción (110 g)", "c", 3, ""],
  ["8410376009392", "Galletas fibra zero azúcares", "Gullón", 431, 6.1, 65, 5, 17, 17, 0.7, 9.3, 34, "4 galletas (34 g)", "d", 4, "e322 e322i e500 e500ii e503 e503ii e965"],
  ["8436048964059", "Chiquilin", "Artiach", 464, 6.7, 72, 21, 16, 2.9, 0.2, 2.7, 8.8, "1 galleta (8,75 g)", "d", 4, "e304 e306 e500 e503"],
  ["8480000094919", "Muesli Frutas", "Hacendado", 364, 9.1, 59, 15, 7.6, 3.9, 0.1, 10, 45, "45 g", "c", 3, ""],
  ["8411327002745", "Cerveza 0,0 tostada", "Mahou", 26, 0.3, 6.2, 3.4, 0, 0, 0, -1, 0, "", "c", 4, "e330"],
  ["8480000180186", "Atún claro al natural", "Hacendado", 99, 21, 0.9, 0.5, 1.2, 0.4, 1.1, 0, 60, "60,0 g", "a", 3, ""],
  ["8480000182104", "Sardinillas en aceite de oliva", "Hacendado", 366, 16.7, 0, 0, 33.3, 6, 1.2, -1, 100, "100 g", "d", 3, ""],
  ["8480000186157", "Mejillones en escabeche", "Hacendado", 158, 18, 6, 0.5, 7.1, 1.2, 1.4, -1, 106, "1 lata (peso neto escurrido) (106 g)", "b", 4, ""],
  ["8480000185648", "Berberechos al natural M", "Hacendado", 65, 14, 0, 0, 1, 0.3, 1.5, -1, 0, "", "b", 3, ""],
  ["8480000808585", "Hummus de garbanzos receta clásica", "Hacendado", 311, 6, 11.1, 1, 25.8, 3.3, 0.9, 5.5, 50, "1 porción (50 g)", "c", 3, "e202 e270 e330"],
  ["8480000260291", "Garbanzos cocidos (bote)", "Hacendado", 90, 5.5, 9.5, 0.7, 2.2, 0.5, 0.8, 4.7, 0, "", "b", 3, "e223 e385"],
  ["8480000808622", "Hummus con pimiento del piquillo asado", "Hacendado", 313, 5.7, 10.7, 1.2, 26, 3.2, 0.7, 6.3, 40, "40 g", "a", 4, "e202 e270 e330"],
  ["8480000156044", "Gazpacho Tradicional", "Hacendado", 41, 0.8, 3.6, 3.4, 2.6, 0.4, 0.8, 1.1, 0, "", "a", 3, ""],
  ["8480000340245", "Nuez natural pelada", "Hacendado", 716, 17, 2.2, 1.7, 69.6, 6, 0, 6.2, 100, "1 porción (100 g)", "a", 1, ""],
  ["8410971604404", "Aceitunas partidas aliñadas estilo chupadedos", "Hacendado", 140, 1.4, 0, 0, 14, 2.4, 3.5, -1, 0, "", "d", 4, "e621"],
  ["8410014486097", "Nocilla Noir", "Nocilla", 533, 4.6, 54, 51, 32, 7, 0, 5.3, 15, "15 g", "e", 4, "e322 e322i"],
  ["8410175068453", "Confitura de fresas 0% azúcares añadidos", "Hero", 40, 0.4, 12.6, 3.2, 0.2, 0, 0, 1.8, 20, "20 g", "a", 4, "e202 e330 e440 e509 e955 e965 e965ii"],
  ["8480000213297", "Bífidus 0% con nueces", "Hacendado", 55, 4, 7.9, 4.9, 0.5, 0.1, 0.1, -1, 0, "", "a", 0, ""],
  ["8480000239266", "Bebida de almendra 0% azúcares", "Hacendado", 16, 0.5, 0, 0, 1.5, 0.3, 0.1, 0, 250, "250 ml", "b", 4, "e340 e340iii e418 e452 e473"],
  ["8480000633231", "Nuggets de pollo", "Hacendado", 239, 12, 19, 0.6, 13, 2.3, 1.1, 0, 0, "", "c", 4, "e14xx e450 e450i e500 e500i"],
  ["8480000511102", "Mozzarella Pizza-Roma", "Hacendado", 283, 21, 2.5, 0.8, 21, 13, 1, 0, 200, "200 g", "c", 3, ""],
  ["8480000678751", "Turrón de chocolate crujiente", "Hacendado", 519, 6.9, 58, 48, 28, 11, 0.2, 3.4, 18, "18 g", "e", 4, "e322 e476"],
  ["8412997000666", "Madeleine", "Arenas", 444, 5.5, 53, 23, 23, 3.7, 0.9, 1.3, 28, "28 g", "d", 4, "e160a e160ai e200 e330 e412 e415 e420 e422 e450 e450i e500 e500ii"],
  ["8480000094889", "Copos de trigo integral y arroz 0% azúcares añadidos", "Hacendado", 373, 10.3, 75, 0.7, 1.7, 0.2, 0.6, 4.7, 60, "60 g", "a", 3, ""],
  ["8480000530592", "Salchichas sin fécula pollo pavo", "Hacendado", 202, 13.5, 0.8, 0.5, 16, 5.3, 2, -1, 100, "100 g", "d", 4, "e250 e315 e450 e466"],
  ["8480000625021", "Palitos de Surimi", "Hacendado", 90, 7.9, 12.4, 3.5, 0.8, 0.2, 1.5, 0.9, 0, "", "c", 4, ""],
  ["8480000676351", "Flan de huevo proteínas 0%", "Hacendado", 62, 10, 5.9, 4, 0.2, 0.2, 0.3, -1, 0, "", "a", 4, "e160b e160bii e955 e965 e965ii e968"],
  ["8480000390103", "Zumo pura naranja", "Hacendado", 44, 0.7, 9.9, 9.3, 0.1, 0, 0, 0.6, 250, "250 ml", "d", 1, ""],
  ["8410109115543", "100% cacao puro natural", "Valor", 339, 25, 17, 1, 11, 6.9, 0.1, 34, 100, "100 g", "", 1, ""],
  ["5449000214799", "Coca-Cola Zero", "Coca-Cola", 0, 0, 0, 0, 0, 0, 0, 0, 330, "1 lata (330 ml)", "c", 4, "e150d e331 e338 e950 e951 e960c"],
  ["3168930009078", "Copos de avena integral", "Quaker", 395, 11, 60, 1.1, 8, 1.5, 0, 9, 40, "40 g", "a", 1, ""],
  ["3033490004743", "Skyr", "Danone", 57, 10, 3.9, 3.9, 0.2, 0.1, 0.1, -1, 140, "1 porción (140 g)", "a", 3, ""],
  ["7300400481588", "Tostadas crujientes de fibra", "Wasa", 333, 12, 47, 2, 5, 1, 1.2, 26, 10, "10 g (1 rebanada)", "a", 3, ""],
  ["3046920022651", "Noir Intense", "Lindt", 566, 9.5, 35, 30, 41, 24, 0, 12.2, 10, "10 g", "e", 3, ""],
  ["5411188112709", "Bebida de almendra sin azúcar", "Alpro", 15, 0.5, 0, 0, 1.1, 0.1, 0.1, 0.3, 100, "100,0 g", "b", 4, "e322 e412 e418"],
  ["5411188124689", "Bebida de avena sin azúcar", "Alpro", 44, 0.8, 6.4, 0, 1.5, 0.2, 0.1, 0.7, 100, "1 porción (100 ml)", "c", 4, "e418"],
  ["5449000214911", "Coca-Cola", "Coca-Cola", 42, 0, 10.6, 10.6, 0, 0, 0, -1, 330, "330 ml", "e", 4, "e150d e338"],
  ["3168930010265", "Cruesli, pepitas con mezcla de frutos secos", "Quaker", 462, 8.5, 57, 12, 19, 2, 0, 10, 45, "45 g", "b", 4, "e306"],
  ["7300400481595", "Biscotes integrales original", "Wasa", 336, 9, 62, 1, 1.5, 0.4, 1, 19, 11.4, "11,4 g (1 rebanada)", "a", 3, ""],
  ["7622210449283", "Príncipe Galletas de Chocolate", "LU", 467, 6.3, 69, 32, 17, 5.6, 0.5, 4, 20, "20 g", "e", 4, "e322 e322i e500 e503"],
  ["5059319016603", "Special K Granola con Avena Dark Chocolate", "Kellogg's", 469, 9.3, 65, 13, 17, 4, 0, 9.5, 0, "", "c", 4, "e322 e322i"],
  ["8410188012092", "Corn Flakes", "Kellogg's", 383, 7, 84, 8, 0.9, 0.2, 1.1, 3, 30, "30 g", "d", 3, ""],
  ["5449000058560", "Aquarius limón", "Coca-Cola", 18, 0, 4.4, 4.4, 0, 0, 0.1, -1, 330, "330 ml", "d", 4, "e955"],
  ["3017620425035", "Nutella", "Nutella", 539, 6.3, 57.5, 56.3, 30.9, 10.6, 0.1, -1, 0, "", "e", 4, "e322 e322i"],
  ["5010029000023", "Weetabix Original", "Weetabix", 362, 12, 69, 4.2, 2, 0.6, 0.3, 10, 37.5, "37,5 g", "a", 3, ""],
  ["8076800195057", "Spaghetti", "Barilla", 359, 13, 71, 3.5, 2, 0.5, 0, 3, 85, "1 ración (85 g)", "a", 1, ""],
  ["8480000180551", "Atún Claro en Aceite de Girasol", "Hacendado", 252, 21, 0.9, 0.5, 18, 2.9, 0.9, -1, 60, "60 g", "b", 3, ""],
  ["8410300349051", "Caldo casero de pollo", "Gallina Blanca", 5, 0.4, 0.2, 0.1, 0.3, 0, 0.8, 0, 250, "250 ml", "c", 4, ""],
  ["4056489216162", "High Protein Chocolate Pudding", "Lidl", 76, 10, 5.2, 4, 1.5, 1, 0.1, 0.9, 200, "200 g", "a", 4, "e407 e466 e955"],
  ["8412600029343", "Pan de molde 100% natural integral", "Bimbo", 250, 11, 42, 5.8, 3.2, 0.6, 1.2, 6.1, 29, "29 g", "b", 0, ""],
  ["8412600012185", "Pan de molde Grande", "Bimbo", 252, 9.8, 45, 3.8, 2.7, 0.5, 1.1, 4.7, 23, "23 g", "c", 4, "e200 e282 e300 e341 e471 e472e"],
  ["8412600013854", "Pan de Molde Natural 100% Sin Corteza", "Bimbo", 243, 9.7, 42, 4.4, 2.2, 0.4, 1, -1, 0, "", "c", 4, ""],
  ["8412600028568", "Rebanada estilo artesano", "Bimbo", 255, 8.2, 48, 8.1, 2.7, 0.5, 1.2, 3.4, 38.5, "1 rebanada (38,5 g)", "c", 4, "e202 e282 e300 e471 e481"],
  ["8410320127356", "Frankfurt original", "Campofrío", 198, 13, 2.8, 1.3, 15, 5, 2, -1, 140, "1 paquete (140 g)", "d", 4, "e250 e316 e451 e466"],
  ["8410320001816", "Finíssimas, Jamón Cocido Extra", "Campofrío", 109, 21, 0.5, 0.5, 2.5, 1, 1.9, -1, 100, "100 g", "c", 4, "e250 e316 e325 e407 e412 e451 e508"],
  ["8410843144007", "Jamón cocido", "ElPozo", 112, 19.4, 0.5, 0.5, 3.5, 1.2, 1.9, -1, 100, "100 g", "d", 4, "e250 e316 e331 e407 e420 e451"],
  ["8410843005810", "Sobrasada", "ElPozo", 569, 7.3, 0.5, 0.5, 60, 20, 2.4, -1, 0, "", "e", 4, "e120 e252"],
  ["8410843145165", "Pechuga de pavo", "ElPozo", 75, 17, 0.5, 0.5, 0.5, 0.1, 1.4, -1, 50, "50 g", "a", 4, "e250"],
  ["8410090441270", "Sardinas en aceite de oliva", "Calvo", 323, 18, 0, 0, 28, 4.2, 1, -1, 0, "", "d", 3, ""],
  ["8410505272017", "Garbanzos", "Luengo", 95, 5.4, 12, 0, 1.9, 0.3, 0.5, 5.4, 0, "", "a", 3, "e220 e385"],
  ["8410505271010", "Alubias", "Luengo", 81, 5.3, 12, 0.6, 0, 0, 0.5, 6.1, 0, "", "a", 3, "e223 e385"],
  ["8410297132209", "Mantequilla Tradicional", "Central Lechera Asturiana", 744, 0.6, 1, 1, 82, 55, 0, -1, 100, "1 ración (100 g)", "e", 0, ""],
  ["8410128010096", "Leche entera", "Pascual", 64, 3.3, 4.6, 4.6, 3.6, 2.5, 0.1, -1, 200, "200 ml", "c", 1, ""],
  ["8411700011111", "Puleva omega 3", "Puleva", 50, 2.9, 4.4, 4.4, 2.3, 0.5, 0.1, -1, 250, "250 ml", "b", 4, "e304 e304i e306 e322 e451"],
  ["8480010204674", "Bebida avena", "Eroski", 52, 1.1, 10, 6.6, 0.8, 0.1, 0, 0, 100, "100 g", "d", 1, ""],
  ["8480010192919", "Muesli con almendras, avellanas y nueces", "Eroski", 489, 11, 54, 18, 24, 2.2, 0.5, 6.7, 0, "", "d", 4, "e306"],
  ["6413300018042", "Yogur proteico de fresa con edulcorante", "Arla", 72, 10, 6.6, 6.3, 0.2, 0.1, 0.1, -1, 200, "1 tarrina (200 g)", "a", 4, "e440 e960a"],
  ["8432425018506", "Vegetal de Almendra", "Kaiku", 24, 0.8, 0.2, 0.1, 2.2, 0.2, 0.1, -1, 0, "", "b", 4, "e322 e322i"],
  ["8412598001659", "Cerveza 0,0", "Estrella Galicia", 21, 0, 4.7, 2.4, 0, 0, 0, -1, 0, "", "c", 0, ""],
  ["8412598005473", "Estrella Galicia 0,0 Tostada", "Estrella Galicia", 10, 0, 2.1, 0.8, 0, 0, 0, -1, 250, "25 cl", "b", 1, ""],
  ["8480000106780", "Leche desnatada Proteínas y Calcio", "Hacendado", 44, 6, 4.6, 4.6, 0.2, 0.1, 0.1, 0, 250, "250 g", "b", 1, "e339ii"],
  ["8410000826937", "La Buena María Original", "Fontaneda", 437, 7.6, 76, 24, 11, 4.9, 0.8, 2.1, 6.1, "6,1 g", "e", 4, "e223 e322 e322i e500 e500ii e503 e503ii"],
  ["8410066000074", "Tomate Frito", "Orlando", 73, 1.1, 9.3, 6, 3.5, 0.4, 0.9, 1.3, 0, "", "a", 4, ""],
  ["8410199002402", "Patatas fritas al horno punto de sal", "Lay's", 442, 5.9, 73, 5.3, 13, 1.4, 0.8, 6.2, 30, "30 g", "c", 4, "e160b e160bii e322 e322i"],
  ["8410184040747", "Sabroz arroz integral", "Sabroz", 164, 3.8, 31, 0.5, 2.2, 0.4, 0.3, 2.8, 125, "1 vaso (125 g)", "b", 4, "e322 e322i"],
  ["8410111211202", "Atún en aceite", "Isabel", 198, 27, 0, 0, 10, 1.5, 1.2, 0, 0, "", "b", 0, ""],
  ["8411024400004", "Yogur natural", "Central Lechera Asturiana", 58, 4, 4.8, 4.8, 2.5, 1.7, 0.1, -1, 0, "", "b", 3, ""],
];

// Productos añadidos después (mismo formato que PRODUCTOS).
const PRODUCTOS_EXTRA: ProductRow[] = [
];

const NOT_FOUND_MSG = "No está en la base. Créalo abajo como alimento propio.";

type Product = {
  code: string;
  name: string;
  brand: string;
  kcal: number;
  p: number;
  c: number;
  sugar: number;
  f: number;
  sat: number;
  salt: number;
  fiber: number;
  servingG: number;
  serving: string;
  nutri: string;
  nova: number;
  additives: string[];
  norm: string;
};

const ALL_PRODUCTS: Product[] = (() => {
  const seen = new Set<string>();
  const list: Product[] = [];
  for (const r of [...PRODUCTOS_EXTRA, ...PRODUCTOS]) {
    if (seen.has(r[0])) continue;
    seen.add(r[0]);
    const adds: string[] = [];
    for (const code of r[15].split(/\s+/).filter(Boolean)) {
      const base = code.replace(/(iii|ii|i)$/, "");
      if (!adds.includes(base)) adds.push(base);
    }
    list.push({
      code: r[0],
      name: r[1],
      brand: r[2],
      kcal: r[3],
      p: r[4],
      c: r[5],
      sugar: r[6],
      f: r[7],
      sat: r[8],
      salt: r[9],
      fiber: r[10],
      servingG: r[11],
      serving: r[12],
      nutri: r[13],
      nova: r[14],
      additives: adds,
      norm: normText(`${r[1]} ${r[2]}`),
    });
  }
  return list;
})();

const PRODUCT_FOODS: Food[] = ALL_PRODUCTS.map((pr) => ({
  key: `p${pr.code}`,
  name: pr.brand ? `${pr.name} (${pr.brand})` : pr.name,
  norm: pr.norm,
  per100: true,
  kcal: pr.kcal,
  p: pr.p,
  c: pr.c,
  f: pr.f,
  portions: pr.servingG > 0 ? [{ label: "1 ración", grams: pr.servingG }] : [],
}));

// Aditivos: nombre y si conviene vigilarlo (criterio orientativo: nitritos/nitratos, edulcorantes
// artificiales, fosfatos, sulfitos, carragenano, CMC, E471, EDTA y caramelo E150d).
const ADDITIVES: Record<string, [string, boolean]> = {
  e120: ["Cochinilla", false], e14xx: ["Almidón modificado", false], e150d: ["Caramelo de sulfito amónico", true],
  e160a: ["Carotenos", false], e160b: ["Annato", false], e200: ["Ácido sórbico", false], e202: ["Sorbato potásico", false],
  e220: ["Dióxido de azufre", true], e223: ["Metabisulfito sódico", true], e249: ["Nitrito potásico", true],
  e250: ["Nitrito sódico", true], e251: ["Nitrato sódico", true], e252: ["Nitrato potásico", true],
  e261: ["Acetato potásico", false], e270: ["Ácido láctico", false], e282: ["Propionato cálcico", false],
  e296: ["Ácido málico", false], e300: ["Ácido ascórbico", false], e301: ["Ascorbato sódico", false],
  e304: ["Palmitato de ascorbilo", false], e306: ["Tocoferoles", false], e307: ["Alfa-tocoferol", false],
  e315: ["Ácido eritorbico", false], e316: ["Eritorbato sódico", false], e322: ["Lecitinas", false],
  e325: ["Lactato sódico", false], e326: ["Lactato potásico", false], e330: ["Ácido cítrico", false],
  e331: ["Citratos sódicos", false], e338: ["Ácido fosfórico", true], e339: ["Fosfatos sódicos", true],
  e340: ["Fosfatos potásicos", true], e341: ["Fosfatos cálcicos", true], e385: ["EDTA cálcico disódico", true],
  e407: ["Carragenano", true], e410: ["Goma garrofín", false], e412: ["Goma guar", false], e415: ["Goma xantana", false],
  e418: ["Goma gellan", false], e420: ["Sorbitol", false], e422: ["Glicerol", false], e440: ["Pectinas", false],
  e450: ["Difosfatos", true], e451: ["Trifosfatos", true], e452: ["Polifosfatos", true], e466: ["Carboximetilcelulosa", true],
  e471: ["Mono y diglicéridos", true], e472e: ["DATEM", false], e473: ["Sucroésteres", false], e476: ["PGPR", false],
  e481: ["Estearoil lactilato sódico", false], e500: ["Carbonatos de sodio", false], e503: ["Carbonatos de amonio", false],
  e508: ["Cloruro potásico", false], e509: ["Cloruro cálcico", false], e621: ["Glutamato monosódico", false],
  e950: ["Acesulfamo K", true], e951: ["Aspartamo", true], e952: ["Ciclamato", true], e954: ["Sacarina", true],
  e955: ["Sucralosa", true], e960a: ["Estevia", false], e960c: ["Estevia", false], e965: ["Maltitol", false], e968: ["Eritritol", false],
};

const NUTRI_POINTS: Record<string, number> = { a: 100, b: 75, c: 50, d: 25, e: 0 };
const NOVA_POINTS: Record<number, number> = { 1: 100, 2: 80, 3: 50, 4: 0 };
const NUTRI_COLORS: Record<string, string> = { a: "#038141", b: "#85BB2F", c: "#FECB02", d: "#EE8100", e: "#E63E11" };

function nutritionPoints(pr: Product): number {
  if (pr.nutri && NUTRI_POINTS[pr.nutri] != null) return NUTRI_POINTS[pr.nutri];
  let s = 70;
  if (pr.sugar > 22.5) s -= 30;
  else if (pr.sugar > 5) s -= 10;
  if (pr.sat > 5) s -= 20;
  else if (pr.sat > 1.5) s -= 5;
  if (pr.salt > 1.5) s -= 20;
  else if (pr.salt > 0.3) s -= 5;
  if (pr.kcal > 400) s -= 10;
  if (pr.fiber >= 3) s += 10;
  if (pr.p >= 8) s += 10;
  return Math.max(0, Math.min(100, s));
}

function productScore(pr: Product) {
  const risky = pr.additives.filter((a) => ADDITIVES[a]?.[1]);
  const others = pr.additives.length - risky.length;
  const nutr = nutritionPoints(pr);
  const add = Math.max(0, Math.min(100, 100 - 35 * risky.length - 5 * others));
  const proc = NOVA_POINTS[pr.nova] ?? 50;
  const score = Math.round(0.6 * nutr + 0.3 * add + 0.1 * proc);
  const label = score >= 75 ? "Excelente" : score >= 50 ? "Bueno" : score >= 25 ? "Mediocre" : "Malo";
  const color = score >= 75 ? "#1E8F4E" : score >= 50 ? "#7AC547" : score >= 25 ? "#F39C12" : "#E74C3C";
  return { score, label, color, nutr, add, proc, risky };
}

function productPoints(pr: Product) {
  const pos: string[] = [];
  const neg: string[] = [];
  const g = (n: number) => `${String(n).replace(".", ",")} g`;
  if (pr.sugar >= 0) {
    if (pr.sugar > 12.5) neg.push(`Mucho azúcar (${g(pr.sugar)})`);
    else if (pr.sugar <= 5) pos.push(`Poco azúcar (${g(pr.sugar)})`);
  }
  if (pr.sat >= 0) {
    if (pr.sat > 5) neg.push(`Muchas grasas saturadas (${g(pr.sat)})`);
    else if (pr.sat <= 1.5) pos.push(`Pocas grasas saturadas (${g(pr.sat)})`);
  }
  if (pr.salt >= 0) {
    if (pr.salt > 1.5) neg.push(`Mucha sal (${g(pr.salt)}): ojo con la tensión`);
    else if (pr.salt <= 0.3) pos.push(`Poca sal (${g(pr.salt)})`);
  }
  if (pr.kcal > 400) neg.push(`Muy calórico (${pr.kcal} kcal)`);
  else if (pr.kcal <= 100) pos.push(`Pocas calorías (${pr.kcal} kcal)`);
  if (pr.fiber >= 6) pos.push(`Rico en fibra (${g(pr.fiber)})`);
  else if (pr.fiber >= 3) pos.push(`Fuente de fibra (${g(pr.fiber)})`);
  if (pr.p >= 8) pos.push(`Buena proteína (${g(pr.p)})`);
  if (pr.nova === 4) neg.push("Ultraprocesado (NOVA 4)");
  return { pos, neg };
}

function ScoreCircle({ score, color, size }: { score: number; color: string; size: number }) {
  const r = size / 2 - 5;
  const len = 2 * Math.PI * r;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-label={`Nota ${score} de 100`} style={{ flexShrink: 0 }}>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#E5E5E5" strokeWidth={6} />
      <circle
        cx={size / 2}
        cy={size / 2}
        r={r}
        fill="none"
        stroke={color}
        strokeWidth={6}
        strokeLinecap="round"
        strokeDasharray={`${(len * score) / 100} ${len}`}
        transform={`rotate(-90 ${size / 2} ${size / 2})`}
      />
      <text x="50%" y="50%" dominantBaseline="central" textAnchor="middle" fontSize={size * 0.32} fontWeight={700} fill={color}>
        {score}
      </text>
    </svg>
  );
}

function Escaner({
  mealLabel,
  onAdd,
  o,
}: {
  o?: number;
  mealLabel: string;
  onAdd: (item: { name: string; amount: string; kcal: number; p: number; c: number; f: number }) => void;
}) {
  const theme = useGrokTheme();
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<Product | null>(null);
  const [grams, setGrams] = useState("");
  const compact = q.replace(/\s/g, "");
  const isCode = /^\d{6,}$/.test(compact);
  const words = normText(q.trim()).split(/\s+/).filter(Boolean);
  const results =
    q.trim().length < 2
      ? []
      : isCode
        ? ALL_PRODUCTS.filter((pr) => pr.code.includes(compact)).slice(0, 8)
        : ALL_PRODUCTS.filter((pr) => words.every((w) => pr.norm.includes(w))).slice(0, 8);
  const qty = Number(grams.replace(",", "."));

  function choose(pr: Product) {
    setSel(pr);
    setGrams(String(pr.servingG > 0 ? pr.servingG : 100));
  }

  const sc = sel ? productScore(sel) : null;
  const pts = sel ? productPoints(sel) : null;
  const servG = sel ? (sel.servingG > 0 ? sel.servingG : 100) : 100;
  const hcServ = sel ? (sel.c * servG) / 100 : 0;
  const sugServ = sel && sel.sugar >= 0 ? (sel.sugar * servG) / 100 : 0;
  const diaTone: "success" | "warning" | "danger" = !sel
    ? "success"
    : hcServ > 30 || sel.sugar > 22.5
      ? "danger"
      : hcServ > 15 || sel.sugar > 10
        ? "warning"
        : "success";
  const fmt1 = (n: number) => (n < 0 ? "—" : String(Math.round(n * 10) / 10).replace(".", ","));

  return (
    <Panel heading="Escáner de productos" id="cal-escaner" o={o}>
      <Hint>{`${ALL_PRODUCTS.length} productos · nombre, marca o código`}</Hint>
      <Input label="Nombre, marca o código de barras" value={q} onChange={(v) => { setQ(v); setSel(null); }} placeholder="Ej.: bimbo, skyr, 8412600028568" />
      {!sel && results.length > 0 ? (
        <div style={{ border: `1px solid ${theme.fill.secondary}`, borderRadius: 12, overflow: "hidden", marginTop: 4 }}>
          {results.map((pr) => {
            const s = productScore(pr);
            return (
              <button
                key={pr.code}
                type="button"
                onClick={() => choose(pr)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 10,
                  width: "100%",
                  border: "none",
                  borderBottom: `1px solid ${theme.fill.secondary}`,
                  background: "transparent",
                  padding: "8px 12px",
                  cursor: "pointer",
                  textAlign: "left",
                  fontFamily: theme.font.family,
                }}
              >
                <ScoreCircle score={s.score} color={s.color} size={40} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: "block", ...theme.font.subtext, color: theme.text.primary }}>{pr.name}</span>
                  <span style={{ display: "block", ...theme.font.caption, color: theme.text.tertiary }}>{`${pr.brand || "Sin marca"} · ${s.label}`}</span>
                </span>
              </button>
            );
          })}
        </div>
      ) : null}
      {!sel && q.trim().length >= 2 && results.length === 0 ? <Status tone="neutral">{NOT_FOUND_MSG}</Status> : null}
      {sel && sc && pts ? (
        <div style={{ border: `1px solid ${theme.fill.secondary}`, borderRadius: theme.radius.xl, padding: 14, marginTop: 8, fontFamily: theme.font.family }}>
          <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
            <ScoreCircle score={sc.score} color={sc.color} size={84} />
            <div style={{ minWidth: 0 }}>
              <div style={{ ...theme.font.body1, color: theme.text.primary, fontWeight: theme.weight.semibold }}>{sel.name}</div>
              <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{`${sel.brand || "Sin marca"} · ${sel.code}`}</div>
              <div style={{ ...theme.font.heading3, color: sc.color, fontWeight: 700, marginTop: 2 }}>{`${sc.label} · ${sc.score}/100`}</div>
            </div>
          </div>
          <More label="Cómo se calcula la nota">
            <Text>{`Nota = 60 % calidad nutricional (${sc.nutr}) + 30 % aditivos (${sc.add}) + 10 % procesado NOVA (${sc.proc}). Es orientativa y no es la de Yuka.`}</Text>
          </More>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 10, flexWrap: "wrap" }}>
            <div style={{ display: "flex", gap: 2 }} aria-label={`Nutri-Score ${sel.nutri.toUpperCase() || "sin dato"}`}>
              {["a", "b", "c", "d", "e"].map((l) => (
                <span
                  key={l}
                  style={{
                    width: l === sel.nutri ? 30 : 22,
                    height: l === sel.nutri ? 30 : 22,
                    borderRadius: 6,
                    background: NUTRI_COLORS[l],
                    opacity: !sel.nutri || l === sel.nutri ? 1 : 0.35,
                    color: "#FFFFFF",
                    fontWeight: 700,
                    display: "inline-flex",
                    alignItems: "center",
                    justifyContent: "center",
                    fontSize: l === sel.nutri ? 16 : 12,
                  }}
                >
                  {l.toUpperCase()}
                </span>
              ))}
            </div>
            <Status tone={sel.nova === 4 ? "danger" : sel.nova === 3 ? "warning" : sel.nova ? "success" : "neutral"}>
              {sel.nova ? `NOVA ${sel.nova}${sel.nova === 4 ? " · ultraprocesado" : sel.nova === 3 ? " · procesado" : " · poco procesado"}` : "NOVA sin dato"}
            </Status>
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 6, marginTop: 10 }}>
            {[
              ["Energía", `${sel.kcal} kcal`],
              ["Proteína", `${fmt1(sel.p)} g`],
              ["Hidratos", `${fmt1(sel.c)} g`],
              ["Azúcares", `${fmt1(sel.sugar)} g`],
              ["Grasa", `${fmt1(sel.f)} g`],
              ["Saturadas", `${fmt1(sel.sat)} g`],
              ["Sal", `${fmt1(sel.salt)} g`],
              ["Fibra", `${fmt1(sel.fiber)} g`],
            ].map(([k, v]) => (
              <div key={k} style={{ background: theme.fill.secondary, borderRadius: 10, padding: "6px 8px" }}>
                <div style={{ ...theme.font.caption, color: theme.text.tertiary }}>{`${k} /100 g`}</div>
                <div style={{ ...theme.font.subtext, color: theme.text.primary, fontWeight: theme.weight.semibold }}>{v}</div>
              </div>
            ))}
          </div>
          {pts.pos.length ? (
            <div style={{ marginTop: 10 }}>
              {pts.pos.map((t) => (
                <div key={t} style={{ ...theme.font.subtext, color: theme.text.primary }}>{`🟢 ${t}`}</div>
              ))}
            </div>
          ) : null}
          {pts.neg.length ? (
            <div style={{ marginTop: 6 }}>
              {pts.neg.map((t) => (
                <div key={t} style={{ ...theme.font.subtext, color: theme.text.primary }}>{`🔴 ${t}`}</div>
              ))}
            </div>
          ) : null}
          <div style={{ ...theme.font.subtext, color: theme.text.tertiary, marginTop: 10 }}>
            {sel.additives.length ? `Aditivos (${sel.additives.length})` : "Sin aditivos registrados ✅"}
          </div>
          {sel.additives.length ? (
            <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 4 }}>
              {sel.additives.map((a) => {
                const info = ADDITIVES[a];
                return (
                  <span
                    key={a}
                    style={{
                      ...theme.font.caption,
                      borderRadius: theme.radius.full,
                      padding: "3px 8px",
                      background: info?.[1] ? "#FDECEA" : theme.fill.secondary,
                      color: info?.[1] ? "#B03A2E" : theme.text.primary,
                    }}
                  >
                    {`${info?.[1] ? "⚠️ " : ""}${a.toUpperCase()}${info ? ` ${info[0]}` : ""}`}
                  </span>
                );
              })}
            </div>
          ) : null}
          <div style={{ marginTop: 10 }}>
            <Status tone={diaTone}>
              {`Diabetes: ${n0(hcServ)} g de hidratos y ${sel.sugar >= 0 ? `${n0(sugServ)} g de azúcares` : "azúcares sin dato"} por ${sel.servingG > 0 ? `ración (${sel.serving || `${servG} g`})` : "100 g"}`}
            </Status>
            <div style={{ ...theme.font.caption, color: theme.text.tertiary, marginTop: 4 }}>
              {diaTone === "danger"
                ? "Mejor evitarlo."
                : diaTone === "warning"
                  ? "Con moderación."
                  : "Encaja bien."}
            </div>
          </div>
          <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
            {sel.servingG > 0 ? (
              <Button label={`1 ración · ${sel.servingG} g`} onClick={() => setGrams(String(sel.servingG))} />
            ) : null}
            <Button label="100 g" onClick={() => setGrams("100")} />
          </div>
          <Input label="Gramos (o ml)" value={grams} onChange={setGrams} type="number" />
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, flexWrap: "wrap", marginTop: 8 }}>
            <div style={{ ...theme.font.subtext, color: theme.text.primary, fontWeight: theme.weight.semibold }}>
              {`${n0((sel.kcal * (qty || 0)) / 100)} kcal · HC ${n0((sel.c * (qty || 0)) / 100)} g`}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <Button label="Cerrar" onClick={() => setSel(null)} />
              <Button
                label={`Añadir a mi día (${mealLabel})`}
                variant="primary"
                disabled={!(qty > 0)}
                onClick={() => {
                  const k = qty / 100;
                  onAdd({
                    name: sel.brand ? `${sel.name} (${sel.brand})` : sel.name,
                    amount: `${qty} g`,
                    kcal: sel.kcal * k,
                    p: sel.p * k,
                    c: sel.c * k,
                    f: sel.f * k,
                  });
                  setSel(null);
                  setQ("");
                }}
              />
            </div>
          </div>
        </div>
      ) : null}
      <More label="Fuentes">
        <Text>Datos de Open Food Facts (base abierta y colaborativa; pueden tener errores). La nota es orientativa y no es la de Yuka. Aditivos marcados ⚠️: los que conviene limitar según EFSA/OMS (nitritos, edulcorantes artificiales, fosfatos, sulfitos, carragenano…).</Text>
      </More>
    </Panel>
  );
}

function RutinaPanel({
  visible,
  onStrengthFinished,
  part,
}: {
  visible: boolean;
  onStrengthFinished: (exercises: DoneExercise[]) => void;
  part: "main" | "extra";
}) {
  const [routineId, setRoutineId] = useState<RoutineId>("a");
  const routine = ROUTINES.find((item) => item.id === routineId) ?? ROUTINES[0];
  const sw = useSwaps(`${todayISO()}#libre`, routine.exerciseIds);
  const idsKey = sw.slots.map((slot) => slot.id).join(",");
  const steps = useMemo(() => buildRoutineSteps(idsKey.split(",") as ExerciseId[]), [idsKey]);
  if (part === "extra") {
    return (
      <>
        <Panel heading="Después de caminar" id="estiramientos" collapsible>
          <Text>
            Por la tarde, camina 30 minutos a paso ligero (hasta 45 en unas 4 semanas). Luego
            estira 2 minutos, sin rebotes: pantorrillas, cuádriceps, isquiotibiales y pecho.
          </Text>
        </Panel>
        <Panel heading="Progresión" id="progresion" collapsible>
          <Text>
            Cuando las 2 vueltas te resulten fáciles, haz 3 o pasa a mancuernas de 6-8 kg. Antes
            de subir la intensidad, consúltalo con tu médico.
          </Text>
        </Panel>
      </>
    );
  }
  return (
    <>
      <Panel heading="Rutina libre · 10 min" id="fuerza">
        <Hint>1 min calentar · 2 vueltas · 40 s / 15 s</Hint>
        <Segmented
          options={ROUTINES.map((item) => ({ value: item.id, label: item.label }))}
          value={routineId}
          onChange={setRoutineId}
        />
        <Text>{routine.subtitle}</Text>
        <ol className="k-steps swap-steps">
          {sw.slots.map((slot, index) => (
            <li key={slot.base}>
              <span className="k-steps__n" aria-hidden="true">
                {index + 1}
              </span>
              <span className="k-steps__body">
                <span className="k-steps__title">{exerciseById(slot.id).title}</span>
                <span className="k-steps__detail">{exerciseById(slot.id).equipment}</span>
                <SwapNote slot={slot} />
                <SwapActions slot={slot} sw={sw} />
              </span>
            </li>
          ))}
        </ol>
        <SwapDialogs sw={sw} />
        <CountdownTimer
          steps={steps}
          doneLabel="Rutina terminada"
          startLabel="Iniciar"
          size={180}
          visible={visible}
          onFinished={() => onStrengthFinished(doneList(sw.slots))}
        />
      </Panel>
    </>
  );
}

function EjerciciosPanel({ visible }: { visible: boolean }) {
  const [selected, setSelected] = useState<ExerciseId>("press-banca");
  const theme = useGrokTheme();
  return (
    <Panel heading="Guía de ejercicios" id="guia">
      <Select
        label="Ejercicio"
        options={EXERCISES.map((item) => ({ value: item.id, label: item.title }))}
        value={selected}
        onChange={setSelected}
      />
      <div className="ex-layout">
        <div className="ex-grid" role="group" aria-label="Todos los ejercicios">
          {EXERCISES.map((item) => (
            <button
              key={item.id}
              type="button"
              className="ex-chip"
              aria-pressed={item.id === selected}
              onClick={() => setSelected(item.id)}
              style={{ fontFamily: theme.font.family }}
            >
              <span className="ex-chip__t">{item.title}</span>
              <span className="ex-chip__m">{item.muscles}</span>
            </button>
          ))}
        </div>
        <div className="ex-guide">
          <ExerciseGuide id={selected} playing={visible} />
        </div>
      </div>
    </Panel>
  );
}

function RegistroPanel({
  logs,
  setLogs,
  onRemoveDay,
}: {
  logs: DayLog[];
  setLogs: (action: DayLog[] | ((prev: DayLog[]) => DayLog[])) => void;
  onRemoveDay: (date: string) => void;
}) {
  const theme = useGrokTheme();
  const today = todayISO();
  const [date, setDate] = useState(today);
  const [walk, setWalk] = useState("");
  const [strength, setStrength] = useState(false);
  const [glucoseBefore, setGlucoseBefore] = useState("");
  const [glucoseAfter, setGlucoseAfter] = useState("");
  const [km, setKm] = useState("");
  const [kcalA, setKcalA] = useState("");
  const [kcalT, setKcalT] = useState("");
  const [elev, setElev] = useState("");
  const [pace, setPace] = useState("");
  const [hr, setHr] = useState("");
  const [message, setMessage] = useState("");
  const week = weekStats(logs, today);
  const weekLogs = logs.filter((l) => l.date >= week.monday && l.date <= week.sunday);
  const weekKm = weekLogs.reduce((s, l) => s + (l.walkKm ?? 0), 0);
  const weekKcal = weekLogs.reduce((s, l) => s + (l.kcalActive ?? 0), 0);
  const numStr = (n?: number) => (n == null ? "" : String(n).replace(".", ","));
  const streak = activityStreak(logs, today);
  const existing = logs.some((log) => log.date === date);

  useEffect(() => {
    const log = logs.find((item) => item.date === date);
    if (log) {
      setWalk(log.walkMin > 0 ? String(log.walkMin) : "");
      setStrength(log.strength);
      setGlucoseBefore(log.glucoseBefore);
      setGlucoseAfter(log.glucoseAfter);
      setKm(numStr(log.walkKm));
      setKcalA(numStr(log.kcalActive));
      setKcalT(numStr(log.kcalTotal));
      setElev(numStr(log.elevM));
      setPace(log.pace ?? "");
      setHr(numStr(log.hrAvg));
    } else {
      setWalk("");
      setStrength(false);
      setGlucoseBefore("");
      setGlucoseAfter("");
      setKm("");
      setKcalA("");
      setKcalT("");
      setElev("");
      setPace("");
      setHr("");
    }
  }, [date, logs]);

  function save() {
    if (!isISODate(date)) {
      setMessage("Usa una fecha con el formato aaaa-mm-dd.");
      return;
    }
    const minutes = walk.trim() === "" ? 0 : parseDecimal(walk);
    if (minutes == null || minutes < 0 || minutes > 300 || !Number.isInteger(minutes)) {
      setMessage("Los minutos de caminata deben ser un número entero entre 0 y 300.");
      return;
    }
    const opt = (v: string, min: number, max: number, int: boolean): number | undefined | null => {
      if (v.trim() === "") return undefined;
      const n = parseDecimal(v);
      if (n == null || n < min || n > max || (int && !Number.isInteger(n))) return null;
      return int ? n : Math.round(n * 100) / 100;
    };
    const kmN = opt(km, 0, 100, false);
    const kaN = opt(kcalA, 0, 5000, true);
    const ktN = opt(kcalT, 0, 6000, true);
    const elN = opt(elev, 0, 5000, true);
    const hrN = opt(hr, 30, 220, true);
    const paceN = pace.trim();
    if (kmN === null || kaN === null || ktN === null || elN === null || hrN === null) {
      setMessage("Revisa km, kcal, desnivel o pulso: deben ser números válidos.");
      return;
    }
    if (paceN && !/^\d{1,2}:[0-5]\d$/.test(paceN)) {
      setMessage("El ritmo va como mm:ss, por ejemplo 8:56.");
      return;
    }
    setLogs((prev) =>
      upsertLog(prev, {
        date,
        walkMin: minutes,
        strength,
        glucoseBefore: glucoseBefore.trim(),
        glucoseAfter: glucoseAfter.trim(),
        // Si se quita «Fuerza hecha», el detalle de ejercicios deja de tener sentido.
        ...(strength ? {} : { exercises: undefined }),
        walkKm: kmN,
        kcalActive: kaN,
        kcalTotal: ktN,
        elevM: elN,
        pace: paceN || undefined,
        hrAvg: hrN,
      }),
    );
    setMessage(`Guardado el ${formatDayYear(date)}.`);
  }

  function removeDay() {
    onRemoveDay(date);
    setMessage(`Borrado el ${formatDayYear(date)}.`);
  }

  const recent = [...logs].sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 14);

  return (
    <Cols
      left={
        <>
<Panel o={1} heading="Esta semana" id="metas">
        <Hint>{`${formatDay(week.monday)} – ${formatDay(week.sunday)} · meta 5 + 5`}</Hint>
        <Grid columns={2} plain>
          <GoalRing value={week.walks} total={5} label="Caminatas" color={markColor(0, theme)} />
          <GoalRing value={week.strength} total={5} label="Fuerza" color={markColor(1, theme)} />
        </Grid>
        <WeekStrip logs={logs} monday={week.monday} />
        <Hint>Punto 1: caminar · punto 2: fuerza</Hint>
        <Metrics
          metrics={[
            { value: String(week.minutes), label: "Minutos caminados" },
            { value: `${fmtKm(weekKm)} km`, label: "Distancia" },
            { value: String(weekKcal), label: "Kcal activas" },
            {
              value: streak === 0 ? "0" : String(streak),
              label: "Racha",
              detail:
                streak === 0
                  ? "Hoy puedes empezar"
                  : streak === 1
                    ? "1 día seguido"
                    : `${streak} días seguidos`,
              tone: streak >= 3 ? "success" : undefined,
            },
          ]}
        />
        <More>
          <Text>
            Empieza con 30 minutos a paso ligero (puedes hablar, pero no cantar) y ve
            subiendo hasta 45 minutos en unas 4 semanas. Si puedes, camina después de
            comer o cenar: ayuda a controlar el azúcar.
          </Text>
        </More>
      </Panel>
<Panel o={3} heading="Últimos días" id="historial">
        {recent.length === 0 ? (
          <Text>Aún no hay registros. Guarda el primer día arriba.</Text>
        ) : (
          <Table
            columns={["Fecha", "Caminata", "Fuerza", "Glucosa"]}
            rows={recent.map((log) => [
              formatDayYear(log.date),
              log.walkMin > 0 ? `${log.walkMin} min${walkSummary(log) ? ` · ${walkSummary(log)}` : ""}` : "—",
              log.strength ? { text: strengthSummary(log), tone: "success" as const } : "No",
              log.glucoseBefore || log.glucoseAfter
                ? `${log.glucoseBefore || "—"} → ${log.glucoseAfter || "—"}`
                : "—",
            ])}
          />
        )}
        {recent.some((log) => log.strength) ? (
          <>
            <SubHead>Qué ejercicios hiciste</SubHead>
            <ul className="done-list" aria-label="Ejercicios de fuerza por día">
              {recent
                .filter((log) => log.strength)
                .map((log) => (
                  <li key={log.date}>
                    <div className="done-list__day">{formatDayYear(log.date)}</div>
                    {log.exercises && log.exercises.length ? (
                      <ul>
                        {log.exercises.map((item, i) => (
                          <li key={`${item.id}-${i}`}>{doneLine(item)}</li>
                        ))}
                      </ul>
                    ) : (
                      <div className="done-list__none">Fuerza hecha</div>
                    )}
                  </li>
                ))}
            </ul>
          </>
        ) : null}
      </Panel>
        </>
      }
      right={
        <>
<Panel o={2} heading="Apuntar el día" id="apuntar">
        <Input label="Fecha (aaaa-mm-dd)" value={date} onChange={setDate} placeholder={today} />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, margin: "8px 0" }}>
          <Button label="Usar hoy" onClick={() => setDate(today)} />
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(90px, 1fr))", gap: 8 }}>
          <Input label="Minutos" value={walk} onChange={setWalk} placeholder="36" type="number" />
          <Input label="Km" value={km} onChange={setKm} placeholder="3,98" />
          <Input label="Kcal activas" value={kcalA} onChange={setKcalA} placeholder="318" type="number" />
        </div>
        <Toggle label="Fuerza hecha" value={strength} onChange={setStrength} />
        {strength && logs.find((item) => item.date === date)?.exercises?.length ? (
          <Text>{`Ejercicios: ${logs.find((item) => item.date === date)!.exercises!.map(doneLine).join(" · ")}.`}</Text>
        ) : null}
        <More label="Más datos del reloj y glucosa">
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))", gap: 8 }}>
          <Input label="Kcal totales" value={kcalT} onChange={setKcalT} placeholder="388" type="number" />
          <Input label="Desnivel (m)" value={elev} onChange={setElev} placeholder="70" type="number" />
          <Input label="Ritmo (min/km)" value={pace} onChange={setPace} placeholder="8:56" />
          <Input label="FC media (lpm)" value={hr} onChange={setHr} placeholder="136" type="number" />
        </div>
        <Input
          label="Glucosa antes de caminar (opcional)"
          value={glucoseBefore}
          onChange={setGlucoseBefore}
          placeholder="mg/dl"
          type="number"
        />
        <Input
          label="Glucosa después de caminar (opcional)"
          value={glucoseAfter}
          onChange={setGlucoseAfter}
          placeholder="mg/dl"
          type="number"
        />
        </More>
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <Button label="Guardar" onClick={save} variant="primary" />
          <Button label="Borrar día" onClick={removeDay} disabled={!existing} />
        </div>
        {message ? <Text>{message}</Text> : null}
      </Panel>
        </>
      }
    />
  );
}

function PesoPanel({
  weights,
  setWeights,
  onRemoveWeight,
}: {
  onRemoveWeight: (date: string) => void;
  weights: WeightEntry[];
  setWeights: (
    action: WeightEntry[] | ((prev: WeightEntry[]) => WeightEntry[]),
  ) => void;
}) {
  const sorted = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const latest = sorted[sorted.length - 1];
  const [date, setDate] = useState(todayISO());
  const [kg, setKg] = useState(latest ? latest.kg.toFixed(1).replace(".", ",") : "");
  const [message, setMessage] = useState("");
  const existing = sorted.some((entry) => entry.date === date);
  const change = latest ? latest.kg - START_KG : 0;
  const changeLabel =
    change === 0
      ? "Igual que el 1 nov"
      : `${change > 0 ? "+" : "−"}${Math.abs(change).toFixed(1).replace(".", ",")} kg desde el 1 nov`;
  const values = sorted.map((entry) => entry.kg);
  const min = values.length ? Math.min(...values) : START_KG;
  const max = values.length ? Math.max(...values) : START_KG;
  const span = Math.max(2, max - min);
  const floor = Math.max(0, Math.floor(min - span * 0.35));
  const ceiling = Math.ceil(max + span * 0.35);

  function save() {
    if (!isISODate(date)) {
      setMessage("Usa una fecha con el formato aaaa-mm-dd.");
      return;
    }
    const value = parseDecimal(kg);
    if (value == null || value < 40 || value > 250) {
      setMessage("El peso debe estar entre 40 y 250 kg.");
      return;
    }
    const rounded = Math.round(value * 10) / 10;
    setWeights((prev) =>
      [...prev.filter((entry) => entry.date !== date), { date, kg: rounded }].sort(
        (a, b) => (a.date < b.date ? -1 : 1),
      ),
    );
    setMessage(`Guardado: ${formatKg(rounded)} el ${formatDayYear(date)}.`);
  }

  function removeWeight() {
    onRemoveWeight(date);
    setMessage(`Borrado el peso del ${formatDayYear(date)}.`);
  }

  return (
    <>
      <Panel heading="Peso" id="peso">
        <Hint>Inicio 92,7 kg (1 nov) · 1 vez por semana</Hint>
        <div className="split">
        <div className="split__a">
        {latest ? (
          <Metrics
            metrics={[
              {
                value: formatKg(latest.kg),
                label: "Último peso",
                detail: formatDayYear(latest.date),
              },
              {
                value: `${change > 0 ? "+" : change < 0 ? "−" : ""}${Math.abs(change).toFixed(1).replace(".", ",")} kg`,
                label: "Cambio",
                detail: changeLabel,
                tone: change < 0 ? "success" : undefined,
              },
              { value: formatImc(latest.kg), label: "IMC", detail: "Con 180 cm" },
            ]}
          />
        ) : (
          <Text>Aún no hay pesos guardados.</Text>
        )}
        {sorted.length > 0 ? (
          <LineChart
            points={sorted.map((entry) => ({
              label: formatDay(entry.date),
              value: entry.kg,
            }))}
            floor={floor}
            ceiling={ceiling}
            format={(value) => `${value.toFixed(1).replace(".", ",")} kg`}
            labels={["Peso", "Inicio 92,7 kg"]}
            secondary={{
              label: "Inicio 92,7 kg",
              values: sorted.map(() => START_KG),
            }}
            annotations={[
              { at: 0, label: "Inicio", value: START_KG },
              ...(sorted.length > 1
                ? [
                    {
                      at: sorted.length - 1,
                      label: formatKg(sorted[sorted.length - 1].kg),
                      value: sorted[sorted.length - 1].kg,
                    },
                  ]
                : []),
            ]}
          />
        ) : null}
        </div>
        <div className="split__b">
        <Input label="Fecha (aaaa-mm-dd)" value={date} onChange={setDate} placeholder={todayISO()} />
        <Input label="Peso (kg)" value={kg} onChange={setKg} placeholder="92,7" type="number" />
        <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
          <Button label="Guardar peso" onClick={save} variant="primary" />
          <Button label="Borrar peso" onClick={removeWeight} disabled={!existing} />
        </div>
        {message ? <Text>{message}</Text> : null}
        {sorted.length > 0 ? (
          <Table
            columns={["Fecha", "Peso", "IMC"]}
            rows={[...sorted]
              .reverse()
              .map((entry) => [formatDayYear(entry.date), formatKg(entry.kg), formatImc(entry.kg)])}
            align={["start", "end", "end"]}
          />
        ) : null}
        </div>
        </div>
      </Panel>
    </>
  );
}

type Area = "hoy" | "entreno" | "comida" | "progreso" | "mas";
type IconName = "home" | "dumbbell" | "food" | "chart" | "more" | "play" | "drop" | "scale" | "check" | "bulb" | "search" | "walk" | "flame" | "arrowDown" | "arrowUp" | "plus" | "chevron";
type Setter<T> = (action: T | ((prev: T) => T)) => void;

const ICON_PATHS: Record<IconName, string[]> = {
  home: ["M3 10.5 12 3l9 7.5", "M5 9.5V21h5v-6h4v6h5V9.5"],
  dumbbell: ["M6.5 6.5v11", "M17.5 6.5v11", "M3.5 9v6", "M20.5 9v6", "M6.5 12h11"],
  food: ["M7 3v8", "M4 3v5a3 3 0 0 0 6 0V3", "M7 11v10", "M17 21V3c-2.2 1.2-3.5 3.6-3.5 7v3H17"],
  chart: ["M4 20h16", "M7 16v-5", "M12 16V7", "M17 16v-8"],
  more: ["M5 5h5v5H5z", "M14 5h5v5h-5z", "M5 14h5v5H5z", "M14 14h5v5h-5z"],
  play: ["M8 5.5v13l11-6.5z"],
  drop: ["M12 3.5c3.5 4.2 6 7.4 6 10.5a6 6 0 0 1-12 0c0-3.1 2.5-6.3 6-10.5z"],
  scale: ["M4 4h16v16H4z", "M8.5 10a5 5 0 0 1 7 0", "M12 10l1.5-2"],
  check: ["M4 12.5l5 5L20 6.5"],
  bulb: ["M9 18h6", "M10 21h4", "M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"],
  search: ["M10.5 17a6.5 6.5 0 1 0 0-13 6.5 6.5 0 0 0 0 13z", "M15.5 15.5 20 20"],
  walk: ["M13 4.5a1.5 1.5 0 1 0 0-.01", "M10 21l2-6 3 3v3", "M9 11l3-3 3 3 3 1", "M12 8l-1 5"],
  flame: ["M12 21a6 6 0 0 0 6-6c0-4-3-6-4-10-2 2-3 4-3 6-1-1-1.5-2-1.5-3C7 9.5 6 12 6 15a6 6 0 0 0 6 6z"],
  arrowDown: ["M12 5v14", "M6 13l6 6 6-6"],
  arrowUp: ["M12 19V5", "M6 11l6-6 6 6"],
  plus: ["M12 5v14", "M5 12h14"],
  chevron: ["M9 6l6 6-6 6"],
};

function Icon({ name, size, color, strokeWidth }: { name: IconName; size?: number; color?: string; strokeWidth?: number }) {
  const s = size ?? 22;
  return (
    <svg width={s} height={s} viewBox="0 0 24 24" fill="none" stroke={color ?? "currentColor"} strokeWidth={strokeWidth ?? 1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden style={{ flex: "0 0 auto", display: "block" }}>
      {ICON_PATHS[name].map((d, i) => (
        <path key={i} d={d} fill={name === "play" ? (color ?? "currentColor") : "none"} />
      ))}
    </svg>
  );
}

function Card({ children, tint, onClick, pad, o }: { children: ReactNode; tint?: string; onClick?: () => void; pad?: number; o?: number }) {
  const theme = useGrokTheme();
  return (
    <div
      className={`ep-card${onClick ? " is-click" : ""}`}
      onClick={onClick}
      role={onClick ? "button" : undefined}
      tabIndex={onClick ? 0 : undefined}
      onKeyDown={onClick ? (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } } : undefined}
      style={{
        background: tint ?? theme.bg.elevated,
        border: `1px solid ${theme.border.subtle}`,
        fontFamily: theme.font.family,
        order: o,
        ...(pad != null ? { padding: pad } : {}),
      }}
    >
      {children}
    </div>
  );
}

function Eyebrow({ children }: { children: ReactNode }) {
  const theme = useGrokTheme();
  return (
    <div style={{ ...theme.font.label, color: theme.text.secondary, fontWeight: theme.weight.semibold, textTransform: "uppercase", letterSpacing: "0.06em" }}>
      {children}
    </div>
  );
}

function ActivityRings({ rings, size }: { rings: { ratio: number; color: string }[]; size: number }) {
  const thick = Math.round(size * 0.1);
  const gap = 3;
  const c = size / 2;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden style={{ flex: "0 0 auto" }}>
      {rings.map((r, i) => {
        const radius = c - thick / 2 - i * (thick + gap);
        const circ = 2 * Math.PI * radius;
        const v = Math.max(0, Math.min(1, r.ratio));
        return (
          <g key={i}>
            <circle cx={c} cy={c} r={radius} fill="none" stroke={r.color} strokeOpacity={0.18} strokeWidth={thick} />
            <circle
              cx={c}
              cy={c}
              r={radius}
              fill="none"
              stroke={r.color}
              strokeWidth={thick}
              strokeLinecap="round"
              strokeDasharray={`${Math.max(0.001, circ * v)} ${circ}`}
              transform={`rotate(-90 ${c} ${c})`}
              style={{ transition: "stroke-dasharray 700ms cubic-bezier(.2,.8,.2,1)" }}
            />
          </g>
        );
      })}
    </svg>
  );
}

function PrimaryButton({ label, icon, onClick }: { label: string; icon?: IconName; onClick: () => void }) {
  const theme = useGrokTheme();
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        display: "inline-flex",
        alignItems: "center",
        gap: 8,
        border: "none",
        cursor: "pointer",
        borderRadius: theme.radius.full,
        padding: "10px 18px",
        background: theme.fill.accent,
        color: "#FFFFFF",
        fontFamily: theme.font.family,
        ...theme.font.body1,
        fontWeight: theme.weight.semibold,
      }}
    >
      {icon ? <Icon name={icon} size={18} color="#FFFFFF" /> : null}
      {label}
    </button>
  );
}

function QuickAction({ icon, label, onClick }: { icon: IconName; label: string; onClick: () => void }) {
  const theme = useGrokTheme();
  return (
    <button
      type="button"
      onClick={onClick}
      style={{
        flex: "1 1 58px",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        gap: 6,
        border: `1px solid ${theme.border.subtle}`,
        background: theme.bg.elevated,
        borderRadius: 16,
        padding: "12px 8px",
        cursor: "pointer",
        color: theme.text.primary,
        fontFamily: theme.font.family,
        ...theme.font.label,
        fontWeight: theme.weight.semibold,
      }}
    >
      <span style={{ width: 36, height: 36, borderRadius: 12, background: theme.fill.accentSubtle, display: "flex", alignItems: "center", justifyContent: "center" }}>
        <Icon name={icon} size={20} color={theme.text.accent} />
      </span>
      {label}
    </button>
  );
}

function roundBtn(theme: ReturnType<typeof useGrokTheme>) {
  return {
    border: "none",
    cursor: "pointer",
    borderRadius: theme.radius.full,
    padding: "6px 12px",
    minWidth: 36,
    background: theme.fill.secondary,
    color: theme.text.primary,
    fontFamily: theme.font.family,
    ...theme.font.subtext,
    fontWeight: theme.weight.semibold,
  };
}

function Panel({
  heading,
  id,
  caption,
  actions,
  collapsible,
  defaultOpen,
  o,
  children,
}: {
  heading?: string;
  id?: string;
  caption?: string;
  actions?: ReactNode;
  collapsible?: boolean;
  defaultOpen?: boolean;
  o?: number;
  children?: ReactNode;
}) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(collapsible ? !!defaultOpen : true);
  const toggle = () => setOpen(!open);
  return (
    <section
      id={id}
      className="ep-card ep-panel"
      style={{ background: theme.bg.elevated, border: `1px solid ${theme.border.subtle}`, fontFamily: theme.font.family, order: o }}
    >
      {heading || actions ? (
        collapsible ? (
          <button type="button" className="ep-panel__head" onClick={toggle} aria-expanded={open}>
            <Eyebrow>{heading ?? ""}</Eyebrow>
            <span style={{ display: "inline-flex", alignItems: "center", gap: 4, ...theme.font.label, color: theme.text.accent, fontWeight: theme.weight.semibold }}>
              {open ? "Ocultar" : "Ver más"}
              <span style={{ display: "inline-flex", transform: open ? "rotate(90deg)" : "none", transition: "transform 200ms" }}>
                <Icon name="chevron" size={14} />
              </span>
            </span>
          </button>
        ) : (
          <div className="ep-panel__head">
            {heading ? <Eyebrow>{heading}</Eyebrow> : <span />}
            {actions ?? null}
          </div>
        )
      ) : null}
      {caption ? <div style={{ ...theme.font.label, color: theme.text.tertiary, marginTop: 2 }}>{caption}</div> : null}
      {open ? <div style={{ marginTop: heading ? 8 : 0 }}>{children}</div> : null}
    </section>
  );
}

/** Dos columnas en pantallas anchas; en estrechas una sola, ordenada por la prop `o` de cada elemento. */
function Cols({ left, right }: { left: ReactNode; right?: ReactNode }) {
  return (
    <div className="cols">
      <div className="col">{left}</div>
      <div className="col">{right}</div>
    </div>
  );
}

function Item({ o, children }: { o: number; children: ReactNode }) {
  return <div className="item" style={{ order: o }}>{children}</div>;
}

function Hint({ children }: { children: ReactNode }) {
  const theme = useGrokTheme();
  return <div style={{ ...theme.font.subtext, color: theme.text.secondary, fontFamily: theme.font.family, margin: "4px 0 8px" }}>{children}</div>;
}

function SubHead({ children }: { children: ReactNode }) {
  return (
    <div style={{ marginTop: 12 }}>
      <Eyebrow>{children}</Eyebrow>
    </div>
  );
}

function More({ label, children }: { label?: string; children: ReactNode }) {
  const theme = useGrokTheme();
  const [open, setOpen] = useState(false);
  return (
    <div style={{ marginTop: 6, fontFamily: theme.font.family }}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        style={{
          border: "none",
          background: "transparent",
          padding: "4px 0",
          cursor: "pointer",
          display: "inline-flex",
          alignItems: "center",
          gap: 6,
          color: theme.text.accent,
          fontFamily: theme.font.family,
          ...theme.font.label,
          fontWeight: theme.weight.semibold,
        }}
      >
        <span aria-hidden style={{ width: 15, height: 15, borderRadius: 8, border: "1.5px solid currentColor", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, fontWeight: 700, lineHeight: 1 }}>
          i
        </span>
        {open ? "Ocultar" : label ?? "Ver más"}
      </button>
      {open ? <div style={{ animation: "ep-rise 220ms ease-out both" }}>{children}</div> : null}
    </div>
  );
}

function MedNote({ children, full }: { children: ReactNode; full: string }) {
  const theme = useGrokTheme();
  return (
    <div style={{ marginTop: 10, padding: "8px 12px", borderRadius: 14, background: theme.fill.secondary, fontFamily: theme.font.family }}>
      <div style={{ ...theme.font.label, color: theme.text.secondary }}>{children}</div>
      <More label="Aviso completo">
        <div style={{ ...theme.font.label, color: theme.text.secondary }}>{full}</div>
      </More>
    </div>
  );
}

function HoyPanel({
  logs,
  setLogs,
  weights,
  entries,
  nutri,
  water,
  setWater,
  go,
}: {
  logs: DayLog[];
  setLogs: Setter<DayLog[]>;
  weights: WeightEntry[];
  entries: CalEntry[];
  nutri: NutriLog[];
  water: WaterLog[];
  setWater: Setter<WaterLog[]>;
  go: (area: Area, sub?: string) => void;
}) {
  const theme = useGrokTheme();
  const today = todayISO();
  const [start] = usePersistentCanvasState<string>("plan-inicio", PLAN_START_DEFAULT);
  const startMonday = mondayOf(isISODate(start) ? start : PLAN_START_DEFAULT);
  const rawWeek = Math.floor(daysBetween(startMonday, today) / 7) + 1;
  const week = Math.max(1, Math.min(PLAN_WEEKS, rawWeek));
  const phase = phaseForWeek(week);
  const dayIdx = weekdayIdx(today);
  const day = WEEK_PLAN[dayIdx];
  const [subsDay] = usePersistentCanvasState<DaySubs>("sustituciones-dia", EMPTY_DAY_SUBS);
  const [subsPlan] = usePersistentCanvasState<PlanSubs>("sustituciones-plan", EMPTY_PLAN_SUBS);
  const ids = resolveSlots(sessionIds(day.kind, week), subsDay[today], subsPlan).map((slot) => slot.id);
  const isStrength = ids.length > 0;
  const kind = nutriKind(day.kind);

  const sortedW = [...weights].sort((a, b) => (a.date < b.date ? -1 : 1));
  const last = sortedW[sortedW.length - 1];
  const prev = sortedW.length > 1 ? sortedW[sortedW.length - 2] : undefined;
  const kg = last ? last.kg : GOAL_START_KG;
  const target = calTargets(kind, kg);
  const todays = entries.filter((e) => e.date === today);
  const kcal = todays.reduce((s, e) => s + e.kcal, 0);
  const prot = todays.reduce((s, e) => s + e.p, 0);
  const hc = todays.reduce((s, e) => s + e.c, 0);
  const log = logs.find((l) => l.date === today);
  const walkTarget = Math.max(0, phase.walk + day.walkDelta);
  const walkMin = log?.walkMin ?? 0;
  const strengthDone = !!log?.strength;
  const moveRatio = isStrength
    ? (strengthDone ? 0.5 : 0) + (walkTarget > 0 ? Math.min(1, walkMin / walkTarget) * 0.5 : 0.5)
    : walkTarget > 0
      ? walkMin / walkTarget
      : 1;
  const glasses = water.find((w) => w.date === today)?.glasses ?? 0;
  const score = nutri.find((l) => l.date === today)?.items.length ?? 0;
  const hour = new Date().getHours();
  const hello = hour < 14 ? "Buenos días" : hour < 21 ? "Buenas tardes" : "Buenas noches";
  const tips = CAL_TIPS[kind];
  const tip = tips[Number(today.slice(8)) % tips.length];
  const toGoal = kg - GOAL_KG;
  const delta = last && prev ? last.kg - prev.kg : 0;
  const c0 = theme.dataviz.categorical[0];
  const c1 = theme.dataviz.categorical[1] ?? theme.dataviz.other;
  const c2 = theme.dataviz.categorical[2] ?? theme.dataviz.other;
  const minutes = isStrength ? stepsMinutes(buildPlanSteps(ids, phase)) : walkTarget;

  function setGlasses(n: number) {
    const v = Math.max(0, Math.min(16, n));
    setWater((p) => [...p.filter((w) => w.date !== today), { date: today, glasses: v }].sort((a, b) => (a.date < b.date ? -1 : 1)));
  }
  function addWalk(min: number) {
    setLogs((p) => upsertLog(p, { date: today, walkMin: Math.max(0, (p.find((l) => l.date === today)?.walkMin ?? 0) + min) }));
  }

  const ringRows: { color: string; label: string; value: string; goal: string; ratio: number }[] = [
    { color: c0, label: "Calorías", value: n0(kcal), goal: `/ ${n0(target.kcal)} kcal`, ratio: kcal / target.kcal },
    { color: c1, label: "Proteína", value: n0(prot), goal: `/ ${target.protein} g`, ratio: prot / target.protein },
    {
      color: c2,
      label: isStrength ? "Movimiento" : "Caminar",
      value: isStrength ? `${strengthDone ? "Fuerza ✓" : "Fuerza —"} · ${walkMin}` : `${walkMin}`,
      goal: `/ ${walkTarget} min`,
      ratio: moveRatio,
    },
  ];

  return (
    <div style={{ fontFamily: theme.font.family }}>
<div style={{ padding: "4px 2px 0" }}>
        <div style={{ ...theme.font.subtext, color: theme.text.secondary }}>
          {`${DAY_NAMES[dayIdx]}, ${formatDay(today)} · Semana ${week} de ${PLAN_WEEKS}`}
        </div>
        <div style={{ ...theme.font.heading1, color: theme.text.primary, fontWeight: 700, marginTop: 2 }}>{`${hello}, Jorge`}</div>
      </div>
      <Cols
        left={
          <>
<Card o={2}>
        <Eyebrow>Tus anillos de hoy</Eyebrow>
        <div style={{ display: "flex", alignItems: "center", gap: 14, marginTop: 10 }}>
          <ActivityRings size={108} rings={ringRows.map((r) => ({ ratio: r.ratio, color: r.color }))} />
          <div style={{ flex: "1 1 0", minWidth: 0, display: "flex", flexDirection: "column", gap: 8 }}>
            {ringRows.map((r) => (
              <div key={r.label} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span style={{ width: 10, height: 10, borderRadius: 5, background: r.color, flex: "0 0 auto" }} />
                <div style={{ minWidth: 0 }}>
                  <div style={{ ...theme.font.label, color: theme.text.secondary }}>{r.label}</div>
                  <div style={{ color: theme.text.primary }}>
                    <span style={{ ...theme.font.metric, fontWeight: 700 }}>{r.value}</span>
                    <span style={{ ...theme.font.subtext, color: theme.text.tertiary }}>{` ${r.goal}`}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
        <div style={{ ...theme.font.label, color: hc > target.carbs ? theme.text.warning : theme.text.tertiary, marginTop: 10 }}>
          {`Hidratos: ${n0(hc)} de ${target.carbs} g · máx. ${HC_MEAL_MAX} g por comida`}
        </div>
        {log && walkSummary(log) ? (
          <div style={{ ...theme.font.label, color: theme.text.tertiary, marginTop: 4 }}>
            {`Paseo: ${walkSummary(log)}${log.elevM != null ? ` · +${log.elevM} m` : ""}`}
          </div>
        ) : null}
      </Card>
<Item o={4}>
<div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))", gap: 12 }}>
        <Card>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Eyebrow>Agua</Eyebrow>
            <Icon name="drop" size={18} color={c0} />
          </div>
          <div style={{ marginTop: 6, color: theme.text.primary }}>
            <span style={{ ...theme.font.metric, fontWeight: 700 }}>{(glasses * 0.25).toFixed(2).replace(".", ",")}</span>
            <span style={{ ...theme.font.subtext, color: theme.text.tertiary }}> / 2,5 L</span>
          </div>
          <div style={{ display: "flex", gap: 3, marginTop: 8 }}>
            {Array.from({ length: WATER_GOAL }, (_, i) => (
              <div key={i} style={{ flex: 1, height: 6, borderRadius: 3, background: i < glasses ? c0 : theme.fill.secondary, transition: "background 300ms" }} />
            ))}
          </div>
          <div style={{ display: "flex", gap: 8, marginTop: 10 }}>
            <button type="button" aria-label="Quitar un vaso" onClick={() => setGlasses(glasses - 1)} style={roundBtn(theme)}>−</button>
            <button type="button" aria-label="Añadir un vaso" onClick={() => setGlasses(glasses + 1)} style={{ ...roundBtn(theme), flex: 1, background: theme.fill.accentSubtle, color: theme.text.accent }}>+ 1 vaso</button>
          </div>
        </Card>
        <Card onClick={() => go("comida", "nutricion")}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Eyebrow>Nutrición</Eyebrow>
            <Icon name="check" size={18} color={score >= NUTRI_GOOD ? theme.text.success : theme.text.tertiary} />
          </div>
          <div style={{ marginTop: 6, color: theme.text.primary }}>
            <span style={{ ...theme.font.metric, fontWeight: 700 }}>{score}</span>
            <span style={{ ...theme.font.subtext, color: theme.text.tertiary }}>{` / ${NUTRI_ITEMS.length} hábitos`}</span>
          </div>
          <div style={{ height: 6, borderRadius: 3, background: theme.fill.secondary, overflow: "hidden", marginTop: 8 }}>
            <div style={{ width: `${Math.round((score / NUTRI_ITEMS.length) * 100)}%`, height: "100%", background: c2, transition: "width 500ms" }} />
          </div>
          <div style={{ ...theme.font.label, color: theme.text.tertiary, marginTop: 10 }}>{`${NUTRI_KIND_LABEL[kind]} · toca para marcar`}</div>
        </Card>
      </div>
</Item>
<Card o={6} tint={theme.fill.accentSubtle}>
        <div style={{ display: "flex", gap: 12, alignItems: "flex-start" }}>
          <span style={{ width: 36, height: 36, borderRadius: 12, background: theme.bg.elevated, display: "flex", alignItems: "center", justifyContent: "center", flex: "0 0 auto" }}>
            <Icon name="bulb" size={20} color={theme.text.accent} />
          </span>
          <div>
            <div style={{ ...theme.font.subtext, color: theme.text.accent, fontWeight: theme.weight.semibold }}>Consejo del entrenador</div>
            <div style={{ ...theme.font.body1, color: theme.text.accentDeep, marginTop: 2 }}>{tip}</div>
          </div>
        </div>
      </Card>
          </>
        }
        right={
          <>
<Card pad={0} o={1}>
        <div style={{ display: "flex", alignItems: "stretch" }}>
          <div style={{ flex: "1 1 auto", padding: 16, minWidth: 0 }}>
            <Eyebrow>Entreno de hoy</Eyebrow>
            <div style={{ ...theme.font.heading3, color: theme.text.primary, fontWeight: 700, marginTop: 6 }}>{day.title}</div>
            <div style={{ ...theme.font.subtext, color: theme.text.secondary, marginTop: 4 }}>
              {isStrength
                ? `${ids.length} ejercicios · ${phase.series}×${phase.reps} · ≈${minutes} min`
                : walkTarget > 0
                  ? `Caminar ${walkTarget} min a paso ligero`
                  : "Descanso: estira y camina suave si te apetece"}
            </div>
            <div style={{ marginTop: 14, display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center" }}>
              {isStrength ? (
                strengthDone ? (
                  <span style={{ display: "inline-flex", alignItems: "center", gap: 6, ...theme.font.subtext, color: theme.text.success, fontWeight: theme.weight.semibold }}>
                    <Icon name="check" size={18} color={theme.text.success} /> Hecho hoy
                  </span>
                ) : (
                  <PrimaryButton label="Empezar" icon="play" onClick={() => go("entreno", "plan")} />
                )
              ) : (
                <PrimaryButton label="+15 min" icon="walk" onClick={() => addWalk(15)} />
              )}
            </div>
          </div>
          {isStrength ? (
            <div style={{ flex: "0 0 112px", background: "#E5E5E5", borderRadius: "0 20px 20px 0", overflow: "hidden" }}>
              <ExerciseStill id={ids[0]} ratio="112/176" />
            </div>
          ) : (
            <div style={{ flex: "0 0 96px", display: "flex", alignItems: "center", justifyContent: "center", background: theme.fill.accentSubtle, borderRadius: "0 20px 20px 0" }}>
              <Icon name="walk" size={44} color={theme.text.accent} strokeWidth={1.5} />
            </div>
          )}
        </div>
      </Card>
<Item o={3}>
<div style={{ display: "flex", gap: 8, marginTop: 12, flexWrap: "wrap" }}>
        <QuickAction icon="plus" label="Comida" onClick={() => go("comida", "calorias")} />
        <QuickAction icon="search" label="Escáner" onClick={() => go("comida", "escaner")} />
        <QuickAction icon="walk" label="+15 min" onClick={() => addWalk(15)} />
        <QuickAction icon="scale" label="Peso" onClick={() => go("progreso", "peso")} />
      </div>
</Item>
<Card o={5} onClick={() => go("progreso", "peso")}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <Eyebrow>Peso</Eyebrow>
            <Icon name="scale" size={18} color={theme.text.tertiary} />
          </div>
          <div style={{ marginTop: 6, color: theme.text.primary, display: "flex", alignItems: "baseline", gap: 6 }}>
            <span style={{ ...theme.font.metric, fontWeight: 700 }}>{formatKg(kg)}</span>
            {prev ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 2, ...theme.font.label, color: delta <= 0 ? theme.text.success : theme.text.warning }}>
                <Icon name={delta <= 0 ? "arrowDown" : "arrowUp"} size={12} />
                {`${Math.abs(delta).toFixed(1).replace(".", ",")}`}
              </span>
            ) : null}
          </div>
          <div style={{ ...theme.font.label, color: theme.text.tertiary, marginTop: 8 }}>
            {toGoal > 0 ? `Faltan ${toGoal.toFixed(1).replace(".", ",")} kg para ${GOAL_KG} kg` : "¡Objetivo conseguido!"}
          </div>
          {last ? <div style={{ ...theme.font.label, color: theme.text.tertiary }}>{`Último: ${formatDay(last.date)}`}</div> : null}
        </Card>
          </>
        }
      />
    </div>
  );
}

const AREAS: { value: Area; icon: IconName; label: string }[] = [
  { value: "hoy", icon: "home", label: "Hoy" },
  { value: "entreno", icon: "dumbbell", label: "Entreno" },
  { value: "comida", icon: "food", label: "Comida" },
  { value: "progreso", icon: "chart", label: "Progreso" },
  { value: "mas", icon: "more", label: "Más" },
];

function Rail({ value, onChange }: { value: Area; onChange: (a: Area) => void }) {
  function onKey(e: KeyboardEvent) {
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
    const i = AREAS.findIndex((a) => a.value === value);
    const n = AREAS[(i + (e.key === "ArrowDown" ? 1 : AREAS.length - 1)) % AREAS.length];
    e.preventDefault();
    onChange(n.value);
    requestAnimationFrame(() => document.getElementById(`tab-${n.value}`)?.focus());
  }
  return (
    <nav className="tabbar" role="tablist" aria-orientation="vertical" aria-label="Secciones" onKeyDown={onKey}>
      {AREAS.map((a) => {
        const active = a.value === value;
        return (
          <button key={a.value} id={`tab-${a.value}`} type="button" role="tab" aria-selected={active} aria-controls={`area-${a.value}`} aria-label={a.label} tabIndex={active ? 0 : -1} onClick={() => onChange(a.value)}>
            <Icon name={a.icon} size={24} strokeWidth={active ? 2.2 : 1.8} />
            <span>{a.label}</span>
          </button>
        );
      })}
    </nav>
  );
}

function AreaHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  const theme = useGrokTheme();
  return (
    <div style={{ fontFamily: theme.font.family, padding: "4px 2px 8px" }}>
      <div style={{ ...theme.font.heading1, color: theme.text.primary, fontWeight: 700 }}>{title}</div>
      {subtitle ? <div style={{ ...theme.font.subtext, color: theme.text.secondary, marginTop: 2 }}>{subtitle}</div> : null}
    </div>
  );
}

export default function App() {
  const [area, setArea] = useState<Area>("hoy");
  const [entrenoTab, setEntrenoTab] = useState<"plan" | "ejercicios">("plan");
  const [comidaTab, setComidaTab] = useState<"calorias" | "nutricion">("calorias");
  const [progresoTab, setProgresoTab] = useState<"registro" | "peso">("registro");
  const [logs, setLogs] = usePersistentCanvasState<DayLog[]>(
    "day-logs",
    [],
  );
  const [weights, setWeights] = usePersistentCanvasState<WeightEntry[]>(
    "weight-logs",
    INITIAL_WEIGHTS,
  );
  const [entries, setEntries] = usePersistentCanvasState<CalEntry[]>("cal-logs", EMPTY_CAL);
  const [water, setWater] = usePersistentCanvasState<WaterLog[]>("cal-agua", EMPTY_WATER);
  const [nutri, setNutri] = usePersistentCanvasState<NutriLog[]>("nutri-logs", EMPTY_NUTRI);
  const [goneLogs, setGoneLogs] = usePersistentCanvasState<string[]>("borrados-registros", EMPTY_GONE);
  const [goneWeights, setGoneWeights] = usePersistentCanvasState<string[]>("borrados-pesos", EMPTY_GONE);
  // Los datos precargados (REGISTROS, PESOS) se fusionan por fecha al leer, nunca se duplican; si borras
  // un día precargado se recuerda en «borrados-*» para que no reaparezca.
  const allLogs = mergeLogsWithEmbedded(logs, REGISTROS.filter((r) => !goneLogs.includes(r.date)));
  const allWeights = mergeWeightsWithEmbedded(weights, PESOS.filter((r) => !goneWeights.includes(r.date)));
  const streak = activityStreak(allLogs, todayISO());

  function removeLog(date: string) {
    setLogs((prev) => prev.filter((l) => l.date !== date));
    setGoneLogs((prev) => (prev.includes(date) ? prev : [...prev, date]));
  }
  function removeWeight(date: string) {
    setWeights((prev) => prev.filter((w) => w.date !== date));
    setGoneWeights((prev) => (prev.includes(date) ? prev : [...prev, date]));
  }

  function markStrengthToday(exercises: DoneExercise[]) {
    setLogs((prev) => upsertLog(prev, { date: todayISO(), strength: true, exercises }));
  }

  function go(next: Area, sub?: string) {
    if (next === "entreno" && (sub === "plan" || sub === "ejercicios")) setEntrenoTab(sub);
    if (next === "comida" && sub) setComidaTab(sub === "nutricion" ? "nutricion" : "calorias");
    if (next === "progreso" && (sub === "registro" || sub === "peso")) setProgresoTab(sub);
    setArea(next);
    setTimeout(() => {
      const el = sub === "escaner" ? document.getElementById("cal-escaner") : null;
      if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }, 60);
  }

  return (
    <Page title="Entrenador personal">
      <main className="areas">
        <div className="area" id="area-hoy" role="tabpanel" aria-labelledby="tab-hoy" hidden={area !== "hoy"}>
          <HoyPanel logs={allLogs} setLogs={setLogs} weights={allWeights} entries={entries} nutri={nutri} water={water} setWater={setWater} go={go} />
        </div>
        <div className="area" id="area-entreno" role="tabpanel" aria-labelledby="tab-entreno" hidden={area !== "entreno"}>
          <AreaHeader title="Entreno" />
          <Segmented
            options={[
              { value: "plan", label: "Mi plan" },
              { value: "ejercicios", label: "Ejercicios" },
            ]}
            value={entrenoTab}
            onChange={setEntrenoTab}
          />
          <MedNote full="Calienta 3-4 minutos y para si hay mareo, dolor o palpitaciones. Con diabetes tipo 2, no entrenes en ayunas si te suele bajar el azúcar: hidrátate, lleva algo dulce y no hagas la sesión si la glucosa está muy baja o muy alta. Consulta con tu médico antes de subir la intensidad.">
            Calienta, no entrenes en ayunas y para si hay mareo o dolor.
          </MedNote>
          <div className="tab" hidden={entrenoTab !== "plan"}>
            <PlanPanel visible={area === "entreno" && entrenoTab === "plan"} logs={allLogs} setLogs={setLogs} />
          </div>
          <div className="tab" hidden={entrenoTab !== "ejercicios"}>
            <EjerciciosPanel visible={area === "entreno" && entrenoTab === "ejercicios"} />
          </div>
        </div>
        <div className="area" id="area-comida" role="tabpanel" aria-labelledby="tab-comida" hidden={area !== "comida"}>
          <AreaHeader title="Comida" />
          <Segmented
            options={[
              { value: "calorias", label: "Diario y escáner" },
              { value: "nutricion", label: "Qué comer hoy" },
            ]}
            value={comidaTab}
            onChange={setComidaTab}
          />
          <div className="tab" hidden={comidaTab !== "calorias"}>
            <CaloriasPanel weights={allWeights} entries={entries} setEntries={setEntries} water={water} setWater={setWater} />
          </div>
          <div className="tab" hidden={comidaTab !== "nutricion"}>
            <NutricionPanel weights={allWeights} nutri={nutri} setNutri={setNutri} />
          </div>
        </div>
        <div className="area" id="area-progreso" role="tabpanel" aria-labelledby="tab-progreso" hidden={area !== "progreso"}>
          <AreaHeader title="Progreso" subtitle={`Racha de ${streak} día${streak === 1 ? "" : "s"} activo${streak === 1 ? "" : "s"}`} />
          <Segmented
            options={[
              { value: "registro", label: "Actividad" },
              { value: "peso", label: "Peso" },
            ]}
            value={progresoTab}
            onChange={setProgresoTab}
          />
          <div className="tab" hidden={progresoTab !== "registro"}>
            <RegistroPanel logs={allLogs} setLogs={setLogs} onRemoveDay={removeLog} />
          </div>
          <div className="tab" hidden={progresoTab !== "peso"}>
            <PesoPanel weights={allWeights} setWeights={setWeights} onRemoveWeight={removeWeight} />
          </div>
        </div>
        <div className="area" id="area-mas" role="tabpanel" aria-labelledby="tab-mas" hidden={area !== "mas"}>
          <AreaHeader title="Más" />
          <IntroBanner streak={streak} />
          <Cols
            left={
              <>
                <Item o={1}>
                  <RutinaPanel part="main" visible={area === "mas"} onStrengthFinished={markStrengthToday} />
                </Item>
                <Item o={5}>
                  <PrivacyPanel />
                </Item>
              </>
            }
            right={
              <>
                <Item o={2}>
                  <RutinaPanel part="extra" visible={area === "mas"} onStrengthFinished={markStrengthToday} />
                </Item>
                <Item o={3}>
                  <BackupPanel />
                </Item>
                <Item o={4}>
                  <LinksPanel />
                </Item>
              </>
            }
          />
        </div>
      </main>
      <Rail value={area} onChange={(a) => go(a)} />
      <Toast />
    </Page>
  );
}
