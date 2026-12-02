// Texturas de la hoja de las plantas: color con nervaduras y manchas, normal de relieve y rugosidad cerosa.
// Las tres salen de un solo recorrido por los píxeles y se cachean en texturas-proc.
import type { Texture } from "three";
import { TEXTURA_HOJA as T } from "./plantas-constantes";
import { crearAltura, crearCanvas, generadorAleatorio, normalDesdeAltura, texturaProc } from "./texturas-proc";

const CANALES = 4;
const MAXIMO_BYTE = 255;
const RUGOSIDAD_MINIMA = 0.1;
const SEMILLA_RUIDO_2 = 31;
const SEMILLA_GRANO = 32;
const SEMILLA_MOTAS = 33;
const SEMILLA_POLVO = 34;
const FACTOR_AMPLIAR = 2;
const POTENCIA_BORDE = 3;
const OPACIDAD_MOTA = 0.85;
const FACTOR_HALO = 2.2;
const OPACIDAD_POLVO = 0.25;
const PESO_COSTILLA_COLOR = 0.85;
const PESO_NERVIO_COLOR = 0.35;
const PESO_NERVIO_RUGOSIDAD = 0.06;
const PESO_COSTILLA_RUGOSIDAD = 0.08;
const PESO_SECO_PUNTA = 0.5;
const RUIDO_BORDE = 0.35;
const RUIDO_PUNTA = 0.1;
const RADIO_POLVO = 0.8;

interface LienzosHoja {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  rough: HTMLCanvasElement;
}

let lienzos: LienzosHoja | null = null;

function limitar(valor: number, minimo: number, maximo: number): number {
  return Math.min(maximo, Math.max(minimo, valor));
}

function pasoSuave(desde: number, hasta: number, x: number): number {
  const t = limitar((x - desde) / (hasta - desde), 0, 1);
  return t * t * (3 - 2 * t);
}

function leerGris(altura: HTMLCanvasElement): Uint8ClampedArray {
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("hoja-arte: la altura no tiene contexto 2D");
  return ctx.getImageData(0, 0, altura.width, altura.height).data;
}

/** Mezcla un canal entre dos colores. */
function mezclar(a: readonly number[], b: readonly number[], t: number, canal: number): number {
  return a[canal] + (b[canal] - a[canal]) * t;
}

/** Motas pardas con halo amarillento (en el color) y zona más rugosa (en la rugosidad), en las mismas posiciones. */
function pintarMotas(color: CanvasRenderingContext2D, rugosidad: CanvasRenderingContext2D): void {
  const azar = generadorAleatorio(T.semilla + SEMILLA_MOTAS);
  for (let i = 0; i < T.motas; i++) {
    const x = azar() * T.ancho;
    const y = azar() * T.alto;
    const radio = T.radioMotaMin + azar() * T.radioMotaVar;
    const mancha = color.createRadialGradient(x, y, 0, x, y, radio * FACTOR_HALO);
    mancha.addColorStop(0, `rgba(72,46,22,${OPACIDAD_MOTA})`);
    mancha.addColorStop(1 / FACTOR_HALO, `rgba(110,84,34,${OPACIDAD_MOTA * 0.6})`);
    mancha.addColorStop(1, "rgba(160,150,50,0)");
    color.fillStyle = mancha;
    color.fillRect(x - radio * FACTOR_HALO, y - radio * FACTOR_HALO, radio * FACTOR_HALO * 2, radio * FACTOR_HALO * 2);
    const rasposa = rugosidad.createRadialGradient(x, y, 0, x, y, radio * FACTOR_HALO);
    const valor = Math.round(T.rugosidadMota * MAXIMO_BYTE);
    rasposa.addColorStop(0, `rgba(${valor},${valor},${valor},0.9)`);
    rasposa.addColorStop(1, `rgba(${valor},${valor},${valor},0)`);
    rugosidad.fillStyle = rasposa;
    rugosidad.fillRect(x - radio * FACTOR_HALO, y - radio * FACTOR_HALO, radio * FACTOR_HALO * 2, radio * FACTOR_HALO * 2);
  }
}

/** Partículas de polvo claro esparcidas por la hoja. */
function pintarPolvo(color: CanvasRenderingContext2D): void {
  const azar = generadorAleatorio(T.semilla + SEMILLA_POLVO);
  color.fillStyle = `rgba(214,214,190,${OPACIDAD_POLVO})`;
  for (let i = 0; i < T.polvo; i++) {
    color.beginPath();
    color.arc(azar() * T.ancho, azar() * T.alto, RADIO_POLVO * (0.5 + azar()), 0, Math.PI * 2);
    color.fill();
  }
}

/** Recorre cada píxel de la hoja: u es la distancia relativa al nervio central y t la posición base-punta. */
function generarHoja(): LienzosHoja {
  const ruidoA = leerGris(crearAltura(T.ruidoAncho, T.ruidoAlto, T.semilla, { escala: T.escalaRuido, octavas: 3 }));
  const ruidoB = leerGris(crearAltura(T.ruidoAncho, T.ruidoAlto, T.semilla + SEMILLA_RUIDO_2, { escala: T.escalaRuido + 2, octavas: 3 }));
  const azar = generadorAleatorio(T.semilla + SEMILLA_GRANO);
  const altura = crearCanvas(T.ancho, T.alto);
  const color = crearCanvas(T.ancho, T.alto);
  const rough = crearCanvas(T.ancho, T.alto);
  const datosAltura = altura.ctx.createImageData(T.ancho, T.alto);
  const datosColor = color.ctx.createImageData(T.ancho, T.alto);
  const datosRough = rough.ctx.createImageData(T.ancho, T.alto);
  for (let y = 0; y < T.alto; y++) {
    const t = 1 - y / (T.alto - 1);
    for (let x = 0; x < T.ancho; x++) {
      const s = Math.abs((2 * x) / (T.ancho - 1) - 1);
      const indiceRuido = Math.floor(y / FACTOR_AMPLIAR) * T.ruidoAncho + Math.floor(x / FACTOR_AMPLIAR);
      const n = ruidoA[indiceRuido * CANALES] / MAXIMO_BYTE;
      const m = ruidoB[indiceRuido * CANALES] / MAXIMO_BYTE;
      // Nervio central y nervios laterales que suben hacia el borde.
      const costilla = Math.exp(-Math.pow(s / T.anchoCostilla, 2)) * (1 - T.afinadoCostilla * t);
      const fase = (t - s * T.inclinacionNervio) * T.nervios;
      const distanciaNervio = Math.abs(fase - Math.round(fase));
      const nervio = Math.exp(-Math.pow(distanciaNervio / T.anchoNervio, 2)) * (1 - Math.pow(s, POTENCIA_BORDE));
      const abombado = Math.sin(Math.PI * distanciaNervio) * (1 - costilla);
      const relieve = T.alturaBase - T.hundeCostilla * costilla - T.hundeNervio * nervio + T.abombado * abombado + T.pesoRuido * (n - 0.5);
      // Sequedad en el borde y la punta, y zonas amarillentas por manchas de ruido.
      const secoBorde = pasoSuave(T.secoDesde, 1, s + RUIDO_BORDE * (m - 0.5)) * (1 - PESO_SECO_PUNTA + PESO_SECO_PUNTA * t);
      const secoPunta = pasoSuave(T.secoPunta, 1, t + RUIDO_PUNTA * (n - 0.5));
      const seco = limitar(secoBorde + secoPunta, 0, 1);
      const amarillo = pasoSuave(T.amarilloDesde, T.amarilloHasta, m) * T.amarilloFuerza;
      const claridadVena = limitar(costilla * PESO_COSTILLA_COLOR + nervio * PESO_NERVIO_COLOR, 0, 1);
      const grano = 1 - T.grano / 2 + T.grano * azar();
      const i = (y * T.ancho + x) * CANALES;
      const valorAltura = Math.round(limitar(relieve, 0, 1) * MAXIMO_BYTE);
      datosAltura.data[i] = valorAltura;
      datosAltura.data[i + 1] = valorAltura;
      datosAltura.data[i + 2] = valorAltura;
      datosAltura.data[i + 3] = MAXIMO_BYTE;
      for (let c = 0; c < 3; c++) {
        let canal = mezclar(T.verdeOscuro, T.verdeClaro, n, c);
        canal += (T.verdeVena[c] - canal) * claridadVena;
        canal += (T.amarillento[c] - canal) * amarillo;
        canal += (T.seco[c] - canal) * seco;
        datosColor.data[i + c] = limitar(canal * grano, 0, MAXIMO_BYTE);
      }
      datosColor.data[i + 3] = MAXIMO_BYTE;
      const rugosidadBase = T.rugosidadBase + (n - 0.5) * 2 * T.rugosidadVariacion + nervio * PESO_NERVIO_RUGOSIDAD + costilla * PESO_COSTILLA_RUGOSIDAD;
      const rugosidad = limitar(rugosidadBase + (T.rugosidadSeca - rugosidadBase) * seco, RUGOSIDAD_MINIMA, 1);
      const valorRugosidad = Math.round(rugosidad * MAXIMO_BYTE);
      datosRough.data[i] = valorRugosidad;
      datosRough.data[i + 1] = valorRugosidad;
      datosRough.data[i + 2] = valorRugosidad;
      datosRough.data[i + 3] = MAXIMO_BYTE;
    }
  }
  altura.ctx.putImageData(datosAltura, 0, 0);
  color.ctx.putImageData(datosColor, 0, 0);
  rough.ctx.putImageData(datosRough, 0, 0);
  pintarMotas(color.ctx, rough.ctx);
  pintarPolvo(color.ctx);
  return { color: color.canvas, normal: normalDesdeAltura(altura.canvas, T.fuerzaNormal), rough: rough.canvas };
}

function lienzosCompartidos(): LienzosHoja {
  if (!lienzos) lienzos = generarHoja();
  return lienzos;
}

/** Color, normal y rugosidad de la hoja (cacheados en texturas-proc; los libera liberarTexturasProc). */
export function texturasHoja(): { color: Texture; normal: Texture; rough: Texture } {
  return {
    color: texturaProc("hoja-color", "color", () => lienzosCompartidos().color),
    normal: texturaProc("hoja-normal", "normal", () => lienzosCompartidos().normal),
    rough: texturaProc("hoja-rough", "rough", () => lienzosCompartidos().rough),
  };
}
