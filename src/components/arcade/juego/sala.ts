// Sala del salón recreativo: fachada de noche, puertas, local, luces y AO horneado.
// Look limpio (oficina de los 80): materiales estándar, geometría estática fusionada por
// material y texturas dibujadas en canvas 2D con filtro lineal y mipmaps.
import {
  CanvasTexture,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  NoColorSpace,
  PlaneGeometry,
  PointLight,
  RepeatWrapping,
  SpotLight,
  SRGBColorSpace,
  Vector2,
} from "three";
import type { BufferGeometry, Material, MeshStandardMaterialParameters, Texture } from "three";
import { acumularLocal, caja, cilindro, crearAcumuladores, fusionarYLiberar, tono, uvDeCelda } from "./sala-decor";
import type { Acumuladores } from "./sala-decor";
import {
  AO,
  ATLAS_ROTULOS,
  COLORES,
  DESGASTE_SALA,
  FACHADA,
  HUELLAS,
  HUELLAS_FIJAS,
  LUCES,
  MATERIALES_PBR,
  PANEL_LUZ_HDR,
  PUERTA,
  SOMBRA_CONTACTO,
  TECHO_PLACA,
} from "./sala-constantes";
import type { Celda } from "./sala-constantes";
import { cargarPBR } from "./cargador-pbr";
import { crearCristal, juntasEscaparate, juntasHoja, tornillosEscaparate } from "./cristal-sala";
import { parchearPanel } from "./paneles-luz";
import { PUESTOS_PLANTA } from "./plantas-constantes";
import { desgastarCelda, relieveDesgaste } from "./sala-desgaste";
import { crearExterior } from "./exterior";
import { crearMapasSuperficie, parchearSuperficie } from "./superficies-sala";
import { escribirCentrado } from "./exterior-arte";
import { ES_MOVIL, SOMBRA_MAPA } from "./constantes";
import { COLOCACIONES, LOCAL } from "./plano";
import type { Sala } from "./tipos";

type Pintor = (ctx: CanvasRenderingContext2D, ancho: number, alto: number) => void;

const PI = Math.PI;

// ---------------------------------------------------------------------------
// Recursos y utilidades generales
// ---------------------------------------------------------------------------

/** Textura cuyo dibujo depende de una fuente: se repinta cuando la fuente está lista. */
interface Repintable {
  textura: CanvasTexture;
  pintar: Pintor;
}

/** Todo lo que hay que liberar en destruir(). */
interface Recursos {
  geometrias: BufferGeometry[];
  materiales: Material[];
  texturas: Texture[];
  repintables: Repintable[];
  luces: DirectionalLight[];
}

interface Materiales {
  suelo: MeshStandardMaterial;
  friso: MeshStandardMaterial;
  pared: MeshStandardMaterial;
  liso: MeshStandardMaterial;
  metal: MeshStandardMaterial;
  laton: MeshStandardMaterial;
  techo: MeshStandardMaterial;
  panelLuz: MeshBasicMaterial;
  rotulos: MeshStandardMaterial;
  salida: MeshStandardMaterial;
  cristal: MeshPhysicalMaterial;
}

function crearAzar(semilla: number): () => number {
  let s = semilla >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function easeInOutCubic(p: number): number {
  return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
}

function estandar(r: Recursos, parametros: MeshStandardMaterialParameters): MeshStandardMaterial {
  const material = new MeshStandardMaterial({ metalness: 0, ...parametros });
  r.materiales.push(material);
  return material;
}

/** Fusiona geometrías con los mismos atributos y libera las originales. */
function fusionar(r: Recursos, geometrias: BufferGeometry[]): BufferGeometry {
  const fusion = fusionarYLiberar(geometrias);
  r.geometrias.push(fusion);
  return fusion;
}

function fusionada(r: Recursos, grupo: Group, geometrias: BufferGeometry[], material: Material, sombra: boolean, recibe: boolean): Mesh {
  const malla = new Mesh(fusionar(r, geometrias), material);
  malla.castShadow = sombra;
  malla.receiveShadow = recibe;
  grupo.add(malla);
  return malla;
}

function mallaSimple(r: Recursos, grupo: Group, geometria: BufferGeometry, material: Material): Mesh {
  r.geometrias.push(geometria);
  const malla = new Mesh(geometria, material);
  grupo.add(malla);
  return malla;
}

// ---------------------------------------------------------------------------
// Texturas de canvas
// ---------------------------------------------------------------------------

const ANISOTROPIA_ESCRITORIO = 8;
const ANISOTROPIA_MOVIL = 4;

interface OpcionesTextura {
  /** Textura de color (sRGB). Falso para mapas de datos como el AO. */
  color?: boolean;
  repetir?: boolean;
  /** Se repinta cuando la fuente de los rótulos está lista. */
  conTexto?: boolean;
}

function crearTextura(r: Recursos, ancho: number, alto: number, pintar: Pintor, anisotropia: number, op: OpcionesTextura = {}): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No hay contexto 2D");
  ctx.imageSmoothingEnabled = true;
  pintar(ctx, ancho, alto);
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = op.color === false ? NoColorSpace : SRGBColorSpace;
  textura.anisotropy = anisotropia;
  if (op.repetir) {
    textura.wrapS = RepeatWrapping;
    textura.wrapT = RepeatWrapping;
  }
  r.texturas.push(textura);
  if (op.conTexto) r.repintables.push({ textura, pintar });
  return textura;
}

function repintar(item: Repintable): void {
  const canvas = item.textura.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  item.pintar(ctx, canvas.width, canvas.height);
  item.textura.needsUpdate = true;
}

let familiaBungeeCache: string | null = null;

/** Familia de Bungee Inline tal como la sirve next/font (variable CSS --font-bungee-inline). */
function familiaBungee(): string {
  if (familiaBungeeCache === null) {
    const v = getComputedStyle(document.documentElement).getPropertyValue("--font-bungee-inline").trim();
    familiaBungeeCache = v ? `${v}, sans-serif` : '"Bungee Inline", sans-serif';
  }
  return familiaBungeeCache;
}

/** Espera a que Bungee Inline esté descargada antes de pintar los rótulos. */
async function esperarBungee(): Promise<void> {
  try {
    await document.fonts.load(`40px ${familiaBungee()}`);
  } catch {
    /* sin la fuente se usa el fallback sans-serif */
  }
}

function rect(ctx: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

/** Añade ruido fino de luminosidad (±amplitud) a todo el canvas. */
function ruido(ctx: CanvasRenderingContext2D, ancho: number, alto: number, amplitud: number, azar: () => number): void {
  const imagen = ctx.getImageData(0, 0, ancho, alto);
  const d = imagen.data;
  for (let i = 0; i < d.length; i += 4) {
    const n = (azar() - 0.5) * 2 * amplitud;
    d[i] += n;
    d[i + 1] += n;
    d[i + 2] += n;
  }
  ctx.putImageData(imagen, 0, 0);
}

/** Escribe un texto centrado, reduciendo el cuerpo hasta que cabe en `anchoMax`. */
function texto(ctx: CanvasRenderingContext2D, cadena: string, color: string, x: number, y: number, anchoMax: number, pxMax: number): void {
  escribirCentrado(ctx, cadena, familiaBungee(), color, x, y, anchoMax, pxMax);
}

// --- Superficies repetidas ---

type Forma = (ctx: CanvasRenderingContext2D, tam: number) => void;

const FORMAS_MOQUETA: Forma[] = [
  (ctx, tam) => {
    ctx.beginPath();
    ctx.moveTo(0, -tam * 0.6);
    ctx.lineTo(tam * 0.55, tam * 0.4);
    ctx.lineTo(-tam * 0.55, tam * 0.4);
    ctx.closePath();
    ctx.fill();
  },
  (ctx, tam) => {
    ctx.lineWidth = 5;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(-tam, 0);
    for (let k = 1; k <= 5; k++) ctx.lineTo(-tam + (k * tam * 2) / 5, k % 2 === 0 ? 0 : -tam * 0.4);
    ctx.stroke();
  },
  (ctx, tam) => {
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(0, 0, tam * 0.4, 0, PI * 2);
    ctx.stroke();
  },
];

/** Moqueta de salón recreativo: fondo azul grisáceo con formas de poco contraste, sin costuras. */
const pintarMoqueta: Pintor = (ctx, w, h) => {
  const azar = crearAzar(23);
  rect(ctx, COLORES.moqueta, 0, 0, w, h);
  ctx.globalAlpha = 0.55;
  for (let i = 0; i < 46; i++) {
    const color = COLORES.moquetaFormas[i % COLORES.moquetaFormas.length];
    const x = azar() * w;
    const y = azar() * h;
    const tam = 18 + azar() * 26;
    const giro = azar() * PI * 2;
    const forma = FORMAS_MOQUETA[i % FORMAS_MOQUETA.length];
    ctx.fillStyle = color;
    ctx.strokeStyle = color;
    for (let dx = -w; dx <= w; dx += w) {
      for (let dy = -h; dy <= h; dy += h) {
        ctx.save();
        ctx.translate(x + dx, y + dy);
        ctx.rotate(giro);
        forma(ctx, tam);
        ctx.restore();
      }
    }
  }
  ctx.globalAlpha = 1;
  ruido(ctx, w, h, 6, azar);
};

/** Friso de madera laminada: 8 tablas verticales por metro con veta y juntas a tope. */
const pintarFriso: Pintor = (ctx, w, h) => {
  const azar = crearAzar(5);
  const tabla = w / 8;
  for (let i = 0; i < 8; i++) {
    rect(ctx, tono(COLORES.friso, 0.66 + azar() * 0.14), i * tabla, 0, tabla, h);
    for (let k = 0; k < 9; k++) {
      ctx.globalAlpha = 0.09;
      rect(ctx, azar() < 0.5 ? "#000000" : "#ffffff", i * tabla + 3 + azar() * (tabla - 6), azar() * h * 0.4, 1.5, h * (0.3 + azar() * 0.6));
    }
    ctx.globalAlpha = 1;
    rect(ctx, tono(COLORES.friso, 0.6), i * tabla, 0, 2, h);
    rect(ctx, tono(COLORES.friso, 0.7), i * tabla, azar() * h, tabla, 1.5);
  }
  ruido(ctx, w, h, 5, azar);
};

/** Placa de techo acústica: perforaciones, junta hundida con sombra en dos lados y filo claro en los otros dos. */
const pintarTecho: Pintor = (ctx, w, h) => {
  const t = TECHO_PLACA;
  const azar = crearAzar(17);
  rect(ctx, COLORES.techo, 0, 0, w, h);
  ctx.fillStyle = COLORES.perforacionTecho;
  for (let fila = 0; fila * t.paso < h; fila++) {
    for (let col = 0; col * t.paso < w; col++) {
      ctx.globalAlpha = 0.2 + azar() * 0.3;
      ctx.beginPath();
      ctx.arc((col + 0.5 + (fila % 2) * 0.5) * t.paso, (fila + 0.5) * t.paso, t.radioPerforacion * (0.6 + azar() * 0.8), 0, PI * 2);
      ctx.fill();
    }
  }
  ctx.globalAlpha = 1;
  ruido(ctx, w, h, 5, azar);
  // Sombra de la junta: degradado desde el borde derecho e inferior hacia dentro
  const sombraX = ctx.createLinearGradient(w, 0, w - t.sombra, 0);
  const sombraY = ctx.createLinearGradient(0, h, 0, h - t.sombra);
  const lados = [sombraX, sombraY];
  for (let i = 0; i < lados.length; i++) {
    lados[i].addColorStop(0, `rgba(0,0,0,${t.opacidadSombra})`);
    lados[i].addColorStop(1, "rgba(0,0,0,0)");
  }
  ctx.fillStyle = sombraX;
  ctx.fillRect(w - t.sombra, 0, t.sombra, h);
  ctx.fillStyle = sombraY;
  ctx.fillRect(0, h - t.sombra, w, t.sombra);
  // Ranura oscura y filo claro en los lados opuestos
  rect(ctx, COLORES.rejillaTecho, 0, h - t.junta, w, t.junta);
  rect(ctx, COLORES.rejillaTecho, w - t.junta, 0, t.junta, h);
  ctx.globalAlpha = t.opacidadFilo;
  rect(ctx, "#ffffff", 0, 0, w, t.filo);
  rect(ctx, "#ffffff", 0, 0, t.filo, h);
  ctx.globalAlpha = 1;
};

// --- AO horneado del suelo: huellas de muebles difuminadas y franja junto a las paredes ---

function degradadoBorde(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, w: number, h: number, x: number, y: number): void {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, `rgba(0,0,0,${SOMBRA_CONTACTO.paredBorde})`);
  g.addColorStop(SOMBRA_CONTACTO.mitadFranja, `rgba(0,0,0,${SOMBRA_CONTACTO.paredMedio})`);
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
}

/**
 * Sombra de contacto de un objeto en planta (centro, ancho y fondo en metros, giro en Y): una capa ancha y suave
 * y otra estrecha y densa pegada al objeto. Con ctx.filter desenfoca; sin él apila rectángulos translúcidos.
 */
function dibujarSombraContacto(ctx: CanvasRenderingContext2D, x: number, z: number, ancho: number, fondo: number, giroY: number, px: number, conFiltro: boolean): void {
  const capas = [SOMBRA_CONTACTO.ancha, SOMBRA_CONTACTO.estrecha];
  for (let i = 0; i < capas.length; i++) {
    const capa = capas[i];
    const w = (ancho + capa.margen * 2) * px;
    const h = (fondo + capa.margen * 2) * px;
    ctx.save();
    ctx.translate((x + LOCAL.semiancho) * px, (z + LOCAL.largo) * px);
    ctx.rotate(-giroY);
    if (conFiltro) {
      ctx.filter = `blur(${capa.desenfoque * px}px)`;
      ctx.fillStyle = `rgba(0,0,0,${capa.opacidad})`;
      ctx.fillRect(-w / 2, -h / 2, w, h);
    } else {
      ctx.fillStyle = `rgba(0,0,0,${capa.opacidad / SOMBRA_CONTACTO.capasSinFiltro})`;
      for (let k = 0; k < SOMBRA_CONTACTO.capasSinFiltro; k++) {
        const g = (k / SOMBRA_CONTACTO.capasSinFiltro) * capa.desenfoque * px;
        ctx.fillRect(-w / 2 + g, -h / 2 + g, w - g * 2, h - g * 2);
      }
    }
    ctx.restore();
  }
}

const pintarAO: Pintor = (ctx, w, h) => {
  rect(ctx, "#ffffff", 0, 0, w, h);
  const px = w / (LOCAL.semiancho * 2);
  const franja = AO.franjaPared * px;
  degradadoBorde(ctx, 0, 0, franja, 0, franja, h, 0, 0);
  degradadoBorde(ctx, w, 0, w - franja, 0, franja, h, w - franja, 0);
  degradadoBorde(ctx, 0, 0, 0, franja, w, franja, 0, 0);
  degradadoBorde(ctx, 0, h, 0, h - franja, w, franja, 0, h - franja);
  const conFiltro = "filter" in ctx;
  for (let i = 0; i < COLOCACIONES.length; i++) {
    const c = COLOCACIONES[i];
    const huella = HUELLAS[c.silueta];
    dibujarSombraContacto(ctx, c.x, c.z, huella.ancho, huella.fondo, c.giroY, px, conFiltro);
  }
  for (let i = 0; i < HUELLAS_FIJAS.length; i++) {
    const f = HUELLAS_FIJAS[i];
    dibujarSombraContacto(ctx, f.x, f.z, f.ancho, f.fondo, 0, px, conFiltro);
  }
  for (let i = 0; i < PUESTOS_PLANTA.length; i++) {
    const p = PUESTOS_PLANTA[i];
    const lado = SOMBRA_CONTACTO.radioMaceta * 2 * p.escala;
    dibujarSombraContacto(ctx, p.x, p.z, lado, lado, 0, px, conFiltro);
  }
};

// --- Rótulos (Bungee Inline) ---

/** Placa lisa con borde interior y un texto. */
function pintarPlaca(ctx: CanvasRenderingContext2D, c: Celda, cadena: string, fondo: string, tinta: string): void {
  rect(ctx, fondo, c.x, c.y, c.w, c.h);
  ctx.strokeStyle = tinta;
  ctx.globalAlpha = 0.55;
  ctx.lineWidth = Math.max(2, c.h * 0.04);
  ctx.strokeRect(c.x + c.h * 0.1, c.y + c.h * 0.1, c.w - c.h * 0.2, c.h - c.h * 0.2);
  ctx.globalAlpha = 1;
  texto(ctx, cadena, tinta, c.x + c.w / 2, c.y + c.h * 0.54, c.w - c.h * 0.7, c.h * 0.5);
}

/** Cartel de marfil con adornos dorados a los lados. */
function pintarCartel(ctx: CanvasRenderingContext2D, c: Celda, cadena: string): void {
  pintarPlaca(ctx, c, cadena, COLORES.cartel, COLORES.textoCartel);
  for (let lado = 0; lado < 2; lado++) {
    ctx.save();
    ctx.translate(c.x + (lado === 0 ? c.h * 0.4 : c.w - c.h * 0.4), c.y + c.h / 2);
    ctx.rotate(PI / 4);
    rect(ctx, COLORES.dorado, -c.h * 0.07, -c.h * 0.07, c.h * 0.14, c.h * 0.14);
    ctx.restore();
  }
}

function pintarCambio(ctx: CanvasRenderingContext2D, c: Celda): void {
  rect(ctx, COLORES.oscuro, c.x, c.y, c.w, c.h);
  ctx.strokeStyle = COLORES.dorado;
  ctx.lineWidth = 5;
  ctx.strokeRect(c.x + 12, c.y + 12, c.w - 24, c.h - 24);
  ctx.fillStyle = COLORES.dorado;
  ctx.beginPath();
  ctx.arc(c.x + c.w / 2, c.y + c.h * 0.33, c.h * 0.17, 0, PI * 2);
  ctx.fill();
  ctx.strokeStyle = tono(COLORES.dorado, 0.7);
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.arc(c.x + c.w / 2, c.y + c.h * 0.33, c.h * 0.12, 0, PI * 2);
  ctx.stroke();
  texto(ctx, "CAMBIO · FICHAS", "#efe3c0", c.x + c.w / 2, c.y + c.h * 0.74, c.w - 60, 52);
}

function pintarReloj(ctx: CanvasRenderingContext2D, c: Celda): void {
  const cx = c.x + c.w / 2;
  const cy = c.y + c.h / 2;
  rect(ctx, "#efe8d8", c.x, c.y, c.w, c.h);
  ctx.strokeStyle = COLORES.rodapie;
  ctx.lineCap = "round";
  for (let i = 0; i < 12; i++) {
    const a = (i * PI) / 6;
    ctx.lineWidth = i % 3 === 0 ? 7 : 3;
    ctx.beginPath();
    ctx.moveTo(cx + Math.sin(a) * c.w * 0.38, cy - Math.cos(a) * c.w * 0.38);
    ctx.lineTo(cx + Math.sin(a) * c.w * 0.45, cy - Math.cos(a) * c.w * 0.45);
    ctx.stroke();
  }
  // Las diez y diez
  const agujas = [{ a: -PI / 3, largo: 0.26, ancho: 9 }, { a: PI / 3, largo: 0.36, ancho: 6 }];
  for (let i = 0; i < agujas.length; i++) {
    ctx.lineWidth = agujas[i].ancho;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.sin(agujas[i].a) * c.w * agujas[i].largo, cy - Math.cos(agujas[i].a) * c.w * agujas[i].largo);
    ctx.stroke();
  }
  ctx.fillStyle = COLORES.rodapie;
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, PI * 2);
  ctx.fill();
}

const pintarRotulos: Pintor = (ctx) => {
  const c = ATLAS_ROTULOS.celdas;
  pintarCartel(ctx, c.videojuegos, "VIDEOJUEGOS");
  pintarCartel(ctx, c.pinball, "PINBALL");
  pintarCartel(ctx, c.premios, "PREMIOS");
  pintarPlaca(ctx, c.abierto, "ABIERTO", COLORES.cartel, COLORES.textoCajaLuz);
  pintarPlaca(ctx, c.aseos, "ASEOS", COLORES.rodapie, COLORES.cartel);
  pintarCambio(ctx, c.cambio);
  pintarReloj(ctx, c.reloj);
  // Polvo, rayones y roces en cada rótulo (el reloj se queda limpio)
  const d = DESGASTE_SALA.rotulo;
  const celdas = [c.videojuegos, c.pinball, c.premios, c.cambio, c.aseos, c.abierto];
  for (let i = 0; i < celdas.length; i++) desgastarCelda(ctx, celdas[i], d.semilla + i * 10);
};

const pintarSalida: Pintor = (ctx, w, h) => {
  rect(ctx, COLORES.cajaSalida, 0, 0, w, h);
  ctx.strokeStyle = COLORES.textoSalida;
  ctx.lineWidth = 4;
  ctx.strokeRect(10, 10, w - 20, h - 20);
  texto(ctx, "SALIDA", COLORES.textoSalida, w / 2, h * 0.54, w - 70, h * 0.56);
};

// ---------------------------------------------------------------------------
// Materiales
// ---------------------------------------------------------------------------

/** Mapa de AO del suelo: cubre todo el local en el segundo juego de UV (uv1). */
function crearAOSuelo(r: Recursos, anisotropia: number): CanvasTexture {
  const textura = crearTextura(r, SOMBRA_CONTACTO.ancho, SOMBRA_CONTACTO.alto, pintarAO, anisotropia, { color: false });
  textura.channel = 1;
  return textura;
}

/** Mapas de relieve y rugosidad PBR de un material (el albedo lo pone cada material). Las texturas las libera liberarPBR(). */
function relievePBR(nombre: keyof typeof MATERIALES_PBR.normalScale, anisotropia: number): MeshStandardMaterialParameters {
  const repeticion = MATERIALES_PBR.repeticion[nombre];
  const juego = cargarPBR(nombre, repeticion, repeticion, anisotropia);
  const escala = MATERIALES_PBR.normalScale[nombre];
  return { normalMap: juego.normal, normalScale: new Vector2(escala, escala), roughnessMap: juego.rough, roughness: 1 };
}

/** Relieve fino y rugosidad variable de los materiales con color de vértice. */
function relieveLiso(clave: "liso" | "metal"): MeshStandardMaterialParameters {
  const d = DESGASTE_SALA[clave];
  const mapas = relieveDesgaste(clave, d.rugosidadBase, d.rugosidadVariacion, d.semilla);
  return { normalMap: mapas.normalMap, normalScale: new Vector2(d.normalScale, d.normalScale), roughnessMap: mapas.roughnessMap, roughness: 1 };
}

function crearMateriales(r: Recursos, anisotropia: number): Materiales {
  const t = (ancho: number, alto: number, pintar: Pintor, op: OpcionesTextura = {}): CanvasTexture => crearTextura(r, ancho, alto, pintar, anisotropia, op);
  const texRotulos = t(ATLAS_ROTULOS.ancho, ATLAS_ROTULOS.alto, pintarRotulos, { conTexto: true });
  const texSalida = t(512, 205, pintarSalida, { conTexto: true });
  const cristal = crearCristal();
  r.materiales.push(cristal);
  const materiales: Materiales = {
    suelo: estandar(r, {
      ...relievePBR("moqueta", anisotropia),
      map: t(512, 512, pintarMoqueta, { repetir: true }),
      aoMap: crearAOSuelo(r, anisotropia),
      aoMapIntensity: AO.intensidad,
    }),
    friso: estandar(r, { ...relievePBR("friso", anisotropia), map: t(256, 256, pintarFriso, { repetir: true }), vertexColors: true }),
    pared: estandar(r, { ...relievePBR("pared", anisotropia), vertexColors: true }),
    liso: estandar(r, { vertexColors: true, ...relieveLiso("liso") }),
    metal: estandar(r, { vertexColors: true, metalness: 0.6, ...relieveLiso("metal") }),
    laton: estandar(r, { color: COLORES.laton, metalness: 0.9, roughness: 0.3 }),
    techo: estandar(r, {
      ...relievePBR("techo", anisotropia),
      map: t(TECHO_PLACA.lado, TECHO_PLACA.lado, pintarTecho, { repetir: true }),
      aoMap: cargarPBR("techo", MATERIALES_PBR.repeticion.techo, MATERIALES_PBR.repeticion.techo, anisotropia).ao,
      aoMapIntensity: MATERIALES_PBR.aoTecho,
    }),
    panelLuz: (() => {
      const m = new MeshBasicMaterial({ color: COLORES.panelLuz, vertexColors: true });
      parchearPanel(m);
      // Valor HDR (>1): el bloom lo hace brillar suave.
      m.color.multiplyScalar(PANEL_LUZ_HDR);
      r.materiales.push(m);
      return m;
    })(),
    rotulos: estandar(r, { map: texRotulos, roughness: 0.7 }),
    salida: estandar(r, { map: texSalida, emissive: "#ffffff", emissiveMap: texSalida, emissiveIntensity: 0.8, roughness: 0.6 }),
    cristal,
  };
  // Variación a gran escala, detalle fino y suciedad en las superficies grandes
  const mapas = crearMapasSuperficie();
  parchearSuperficie(materiales.suelo, "suelo", mapas);
  parchearSuperficie(materiales.friso, "pared", mapas);
  parchearSuperficie(materiales.pared, "pared", mapas);
  parchearSuperficie(materiales.techo, "techo", mapas);
  return materiales;
}

// ---------------------------------------------------------------------------
// Fachada y calle
// ---------------------------------------------------------------------------

/** Jambas, dintel y escaparates (marcos de aluminio y cristal fijo) y el cartel «ABIERTO». */
function acumularFachada(acc: Acumuladores): void {
  const c = FACHADA.cristalera;
  const sp = FACHADA.semianchoPuerta;
  const alu = COLORES.aluminio;
  const altoHueco = FACHADA.altoPuerta + 0.1;
  acc.metal.push(caja(0.08, altoHueco, 0.1, -sp, 0, 0, alu));
  acc.metal.push(caja(0.08, altoHueco, 0.1, sp, 0, 0, alu));
  acc.metal.push(caja(sp * 2 + 0.08, 0.1, 0.1, 0, FACHADA.altoPuerta, 0, alu));
  const alto = c.yAlto - c.yBajo;
  for (let lado = -1; lado <= 1; lado += 2) {
    const xi = lado * c.xInterior;
    const xe = lado * c.xExterior;
    const xc = (xi + xe) / 2;
    const ancho = Math.abs(xe - xi);
    acc.cristal.push(new PlaneGeometry(ancho, alto).translate(xc, (c.yAlto + c.yBajo) / 2, 0));
    acc.metal.push(caja(ancho, 0.06, 0.1, xc, c.yBajo - 0.03, 0, alu));
    acc.metal.push(caja(ancho, 0.06, 0.1, xc, c.yAlto - 0.03, 0, alu));
    acc.metal.push(caja(ancho, 0.04, 0.07, xc, (c.yBajo + c.yAlto) / 2 - 0.02, 0, alu));
    for (let k = 0; k <= c.divisiones; k++) {
      acc.metal.push(caja(0.05, alto + 0.06, 0.09, xi + ((xe - xi) * k) / c.divisiones, c.yBajo - 0.03, 0, alu));
    }
    // Juntas de goma en el cristal y tornillería de los largueros
    acc.pared.push(...juntasEscaparate(ancho, xc, c.yBajo, c.yAlto));
    acc.metal.push(...tornillosEscaparate(ancho, xc, c.yBajo, 0.1));
    acc.metal.push(...tornillosEscaparate(ancho, xc, c.yAlto, 0.1));
  }
  // Cartel «ABIERTO» discreto, pegado al cristal junto a la puerta
  const celda = ATLAS_ROTULOS.celdas.abierto;
  const abierto = uvDeCelda(new PlaneGeometry(0.5, 0.5 * (celda.h / celda.w)), celda).translate(-(c.xInterior + 0.65), 1.95, 0.02);
  acc.rotulos.push(abierto);
}

// ---------------------------------------------------------------------------
// Puertas de cristal
// ---------------------------------------------------------------------------

/** Hoja de cristal con marco y tirador; `signo` -1 es la hoja izquierda y +1 la derecha. */
function crearHoja(r: Recursos, m: Materiales, signo: number): { hoja: Group; objetivos: Mesh[] } {
  const hoja = new Group();
  const s = PUERTA.seccionMarco;
  const w = PUERTA.anchoHoja;
  const h = PUERTA.altoHoja;
  const xTirador = -signo * 0.38;
  const alu = COLORES.aluminio;
  const partes: BufferGeometry[] = [
    caja(s, h, s, -w / 2 + s / 2, -h / 2, 0, alu),
    caja(s, h, s, w / 2 - s / 2, -h / 2, 0, alu),
    caja(w, s, s, 0, h / 2 - s, 0, alu),
    caja(w, s * 2, s, 0, -h / 2, 0, alu),
  ].concat(juntasHoja(w, h, s));
  const marco = new Mesh(fusionar(r, partes), m.metal);
  hoja.add(marco);
  // Tirador de latón: barra vertical con dos soportes
  const t = PUERTA.tirador;
  const tirador = new Mesh(
    fusionar(r, [
      cilindro(t.radio, t.radio, t.largo, xTirador, -t.largo / 2, t.fondo, COLORES.laton, false, 10),
      caja(t.soporte, t.soporte, t.fondo, xTirador, t.largo / 2 - t.soporte - t.margenSoporte, t.fondo / 2, COLORES.laton),
      caja(t.soporte, t.soporte, t.fondo, xTirador, -t.largo / 2 + t.margenSoporte, t.fondo / 2, COLORES.laton),
    ]),
    m.laton,
  );
  hoja.add(tirador);
  // El cristal llena el hueco entre larguero inferior (2 secciones) y superior (1) y se mete un poco bajo el marco
  const cristalGeo = new PlaneGeometry(w - 2 * s + PUERTA.solapeCristal * 2, h - 3 * s + PUERTA.solapeCristal * 2).translate(0, s / 2, 0);
  r.geometrias.push(cristalGeo);
  const cristal = new Mesh(cristalGeo, m.cristal);
  hoja.add(cristal);
  hoja.position.set(signo * (w / 2), h / 2, PUERTA.z);
  return { hoja, objetivos: [marco, tirador, cristal] };
}

interface Puertas {
  objetivos: Mesh[];
  abrir(): Promise<void>;
  /** Avanza la animación de apertura. */
  actualizar(dt: number): void;
  /** Resuelve la promesa pendiente (al destruir la sala). */
  finalizar(): void;
}

function construirPuertas(r: Recursos, m: Materiales, grupo: Group): Puertas {
  const izquierda = crearHoja(r, m, -1);
  const derecha = crearHoja(r, m, 1);
  grupo.add(izquierda.hoja, derecha.hoja);

  let promesa: Promise<void> | null = null;
  let resolver: (() => void) | null = null;
  let abriendo = false;
  let tiempo = 0;

  function colocar(p: number): void {
    const desplazamiento = PUERTA.recorrido * easeInOutCubic(p);
    izquierda.hoja.position.x = -PUERTA.anchoHoja / 2 - desplazamiento;
    derecha.hoja.position.x = PUERTA.anchoHoja / 2 + desplazamiento;
  }

  return {
    objetivos: [...izquierda.objetivos, ...derecha.objetivos],
    abrir(): Promise<void> {
      if (!promesa) {
        promesa = new Promise<void>((res) => {
          resolver = res;
        });
        abriendo = true;
      }
      return promesa;
    },
    actualizar(dt: number): void {
      if (!abriendo) return;
      tiempo += dt;
      const p = Math.min(1, tiempo / PUERTA.duracion);
      colocar(p);
      if (p >= 1) {
        abriendo = false;
        resolver?.();
      }
    },
    finalizar(): void {
      abriendo = false;
      resolver?.();
    },
  };
}

// ---------------------------------------------------------------------------
// Suelo y techo
// ---------------------------------------------------------------------------

/** Suelo de moqueta: `uv` repite la textura cada 1,5 m y `uv1` cubre todo el local para el AO. */
function construirSuelo(r: Recursos, m: Materiales, grupo: Group): void {
  const g = new PlaneGeometry(LOCAL.semiancho * 2, LOCAL.largo).rotateX(-PI / 2).translate(0, 0, -LOCAL.largo / 2);
  const uv = g.getAttribute("uv");
  g.setAttribute("uv1", uv.clone());
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * LOCAL.semiancho * 2) / 1.5, (uv.getY(i) * LOCAL.largo) / 1.5);
  const suelo = mallaSimple(r, grupo, g, m.suelo);
  suelo.receiveShadow = true;
}

/** Techo de placas de 0,6 m; no proyecta sombra para que la luz direccional entre en el local. */
function construirTecho(r: Recursos, m: Materiales, grupo: Group): void {
  const g = new PlaneGeometry(LOCAL.semiancho * 2, LOCAL.largo).rotateX(PI / 2).translate(0, LOCAL.alto, -LOCAL.largo / 2);
  const uv = g.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * LOCAL.semiancho * 2) / 0.6, (uv.getY(i) * LOCAL.largo) / 0.6);
  mallaSimple(r, grupo, g, m.techo);
}

// ---------------------------------------------------------------------------
// Luces
// ---------------------------------------------------------------------------

function construirLuces(r: Recursos, grupo: Group, movil: boolean): void {
  const h = LUCES.hemisferica;
  grupo.add(new HemisphereLight(h.cielo, h.suelo, h.intensidad));

  const d = LUCES.direccional;
  const sol = new DirectionalLight(d.color, d.intensidad);
  sol.position.set(d.pos[0], d.pos[1], d.pos[2]);
  sol.target.position.set(d.objetivo[0], d.objetivo[1], d.objetivo[2]);
  sol.castShadow = true;
  const mapa = SOMBRA_MAPA;
  sol.shadow.mapSize.set(mapa, mapa);
  sol.shadow.camera.left = -d.camara.lado;
  sol.shadow.camera.right = d.camara.lado;
  sol.shadow.camera.top = d.camara.alto;
  sol.shadow.camera.bottom = -d.camara.alto;
  sol.shadow.camera.near = d.camara.near;
  sol.shadow.camera.far = d.camara.far;
  sol.shadow.bias = d.bias;
  sol.shadow.normalBias = d.normalBias;
  sol.shadow.radius = d.radio;
  grupo.add(sol, sol.target);
  r.luces.push(sol);

  // El número de luces se decide aquí, al arrancar: cambiarlo después obligaría a recompilar shaders.
  const p = LUCES.puntual;
  const config = movil ? LUCES.puntualesMovil : LUCES.puntualesEscritorio;
  for (let i = 0; i < config.zs.length; i++) {
    const luz = new PointLight(p.color, config.intensidad, p.distancia, p.decay);
    luz.position.set(0, p.y, config.zs[i]);
    grupo.add(luz);
  }

  const f = LUCES.foco;
  const foco = new SpotLight(f.color, f.intensidad, 0, f.angulo, f.penumbra);
  foco.position.set(f.pos[0], f.pos[1], f.pos[2]);
  foco.target.position.set(f.objetivo[0], f.objetivo[1], f.objetivo[2]);
  grupo.add(foco, foco.target);

  // Luces extra solo en escritorio: foco sobre el mostrador y reflejo cálido de los neones.
  if (movil) return;
  const fm = LUCES.focoMostrador;
  const focoMostrador = new SpotLight(fm.color, fm.intensidad, 0, fm.angulo, fm.penumbra);
  focoMostrador.position.set(fm.pos[0], fm.pos[1], fm.pos[2]);
  focoMostrador.target.position.set(fm.objetivo[0], fm.objetivo[1], fm.objetivo[2]);
  const pn = LUCES.puntualNeon;
  const luzNeon = new PointLight(pn.color, pn.intensidad, pn.distancia, pn.decay);
  luzNeon.position.set(pn.pos[0], pn.pos[1], pn.pos[2]);
  grupo.add(focoMostrador, focoMostrador.target, luzNeon);
}

// ---------------------------------------------------------------------------
// Ensamblado
// ---------------------------------------------------------------------------

function montarFusionadas(r: Recursos, m: Materiales, acc: Acumuladores, grupo: Group): void {
  fusionada(r, grupo, acc.liso, m.liso, true, true);
  fusionada(r, grupo, acc.pared, m.pared, false, true);
  fusionada(r, grupo, acc.friso, m.friso, false, true);
  fusionada(r, grupo, acc.metal, m.metal, false, false);
  fusionada(r, grupo, acc.rotulos, m.rotulos, false, false);
  fusionada(r, grupo, acc.salida, m.salida, false, false);
  fusionada(r, grupo, acc.paneles, m.panelLuz, false, false);
  fusionada(r, grupo, acc.cristal, m.cristal, false, false);
}

export function crearSala(): Sala {
  const r: Recursos = { geometrias: [], materiales: [], texturas: [], repintables: [], luces: [] };
  const movil = ES_MOVIL;
  const grupo = new Group();
  grupo.name = "sala";

  const m = crearMateriales(r, movil ? ANISOTROPIA_MOVIL : ANISOTROPIA_ESCRITORIO);
  const acc = crearAcumuladores();
  acumularFachada(acc);
  acumularLocal(acc);
  const exterior = crearExterior(acc, familiaBungee);
  grupo.add(exterior.grupo);

  const puertas = construirPuertas(r, m, grupo);
  construirSuelo(r, m, grupo);
  construirTecho(r, m, grupo);
  montarFusionadas(r, m, acc, grupo);
  construirLuces(r, grupo, movil);

  // Los rótulos se repintan cuando Bungee Inline está lista (crearSala es síncrona).
  let destruida = false;
  void esperarBungee().then(() => {
    if (destruida) return;
    for (let i = 0; i < r.repintables.length; i++) repintar(r.repintables[i]);
    exterior.repintar();
  });

  return {
    grupo,
    puertas: { objetivos: puertas.objetivos, abrir: puertas.abrir },
    actualizar(t: number, dt: number): void {
      puertas.actualizar(dt);
      exterior.actualizar(t);
    },
    destruir(): void {
      destruida = true;
      puertas.finalizar();
      exterior.destruir();
      grupo.removeFromParent();
      for (let i = 0; i < r.luces.length; i++) r.luces[i].shadow.dispose();
      for (let i = 0; i < r.geometrias.length; i++) r.geometrias[i].dispose();
      for (let i = 0; i < r.materiales.length; i++) r.materiales[i].dispose();
      for (let i = 0; i < r.texturas.length; i++) r.texturas[i].dispose();
    },
  };
}
