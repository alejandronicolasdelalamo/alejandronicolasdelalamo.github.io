// Constantes del ambiente: conos de luz, polvo, taburetes, neones y cables.
import { ES_MOVIL } from "./constantes";

/** Conos de luz falsos bajo los paneles del techo. */
export const CONOS = {
  radioArriba: 0.55,
  radioAbajo: 1.15,
  altura: 2.5,
  segmentos: 20,
  /** Color cálido (lineal) y opacidad máxima en la boca del cono. */
  color: [1.0, 0.78, 0.5] as readonly number[],
  opacidad: 0.075,
  /** Distancia (m) a la cámara por debajo de la cual el cono se desvanece, para que no moleste por dentro. */
  desvaneceCerca: [0.3, 1.6] as readonly number[],
};

/** Polvo en suspensión. */
export const POLVO = {
  cantidad: ES_MOVIL ? 100 : 300,
  /** Volumen del local donde flota: semiancho, altura mínima y máxima, z más cercana y más lejana. */
  semiancho: 6.5,
  yMin: 0.3,
  yMax: 2.9,
  zCerca: -1,
  zLejos: -27,
  /** Tamaño de la mota en metros y opacidad. */
  tamano: 0.012,
  opacidad: 0.5,
  color: [1.0, 0.85, 0.62] as readonly number[],
  /** Amplitud (m) de la deriva horizontal y velocidad de ascenso (m/s). */
  deriva: 0.35,
  ascenso: 0.02,
};

/** Taburetes de cuero junto a las máquinas de las hileras de pared. */
export const TABURETES = {
  /** x de las hileras de pared (izquierda, derecha) y separación del taburete respecto al eje de la máquina. */
  xIzquierda: -6.55,
  xDerecha: 6.55,
  separacion: 0.85,
  alturaAsiento: 0.6,
  radioAsiento: 0.17,
  grosorAsiento: 0.07,
  radioPoste: 0.025,
  radioBase: 0.14,
  alturaApoyo: 0.25,
  /** Tinte del cuero (blanco: el color vive en la textura) y fuerza del relieve del cromado. */
  colorCuero: 0xffffff,
  cromadoNormal: 0.6,
  colorMetal: 0x9a9a9a,
};

const COLORES_NEON = {
  ambar: [1.0, 0.55, 0.18] as readonly number[],
  coral: [1.0, 0.3, 0.22] as readonly number[],
  amarillo: [1.0, 0.8, 0.3] as readonly number[],
};

/** Tubos de neón de la pared (emisiva HDR) y halos de luz falsa que dejan sobre ella. */
export const NEON = {
  radioTubo: 0.018,
  intensidad: 3,
  /** Distancia a la pared (m): las paredes laterales están en |x| = 7. */
  xPared: 6.96,
  colores: COLORES_NEON,
  /** Halo sobre la pared de cada tubo: lado (-1 izquierda, 1 derecha), centro (y, z), tamaño (m) e intensidad. */
  halos: [
    { lado: -1, y: 2.25, z: -9.3, ancho: 3.4, alto: 1.7, color: COLORES_NEON.ambar, intensidad: 0.45 },
    { lado: 1, y: 2.2, z: -15, ancho: 1.8, alto: 1.8, color: COLORES_NEON.coral, intensidad: 0.5 },
    { lado: -1, y: 2.15, z: -19.9, ancho: 2.6, alto: 1.6, color: COLORES_NEON.amarillo, intensidad: 0.45 },
    { lado: 1, y: 2.3, z: -21.75, ancho: 3, alto: 1.4, color: COLORES_NEON.ambar, intensidad: 0.45 },
  ],
};

/** Cables entre máquinas: radio, flecha de la catenaria (m) y altura de anclaje. */
export const CABLES = {
  radio: 0.012,
  segmentosRadiales: 8,
  flecha: 0.3,
  altura: 1.2,
  puntos: 14,
  color: 0xffffff,
  /** Hileras (x) donde se cuelgan los cables a través del pasillo transversal. */
  hileras: [-6.55, -2.05, 2.95, 6.55] as readonly number[],
  /** Extremos de la separación entre las dos mitades de cada hilera (lados de las máquinas). */
  zDesde: -10.35,
  zHasta: -12.45,
};

/** Decals del suelo: manchas, chicles, quemaduras y desgaste de la moqueta (una sola malla). */
export const DECALS_SUELO = {
  /** Lado del atlas (px) y celdas por lado; cada celda es un tipo de marca. */
  atlas: 1024,
  celdas: 4,
  /** Margen (fracción de celda) que se recorta del UV para no leer la celda vecina. */
  margenUV: 0.01,
  /** Elevación sobre el suelo (m) y desplazamiento de profundidad contra el z-fighting. */
  alturaY: 0.004,
  offsetFactor: -2,
  offsetUnidades: -4,
  semilla: 5107,
  /** Zona de reparto: semiancho útil y rango de z del local. */
  semiancho: 6.8,
  zCerca: -0.4,
  zLejos: -27.6,
  /** Cantidades en escritorio y móvil. */
  cantidad: {
    manchas: ES_MOVIL ? 30 : 70,
    chicles: ES_MOVIL ? 40 : 100,
    quemaduras: ES_MOVIL ? 10 : 24,
    desgaste: ES_MOVIL ? 8 : 14,
  },
  /** Tamaños en metros: [mínimo, variación]. */
  tamano: {
    mancha: [0.25, 0.45] as readonly number[],
    chicle: [0.04, 0.025] as readonly number[],
    quemadura: [0.05, 0.04] as readonly number[],
    desgasteAncho: [1.0, 0.8] as readonly number[],
    desgasteLargo: [2.5, 2.5] as readonly number[],
  },
  /** Centros (x) de los pasillos donde se concentra el desgaste y dispersión lateral (m). */
  pasillos: [-4.5, 0, 4.5] as readonly number[],
  dispersionPasillo: 0.5,
  /** Los chicles se reparten por el local y se agrupan cerca de las hileras de paredes (|x| mayor que esto). */
  xChiclesPared: 5,
  /** Colores de los multiplicadores [r, g, b] 0..255 de cada marca (el blanco no altera la moqueta). */
  coloresMancha: [
    [95, 62, 38],
    [60, 44, 36],
    [88, 90, 92],
    [150, 105, 50],
    [72, 48, 58],
    [48, 56, 70],
  ] as readonly (readonly number[])[],
  coloresChicle: [
    [150, 112, 118],
    [118, 118, 112],
    [110, 128, 118],
    [140, 120, 96],
  ] as readonly (readonly number[])[],
  colorQuemadura: [28, 22, 18] as readonly number[],
  colorDesgaste: [112, 106, 100] as readonly number[],
  /** Opacidad máxima de cada familia (0..1). */
  opacidad: { mancha: 0.62, chicle: 0.85, quemadura: 0.92, desgaste: 0.3 },
  /** Cuántas celdas del atlas ocupa cada familia (suman celdas * celdas). */
  celdasPorFamilia: { mancha: 6, chicle: 4, desgaste: 4, quemadura: 2 },
};
