// Dibujos suaves en canvas 2D de la máquina protagonista (marquesina, panel de mandos, rejilla, luz de monedas).
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace, type Texture } from "three";
import { ARTE, PERFIL_LATERAL, RUGOSIDAD, TORNILLO } from "./maquina-constantes";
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

type Ctx = CanvasRenderingContext2D;
export type Dibujo = (ctx: Ctx, ancho: number, alto: number) => void;

const ANISOTROPIA = 8;

/** Textura de canvas con filtro lineal, mipmaps y anisotropía (sin aspecto pixelado). */
export function crearTexturaSuave(ancho: number, alto: number, dibujar: Dibujo): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No hay contexto 2D");
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = "high";
  dibujar(ctx, ancho, alto);
  const textura = new CanvasTexture(canvas);
  textura.magFilter = LinearFilter;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = ANISOTROPIA;
  textura.colorSpace = SRGBColorSpace;
  return textura;
}

/** Familia de Bungee Inline tal como la sirve next/font (variable CSS --font-bungee-inline). */
function familiaBungee(): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-bungee-inline").trim();
  return v ? `${v}, sans-serif` : "sans-serif";
}

/** Espera a que Bungee Inline esté lista antes de pintar texto con ella. */
export async function esperarFuenteBungee(): Promise<void> {
  try {
    await document.fonts.load(`40px ${familiaBungee().split(",")[0].trim()}`);
  } catch {
    /* sin la fuente se usa el fallback sans-serif */
  }
}

/** Generador pseudoaleatorio con semilla: los dibujos no cambian al repintar. */
function crearAleatorio(semilla: number): () => number {
  let estado = semilla;
  return () => {
    estado = (estado * 1103515245 + 12345) % 2147483648;
    return estado / 2147483648;
  };
}

function rectRedondeado(ctx: Ctx, x: number, y: number, ancho: number, alto: number, radio: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, ancho, alto, radio);
}

/** Ficha de Nico en vector: moneda dorada con aro, círculo interior, brillo y una N. */
function pintarFicha(ctx: Ctx, cx: number, cy: number, radio: number): void {
  const metal = ctx.createRadialGradient(cx - radio * 0.35, cy - radio * 0.4, radio * 0.1, cx, cy, radio);
  metal.addColorStop(0, "#f3e2ad");
  metal.addColorStop(0.6, "#d3b36a");
  metal.addColorStop(1, "#9a7632");
  ctx.fillStyle = metal;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fill();

  ctx.lineWidth = radio * 0.05;
  ctx.strokeStyle = "#7a5a26";
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.97, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.78, 0, Math.PI * 2);
  ctx.stroke();

  // Brillo en arco arriba a la izquierda
  ctx.lineWidth = radio * 0.06;
  ctx.strokeStyle = "rgba(255, 250, 225, 0.65)";
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.88, Math.PI * 1.05, Math.PI * 1.45);
  ctx.stroke();

  ctx.font = `${radio * 1.0}px ${familiaBungee()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#6b4a1c";
  ctx.fillText("N", cx, cy + radio * 0.06);
}

/** Marquesina 512x280: degradado morado apagado, círculos suaves, la ficha de Nico y su nombre. */
export function dibujarMarquesina(ctx: Ctx, ancho: number, alto: number): void {
  const fondo = ctx.createLinearGradient(0, 0, ancho, alto);
  fondo.addColorStop(0, "#241c33");
  fondo.addColorStop(1, "#5b4a78");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);

  // Círculos concéntricos tenues detrás de la ficha
  const cxFicha = alto * 0.5;
  const cy = alto / 2;
  ctx.strokeStyle = "rgba(236, 228, 212, 0.10)";
  ctx.lineWidth = 3;
  for (let i = 1; i <= 5; i++) {
    ctx.beginPath();
    ctx.arc(cxFicha, cy, alto * (0.34 + i * 0.16), 0, Math.PI * 2);
    ctx.stroke();
  }

  pintarFicha(ctx, cxFicha, cy, alto * 0.34);

  // Nombre ajustado al hueco que queda a la derecha
  const familia = familiaBungee();
  const xTexto = ancho - 28;
  const hueco = xTexto - (cxFicha + alto * 0.34 + 36);
  ctx.font = `100px ${familia}`;
  const medido = ctx.measureText("NICO").width;
  const tamano = Math.min(120, (hueco / medido) * 100);
  ctx.font = `${tamano}px ${familia}`;
  ctx.textAlign = "right";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ece4d4";
  ctx.fillText("NICO", xTexto, cy - 10);

  const linea = ctx.createLinearGradient(xTexto - hueco, 0, xTexto, 0);
  linea.addColorStop(0, "rgba(201, 168, 106, 0)");
  linea.addColorStop(1, "#c9a86a");
  ctx.fillStyle = linea;
  ctx.fillRect(xTexto - hueco, cy + tamano * 0.5 + 4, hueco, 5);
}

/** Relámpago en zigzag de (x0, y0) a (x1, y1) con brillo azul. */
function pintarRelampago(ctx: Ctx, x0: number, y0: number, x1: number, y1: number, aleatorio: () => number): void {
  const pasos = 7;
  const dx = x1 - x0;
  const dy = y1 - y0;
  const largo = Math.hypot(dx, dy);
  const nx = -dy / largo;
  const ny = dx / largo;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  for (let i = 1; i < pasos; i++) {
    const t = i / pasos;
    const desvio = (aleatorio() - 0.5) * largo * 0.16;
    ctx.lineTo(x0 + dx * t + nx * desvio, y0 + dy * t + ny * desvio);
  }
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

/** Trasera de un coche genérico: carrocería, luneta, pilotos y matrícula en blanco. */
function pintarCoche(ctx: Ctx, cx: number, base: number): void {
  ctx.fillStyle = "rgba(0, 0, 0, 0.45)";
  ctx.beginPath();
  ctx.ellipse(cx, base + 6, 190, 18, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ruedas
  ctx.fillStyle = "#0a0b0f";
  rectRedondeado(ctx, cx - 150, base - 52, 44, 58, 10);
  ctx.fill();
  rectRedondeado(ctx, cx + 106, base - 52, 44, 58, 10);
  ctx.fill();

  // Cabina
  const cabina = ctx.createLinearGradient(0, base - 130, 0, base - 70);
  cabina.addColorStop(0, "#dfe2e7");
  cabina.addColorStop(1, "#9aa0aa");
  ctx.fillStyle = cabina;
  ctx.beginPath();
  ctx.moveTo(cx - 105, base - 70);
  ctx.lineTo(cx - 78, base - 128);
  ctx.quadraticCurveTo(cx, base - 140, cx + 78, base - 128);
  ctx.lineTo(cx + 105, base - 70);
  ctx.closePath();
  ctx.fill();

  // Luneta con un reflejo azulado
  const luneta = ctx.createLinearGradient(0, base - 122, 0, base - 78);
  luneta.addColorStop(0, "#2a3a5c");
  luneta.addColorStop(1, "#10131d");
  ctx.fillStyle = luneta;
  ctx.beginPath();
  ctx.moveTo(cx - 88, base - 78);
  ctx.lineTo(cx - 66, base - 118);
  ctx.quadraticCurveTo(cx, base - 128, cx + 66, base - 118);
  ctx.lineTo(cx + 88, base - 78);
  ctx.closePath();
  ctx.fill();

  // Carrocería baja
  const carroceria = ctx.createLinearGradient(0, base - 80, 0, base);
  carroceria.addColorStop(0, "#cfd2d8");
  carroceria.addColorStop(0.55, "#8d939d");
  carroceria.addColorStop(1, "#5a5f69");
  ctx.fillStyle = carroceria;
  rectRedondeado(ctx, cx - 165, base - 80, 330, 66, 22);
  ctx.fill();

  // Pilotos con brillo cálido
  ctx.save();
  ctx.shadowColor = "rgba(255, 110, 50, 0.9)";
  ctx.shadowBlur = 22;
  const piloto = ctx.createLinearGradient(0, base - 66, 0, base - 40);
  piloto.addColorStop(0, "#ff7a3d");
  piloto.addColorStop(1, "#c4301f");
  ctx.fillStyle = piloto;
  rectRedondeado(ctx, cx - 158, base - 66, 84, 26, 8);
  ctx.fill();
  rectRedondeado(ctx, cx + 74, base - 66, 84, 26, 8);
  ctx.fill();
  ctx.restore();

  // Matrícula en blanco y parachoques
  ctx.fillStyle = "#f2f0ea";
  rectRedondeado(ctx, cx - 36, base - 60, 72, 24, 4);
  ctx.fill();
  ctx.fillStyle = "#23262d";
  rectRedondeado(ctx, cx - 150, base - 20, 300, 20, 8);
  ctx.fill();
}

/** Panel de mandos 1024x384: relámpagos azul claro y un coche genérico. Arriba del canvas = atrás. */
export function dibujarPanelMandos(ctx: Ctx, ancho: number, alto: number): void {
  const cx = ancho / 2;
  const fondo = ctx.createRadialGradient(cx, alto * 0.85, 20, cx, alto * 0.85, ancho * 0.6);
  fondo.addColorStop(0, "#2a5aa8");
  fondo.addColorStop(0.45, "#13264f");
  fondo.addColorStop(1, "#080d1c");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);

  // Relámpagos que salen del coche hacia los bordes
  const aleatorio = crearAleatorio(11);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "#4f9dff";
  ctx.shadowBlur = 16;
  const relampagos = 11;
  for (let i = 0; i < relampagos; i++) {
    const angulo = Math.PI + (i / (relampagos - 1)) * Math.PI + (aleatorio() - 0.5) * 0.2;
    const largo = ancho * (0.28 + aleatorio() * 0.22);
    ctx.lineWidth = 2 + aleatorio() * 3;
    ctx.strokeStyle = i % 2 === 0 ? "#dff2ff" : "#9fd2ff";
    pintarRelampago(ctx, cx, alto * 0.9, cx + Math.cos(angulo) * largo, alto * 0.9 + Math.sin(angulo) * largo * 0.8, aleatorio);
  }
  ctx.restore();

  pintarCoche(ctx, cx, alto - 22);
}

/** Luz roja «25» del hueco de monedas. */
export function dibujarLuzMonedas(ctx: Ctx, ancho: number, alto: number): void {
  ctx.fillStyle = "#3a0a0a";
  ctx.fillRect(0, 0, ancho, alto);
  ctx.fillStyle = "#ff4a3d";
  ctx.font = `${alto * 0.7}px ${familiaBungee()}`;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("25", ancho / 2, alto / 2 + 1);
}

/** Juego de tres texturas procedimentales que comparten un mismo material. */
export interface TexturasProc {
  color: Texture;
  normal: Texture;
  rough: Texture;
}

interface BandaLateral {
  desvio: number;
  grosor: number;
  color: string;
}

/** Bandas del vinilo, de arriba abajo en el eje girado del dibujo. */
const BANDAS_LATERAL: readonly BandaLateral[] = [
  { desvio: -300, grosor: 170, color: "#13264f" },
  { desvio: -120, grosor: 80, color: "#2a62c9" },
  { desvio: -20, grosor: 36, color: "#9fd2ff" },
  { desvio: 60, grosor: 150, color: "#c4281c" },
  { desvio: 250, grosor: 40, color: "#13264f" },
];
const GIRO_BANDAS = -0.62;
const ALTURA_ZOCALO = 0.11;

/** Estrella de cinco puntas (pegatina). */
function pintarEstrella(ctx: Ctx, cx: number, cy: number, radio: number, color: string): void {
  const puntas = 5;
  ctx.fillStyle = color;
  ctx.beginPath();
  for (let i = 0; i < puntas * 2; i++) {
    const r = i % 2 === 0 ? radio : radio * 0.42;
    const angulo = -Math.PI / 2 + (i * Math.PI) / puntas;
    const x = cx + Math.cos(angulo) * r;
    const y = cy + Math.sin(angulo) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();
}

/** Pegatina redonda con aro y centro más claro. */
function pintarPegatinaRedonda(ctx: Ctx, cx: number, cy: number, radio: number, color: string, aro: string): void {
  ctx.fillStyle = aro;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(cx, cy, radio * 0.78, 0, Math.PI * 2);
  ctx.fill();
}

/** Quemadura de cigarro: centro negro, borde pardo y halo tostado. */
function pintarQuemadura(ctx: Ctx, cx: number, cy: number, radio: number): void {
  const mancha = ctx.createRadialGradient(cx, cy, 0, cx, cy, radio);
  mancha.addColorStop(0, "rgba(14, 9, 6, 0.95)");
  mancha.addColorStop(0.4, "rgba(30, 18, 10, 0.9)");
  mancha.addColorStop(0.65, "rgba(110, 66, 28, 0.55)");
  mancha.addColorStop(1, "rgba(150, 110, 60, 0)");
  ctx.fillStyle = mancha;
  ctx.beginPath();
  ctx.arc(cx, cy, radio, 0, Math.PI * 2);
  ctx.fill();
}

function pintarBandasLateral(ctx: Ctx, ancho: number, alto: number): void {
  ctx.save();
  ctx.translate(ancho * 0.5, alto * 0.45);
  ctx.rotate(GIRO_BANDAS);
  for (let i = 0; i < BANDAS_LATERAL.length; i++) {
    const banda = BANDAS_LATERAL[i];
    ctx.fillStyle = banda.color;
    ctx.fillRect(-ancho * 2, banda.desvio, ancho * 4, banda.grosor);
    // Reflejo suave en el borde superior de cada banda
    const brillo = ctx.createLinearGradient(0, banda.desvio, 0, banda.desvio + banda.grosor);
    brillo.addColorStop(0, "rgba(255, 255, 255, 0.22)");
    brillo.addColorStop(0.5, "rgba(255, 255, 255, 0)");
    brillo.addColorStop(1, "rgba(0, 0, 0, 0.12)");
    ctx.fillStyle = brillo;
    ctx.fillRect(-ancho * 2, banda.desvio, ancho * 4, banda.grosor);
  }
  ctx.restore();
}

function pintarRelampagosLateral(ctx: Ctx, ancho: number, alto: number): void {
  const azar = generadorAleatorio(ARTE.semillaLateral);
  ctx.save();
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.shadowColor = "#4f9dff";
  ctx.shadowBlur = 24;
  ctx.strokeStyle = "#dff2ff";
  ctx.lineWidth = 7;
  pintarRelampago(ctx, ancho * 0.12, alto * 0.2, ancho * 0.86, alto * 0.34, azar);
  ctx.lineWidth = 4;
  pintarRelampago(ctx, ancho * 0.2, alto * 0.56, ancho * 0.9, alto * 0.7, azar);
  ctx.restore();
}

function pintarPegatinasLateral(ctx: Ctx, ancho: number, alto: number): void {
  pintarEstrella(ctx, ancho * 0.78, alto * 0.1, 46, "#c4281c");
  pintarEstrella(ctx, ancho * 0.22, alto * 0.82, 30, "#e9b83a");
  pintarPegatinaRedonda(ctx, ancho * 0.7, alto * 0.78, 52, "#e9b83a", "#7a5a1a");
  pintarPegatinaRedonda(ctx, ancho * 0.3, alto * 0.08, 34, "#2a62c9", "#ece8df");
  pintarQuemadura(ctx, ancho * 0.58, alto * 0.62, 20);
  pintarQuemadura(ctx, ancho * 0.18, alto * 0.45, 14);
  pintarQuemadura(ctx, ancho * 0.84, alto * 0.5, 16);
}

/** Zócalo oscuro de la parte baja del lateral, con su filo superior. */
function pintarZocaloLateral(ctx: Ctx, ancho: number, alto: number): void {
  const inicio = alto * (1 - ALTURA_ZOCALO);
  const fondo = ctx.createLinearGradient(0, inicio, 0, alto);
  fondo.addColorStop(0, "#23262f");
  fondo.addColorStop(1, "#0d0e12");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, inicio, ancho, alto - inicio);
  ctx.fillStyle = "rgba(200, 200, 210, 0.25)";
  ctx.fillRect(0, inicio, ancho, 3);
}

/** Vinilo del lateral: crema con bandas, relámpagos, pegatinas, quemaduras y desgaste. */
function fabricarLateralColor(): HTMLCanvasElement {
  const [ancho, alto] = ARTE.lateralColor;
  const { canvas, ctx } = crearCanvas(ancho, alto);
  const fondo = ctx.createLinearGradient(0, 0, 0, alto);
  fondo.addColorStop(0, "#f1ecdf");
  fondo.addColorStop(0.6, "#e4ddcc");
  fondo.addColorStop(1, "#cfc7b4");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, ancho, alto);
  pintarBandasLateral(ctx, ancho, alto);
  pintarRelampagosLateral(ctx, ancho, alto);
  pintarZocaloLateral(ctx, ancho, alto);
  pintarPegatinasLateral(ctx, ancho, alto);
  aplicarSuciedad(ctx, ancho, alto, ARTE.semillaLateral + 1, 0.9, 0.85);
  aplicarRoces(ctx, ancho, alto, ARTE.semillaLateral + 2, 180, "#2b2520");
  aplicarRayones(ctx, ancho, alto, ARTE.semillaLateral + 3, 240, "#756c5c");
  return canvas;
}

/** Ajusta la repetición de un juego para que el perfil entero quepa en una sola tesela. */
function repetirUnaVez(juego: TexturasProc, repeticionU: number, repeticionV: number): void {
  juego.color.repeat.set(repeticionU, repeticionV);
  juego.normal.repeat.set(repeticionU, repeticionV);
  juego.rough.repeat.set(repeticionU, repeticionV);
}

/** Texturas del lateral: la UV de la extrusión va en metros, así que se escala al tamaño del perfil. */
export function texturasLateral(): TexturasProc {
  const [anchoRelieve, altoRelieve] = ARTE.lateralRelieve;
  const juego: TexturasProc = {
    color: texturaProc("maquina-lateral-color", "color", fabricarLateralColor),
    normal: texturaProc("maquina-lateral-normal", "normal", () =>
      normalDesdeAltura(crearAltura(anchoRelieve, altoRelieve, ARTE.semillaLateral, { escala: 8, octavas: 4 }), ARTE.fuerzaNormalLateral),
    ),
    rough: texturaProc("maquina-lateral-rough", "rough", () =>
      ruidoRugosidad(anchoRelieve, altoRelieve, ARTE.semillaLateral + 4, RUGOSIDAD.lateral, RUGOSIDAD.variacionLateral),
    ),
  };
  repetirUnaVez(juego, 1 / PERFIL_LATERAL.ancho, 1 / PERFIL_LATERAL.alto);
  return juego;
}

/** Color del metal con cepillado, rayones, roces claros y algo de mugre (se multiplica por el color del material). */
function fabricarMetalColor(): HTMLCanvasElement {
  const lado = ARTE.metal;
  const { canvas, ctx } = crearCanvas(lado, lado);
  const fondo = ctx.createLinearGradient(0, 0, lado, lado);
  fondo.addColorStop(0, "#f0f2f5");
  fondo.addColorStop(0.5, "#d9dbe0");
  fondo.addColorStop(1, "#eceef1");
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, lado, lado);
  // Cepillado: líneas verticales finas de tono alterno
  const azar = generadorAleatorio(ARTE.semillaMetal);
  const lineas = 320;
  ctx.lineWidth = 1;
  for (let i = 0; i < lineas; i++) {
    ctx.globalAlpha = 0.05 + azar() * 0.1;
    ctx.strokeStyle = azar() < 0.5 ? "#ffffff" : "#8d9097";
    const x = azar() * lado;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, lado);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  aplicarRayones(ctx, lado, lado, ARTE.semillaMetal + 1, 90, "#ffffff");
  aplicarRayones(ctx, lado, lado, ARTE.semillaMetal + 2, 60, "#4a4c52");
  aplicarRoces(ctx, lado, lado, ARTE.semillaMetal + 3, 60, "#ffffff");
  aplicarSuciedad(ctx, lado, lado, ARTE.semillaMetal + 4, 0.35, 0.3);
  return canvas;
}

export function texturaMetalColor(): Texture {
  return texturaProc("maquina-metal-color", "color", fabricarMetalColor);
}

/** Cabeza de tornillo: cúpula suave con cruz hundida (mapa de altura). */
function fabricarAlturaTornillo(): HTMLCanvasElement {
  const lado = TORNILLO.tamanoNormal;
  const { canvas, ctx } = crearCanvas(lado, lado);
  const centro = lado / 2;
  ctx.fillStyle = "#404040";
  ctx.fillRect(0, 0, lado, lado);
  const cupula = ctx.createRadialGradient(centro, centro, 0, centro, centro, centro * 0.95);
  cupula.addColorStop(0, "#f0f0f0");
  cupula.addColorStop(1, "#707070");
  ctx.fillStyle = cupula;
  ctx.beginPath();
  ctx.arc(centro, centro, centro * 0.95, 0, Math.PI * 2);
  ctx.fill();
  // Cruz: un trazo ancho y tenue con otro estrecho y oscuro encima para suavizar el borde
  ctx.lineCap = "round";
  const brazo = centro * 0.6;
  const trazos = [
    { ancho: lado * 0.2, color: "rgba(40, 40, 40, 0.35)" },
    { ancho: lado * 0.11, color: "rgba(10, 10, 10, 0.9)" },
  ];
  for (let i = 0; i < trazos.length; i++) {
    ctx.lineWidth = trazos[i].ancho;
    ctx.strokeStyle = trazos[i].color;
    ctx.beginPath();
    ctx.moveTo(centro - brazo, centro);
    ctx.lineTo(centro + brazo, centro);
    ctx.moveTo(centro, centro - brazo);
    ctx.lineTo(centro, centro + brazo);
    ctx.stroke();
  }
  return canvas;
}

export function texturaNormalTornillo(): Texture {
  return texturaProc("maquina-tornillo-normal", "normal", () => normalDesdeAltura(fabricarAlturaTornillo(), TORNILLO.fuerzaNormal));
}

/** Rejilla perforada: agujeros en filas desfasadas sobre `fondo`. */
function pintarAgujeros(ctx: Ctx, lado: number, fondo: string, agujero: string): void {
  const paso = lado / 16;
  const radio = paso * 0.3;
  ctx.fillStyle = fondo;
  ctx.fillRect(0, 0, lado, lado);
  ctx.fillStyle = agujero;
  for (let fila = -1; fila <= 16; fila++) {
    const desfase = fila % 2 === 0 ? 0 : paso / 2;
    for (let columna = -1; columna <= 16; columna++) {
      ctx.beginPath();
      ctx.arc(columna * paso + desfase, fila * paso, radio, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

/** Texturas de la rejilla del altavoz: chapa gris con agujeros que se ven hundidos. */
export function texturasRejilla(): TexturasProc {
  const lado = ARTE.rejilla;
  return {
    color: texturaProc("maquina-rejilla-color", "color", () => {
      const { canvas, ctx } = crearCanvas(lado, lado);
      pintarAgujeros(ctx, lado, "#4a4b50", "#050506");
      return canvas;
    }),
    normal: texturaProc("maquina-rejilla-normal", "normal", () => {
      const { canvas, ctx } = crearCanvas(lado, lado);
      pintarAgujeros(ctx, lado, "#d0d0d0", "#101010");
      return normalDesdeAltura(canvas, ARTE.fuerzaNormalRejilla);
    }),
    rough: texturaProc("maquina-rejilla-rough", "rough", () => ruidoRugosidad(lado, lado, ARTE.semillaRejilla, RUGOSIDAD.metalDesgastado, RUGOSIDAD.variacionLateral)),
  };
}

/** Grano fino de goma para el fuelle, el guardapolvo y la moldura. */
export function texturaNormalCaucho(): Texture {
  return texturaProc("maquina-caucho-normal", "normal", () =>
    normalDesdeAltura(crearAltura(128, 128, ARTE.semillaCaucho, { escala: 16, octavas: 3 }), ARTE.fuerzaNormalCaucho),
  );
}
