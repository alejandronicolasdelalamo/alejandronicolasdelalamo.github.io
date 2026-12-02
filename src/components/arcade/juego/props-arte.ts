// Texturas de props pequeños: cuero de los taburetes (costuras, cordón, grietas) y funda de goma de los cables.
// Cada juego sale de un solo recorrido por los píxeles; texturas-proc las cachea y las libera.
import type { Texture } from "three";
import { CUERO, GOMA_CABLE } from "./props-constantes";
import { crearAltura, crearCanvas, generadorAleatorio, normalDesdeAltura, texturaProc } from "./texturas-proc";
import type { Lienzo } from "./texturas-proc";

const CANALES = 4;
const MAXIMO_BYTE = 255;
const RUGOSIDAD_MINIMA = 0.1;
const FACTOR_AMPLIAR = 4;
const SEMILLA_DESGASTE = 41;
const SEMILLA_GRIETAS = 42;
const DOS_PI = Math.PI * 2;
const MARGEN_PUNTADA = 2;
const MEZCLA_CLARO_BASE = 0.25;
const MEZCLA_CLARO_ALTURA = 0.5;
const OSCURECER_RANURA = 0.5;
const PESO_DESGASTE_PARED = 0.4;
const UMBRAL_DESGASTE_DESDE = 0.55;
const UMBRAL_DESGASTE_HASTA = 0.95;
const PESO_RUIDO_DESGASTE = 0.3;
const PESO_RUGOSIDAD_RANURA = 0.2;
const ALTO_PUNTADA = 1;
const ANCHO_PUNTADA = 2;
const OPACIDAD_GRIETA_ALTURA = 0.7;
const OPACIDAD_GRIETA_COLOR = 0.8;
const OPACIDAD_GRIETA_RUGOSIDAD = 0.8;
const DESVIO_GRIETA = 1.6;
const ZONA_GRIETAS = 0.62;

interface JuegoLienzos {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  rough: HTMLCanvasElement;
}

interface TresLienzos {
  altura: Lienzo;
  color: Lienzo;
  rough: Lienzo;
}

let cueroLienzos: JuegoLienzos | null = null;
let gomaLienzos: JuegoLienzos | null = null;

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function pasoSuave(desde: number, hasta: number, x: number): number {
  const t = limitar((x - desde) / (hasta - desde), 0, 1);
  return t * t * (3 - 2 * t);
}

function leerGris(canvas: HTMLCanvasElement): Uint8ClampedArray {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("props-arte: el lienzo no tiene contexto 2D");
  return ctx.getImageData(0, 0, canvas.width, canvas.height).data;
}

function mezclar(a: readonly number[], b: readonly number[], t: number, canal: number): number {
  return a[canal] + (b[canal] - a[canal]) * t;
}

function escribirGris(datos: Uint8ClampedArray, i: number, valor: number): void {
  datos[i] = valor;
  datos[i + 1] = valor;
  datos[i + 2] = valor;
  datos[i + 3] = MAXIMO_BYTE;
}

// ---------------------------------------------------------------------------
// Cuero del taburete
// ---------------------------------------------------------------------------

/** Cordón y ranuras horizontales del perfil, costuras radiales y acolchado de los gajos de la cara superior. */
function relieveCuero(x: number, y: number, grano: number): { relieve: number; ranura: number; superior: number } {
  const v = 1 - y / (CUERO.alto - 1);
  const superior = v > CUERO.vSuperior ? 1 : 0;
  const gajoReal = (x / CUERO.ancho) * CUERO.gajos;
  const distanciaGajo = Math.abs(gajoReal - Math.round(gajoReal));
  const distanciaRadialPx = distanciaGajo * (CUERO.ancho / CUERO.gajos);
  const ranuraRadial = superior * Math.exp(-Math.pow(distanciaRadialPx / CUERO.anchoRanura, 2));
  const acolchado = superior * Math.sin(Math.PI * distanciaGajo);
  const filaCordon = (1 - CUERO.vCordon) * CUERO.alto;
  const filaPliegue = (1 - CUERO.vPliegue) * CUERO.alto;
  const cordon = Math.exp(-Math.pow((y - filaCordon) / CUERO.anchoCordon, 2));
  const ranuraBorde = Math.exp(-Math.pow((y - filaCordon - CUERO.distanciaPuntada) / CUERO.anchoRanura, 2));
  const pliegue = Math.exp(-Math.pow((y - filaPliegue) / CUERO.anchoRanura, 2));
  const ranura = Math.max(ranuraRadial, pliegue);
  const relieve =
    CUERO.alturaBase +
    (grano - 0.5) * CUERO.pesoGrano +
    CUERO.pesoCordon * cordon -
    CUERO.pesoRanura * ranura -
    CUERO.pesoRanuraBorde * ranuraBorde +
    CUERO.pesoAcolchado * acolchado;
  return { relieve: limitar(relieve, 0, 1), ranura: Math.max(ranura, ranuraBorde), superior };
}

/** Puntadas a ambos lados de las costuras radiales y del cordón, en color, altura (hundidas) y rugosidad. */
function pintarPuntadas(l: TresLienzos): void {
  const hilo = `rgb(${CUERO.hilo[0]},${CUERO.hilo[1]},${CUERO.hilo[2]})`;
  const filaCordon = (1 - CUERO.vCordon) * CUERO.alto;
  const altoSuperior = (1 - CUERO.vSuperior) * CUERO.alto;
  l.color.ctx.fillStyle = hilo;
  l.altura.ctx.fillStyle = "#000000";
  for (let g = 0; g < CUERO.gajos; g++) {
    const xCostura = (g * CUERO.ancho) / CUERO.gajos;
    for (let lado = -1; lado <= 1; lado += 2) {
      for (let y = MARGEN_PUNTADA; y < altoSuperior; y += CUERO.separacionPuntada / 2) {
        const x = xCostura + lado * CUERO.distanciaPuntada;
        l.color.ctx.fillRect(x, y, ALTO_PUNTADA, ANCHO_PUNTADA);
        l.altura.ctx.fillRect(x, y, ALTO_PUNTADA, ANCHO_PUNTADA);
      }
    }
  }
  for (let lado = -1; lado <= 1; lado += 2) {
    const y = filaCordon + lado * CUERO.distanciaPuntada;
    for (let x = 0; x < CUERO.ancho; x += CUERO.separacionPuntada) {
      l.color.ctx.fillRect(x, y, ANCHO_PUNTADA, ALTO_PUNTADA);
      l.altura.ctx.fillRect(x, y, ANCHO_PUNTADA, ALTO_PUNTADA);
    }
  }
}

function trazar(ctx: CanvasRenderingContext2D, puntos: readonly number[], estilo: string): void {
  ctx.strokeStyle = estilo;
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(puntos[0], puntos[1]);
  for (let i = 2; i < puntos.length; i += 2) ctx.lineTo(puntos[i], puntos[i + 1]);
  ctx.stroke();
}

/** Grietas por desgaste: caminos al azar sobre la cara superior y el borde, oscuros y más rugosos. */
function pintarGrietas(l: TresLienzos): void {
  const azar = generadorAleatorio(CUERO.semilla + SEMILLA_GRIETAS);
  const zona = CUERO.alto * ZONA_GRIETAS;
  const valorGrieta = Math.round(CUERO.rugosidadGrieta * MAXIMO_BYTE);
  for (let i = 0; i < CUERO.grietas; i++) {
    const puntos: number[] = [azar() * CUERO.ancho, azar() * zona];
    let angulo = azar() * DOS_PI;
    for (let p = 0; p < CUERO.pasosGrieta; p++) {
      angulo += (azar() - 0.5) * DESVIO_GRIETA;
      puntos.push(puntos[puntos.length - 2] + Math.cos(angulo) * CUERO.pasoGrieta, puntos[puntos.length - 1] + Math.sin(angulo) * CUERO.pasoGrieta);
    }
    trazar(l.altura.ctx, puntos, `rgba(0,0,0,${OPACIDAD_GRIETA_ALTURA})`);
    trazar(l.color.ctx, puntos, `rgba(24,12,8,${OPACIDAD_GRIETA_COLOR})`);
    trazar(l.rough.ctx, puntos, `rgba(${valorGrieta},${valorGrieta},${valorGrieta},${OPACIDAD_GRIETA_RUGOSIDAD})`);
  }
}

function generarCuero(): JuegoLienzos {
  const grano = leerGris(crearAltura(CUERO.ancho, CUERO.alto, CUERO.semilla, { escala: CUERO.escalaGrano, octavas: CUERO.octavasGrano }));
  const desgasteRuido = leerGris(crearAltura(CUERO.ruidoAncho, CUERO.ruidoAlto, CUERO.semilla + SEMILLA_DESGASTE, { escala: CUERO.escalaDesgaste, octavas: 3 }));
  const l: TresLienzos = {
    altura: crearCanvas(CUERO.ancho, CUERO.alto),
    color: crearCanvas(CUERO.ancho, CUERO.alto),
    rough: crearCanvas(CUERO.ancho, CUERO.alto),
  };
  const datosAltura = l.altura.ctx.createImageData(CUERO.ancho, CUERO.alto);
  const datosColor = l.color.ctx.createImageData(CUERO.ancho, CUERO.alto);
  const datosRough = l.rough.ctx.createImageData(CUERO.ancho, CUERO.alto);
  for (let y = 0; y < CUERO.alto; y++) {
    for (let x = 0; x < CUERO.ancho; x++) {
      const i = (y * CUERO.ancho + x) * CANALES;
      const g = grano[i] / MAXIMO_BYTE;
      const r = relieveCuero(x, y, g);
      const ruido = desgasteRuido[(Math.floor(y / FACTOR_AMPLIAR) * CUERO.ruidoAncho + Math.floor(x / FACTOR_AMPLIAR)) * CANALES] / MAXIMO_BYTE;
      // El roce pule y aclara sobre todo la cara superior y el cordón, que es donde se apoya el cuerpo.
      const desgaste = pasoSuave(UMBRAL_DESGASTE_DESDE, UMBRAL_DESGASTE_HASTA, r.relieve + PESO_RUIDO_DESGASTE * (ruido - 0.5)) * (r.superior > 0 ? 1 : PESO_DESGASTE_PARED);
      const tono = MEZCLA_CLARO_BASE + MEZCLA_CLARO_ALTURA * r.relieve;
      const oscurecer = 1 - OSCURECER_RANURA * r.ranura;
      escribirGris(datosAltura.data, i, Math.round(r.relieve * MAXIMO_BYTE));
      for (let c = 0; c < 3; c++) {
        const cuero = mezclar(CUERO.oscuro, CUERO.claro, tono, c);
        datosColor.data[i + c] = (cuero + (CUERO.desgaste[c] - cuero) * desgaste * CUERO.pesoDesgaste) * oscurecer;
      }
      datosColor.data[i + 3] = MAXIMO_BYTE;
      const pulido = CUERO.rugosidadBase + (CUERO.rugosidadPulida - CUERO.rugosidadBase) * desgaste;
      const rugosidad = limitar(pulido + (g - 0.5) * 2 * CUERO.rugosidadVariacion + PESO_RUGOSIDAD_RANURA * r.ranura, RUGOSIDAD_MINIMA, 1);
      escribirGris(datosRough.data, i, Math.round(rugosidad * MAXIMO_BYTE));
    }
  }
  l.altura.ctx.putImageData(datosAltura, 0, 0);
  l.color.ctx.putImageData(datosColor, 0, 0);
  l.rough.ctx.putImageData(datosRough, 0, 0);
  pintarPuntadas(l);
  pintarGrietas(l);
  return { color: l.color.canvas, normal: normalDesdeAltura(l.altura.canvas, CUERO.fuerzaNormal), rough: l.rough.canvas };
}

/** Color, normal y rugosidad del cuero del taburete. */
export function texturasCuero(): { color: Texture; normal: Texture; rough: Texture } {
  if (!cueroLienzos) cueroLienzos = generarCuero();
  const juego = cueroLienzos;
  return {
    color: texturaProc("cuero-color", "color", () => juego.color),
    normal: texturaProc("cuero-normal", "normal", () => juego.normal),
    rough: texturaProc("cuero-rough", "rough", () => juego.rough),
  };
}

// ---------------------------------------------------------------------------
// Goma de los cables
// ---------------------------------------------------------------------------

function generarGoma(): JuegoLienzos {
  const azar = generadorAleatorio(GOMA_CABLE.semilla);
  const altura = crearCanvas(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  const color = crearCanvas(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  const rough = crearCanvas(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  const datosAltura = altura.ctx.createImageData(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  const datosColor = color.ctx.createImageData(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  const datosRough = rough.ctx.createImageData(GOMA_CABLE.ancho, GOMA_CABLE.alto);
  for (let y = 0; y < GOMA_CABLE.alto; y++) {
    for (let x = 0; x < GOMA_CABLE.ancho; x++) {
      const i = (y * GOMA_CABLE.ancho + x) * CANALES;
      const fase = DOS_PI * (GOMA_CABLE.hebrasLargo * (x / GOMA_CABLE.ancho) + GOMA_CABLE.hebrasVuelta * (y / GOMA_CABLE.alto));
      const trenzado = Math.sin(fase) * 0.5 + 0.5;
      const grano = azar();
      const relieve = limitar(0.5 + GOMA_CABLE.amplitudTrenzado * (trenzado - 0.5) * 2 + GOMA_CABLE.amplitudGrano * (grano - 0.5), 0, 1);
      escribirGris(datosAltura.data, i, Math.round(relieve * MAXIMO_BYTE));
      for (let c = 0; c < 3; c++) datosColor.data[i + c] = mezclar(GOMA_CABLE.oscuro, GOMA_CABLE.claro, relieve, c);
      datosColor.data[i + 3] = MAXIMO_BYTE;
      // Las crestas del trenzado brillan algo más que los valles.
      const rugosidad = limitar(GOMA_CABLE.rugosidadBase + (0.5 - relieve) * GOMA_CABLE.rugosidadVariacion * 2, RUGOSIDAD_MINIMA, 1);
      escribirGris(datosRough.data, i, Math.round(rugosidad * MAXIMO_BYTE));
    }
  }
  altura.ctx.putImageData(datosAltura, 0, 0);
  color.ctx.putImageData(datosColor, 0, 0);
  rough.ctx.putImageData(datosRough, 0, 0);
  return { color: color.canvas, normal: normalDesdeAltura(altura.canvas, GOMA_CABLE.fuerzaNormal), rough: rough.canvas };
}

/** Color, normal y rugosidad de la funda de goma; repeticiones a lo largo del cable ya aplicadas. */
export function texturasGoma(): { color: Texture; normal: Texture; rough: Texture } {
  if (!gomaLienzos) gomaLienzos = generarGoma();
  const juego = gomaLienzos;
  const texturas = {
    color: texturaProc("goma-color", "color", () => juego.color),
    normal: texturaProc("goma-normal", "normal", () => juego.normal),
    rough: texturaProc("goma-rough", "rough", () => juego.rough),
  };
  texturas.color.repeat.set(GOMA_CABLE.repeticiones, 1);
  texturas.normal.repeat.set(GOMA_CABLE.repeticiones, 1);
  texturas.rough.repeat.set(GOMA_CABLE.repeticiones, 1);
  return texturas;
}
