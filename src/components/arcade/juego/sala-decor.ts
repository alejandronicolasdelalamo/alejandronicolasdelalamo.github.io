// Geometría estática del local: paredes, techo, columnas, mostrador, servicios, plantas y carteles.
// Todo se acumula por material para fusionarse después (una llamada de dibujo por material).
import { BoxGeometry, BufferGeometry, CircleGeometry, Color, CylinderGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, TorusGeometry } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AO, ATLAS_ROTULOS, COLORES, LUCES, REJILLA, RODAPIE } from "./sala-constantes";
import type { Celda } from "./sala-constantes";
import { LUZ_PARED } from "./luces-sala-constantes";
import { gananciaPanel, semillaParpadeo } from "./paneles-luz";
import { LOCAL } from "./plano";

const PI = Math.PI;
/** Posición del foco del mostrador (la misma que usa la luz de sala.ts). */
const LUCES_FOCO_MOSTRADOR = LUCES.focoMostrador.pos;

/** Geometrías pendientes de fusionar, una lista por material. */
export interface Acumuladores {
  /** Muebles que proyectan sombra (vertexColors). */
  liso: BufferGeometry[];
  /** Paredes, techo y adornos que no proyectan sombra (mismo material que `liso`). */
  pared: BufferGeometry[];
  /** Marcos y herrajes metálicos (vertexColors). */
  metal: BufferGeometry[];
  /** Friso de madera de las paredes (mapa + vertexColors). */
  friso: BufferGeometry[];
  /** Rótulos del atlas (solo UV). */
  rotulos: BufferGeometry[];
  /** Rótulo «SALIDA» emisivo (solo UV). */
  salida: BufferGeometry[];
  /** Paneles de luz del techo (MeshBasic). */
  paneles: BufferGeometry[];
  /** Cristales fijos de la fachada. */
  cristal: BufferGeometry[];
}

export function crearAcumuladores(): Acumuladores {
  return { liso: [], pared: [], metal: [], friso: [], rotulos: [], salida: [], paneles: [], cristal: [] };
}

// ---------------------------------------------------------------------------
// Utilidades de geometría y color
// ---------------------------------------------------------------------------

/** Multiplica un color hex por un factor y devuelve otro hex. */
export function tono(hex: string, factor: number): string {
  const c = new Color(hex).convertLinearToSRGB();
  return `#${new Color(Math.min(1, c.r * factor), Math.min(1, c.g * factor), Math.min(1, c.b * factor)).getHexString()}`;
}

/** Asigna el atributo `color` con un factor que depende de la altura (y) del vértice. */
export function colorear<T extends BufferGeometry>(geometria: T, hex: string, factor: (y: number) => number = () => 1): T {
  const color = new Color(hex);
  const pos = geometria.getAttribute("position");
  const datos = new Float32Array(pos.count * 3);
  for (let i = 0; i < pos.count; i++) {
    const f = factor(pos.getY(i));
    datos[i * 3] = color.r * f;
    datos[i * 3 + 1] = color.g * f;
    datos[i * 3 + 2] = color.b * f;
  }
  geometria.setAttribute("color", new Float32BufferAttribute(datos, 3));
  return geometria;
}

/** Factor de AO de un mueble: 0,6 a ras de suelo, subiendo a 1 a los 0,12 m. */
function factorMueble(y: number): number {
  if (y >= AO.muebleAltura) return 1;
  return AO.muebleBase + ((1 - AO.muebleBase) * Math.max(0, y)) / AO.muebleAltura;
}

/** Sube la fila central de una caja o cilindro de 2 segmentos a la altura del AO de base. */
function subirFilaCentral(geometria: BufferGeometry, alto: number): void {
  const pos = geometria.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    if (Math.abs(pos.getY(i)) < 1e-5) pos.setY(i, -alto / 2 + AO.muebleAltura);
  }
}

/** Caja apoyada a altura y0 (base). `mueble` añade el oscurecido de AO junto al suelo. */
export function caja(ancho: number, alto: number, fondo: number, x: number, y0: number, z: number, hex: string, mueble = false): BufferGeometry {
  const conBase = mueble && y0 < 0.05 && alto > 0.3;
  const g = new BoxGeometry(ancho, alto, fondo, 1, conBase ? 2 : 1, 1);
  if (conBase) subirFilaCentral(g, alto);
  g.translate(x, y0 + alto / 2, z);
  return colorear(g, hex, conBase ? factorMueble : undefined);
}

export function cilindro(radioSup: number, radioInf: number, alto: number, x: number, y0: number, z: number, hex: string, mueble = false, segmentos = 14): BufferGeometry {
  const conBase = mueble && y0 < 0.05 && alto > 0.3;
  const g = new CylinderGeometry(radioSup, radioInf, alto, segmentos, conBase ? 2 : 1);
  if (conBase) subirFilaCentral(g, alto);
  g.translate(x, y0 + alto / 2, z);
  return colorear(g, hex, conBase ? factorMueble : undefined);
}

/** Aplica posición y giro en Y a las geometrías locales (frente hacia +z). */
export function ubicar(geometrias: BufferGeometry[], x: number, z: number, giroY: number): BufferGeometry[] {
  const m = new Matrix4().makeRotationY(giroY).setPosition(x, 0, z);
  for (let i = 0; i < geometrias.length; i++) geometrias[i].applyMatrix4(m);
  return geometrias;
}

export function anadir(destino: BufferGeometry[], origen: BufferGeometry[]): void {
  for (let i = 0; i < origen.length; i++) destino.push(origen[i]);
}

/**
 * Marca una geometría como emisiva de los paneles: brillo fijo (color) y semilla de parpadeo por vértice.
 * `difusor` (0 o 1) activa el dibujo de tubos y difusor translúcido en el shader.
 */
function emisiva<T extends BufferGeometry>(geometria: T, ganancia: number, semilla: number, difusor = 0): T {
  const n = geometria.getAttribute("position").count;
  geometria.setAttribute("color", new Float32BufferAttribute(new Float32Array(n * 3).fill(ganancia), 3));
  geometria.setAttribute("aParpadeo", new Float32BufferAttribute(new Float32Array(n).fill(semilla), 1));
  geometria.setAttribute("aDifusor", new Float32BufferAttribute(new Float32Array(n).fill(difusor), 1));
  return geometria;
}

/** Fusiona geometrías con los mismos atributos y libera las originales. */
export function fusionarYLiberar(geometrias: BufferGeometry[]): BufferGeometry {
  const fusion = mergeGeometries(geometrias, false);
  for (let i = 0; i < geometrias.length; i++) geometrias[i].dispose();
  if (!fusion) throw new Error("No se pudieron fusionar las geometrías de la sala");
  return fusion;
}

/** Deja el UV de un plano dentro de una celda de un atlas (por defecto el de rótulos). */
export function uvDeCelda<T extends BufferGeometry>(geometria: T, celda: Celda, atlas: { ancho: number; alto: number } = ATLAS_ROTULOS): T {
  const uv = geometria.getAttribute("uv");
  const { ancho, alto } = atlas;
  for (let i = 0; i < uv.count; i++) {
    uv.setXY(i, (celda.x + uv.getX(i) * celda.w) / ancho, 1 - (celda.y + (1 - uv.getY(i)) * celda.h) / alto);
  }
  return geometria;
}

/** Plano con el rótulo de una celda del atlas, mirando a +z. `reverso` lo gira para verlo por detrás. */
function rotulo(ancho: number, alto: number, celda: Celda, x: number, y: number, z: number, reverso = false): BufferGeometry {
  const g = uvDeCelda(new PlaneGeometry(ancho, alto), celda);
  if (reverso) g.rotateY(PI);
  return g.translate(x, y, z);
}

// ---------------------------------------------------------------------------
// Paredes
// ---------------------------------------------------------------------------

/** Interpolación suave de 0 a 1. */
function suave(t: number): number {
  const p = Math.min(1, Math.max(0, t));
  return p * p * (3 - 2 * p);
}

/** Factor de AO de la pared según la altura: oscuro en el suelo, pleno a media pared y algo oscuro junto al techo. */
function factorPared(y: number): number {
  if (y < AO.paredAlturaPlena) return AO.paredSuelo + (1 - AO.paredSuelo) * suave(y / AO.paredAlturaPlena);
  if (y < AO.paredInicioTecho) return 1;
  return 1 + (AO.paredTecho - 1) * suave((y - AO.paredInicioTecho) / (LOCAL.alto - AO.paredInicioTecho));
}

/** Factor de AO de la esquina vertical según la distancia (m) al extremo de la pared. */
function factorEsquina(distancia: number): number {
  return AO.esquina + (1 - AO.esquina) * suave(distancia / AO.anchoEsquina);
}

/** Alturas de las filas de vértices de una franja entre y0 e y1, incluidos los cortes del AO. */
function alturasPared(y0: number, y1: number): number[] {
  const ys = [y0];
  for (let i = 0; i < AO.cortesPared.length; i++) {
    if (AO.cortesPared[i] > y0 + 1e-6 && AO.cortesPared[i] < y1 - 1e-6) ys.push(AO.cortesPared[i]);
  }
  ys.push(y1);
  return ys;
}

/** Posiciones x (desde el centro) de las columnas de vértices: más juntas cerca de las dos esquinas. */
function columnasPared(largo: number): number[] {
  const mitad = largo / 2;
  const xs = [-mitad];
  for (let i = 0; i < AO.cortesEsquina.length; i++) xs.push(-mitad + AO.cortesEsquina[i]);
  for (let i = AO.cortesEsquina.length - 1; i >= 0; i--) xs.push(mitad - AO.cortesEsquina[i]);
  xs.push(mitad);
  return xs;
}

/**
 * Franja vertical de pared (mirando a +z, centrada en x=0) con filas y columnas en las zonas de AO:
 * suelo, techo y esquinas. `metrosUV` es lo que cubre una repetición de textura en u y v.
 */
function bandaPared(largo: number, y0: number, y1: number, hex: string, metrosUV: number): BufferGeometry {
  const ys = alturasPared(y0, y1);
  const xs = columnasPared(largo);
  const color = new Color(hex);
  const pos: number[] = [];
  const nor: number[] = [];
  const uv: number[] = [];
  const col: number[] = [];
  for (let f = 0; f < ys.length; f++) {
    for (let c = 0; c < xs.length; c++) {
      const factor = factorPared(ys[f]) * factorEsquina(Math.min(xs[c] + largo / 2, largo / 2 - xs[c]));
      pos.push(xs[c], ys[f], 0);
      nor.push(0, 0, 1);
      uv.push((xs[c] + largo / 2) / metrosUV, ys[f] / metrosUV);
      col.push(color.r * factor, color.g * factor, color.b * factor);
    }
  }
  const indice: number[] = [];
  for (let f = 0; f < ys.length - 1; f++) {
    for (let c = 0; c < xs.length - 1; c++) {
      const a = f * xs.length + c;
      const d = a + xs.length;
      indice.push(a, a + 1, d + 1, a, d + 1, d);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setAttribute("color", new Float32BufferAttribute(col, 3));
  g.setIndex(indice);
  return g;
}

/** Factor de color del rodapié: más oscuro y rozado en el borde inferior. */
function factorRoce(y: number): number {
  return y < RODAPIE.alturaRoce ? RODAPIE.roce + ((1 - RODAPIE.roce) * y) / RODAPIE.alturaRoce : 1;
}

/** Rodapié con relieve: zócalo con el borde inferior rozado y un resalte más saliente en el canto. */
function rodapie(largo: number): BufferGeometry[] {
  const color = tono(COLORES.rodapie, 0.85);
  const zocalo = new BoxGeometry(largo, RODAPIE.alto, RODAPIE.fondo, 1, 3, 1);
  zocalo.translate(0, RODAPIE.alto / 2, RODAPIE.fondo / 2);
  colorear(zocalo, color, factorRoce);
  const resalte = caja(largo, RODAPIE.resalteAlto, RODAPIE.resalteFondo, 0, RODAPIE.alto, RODAPIE.resalteFondo / 2, tono(COLORES.rodapie, 1.1));
  return [zocalo, resalte];
}

/** Friso de madera, moldura, parte alta crema, rodapié y cornisa de las tres paredes. */
function acumularParedes(acc: Acumuladores): void {
  const lados = [
    { x: -LOCAL.semiancho, z: -LOCAL.largo / 2, giro: PI / 2, largo: LOCAL.largo },
    { x: LOCAL.semiancho, z: -LOCAL.largo / 2, giro: -PI / 2, largo: LOCAL.largo },
    { x: 0, z: -LOCAL.largo, giro: 0, largo: LOCAL.semiancho * 2 },
  ];
  for (let i = 0; i < lados.length; i++) {
    const l = lados[i];
    acc.friso.push(...ubicar([bandaPared(l.largo, 0, 1.0, "#ffffff", 1)], l.x, l.z, l.giro));
    const pared = [
      bandaPared(l.largo, 1.0, LOCAL.alto, COLORES.cremaPared, 1),
      caja(l.largo, 0.05, 0.04, 0, 0.975, 0.02, COLORES.moldura),
      caja(l.largo, 0.07, 0.07, 0, LOCAL.alto - 0.07, 0.035, tono(COLORES.cremaPared, 0.9)),
      caja(l.largo, 0.025, 0.045, 0, LOCAL.alto - 0.095, 0.0225, tono(COLORES.cremaPared, 0.78)),
    ].concat(rodapie(l.largo));
    anadir(acc.pared, ubicar(pared, l.x, l.z, l.giro));
  }
}

// ---------------------------------------------------------------------------
// Techo: paneles de luz, marcos y rejillas de ventilación
// ---------------------------------------------------------------------------

/** Posiciones (x, z) de los paneles de luz del techo; las usa también el ambiente para los conos de luz. */
export function posicionesPaneles(): { x: number; z: number }[] {
  const xs = [-4.6, 0, 4.6];
  const res: { x: number; z: number }[] = [];
  for (let z = -1.2; z >= -25.2 - 1e-6; z -= 2.4) {
    for (let i = 0; i < xs.length; i++) {
      res.push({ x: xs[i], z });
    }
  }
  return res;
}

function acumularTecho(acc: Acumuladores): void {
  const paneles = posicionesPaneles();
  for (let k = 0; k < paneles.length; k++) {
    const { x, z } = paneles[k];
    acc.paneles.push(emisiva(new PlaneGeometry(1.2, 0.6).rotateX(PI / 2).translate(x, LOCAL.alto - 0.01, z), gananciaPanel(k), semillaParpadeo(k), 1));
    acc.pared.push(caja(1.28, 0.03, 0.04, x, LOCAL.alto - 0.03, z - 0.3, COLORES.marcoPanel));
    acc.pared.push(caja(1.28, 0.03, 0.04, x, LOCAL.alto - 0.03, z + 0.3, COLORES.marcoPanel));
    acc.pared.push(caja(0.04, 0.03, 0.64, x - 0.62, LOCAL.alto - 0.03, z, COLORES.marcoPanel));
    acc.pared.push(caja(0.04, 0.03, 0.64, x + 0.62, LOCAL.alto - 0.03, z, COLORES.marcoPanel));
  }
  const rejillas = [[-2.3, -4.8], [2.3, -9.6], [-2.3, -14.4], [2.3, -19.2], [0, -24]];
  for (let i = 0; i < rejillas.length; i++) acumularRejilla(acc, rejillas[i][0], rejillas[i][1]);
}

/** Rejilla de ventilación: marco de cuatro listones, fondo oscuro hundido y lamas inclinadas. */
function acumularRejilla(acc: Acumuladores, x: number, z: number): void {
  const m = REJILLA.marco;
  const altoMarco = 0.03;
  const yMarco = LOCAL.alto - altoMarco;
  const colorMarco = tono(COLORES.ventilacion, 0.85);
  const anchoInterior = REJILLA.ancho - m * 2;
  const fondoInterior = REJILLA.fondo - m * 2;
  acc.pared.push(caja(REJILLA.ancho, altoMarco, m, x, yMarco, z - (REJILLA.fondo - m) / 2, colorMarco));
  acc.pared.push(caja(REJILLA.ancho, altoMarco, m, x, yMarco, z + (REJILLA.fondo - m) / 2, colorMarco));
  acc.pared.push(caja(m, altoMarco, fondoInterior, x - (REJILLA.ancho - m) / 2, yMarco, z, colorMarco));
  acc.pared.push(caja(m, altoMarco, fondoInterior, x + (REJILLA.ancho - m) / 2, yMarco, z, colorMarco));
  acc.pared.push(caja(anchoInterior, 0.01, fondoInterior, x, LOCAL.alto - 0.013, z, REJILLA.colorFondo));
  // Lamas inclinadas, cada una solapa con la siguiente
  const paso = fondoInterior / REJILLA.lamas;
  for (let k = 0; k < REJILLA.lamas; k++) {
    const zl = z - fondoInterior / 2 + paso * (k + 0.5);
    const lama = new BoxGeometry(anchoInterior - 0.01, 0.006, paso * 1.5).rotateX(REJILLA.inclinacion).translate(x, LOCAL.alto - 0.022, zl);
    acc.pared.push(colorear(lama, tono(COLORES.ventilacion, 0.9 + (k % 2) * 0.15)));
  }
}

// ---------------------------------------------------------------------------
// Columnas y mostrador de cambio
// ---------------------------------------------------------------------------

function acumularColumnas(acc: Acumuladores): void {
  const posiciones = [[-1.6, -11.4], [1.6, -11.4], [-1.6, -21.4], [1.6, -21.4]];
  for (let i = 0; i < posiciones.length; i++) {
    const [x, z] = posiciones[i];
    acc.liso.push(caja(0.45, LOCAL.alto, 0.45, x, 0, z, COLORES.columna, true));
    acc.liso.push(caja(0.52, 0.12, 0.52, x, 0, z, COLORES.rodapie));
    acc.liso.push(caja(0.5, 0.08, 0.5, x, LOCAL.alto - 0.08, z, tono(COLORES.columna, 0.9)));
  }
}

/** Mostrador en L (x 4,6 a 6,9; z -1,2 a -3,4) con caja registradora y fichas. */
function acumularMostrador(acc: Acumuladores): void {
  acc.liso.push(caja(2.3, 0.92, 0.6, 5.75, 0, -1.5, COLORES.frenteMostrador, true));
  acc.liso.push(caja(0.6, 0.92, 1.6, 4.9, 0, -2.6, COLORES.frenteMostrador, true));
  acc.liso.push(caja(2.4, 0.04, 0.68, 5.75, 0.92, -1.46, COLORES.encimera));
  acc.liso.push(caja(0.68, 0.04, 1.6, 4.86, 0.92, -2.6, COLORES.encimera));
  // Rodapié del mostrador (zócalo oscuro) y caja registradora con su pantalla
  acc.liso.push(caja(2.3, 0.08, 0.04, 5.75, 0, -1.19, COLORES.rodapie));
  acc.liso.push(caja(0.34, 0.2, 0.3, 6.2, 0.96, -1.5, "#3a3a40"));
  acc.liso.push(caja(0.26, 0.12, 0.02, 6.2, 1.08, -1.65, COLORES.oscuro));
  // Torres de fichas
  for (let i = 0; i < 3; i++) {
    acc.liso.push(cilindro(0.03, 0.03, 0.05 + i * 0.03, 5.3 + i * 0.09, 0.96, -1.3, COLORES.dorado));
  }
  acumularDetallesMostrador(acc);
}

/** Paneles hundidos, canto de la encimera, barra reposapiés de latón, campanilla, bandeja y foco del mostrador. */
function acumularDetallesMostrador(acc: Acumuladores): void {
  const panel = tono(COLORES.frenteMostrador, 0.8);
  for (let i = 0; i < 3; i++) acc.liso.push(caja(0.55, 0.62, 0.015, 5.25 + i * 0.65, 0.15, -1.192, panel));
  acc.liso.push(caja(2.4, 0.022, 0.012, 5.75, 0.915, -1.126, tono(COLORES.encimera, 0.8)));
  acc.liso.push(caja(0.3, 0.015, 0.2, 5.6, 0.96, -1.6, "#1f2024"));
  const barra = new CylinderGeometry(0.022, 0.022, 2.1, 10).rotateZ(PI / 2).translate(5.75, 0.16, -1.14);
  acc.metal.push(colorear(barra, COLORES.laton));
  const soportes = [5.0, 5.75, 6.5];
  for (let i = 0; i < soportes.length; i++) {
    acc.metal.push(colorear(new CylinderGeometry(0.01, 0.01, 0.08, 8).rotateX(PI / 2).translate(soportes[i], 0.16, -1.16), COLORES.laton));
  }
  acc.metal.push(cilindro(0.006, 0.045, 0.035, 5.0, 0.96, -1.35, COLORES.laton, false, 14));
  acc.metal.push(cilindro(0.012, 0.012, 0.012, 5.0, 0.995, -1.35, COLORES.laton, false, 8));
  // Carcasa del foco (cuelga del techo) con su lente emisiva
  const [fx, , fz] = LUCES_FOCO_MOSTRADOR;
  acc.metal.push(cilindro(0.09, 0.07, 0.12, fx, LOCAL.alto - 0.14, fz, tono(COLORES.oscuro, 0.8), false, 14));
  acc.paneles.push(emisiva(new CircleGeometry(0.065, 16).rotateX(PI / 2).translate(fx, LOCAL.alto - 0.141, fz), 1, 0));
}

/** Máquina de cambio contra la pared derecha, dentro del mostrador, con su rótulo «CAMBIO · FICHAS». */
function acumularMaquinaCambio(acc: Acumuladores): void {
  const celda = ATLAS_ROTULOS.celdas.cambio;
  const cuerpo = [
    caja(0.62, 1.5, 0.45, 0, 0, 0, COLORES.cambio, true),
    caja(0.64, 0.05, 0.47, 0, 1.5, 0, tono(COLORES.cambio, 1.25)),
    caja(0.2, 0.24, 0.02, 0, 0.78, 0.226, COLORES.oscuro),
    caja(0.1, 0.02, 0.02, 0, 0.88, 0.24, "#0d0d0f"),
    caja(0.3, 0.12, 0.06, 0, 0.42, 0.22, COLORES.oscuro),
  ];
  anadir(acc.liso, ubicar(cuerpo, 6.76, -2.6, -PI / 2));
  const bisel = [caja(0.24, 0.03, 0.03, 0, 0.67, 0.24, "#b8b2a6")];
  anadir(acc.metal, ubicar(bisel, 6.76, -2.6, -PI / 2));
  anadir(acc.rotulos, ubicar([rotulo(0.5, 0.5 * (celda.h / celda.w), celda, 0, 1.18, 0.228)], 6.76, -2.6, -PI / 2));
}

// ---------------------------------------------------------------------------
// Servicios: salida, aseos, extintor, papeleras, felpudo
// ---------------------------------------------------------------------------

/** Puerta de pared con marco y hoja (coordenadas de pared: x a lo largo, z hacia el interior). */
function geometriaPuertaPared(): BufferGeometry[] {
  return [
    caja(1.12, 2.16, 0.05, 0, 0, 0.025, COLORES.rodapie),
    caja(1.0, 2.1, 0.03, 0, 0, 0.045, COLORES.puerta),
  ];
}

function acumularSalida(acc: Acumuladores): void {
  const x = -LOCAL.semiancho;
  const z = -11.4;
  const giro = PI / 2;
  const puerta = geometriaPuertaPared();
  puerta.push(caja(0.56, 0.24, 0.08, 0, 2.3, 0.04, COLORES.cajaSalida));
  anadir(acc.pared, ubicar(puerta, x, z, giro));
  anadir(acc.metal, ubicar([caja(0.7, 0.03, 0.03, 0, 1.0, 0.08, COLORES.tirador)], x, z, giro));
  acc.salida.push(...ubicar([new PlaneGeometry(0.5, 0.2).translate(0, 2.42, 0.082)], x, z, giro));
}

function acumularAseos(acc: Acumuladores): void {
  const x = LOCAL.semiancho;
  const z = -11.4;
  const giro = -PI / 2;
  const celda = ATLAS_ROTULOS.celdas.aseos;
  const puerta = geometriaPuertaPared();
  puerta.push(caja(0.54, 0.29, 0.03, 0, 2.275, 0.015, COLORES.rodapie));
  anadir(acc.pared, ubicar(puerta, x, z, giro));
  anadir(acc.metal, ubicar([caja(0.7, 0.03, 0.03, 0.0, 1.0, 0.08, COLORES.tirador)], x, z, giro));
  anadir(acc.rotulos, ubicar([rotulo(0.5, 0.25, celda, 0, 2.42, 0.032)], x, z, giro));
}

function acumularExtintor(acc: Acumuladores): void {
  const cuerpo = [
    cilindro(0.075, 0.075, 0.42, 0, 0.45, 0.1, COLORES.extintor),
    caja(0.05, 0.3, 0.02, 0, 0.5, 0.01, COLORES.oscuro),
    caja(0.14, 0.03, 0.03, 0, 0.7, 0.04, COLORES.oscuro),
  ];
  anadir(acc.liso, ubicar(cuerpo, -LOCAL.semiancho, -10.55, PI / 2));
  const herraje = [cilindro(0.03, 0.035, 0.08, 0, 0.87, 0.1, COLORES.tirador), caja(0.1, 0.04, 0.05, 0, 0.94, 0.1, COLORES.tirador)];
  anadir(acc.metal, ubicar(herraje, -LOCAL.semiancho, -10.55, PI / 2));
}

function acumularPapeleras(acc: Acumuladores): void {
  const posiciones = [[-6.72, -12.25], [6.72, -10.55], [-6.7, -0.55], [6.6, -0.65]];
  for (let i = 0; i < posiciones.length; i++) {
    const [x, z] = posiciones[i];
    acc.liso.push(cilindro(0.17, 0.14, 0.55, x, 0, z, COLORES.papelera, true, 16));
    acc.liso.push(cilindro(0.15, 0.15, 0.01, x, 0.545, z, "#1e1e20", false, 16));
    // Banda perforada oscura y aro metálico en el borde
    acc.liso.push(cilindro(0.165, 0.155, 0.18, x, 0.2, z, "#242428", false, 16));
    acc.metal.push(colorear(new TorusGeometry(0.16, 0.011, 6, 18).rotateX(PI / 2).translate(x, 0.55, z), "#8c8f96"));
  }
}

function acumularFelpudo(acc: Acumuladores): void {
  acc.pared.push(caja(1.8, 0.012, 1.2, 0, 0, -0.9, COLORES.felpudo));
}

// ---------------------------------------------------------------------------
// Reloj, carteles colgantes y apliques
// ---------------------------------------------------------------------------

/** Reloj de pared (pared derecha, z=-7) con la esfera del atlas. */
function acumularReloj(acc: Acumuladores): void {
  const x = LOCAL.semiancho;
  const aro = new CylinderGeometry(0.25, 0.25, 0.04, 24).rotateZ(PI / 2).translate(-0.02, 2.35, 0);
  anadir(acc.pared, ubicar([colorear(aro, COLORES.rodapie)], x, -7, 0));
  const esfera = uvDeCelda(new CircleGeometry(0.22, 32), ATLAS_ROTULOS.celdas.reloj).rotateY(-PI / 2).translate(x - 0.045, 2.35, -7);
  acc.rotulos.push(esfera);
  // Bisel de latón y cristal sobre la esfera
  acc.metal.push(colorear(new TorusGeometry(0.235, 0.016, 8, 32).rotateY(PI / 2).translate(x - 0.045, 2.35, -7), COLORES.laton));
  acc.cristal.push(new CircleGeometry(0.225, 32).rotateY(-PI / 2).translate(x - 0.05, 2.35, -7));
}

/** Tres carteles de marfil colgados del techo con dos cables, rotulados por las dos caras. */
function acumularCarteles(acc: Acumuladores): void {
  const celdas = ATLAS_ROTULOS.celdas;
  const carteles = [
    { celda: celdas.videojuegos, x: 0, z: -7.2 },
    { celda: celdas.pinball, x: 2.6, z: -21 },
    { celda: celdas.premios, x: -2.6, z: -2.6 },
  ];
  for (let i = 0; i < carteles.length; i++) {
    const c = carteles[i];
    acc.pared.push(caja(1.4, 0.5, 0.03, c.x, 2.25, c.z, COLORES.cartel));
    acc.metal.push(caja(1.46, 0.022, 0.05, c.x, 2.739, c.z, COLORES.laton));
    acc.metal.push(caja(1.46, 0.022, 0.05, c.x, 2.239, c.z, COLORES.laton));
    acc.metal.push(caja(0.022, 0.5, 0.05, c.x - 0.719, 2.25, c.z, COLORES.laton));
    acc.metal.push(caja(0.022, 0.5, 0.05, c.x + 0.719, 2.25, c.z, COLORES.laton));
    acc.pared.push(cilindro(0.006, 0.006, 0.25, c.x - 0.5, 2.75, c.z, COLORES.rodapie, false, 6));
    acc.pared.push(cilindro(0.006, 0.006, 0.25, c.x + 0.5, 2.75, c.z, COLORES.rodapie, false, 6));
    const alto = 1.36 * (c.celda.h / c.celda.w);
    acc.rotulos.push(rotulo(1.36, alto, c.celda, c.x, 2.5, c.z + 0.0165));
    acc.rotulos.push(rotulo(1.36, alto, c.celda, c.x, 2.5, c.z - 0.0165, true));
  }
}

/** Aplique de pared: placa y casquetes de latón con una pantalla emisiva (coordenadas de pared). */
function geometriaAplique(): { metal: BufferGeometry[]; luz: BufferGeometry[] } {
  const y = LUZ_PARED.aplique.y;
  const metal = [
    caja(0.1, 0.22, 0.02, 0, y - 0.11, 0.01, COLORES.laton),
    caja(0.02, 0.02, 0.1, 0, y - 0.01, 0.05, COLORES.laton),
    cilindro(0.065, 0.065, 0.02, 0, y - 0.14, 0.1, COLORES.laton, false, 12),
    cilindro(0.065, 0.065, 0.02, 0, y + 0.12, 0.1, COLORES.laton, false, 12),
  ];
  const luz = [emisiva(new CylinderGeometry(0.05, 0.05, 0.24, 12).translate(0, y, 0.1), 1, 0)];
  return { metal, luz };
}

/** Apliques en las dos paredes laterales; el halo lo dibuja luces-sala.ts. */
function acumularApliques(acc: Acumuladores): void {
  const lados = [
    { x: -LOCAL.semiancho, giro: PI / 2, zs: LUZ_PARED.aplique.izquierda },
    { x: LOCAL.semiancho, giro: -PI / 2, zs: LUZ_PARED.aplique.derecha },
  ];
  for (let l = 0; l < lados.length; l++) {
    for (let i = 0; i < lados[l].zs.length; i++) {
      const aplique = geometriaAplique();
      anadir(acc.metal, ubicar(aplique.metal, lados[l].x, lados[l].zs[i], lados[l].giro));
      anadir(acc.paneles, ubicar(aplique.luz, lados[l].x, lados[l].zs[i], lados[l].giro));
    }
  }
}

/** Toda la decoración estática del local. */
export function acumularLocal(acc: Acumuladores): void {
  acumularParedes(acc);
  acumularTecho(acc);
  acumularColumnas(acc);
  acumularMostrador(acc);
  acumularMaquinaCambio(acc);
  acumularSalida(acc);
  acumularAseos(acc);
  acumularExtintor(acc);
  acumularPapeleras(acc);
  acumularFelpudo(acc);
  acumularReloj(acc);
  acumularCarteles(acc);
  acumularApliques(acc);
}
