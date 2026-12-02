// Texturas de la maceta de terracota y la tierra (una sola textura: la tierra ocupa la franja superior).
import type { Texture } from "three";
import { MACETA } from "./plantas-constantes";
import { aplicarRayones, aplicarSuciedad, crearAltura, crearCanvas, generadorAleatorio, normalDesdeAltura, ruidoRugosidad, texturaProc } from "./texturas-proc";

const CANALES = 4;
const MAXIMO_BYTE = 255;
const SEMILLA_SALITRE = 11;
const SEMILLA_PIEDRAS = 12;
const SEMILLA_SUCIEDAD = 13;
const SEMILLA_RAYONES = 14;
const SEMILLA_RUGOSIDAD = 15;
const ESCALA_RUIDO = 8;
const OCTAVAS_RUIDO = 5;
const REALCE_BORDE = 0.12;
const RADIO_PIEDRA_MIN = 1;
const RADIO_PIEDRA_VAR = 2.5;
const LARGO_SALITRE_MIN = 0.1;
const LARGO_SALITRE_VAR = 0.35;
const COLOR_PIEDRA = "#6b5a48";
const SEMILLA_POROS = 16;
const SEMILLA_BORDE = 17;
const OPACIDAD_ROCE_MIN = 0.15;
const OPACIDAD_ROCE_VAR = 0.3;
const LARGO_ROCE_BORDE = 0.06;

let alturaCompartida: HTMLCanvasElement | null = null;

/** Poros en la arcilla (puntos hundidos) y grano suelto en la tierra, escritos sobre el ruido base. */
function agregarPorosYGrano(altura: HTMLCanvasElement): void {
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("plantas-arte: la altura no tiene contexto 2D");
  const imagen = ctx.getImageData(0, 0, MACETA.ancho, MACETA.alto);
  const azar = generadorAleatorio(MACETA.semilla + SEMILLA_POROS);
  const limiteTierra = MACETA.alto * MACETA.fraccionTierra;
  for (let y = 0; y < MACETA.alto; y++) {
    for (let x = 0; x < MACETA.ancho; x++) {
      const i = (y * MACETA.ancho + x) * CANALES;
      let valor = imagen.data[i];
      if (y < limiteTierra) valor += (azar() - 0.5) * MACETA.granoTierra;
      else if (azar() < MACETA.poros) valor -= MACETA.profundidadPoro;
      imagen.data[i] = valor;
      imagen.data[i + 1] = valor;
      imagen.data[i + 2] = valor;
    }
  }
  ctx.putImageData(imagen, 0, 0);
}

/** Mapa de altura común al color y al relieve (se crea una vez). */
function alturaMaceta(): HTMLCanvasElement {
  if (!alturaCompartida) {
    alturaCompartida = crearAltura(MACETA.ancho, MACETA.alto, MACETA.semilla, { escala: ESCALA_RUIDO, octavas: OCTAVAS_RUIDO });
    agregarPorosYGrano(alturaCompartida);
  }
  return alturaCompartida;
}

function mezclar(a: readonly number[], b: readonly number[], t: number, canal: number): number {
  return a[canal] + (b[canal] - a[canal]) * t;
}

/** Colorea el ruido: terracota abajo y tierra en la franja superior. */
function colorearBase(): HTMLCanvasElement {
  const origen = alturaMaceta().getContext("2d");
  if (!origen) throw new Error("plantas-arte: la altura no tiene contexto 2D");
  const lectura = origen.getImageData(0, 0, MACETA.ancho, MACETA.alto).data;
  const { canvas, ctx } = crearCanvas(MACETA.ancho, MACETA.alto);
  const imagen = ctx.createImageData(MACETA.ancho, MACETA.alto);
  const limiteTierra = MACETA.alto * MACETA.fraccionTierra;
  for (let y = 0; y < MACETA.alto; y++) {
    const paleta = y < limiteTierra ? MACETA.tierra : MACETA.terracota;
    // Más claro hacia el borde de la maceta (la parte alta de la terracota).
    const realce = y < limiteTierra ? 0 : (1 - (y - limiteTierra) / (MACETA.alto - limiteTierra)) * REALCE_BORDE;
    // La tierra se oscurece junto al borde de la maceta (oclusión).
    const sombra = y < limiteTierra ? 1 - MACETA.sombraBordeTierra * Math.pow(y / limiteTierra, 2) : 1;
    for (let x = 0; x < MACETA.ancho; x++) {
      const i = (y * MACETA.ancho + x) * CANALES;
      const n = Math.min(1, lectura[i] / MAXIMO_BYTE + realce);
      imagen.data[i] = mezclar(paleta.oscuro, paleta.claro, n, 0) * sombra;
      imagen.data[i + 1] = mezclar(paleta.oscuro, paleta.claro, n, 1) * sombra;
      imagen.data[i + 2] = mezclar(paleta.oscuro, paleta.claro, n, 2) * sombra;
      imagen.data[i + 3] = MAXIMO_BYTE;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Rayas de salitre que bajan desde el borde y piedrecillas claras en la tierra. */
function pintarDetalles(ctx: CanvasRenderingContext2D): void {
  const limiteTierra = MACETA.alto * MACETA.fraccionTierra;
  const azar = generadorAleatorio(SEMILLA_SALITRE);
  ctx.save();
  ctx.strokeStyle = MACETA.salitre.color;
  for (let i = 0; i < MACETA.salitre.cantidad; i++) {
    const x = azar() * MACETA.ancho;
    const largo = (LARGO_SALITRE_MIN + azar() * LARGO_SALITRE_VAR) * MACETA.alto;
    ctx.globalAlpha = 0.08 + azar() * 0.14;
    ctx.lineWidth = 2 + azar() * 4;
    ctx.beginPath();
    ctx.moveTo(x, limiteTierra);
    ctx.lineTo(x + (azar() - 0.5) * 6, limiteTierra + largo);
    ctx.stroke();
  }
  const piedras = generadorAleatorio(SEMILLA_PIEDRAS);
  ctx.fillStyle = COLOR_PIEDRA;
  for (let i = 0; i < MACETA.piedras; i++) {
    ctx.globalAlpha = 0.5 + piedras() * 0.4;
    ctx.beginPath();
    ctx.arc(piedras() * MACETA.ancho, piedras() * limiteTierra, RADIO_PIEDRA_MIN + piedras() * RADIO_PIEDRA_VAR, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

/** Roces claros en el canto del borde de la maceta, donde la pintura de la arcilla se gasta antes. */
function pintarRocesBorde(ctx: CanvasRenderingContext2D): void {
  const azar = generadorAleatorio(MACETA.semilla + SEMILLA_BORDE);
  const centro = (1 - MACETA.borde.v) * MACETA.alto;
  ctx.save();
  ctx.strokeStyle = MACETA.borde.color;
  for (let i = 0; i < MACETA.borde.roces; i++) {
    const x = azar() * MACETA.ancho;
    const y = centro + (azar() - 0.5) * 2 * MACETA.borde.banda * MACETA.alto;
    ctx.globalAlpha = OPACIDAD_ROCE_MIN + azar() * OPACIDAD_ROCE_VAR;
    ctx.lineWidth = 1 + azar() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + azar() * LARGO_ROCE_BORDE * MACETA.ancho, y + (azar() - 0.5) * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function pintarColor(): HTMLCanvasElement {
  const canvas = colorearBase();
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("plantas-arte: sin contexto 2D");
  pintarDetalles(ctx);
  pintarRocesBorde(ctx);
  aplicarSuciedad(ctx, MACETA.ancho, MACETA.alto, SEMILLA_SUCIEDAD, MACETA.suciedad, MACETA.cargaSuciedad);
  aplicarRayones(ctx, MACETA.ancho, MACETA.alto, SEMILLA_RAYONES, MACETA.rayones, MACETA.colorRayon);
  return canvas;
}

/** Rugosidad de la arcilla con variación; la tierra es casi mate. */
function pintarRugosidad(): HTMLCanvasElement {
  const canvas = ruidoRugosidad(MACETA.ancho, MACETA.alto, MACETA.semilla + SEMILLA_RUGOSIDAD, MACETA.rugosidadBase, MACETA.rugosidadVariacion);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("plantas-arte: sin contexto 2D");
  const valor = Math.round(MACETA.rugosidadTierra * MAXIMO_BYTE);
  ctx.fillStyle = `rgb(${valor},${valor},${valor})`;
  ctx.fillRect(0, 0, MACETA.ancho, MACETA.alto * MACETA.fraccionTierra);
  return canvas;
}

/** Color, normal y rugosidad de la maceta (cacheados en texturas-proc). */
export function texturasMaceta(): { color: Texture; normal: Texture; rough: Texture } {
  return {
    color: texturaProc("maceta-color", "color", pintarColor),
    normal: texturaProc("maceta-normal", "normal", () => normalDesdeAltura(alturaMaceta(), MACETA.normalFuerza)),
    rough: texturaProc("maceta-rough", "rough", pintarRugosidad),
  };
}
