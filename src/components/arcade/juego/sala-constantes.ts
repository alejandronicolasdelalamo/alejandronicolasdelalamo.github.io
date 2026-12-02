// Medidas (metros), colores, luces y posiciones de la sala. Solo datos, sin lógica.
// El local (14x28x3) y su plano se leen de ./plano.
import type { Silueta } from "./tipos";

/** Acera de la calle, delante de la fachada (z de 0 a +largo). */
export const ACERA = { largo: 4, semiancho: 24 } as const;

/** Fachada: alto total y huecos de la puerta y de los escaparates. */
export const FACHADA = {
  alto: 3.4,
  altoPuerta: 2.3,
  semianchoPuerta: 1.0,
  /** Escaparates a los lados de la puerta (x interior, x exterior, y inferior, y superior). */
  cristalera: { xInterior: 1.2, xExterior: 6.4, yBajo: 0.7, yAlto: 2.3, divisiones: 4 },
  /** Metros que cubre una repetición de la textura de ladrillo. */
  tamLadrillo: 1,
  /** Hasta dónde se prolonga la pared de ladrillo a cada lado (edificios vecinos). */
  semianchoVecinos: 24,
  /** Panel del rótulo sobre la puerta (y es el centro). */
  letrero: { ancho: 4.8, alto: 0.56, y: 2.72 },
} as const;

export const PUERTA = {
  anchoHoja: 1.0,
  altoHoja: 2.3,
  seccionMarco: 0.06,
  recorrido: 0.95,
  duracion: 1.4,
  /** Las hojas corren por detrás del plano de la fachada para no chocar con los escaparates. */
  z: -0.1,
  /** Tirador de latón: radio, largo, soporte, saliente y distancia de los soportes a los extremos. */
  /** Cuánto se mete el cristal bajo el marco para que no quede rendija (m). */
  solapeCristal: 0.01,
  tirador: { radio: 0.016, largo: 0.5, soporte: 0.03, fondo: 0.055, margenSoporte: 0.02 },
} as const;

/** Tamaño de las huellas en planta (ancho x fondo, metros) para el AO del suelo. */
export const HUELLAS: Readonly<Record<Silueta, { ancho: number; fondo: number }>> = {
  verticalA: { ancho: 0.7, fondo: 0.85 },
  verticalB: { ancho: 0.78, fondo: 0.85 },
  cocktail: { ancho: 0.75, fondo: 0.75 },
  carreras: { ancho: 1.05, fondo: 1.7 },
  pinball: { ancho: 0.72, fondo: 1.4 },
  grua: { ancho: 0.9, fondo: 0.9 },
  airhockey: { ancho: 1.1, fondo: 2.1 },
};

export const COLORES = {
  // Fachada
  aluminio: "#a9aaae",
  tirador: "#c9ccd2",
  laton: "#c9a14a",
  cristal: "#a9c7d4",
  textoCajaLuz: "#5a3d6b",
  // Interior
  moqueta: "#2f3a4c",
  moquetaFormas: ["#46506a", "#5b4a6e", "#7a6a4c", "#3e5a5a"],
  friso: "#6b5747",
  moldura: "#4e3e33",
  cremaPared: "#cfc6b4",
  rodapie: "#3a302a",
  techo: "#e4ded2",
  rejillaTecho: "#b9b2a5",
  perforacionTecho: "#6e675c",
  panelLuz: "#fff3df",
  marcoPanel: "#cfc9bd",
  ventilacion: "#a9a296",
  columna: "#c9bfac",
  frenteMostrador: "#7a5a42",
  encimera: "#d6cdb9",
  cambio: "#5d6470",
  cajaSalida: "#3d8a57",
  textoSalida: "#e9f3ea",
  puerta: "#5a4838",
  extintor: "#a8453a",
  papelera: "#4a4a4e",
  felpudo: "#3b3530",
  cartel: "#e8e0cf",
  textoCartel: "#5a4a6e",
  dorado: "#c4a46a",
  oscuro: "#2a2d33",
} as const;

/** Rectángulo (en píxeles) de un rótulo dentro del atlas de rótulos. */
export interface Celda {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Atlas de rótulos (1024x1024): una sola textura y una sola llamada de dibujo. */
export const ATLAS_ROTULOS = {
  ancho: 1024,
  alto: 1024,
  celdas: {
    videojuegos: { x: 0, y: 0, w: 512, h: 184 },
    pinball: { x: 512, y: 0, w: 512, h: 184 },
    premios: { x: 0, y: 184, w: 512, h: 184 },
    cambio: { x: 512, y: 184, w: 384, h: 230 },
    aseos: { x: 0, y: 368, w: 256, h: 128 },
    abierto: { x: 256, y: 368, w: 256, h: 98 },
    reloj: { x: 512, y: 414, w: 256, h: 256 },
  },
} as const satisfies { ancho: number; alto: number; celdas: Record<string, Celda> };

/** Luces de la sala. Solo la direccional proyecta sombra. */
export const LUCES = {
  hemisferica: { cielo: "#fff1dc", suelo: "#4a3f36", intensidad: 1.15 },
  direccional: {
    color: "#ffe0b8",
    intensidad: 2.1,
    pos: [2.5, 9, -9],
    objetivo: [0, 0, -14],
    camara: { lado: 9, alto: 13, near: 1, far: 20 },
    bias: -0.0005,
    normalBias: 0.03,
    radio: 4,
  },
  puntual: { color: "#ffdcb0", distancia: 9, decay: 2, y: 2.7 },
  puntualesEscritorio: { intensidad: 6, zs: [-3, -8, -13, -18] },
  puntualesMovil: { intensidad: 9, zs: [-5, -15] },
  foco: {
    color: "#ffe2b8",
    intensidad: 18,
    angulo: 0.5,
    penumbra: 0.8,
    pos: [0, 2.85, -25.8],
    objetivo: [0, 1.1, -27.3],
  },
  /** Foco sobre el mostrador (solo escritorio). */
  focoMostrador: {
    color: "#ffd9a0",
    intensidad: 9,
    angulo: 0.55,
    penumbra: 0.9,
    pos: [5.6, 2.9, -1.9],
    objetivo: [5.6, 0.96, -1.8],
  },
  /** Luz cálida de los neones de la pared derecha (solo escritorio). */
  puntualNeon: { color: "#ff7a4a", intensidad: 4, distancia: 5, decay: 2, pos: [6.2, 2.1, -15] },
} as const;

/** Desgaste de materiales y rótulos (texturas-proc). */
export const DESGASTE_SALA = {
  /** Repeticiones del mapa de desgaste por cara. */
  repeticion: 2,
  liso: { rugosidadBase: 0.72, rugosidadVariacion: 0.22, normalScale: 0.25, semilla: 4101 },
  metal: { rugosidadBase: 0.38, rugosidadVariacion: 0.18, normalScale: 0.2, semilla: 4202 },
  /** Suciedad, rayones y roces sobre cada celda del atlas de rótulos. */
  rotulo: { suciedad: 0.45, cargaAbajo: 0.7, rayones: 14, roces: 18, colorRayon: "#3a3028", colorRoce: "#f4ede0", semilla: 4303 },
} as const;

/** Materiales PBR de la sala: repeticiones de los mosaicos y fuerza de los relieves. */
export const MATERIALES_PBR = {
  /** Mosaicos por unidad de UV (el UV del suelo ya está en tramos de 1,5 m; el del friso y la pared, en metros; el del techo, en placas de 0,6 m). */
  repeticion: { moqueta: 1, friso: 1, pared: 1, techo: 1 },
  normalScale: { moqueta: 0.8, friso: 0.7, pared: 0.3, techo: 0.5 },
  /** Intensidad del AO de la textura del techo. */
  aoTecho: 0.8,
} as const;

/** Cristal de fachada y puertas: opacidad por fresnel y reflejo del entorno (la rugosidad sale del mapa de datos). */
export const CRISTAL = {
  /** Opacidad de frente y en rasante. */
  opacidadFrente: 0.08,
  opacidadRasante: 0.6,
  /** Exponente de la curva de fresnel. */
  exponenteFresnel: 3,
  /** Reflejo especular (el entorno llega por scene.environment). */
  especular: 1,
  ior: 1.5,
} as const;

/** Multiplicador HDR (>1) del color de los paneles de luz del techo, para que el bloom los haga brillar. */
export const PANEL_LUZ_HDR = 2.5;

/** AO horneado. */
export const AO = {
  intensidad: 0.85,
  /** Ancho (m) de la franja oscura junto a las paredes. */
  franjaPared: 0.7,
  /** Factor de color de vértice en las paredes: al suelo, desde 0,35 m, y junto al techo. */
  paredSuelo: 0.72,
  paredAlturaPlena: 0.35,
  paredInicioTecho: 2.4,
  paredTecho: 0.85,
  /** Muebles: factor por debajo de 0,12 m. */
  muebleBase: 0.6,
  muebleAltura: 0.12,
  /** Esquinas verticales entre paredes: factor mínimo y distancia (m) a la que se apaga. */
  esquina: 0.8,
  anchoEsquina: 0.9,
  /** Alturas (m) de las filas de vértices de la pared (incluyen paredAlturaPlena y paredInicioTecho), para que la caída junto al suelo y al techo sea suave. */
  cortesPared: [0.05, 0.12, 0.22, 0.35, 2.4, 2.7, 2.88] as readonly number[],
  /** Distancias (m) a cada esquina donde hay columnas de vértices. */
  cortesEsquina: [0.12, 0.35, 0.8] as readonly number[],
} as const;

/** Variación a gran escala y relieve fino de suelo, paredes y techo (shader de superficies-sala.ts). */
export const SUPERFICIES = {
  /** Mapa de manchas: cada canal es un ruido distinto (albedo, rugosidad, vetas). */
  mancha: { lado: 256, semilla: 5101, escala: 4, octavas: 4 },
  /** Normal de detalle: dos escalas (repeticiones por metro) con su fuerza. */
  detalle: { lado: 256, semilla: 5202, escala: 20, octavas: 3, grosor: 1.4, repeticiones: [2.6, 9.5] as readonly number[], fuerzas: [0.55, 0.3] as readonly number[] },
  /** Metros que cubre una repetición de la capa amplia y de la media de manchas. */
  periodos: { amplio: 13, medio: 3.7 },
  suelo: { albedoAmplio: 0.26, albedoMedio: 0.14, rugosidad: 0.3, pasoRugosidad: 0.16, pasoOscuro: 0.1 },
  pared: { albedoAmplio: 0.1, albedoMedio: 0.06, rugosidad: 0.2, suciedadBase: 0.3, alturaSuciedad: 0.6, vetas: 0.16 },
  techo: { albedoAmplio: 0.07, albedoMedio: 0.05, rugosidad: 0.14, esquinaOscura: 0.4, anchoEsquina: 1.0 },
  /** Centros (x) y radio (m) de las zonas de paso de la moqueta. */
  pasillos: [-4.5, 0, 4.5] as readonly number[],
  radioPasillo: 1.2,
  /** Cuánto pesa el AO horneado del suelo sobre la luz directa (0 = nada, 1 = igual que sobre la ambiente). */
  aoDirecto: 0.7,
  /** Rugosidad mínima admitida (valores cercanos a 0 dan Inf en el buffer HalfFloat). */
  rugosidadMinima: 0.1,
} as const;

/** Huellas fijas (centro, ancho y fondo en m) que no están en el plano de máquinas: mostrador, cambio y columnas. */
export const HUELLAS_FIJAS = [
  { x: 5.75, z: -1.5, ancho: 2.3, fondo: 0.6 },
  { x: 4.9, z: -2.6, ancho: 0.6, fondo: 1.6 },
  { x: 6.76, z: -2.6, ancho: 0.46, fondo: 0.64 },
  { x: -1.6, z: -11.4, ancho: 0.52, fondo: 0.52 },
  { x: 1.6, z: -11.4, ancho: 0.52, fondo: 0.52 },
  { x: -1.6, z: -21.4, ancho: 0.52, fondo: 0.52 },
  { x: 1.6, z: -21.4, ancho: 0.52, fondo: 0.52 },
] as const;

/** Sombra de contacto horneada en el suelo: capa ancha y suave más capa estrecha y densa pegada al objeto. */
export const SOMBRA_CONTACTO = {
  /** Resolución (px) del mapa de AO del suelo: ancho x alto. */
  ancho: 1024,
  alto: 2048,
  ancha: { margen: 0.3, desenfoque: 0.4, opacidad: 0.38 },
  estrecha: { margen: 0.03, desenfoque: 0.07, opacidad: 0.75 },
  /** Radio (m) de la sombra bajo cada maceta. */
  radioMaceta: 0.32,
  /** Franja junto a las paredes: opacidad en el borde y a mitad de franja. */
  paredBorde: 0.55,
  paredMedio: 0.2,
  /** Posición (0..1) de la franja donde la sombra vale `paredMedio`. */
  mitadFranja: 0.35,
  /** Rectángulos apilados que sustituyen al desenfoque si el navegador no tiene ctx.filter. */
  capasSinFiltro: 5,
} as const;

/** Placa de techo (textura de un mosaico de 0,6 m): perforaciones, junta hundida y su sombra. Medidas en px. */
export const TECHO_PLACA = {
  lado: 256,
  paso: 16,
  radioPerforacion: 1.4,
  sombra: 10,
  opacidadSombra: 0.22,
  junta: 3,
  filo: 2,
  opacidadFilo: 0.35,
} as const;

/** Cristales: borde con grosor y verdor, suciedad y huellas, ondulación y juntas. */
export const CRISTAL_DETALLE = {
  mapa: 512,
  semilla: 5303,
  /** Grosor del borde verdoso (fracción del lado de la hoja) y su color. */
  borde: 0.012,
  colorBorde: "#4f8a78",
  /** Rugosidad de un cristal limpio y rugosidad añadida por las huellas y la suciedad. */
  rugosidadLimpia: 0.12,
  rugosidadSucia: 0.34,
  manchas: 26,
  huellas: 16,
  /** Opacidad extra donde hay mugre y fuerza de la ondulación (normal). */
  opacidadSucia: 0.22,
  ondulacion: 0.12,
  /** Junta de goma oscura a lo largo de los marcos (m). */
  junta: { grosor: 0.018, fondo: 0.08, color: "#17181b" },
  /** Zona de huellas: fracción de la altura en la que se concentran (a la altura de la mano). */
  alturaMano: [0.35, 0.6] as readonly number[],
} as const;

/** Rodapié con relieve: zócalo, resalte superior y roce en la parte baja. */
export const RODAPIE = {
  alto: 0.12,
  fondo: 0.025,
  resalteAlto: 0.025,
  resalteFondo: 0.012,
  /** Factor de color del roce en la franja baja (0 a 0,02 m) y del canto superior. */
  roce: 0.72,
  alturaRoce: 0.025,
} as const;

/** Rejillas de ventilación del techo: marco, fondo hundido y lamas inclinadas. */
export const REJILLA = {
  ancho: 0.62,
  fondo: 0.32,
  marco: 0.035,
  lamas: 7,
  inclinacion: 0.5,
  colorFondo: "#2b2926",
} as const;
