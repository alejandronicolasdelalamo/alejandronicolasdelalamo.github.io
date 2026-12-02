// Constantes de las plantas del local: puestos, hojas y maceta de terracota.

/** Puestos de las plantas: posición en planta (m) y escala. */
export const PUESTOS_PLANTA = [
  { x: -1.35, z: -0.7, escala: 1 },
  { x: 1.35, z: -0.7, escala: 1 },
  { x: -6.5, z: -27.5, escala: 1.4 },
  { x: 6.5, z: -27.5, escala: 1.4 },
] as const;

/** Hoja unitaria (1 m de largo): se escala por instancia. */
export const HOJA = {
  segmentos: 7,
  /** Semiancho máximo respecto al largo y sesgo de la silueta (>1 ensancha hacia la punta). */
  anchoMax: 0.17,
  sesgoAncho: 0.75,
  /** Curvatura del arco (rad por unidad de largo) y pliegue en V a lo largo de la vena. */
  curvatura: 1.5,
  pliegue: 0.35,
  /** Degradado base-punta como multiplicador gris: el verde y las nervaduras viven en la textura. */
  colorBase: "#8c8c8c",
  colorPunta: "#ffffff",
  colorVena: "#ffffff",
  /** Sin vena ni venas laterales en los vértices: lo hace la textura. */
  mezclaVena: 0,
  brilloBorde: 1,
  alternanciaVena: 0,
} as const;

/** Textura de la hoja (una por todas las hojas): tamaño, semillas y reparto de nervaduras, sequedad y manchas. */
export const TEXTURA_HOJA = {
  ancho: 128,
  alto: 384,
  /** Ruido de baja resolución que se amplía x2 al muestrear (ancho y alto). */
  ruidoAncho: 64,
  ruidoAlto: 192,
  escalaRuido: 5,
  semilla: 9001,
  /** Nervio central: semiancho relativo (0..1 del semiancho de la hoja) y afinado hacia la punta. */
  anchoCostilla: 0.05,
  afinadoCostilla: 0.55,
  /** Nervios laterales: nº a lo largo, inclinación hacia la punta y grosor (en fracción de periodo). */
  nervios: 16,
  inclinacionNervio: 0.22,
  anchoNervio: 0.07,
  /** Relieve: altura base y peso de cada rasgo (la altura final se normaliza a 0..1). */
  alturaBase: 0.62,
  hundeCostilla: 0.3,
  hundeNervio: 0.22,
  abombado: 0.14,
  pesoRuido: 0.1,
  fuerzaNormal: 3,
  normalEscala: 0.9,
  /** Borde seco: desde qué distancia relativa al borde empieza, y secado de la punta. */
  secoDesde: 0.72,
  secoPunta: 0.9,
  /** Zonas amarillentas por ruido: umbral inferior y superior y fuerza. */
  amarilloDesde: 0.62,
  amarilloHasta: 0.8,
  amarilloFuerza: 0.45,
  /** Colores (sRGB 0..255). */
  verdeOscuro: [38, 82, 32] as readonly number[],
  verdeClaro: [104, 158, 62] as readonly number[],
  verdeVena: [168, 205, 112] as readonly number[],
  amarillento: [150, 160, 60] as readonly number[],
  seco: [152, 118, 58] as readonly number[],
  /** Variación fina de brillo por píxel (fracción). */
  grano: 0.08,
  /** Rugosidad cerosa (brillo suave), variación, rugosidad de la parte seca y de las motas. */
  rugosidadBase: 0.42,
  rugosidadVariacion: 0.16,
  rugosidadSeca: 0.78,
  rugosidadMota: 0.8,
  /** Motas pardas con halo amarillo y partículas de polvo claro. */
  motas: 7,
  radioMotaMin: 2,
  radioMotaVar: 4,
  polvo: 45,
  /** Emisiva tenue que finge la luz atravesando la hoja. */
  emisivaColor: "#3d6a1a",
  emisivaIntensidad: 0.1,
} as const;

/** Reparto de hojas de cada planta. */
export const FOLLAJE = {
  hojasPorEscala: 26,
  largoMin: 0.38,
  largoMax: 0.82,
  /** Inclinación respecto a la vertical (rad): hojas internas erguidas, externas caídas. */
  inclinacionMin: 0.12,
  inclinacionMax: 1.15,
  anguloAureo: 2.399963,
  variacionAncho: 0.4,
  radioOrigen: 0.07,
  /** Rango de brillo por hoja y proporción de hojas amarillentas con su tinte. */
  brilloMin: 0.8,
  brilloVar: 0.32,
  probAmarilla: 0.12,
  tinteAmarilla: [1.2, 1.0, 0.55] as readonly number[],
  semilla: 7714,
} as const;

/** Maceta de terracota: perfil de revolución (radio, altura, v de textura) y tierra. */
export const MACETA = {
  segmentos: 24,
  perfil: [
    [0.001, 0, 0.02],
    [0.105, 0, 0.04],
    [0.112, 0.015, 0.08],
    [0.17, 0.33, 0.6],
    [0.185, 0.335, 0.65],
    [0.19, 0.36, 0.72],
    [0.178, 0.37, 0.76],
    [0.165, 0.36, 0.8],
    [0.16, 0.32, 0.86],
    [0.09, 0.325, 0.93],
    [0.001, 0.335, 0.98],
  ] as readonly (readonly number[])[],
  /** Altura de la tierra (m, escala 1), de donde nacen las hojas. */
  alturaTierra: 0.325,
  /** Textura: tamaño, semilla y fracción superior que ocupa la tierra. */
  ancho: 512,
  alto: 256,
  semilla: 3301,
  fraccionTierra: 0.12,
  normalFuerza: 3,
  normalEscala: 0.8,
  rugosidadBase: 0.8,
  rugosidadVariacion: 0.12,
  rugosidadTierra: 0.93,
  terracota: { oscuro: [138, 74, 44] as readonly number[], claro: [196, 116, 66] as readonly number[] },
  tierra: { oscuro: [34, 24, 17] as readonly number[], claro: [74, 54, 38] as readonly number[] },
  /** Rayas de salitre bajo el borde y piedrecillas de la tierra. */
  salitre: { cantidad: 60, color: "#f2ead8" },
  piedras: 90,
  suciedad: 0.7,
  cargaSuciedad: 0.8,
  rayones: 60,
  colorRayon: "#3a1c10",
  /** Poros de la arcilla (fracción de píxeles), grano de la tierra (amplitud 0..255) y oscurecido de la tierra junto al borde. */
  poros: 0.012,
  profundidadPoro: 70,
  granoTierra: 50,
  sombraBordeTierra: 0.5,
  /** Roces claros del borde de la maceta: v del borde exterior, alto de la banda (fracción del alto), nº de trazos y color. */
  borde: { v: 0.72, banda: 0.04, roces: 140, color: "#e9b88e" },
} as const;
