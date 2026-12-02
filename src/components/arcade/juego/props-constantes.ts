// Constantes de las texturas de los props pequeños: cuero de los taburetes y goma de los cables.

/** Cuero del taburete: textura de 384 x 192 que cubre el perfil de revolución (u alrededor, v por el perfil). */
export const CUERO = {
  ancho: 384,
  alto: 192,
  semilla: 5101,
  /** Grano del cuero: celdas por lado y octavas del ruido. */
  escalaGrano: 48,
  octavasGrano: 2,
  /** Ruido de manchas de desgaste (baja resolución, se amplía por 4). */
  ruidoAncho: 96,
  ruidoAlto: 48,
  escalaDesgaste: 5,
  /** v del perfil donde acaba la pared y empieza el borde superior (cordón) y donde se pliega abajo. */
  vCordon: 0.6,
  vPliegue: 0.4,
  /** Desde esta v la cara superior acolchada se divide en gajos por costuras radiales. */
  vSuperior: 0.8,
  gajos: 8,
  /** Anchos (px) del cordón, de la ranura de las costuras y distancia de la hilera de puntadas. */
  anchoCordon: 2.4,
  anchoRanura: 2,
  distanciaPuntada: 5,
  separacionPuntada: 6,
  /** Peso de cada rasgo en el relieve. */
  pesoGrano: 0.22,
  pesoCordon: 0.45,
  pesoRanura: 0.5,
  pesoAcolchado: 0.18,
  pesoRanuraBorde: 0.35,
  alturaBase: 0.5,
  fuerzaNormal: 3.2,
  normalEscala: 1,
  /** Grietas por desgaste: cantidad, pasos de cada una y longitud del paso (px). */
  grietas: 28,
  pasosGrieta: 12,
  pasoGrieta: 3,
  /** Colores (sRGB 0..255): cuero oscuro, zonas claras, desgaste por roce y hilo de las puntadas. */
  oscuro: [70, 36, 24] as readonly number[],
  claro: [122, 70, 44] as readonly number[],
  desgaste: [158, 112, 76] as readonly number[],
  hilo: [214, 192, 150] as readonly number[],
  pesoDesgaste: 0.65,
  /** Rugosidad: base, variación, parte pulida por el uso (cara superior) y grietas. */
  rugosidadBase: 0.55,
  rugosidadVariacion: 0.1,
  rugosidadPulida: 0.38,
  rugosidadGrieta: 0.85,
} as const;

/** Funda de goma de los cables: trenzado diagonal repetido a lo largo del cable. */
export const GOMA_CABLE = {
  ancho: 128,
  alto: 64,
  semilla: 5201,
  /** Hebras del trenzado en la vuelta del cable y a lo largo de cada repetición. */
  hebrasVuelta: 1,
  hebrasLargo: 6,
  /** Repeticiones de la textura a lo largo del cable (u de TubeGeometry va de 0 a 1 en todo el tubo). */
  repeticiones: 30,
  /** Relieve: amplitud del trenzado y del grano (0..1) y fuerza del normal. */
  amplitudTrenzado: 0.3,
  amplitudGrano: 0.2,
  fuerzaNormal: 2.5,
  normalEscala: 1,
  /** Colores (sRGB 0..255) y rugosidad (el brillo suave de la goma). */
  oscuro: [16, 16, 18] as readonly number[],
  claro: [40, 40, 44] as readonly number[],
  rugosidadBase: 0.45,
  rugosidadVariacion: 0.1,
} as const;

/** Cromado de las patas del taburete: rugosidad con rayones y relieve fino (sala-desgaste). */
export const METAL_TABURETE = {
  rugosidadBase: 0.35,
  rugosidadVariacion: 0.14,
  semilla: 5301,
} as const;
