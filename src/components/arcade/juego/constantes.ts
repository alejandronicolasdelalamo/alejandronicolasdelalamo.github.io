// Constantes del recorrido en primera persona: curva de cámara, velocidades, tiempos y calidad.

/** Punto 3D como tupla (x, y, z) en metros. */
export type Punto = readonly [number, number, number];

/** Pantalla táctil o estrecha: decide pixelRatio inicial, tamaño del mapa de sombra y nº de luces. */
export const ES_MOVIL: boolean =
  typeof window !== "undefined" && (window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768);

/** Lado (px) del mapa de la sombra estática de la direccional. Lo usa la sala al crear la luz. */
export const SOMBRA_MAPA: number = ES_MOVIL ? 1024 : 2048;

/** Puntos de control de la curva CatmullRom que sigue la cámara dentro del local (siempre |x| < 0,3). */
export const CURVA_RECORRIDO: readonly Punto[] = [
  [0, 1.65, -0.8],
  [0.25, 1.65, -6],
  [-0.2, 1.65, -12],
  [0.2, 1.65, -18],
  [0.1, 1.62, -22.5],
  [0, 1.45, -25.75],
];

/** Poses fijas de cámara. */
export const POSES = {
  fachada: { posicion: [0.4, 1.6, 6.2] as Punto, objetivo: [0, 1.9, 0] as Punto },
  maquina: { posicion: [0, 1.36, -26.25] as Punto, objetivo: [0, 1.16, -27.3] as Punto },
  /** Posición final al meterse en la pantalla; el objetivo es el centro de la pantalla. */
  dentro: { posicion: [0, 1.27, -27.02] as Punto },
};

/** Plano lejano de la cámara (m): el local mide 28 m de largo. */
export const PLANO_LEJANO = 60;

/** Campo de visión vertical en grados. */
export const FOV = {
  recorrido: 60,
  maquina: 50,
  dentro: 44,
  /** Semiángulo vertical que se conserva como horizontal mínimo en pantallas estrechas. */
  semiAnguloMinimo: 35,
  tope: 90,
};

/** Duraciones en segundos. */
export const TIEMPOS = {
  abriendo: 3.2,
  retrasoCamaraAbriendo: 0.5,
  llegando: 1.0,
  /** Paso de la pose de máquina a la del recorrido al retroceder desde la máquina. */
  volviendo: 0.5,
  startListo: 0.15,
  startZoom: 0.9,
};

/** Tramo de la curva (fracción del largo) a partir del cual la mirada baja hacia la pantalla. */
export const MIRADA_PANTALLA = {
  desdeFraccion: 0.85,
  distanciaAdelante: 1.5,
};

/** Retroceso desde la máquina hacia el recorrido. */
export const RETORNO = {
  /** Metros hacia atrás pedidos que disparan la fase `volviendo`. */
  umbral: 0.15,
  /** Metros antes del final de la curva en los que se retoma el recorrido. */
  distanciaAlFinal: 0.6,
};

/** Dinámica de avance (metros y segundos). */
export const MOVIMIENTO = {
  vMax: 3.4,
  vAtras: -3,
  ganancia: 9,
  aceleracion: 14,
  frenada: 16,
  tramoFinal: 2.2,
  vFinal: 0.5,
  margenLlegada: 0.02,
  pasoTecla: 2,
  ruedaMax: 100,
  ruedaPorUnidad: 0.009,
  ruedaPixelesPorLinea: 16,
  ratonPorPixel: 0.045,
  dedoPorPixel: 0.055,
  /** Desplazamiento máximo (px) para que un toque cuente como clic y no como arrastre. */
  umbralClic: 6,
  /** Lo máximo que el objetivo puede adelantarse a la cámara (m): así, al invertir la rueda, responde al instante. */
  ventanaObjetivo: 1.2,
};

/** Balanceo al andar. */
export const BALANCEO = {
  periodo: 1.4,
  alturaVertical: 0.018,
  lateral: 0.015,
  alabeoGrados: 0.5,
  cabeceoGrados: 0.3,
  desfaseCabeceo: 0.6,
  suavizado: 4,
};

/** Mirada con el ratón (solo escritorio): por posición del cursor y, con el puntero bloqueado, libre. */
export const MIRADA_RATON = {
  guinadaGrados: 9,
  cabeceoGrados: 5,
  suavizado: 3,
  /** Radianes de giro por píxel de movementX/Y con el puntero bloqueado. */
  sensibilidad: 0.0022,
  guinadaLibreMaxGrados: 75,
  cabeceoLibreMaxGrados: 40,
  /** Tope de movementX/Y por evento (px): ignora los saltos espurios del navegador. */
  saltoMaxPixeles: 200,
  /** Suavizado de la mirada libre: alto para que siga al ratón sin sensación de retardo. */
  suavizadoLibre: 18,
};

/** Escalones de pixelRatio de la calidad adaptativa, de mayor a menor calidad. */
export const ESCALONES_PIXEL_RATIO: readonly number[] = [1.75, 1.5, 1.25, 1.0, 0.8];

/** Resolución: tope de pixelRatio y de píxeles totales del lienzo. */
export const RESOLUCION = {
  pixelRatioMax: 1.25,
  pixelesMax: 2.4e6,
  /** Escalón (índice en ESCALONES_PIXEL_RATIO) con el que empieza el móvil: 1,25. */
  escalonInicialMovil: 2,
};

/** Calidad adaptativa por tiempo de fotograma (ms). */
export const CALIDAD = {
  fotogramasMedia: 45,
  fotogramasCalentamiento: 30,
  umbralBajar: 18.5,
  umbralRespaldo: 45,
};

/** Color de fondo de la escena. */
export const FONDO = "#1b1714";

/** Entorno de reflejos: cubemap capturado a media altura a mitad del pasillo y prefiltrado una vez (PMREM). */
export const ENTORNO = {
  intensidad: 0.6,
  /** Lado (px) de cada cara del cubemap; el prefiltrado usa el mismo tamaño que el marcador previo a la compilación. */
  resolucionCubo: 256,
  posicion: [0, 1.2, -12] as Punto,
  planoCercano: 0.1,
};

/** Niebla exponencial cálida: oscurece suavemente el fondo del pasillo sin taparlo. */
export const NIEBLA = {
  color: "#2a2018",
  densidad: 0.02,
};

/** Exposición del tone mapping AgX (se aplica en el efecto de postprocesado, no en el renderer). */
export const EXPOSICION = 1.1;

/** Postprocesado: ambient occlusion, bloom, viñeta y grano. */
export const POSTPROCESO = {
  bloom: {
    umbral: 1.0,
    suavizado: 0.25,
    intensidad: 0.55,
    radio: 0.7,
    /** Factor de intensidad en el último nivel de efectos (bloom reducido). */
    factorReducido: 0.5,
  },
  vineta: { desfase: 0.35, oscuridad: 0.5 },
  /** Opacidad del grano (0 con prefers-reduced-motion). */
  grano: 0.03,
};

/** Niveles de efectos de la calidad adaptativa: 0 completo, 1 bloom reducido. */
export const EFECTOS = {
  nivelMaximo: 1,
  nivelInicialMovil: 1,
};

/** Distancia máxima de los rayos de selección (m). */
export const ALCANCE_RAYO = 40;
