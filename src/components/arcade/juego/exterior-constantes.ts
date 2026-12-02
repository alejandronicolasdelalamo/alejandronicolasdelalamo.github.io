// Medidas (metros), colores y posiciones del exterior de la tienda: fachada, rótulo, toldo, calle y cielo.
// Solo datos, sin lógica. Las medidas de la fachada y de la acera están en ./sala-constantes.
import { ES_MOVIL } from "./constantes";
import type { Celda } from "./sala-constantes";

/** Rugosidad mínima de todo material: valores cercanos a 0 dan Inf en el buffer HalfFloat. */
export const RUGOSIDAD_MINIMA = 0.1;

/** Lado (px) de las texturas de superficie y del ruido base, que se escala hasta ese lado. */
export const TEXTURA = { lado: ES_MOVIL ? 256 : 512, ladoRuido: 256 };

/** Semillas de las texturas procedurales (una por superficie). */
export const SEMILLAS = { ladrillo: 101, piedra: 202, acera: 303, asfalto: 404, toldo: 505, panel: 606, cielo: 707, vinilos: 808, carteles: 909 };

/** Piezas y colores de cada superficie con textura procedural. */
export const SUPERFICIES = {
  ladrillo: {
    columnas: 4,
    filas: 14,
    juntaRelativa: 0.008,
    mortero: "#a39c8c",
    /** El último color es el del ladrillo quemado. */
    colores: ["#8f4a38", "#7d3f30", "#9c5540", "#6e3a2f", "#a35f47", "#3f2622"],
    fraccionQuemados: 0.08,
    escalaRuido: 12,
    ruidoColor: 0.22,
    relieveRuido: 0.5,
    suciedad: 0.7,
    grietas: 26,
    rugosidad: 0.86,
    variacionRugosidad: 0.1,
    fuerzaNormal: 3.2,
  },
  piedra: {
    filas: 4,
    bloquesPorFila: 2,
    juntaRelativa: 0.014,
    colores: ["#b4ad9d", "#a59e8f", "#bdb5a4", "#9d978a"],
    mortero: "#6f6a5f",
    escalaRuido: 16,
    ruidoColor: 0.3,
    relieveRuido: 0.7,
    suciedad: 0.6,
    vetas: 40,
    rugosidad: 0.8,
    variacionRugosidad: 0.14,
    fuerzaNormal: 3,
  },
  acera: {
    losasPorLado: 2,
    juntaRelativa: 0.01,
    colores: ["#8c8981", "#85827b", "#94918a"],
    mortero: "#4a4843",
    escalaRuido: 14,
    ruidoColor: 0.2,
    relieveRuido: 0.35,
    suciedad: 0.9,
    chicles: 14,
    grietas: 18,
    rugosidad: 0.82,
    variacionRugosidad: 0.1,
    fuerzaNormal: 2.2,
  },
  asfalto: {
    base: "#2a2a2e",
    metrosPorTextura: 8,
    escalaRuido: 40,
    escalaCharcos: 3,
    ruidoColor: 0.3,
    relieveRuido: 0.9,
    /** Granos claros por cada 1000 píxeles. */
    granosPorMilPixeles: 55,
    huellas: 0.28,
    parches: 3,
    grietas: 24,
    umbralCharco: 0.44,
    suavizadoCharco: 0.05,
    oscurecerCharco: 0.5,
    rugosidadSeca: 0.78,
    variacionRugosidad: 0.1,
    rugosidadCharco: 0.12,
    barnizSeco: 0.14,
    rugosidadBarniz: 0.12,
    fuerzaNormal: 2.6,
    marca: { color: "#cdc79a", inicio: 0.15, largo: 0.56, grosor: 0.016, opacidad: 0.85 },
  },
  toldo: {
    colorA: "#7c1f2c",
    colorB: "#e4d9bd",
    pasoHilo: 8,
    escalaRuido: 10,
    ruidoColor: 0.14,
    suciedad: 0.5,
    rugosidad: 0.88,
    variacionRugosidad: 0.06,
    fuerzaNormal: 1.8,
  },
} as const;

/** Tonos con los que se oscurecen las superficies: de noche todo es más frío y oscuro que el interior. */
export const TINTES = {
  ladrillo: "#b9b6c4",
  piedra: "#b4b2bd",
  acera: "#a6a4b2",
  asfalto: "#c4c4cc",
  toldo: "#d2d0dc",
} as const;

/** Piedra: zócalo, alféizares, umbral, bordillos, cornisa y pilastras. */
export const PIEDRA = {
  metrosPorTextura: 1,
  zocalo: { alto: 0.7, saliente: 0.06 },
  alfeizar: { alto: 0.05, saliente: 0.14 },
  umbral: { ancho: 2.3, alto: 0.04, fondo: 0.5, z: 0.15 },
  cornisa: { alto: 0.16, saliente: 0.32 },
  repisa: { alto: 0.06, saliente: 0.2 },
  pilastra: { x: 6.65, ancho: 0.5, saliente: 0.1 },
} as const;

/** Calle: calzada hundida respecto a la acera, bordillos y acera de enfrente. */
export const CALLE = {
  desnivel: 0.14,
  bordillo: 0.18,
  anchoCalzada: 8,
  anchoAceraLejana: 8,
} as const;

/** Letras corpóreas del rótulo «RECREATIVOS» con tubo emisivo. */
export const ROTULO = {
  texto: "RECREATIVOS",
  altoLetra: 0.36,
  hueco: 0.13,
  grosorCuerpo: 0.07,
  fondoCuerpo: 0.05,
  radioTubo: 0.016,
  zCuerpo: 0.17,
  zTubo: 0.205,
  colorCuerpo: "#2b2622",
  colorTubo: "#ff8656",
  intensidadTubo: 2.6,
  zPanel: 0.142,
  colorCarcasa: "#23252d",
  halo: { ancho: 6.4, alto: 1.7, z: 0.15, opacidad: 0.12 },
} as const;

/** Ancho (m) de cada letra del rótulo. */
export const ANCHO_LETRA: Readonly<Record<string, number>> = { R: 0.3, E: 0.26, C: 0.3, A: 0.32, T: 0.28, I: 0.12, V: 0.3, O: 0.3, S: 0.26 };

/** Parpadeo ocasional de una letra: cada `periodo` s, durante `duracion` s, sigue el patrón (1 encendida, 0 apagada). */
export const PARPADEO = {
  letra: 5,
  periodo: 6.5,
  duracion: 0.5,
  patron: [1, 0, 1, 0, 0, 1, 0, 1, 1, 0],
  /** Intensidad relativa de la letra mientras está «apagada». */
  apagada: 0.18,
} as const;

/** Toldo de lona sobre cada escaparate. */
export const TOLDO = {
  xInterior: 1.1,
  xExterior: 6.5,
  yPared: 2.42,
  yFrente: 2.12,
  saliente: 0.78,
  /** Anchura (m) de cada franja de la lona; también la de cada onda y cada festón. */
  franja: 0.18,
  muestrasPorFranja: 8,
  amplitudOla: 0.012,
  flecha: 0.03,
  alturaVolante: 0.16,
  alturaFeston: 0.05,
  filasRampa: 8,
  filasVolante: 4,
  abombadoVolante: 0.035,
  brazos: 5,
  radioBrazo: 0.012,
  radioBarra: 0.018,
  colorHerraje: "#2c2e33",
} as const;

/** Atlas de vinilos de los cristales (una textura con transparencia). */
export const ATLAS_VINILOS = {
  ancho: 1024,
  alto: 1024,
  celdas: {
    horario: { x: 0, y: 0, w: 512, h: 384 },
    banda: { x: 512, y: 0, w: 512, h: 64 },
    fichas: { x: 512, y: 64, w: 512, h: 160 },
    climatizado: { x: 512, y: 224, w: 256, h: 128 },
    billetes: { x: 768, y: 224, w: 256, h: 128 },
    orbitron: { x: 0, y: 384, w: 256, h: 256 },
    zepto: { x: 256, y: 384, w: 256, h: 256 },
    pixelia: { x: 512, y: 384, w: 256, h: 256 },
    dragoon: { x: 768, y: 384, w: 256, h: 256 },
    salon: { x: 0, y: 640, w: 1024, h: 192 },
  },
} as const satisfies { ancho: number; alto: number; celdas: Record<string, Celda> };

export type NombreVinilo = keyof typeof ATLAS_VINILOS.celdas;

/** Vinilo colocado en un escaparate: celda, centro (x, y) y ancho en metros. */
export interface ColocacionVinilo {
  celda: NombreVinilo;
  x: number;
  y: number;
  ancho: number;
}

/** Distancia (m) del vinilo al cristal, hacia la calle. */
export const Z_VINILO = 0.014;

/** Franja translúcida a media altura de los escaparates: centro y ancho de cada una. */
export const BANDA_CRISTAL = { y: 1.02, ancho: 1.22 };

export const VINILOS: readonly ColocacionVinilo[] = [
  { celda: "horario", x: 1.85, y: 1.5, ancho: 0.95 },
  { celda: "orbitron", x: 3.15, y: 1.5, ancho: 0.62 },
  { celda: "climatizado", x: 3.4, y: 0.86, ancho: 0.3 },
  { celda: "zepto", x: 4.45, y: 1.5, ancho: 0.62 },
  { celda: "fichas", x: 5.75, y: 1.5, ancho: 0.95 },
  { celda: "salon", x: -3.9, y: 1.72, ancho: 2.3 },
  { celda: "pixelia", x: -1.85, y: 1.4, ancho: 0.62 },
  { celda: "billetes", x: -2.25, y: 0.86, ancho: 0.3 },
  { celda: "dragoon", x: -3.15, y: 1.34, ancho: 0.62 },
  { celda: "horario", x: -5.75, y: 1.5, ancho: 0.95 },
];

/** Atlas de carteles pegados y manchas de la fachada (con transparencia). */
export const ATLAS_CARTELES = {
  ancho: 1024,
  alto: 768,
  celdas: {
    torneo: { x: 0, y: 0, w: 256, h: 384 },
    maquina: { x: 256, y: 0, w: 256, h: 384 },
    buscase: { x: 512, y: 0, w: 256, h: 384 },
    concierto: { x: 768, y: 0, w: 256, h: 384 },
    goteoA: { x: 0, y: 384, w: 128, h: 384 },
    goteoB: { x: 128, y: 384, w: 128, h: 384 },
    mancha: { x: 256, y: 384, w: 384, h: 384 },
  },
} as const satisfies { ancho: number; alto: number; celdas: Record<string, Celda> };

export type NombreCartel = keyof typeof ATLAS_CARTELES.celdas;

/** Cartel o mancha pegado a la pared: celda, centro (x, y), ancho, alto (m) y giro (rad). */
export interface ColocacionCartel {
  celda: NombreCartel;
  x: number;
  y: number;
  z: number;
  ancho: number;
  alto: number;
  giro: number;
}

const Z_PARED = 0.004;
const Z_ZOCALO = 0.066;

export const CARTELES: readonly ColocacionCartel[] = [
  // Carteles pegados en los vecinos, a los lados de la tienda
  { celda: "torneo", x: -7.6, y: 1.45, z: Z_PARED, ancho: 0.5, alto: 0.75, giro: 0.04 },
  { celda: "buscase", x: -8.25, y: 1.6, z: Z_PARED * 2, ancho: 0.5, alto: 0.75, giro: -0.06 },
  { celda: "concierto", x: -7.95, y: 1.0, z: Z_PARED * 3, ancho: 0.5, alto: 0.75, giro: 0.1 },
  { celda: "maquina", x: 7.7, y: 1.5, z: Z_PARED, ancho: 0.5, alto: 0.75, giro: -0.03 },
  { celda: "torneo", x: 8.35, y: 1.3, z: Z_PARED * 2, ancho: 0.5, alto: 0.75, giro: 0.07 },
  { celda: "concierto", x: 9.4, y: 1.7, z: Z_PARED, ancho: 0.5, alto: 0.75, giro: -0.05 },
  // Churretones bajo los alféizares y hollín en la pared
  { celda: "goteoA", x: 1.5, y: 0.35, z: Z_ZOCALO, ancho: 0.22, alto: 0.7, giro: 0 },
  { celda: "goteoB", x: 3.9, y: 0.35, z: Z_ZOCALO, ancho: 0.22, alto: 0.7, giro: 0 },
  { celda: "goteoB", x: -2.0, y: 0.35, z: Z_ZOCALO, ancho: 0.22, alto: 0.7, giro: 0 },
  { celda: "goteoA", x: -4.6, y: 0.35, z: Z_ZOCALO, ancho: 0.22, alto: 0.7, giro: 0 },
  { celda: "mancha", x: 0, y: 3.18, z: Z_PARED, ancho: 3.4, alto: 0.5, giro: 0 },
  { celda: "mancha", x: 11, y: 1.2, z: Z_PARED, ancho: 2.4, alto: 2.4, giro: 0 },
];

/** Farolas de sodio a cada lado de la puerta, en el borde de la acera. */
export const FAROLA = {
  x: 4.2,
  zPoste: 3.8,
  alturaPoste: 4.4,
  radioPoste: 0.045,
  radioBase: 0.09,
  alturaBase: 0.5,
  radioBrazo: 0.025,
  largoBrazo: 0.85,
  alturaBrazo: 0.12,
  cabeza: { ancho: 0.28, alto: 0.1, fondo: 0.55 },
  cristal: { ancho: 0.22, fondo: 0.42 },
  color: "#2b2e33",
  sodio: "#ffa64d",
  intensidadSodio: 3.2,
  luz: { intensidad: 55, distancia: 12, decay: 2 },
} as const;

/** Boca de incendios junto al bordillo. */
export const HIDRANTE = { x: -7.6, z: 3.6, radio: 0.1, alto: 0.7, color: "#a8453a" } as const;

/** Coche de los 80 aparcado en la calle, de lado a la acera (largo a lo largo de x). */
export const COCHE = {
  x: -3.6,
  z: 5.3,
  giro: 0,
  ancho: 1.5,
  bisel: 0.04,
  retrovisorX: 0.7,
  color: "#7d1d28",
  /** Perfil lateral (x, y) del casco, sin los pasos de rueda. */
  perfil: [
    [1.95, 0.3],
    [1.95, 0.7],
    [1.8, 0.88],
    [0.85, 0.98],
    [0.15, 1.42],
    [-1.3, 1.42],
    [-1.88, 0.98],
    [-1.95, 0.92],
    [-1.95, 0.5],
    [-1.95, 0.3],
  ],
  ruedaX: [-1.22, 1.25],
  radioRueda: 0.3,
  anchoRueda: 0.2,
  radioPaso: 0.37,
  zRueda: 0.7,
  pasosArco: 10,
  alturaSuelo: 0.3,
  colorGoma: "#16161a",
  colorLlanta: "#9a9aa0",
  colorCristal: "#0e1318",
  colorParachoques: "#2a2b2e",
  colorFaro: "#c9c6b8",
  colorPiloto: "#6a1117",
  /** Ventanillas laterales (x, y), mismas para los dos lados. */
  ventanas: [
    [
      [0.78, 1.04],
      [0.2, 1.36],
      [-0.45, 1.36],
      [-0.45, 1.04],
    ],
    [
      [-0.52, 1.04],
      [-0.52, 1.36],
      [-1.2, 1.36],
      [-1.68, 1.04],
    ],
  ],
  /** Luneta y parabrisas: base y arriba (x, y) y ancho (m). */
  parabrisas: { base: [0.84, 0.99], arriba: [0.17, 1.4], ancho: 1.3 },
  luneta: { base: [-1.87, 0.99], arriba: [-1.3, 1.4], ancho: 1.2 },
  /** Separación (m) de los cristales respecto a la chapa. */
  relieveCristal: 0.008,
} as const;

/** Cielo nocturno: esfera con degradado, contaminación lumínica, estrellas, luna y horizonte de edificios. */
export const CIELO = {
  radio: 52,
  centro: [0, 1.6, 3],
  ancho: 1024,
  alto: 512,
  segmentos: [48, 24],
  /** Paradas del degradado de arriba (cenit) a abajo (suelo): [posición, color]. */
  degradado: [
    [0, "#04060d"],
    [0.25, "#0a1020"],
    [0.4, "#1c1a2a"],
    [0.47, "#4a2f2a"],
    [0.5, "#7a4a30"],
    [0.505, "#120d0b"],
    [1, "#0b0908"],
  ],
  estrellas: 220,
  luna: { u: 0.62, v: 0.2, radio: 13 },
  edificios: { cantidad: 90, alturaMax: 0.08, anchoMin: 12, anchoMax: 40, color: "#07080c", ventanasPorEdificio: 7 },
} as const;

/** Anisotropía de los atlas de vinilos y carteles (texto legible en rasante). */
export const ANISOTROPIA_ATLAS = 8;

/** Fuente de los textos pequeños de los vinilos y carteles (los títulos usan la fuente de los rótulos). */
export const FUENTE_TEXTO = "system-ui, Arial, sans-serif";

/** Panel oscuro de esmalte sobre el que van las letras del rótulo. */
export const PANEL = {
  ancho: 1536,
  alto: 198,
  fondoArriba: "#272b38",
  fondoAbajo: "#12141b",
  marcoClaro: "#d9c9a0",
  marcoOscuro: "#8a7a58",
  remache: "#b8b2a6",
  suciedad: 0.5,
  rayones: 40,
  roces: 50,
} as const;

/** Halo cálido que rodea el rótulo. */
export const HALO = { ancho: 512, alto: 128 } as const;

/** Tintas de los vinilos de los cristales. */
export const TINTAS = {
  vinilo: "#f4ecd6",
  opacidad: 0.92,
  banda: "rgba(235,240,245,0.5)",
  textoBanda: "RECREATIVOS  ·  DESDE 1983  ·  RECREATIVOS",
  orbitronPlaneta: "#ff9a3c",
  orbitronAnillo: "#ffdf8a",
  zepto: "#ffd84a",
  pixelia: "#ff6fa0",
  dragoon: "#7fe3a8",
  billetes: "#ff7a6a",
} as const;

/** Filas del horario de los escaparates: [días, horas]. */
export const HORARIO: readonly (readonly [string, string])[] = [
  ["LUN - JUE", "16:00 - 23:00"],
  ["VIE - SÁB", "16:00 - 02:00"],
  ["DOM", "12:00 - 22:00"],
];

/** Corazón de píxeles del logo de PIXELIA (1 = píxel encendido). */
export const CORAZON_PIXELIA: readonly string[] = ["0110110", "1111111", "1111111", "0111110", "0011100", "0001000"];

/** Rayo del logo de ZEPTO: puntos (x, y) en fracción de la celda. */
export const RAYO_ZEPTO: readonly (readonly [number, number])[] = [
  [0.56, 0.06],
  [0.3, 0.46],
  [0.48, 0.46],
  [0.4, 0.74],
  [0.72, 0.34],
  [0.54, 0.34],
  [0.66, 0.06],
];

/** Textos y adorno de cada cartel pegado: líneas con su y y su tamaño en fracción de la celda. */
export interface LineaCartel {
  texto: string;
  y: number;
  px: number;
  color: string;
}

export const ARTE_CARTELES: Readonly<Record<"torneo" | "maquina" | "buscase" | "concierto", { fondo: string; adorno: "estrella" | "pantalla" | "retrato" | "franjas"; colorAdorno: string; lineas: readonly LineaCartel[] }>> = {
  torneo: {
    fondo: "#c8302b",
    adorno: "estrella",
    colorAdorno: "#ffd84a",
    lineas: [
      { texto: "TORNEO", y: 0.13, px: 0.14, color: "#f6ecd2" },
      { texto: "SÁBADO", y: 0.27, px: 0.08, color: "#ffd84a" },
      { texto: "20:00 H", y: 0.35, px: 0.07, color: "#f6ecd2" },
      { texto: "PREMIO", y: 0.84, px: 0.07, color: "#f6ecd2" },
      { texto: "10.000 PTS", y: 0.92, px: 0.09, color: "#ffd84a" },
    ],
  },
  maquina: {
    fondo: "#1d3580",
    adorno: "pantalla",
    colorAdorno: "#5fe0ff",
    lineas: [
      { texto: "NUEVA", y: 0.12, px: 0.13, color: "#ffd84a" },
      { texto: "MÁQUINA", y: 0.25, px: 0.1, color: "#f6ecd2" },
      { texto: "DRAGOON II", y: 0.9, px: 0.09, color: "#f6ecd2" },
    ],
  },
  buscase: {
    fondo: "#d8c9a0",
    adorno: "retrato",
    colorAdorno: "#3a3128",
    lineas: [
      { texto: "SE BUSCA", y: 0.12, px: 0.12, color: "#2a221a" },
      { texto: "CAMPEÓN", y: 0.75, px: 0.1, color: "#2a221a" },
      { texto: "RÉCORD 999.999", y: 0.86, px: 0.06, color: "#7a1d1d" },
      { texto: "RECOMPENSA: 1 FICHA", y: 0.94, px: 0.045, color: "#2a221a" },
    ],
  },
  concierto: {
    fondo: "#14121a",
    adorno: "franjas",
    colorAdorno: "#ff4fa0",
    lineas: [
      { texto: "ROCK", y: 0.2, px: 0.2, color: "#f6ecd2" },
      { texto: "VIERNES", y: 0.74, px: 0.1, color: "#ffd84a" },
      { texto: "22:00", y: 0.86, px: 0.12, color: "#f6ecd2" },
    ],
  },
};

/** Papel de los carteles: margen blanco, pliegues y esquina rota. */
export const PAPEL = { margen: 0.035, color: "#ece6d6", pliegue: "rgba(255,255,255,0.16)", esquinaRota: 0.17, suciedad: 0.6, rayones: 10 } as const;

/** Churretones de los goteos: franjas verticales y manchas de hollín. */
export const MANCHAS = { franjas: 6, opacidad: 0.34, color: "15,10,6", hollin: 1 } as const;
