// Texturas procedimentales sobre canvas, sin dependencias de escena (solo three).
//
// API (todo determinista por semilla; las texturas se cachean por clave):
//  1. crearAltura(ancho, alto, semilla, opciones?)     -> canvas gris con ruido fbm que repite sin costuras.
//  2. normalDesdeAltura(altura, fuerza?)                -> canvas de normales (Sobel); neutro (128,128,255).
//  3. ruidoRugosidad(ancho, alto, semilla, base, var)   -> canvas gris de rugosidad, nunca por debajo de 0,1.
//  4. aplicarRoces(ctx, ancho, alto, semilla, n, color) -> trazos claros en los cantos (desgaste de pintura).
//  5. aplicarSuciedad(ctx, ancho, alto, semilla, k, ab) -> manchas oscuras; ab (0..1) las carga hacia abajo.
//  6. aplicarRayones(ctx, ancho, alto, semilla, n, col) -> líneas finas y cortas en cualquier dirección.
//  7. texturaProc(clave, tipo, fabricar)                -> THREE.Texture cacheada; fabricar() solo corre si no existe.
//     tipo "color" usa SRGBColorSpace; "normal" y "rough" usan NoColorSpace. Anisotropía 4, repetición activada.
//  8. liberarTexturasProc()                             -> dispose de todas las texturas de la caché (llamar al cerrar).
//  9. crearCanvas(ancho, alto)                          -> canvas + contexto 2D para componer el color a mano.
// 10. generadorAleatorio(semilla)                       -> función () => número en [0,1) (mulberry32), para variar a mano.

import { CanvasTexture, NoColorSpace, RepeatWrapping, SRGBColorSpace, type Texture } from "three";

/** Tipos de textura que se pueden pedir a la caché. */
export type TipoTexturaProc = "color" | "normal" | "rough";

/** Opciones del ruido fbm de crearAltura. */
export interface OpcionesAltura {
  /** Nº de capas de ruido (más capas, más detalle fino). */
  octavas?: number;
  /** Celdas de la primera capa a lo ancho (la textura repite cada `escala` celdas). */
  escala?: number;
  /** Peso de cada capa respecto a la anterior (0..1). */
  persistencia?: number;
}

/** Lienzo con su contexto 2D ya creado. */
export interface Lienzo {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

const ANISOTROPIA = 4;
const OCTAVAS_POR_DEFECTO = 5;
const ESCALA_POR_DEFECTO = 4;
const PERSISTENCIA_POR_DEFECTO = 0.5;
const FUERZA_NORMAL_POR_DEFECTO = 2;
/** Rugosidad mínima admitida: valores cercanos a 0 dan Inf en el buffer HalfFloat. */
const RUGOSIDAD_MINIMA = 0.1;
const MAXIMO_BYTE = 255;
const MEDIO_BYTE = 127.5;
const CANALES = 4;
const PRIMO_X = 374761393;
const PRIMO_Y = 668265263;
const PRIMO_SEMILLA = 1274126177;
const DIVISOR_HASH = 4294967296;
const RADIO_MANCHA_MIN = 0.03;
const RADIO_MANCHA_VAR = 0.1;
const LARGO_ROCE_MIN = 0.02;
const LARGO_ROCE_VAR = 0.06;
const LARGO_RAYON_MIN = 0.03;
const LARGO_RAYON_VAR = 0.15;
const MANCHAS_POR_INTENSIDAD = 40;

const cache = new Map<string, Texture>();

/** Generador pseudoaleatorio mulberry32: misma semilla, misma secuencia. */
export function generadorAleatorio(semilla: number): () => number {
  let estado = semilla >>> 0;
  return function siguiente(): number {
    estado = (estado + 0x6d2b79f5) >>> 0;
    let t = estado;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / DIVISOR_HASH;
  };
}

/** Crea un canvas del tamaño dado y su contexto 2D. */
export function crearCanvas(ancho: number, alto: number): Lienzo {
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) throw new Error("texturas-proc: no se pudo crear el contexto 2D");
  return { canvas, ctx };
}

/** Hash entero de una celda del retículo, devuelto en [0,1). */
function hashCelda(x: number, y: number, semilla: number): number {
  let h = Math.imul(x, PRIMO_X) + Math.imul(y, PRIMO_Y) + Math.imul(semilla, PRIMO_SEMILLA);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / DIVISOR_HASH;
}

function suavizar(t: number): number {
  return t * t * (3 - 2 * t);
}

/** Ruido de valor con interpolación suave; el retículo se envuelve cada `periodo` celdas. */
function ruidoValor(x: number, y: number, periodo: number, semilla: number): number {
  const x0 = Math.floor(x);
  const y0 = Math.floor(y);
  const fx = suavizar(x - x0);
  const fy = suavizar(y - y0);
  const ax = ((x0 % periodo) + periodo) % periodo;
  const ay = ((y0 % periodo) + periodo) % periodo;
  const bx = (ax + 1) % periodo;
  const by = (ay + 1) % periodo;
  const arriba = hashCelda(ax, ay, semilla) * (1 - fx) + hashCelda(bx, ay, semilla) * fx;
  const abajo = hashCelda(ax, by, semilla) * (1 - fx) + hashCelda(bx, by, semilla) * fx;
  return arriba * (1 - fy) + abajo * fy;
}

/** Canvas gris con ruido fbm normalizado a 0..255; repite sin costuras en ambos ejes. */
export function crearAltura(ancho: number, alto: number, semilla: number, opciones: OpcionesAltura = {}): HTMLCanvasElement {
  const octavas = opciones.octavas ?? OCTAVAS_POR_DEFECTO;
  const escala = opciones.escala ?? ESCALA_POR_DEFECTO;
  const persistencia = opciones.persistencia ?? PERSISTENCIA_POR_DEFECTO;
  const { canvas, ctx } = crearCanvas(ancho, alto);
  const imagen = ctx.createImageData(ancho, alto);
  const datos = imagen.data;
  for (let y = 0; y < alto; y++) {
    for (let x = 0; x < ancho; x++) {
      let suma = 0;
      let peso = 1;
      let total = 0;
      let periodo = escala;
      for (let o = 0; o < octavas; o++) {
        suma += peso * ruidoValor((x / ancho) * periodo, (y / alto) * periodo, periodo, semilla + o);
        total += peso;
        peso *= persistencia;
        periodo *= 2;
      }
      const valor = Math.round((suma / total) * MAXIMO_BYTE);
      const i = (y * ancho + x) * CANALES;
      datos[i] = valor;
      datos[i + 1] = valor;
      datos[i + 2] = valor;
      datos[i + 3] = MAXIMO_BYTE;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Normal map desde un mapa de altura con filtro Sobel; los bordes se envuelven para que repita. */
export function normalDesdeAltura(altura: HTMLCanvasElement, fuerza: number = FUERZA_NORMAL_POR_DEFECTO): HTMLCanvasElement {
  const ancho = altura.width;
  const alto = altura.height;
  const origen = altura.getContext("2d");
  if (!origen) throw new Error("texturas-proc: la altura no tiene contexto 2D");
  const lectura = origen.getImageData(0, 0, ancho, alto).data;
  const { canvas, ctx } = crearCanvas(ancho, alto);
  const imagen = ctx.createImageData(ancho, alto);
  const salida = imagen.data;
  for (let y = 0; y < alto; y++) {
    const arriba = ((y + alto - 1) % alto) * ancho;
    const centro = y * ancho;
    const abajo = ((y + 1) % alto) * ancho;
    for (let x = 0; x < ancho; x++) {
      const izq = (x + ancho - 1) % ancho;
      const der = (x + 1) % ancho;
      // Solo se lee el canal rojo: la altura es gris.
      const a = lectura[(arriba + izq) * CANALES];
      const b = lectura[(arriba + x) * CANALES];
      const c = lectura[(arriba + der) * CANALES];
      const d = lectura[(centro + izq) * CANALES];
      const f = lectura[(centro + der) * CANALES];
      const g = lectura[(abajo + izq) * CANALES];
      const h = lectura[(abajo + x) * CANALES];
      const k = lectura[(abajo + der) * CANALES];
      const dx = (c + 2 * f + k - (a + 2 * d + g)) / MAXIMO_BYTE;
      const dy = (g + 2 * h + k - (a + 2 * b + c)) / MAXIMO_BYTE;
      const nx = -dx * fuerza;
      const ny = -dy * fuerza;
      const inversa = 1 / Math.sqrt(nx * nx + ny * ny + 1);
      const i = (centro + x) * CANALES;
      salida[i] = Math.round(MEDIO_BYTE + nx * inversa * MEDIO_BYTE);
      salida[i + 1] = Math.round(MEDIO_BYTE + ny * inversa * MEDIO_BYTE);
      salida[i + 2] = Math.round(MEDIO_BYTE + inversa * MEDIO_BYTE);
      salida[i + 3] = MAXIMO_BYTE;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Canvas gris de rugosidad: `base` ± `variacion` (0..1) con fbm, recortado a RUGOSIDAD_MINIMA. */
export function ruidoRugosidad(ancho: number, alto: number, semilla: number, base: number, variacion: number): HTMLCanvasElement {
  const altura = crearAltura(ancho, alto, semilla);
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("texturas-proc: la altura no tiene contexto 2D");
  const imagen = ctx.getImageData(0, 0, ancho, alto);
  const datos = imagen.data;
  for (let i = 0; i < datos.length; i += CANALES) {
    const ruido = datos[i] / MAXIMO_BYTE - 0.5;
    const rugosidad = Math.min(1, Math.max(RUGOSIDAD_MINIMA, base + ruido * 2 * variacion));
    const valor = Math.round(rugosidad * MAXIMO_BYTE);
    datos[i] = valor;
    datos[i + 1] = valor;
    datos[i + 2] = valor;
  }
  ctx.putImageData(imagen, 0, 0);
  return altura;
}

/** Trazos cortos y claros pegados a los cuatro cantos del lienzo, como pintura desgastada. */
export function aplicarRoces(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  semilla: number,
  cantidad: number,
  color: string,
): void {
  const azar = generadorAleatorio(semilla);
  const margen = Math.min(ancho, alto) * 0.02;
  ctx.save();
  ctx.strokeStyle = color;
  for (let i = 0; i < cantidad; i++) {
    const horizontal = azar() < 0.5;
    const alFinal = azar() < 0.5;
    const largo = (LARGO_ROCE_MIN + azar() * LARGO_ROCE_VAR) * (horizontal ? ancho : alto);
    const inicio = azar() * ((horizontal ? ancho : alto) - largo);
    const desvio = azar() * margen;
    const fijo = alFinal ? (horizontal ? alto : ancho) - desvio : desvio;
    ctx.globalAlpha = 0.25 + azar() * 0.5;
    ctx.lineWidth = 1 + azar() * 2;
    ctx.beginPath();
    if (horizontal) {
      ctx.moveTo(inicio, fijo);
      ctx.lineTo(inicio + largo, fijo);
    } else {
      ctx.moveTo(fijo, inicio);
      ctx.lineTo(fijo, inicio + largo);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/**
 * Manchas oscuras y difusas. `intensidad` (0..1) regula cuántas y lo opacas que son;
 * `cargaAbajo` (0..1) reparte la mugre hacia la parte inferior (0 = uniforme).
 */
export function aplicarSuciedad(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  semilla: number,
  intensidad: number,
  cargaAbajo: number,
): void {
  const azar = generadorAleatorio(semilla);
  const cantidad = Math.round(intensidad * MANCHAS_POR_INTENSIDAD);
  ctx.save();
  for (let i = 0; i < cantidad; i++) {
    const sesgo = Math.pow(azar(), 1 + cargaAbajo * 3);
    const x = azar() * ancho;
    const y = alto * (cargaAbajo > 0 ? 1 - sesgo : azar());
    const radio = (RADIO_MANCHA_MIN + azar() * RADIO_MANCHA_VAR) * Math.min(ancho, alto);
    const mancha = ctx.createRadialGradient(x, y, 0, x, y, radio);
    const opacidad = (0.1 + azar() * 0.25) * intensidad;
    mancha.addColorStop(0, `rgba(10,8,6,${opacidad.toFixed(3)})`);
    mancha.addColorStop(1, "rgba(10,8,6,0)");
    ctx.fillStyle = mancha;
    ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
  }
  ctx.restore();
}

/** Rayones finos y semitransparentes en direcciones al azar. */
export function aplicarRayones(
  ctx: CanvasRenderingContext2D,
  ancho: number,
  alto: number,
  semilla: number,
  cantidad: number,
  color: string,
): void {
  const azar = generadorAleatorio(semilla);
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < cantidad; i++) {
    const x = azar() * ancho;
    const y = azar() * alto;
    const angulo = azar() * Math.PI * 2;
    const largo = (LARGO_RAYON_MIN + azar() * LARGO_RAYON_VAR) * Math.min(ancho, alto);
    ctx.globalAlpha = 0.1 + azar() * 0.3;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(angulo) * largo, y + Math.sin(angulo) * largo);
    ctx.stroke();
  }
  ctx.restore();
}

/** Textura cacheada por clave. `fabricar` solo se ejecuta la primera vez que se pide esa clave. */
export function texturaProc(clave: string, tipo: TipoTexturaProc, fabricar: () => HTMLCanvasElement): Texture {
  const guardada = cache.get(clave);
  if (guardada) return guardada;
  const textura = new CanvasTexture(fabricar());
  textura.colorSpace = tipo === "color" ? SRGBColorSpace : NoColorSpace;
  textura.wrapS = RepeatWrapping;
  textura.wrapT = RepeatWrapping;
  textura.anisotropy = ANISOTROPIA;
  cache.set(clave, textura);
  return textura;
}

/** Libera todas las texturas de la caché. Las que se pidan después se vuelven a generar. */
export function liberarTexturasProc(): void {
  cache.forEach(function liberar(textura) {
    textura.dispose();
  });
  cache.clear();
}
