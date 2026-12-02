// Constantes de la luz falsa del local: pozos de luz, lavados de pared, apliques y paneles del techo.

/** Paneles del techo: variación fija de brillo y fluorescentes con parpadeo suave. */
export const PANELES_LUZ = {
  /** Variación de brillo entre paneles (±fracción). */
  variacion: 0.1,
  /** Índices (en posicionesPaneles) de los fluorescentes que parpadean. */
  parpadeantes: [13, 28] as readonly number[],
  /** Caída máxima de brillo en un parpadeo (0..1); con reduced-motion es 0. */
  amplitud: 0.16,
  /** Constantes del hash que reparte la variación entre paneles. */
  hashSeno: 12.9898,
  hashFactor: 43758.5453,
} as const;

/** Difusor de los fluorescentes del techo (uv del panel): posición y ancho de los tubos, brillo base y realce. */
export const DIFUSOR = {
  /** Posición del primer tubo a lo ancho (el otro es simétrico) y semiancho de su brillo. */
  posicionTubo: 0.3,
  anchoTubo: 0.09,
  /** Fracción del largo donde el tubo se apaga en los casquillos. */
  largoCasquillo: 0.08,
  base: 0.7,
  realce: 0.45,
  estrias: 0.05,
  frecuenciaEstrias: 130,
} as const;

/** Tipos de quad de luz de pared (el shader los distingue por este número). */
export const TIPO_LUZ_PARED = { halo: 0, lavado: 1, aplique: 2 } as const;

/** Pozos de luz cálida sobre la moqueta (uno por panel) y los dos focos especiales. */
export const POZOS = {
  alturaY: 0.008,
  /** Tamaño del pozo bajo cada panel (m): se solapa con el de la fila vecina. */
  ancho: 3.4,
  fondo: 2.6,
  color: [1.0, 0.72, 0.42] as readonly number[],
  intensidad: 0.1,
  offsetFactor: -2,
  offsetUnidades: -4,
  /** Pozo pequeño sobre la encimera, bajo el foco del mostrador. */
  mostrador: { x: 5.6, y: 0.965, z: -1.8, radio: 0.8, intensidad: 0.4, color: [1.0, 0.8, 0.52] as readonly number[] },
  /** Pozo en el suelo, delante de la máquina protagonista. */
  protagonista: { x: 0, z: -26.2, ancho: 2.6, fondo: 2.2, intensidad: 0.2, color: [1.0, 0.76, 0.46] as readonly number[] },
} as const;

/** Luz falsa sobre las paredes. */
export const LUZ_PARED = {
  /** Separación (m) respecto a la pared, para no solapar con ella. */
  separacion: 0.012,
  offsetFactor: -1,
  offsetUnidades: -2,
  /** Lavado de cada fila de paneles: más claro cerca del techo. */
  lavado: { ancho: 2.6, alto: 1.7, yBase: 1.3, color: [1.0, 0.76, 0.48] as readonly number[], intensidad: 0.18, intensidadFondo: 0.12 },
  /** Apliques: z de cada uno en las paredes izquierda y derecha, altura y halo. */
  aplique: {
    y: 2.35,
    izquierda: [-4.6, -14.6, -25] as readonly number[],
    derecha: [-3.2, -18, -25.5] as readonly number[],
    ancho: 1.5,
    alto: 2.3,
    color: [1.0, 0.74, 0.44] as readonly number[],
    intensidad: 0.5,
  },
} as const;
