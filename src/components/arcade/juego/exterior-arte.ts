// Texturas procedurales del exterior de la tienda: superficies repetidas (ladrillo, piedra, acera, asfalto, toldo)
// y dibujos sueltos (panel del rótulo, vinilos, carteles, halo y cielo). Las superficies se cachean con texturaProc;
// los dibujos con texto reciben la familia de la fuente para poder repintarse cuando se haya cargado.
import type { Texture } from "three";
import { aplicarRayones, aplicarSuciedad, crearAltura, crearCanvas, generadorAleatorio, normalDesdeAltura, texturaProc } from "./texturas-proc";
import {
  ARTE_CARTELES,
  ATLAS_CARTELES,
  ATLAS_VINILOS,
  CIELO,
  CORAZON_PIXELIA,
  HORARIO,
  MANCHAS,
  PANEL,
  PAPEL,
  RAYO_ZEPTO,
  RUGOSIDAD_MINIMA,
  SEMILLAS,
  SUPERFICIES,
  TEXTURA,
  TINTAS,
  FUENTE_TEXTO,
} from "./exterior-constantes";
import type { LineaCartel } from "./exterior-constantes";
import type { Celda } from "./sala-constantes";

/** Capas de una superficie: color, altura (para el normal) y rugosidad. */
interface Capas {
  color: HTMLCanvasElement;
  altura: HTMLCanvasElement;
  rugosidad: HTMLCanvasElement;
}

interface CapasAsfalto extends Capas {
  charcos: HTMLCanvasElement;
}

export interface ConjuntoPBR {
  color: Texture;
  normal: Texture;
  rough: Texture;
}

export interface ConjuntoAsfalto extends ConjuntoPBR {
  /** Máscara de charcos: la usa el barniz (clearcoat) para reflejar solo donde hay agua. */
  charcos: Texture;
}

const CANALES = 4;
const MAXIMO_BYTE = 255;
const MEDIO_BYTE = 128;
const DOS_PI = Math.PI * 2;
const JUNTA_MINIMA = 2;
const NIVEL_JUNTA = 40;
const NIVEL_PIEZA = 200;
const VARIACION_NIVEL = 30;
const BISEL_OSCURO = 0.78;
const BISEL_RELATIVO = 0.6;
const BRILLO_PIEZA_MIN = 0.8;
const BRILLO_PIEZA_VAR = 0.4;
const PESO_BLOQUE_MIN = 0.6;
const PESO_BLOQUE_VAR = 0.8;
const SESGO_SUCIEDAD = 0.5;
const GRIS_GRANO_MIN = 120;
const GRIS_GRANO_VAR = 100;
const COLOR_GRIETA = "rgb(25,16,12)";
const COLOR_GRIETA_ASFALTO = "rgb(8,8,10)";
const COLOR_CHICLE = "rgba(70,55,60,0.8)";
const PX_TEXTO_MINIMO = 8;

// ---------------------------------------------------------------------------
// Utilidades comunes
// ---------------------------------------------------------------------------

function gris(valor: number): string {
  const v = Math.round(Math.min(MAXIMO_BYTE, Math.max(0, valor)));
  return `rgb(${v},${v},${v})`;
}

/** Multiplica un color "#rrggbb" por un factor y lo devuelve como cadena rgb(). */
function escalarHex(hex: string, factor: number): string {
  const entero = parseInt(hex.slice(1), 16);
  const r = Math.min(MAXIMO_BYTE, Math.round(((entero >> 16) & MAXIMO_BYTE) * factor));
  const g = Math.min(MAXIMO_BYTE, Math.round(((entero >> 8) & MAXIMO_BYTE) * factor));
  const b = Math.min(MAXIMO_BYTE, Math.round((entero & MAXIMO_BYTE) * factor));
  return `rgb(${r},${g},${b})`;
}

function suavizado(minimo: number, maximo: number, x: number): number {
  const t = Math.min(1, Math.max(0, (x - minimo) / (maximo - minimo)));
  return t * t * (3 - 2 * t);
}

/** Calcula el valor la primera vez que se pide y lo guarda. */
function perezoso<T>(fabricar: () => T): () => T {
  let valor: T | null = null;
  return function obtener(): T {
    if (valor === null) valor = fabricar();
    return valor;
  };
}

function contextoDe(canvas: HTMLCanvasElement): CanvasRenderingContext2D {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("exterior-arte: el lienzo no tiene contexto 2D");
  return ctx;
}

/** Ruido fbm que repite, generado a TEXTURA.ladoRuido y escalado al lado de la textura (más barato que a pleno tamaño). */
function ruidoDetalle(semilla: number, escala: number): Uint8ClampedArray {
  const lado = TEXTURA.lado;
  const base = crearAltura(TEXTURA.ladoRuido, TEXTURA.ladoRuido, semilla, { octavas: 4, escala });
  if (TEXTURA.ladoRuido === lado) return contextoDe(base).getImageData(0, 0, lado, lado).data;
  const { ctx } = crearCanvas(lado, lado);
  ctx.imageSmoothingEnabled = true;
  ctx.drawImage(base, 0, 0, lado, lado);
  return ctx.getImageData(0, 0, lado, lado).data;
}

/** Multiplica el color por el ruido: ±`amplitud` de luminosidad. */
function modularColor(ctx: CanvasRenderingContext2D, ruido: Uint8ClampedArray, amplitud: number): void {
  const lado = TEXTURA.lado;
  const imagen = ctx.getImageData(0, 0, lado, lado);
  const d = imagen.data;
  for (let i = 0; i < d.length; i += CANALES) {
    const factor = 1 + (ruido[i] / MAXIMO_BYTE - 0.5) * 2 * amplitud;
    d[i] *= factor;
    d[i + 1] *= factor;
    d[i + 2] *= factor;
  }
  ctx.putImageData(imagen, 0, 0);
}

/** Suma el ruido (centrado) al mapa de altura gris. */
function sumarRelieve(ctx: CanvasRenderingContext2D, ruido: Uint8ClampedArray, amplitud: number): void {
  const lado = TEXTURA.lado;
  const imagen = ctx.getImageData(0, 0, lado, lado);
  const d = imagen.data;
  for (let i = 0; i < d.length; i += CANALES) {
    const valor = d[i] + (ruido[i] - MEDIO_BYTE) * amplitud;
    d[i] = valor;
    d[i + 1] = valor;
    d[i + 2] = valor;
  }
  ctx.putImageData(imagen, 0, 0);
}

/** Rugosidad `base` ± `variacion` según el ruido, nunca por debajo de RUGOSIDAD_MINIMA. */
function lienzoRugosidad(ruido: Uint8ClampedArray, base: number, variacion: number): HTMLCanvasElement {
  const lado = TEXTURA.lado;
  const { canvas, ctx } = crearCanvas(lado, lado);
  const imagen = ctx.createImageData(lado, lado);
  const d = imagen.data;
  for (let i = 0; i < d.length; i += CANALES) {
    const rugosidad = Math.min(1, Math.max(RUGOSIDAD_MINIMA, base + (ruido[i] / MAXIMO_BYTE - 0.5) * 2 * variacion));
    const valor = Math.round(rugosidad * MAXIMO_BYTE);
    d[i] = valor;
    d[i + 1] = valor;
    d[i + 2] = valor;
    d[i + 3] = MAXIMO_BYTE;
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Registra las tres texturas de una superficie en la caché; las capas se fabrican una sola vez. */
function conjuntoPBR(clave: string, fuerzaNormal: number, obtener: () => Capas): ConjuntoPBR {
  function color(): HTMLCanvasElement {
    return obtener().color;
  }
  function normal(): HTMLCanvasElement {
    return normalDesdeAltura(obtener().altura, fuerzaNormal);
  }
  function rugosidad(): HTMLCanvasElement {
    return obtener().rugosidad;
  }
  return {
    color: texturaProc(`${clave}-color`, "color", color),
    normal: texturaProc(`${clave}-normal`, "normal", normal),
    rough: texturaProc(`${clave}-rough`, "rough", rugosidad),
  };
}

/** Escribe un texto centrado reduciendo el cuerpo hasta que cabe en `anchoMax`. */
export function escribirCentrado(
  ctx: CanvasRenderingContext2D,
  cadena: string,
  familia: string,
  color: string,
  x: number,
  y: number,
  anchoMax: number,
  pxMax: number,
  peso: string = "",
): void {
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  let px = pxMax;
  ctx.font = `${peso} ${px}px ${familia}`;
  while (px > PX_TEXTO_MINIMO && ctx.measureText(cadena).width > anchoMax) {
    px -= 2;
    ctx.font = `${peso} ${px}px ${familia}`;
  }
  ctx.fillStyle = color;
  ctx.fillText(cadena, x, y);
}

// ---------------------------------------------------------------------------
// Mampostería: ladrillo, piedra y losas
// ---------------------------------------------------------------------------

type Aparejo = "ladrillo" | "bloque" | "losa";

interface Pieza {
  x: number;
  w: number;
  y: number;
  h: number;
  color: number;
  variacion: number;
}

interface ParametrosMamposteria {
  aparejo: Aparejo;
  filas: number;
  columnas: number;
  juntaRelativa: number;
  mortero: string;
  colores: readonly string[];
  /** Fracción de piezas que usan el último color de la lista (0 = ninguna). */
  fraccionEspecial: number;
  semilla: number;
  escalaRuido: number;
  ruidoColor: number;
  relieveRuido: number;
  suciedad: number;
  trazos: number;
  rugosidad: number;
  variacionRugosidad: number;
}

/** Posición y ancho de las piezas de una fila; `x` queda dentro de la textura y la pieza puede salirse por la derecha. */
function columnasDeFila(aparejo: Aparejo, fila: number, columnas: number, azar: () => number): { x: number; w: number }[] {
  const lado = TEXTURA.lado;
  const res: { x: number; w: number }[] = [];
  if (aparejo === "bloque") {
    const pesos: number[] = [];
    let total = 0;
    for (let i = 0; i < columnas; i++) {
      const peso = PESO_BLOQUE_MIN + azar() * PESO_BLOQUE_VAR;
      pesos.push(peso);
      total += peso;
    }
    const desfase = azar() * lado;
    let acumulado = 0;
    for (let i = 0; i < columnas; i++) {
      const inicio = Math.round(desfase + (acumulado / total) * lado);
      acumulado += pesos[i];
      const fin = Math.round(desfase + (acumulado / total) * lado);
      res.push({ x: inicio % lado, w: fin - inicio });
    }
    return res;
  }
  const ancho = lado / columnas;
  const desfase = aparejo === "ladrillo" && fila % 2 === 1 ? ancho / 2 : 0;
  for (let c = 0; c < columnas; c++) {
    res.push({ x: Math.round(c * ancho + desfase) % lado, w: Math.round(ancho) });
  }
  return res;
}

function elegirColor(azar: () => number, cantidad: number, fraccionEspecial: number): number {
  if (fraccionEspecial > 0) {
    if (azar() < fraccionEspecial) return cantidad - 1;
    return Math.floor(azar() * (cantidad - 1));
  }
  return Math.floor(azar() * cantidad);
}

function disponerPiezas(p: ParametrosMamposteria, azar: () => number): Pieza[] {
  const lado = TEXTURA.lado;
  const piezas: Pieza[] = [];
  for (let fila = 0; fila < p.filas; fila++) {
    const y = Math.round((fila * lado) / p.filas);
    const h = Math.round(((fila + 1) * lado) / p.filas) - y;
    const celdas = columnasDeFila(p.aparejo, fila, p.columnas, azar);
    for (let c = 0; c < celdas.length; c++) {
      piezas.push({ x: celdas[c].x, w: celdas[c].w, y, h, color: elegirColor(azar, p.colores.length, p.fraccionEspecial), variacion: azar() });
    }
  }
  return piezas;
}

/** Dibuja las piezas (y su copia al otro lado cuando se salen) en modo color o en modo altura con borde biselado. */
function pintarPiezas(ctx: CanvasRenderingContext2D, piezas: Pieza[], junta: number, colores: readonly string[], modo: "color" | "altura"): void {
  const lado = TEXTURA.lado;
  const bisel = Math.max(1, Math.round(junta * BISEL_RELATIVO));
  for (let i = 0; i < piezas.length; i++) {
    const p = piezas[i];
    for (let desvio = -lado; desvio <= lado; desvio += lado) {
      const x = p.x + desvio + junta / 2;
      if (x + p.w < 0 || x > lado) continue;
      const y = p.y + junta / 2;
      const w = p.w - junta;
      const h = p.h - junta;
      if (modo === "color") {
        ctx.fillStyle = escalarHex(colores[p.color], BRILLO_PIEZA_MIN + p.variacion * BRILLO_PIEZA_VAR);
        ctx.fillRect(x, y, w, h);
      } else {
        const nivel = NIVEL_PIEZA + p.variacion * VARIACION_NIVEL;
        ctx.fillStyle = gris(nivel * BISEL_OSCURO);
        ctx.fillRect(x, y, w, h);
        ctx.fillStyle = gris(nivel);
        ctx.fillRect(x + bisel, y + bisel, w - 2 * bisel, h - 2 * bisel);
      }
    }
  }
}

function capasMamposteria(p: ParametrosMamposteria, colorTrazos: string): Capas {
  const lado = TEXTURA.lado;
  const azar = generadorAleatorio(p.semilla);
  const junta = Math.max(JUNTA_MINIMA, Math.round(lado * p.juntaRelativa));
  const piezas = disponerPiezas(p, azar);
  const ruido = ruidoDetalle(p.semilla + 1, p.escalaRuido);

  const color = crearCanvas(lado, lado);
  color.ctx.fillStyle = p.mortero;
  color.ctx.fillRect(0, 0, lado, lado);
  pintarPiezas(color.ctx, piezas, junta, p.colores, "color");
  modularColor(color.ctx, ruido, p.ruidoColor);
  aplicarSuciedad(color.ctx, lado, lado, p.semilla + 2, p.suciedad, SESGO_SUCIEDAD);
  aplicarRayones(color.ctx, lado, lado, p.semilla + 3, p.trazos, colorTrazos);

  const altura = crearCanvas(lado, lado);
  altura.ctx.fillStyle = gris(NIVEL_JUNTA);
  altura.ctx.fillRect(0, 0, lado, lado);
  pintarPiezas(altura.ctx, piezas, junta, p.colores, "altura");
  sumarRelieve(altura.ctx, ruido, p.relieveRuido);

  return { color: color.canvas, altura: altura.canvas, rugosidad: lienzoRugosidad(ruido, p.rugosidad, p.variacionRugosidad) };
}

function capasLadrillo(): Capas {
  const c = SUPERFICIES.ladrillo;
  return capasMamposteria(
    {
      aparejo: "ladrillo",
      filas: c.filas,
      columnas: c.columnas,
      juntaRelativa: c.juntaRelativa,
      mortero: c.mortero,
      colores: c.colores,
      fraccionEspecial: c.fraccionQuemados,
      semilla: SEMILLAS.ladrillo,
      escalaRuido: c.escalaRuido,
      ruidoColor: c.ruidoColor,
      relieveRuido: c.relieveRuido,
      suciedad: c.suciedad,
      trazos: c.grietas,
      rugosidad: c.rugosidad,
      variacionRugosidad: c.variacionRugosidad,
    },
    COLOR_GRIETA,
  );
}

function capasPiedra(): Capas {
  const c = SUPERFICIES.piedra;
  return capasMamposteria(
    {
      aparejo: "bloque",
      filas: c.filas,
      columnas: c.bloquesPorFila,
      juntaRelativa: c.juntaRelativa,
      mortero: c.mortero,
      colores: c.colores,
      fraccionEspecial: 0,
      semilla: SEMILLAS.piedra,
      escalaRuido: c.escalaRuido,
      ruidoColor: c.ruidoColor,
      relieveRuido: c.relieveRuido,
      suciedad: c.suciedad,
      trazos: c.vetas,
      rugosidad: c.rugosidad,
      variacionRugosidad: c.variacionRugosidad,
    },
    COLOR_GRIETA,
  );
}

/** Losas de acera con grietas, mugre y chicles pegados. */
function capasAcera(): Capas {
  const c = SUPERFICIES.acera;
  const capas = capasMamposteria(
    {
      aparejo: "losa",
      filas: c.losasPorLado,
      columnas: c.losasPorLado,
      juntaRelativa: c.juntaRelativa,
      mortero: c.mortero,
      colores: c.colores,
      fraccionEspecial: 0,
      semilla: SEMILLAS.acera,
      escalaRuido: c.escalaRuido,
      ruidoColor: c.ruidoColor,
      relieveRuido: c.relieveRuido,
      suciedad: c.suciedad,
      trazos: c.grietas,
      rugosidad: c.rugosidad,
      variacionRugosidad: c.variacionRugosidad,
    },
    COLOR_GRIETA,
  );
  const lado = TEXTURA.lado;
  const azar = generadorAleatorio(SEMILLAS.acera + 4);
  const ctx = contextoDe(capas.color);
  ctx.fillStyle = COLOR_CHICLE;
  for (let i = 0; i < c.chicles; i++) {
    ctx.beginPath();
    ctx.ellipse(azar() * lado, azar() * lado, lado * (0.004 + azar() * 0.004), lado * (0.003 + azar() * 0.003), azar() * Math.PI, 0, DOS_PI);
    ctx.fill();
  }
  return capas;
}

export function texturasLadrillo(): ConjuntoPBR {
  return conjuntoPBR("ext-ladrillo", SUPERFICIES.ladrillo.fuerzaNormal, perezoso(capasLadrillo));
}

export function texturasPiedra(): ConjuntoPBR {
  return conjuntoPBR("ext-piedra", SUPERFICIES.piedra.fuerzaNormal, perezoso(capasPiedra));
}

export function texturasAcera(): ConjuntoPBR {
  return conjuntoPBR("ext-acera", SUPERFICIES.acera.fuerzaNormal, perezoso(capasAcera));
}

// ---------------------------------------------------------------------------
// Asfalto mojado con charcos
// ---------------------------------------------------------------------------

/** Máscara de charcos (0..1) sacada de un ruido de baja frecuencia. */
function mascaraCharcos(): Float32Array {
  const c = SUPERFICIES.asfalto;
  const ruido = ruidoDetalle(SEMILLAS.asfalto + 5, c.escalaCharcos);
  const mascara = new Float32Array(TEXTURA.lado * TEXTURA.lado);
  for (let i = 0; i < mascara.length; i++) {
    const n = ruido[i * CANALES] / MAXIMO_BYTE;
    mascara[i] = 1 - suavizado(c.umbralCharco - c.suavizadoCharco, c.umbralCharco + c.suavizadoCharco, n);
  }
  return mascara;
}

/** Grano, huellas de neumático, parches, grietas y la línea discontinua del centro. */
function pintarAsfalto(ctx: CanvasRenderingContext2D, ruido: Uint8ClampedArray, mascara: Float32Array): void {
  const c = SUPERFICIES.asfalto;
  const lado = TEXTURA.lado;
  const azar = generadorAleatorio(SEMILLAS.asfalto + 1);
  ctx.fillStyle = c.base;
  ctx.fillRect(0, 0, lado, lado);
  const granos = Math.round(((lado * lado) / 1000) * c.granosPorMilPixeles);
  for (let i = 0; i < granos; i++) {
    ctx.globalAlpha = 0.2 + azar() * 0.4;
    ctx.fillStyle = gris(GRIS_GRANO_MIN + azar() * GRIS_GRANO_VAR);
    ctx.fillRect(azar() * lado, azar() * lado, 1 + (azar() < 0.2 ? 1 : 0), 1);
  }
  ctx.globalAlpha = 1;
  const media = lado * 0.05;
  const huellas = [0.3, 0.7];
  for (let i = 0; i < huellas.length; i++) {
    const y = lado * huellas[i];
    const degradado = ctx.createLinearGradient(0, y - media, 0, y + media);
    degradado.addColorStop(0, "rgba(0,0,0,0)");
    degradado.addColorStop(0.5, `rgba(0,0,0,${c.huellas})`);
    degradado.addColorStop(1, "rgba(0,0,0,0)");
    ctx.fillStyle = degradado;
    ctx.fillRect(0, y - media, lado, media * 2);
  }
  ctx.fillStyle = "rgba(10,10,12,0.35)";
  for (let i = 0; i < c.parches; i++) {
    ctx.fillRect(azar() * lado * 0.7, azar() * lado * 0.8, lado * (0.15 + azar() * 0.2), lado * (0.08 + azar() * 0.1));
  }
  ctx.globalAlpha = c.marca.opacidad;
  ctx.fillStyle = c.marca.color;
  ctx.fillRect(c.marca.inicio * lado, lado * 0.5 - (c.marca.grosor * lado) / 2, c.marca.largo * lado, c.marca.grosor * lado);
  ctx.globalAlpha = 1;
  modularColor(ctx, ruido, c.ruidoColor);
  aplicarRayones(ctx, lado, lado, SEMILLAS.asfalto + 2, c.grietas, COLOR_GRIETA_ASFALTO);
  // El agua oscurece el asfalto
  const imagen = ctx.getImageData(0, 0, lado, lado);
  const d = imagen.data;
  for (let i = 0; i < mascara.length; i++) {
    const factor = 1 - c.oscurecerCharco * mascara[i];
    d[i * CANALES] *= factor;
    d[i * CANALES + 1] *= factor;
    d[i * CANALES + 2] *= factor;
  }
  ctx.putImageData(imagen, 0, 0);
}

function capasAsfalto(): CapasAsfalto {
  const c = SUPERFICIES.asfalto;
  const lado = TEXTURA.lado;
  const ruido = ruidoDetalle(SEMILLAS.asfalto, c.escalaRuido);
  const mascara = mascaraCharcos();

  const color = crearCanvas(lado, lado);
  pintarAsfalto(color.ctx, ruido, mascara);

  // Sin relieve dentro de los charcos: el agua queda plana
  const altura = crearCanvas(lado, lado);
  const alturaImagen = altura.ctx.createImageData(lado, lado);
  const rugosidad = crearCanvas(lado, lado);
  const rugosidadImagen = rugosidad.ctx.createImageData(lado, lado);
  const charcos = crearCanvas(lado, lado);
  const charcosImagen = charcos.ctx.createImageData(lado, lado);
  for (let i = 0; i < mascara.length; i++) {
    const k = i * CANALES;
    const n = ruido[k] / MAXIMO_BYTE;
    const m = mascara[i];
    const relieve = Math.round(MEDIO_BYTE + (ruido[k] - MEDIO_BYTE) * c.relieveRuido * (1 - m));
    const seca = c.rugosidadSeca + (n - 0.5) * 2 * c.variacionRugosidad;
    const rugosa = Math.round(Math.max(RUGOSIDAD_MINIMA, seca * (1 - m) + c.rugosidadCharco * m) * MAXIMO_BYTE);
    const barniz = Math.round((c.barnizSeco + (1 - c.barnizSeco) * m) * MAXIMO_BYTE);
    alturaImagen.data[k] = relieve;
    alturaImagen.data[k + 1] = relieve;
    alturaImagen.data[k + 2] = relieve;
    alturaImagen.data[k + 3] = MAXIMO_BYTE;
    rugosidadImagen.data[k] = rugosa;
    rugosidadImagen.data[k + 1] = rugosa;
    rugosidadImagen.data[k + 2] = rugosa;
    rugosidadImagen.data[k + 3] = MAXIMO_BYTE;
    charcosImagen.data[k] = barniz;
    charcosImagen.data[k + 1] = barniz;
    charcosImagen.data[k + 2] = barniz;
    charcosImagen.data[k + 3] = MAXIMO_BYTE;
  }
  altura.ctx.putImageData(alturaImagen, 0, 0);
  rugosidad.ctx.putImageData(rugosidadImagen, 0, 0);
  charcos.ctx.putImageData(charcosImagen, 0, 0);
  return { color: color.canvas, altura: altura.canvas, rugosidad: rugosidad.canvas, charcos: charcos.canvas };
}

export function texturasAsfalto(): ConjuntoAsfalto {
  const obtener = perezoso(capasAsfalto);
  function charcos(): HTMLCanvasElement {
    return obtener().charcos;
  }
  return { ...conjuntoPBR("ext-asfalto", SUPERFICIES.asfalto.fuerzaNormal, obtener), charcos: texturaProc("ext-asfalto-charcos", "rough", charcos) };
}

// ---------------------------------------------------------------------------
// Lona del toldo
// ---------------------------------------------------------------------------

/** Franjas de dos colores con trama de hilos: cada tesela cubre dos franjas. */
function capasToldo(): Capas {
  const c = SUPERFICIES.toldo;
  const lado = TEXTURA.lado;
  const ruido = ruidoDetalle(SEMILLAS.toldo, c.escalaRuido);
  const color = crearCanvas(lado, lado);
  color.ctx.fillStyle = c.colorA;
  color.ctx.fillRect(0, 0, lado / 2, lado);
  color.ctx.fillStyle = c.colorB;
  color.ctx.fillRect(lado / 2, 0, lado / 2, lado);
  modularColor(color.ctx, ruido, c.ruidoColor);
  aplicarSuciedad(color.ctx, lado, lado, SEMILLAS.toldo + 1, c.suciedad, SESGO_SUCIEDAD);

  // La trama (hilos que se cruzan) da el relieve y un leve cambio de luminosidad
  const altura = crearCanvas(lado, lado);
  const alturaImagen = altura.ctx.createImageData(lado, lado);
  for (let y = 0; y < lado; y++) {
    for (let x = 0; x < lado; x++) {
      const trama = Math.sin((x * DOS_PI) / c.pasoHilo) * Math.sin((y * DOS_PI) / c.pasoHilo);
      const k = (y * lado + x) * CANALES;
      const valor = Math.round(MEDIO_BYTE + trama * 40 + (ruido[k] - MEDIO_BYTE) * 0.2);
      alturaImagen.data[k] = valor;
      alturaImagen.data[k + 1] = valor;
      alturaImagen.data[k + 2] = valor;
      alturaImagen.data[k + 3] = MAXIMO_BYTE;
    }
  }
  altura.ctx.putImageData(alturaImagen, 0, 0);
  return { color: color.canvas, altura: altura.canvas, rugosidad: lienzoRugosidad(ruido, c.rugosidad, c.variacionRugosidad) };
}

export function texturasToldo(): ConjuntoPBR {
  return conjuntoPBR("ext-toldo", SUPERFICIES.toldo.fuerzaNormal, perezoso(capasToldo));
}

// ---------------------------------------------------------------------------
// Panel del rótulo
// ---------------------------------------------------------------------------

function fabricarPanel(): HTMLCanvasElement {
  const { ancho, alto } = PANEL;
  const { canvas, ctx } = crearCanvas(ancho, alto);
  const fondo = ctx.createLinearGradient(0, 0, 0, alto);
  fondo.addColorStop(0, PANEL.fondoArriba);
  fondo.addColorStop(1, PANEL.fondoAbajo);
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.lineWidth = 5;
  ctx.strokeStyle = PANEL.marcoClaro;
  ctx.strokeRect(14, 14, ancho - 28, alto - 28);
  ctx.lineWidth = 2;
  ctx.strokeStyle = PANEL.marcoOscuro;
  ctx.strokeRect(26, 26, ancho - 52, alto - 52);
  ctx.fillStyle = PANEL.remache;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath();
    ctx.arc(i % 2 === 0 ? 44 : ancho - 44, i < 2 ? 44 : alto - 44, 6, 0, DOS_PI);
    ctx.fill();
  }
  aplicarSuciedad(ctx, ancho, alto, SEMILLAS.panel, PANEL.suciedad, SESGO_SUCIEDAD);
  aplicarRayones(ctx, ancho, alto, SEMILLAS.panel + 1, PANEL.rayones, PANEL.marcoClaro);
  return canvas;
}

export function texturaPanelRotulo(): Texture {
  return texturaProc("ext-panel-rotulo", "color", fabricarPanel);
}

// ---------------------------------------------------------------------------
// Halo cálido del neón
// ---------------------------------------------------------------------------

/** Mancha elíptica blanca que se funde hacia los bordes (se tiñe con el color del material). */
export function pintarHalo(ctx: CanvasRenderingContext2D, ancho: number, alto: number): void {
  ctx.clearRect(0, 0, ancho, alto);
  ctx.save();
  ctx.translate(ancho / 2, alto / 2);
  ctx.scale(1, alto / ancho);
  const degradado = ctx.createRadialGradient(0, 0, 0, 0, 0, ancho / 2);
  degradado.addColorStop(0, "rgba(255,255,255,1)");
  degradado.addColorStop(0.35, "rgba(255,255,255,0.45)");
  degradado.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = degradado;
  ctx.fillRect(-ancho / 2, -ancho / 2, ancho, ancho);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Vinilos de los cristales
// ---------------------------------------------------------------------------

/** Abre una celda del atlas: el origen pasa a su esquina y todo se recorta a su rectángulo. */
function abrirCelda(ctx: CanvasRenderingContext2D, c: Celda): void {
  ctx.save();
  ctx.translate(c.x, c.y);
  ctx.beginPath();
  ctx.rect(0, 0, c.w, c.h);
  ctx.clip();
}

function vinilHorario(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  const tinta = TINTAS.vinilo;
  ctx.strokeStyle = tinta;
  ctx.lineWidth = c.h * 0.025;
  ctx.strokeRect(c.w * 0.04, c.h * 0.05, c.w * 0.92, c.h * 0.9);
  escribirCentrado(ctx, "HORARIO", familia, tinta, c.w / 2, c.h * 0.17, c.w * 0.8, c.h * 0.2);
  ctx.fillStyle = tinta;
  ctx.font = `bold ${c.h * 0.095}px ${FUENTE_TEXTO}`;
  ctx.textBaseline = "middle";
  for (let i = 0; i < HORARIO.length; i++) {
    const y = c.h * (0.4 + i * 0.19);
    ctx.textAlign = "left";
    ctx.fillText(HORARIO[i][0], c.w * 0.1, y);
    ctx.textAlign = "right";
    ctx.fillText(HORARIO[i][1], c.w * 0.9, y);
    ctx.fillRect(c.w * 0.1, y + c.h * 0.08, c.w * 0.8, c.h * 0.008);
  }
}

/** Franja esmerilada translúcida con el texto recortado (se ve a través). */
function vinilBanda(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  ctx.fillStyle = TINTAS.banda;
  ctx.fillRect(0, 0, c.w, c.h);
  ctx.globalCompositeOperation = "destination-out";
  escribirCentrado(ctx, TINTAS.textoBanda, familia, "#000000", c.w / 2, c.h * 0.52, c.w * 0.94, c.h * 0.5);
  ctx.globalCompositeOperation = "source-over";
}

function vinilFichas(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  escribirCentrado(ctx, "FICHAS", familia, TINTAS.vinilo, c.w / 2, c.h * 0.4, c.w * 0.86, c.h * 0.6);
  escribirCentrado(ctx, "CAMBIO EN CAJA", FUENTE_TEXTO, TINTAS.vinilo, c.w / 2, c.h * 0.84, c.w * 0.7, c.h * 0.2, "bold");
}

/** Pegatina de dos líneas con marco. */
function vinilPegatina(ctx: CanvasRenderingContext2D, c: Celda, familia: string, arriba: string, abajo: string, tinta: string): void {
  ctx.strokeStyle = tinta;
  ctx.lineWidth = c.h * 0.04;
  ctx.strokeRect(c.w * 0.03, c.h * 0.06, c.w * 0.94, c.h * 0.88);
  escribirCentrado(ctx, arriba, familia, tinta, c.w / 2, c.h * 0.38, c.w * 0.86, c.h * 0.3);
  escribirCentrado(ctx, abajo, FUENTE_TEXTO, tinta, c.w / 2, c.h * 0.72, c.w * 0.86, c.h * 0.2, "bold");
}

function vinilOrbitron(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  const cx = c.w / 2;
  const cy = c.h * 0.42;
  const radio = c.w * 0.22;
  ctx.strokeStyle = TINTAS.orbitronAnillo;
  ctx.lineWidth = radio * 0.16;
  // Mitad trasera del anillo, planeta y mitad delantera
  ctx.beginPath();
  ctx.ellipse(cx, cy, radio * 1.7, radio * 0.45, -0.35, Math.PI, DOS_PI);
  ctx.stroke();
  ctx.fillStyle = TINTAS.orbitronPlaneta;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, DOS_PI);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(cx, cy, radio * 1.7, radio * 0.45, -0.35, 0, Math.PI);
  ctx.stroke();
  escribirCentrado(ctx, "ORBITRON", familia, TINTAS.vinilo, cx, c.h * 0.86, c.w * 0.92, c.h * 0.16);
}

function vinilZepto(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  ctx.fillStyle = TINTAS.zepto;
  ctx.beginPath();
  for (let i = 0; i < RAYO_ZEPTO.length; i++) {
    const x = c.w * RAYO_ZEPTO[i][0];
    const y = c.h * RAYO_ZEPTO[i][1] * 1.15;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
  escribirCentrado(ctx, "ZEPTO", familia, TINTAS.vinilo, c.w / 2, c.h * 0.86, c.w * 0.92, c.h * 0.2);
}

function vinilPixelia(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  const paso = c.w * 0.095;
  const x0 = (c.w - paso * CORAZON_PIXELIA[0].length) / 2;
  const y0 = c.h * 0.08;
  ctx.fillStyle = TINTAS.pixelia;
  for (let fila = 0; fila < CORAZON_PIXELIA.length; fila++) {
    for (let col = 0; col < CORAZON_PIXELIA[fila].length; col++) {
      if (CORAZON_PIXELIA[fila][col] === "1") ctx.fillRect(x0 + col * paso, y0 + fila * paso, paso - 2, paso - 2);
    }
  }
  escribirCentrado(ctx, "PIXELIA", familia, TINTAS.vinilo, c.w / 2, c.h * 0.86, c.w * 0.92, c.h * 0.17);
}

function vinilDragoon(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  const cx = c.w / 2;
  const cy = c.h * 0.4;
  const radio = c.w * 0.26;
  ctx.strokeStyle = TINTAS.dragoon;
  ctx.lineWidth = radio * 0.14;
  ctx.beginPath();
  for (let i = 0; i < 6; i++) {
    const angulo = (i * Math.PI) / 3 + Math.PI / 6;
    const x = cx + Math.cos(angulo) * radio;
    const y = cy + Math.sin(angulo) * radio;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.stroke();
  escribirCentrado(ctx, "D", familia, TINTAS.dragoon, cx, cy + radio * 0.06, radio * 1.1, radio * 1.3);
  escribirCentrado(ctx, "DRAGOON", familia, TINTAS.vinilo, cx, c.h * 0.86, c.w * 0.92, c.h * 0.16);
}

function vinilSalon(ctx: CanvasRenderingContext2D, c: Celda, familia: string): void {
  escribirCentrado(ctx, "SALÓN RECREATIVO", familia, TINTAS.vinilo, c.w / 2, c.h * 0.4, c.w * 0.94, c.h * 0.6);
  ctx.fillStyle = TINTAS.vinilo;
  ctx.fillRect(c.w * 0.08, c.h * 0.78, c.w * 0.84, c.h * 0.025);
  escribirCentrado(ctx, "DESDE 1983", FUENTE_TEXTO, TINTAS.vinilo, c.w / 2, c.h * 0.9, c.w * 0.5, c.h * 0.14, "bold");
}

export function pintarVinilos(ctx: CanvasRenderingContext2D, ancho: number, alto: number, familia: string): void {
  ctx.clearRect(0, 0, ancho, alto);
  const celdas = ATLAS_VINILOS.celdas;
  ctx.globalAlpha = TINTAS.opacidad;
  abrirCelda(ctx, celdas.horario);
  vinilHorario(ctx, celdas.horario, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.banda);
  vinilBanda(ctx, celdas.banda, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.fichas);
  vinilFichas(ctx, celdas.fichas, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.climatizado);
  vinilPegatina(ctx, celdas.climatizado, familia, "CLIMATIZADO", "AIRE ACONDICIONADO", TINTAS.vinilo);
  ctx.restore();
  abrirCelda(ctx, celdas.billetes);
  vinilPegatina(ctx, celdas.billetes, familia, "NO BILLETES", "SOLO FICHAS Y MONEDAS", TINTAS.billetes);
  ctx.restore();
  abrirCelda(ctx, celdas.orbitron);
  vinilOrbitron(ctx, celdas.orbitron, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.zepto);
  vinilZepto(ctx, celdas.zepto, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.pixelia);
  vinilPixelia(ctx, celdas.pixelia, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.dragoon);
  vinilDragoon(ctx, celdas.dragoon, familia);
  ctx.restore();
  abrirCelda(ctx, celdas.salon);
  vinilSalon(ctx, celdas.salon, familia);
  ctx.restore();
  ctx.globalAlpha = 1;
}

// ---------------------------------------------------------------------------
// Carteles pegados y manchas de la fachada
// ---------------------------------------------------------------------------

function adornoCartel(ctx: CanvasRenderingContext2D, c: Celda, adorno: "estrella" | "pantalla" | "retrato" | "franjas", color: string): void {
  ctx.fillStyle = color;
  ctx.strokeStyle = color;
  const cx = c.w / 2;
  if (adorno === "estrella") {
    const cy = c.h * 0.6;
    const radio = c.w * 0.3;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? radio : radio * 0.45;
      const angulo = (i * Math.PI) / 5 - Math.PI / 2;
      const x = cx + Math.cos(angulo) * r;
      const y = cy + Math.sin(angulo) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
  } else if (adorno === "pantalla") {
    ctx.lineWidth = c.w * 0.025;
    ctx.strokeRect(c.w * 0.16, c.h * 0.36, c.w * 0.68, c.h * 0.4);
    for (let i = 0; i < 5; i++) ctx.fillRect(c.w * 0.22, c.h * (0.42 + i * 0.06), c.w * (0.2 + (i % 3) * 0.14), c.h * 0.025);
  } else if (adorno === "retrato") {
    ctx.beginPath();
    ctx.arc(cx, c.h * 0.4, c.w * 0.2, 0, DOS_PI);
    ctx.fill();
    ctx.fillRect(cx - c.w * 0.3, c.h * 0.58, c.w * 0.6, c.h * 0.1);
  } else {
    ctx.lineWidth = c.w * 0.07;
    for (let i = 0; i < 4; i++) {
      ctx.beginPath();
      ctx.moveTo(-c.w * 0.1, c.h * (0.3 + i * 0.1));
      ctx.lineTo(c.w * 1.1, c.h * (0.1 + i * 0.1));
      ctx.stroke();
    }
  }
}

function escribirLineas(ctx: CanvasRenderingContext2D, c: Celda, familia: string, lineas: readonly LineaCartel[]): void {
  for (let i = 0; i < lineas.length; i++) {
    const l = lineas[i];
    escribirCentrado(ctx, l.texto, familia, l.color, c.w / 2, c.h * l.y, c.w * 0.86, c.h * l.px);
  }
}

/** Cartel de papel: margen blanco, pliegues, mugre y una esquina rota. */
function pintarCartel(ctx: CanvasRenderingContext2D, c: Celda, familia: string, nombre: keyof typeof ARTE_CARTELES, semilla: number): void {
  const arte = ARTE_CARTELES[nombre];
  const margen = c.w * PAPEL.margen;
  ctx.fillStyle = PAPEL.color;
  ctx.fillRect(0, 0, c.w, c.h);
  ctx.fillStyle = arte.fondo;
  ctx.fillRect(margen, margen, c.w - margen * 2, c.h - margen * 2);
  adornoCartel(ctx, c, arte.adorno, arte.colorAdorno);
  escribirLineas(ctx, c, familia, arte.lineas);
  ctx.fillStyle = PAPEL.pliegue;
  ctx.fillRect(0, c.h / 2, c.w, 2);
  ctx.fillRect(c.w / 2, 0, 2, c.h);
  aplicarSuciedad(ctx, c.w, c.h, semilla, PAPEL.suciedad, SESGO_SUCIEDAD);
  aplicarRayones(ctx, c.w, c.h, semilla + 1, PAPEL.rayones, PAPEL.color);
  ctx.globalCompositeOperation = "destination-out";
  ctx.beginPath();
  ctx.moveTo(c.w, c.h);
  ctx.lineTo(c.w * (1 - PAPEL.esquinaRota), c.h);
  ctx.lineTo(c.w, c.h * (1 - PAPEL.esquinaRota * 1.4));
  ctx.closePath();
  ctx.fill();
  ctx.globalCompositeOperation = "source-over";
}

/** Churretones verticales que nacen arriba de la celda y se pierden hacia abajo. */
function pintarGoteo(ctx: CanvasRenderingContext2D, c: Celda, semilla: number): void {
  const azar = generadorAleatorio(semilla);
  for (let i = 0; i < MANCHAS.franjas; i++) {
    const x = c.w * (0.15 + azar() * 0.7);
    const ancho = 3 + azar() * 8;
    const largo = c.h * (0.4 + azar() * 0.55);
    const opacidad = MANCHAS.opacidad * (0.5 + azar() * 0.5);
    const degradado = ctx.createLinearGradient(0, 0, 0, largo);
    degradado.addColorStop(0, `rgba(${MANCHAS.color},0)`);
    degradado.addColorStop(0.12, `rgba(${MANCHAS.color},${opacidad.toFixed(3)})`);
    degradado.addColorStop(0.85, `rgba(${MANCHAS.color},${(opacidad * 0.5).toFixed(3)})`);
    degradado.addColorStop(1, `rgba(${MANCHAS.color},0)`);
    ctx.fillStyle = degradado;
    ctx.fillRect(x, 0, ancho, largo);
  }
}

export function pintarCarteles(ctx: CanvasRenderingContext2D, ancho: number, alto: number, familia: string): void {
  ctx.clearRect(0, 0, ancho, alto);
  const celdas = ATLAS_CARTELES.celdas;
  const carteles: (keyof typeof ARTE_CARTELES)[] = ["torneo", "maquina", "buscase", "concierto"];
  for (let i = 0; i < carteles.length; i++) {
    abrirCelda(ctx, celdas[carteles[i]]);
    pintarCartel(ctx, celdas[carteles[i]], familia, carteles[i], SEMILLAS.carteles + i * 3);
    ctx.restore();
  }
  abrirCelda(ctx, celdas.goteoA);
  pintarGoteo(ctx, celdas.goteoA, SEMILLAS.carteles + 20);
  ctx.restore();
  abrirCelda(ctx, celdas.goteoB);
  pintarGoteo(ctx, celdas.goteoB, SEMILLAS.carteles + 21);
  ctx.restore();
  abrirCelda(ctx, celdas.mancha);
  aplicarSuciedad(ctx, celdas.mancha.w, celdas.mancha.h, SEMILLAS.carteles + 22, MANCHAS.hollin, 0);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Cielo nocturno
// ---------------------------------------------------------------------------

function pintarEstrellas(ctx: CanvasRenderingContext2D): void {
  const azar = generadorAleatorio(SEMILLAS.cielo + 1);
  ctx.fillStyle = "#ffffff";
  for (let i = 0; i < CIELO.estrellas; i++) {
    ctx.globalAlpha = 0.2 + azar() * 0.5;
    ctx.fillRect(azar() * CIELO.ancho, azar() * CIELO.alto * 0.4, 1, 1);
  }
  ctx.globalAlpha = 1;
}

function pintarLuna(ctx: CanvasRenderingContext2D): void {
  const x = CIELO.luna.u * CIELO.ancho;
  const y = CIELO.luna.v * CIELO.alto;
  const halo = ctx.createRadialGradient(x, y, CIELO.luna.radio * 0.5, x, y, CIELO.luna.radio * 7);
  halo.addColorStop(0, "rgba(220,225,255,0.35)");
  halo.addColorStop(1, "rgba(220,225,255,0)");
  ctx.fillStyle = halo;
  ctx.fillRect(x - CIELO.luna.radio * 7, y - CIELO.luna.radio * 7, CIELO.luna.radio * 14, CIELO.luna.radio * 14);
  ctx.fillStyle = "#f2eedc";
  ctx.beginPath();
  ctx.arc(x, y, CIELO.luna.radio, 0, DOS_PI);
  ctx.fill();
}

/** Siluetas de edificios en el horizonte con alguna ventana encendida. */
function pintarEdificios(ctx: CanvasRenderingContext2D): void {
  const e = CIELO.edificios;
  const azar = generadorAleatorio(SEMILLAS.cielo + 2);
  const horizonte = CIELO.alto / 2;
  for (let i = 0; i < e.cantidad; i++) {
    const ancho = e.anchoMin + azar() * (e.anchoMax - e.anchoMin);
    const alto = CIELO.alto * e.alturaMax * (0.2 + azar() * 0.8);
    const x = azar() * CIELO.ancho;
    ctx.fillStyle = e.color;
    ctx.fillRect(x, horizonte - alto, ancho, alto + 2);
    for (let k = 0; k < e.ventanasPorEdificio; k++) {
      if (azar() < 0.55) continue;
      ctx.fillStyle = `rgba(255,${190 + Math.round(azar() * 40)},110,${(0.3 + azar() * 0.5).toFixed(2)})`;
      ctx.fillRect(x + 2 + azar() * (ancho - 6), horizonte - alto + 3 + azar() * (alto - 6), 2, 3);
    }
  }
}

/** Esfera equirrectangular: degradado con contaminación lumínica en el horizonte, nubes, estrellas, luna y edificios. */
export function pintarCielo(): HTMLCanvasElement {
  const { canvas, ctx } = crearCanvas(CIELO.ancho, CIELO.alto);
  const degradado = ctx.createLinearGradient(0, 0, 0, CIELO.alto);
  for (let i = 0; i < CIELO.degradado.length; i++) degradado.addColorStop(CIELO.degradado[i][0], CIELO.degradado[i][1]);
  ctx.fillStyle = degradado;
  ctx.fillRect(0, 0, CIELO.ancho, CIELO.alto);
  pintarEstrellas(ctx);
  pintarLuna(ctx);
  const nubes = crearAltura(CIELO.ancho / 4, CIELO.alto / 4, SEMILLAS.cielo, { octavas: 4, escala: 4 });
  ctx.globalAlpha = 0.28;
  ctx.globalCompositeOperation = "overlay";
  ctx.drawImage(nubes, 0, CIELO.alto * 0.2, CIELO.ancho, CIELO.alto * 0.3);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  pintarEdificios(ctx);
  return canvas;
}
