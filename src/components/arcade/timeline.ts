// Línea de tiempo de la intro de la recreativa. p va de 0 a 1 con el scroll del tramo anclado.
// Todas las capas calculan su movimiento a partir de estas constantes.

export type Tramo = readonly [inicio: number, fin: number];

/** Los tramos de progreso (ver el diseño: T1 puerta, T2 avance, T3 jugar, T4 meterse, T5 encendido, T6 entrada). */
export const TRAMOS = {
  texto: [0, 0.05],
  puertaCruza: [0, 0.2],
  puertaSeVa: [0.14, 0.2],
  avance: [0.08, 0.58],
  jugar: [0.58, 0.72],
  start: [0.66, 0.68],
  meterse: [0.72, 0.88],
  lateralesSeVan: [0.7, 0.8],
  encendido: [0.84, 0.9],
  entrada: [0.88, 0.95],
} as const satisfies Record<string, Tramo>;

/** Fotograma fijo con movimiento reducido: la máquina ya está delante, con "pulsa start". */
export const P_REDUCIDO = 0.67;

/** Escalas de cada capa: [al empezar, al final del avance, al final de "jugar", al meterse]. */
export const ESCALAS = {
  pared: [1, 1.5, 1.7, 1.9],
  laterales: [1, 2.2, 2.2, 2.2],
  suelo: [1, 2.4, 2.4, 4],
  mueble: [1, 2.8, 3.2], // el último valor al meterse es sFill, calculado en el cliente
} as const;

/** Punto de fuga: centro del cristal. Empieza al 44 % del alto y baja al 50 %. */
export const FUGA = { x: 50, yInicio: 44, yFin: 50 } as const;
export const MUEBLE_GIRO = { inicio: -14, fin: 0 } as const; // grados de rotateY
export const LATERAL_X_VW = 28;
export const SUELO_Y_PCT = 22;
export const LUZ_SUELO = { inicio: 0.22, fin: 0.4 } as const;
export const VELO = { inicio: 0.3, fin: 0 } as const;

export const COLORES = {
  // Sala cálida
  pared: "#cfc6b4",
  techo: "#e4ded2",
  friso: "#6b5747",
  moldura: "#4e3e33",
  zocalo: "#3a302a",
  baldosaA: "#364257",
  baldosaB: "#2f3a4c",
  junta: "#262f3d",
  // Máquina limpia
  muebleFrente: "#151517",
  muebleLateral: "#ece8df",
  canto: "#ece8df",
  violeta: "#7c6a9a",
  crema: "#e8e0cf",
  cromoA: "#8d8f94",
  cromoB: "#b8b2a6",
  marquesinaRojo: "#5a4a6e",
  sombra: "#2b2630",
  biselHundido: "#0b0b0c",
  cristal: "#0f1012",
  fosforo: "#ece4d4",
  panelMandos: "#1e1d21",
  laminaMandos: "#2a292e",
  luzPantalla: "#cfc6b4",
  luzMarquesina: "#e6c9a0",
} as const;

// --- Añadidos por la escena (arcade-scene / cabinet) ---

/** Fuentes cargadas por next/font en layout.tsx, con respaldo si aún no han llegado. */
export const FUENTES = {
  bungeeInline: 'var(--font-bungee-inline), "Bungee Inline", system-ui, sans-serif',
  silkscreen: 'var(--font-silkscreen), Silkscreen, ui-monospace, monospace',
} as const;

/** Perspectiva (px) del giro 3D del mueble. */
export const PERSPECTIVA_MUEBLE = 1400;
/** Lienzo del mueble y posición del cristal dentro de él (unidades del viewBox). */
export const MUEBLE_VIEWBOX = { ancho: 600, alto: 1000 } as const;
export const CRISTAL = { x: 100, y: 215, ancho: 400, alto: 300 } as const;

/** Progreso local (0 a 1) de p dentro de un tramo, recortado a los extremos. */
export function tramoLocal(p: number, tramo: Tramo): number {
  const t = (p - tramo[0]) / (tramo[1] - tramo[0]);
  return Math.min(1, Math.max(0, t));
}

export function easeInCubic(t: number): number {
  return t * t * t;
}

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}
