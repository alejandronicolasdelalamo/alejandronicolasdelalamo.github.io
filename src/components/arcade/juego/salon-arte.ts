// Arte de los laterales y de los paneles de mandos del salón, pintado con canvas (texturas-proc.ts).
// Un solo atlas de 2048 px con tres mapas (color, normal, rugosidad):
//  - 8 artes de vinilo y serigrafía en celdas de 512 px (4 columnas, 2 filas), pintados a pantalla completa.
//    Cada celda cubre LADO_M metros: la geometría proyecta su UV con esa medida (ver maquinas-salon.ts).
//  - 2 franjas de panel de mandos (una por modelo de vertical) debajo de las celdas, con el relieve de los botones.
// Los artes son claros: el color de cada mueble los tiñe por multiplicación.
// Convención: el normal map de texturas-proc.ts lleva el verde invertido respecto a three; el material lo compensa.
import type { Texture } from "three";
import {
  aplicarRayones,
  aplicarRoces,
  aplicarSuciedad,
  crearAltura,
  crearCanvas,
  generadorAleatorio,
  normalDesdeAltura,
  ruidoRugosidad,
  texturaProc,
} from "./texturas-proc";

// ---------- constantes ----------

/** Metros de mueble que cubre una celda de arte (a lo ancho y a lo alto). */
export const LADO_M = 1.9;
export const CELDA_PX = 512;
export const COLUMNAS_ARTE = 4;
export const FILAS_ARTE = 2;
export const NUM_ARTES = COLUMNAS_ARTE * FILAS_ARTE;
export const ANCHO_ATLAS = CELDA_PX * COLUMNAS_ARTE;
export const ALTO_PANEL_PX = 256;
export const NUM_PANELES = 2;
export const ALTO_ATLAS = CELDA_PX * FILAS_ARTE + ALTO_PANEL_PX * NUM_PANELES;
/** Margen en UV (dentro de la celda) para que los mipmaps no mezclen celdas vecinas. */
export const MARGEN_CELDA = 0.012;

const ESCALA_MOVIL = 0.5;
const RUGOSIDAD_MINIMA_PX = 26;
const MAXIMO_BYTE = 255;
const FUERZA_NORMAL = 1.3;
const ALTURA_BASE = "#808080";
const ALPHA_GRANO_ALTURA = 0.4;
const OCTAVAS_GRANO = 4;
const CELDAS_GRANO = 16;
const PERSISTENCIA_GRANO = 0.55;
const SEMILLA_GRANO = 11;
const SEMILLA_RUGOSIDAD = 23;
const RUGOSIDAD_BASE = 0.5;
const RUGOSIDAD_VARIACION = 0.14;
const SEMILLA_ARTE = 400;
const SEMILLA_PANEL = 900;

const PEGATINAS_POR_CELDA = 5;
const QUEMADURAS_POR_CELDA = 3;
const RAYONES_POR_CELDA = 60;
const ROCES_POR_ZONA = 36;
const INTENSIDAD_SUCIEDAD = 0.9;
const CARGA_ABAJO_SUCIEDAD = 0.85;
const COLORES_PEGATINA = ["#d8453a", "#f0c23c", "#3a78c8", "#f2efe6", "#3fae7a"];

/** Zonas de la celda donde caen los cantos reales de los muebles: [medio fondo en z, alto en y] en metros. */
const CANTOS_MUEBLES: [number, number][] = [
  [0.425, 1.8],
  [0.85, 1.75],
];

const SEMILLA_ROCES = 3;
const SEMILLA_SUCIEDAD = 10;
const QUEMADURAS_PANEL = 6;
const RAYONES_PANEL = 40;
const ROCES_PANEL = 60;

type Contexto = CanvasRenderingContext2D;

/** Un botón (o la palanca) del panel: x respecto al centro, t = 0..1 desde el borde del cuerpo, radio y color del aro. */
export interface ControlPanel {
  x: number;
  t: number;
  radio: number;
  tipo: "boton" | "palanca";
  color: string;
}

/** Panel de mandos de un modelo de vertical: ancho, fondo (m) y sus controles. */
export interface PanelMandos {
  ancho: number;
  fondo: number;
  controles: ControlPanel[];
}

export interface ArteSalon {
  color: Texture;
  normal: Texture;
  rough: Texture;
  destruir(): void;
}

/** Los tres lienzos de trabajo: color, altura (gris) y brillo (blanco = brillante). */
interface Capas {
  c: Contexto;
  h: Contexto;
  g: Contexto;
  lista: Contexto[];
}

interface Pintado {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  rough: HTMLCanvasElement;
}

let pintado: Pintado | null = null;

// ---------- utilidades ----------

/** Invierte los grises de un canvas y recorta el resultado por debajo de `minimo` (0..255). */
function invertir(canvas: HTMLCanvasElement, minimo: number): HTMLCanvasElement {
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("salon-arte: el lienzo no tiene contexto 2D");
  const imagen = ctx.getImageData(0, 0, canvas.width, canvas.height);
  const datos = imagen.data;
  for (let i = 0; i < datos.length; i += 4) {
    const valor = Math.max(minimo, MAXIMO_BYTE - datos[i]);
    datos[i] = valor;
    datos[i + 1] = valor;
    datos[i + 2] = valor;
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Rellena todo el lienzo repitiendo `tile`, con la opacidad indicada. */
function rellenarConTile(ctx: Contexto, tile: HTMLCanvasElement, ancho: number, alto: number, alpha: number): void {
  const patron = ctx.createPattern(tile, "repeat");
  if (!patron) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = patron;
  ctx.fillRect(0, 0, ancho, alto);
  ctx.restore();
}

/** Crea los tres lienzos con el grano base: altura de piel de naranja y brillo semimate. */
function crearCapas(ancho: number, alto: number, escala: number): Capas {
  const lado = Math.round(CELDA_PX * escala);
  const color = crearCanvas(ancho, alto);
  const altura = crearCanvas(ancho, alto);
  const brillo = crearCanvas(ancho, alto);
  color.ctx.fillStyle = "#ffffff";
  color.ctx.fillRect(0, 0, ancho, alto);
  altura.ctx.fillStyle = ALTURA_BASE;
  altura.ctx.fillRect(0, 0, ancho, alto);
  const granoAltura = crearAltura(lado, lado, SEMILLA_GRANO, {
    octavas: OCTAVAS_GRANO,
    escala: CELDAS_GRANO,
    persistencia: PERSISTENCIA_GRANO,
  });
  rellenarConTile(altura.ctx, granoAltura, ancho, alto, ALPHA_GRANO_ALTURA);
  const granoBrillo = invertir(ruidoRugosidad(lado, lado, SEMILLA_RUGOSIDAD, RUGOSIDAD_BASE, RUGOSIDAD_VARIACION), 0);
  rellenarConTile(brillo.ctx, granoBrillo, ancho, alto, 1);
  return { c: color.ctx, h: altura.ctx, g: brillo.ctx, lista: [color.ctx, altura.ctx, brillo.ctx] };
}

/** Abre una región del atlas: recorta y deja el origen en su esquina, en píxeles a resolución completa. */
function abrirRegion(capas: Capas, x: number, y: number, ancho: number, alto: number, escala: number): void {
  for (let i = 0; i < capas.lista.length; i++) {
    const ctx = capas.lista[i];
    ctx.save();
    ctx.setTransform(escala, 0, 0, escala, x * escala, y * escala);
    ctx.beginPath();
    ctx.rect(0, 0, ancho, alto);
    ctx.clip();
  }
}

function cerrarRegion(capas: Capas): void {
  for (let i = 0; i < capas.lista.length; i++) capas.lista[i].restore();
}

function rellenarRadial(ctx: Contexto, x: number, y: number, r: number, centro: string, medio: string, borde: string): void {
  const d = ctx.createRadialGradient(x, y, 0, x, y, r);
  d.addColorStop(0, centro);
  d.addColorStop(0.55, medio);
  d.addColorStop(1, borde);
  ctx.fillStyle = d;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}

function degradadoVertical(c: Contexto, arriba: string, abajo: string): void {
  const d = c.createLinearGradient(0, 0, 0, CELDA_PX);
  d.addColorStop(0, arriba);
  d.addColorStop(1, abajo);
  c.fillStyle = d;
  c.fillRect(0, 0, CELDA_PX, CELDA_PX);
}

// ---------- artes (solo color) ----------

function arteCarrera(c: Contexto): void {
  degradadoVertical(c, "#f1ece0", "#cfc8b8");
  const franjas: [number, number, string][] = [
    [-80, 64, "#c4352e"],
    [-8, 22, "#f4efe2"],
    [24, 14, "#1f3a7a"],
    [52, 6, "#c4352e"],
  ];
  c.save();
  c.translate(CELDA_PX / 2, CELDA_PX / 2);
  c.rotate(-0.38);
  for (let i = 0; i < franjas.length; i++) {
    c.fillStyle = franjas[i][2];
    c.fillRect(-CELDA_PX, franjas[i][0], CELDA_PX * 2, franjas[i][1]);
  }
  c.restore();
}

function arteChevrones(c: Contexto): void {
  degradadoVertical(c, "#efe6c8", "#d8cfae");
  const colores = ["#e07a2a", "#d4a62a"];
  c.lineWidth = 22;
  c.lineJoin = "miter";
  for (let i = 0; i < 10; i++) {
    c.strokeStyle = colores[i % 2];
    c.beginPath();
    c.moveTo(0, i * 60 + 40);
    c.lineTo(CELDA_PX / 2, i * 60);
    c.lineTo(CELDA_PX, i * 60 + 40);
    c.stroke();
  }
}

function arteDamero(c: Contexto): void {
  degradadoVertical(c, "#e9eef0", "#bfc8cc");
  const lado = 32;
  for (let fila = 0; fila < 2; fila++) {
    for (let col = 0; col < CELDA_PX / lado; col++) {
      c.fillStyle = (col + fila) % 2 === 0 ? "#1b1b1f" : "#f4f4f4";
      c.fillRect(col * lado, 300 + fila * lado, lado, lado);
    }
  }
  const sol = c.createLinearGradient(0, 60, 0, 220);
  sol.addColorStop(0, "#f0a030");
  sol.addColorStop(1, "#d8402a");
  c.fillStyle = sol;
  c.beginPath();
  c.arc(CELDA_PX / 2, 140, 90, 0, Math.PI * 2);
  c.fill();
}

function arteOndas(c: Contexto): void {
  degradadoVertical(c, "#f3e9ee", "#cdbfc8");
  const colores = ["#e0457b", "#f08a3c", "#f2cf4a", "#5bbf9a", "#3d8fd1", "#6b52b8"];
  c.lineWidth = 12;
  for (let k = 0; k < colores.length; k++) {
    c.strokeStyle = colores[k];
    c.beginPath();
    for (let x = 0; x <= CELDA_PX; x += 8) {
      const y = 190 + k * 22 + Math.sin(x * 0.025 + k * 0.6) * 14;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
}

function arteEstrellas(c: Contexto): void {
  degradadoVertical(c, "#d9dce6", "#8f95a8");
  const azar = generadorAleatorio(77);
  c.fillStyle = "#ffffff";
  for (let i = 0; i < 80; i++) c.fillRect(azar() * CELDA_PX, azar() * CELDA_PX, 2 + azar() * 2, 2 + azar() * 2);
  c.strokeStyle = "#e8c04a";
  c.lineWidth = 6;
  c.beginPath();
  c.arc(CELDA_PX / 2, 200, 120, 0, Math.PI * 2);
  c.stroke();
  c.lineWidth = 2;
  c.beginPath();
  c.arc(CELDA_PX / 2, 200, 100, 0, Math.PI * 2);
  c.stroke();
  for (let i = 0; i < 12; i++) {
    const x = azar() * CELDA_PX;
    const y = azar() * CELDA_PX;
    const r = 8 + azar() * 12;
    c.fillStyle = "#ffffff";
    c.beginPath();
    c.moveTo(x, y - r);
    c.lineTo(x + r * 0.25, y - r * 0.25);
    c.lineTo(x + r, y);
    c.lineTo(x + r * 0.25, y + r * 0.25);
    c.lineTo(x, y + r);
    c.lineTo(x - r * 0.25, y + r * 0.25);
    c.lineTo(x - r, y);
    c.lineTo(x - r * 0.25, y - r * 0.25);
    c.closePath();
    c.fill();
  }
}

function arteRayasFinas(c: Contexto): void {
  degradadoVertical(c, "#f0ece4", "#cbc4b6");
  for (let i = 0; i < CELDA_PX / 16; i++) {
    const gruesa = i % 8 === 0;
    c.fillStyle = gruesa ? "#b8472f" : "rgba(44,58,94,0.7)";
    c.fillRect(i * 16, 0, gruesa ? 10 : 3, CELDA_PX);
  }
  c.strokeStyle = "#2c3a5e";
  c.lineWidth = 6;
  c.strokeRect(20, 20, CELDA_PX - 40, CELDA_PX - 40);
}

function arteMemphis(c: Contexto): void {
  degradadoVertical(c, "#f4efe6", "#d6cfc2");
  const azar = generadorAleatorio(91);
  const colores = ["#e2564a", "#2d9cdb", "#f2c94c", "#27ae80", "#222222"];
  for (let i = 0; i < 22; i++) {
    const x = azar() * CELDA_PX;
    const y = azar() * CELDA_PX;
    const r = 14 + azar() * 26;
    c.fillStyle = colores[i % colores.length];
    c.strokeStyle = c.fillStyle;
    c.lineWidth = 5;
    c.beginPath();
    if (i % 3 === 0) {
      c.moveTo(x, y - r);
      c.lineTo(x + r, y + r);
      c.lineTo(x - r, y + r);
      c.closePath();
      c.fill();
    } else if (i % 3 === 1) {
      c.arc(x, y, r * 0.7, 0, Math.PI * 2);
      c.fill();
    } else {
      c.moveTo(x - r, y);
      for (let k = 1; k <= 4; k++) c.lineTo(x - r + (k * r) / 2, y + (k % 2 === 0 ? 0 : -10));
      c.stroke();
    }
  }
}

function arteRejilla(c: Contexto): void {
  degradadoVertical(c, "#b9b3c9", "#7c7592");
  const horizonte = 300;
  c.save();
  c.beginPath();
  c.rect(0, 0, CELDA_PX, horizonte);
  c.clip();
  const sol = c.createLinearGradient(0, 180, 0, horizonte);
  sol.addColorStop(0, "#ffd04a");
  sol.addColorStop(1, "#e8457b");
  c.fillStyle = sol;
  c.beginPath();
  c.arc(CELDA_PX / 2, horizonte, 110, 0, Math.PI * 2);
  c.fill();
  c.restore();
  c.strokeStyle = "rgba(255,255,255,0.75)";
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -10; i <= 10; i++) {
    c.moveTo(CELDA_PX / 2 + i * 6, horizonte);
    c.lineTo(CELDA_PX / 2 + i * 70, CELDA_PX);
  }
  for (let k = 1; k <= 7; k++) {
    const y = horizonte + (k * k * (CELDA_PX - horizonte)) / 49;
    c.moveTo(0, y);
    c.lineTo(CELDA_PX, y);
  }
  c.stroke();
}

const ARTES: ((c: Contexto) => void)[] = [
  arteCarrera,
  arteChevrones,
  arteDamero,
  arteOndas,
  arteEstrellas,
  arteRayasFinas,
  arteMemphis,
  arteRejilla,
];

// ---------- desgaste común (color, altura y brillo a la vez) ----------

/** Pegatina rectangular o redonda: tinta en el color, relieve en la altura y barniz brillante. */
function pegatina(capas: Capas, x: number, y: number, r: number, color: string, redonda: boolean): void {
  const ancho = redonda ? r * 2 : r * 2.6;
  const alto = r * 2;
  const rellenos = [color, "#a8a8a8", "#d6d6d6"];
  for (let i = 0; i < capas.lista.length; i++) {
    const ctx = capas.lista[i];
    ctx.fillStyle = rellenos[i];
    ctx.beginPath();
    if (redonda) ctx.arc(x, y, r, 0, Math.PI * 2);
    else ctx.rect(x - ancho / 2, y - alto / 2, ancho, alto);
    ctx.fill();
  }
  capas.c.strokeStyle = "rgba(20,20,20,0.5)";
  capas.c.lineWidth = 1.5;
  capas.c.stroke();
}

/** Quemadura de cigarro: mancha oscura con halo pardo, hundida y mate. */
function quemadura(capas: Capas, x: number, y: number, r: number): void {
  rellenarRadial(capas.c, x, y, r * 1.6, "rgba(15,8,4,0.95)", "rgba(30,15,6,0.85)", "rgba(110,70,35,0)");
  rellenarRadial(capas.h, x, y, r, "rgba(0,0,0,0.9)", "rgba(0,0,0,0.55)", "rgba(0,0,0,0)");
  rellenarRadial(capas.g, x, y, r * 1.6, "rgba(0,0,0,0.9)", "rgba(0,0,0,0.6)", "rgba(0,0,0,0)");
}

/** Rayones en las tres capas con la misma semilla: salen en el mismo sitio (surco mate y claro). */
function rayar(capas: Capas, ancho: number, alto: number, semilla: number, cantidad: number): void {
  aplicarRayones(capas.c, ancho, alto, semilla, cantidad, "#ffffff");
  aplicarRayones(capas.h, ancho, alto, semilla, cantidad, "#000000");
  aplicarRayones(capas.g, ancho, alto, semilla, cantidad, "#000000");
}

/** Roces de pintura en una zona: trazos claros en el color y mates en el brillo. */
function rozar(capas: Capas, x: number, y: number, ancho: number, alto: number, semilla: number, cantidad: number): void {
  capas.c.save();
  capas.g.save();
  capas.c.translate(x, y);
  capas.g.translate(x, y);
  aplicarRoces(capas.c, ancho, alto, semilla, cantidad, "#efe8d8");
  aplicarRoces(capas.g, ancho, alto, semilla, cantidad, "#000000");
  capas.c.restore();
  capas.g.restore();
}

/** Suciedad con la misma semilla en color y brillo (la mugre quita brillo). */
function ensuciar(capas: Capas, ancho: number, alto: number, semilla: number, intensidad: number, cargaAbajo: number): void {
  aplicarSuciedad(capas.c, ancho, alto, semilla, intensidad, cargaAbajo);
  aplicarSuciedad(capas.g, ancho, alto, semilla, intensidad, cargaAbajo);
}

function desgastarCelda(capas: Capas, semilla: number): void {
  const azar = generadorAleatorio(semilla);
  for (let i = 0; i < PEGATINAS_POR_CELDA; i++) {
    const color = COLORES_PEGATINA[Math.floor(azar() * COLORES_PEGATINA.length)];
    pegatina(capas, azar() * CELDA_PX, azar() * CELDA_PX, 14 + azar() * 18, color, azar() < 0.5);
  }
  for (let i = 0; i < QUEMADURAS_POR_CELDA; i++) quemadura(capas, azar() * CELDA_PX, azar() * CELDA_PX, 3 + azar() * 3);
  rayar(capas, CELDA_PX, CELDA_PX, semilla + 1, RAYONES_POR_CELDA);
  for (let i = 0; i < CANTOS_MUEBLES.length; i++) {
    const x = ((LADO_M / 2 - CANTOS_MUEBLES[i][0]) / LADO_M) * CELDA_PX;
    const y = (1 - CANTOS_MUEBLES[i][1] / LADO_M) * CELDA_PX;
    rozar(capas, x, y, CELDA_PX - 2 * x, CELDA_PX - y, semilla + SEMILLA_ROCES + i, ROCES_POR_ZONA);
  }
  ensuciar(capas, CELDA_PX, CELDA_PX, semilla + SEMILLA_SUCIEDAD, INTENSIDAD_SUCIEDAD, CARGA_ABAJO_SUCIEDAD);
}

function pintarCelda(capas: Capas, indice: number, escala: number): void {
  const columna = indice % COLUMNAS_ARTE;
  const fila = Math.floor(indice / COLUMNAS_ARTE);
  abrirRegion(capas, columna * CELDA_PX, fila * CELDA_PX, CELDA_PX, CELDA_PX, escala);
  ARTES[indice](capas.c);
  desgastarCelda(capas, SEMILLA_ARTE + indice * 17);
  cerrarRegion(capas);
}

// ---------- paneles de mandos ----------

/** Botón: pocillo oscuro, aro de color y bisel en relieve alrededor del botón de la geometría. */
function dibujarBoton(capas: Capas, x: number, y: number, ctrl: ControlPanel): void {
  const r = ctrl.radio;
  capas.c.fillStyle = "rgba(20,20,20,0.55)";
  capas.c.beginPath();
  capas.c.arc(x, y, r * 1.7, 0, Math.PI * 2);
  capas.c.fill();
  capas.c.strokeStyle = ctrl.color;
  capas.c.lineWidth = r * 0.14;
  capas.c.beginPath();
  capas.c.arc(x, y, r * 1.95, 0, Math.PI * 2);
  capas.c.stroke();
  capas.h.fillStyle = "#464646";
  capas.h.beginPath();
  capas.h.arc(x, y, r * 1.7, 0, Math.PI * 2);
  capas.h.fill();
  const bisel = capas.h.createRadialGradient(x, y, r, x, y, r * 1.55);
  bisel.addColorStop(0, "#e6e6e6");
  bisel.addColorStop(1, "#464646");
  capas.h.fillStyle = bisel;
  capas.h.beginPath();
  capas.h.arc(x, y, r * 1.55, 0, Math.PI * 2);
  capas.h.fill();
}

/** Palanca: placa metálica con cuatro tornillos en relieve y hueco redondo para el vástago. */
function dibujarPalanca(capas: Capas, x: number, y: number, ctrl: ControlPanel): void {
  const lado = ctrl.radio * 3.6;
  const mitad = lado / 2;
  capas.c.fillStyle = "#8f8f93";
  capas.c.fillRect(x - mitad, y - mitad, lado, lado);
  capas.c.strokeStyle = "rgba(20,20,20,0.6)";
  capas.c.lineWidth = ctrl.radio * 0.1;
  capas.c.strokeRect(x - mitad, y - mitad, lado, lado);
  capas.h.fillStyle = "#b8b8b8";
  capas.h.fillRect(x - mitad, y - mitad, lado, lado);
  capas.g.fillStyle = "#e0e0e0";
  capas.g.fillRect(x - mitad, y - mitad, lado, lado);
  const tornillo = ctrl.radio * 0.2;
  const esquina = mitad * 0.8;
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sy = -1; sy <= 1; sy += 2) {
      capas.h.fillStyle = "#303030";
      capas.h.beginPath();
      capas.h.arc(x + sx * esquina, y + sy * esquina, tornillo, 0, Math.PI * 2);
      capas.h.fill();
      capas.c.fillStyle = "#55555a";
      capas.c.beginPath();
      capas.c.arc(x + sx * esquina, y + sy * esquina, tornillo, 0, Math.PI * 2);
      capas.c.fill();
    }
  }
  capas.h.fillStyle = "#505050";
  capas.h.beginPath();
  capas.h.arc(x, y, ctrl.radio * 1.4, 0, Math.PI * 2);
  capas.h.fill();
}

/** Dibuja los controles y las quemaduras en metros (el origen es la esquina de la franja). */
function dibujarControles(capas: Capas, panel: PanelMandos, semilla: number): void {
  for (let i = 0; i < capas.lista.length; i++) {
    capas.lista[i].save();
    capas.lista[i].scale(ANCHO_ATLAS / panel.ancho, ALTO_PANEL_PX / panel.fondo);
  }
  for (let i = 0; i < panel.controles.length; i++) {
    const ctrl = panel.controles[i];
    const x = ctrl.x + panel.ancho / 2;
    const y = ctrl.t * panel.fondo;
    if (ctrl.tipo === "palanca") dibujarPalanca(capas, x, y, ctrl);
    else dibujarBoton(capas, x, y, ctrl);
  }
  const azar = generadorAleatorio(semilla);
  for (let i = 0; i < QUEMADURAS_PANEL; i++) quemadura(capas, azar() * panel.ancho, azar() * panel.fondo, 0.002 + azar() * 0.003);
  for (let i = 0; i < capas.lista.length; i++) capas.lista[i].restore();
}

function pintarPanel(capas: Capas, indice: number, panel: PanelMandos, escala: number): void {
  const y0 = FILAS_ARTE * CELDA_PX + indice * ALTO_PANEL_PX;
  const semilla = SEMILLA_PANEL + indice * 31;
  abrirRegion(capas, 0, y0, ANCHO_ATLAS, ALTO_PANEL_PX, escala);
  const fondo = capas.c.createLinearGradient(0, 0, 0, ALTO_PANEL_PX);
  fondo.addColorStop(0, "#e6e0d0");
  fondo.addColorStop(1, "#bdb6a4");
  capas.c.fillStyle = fondo;
  capas.c.fillRect(0, 0, ANCHO_ATLAS, ALTO_PANEL_PX);
  capas.c.strokeStyle = "#7a7466";
  capas.c.lineWidth = 3;
  capas.c.strokeRect(6, 6, ANCHO_ATLAS - 12, ALTO_PANEL_PX - 12);
  dibujarControles(capas, panel, semilla);
  rayar(capas, ANCHO_ATLAS, ALTO_PANEL_PX, semilla + 1, RAYONES_PANEL);
  rozar(capas, 0, 0, ANCHO_ATLAS, ALTO_PANEL_PX, semilla + SEMILLA_ROCES, ROCES_PANEL);
  ensuciar(capas, ANCHO_ATLAS, ALTO_PANEL_PX, semilla + SEMILLA_SUCIEDAD, INTENSIDAD_SUCIEDAD * 0.6, 0);
  cerrarRegion(capas);
}

// ---------- atlas ----------

function pintarAtlas(movil: boolean, paneles: PanelMandos[]): Pintado {
  const escala = movil ? ESCALA_MOVIL : 1;
  const ancho = Math.round(ANCHO_ATLAS * escala);
  const alto = Math.round(ALTO_ATLAS * escala);
  const capas = crearCapas(ancho, alto, escala);
  for (let i = 0; i < NUM_ARTES; i++) pintarCelda(capas, i, escala);
  for (let i = 0; i < paneles.length && i < NUM_PANELES; i++) pintarPanel(capas, i, paneles[i], escala);
  return {
    color: capas.c.canvas,
    normal: normalDesdeAltura(capas.h.canvas, FUERZA_NORMAL),
    rough: invertir(capas.g.canvas, RUGOSIDAD_MINIMA_PX),
  };
}

function atlasPintado(movil: boolean, paneles: PanelMandos[]): Pintado {
  if (!pintado) pintado = pintarAtlas(movil, paneles);
  return pintado;
}

/** Crea (o recupera de la caché) las tres texturas del arte del salón. `movil` pinta a la mitad de resolución. */
export function crearArteSalon(movil: boolean, paneles: PanelMandos[]): ArteSalon {
  const sufijo = movil ? "movil" : "escritorio";
  function fabricarColor(): HTMLCanvasElement {
    return atlasPintado(movil, paneles).color;
  }
  function fabricarNormal(): HTMLCanvasElement {
    return atlasPintado(movil, paneles).normal;
  }
  function fabricarRough(): HTMLCanvasElement {
    return atlasPintado(movil, paneles).rough;
  }
  const color = texturaProc(`salon-arte-color-${sufijo}`, "color", fabricarColor);
  const normal = texturaProc(`salon-arte-normal-${sufijo}`, "normal", fabricarNormal);
  const rough = texturaProc(`salon-arte-rough-${sufijo}`, "rough", fabricarRough);
  // los lienzos de trabajo ya están en las texturas: se sueltan para que los recoja el GC
  pintado = null;
  return {
    color,
    normal,
    rough,
    destruir(): void {
      color.dispose();
      normal.dispose();
      rough.dispose();
    },
  };
}
