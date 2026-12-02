// Medidas, colores y acabados de la máquina protagonista (metros; d = distancia desde la trasera hacia el jugador).
// La posición de la trasera (TRASERA_Z) vive en ./plano.

export const COLOR = {
  cuerpo: 0x151517,
  bisel: 0x0b0b0c,
  aro: 0x232326,
  metal: 0x8d8f94,
  hueco: 0x1b1b1f,
  botonBlanco: 0xeeeae2,
  botonAzul: 0x2a62c9,
  botonStart: 0xc4281c,
  botonDos: 0x0b0b0c,
  cromo: 0xdcdee3,
  caucho: 0x0c0c0d,
  copa: 0x060607,
  ranura: 0x030303,
  ranuraEmisiva: 0xff9a4a,
  halo: 0xffd27a,
} as const;

export const RUGOSIDAD = {
  lateral: 0.55,
  cuerpo: 0.6,
  bisel: 0.35,
  pantalla: 0.18,
  capsula: 0.2,
  bola: 0.2,
  cromo: 0.15,
  caucho: 0.5,
  metalDesgastado: 0.4,
  variacionLateral: 0.15,
} as const;

/** Intensidades emisivas (valores HDR: el bloom las hace brillar). */
export const EMISIVA = { pantalla: 2.5, marquesina: 1.5, panel: 0.25, luzMonedas: 1.6, ranura: 1.6 } as const;

/** Repeticiones de las texturas PBR (las geometrías extruidas usan metros como UV). */
export const PBR = { repeticion: 3, normalLateral: 0.35, normalCuerpo: 0.5, normalMetal: 0.6, normalCaucho: 0.8, normalTornillo: 1, normalRejilla: 1 } as const;

/** Radio de los bordes redondeados de las piezas de caja y sus segmentos. */
export const REDONDEO = { radio: 0.006, segmentos: 3 } as const;

export const LATERAL = { grosor: 0.05, x: 0.4, anchoInterior: 0.75 } as const;

/** Tamaño (m) del perfil lateral: el arte se estira sobre él una sola vez. */
export const PERFIL_LATERAL = { ancho: 0.88, alto: 1.85 } as const;

/** Bisel inclinado: centro en y=1,27 y 10 grados hacia atrás. */
export const BISEL = { ancho: 0.64, alto: 0.5, centroY: 1.27, centroD: 0.551, grados: 10 } as const;

export const PANTALLA = { ancho: 0.56, alto: 0.42 } as const;

/** Panel de mandos: caja inclinada 10 grados; su cara superior pasa por (d=0,74; y=0,96). */
export const PANEL = {
  ancho: 0.8,
  grosor: 0.04,
  fondo: 0.3,
  d: 0.7365,
  y: 0.94,
  grados: 10,
} as const;

export const MARQUESINA = { d: 0.55, y: 1.69, ancho: 0.22, alto: 0.12 } as const;

/** Altavoz: bisel de revolución con la rejilla hundida (proporciones respecto al radio y al largo). */
export const ALTAVOZ = {
  x: 0.23,
  y: 1.68,
  radio: 0.07,
  largo: 0.03,
  lados: 32,
  labioExterior: 0.94,
  radioRejilla: 0.84,
  hundimientoRejilla: 0.55,
} as const;

/** Posición (u desde el centro, v desde el borde frontal) en el panel. */
export type PosicionPanel = readonly [number, number];

export const DESPLAZAMIENTO_J2 = 0.39;
export const PALANCA: PosicionPanel = [-0.3, 0.12];
export const BOTONES: readonly PosicionPanel[] = [
  [-0.21, 0.15],
  [-0.15, 0.165],
  [-0.09, 0.16],
  [-0.22, 0.09],
  [-0.16, 0.105],
  [-0.1, 0.1],
];
export const BOTON_1P: PosicionPanel = [-0.045, 0.225];
export const BOTON_2P: PosicionPanel = [0.06, 0.235];
/** El 1P (START) es grande y el 2P conserva el tamaño normal. */
export const RADIO_START = 0.036;
export const RADIO_2P = 0.026;
export const RADIO_BOTON = 0.016;

/** Pulsador: cápsula translúcida sobre una luz interior, dentro de una copa oscura y con arandela. */
export const PULSADOR = {
  alturaGeneral: 0.012,
  alturaStart: 0.017,
  opacidad: 0.85,
  brilloInterior: 1.4,
  luzRadio: 0.7,
  luzAltura: 0.35,
  copaHolgura: 1.06,
  copaAltura: 0.55,
  arandelaAncho: 1.45,
  arandelaAltura: 0.004,
  arandelaBase: 0.0012,
  copaBase: 0.0005,
  segmentos: 40,
  segmentosLuz: 32,
  haloInterior: 0.012,
  haloExterior: 0.03,
  segmentosHalo: 64,
  haloAltura: 0.002,
  profundidadBase: -0.001,
} as const;

/** Joystick: fuelle ondulado, vástago cromado, bola y guardapolvo (alturas sobre la cara del panel). */
export const JOYSTICK = {
  radioFuelle: 0.026,
  radioFuelleAlto: 0.011,
  alturaFuelle: 0.034,
  pliegues: 5,
  amplitudPliegue: 0.0022,
  puntosFuelle: 40,
  radioVastago: 0.007,
  alturaVastago: 0.062,
  radioBola: 0.022,
  alturaBola: 0.078,
  radioGuardapolvo: 0.036,
  alturaGuardapolvo: 0.0045,
  segmentos: 32,
  segmentosVastago: 16,
  segmentosBola: 20,
} as const;

/** Tornillos de cabeza redonda con cruz (el relieve va en el normal map). */
export const TORNILLO = { radio: 0.0065, altura: 0.003, lados: 16, tamanoNormal: 64, fuerzaNormal: 4 } as const;
export const TORNILLOS_PANEL: readonly PosicionPanel[] = [
  [-0.38, 0.015],
  [0, 0.015],
  [0.38, 0.015],
  [-0.38, 0.285],
  [0, 0.285],
  [0.38, 0.285],
];
/** Desplazamientos (x, y) de los tornillos respecto al centro de la placa del monedero. */
export const TORNILLOS_PLACA: readonly PosicionPanel[] = [
  [-0.105, 0.145],
  [0.105, 0.145],
  [-0.105, -0.145],
  [0.105, -0.145],
];

/** Faldón con el monedero: placa, hueco, tapa del retorno y ranuras emisivas. */
export const MONEDERO = {
  frente: 0.72,
  placaAncho: 0.24,
  placaAlto: 0.32,
  centroY: 0.4,
  huecoAncho: 0.18,
  huecoAlto: 0.24,
  ranuraAncho: 0.02,
  ranuraAlto: 0.05,
  ranuraY: 0.36,
  ranuraX: 0.04,
  tapaAncho: 0.13,
  tapaAlto: 0.055,
  tapaFondo: 0.008,
  tapaY: 0.305,
  luzY: 0.47,
} as const;

/** Moldura de goma que rodea el canto de cada lateral. */
export const MOLDURA = { radio: 0.007, muestras: 140, segmentosRadiales: 8 } as const;

/** Semillas y tamaños de las texturas procedimentales de la máquina. */
export const ARTE = {
  lateralColor: [1024, 2048],
  lateralRelieve: [256, 512],
  metal: 256,
  rejilla: 256,
  semillaLateral: 301,
  semillaMetal: 302,
  semillaRejilla: 303,
  semillaCaucho: 304,
  fuerzaNormalLateral: 1.5,
  fuerzaNormalCaucho: 1.5,
  fuerzaNormalRejilla: 3,
} as const;
