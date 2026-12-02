// Máquinas del salón: verticales A y B, cocktails con taburetes, cabinas de carreras, pinballs, grúas y air-hockey.
// Todo instanciado: por silueta, un InstancedMesh por material (laterales, frentes, detalles, metal, cristal,
// pantalla y marquesina). Las pantallas y marquesinas eligen su celda del atlas con el atributo aCelda.
import {
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RingGeometry,
  Shape,
  SphereGeometry,
  TorusGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Texture } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { cargarPBR } from "./cargador-pbr";
import { PINBALLS, TITULOS } from "./catalogo";
import {
  ALTO_ATLAS,
  ALTO_PANEL_PX,
  ANCHO_ATLAS,
  CELDA_PX,
  COLUMNAS_ARTE,
  FILAS_ARTE,
  LADO_M,
  MARGEN_CELDA,
  NUM_ARTES,
  crearArteSalon,
} from "./salon-arte";
import type { ArteSalon, ControlPanel, PanelMandos } from "./salon-arte";
import {
  CELDA_AIRHOCKEY,
  CELDA_PREMIOS,
  ALTO_ATLAS_MARQ,
  ALTO_MARQ,
  ANCHO_ATLAS_MARQ,
  ANCHO_MARQ,
  COLUMNAS_MARQUESINAS,
  celdaPinball,
  crearAtlasMarquesinas,
} from "./marquesinas-salon";
import {
  ALTO_CELDA,
  ANCHO_CELDA,
  CELDA_APAGADA,
  CELDA_ATRACCION,
  CELDA_CAMPO_PINBALL,
  COLUMNAS_PANTALLAS,
  LADO_ATLAS,
  crearAtlasPantallas,
} from "./pantallas-salon";
import type { Colocacion, Salon, Silueta } from "./tipos";

// ---------- constantes ----------

/** Por debajo de esta altura el color de vértice oscurece el mueble (oclusión de suelo). */
const AO_ALTURA = 0.12;
const AO_SUELO = 0.6;
const GRADOS = Math.PI / 180;
const INCLINACION_PANTALLA = -12 * GRADOS;
const ANCHO_CUERPO = 0.7;

/** Radio de los cantos redondeados (m) y segmentos por esquina. */
const RADIO_BISEL = 0.012;
const SEGMENTOS_BISEL = 2;
/** Grueso del bisel de los laterales extruidos (m). */
const BISEL_LATERAL = 0.008;

/** Emisiva en HDR: por encima de 1 para que el bloom haga brillar las pantallas y marquesinas. */
const INTENSIDAD_PANTALLA = 2;
const INTENSIDAD_MARQUESINA = 1.5;
/** Fuerza del relieve del vinilo en el normal map. */
const ESCALA_NORMAL_ARTE = 0.7;

const COLOR_NEGRO = "#17171a";
/** T-molding: perfil de goma de color en los cantos del frente. */
const COLOR_TMOLDE = "#a8342b";
const COLOR_METAL = "#8d8f94";
const COLOR_BOLA = "#a8443a";
const COLORES_BOTONES = ["#b84a3a", "#d6b640", "#3e62a8"];
const COLORES_GRUA: [string, string][] = [
  ["#7a5a8a", "#4a3a5a"],
  ["#8a5a5a", "#5a3a3a"],
  ["#5a7a8a", "#3a4a5a"],
];
const COLORES_PELUCHE = ["#c98a8a", "#8ab0c9", "#c9c08a", "#9ac98a", "#b08ac9", "#c9a88a"];

/** Mandos del panel de los verticales: x respecto al centro y z absoluta (m). */
const X_PALANCA = -0.16;
const Z_PALANCA = 0.36;
const RADIO_BASE_PALANCA = 0.03;
const X_PRIMER_BOTON = -0.02;
const SEPARACION_BOTONES = 0.09;
const Z_BOTONES = 0.37;
const RADIO_BOTON = 0.024;
const NUM_BOTONES = 3;

/** Variación por instancia del arte: desfase máximo de UV y brillo ±15 %. */
const DESFASE_UV_MAX = 0.04;
const VARIACION_BRILLO = 0.15;
/** El frente usa otro arte que el lateral: se salta este número de celdas. */
const SALTO_ARTE_FRENTE = 3;
const PRIMO_ARTE = 7;
/** Zona 0 del atributo aZona = arte del lateral; las zonas 1 y 2 son las franjas de panel del atlas. */
const ZONA_ARTE = 0;

type Par = [number, number];

/** Proyecta el UV de una geometría ya colocada sobre el arte: por eje dominante de la normal, a LADO_M metros por celda. */
function proyectarUvArte(g: BufferGeometry): void {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  const mitad = LADO_M / 2;
  for (let i = 0; i < pos.count; i++) {
    const nx = nor.getX(i);
    const ny = nor.getY(i);
    const nz = nor.getZ(i);
    const ax = Math.abs(nx);
    const ay = Math.abs(ny);
    const az = Math.abs(nz);
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    if (ax >= ay && ax >= az) {
      uv.setXY(i, (nx > 0 ? mitad - z : z + mitad) / LADO_M, y / LADO_M);
    } else if (az >= ay) {
      uv.setXY(i, (nz > 0 ? x + mitad : mitad - x) / LADO_M, y / LADO_M);
    } else {
      uv.setXY(i, (x + mitad) / LADO_M, (z + mitad) / LADO_M);
    }
  }
}

// ---------- acumulador de geometría ----------

/** Junta geometrías ya colocadas en una sola, con color de vértice y oclusión de suelo. */
class Acumulador {
  private readonly piezas: BufferGeometry[] = [];

  /** Con `conArte`, las piezas llevan UV proyectado sobre el atlas de arte y el atributo aZona. */
  private readonly conArte: boolean;

  constructor(conArte = false) {
    this.conArte = conArte;
  }

  /** Añade una geometría ya colocada (espacio de la máquina, origen en el suelo). `zona` > 0 conserva su UV (franja de panel). */
  anadir(geo: BufferGeometry, color = "#ffffff", conAO = true, zona = ZONA_ARTE): void {
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const pos = g.getAttribute("position");
    if (this.conArte) {
      if (zona === ZONA_ARTE) proyectarUvArte(g);
      g.setAttribute("aZona", new BufferAttribute(new Float32Array(pos.count).fill(zona), 1));
    }
    const c = new Color(color);
    const col = new Float32Array(pos.count * 3);
    for (let i = 0; i < pos.count; i++) {
      const ao = conAO && pos.getY(i) < AO_ALTURA - 1e-4 ? AO_SUELO : 1;
      col[i * 3] = c.r * ao;
      col[i * 3 + 1] = c.g * ao;
      col[i * 3 + 2] = c.b * ao;
    }
    g.setAttribute("color", new BufferAttribute(col, 3));
    this.piezas.push(g);
  }

  /** Caja centrada en (x,y,z); si cruza la altura del AO se parte para que haya vértices a 0,12 m. */
  caja(ancho: number, alto: number, fondo: number, x: number, y: number, z: number, color = "#ffffff"): void {
    const y0 = y - alto / 2;
    const y1 = y + alto / 2;
    if (y0 < AO_ALTURA - 1e-4 && y1 > AO_ALTURA + 1e-4) {
      this.caja(ancho, AO_ALTURA - y0, fondo, x, (y0 + AO_ALTURA) / 2, z, color);
      this.caja(ancho, y1 - AO_ALTURA, fondo, x, (AO_ALTURA + y1) / 2, z, color);
      return;
    }
    const g = new BoxGeometry(ancho, alto, fondo);
    g.translate(x, y, z);
    this.anadir(g, color);
  }

  /** Caja de cantos redondeados centrada en (x,y,z). El oscurecimiento de suelo se degrada por interpolación. */
  cajaRedonda(ancho: number, alto: number, fondo: number, x: number, y: number, z: number, color = "#ffffff", radio = RADIO_BISEL): void {
    const g = new RoundedBoxGeometry(ancho, alto, fondo, SEGMENTOS_BISEL, radio);
    g.translate(x, y, z);
    this.anadir(g, color);
  }

  /** Cilindro vertical centrado en (x,y,z). */
  cilindro(rArriba: number, rAbajo: number, alto: number, x: number, y: number, z: number, color: string, conAO = true): void {
    const g = new CylinderGeometry(rArriba, rAbajo, alto, 12, 1);
    g.translate(x, y, z);
    this.anadir(g, color, conAO);
  }

  esfera(r: number, x: number, y: number, z: number, color: string): void {
    const g = new SphereGeometry(r, 10, 8);
    g.translate(x, y, z);
    this.anadir(g, color, false);
  }

  /** Junta todo en una geometría; null si no se añadió nada. */
  construir(): BufferGeometry | null {
    if (this.piezas.length === 0) return null;
    const total = mergeGeometries(this.piezas, false);
    for (let i = 0; i < this.piezas.length; i++) this.piezas[i].dispose();
    return total;
  }
}

// ---------- ayudas de geometría ----------

/** Lateral extruido: `perfil` son pares (z, y) del contorno; `ancho` es el grueso en x, centrado en `x`. */
function perfilExtruido(perfil: Par[], ancho: number, x = 0): BufferGeometry {
  const forma = new Shape();
  forma.moveTo(perfil[0][0], perfil[0][1]);
  for (let i = 1; i < perfil.length; i++) forma.lineTo(perfil[i][0], perfil[i][1]);
  forma.closePath();
  // el bisel (hacia dentro del contorno) redondea los cantos sin cambiar la silueta
  const bisel = Math.min(BISEL_LATERAL, ancho / 4);
  const g = new ExtrudeGeometry(forma, {
    depth: ancho - 2 * bisel,
    bevelEnabled: true,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelOffset: -bisel,
    bevelSegments: 2,
  });
  g.translate(0, 0, -(ancho - 2 * bisel) / 2);
  g.rotateY(-Math.PI / 2);
  g.translate(x, 0, 0);
  return g;
}

/** Placa fina (largo en y, grueso en z) girada rotX y puesta a distancia `d` sobre su normal desde (x,y,z). */
function losa(ancho: number, largo: number, grueso: number, rotX: number, x: number, y: number, z: number, d: number): BufferGeometry {
  const g = new BoxGeometry(ancho, largo, grueso);
  g.rotateX(rotX);
  g.translate(x, y - Math.sin(rotX) * d, z + Math.cos(rotX) * d);
  return g;
}

/** Plano de pantalla con abombado suave: z = a·(1−x²)(1−y²), 8×6 segmentos. */
function planoPantalla(ancho: number, alto: number, abombado: number): PlaneGeometry {
  const g = new PlaneGeometry(ancho, alto, 8, 6);
  const pos = g.getAttribute("position");
  for (let i = 0; i < pos.count; i++) {
    const nx = pos.getX(i) / (ancho / 2);
    const ny = pos.getY(i) / (alto / 2);
    pos.setZ(i, abombado * (1 - nx * nx) * (1 - ny * ny));
  }
  g.computeVertexNormals();
  return g;
}

/** Pantalla inclinada pegada a un plano que se inclina rotX; `d` es la distancia sobre ese plano. */
function pantallaInclinada(ancho: number, alto: number, rotX: number, y: number, z: number, d: number, abombado = 0.012): BufferGeometry {
  const g = planoPantalla(ancho, alto, abombado);
  g.rotateX(rotX);
  g.translate(0, y - Math.sin(rotX) * d, z + Math.cos(rotX) * d);
  return g;
}

function pseudoazar(n: number): number {
  const s = Math.sin(n * 12.9898 + 4.1414) * 43758.5453;
  return s - Math.floor(s);
}

// ---------- modelos ----------

/** Geometrías de una silueta, una por ranura de material. */
interface Modelo {
  lateral: BufferGeometry | null;
  frente: BufferGeometry | null;
  detalle: BufferGeometry | null;
  metal: BufferGeometry | null;
  vidrio: BufferGeometry | null;
  pantalla: BufferGeometry | null;
  marquesina: BufferGeometry | null;
  /** Desplazamientos en y de cada tira de marquesina (los pinballs llevan tres por máquina). */
  tiras: number[];
}

interface Juego {
  lat: Acumulador;
  fre: Acumulador;
  det: Acumulador;
  met: Acumulador;
}

function nuevoJuego(): Juego {
  return { lat: new Acumulador(true), fre: new Acumulador(true), det: new Acumulador(), met: new Acumulador() };
}

function cerrarModelo(j: Juego, pantalla: BufferGeometry | null, marquesina: BufferGeometry | null, vidrio: BufferGeometry | null = null, tiras: number[] = [0]): Modelo {
  return {
    lateral: j.lat.construir(),
    frente: j.fre.construir(),
    detalle: j.det.construir(),
    metal: j.met.construir(),
    vidrio,
    pantalla,
    marquesina,
    tiras,
  };
}

// --- verticales ---

interface ParamVertical {
  perfil: Par[];
  zPuerta: number;
  yBordePanel: number;
  zFinPanel: number;
  yFinPanel: number;
  anchoPanel: number;
  /** Franja del atlas con el relieve de los botones de este modelo (1 = primera). */
  zonaPanel: number;
  alas: boolean;
  /** Punto de la cara inclinada del monitor (z, y) abajo del todo. */
  cara: Par;
  yPantalla: number;
  anchoBisel: number;
  altoBisel: number;
  /** Cara frontal de la cabecera: z y rango de y. */
  cabecera: { z: number; yMin: number; yMax: number };
  yMarquesina: number;
}

const TAN_PANTALLA = Math.tan(-INCLINACION_PANTALLA);

const VERTICAL_A: ParamVertical = {
  perfil: [[-0.425, 0], [0.3, 0], [0.3, 0.12], [0.3, 0.9], [0.425, 0.95], [0.425, 1.0], [0.26, 1.04], [0.26 - 0.5 * TAN_PANTALLA, 1.54], [0.27, 1.54], [0.27, 1.8], [-0.425, 1.8], [-0.425, 0.12]],
  zPuerta: 0.3,
  yBordePanel: 0.9,
  zFinPanel: 0.425,
  yFinPanel: 0.95,
  anchoPanel: 0.64,
  zonaPanel: 1,
  alas: false,
  cara: [0.26, 1.04],
  yPantalla: 1.3,
  anchoBisel: 0.62,
  altoBisel: 0.5,
  cabecera: { z: 0.27, yMin: 1.54, yMax: 1.8 },
  yMarquesina: 1.62,
};

const VERTICAL_B: ParamVertical = {
  perfil: [[-0.425, 0], [0.28, 0], [0.28, 0.12], [0.28, 0.86], [0.425, 0.92], [0.425, 0.98], [0.24, 1.02], [0.24 - 0.46 * TAN_PANTALLA, 1.48], [0.37, 1.62], [0.37, 1.9], [-0.2, 1.9], [-0.425, 1.72], [-0.425, 0.12]],
  zPuerta: 0.28,
  yBordePanel: 0.86,
  zFinPanel: 0.425,
  yFinPanel: 0.92,
  anchoPanel: 0.78,
  zonaPanel: 2,
  alas: true,
  cara: [0.24, 1.02],
  yPantalla: 1.25,
  anchoBisel: 0.56,
  altoBisel: 0.44,
  cabecera: { z: 0.37, yMin: 1.62, yMax: 1.9 },
  yMarquesina: 1.76,
};

/** Altura de la cubierta del panel de mandos en la profundidad z. */
function alturaPanel(p: ParamVertical, z: number): number {
  return p.yBordePanel + ((z - p.zPuerta) * (p.yFinPanel - p.yBordePanel)) / (p.zFinPanel - p.zPuerta) + 0.014;
}

function ponerPanelDeMandos(p: ParamVertical, j: Juego): void {
  const dz = p.zFinPanel - p.zPuerta;
  const dy = p.yFinPanel - p.yBordePanel;
  const alfa = Math.atan2(dy, dz);
  const largo = Math.hypot(dz, dy);
  j.fre.anadir(losa(p.anchoPanel, largo, 0.014, -Math.PI / 2 - alfa, 0, (p.yBordePanel + p.yFinPanel) / 2, (p.zPuerta + p.zFinPanel) / 2, 0.007), "#ffffff", true, p.zonaPanel);
  // T-molding en el canto delantero del panel
  j.det.caja(p.anchoPanel, 0.014, 0.014, 0, p.yFinPanel + 0.005, p.zFinPanel + 0.003, COLOR_TMOLDE);
  if (p.alas) {
    for (let lado = -1; lado <= 1; lado += 2) j.lat.caja(0.045, 0.1, 0.2, lado * 0.3675, 0.91, 0.34);
  }
  // palanca
  const yPalanca = alturaPanel(p, Z_PALANCA);
  j.met.cilindro(RADIO_BASE_PALANCA, RADIO_BASE_PALANCA, 0.012, X_PALANCA, yPalanca + 0.006, Z_PALANCA, COLOR_METAL, false);
  j.det.cilindro(0.007, 0.007, 0.07, X_PALANCA, yPalanca + 0.045, Z_PALANCA, COLOR_NEGRO, false);
  j.det.esfera(0.02, X_PALANCA, yPalanca + 0.085, Z_PALANCA, COLOR_BOLA);
  // tres botones
  for (let i = 0; i < NUM_BOTONES; i++) {
    const x = X_PRIMER_BOTON + i * SEPARACION_BOTONES;
    j.det.cilindro(0.022, RADIO_BOTON, 0.014, x, alturaPanel(p, Z_BOTONES) + 0.007, Z_BOTONES, COLORES_BOTONES[i], false);
  }
}

/** Panel de mandos de un vertical tal como lo pinta el atlas: la palanca y los tres botones en su sitio. */
function panelDeMandos(p: ParamVertical): PanelMandos {
  const fondo = p.zFinPanel - p.zPuerta;
  const controles: ControlPanel[] = [
    { x: X_PALANCA, t: (Z_PALANCA - p.zPuerta) / fondo, radio: RADIO_BASE_PALANCA, tipo: "palanca", color: COLOR_METAL },
  ];
  for (let i = 0; i < NUM_BOTONES; i++) {
    controles.push({
      x: X_PRIMER_BOTON + i * SEPARACION_BOTONES,
      t: (Z_BOTONES - p.zPuerta) / fondo,
      radio: RADIO_BOTON,
      tipo: "boton",
      color: COLORES_BOTONES[i],
    });
  }
  return { ancho: p.anchoPanel, fondo, controles };
}

function ponerFrenteInferior(p: ParamVertical, j: Juego): void {
  const z = p.zPuerta;
  j.fre.caja(ANCHO_CUERPO - 0.05, p.yBordePanel - AO_ALTURA, 0.006, 0, (AO_ALTURA + p.yBordePanel) / 2, z + 0.003);
  j.det.caja(ANCHO_CUERPO - 0.05, AO_ALTURA, 0.006, 0, AO_ALTURA / 2, z + 0.003, COLOR_NEGRO);
  // puerta de monedas metálica con dos ranuras y devolución
  j.met.caja(0.15, 0.24, 0.012, 0, 0.58, z + 0.006, COLOR_METAL);
  j.det.caja(0.025, 0.045, 0.006, -0.035, 0.63, z + 0.013, "#8a3a30");
  j.det.caja(0.025, 0.045, 0.006, 0.035, 0.63, z + 0.013, "#8a3a30");
  j.det.caja(0.06, 0.035, 0.006, 0, 0.5, z + 0.013, COLOR_NEGRO);
}

function construirVertical(p: ParamVertical): Modelo {
  const j = nuevoJuego();
  j.lat.anadir(perfilExtruido(p.perfil, ANCHO_CUERPO));
  ponerFrenteInferior(p, j);
  ponerPanelDeMandos(p, j);
  // bisel del monitor: placa de color del frente, marco negro y pantalla abombada
  const zCara = p.cara[0] - (p.yPantalla - p.cara[1]) * TAN_PANTALLA;
  j.fre.anadir(losa(p.anchoBisel, p.altoBisel, 0.006, INCLINACION_PANTALLA, 0, p.yPantalla, zCara, 0.003));
  j.det.anadir(losa(0.46, 0.36, 0.004, INCLINACION_PANTALLA, 0, p.yPantalla, zCara, 0.008), COLOR_NEGRO, false);
  const pantalla = pantallaInclinada(0.4, 0.3, INCLINACION_PANTALLA, p.yPantalla, zCara, 0.0105);
  // cabecera con la marquesina
  const alto = p.cabecera.yMax - p.cabecera.yMin;
  j.fre.caja(ANCHO_CUERPO - 0.05, alto, 0.004, 0, p.cabecera.yMin + alto / 2, p.cabecera.z + 0.002);
  for (let lado = -1; lado <= 1; lado += 2) {
    j.det.caja(0.012, alto, 0.008, lado * (ANCHO_CUERPO / 2 - 0.016), p.cabecera.yMin + alto / 2, p.cabecera.z + 0.004, COLOR_TMOLDE);
  }
  j.det.caja(0.66, 0.2, 0.004, 0, p.yMarquesina, p.cabecera.z + 0.005, COLOR_NEGRO);
  const marquesina = new PlaneGeometry(0.62, 0.16);
  marquesina.translate(0, p.yMarquesina, p.cabecera.z + 0.008);
  return cerrarModelo(j, pantalla, marquesina);
}

// --- cocktail ---

function ponerControlesCocktail(j: Juego): void {
  for (let lado = -1; lado <= 1; lado += 2) {
    const z = 0.255 * lado;
    j.met.cilindro(0.03, 0.03, 0.008, -0.12, 0.748, z, COLOR_METAL, false);
    j.det.cilindro(0.007, 0.007, 0.05, -0.12, 0.777, z, COLOR_NEGRO, false);
    j.det.esfera(0.018, -0.12, 0.807, z, COLOR_BOLA);
    j.det.cilindro(0.02, 0.022, 0.012, 0.05, 0.75, z, COLORES_BOTONES[0], false);
    j.det.cilindro(0.02, 0.022, 0.012, 0.13, 0.75, z, COLORES_BOTONES[2], false);
  }
}

function ponerTaburetes(j: Juego): void {
  for (let lado = -1; lado <= 1; lado += 2) {
    const x = 0.62 * lado;
    j.det.cilindro(0.16, 0.15, 0.05, x, 0.47, 0, "#6a3a3a", false);
    j.met.cilindro(0.02, 0.02, 0.44, x, 0.22, 0, COLOR_METAL, false);
    j.met.cilindro(0.14, 0.15, 0.02, x, 0.01, 0, COLOR_METAL, true);
  }
}

function construirCocktail(): Modelo {
  const j = nuevoJuego();
  j.lat.cajaRedonda(0.46, 0.66, 0.62, 0, 0.33, 0);
  j.fre.cajaRedonda(0.56, 0.08, 0.72, 0, 0.7, 0, "#ffffff", 0.02);
  j.det.caja(0.58, 0.012, 0.74, 0, 0.68, 0, COLOR_TMOLDE);
  for (let lado = -1; lado <= 1; lado += 2) {
    j.lat.cajaRedonda(0.03, 0.03, 0.72, lado * 0.265, 0.755, 0, "#ffffff", 0.008);
    j.lat.cajaRedonda(0.5, 0.03, 0.03, 0, 0.755, lado * 0.345, "#ffffff", 0.008);
  }
  j.det.caja(0.5, 0.004, 0.66, 0, 0.742, 0, "#101012");
  ponerControlesCocktail(j);
  ponerTaburetes(j);
  const pantalla = planoPantalla(0.4, 0.3, 0.006);
  pantalla.rotateX(-Math.PI / 2);
  pantalla.translate(0, 0.7465, 0);
  return cerrarModelo(j, pantalla, null);
}

// --- cabina de carreras ---

const PERFIL_LATERAL_CARRERAS: Par[] = [[-0.85, 0], [0.85, 0], [0.85, 0.12], [0.85, 0.62], [0.55, 0.62], [0.3, 0.95], [-0.05, 1.0], [-0.05, 1.75], [-0.85, 1.75], [-0.85, 0.12]];
const INCLINACION_CARRERAS = -10 * GRADOS;

function ponerVolante(j: Juego): void {
  const eje = 1.07;
  const largo = 0.2;
  const dir = new Vector3(0, Math.cos(eje), Math.sin(eje));
  const centroEje = new Vector3(0, 0.93, 0.05).addScaledVector(dir, largo / 2);
  const eje3 = new CylinderGeometry(0.018, 0.018, largo, 8, 1);
  eje3.rotateX(eje);
  eje3.translate(centroEje.x, centroEje.y, centroEje.z);
  j.met.anadir(eje3, COLOR_METAL, false);
  const centro = new Vector3(0, 0.93, 0.05).addScaledVector(dir, largo);
  const aro = new TorusGeometry(0.16, 0.025, 8, 20);
  aro.rotateX(-0.5);
  aro.translate(centro.x, centro.y, centro.z);
  j.det.anadir(aro, "#1a1a1d", false);
  const radio = new BoxGeometry(0.3, 0.02, 0.02);
  radio.rotateX(-0.5);
  radio.translate(centro.x, centro.y, centro.z);
  j.det.anadir(radio, "#1a1a1d", false);
  const radio2 = new BoxGeometry(0.02, 0.15, 0.02);
  radio2.rotateX(-0.5);
  radio2.translate(centro.x, centro.y - 0.07 * 0.88, centro.z - 0.07 * 0.48);
  j.det.anadir(radio2, "#1a1a1d", false);
}

function ponerPedales(j: Juego): void {
  for (let lado = -1; lado <= 1; lado += 2) {
    const g = new BoxGeometry(0.08, 0.012, 0.12);
    g.rotateX(-0.6);
    g.translate(0.1 * lado, 0.2, 0.17);
    j.met.anadir(g, COLOR_METAL, false);
  }
}

function construirCarreras(): Modelo {
  const j = nuevoJuego();
  j.lat.anadir(perfilExtruido(PERFIL_LATERAL_CARRERAS, 0.04, -0.505));
  j.lat.anadir(perfilExtruido(PERFIL_LATERAL_CARRERAS, 0.04, 0.505));
  j.lat.cajaRedonda(1.05, 0.12, 1.7, 0, 0.06, 0);
  j.lat.cajaRedonda(0.97, 1.63, 0.8, 0, 0.935, -0.45);
  j.fre.caja(0.97, 0.26, 0.006, 0, 1.62, -0.047);
  j.fre.cajaRedonda(0.97, 0.06, 0.15, 0, 0.9, 0.025, "#ffffff", 0.02);
  j.det.caja(0.97, 0.012, 0.012, 0, 0.9, 0.102, COLOR_TMOLDE);
  j.met.caja(0.14, 0.2, 0.01, 0.28, 0.5, -0.045, COLOR_METAL);
  j.det.caja(0.4, 0.04, 0.004, -0.2, 0.7, -0.046, COLOR_NEGRO);
  // monitor: capuchón negro inclinado y pantalla
  j.det.anadir(losa(0.62, 0.48, 0.03, INCLINACION_CARRERAS, 0, 1.28, -0.03, 0), COLOR_NEGRO, false);
  const pantalla = pantallaInclinada(0.55, 0.41, INCLINACION_CARRERAS, 1.28, -0.03, 0.017, 0.015);
  // asiento, volante y pedales
  j.det.caja(0.4, 0.36, 0.4, 0, 0.3, 0.58, "#3a2e3a");
  j.det.caja(0.46, 0.1, 0.46, 0, 0.53, 0.58, "#6a3a3a");
  j.det.caja(0.46, 0.56, 0.1, 0, 0.86, 0.8, "#6a3a3a");
  ponerVolante(j);
  ponerPedales(j);
  const marquesina = new PlaneGeometry(0.9, 0.225);
  marquesina.translate(0, 1.62, -0.043);
  return cerrarModelo(j, pantalla, marquesina);
}

// --- pinball ---

const INCLINACION_PINBALL = 6.5 * GRADOS;
const ALTURA_MESA = 0.859;
const Z_CARA_CABEZAL = -0.59;
const TIRAS_CABEZAL = [1.6, 1.44, 1.28];

/** Coloca una geometría dada en el marco de la mesa inclinada (origen en el centro de la superficie del juego). */
function enMesa(g: BufferGeometry, x: number, y: number, z: number): BufferGeometry {
  g.translate(x, y, z);
  g.rotateX(INCLINACION_PINBALL);
  g.translate(0, ALTURA_MESA, 0);
  return g;
}

function ponerPatasPinball(j: Juego): void {
  const patas: [number, number, number][] = [
    [-0.31, 0.59, 0.57],
    [0.31, 0.59, 0.57],
    [-0.31, 0.73, -0.62],
    [0.31, 0.73, -0.62],
  ];
  for (let i = 0; i < patas.length; i++) {
    j.met.cilindro(0.028, 0.024, patas[i][1], patas[i][0], patas[i][1] / 2, patas[i][2], COLOR_METAL, false);
  }
}

function ponerCabezal(j: Juego): void {
  j.lat.cajaRedonda(0.7, 0.8, 0.14, 0, 1.32, -0.66);
  j.fre.caja(0.64, 0.76, 0.004, 0, 1.34, Z_CARA_CABEZAL - 0.002);
  j.det.caja(0.68, 0.52, 0.004, 0, 1.44, Z_CARA_CABEZAL + 0.0015, COLOR_NEGRO);
  j.det.caja(0.6, 0.2, 0.004, 0, 1.08, Z_CARA_CABEZAL + 0.0015, "#1a1620");
  for (let i = -1; i <= 1; i++) j.det.caja(0.08, 0.05, 0.004, i * 0.16, 1.08, Z_CARA_CABEZAL + 0.0045, "#d9b04a");
}

function construirPinball(): Modelo {
  const j = nuevoJuego();
  j.lat.anadir(enMesa(new RoundedBoxGeometry(0.72, 0.2, 1.4, SEGMENTOS_BISEL, 0.02), 0, -0.1, 0), "#ffffff", false);
  for (let lado = -1; lado <= 1; lado += 2) {
    j.lat.anadir(enMesa(new RoundedBoxGeometry(0.03, 0.05, 1.4, SEGMENTOS_BISEL, 0.01), lado * 0.345, 0.025, 0), "#ffffff", false);
    const boton = new CylinderGeometry(0.02, 0.02, 0.03, 10);
    boton.rotateZ(Math.PI / 2);
    j.det.anadir(enMesa(boton, lado * 0.375, -0.03, 0.55), COLORES_BOTONES[lado < 0 ? 0 : 2], false);
  }
  j.lat.anadir(enMesa(new BoxGeometry(0.66, 0.05, 0.03), 0, 0.025, -0.685), "#ffffff", false);
  j.fre.anadir(enMesa(new BoxGeometry(0.72, 0.12, 0.03), 0, -0.04, 0.695), "#ffffff", false);
  ponerPatasPinball(j);
  ponerCabezal(j);
  const campo = new PlaneGeometry(0.64, 1.28);
  campo.rotateX(-Math.PI / 2);
  // la celda es 4:3 y el campo 1:2: se usa la franja central de 96 px de 256
  const uv = campo.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setX(i, 0.3125 + uv.getX(i) * 0.375);
  const campoPos = enMesa(campo, 0, 0.003, 0);
  const marquesina = new PlaneGeometry(0.64, 0.16);
  marquesina.translate(0, 0, Z_CARA_CABEZAL + 0.005);
  return cerrarModelo(j, campoPos, marquesina, null, TIRAS_CABEZAL);
}

// --- grúa de premios ---

function ponerPeluches(j: Juego): void {
  for (let i = 0; i < 14; i++) {
    const x = -0.28 + pseudoazar(i) * 0.56;
    const z = -0.28 + pseudoazar(i + 40) * 0.56;
    if (x > 0.12 && z > 0.12) continue;
    const r = 0.06 + pseudoazar(i + 80) * 0.03;
    const color = COLORES_PELUCHE[i % COLORES_PELUCHE.length];
    const y = 0.81 + r * 0.9;
    j.det.esfera(r, x, y, z, color);
    j.det.esfera(r * 0.72, x, y + r * 1.05, z, color);
    j.det.esfera(r * 0.3, x - r * 0.45, y + r * 1.65, z, color);
    j.det.esfera(r * 0.3, x + r * 0.45, y + r * 1.65, z, color);
  }
}

function ponerGarra(j: Juego): void {
  j.met.caja(0.7, 0.03, 0.04, 0, 1.62, 0);
  j.met.caja(0.1, 0.05, 0.1, 0.06, 1.6, 0.02, COLOR_METAL);
  j.met.cilindro(0.004, 0.004, 0.26, 0.06, 1.47, 0.02, COLOR_METAL, false);
  j.det.cilindro(0.035, 0.035, 0.05, 0.06, 1.31, 0.02, COLOR_NEGRO, false);
  for (let k = 0; k < 3; k++) {
    const g = new BoxGeometry(0.012, 0.1, 0.012);
    g.rotateZ(0.35);
    g.translate(0.04, -0.06, 0);
    g.rotateY((k * Math.PI * 2) / 3);
    g.translate(0.06, 1.31, 0.02);
    j.met.anadir(g, COLOR_METAL, false);
  }
}

function construirGrua(): Modelo {
  const j = nuevoJuego();
  j.lat.cajaRedonda(0.8, 0.78, 0.8, 0, 0.39, 0);
  j.lat.cajaRedonda(0.8, 0.2, 0.8, 0, 1.8, 0);
  j.fre.cajaRedonda(0.84, 0.05, 0.34, 0, 0.805, 0.27, "#ffffff", 0.015);
  j.det.caja(0.86, 0.012, 0.012, 0, 0.805, 0.442, COLOR_TMOLDE);
  j.fre.caja(0.76, 0.03, 0.76, 0, 0.795, 0);
  j.det.caja(0.18, 0.012, 0.18, 0.26, 0.815, 0.26, "#1a1a1d");
  // controles en la cubierta
  j.met.cilindro(0.03, 0.03, 0.012, -0.2, 0.837, 0.32, COLOR_METAL, false);
  j.det.cilindro(0.007, 0.007, 0.07, -0.2, 0.875, 0.32, COLOR_NEGRO, false);
  j.det.esfera(0.02, -0.2, 0.915, 0.32, COLOR_BOLA);
  j.det.cilindro(0.025, 0.027, 0.014, 0, 0.837, 0.34, COLORES_BOTONES[1], false);
  j.met.caja(0.08, 0.1, 0.01, 0.2, 0.55, 0.405, COLOR_METAL);
  for (let sx = -1; sx <= 1; sx += 2) {
    for (let sz = -1; sz <= 1; sz += 2) j.met.caja(0.03, 0.9, 0.03, sx * 0.385, 1.26, sz * 0.385, COLOR_METAL);
  }
  ponerPeluches(j);
  ponerGarra(j);
  const vidrio = new BoxGeometry(0.76, 0.9, 0.76);
  vidrio.translate(0, 1.24, 0);
  const marquesina = new PlaneGeometry(0.7, 0.175);
  marquesina.translate(0, 1.8, 0.403);
  return cerrarModelo(j, null, marquesina, vidrio);
}

// --- air-hockey ---

function ponerMarcasAirHockey(j: Juego): void {
  j.det.caja(1.0, 0.002, 0.012, 0, 0.741, 0, "#c96b6b");
  const centro = new RingGeometry(0.12, 0.13, 28);
  centro.rotateX(-Math.PI / 2);
  centro.translate(0, 0.7415, 0);
  j.det.anadir(centro, "#c96b6b", false);
  for (let lado = -1; lado <= 1; lado += 2) {
    const area = new RingGeometry(0.16, 0.17, 20, 1, 0, Math.PI);
    area.rotateX(-Math.PI / 2);
    if (lado < 0) area.rotateY(Math.PI);
    area.translate(0, 0.7415, 1.02 * lado);
    j.det.anadir(area, "#6aa0c8", false);
    j.det.caja(0.34, 0.03, 0.06, 0, 0.745, 1.02 * lado, COLOR_NEGRO);
  }
}

function ponerManetasAirHockey(j: Juego): void {
  j.det.cilindro(0.045, 0.045, 0.012, 0.1, 0.746, 0.3, "#2a2a30", false);
  const manetas: [number, number, string][] = [[-0.2, 0.7, "#a8443a"], [0.25, -0.6, "#3e62a8"]];
  for (let i = 0; i < manetas.length; i++) {
    j.det.cilindro(0.055, 0.055, 0.012, manetas[i][0], 0.746, manetas[i][1], manetas[i][2], false);
    j.det.cilindro(0.025, 0.03, 0.035, manetas[i][0], 0.77, manetas[i][1], manetas[i][2], false);
  }
}

function construirAirHockey(): Modelo {
  const j = nuevoJuego();
  j.det.caja(0.96, 0.1, 1.96, 0, 0.05, 0, COLOR_NEGRO);
  j.lat.cajaRedonda(1.0, 0.6, 2.0, 0, 0.4, 0);
  j.fre.cajaRedonda(1.04, 0.04, 2.04, 0, 0.72, 0, "#ffffff", 0.015);
  for (let lado = -1; lado <= 1; lado += 2) {
    j.lat.cajaRedonda(0.06, 0.07, 2.1, lado * 0.52, 0.775, 0, "#ffffff", 0.02);
    j.det.caja(0.012, 0.012, 2.1, lado * 0.552, 0.775, 0, COLOR_TMOLDE);
    for (let fin = -1; fin <= 1; fin += 2) j.lat.cajaRedonda(0.35, 0.07, 0.06, lado * 0.345, 0.775, fin * 1.02, "#ffffff", 0.02);
  }
  j.det.caja(0.5, 0.1, 0.05, 0, 0.865, -1.06, COLOR_NEGRO);
  j.det.caja(0.07, 0.05, 0.01, -0.1, 0.865, -1.03, "#c9402a");
  j.det.caja(0.07, 0.05, 0.01, 0.1, 0.865, -1.03, "#c9402a");
  ponerMarcasAirHockey(j);
  ponerManetasAirHockey(j);
  const rotulo = new PlaneGeometry(0.9, 0.225);
  rotulo.rotateY(Math.PI / 2);
  rotulo.translate(0.502, 0.4, 0);
  return cerrarModelo(j, null, rotulo);
}

const CONSTRUCTORES: Record<Silueta, () => Modelo> = {
  verticalA: () => construirVertical(VERTICAL_A),
  verticalB: () => construirVertical(VERTICAL_B),
  cocktail: construirCocktail,
  carreras: construirCarreras,
  pinball: construirPinball,
  grua: construirGrua,
  airhockey: construirAirHockey,
};

const ORDEN_SILUETAS: Silueta[] = ["verticalA", "verticalB", "cocktail", "carreras", "pinball", "grua", "airhockey"];

// ---------- materiales ----------

interface ParamCelda {
  clave: string;
  columnas: number;
  anchoCelda: number;
  altoCelda: number;
  anchoAtlas: number;
  altoAtlas: number;
  scanlines: boolean;
}

/**
 * Máscara RGB de fósforo y scanlines. Se atenúan según la derivada del UV para que lejos (menos de un
 * píxel por línea) no haya moiré: solo se ven de cerca.
 */
const GLSL_FILTRO_PANTALLA = `
float pxX = fwidth(vCeldaUv.x) * 256.0;
float pxY = fwidth(vCeldaUv.y) * 192.0;
float verMascara = 1.0 - smoothstep(0.25, 0.6, pxX);
float verLineas = 1.0 - smoothstep(0.25, 0.6, pxY);
vec3 mascara = 0.5 + 0.5 * cos(vCeldaUv.x * 256.0 * 6.2831853 + vec3(0.0, 2.0943951, 4.1887902));
totalEmissiveRadiance *= mix(vec3(1.0), 0.92 + 0.16 * mascara, verMascara * 0.6);
totalEmissiveRadiance *= 1.0 - 0.12 * verLineas * pow(abs(sin(vCeldaUv.y * 3.14159265 * 192.0)), 3.0);
`;

function decimal(v: number): string {
  return v.toFixed(6);
}

/** Cambia el UV del mapa por celda del atlas según el atributo instanciado aCelda (y, si se pide, añade scanlines). */
function parchearCelda(mat: MeshStandardMaterial, p: ParamCelda): void {
  const col = decimal(p.columnas);
  const cw = decimal(p.anchoCelda / p.anchoAtlas);
  const ch = decimal(p.altoCelda / p.altoAtlas);
  mat.customProgramCacheKey = () => p.clave;
  mat.onBeforeCompile = (shader) => {
    const uvCelda =
      `vec2 uvCelda = vec2((mod(aCelda, ${col}) + clamp(uv.x, 0.004, 0.996)) * ${cw}, ` +
      `1.0 - (floor(aCelda / ${col}) + 1.0 - clamp(uv.y, 0.004, 0.996)) * ${ch});`;
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute float aCelda;\nvarying vec2 vCeldaUv;\nvoid main() {")
      .replace(
        "#include <uv_vertex>",
        `#include <uv_vertex>\nvCeldaUv = uv;\n${uvCelda}\n#ifdef USE_MAP\nvMapUv = uvCelda;\n#endif\n#ifdef USE_EMISSIVEMAP\nvEmissiveMapUv = uvCelda;\n#endif`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying vec2 vCeldaUv;\nvoid main() {")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>${p.scanlines ? GLSL_FILTRO_PANTALLA : ""}`);
  };
}

/**
 * Vinilo de laterales y frentes: el arte sale del atlas por instancia (aVariacion = celda, desfase U, desfase V, brillo)
 * y la franja de panel de mandos por vértice (aZona). Los mapas comparten una sola UV, la del atlas.
 */
function parchearArte(mat: MeshStandardMaterial): void {
  const col = decimal(COLUMNAS_ARTE);
  const cw = decimal(CELDA_PX / ANCHO_ATLAS);
  const ch = decimal(CELDA_PX / ALTO_ATLAS);
  const margen = decimal(MARGEN_CELDA);
  const margenMax = decimal(1 - MARGEN_CELDA);
  const arriba = decimal((FILAS_ARTE * CELDA_PX) / ALTO_ATLAS);
  const altoPanel = decimal(ALTO_PANEL_PX / ALTO_ATLAS);
  const uvArte = `
vBrillo = aVariacion.w;
vec2 uvArte;
if (aZona < 0.5) {
  vec2 local = clamp(uv + aVariacion.yz, ${margen}, ${margenMax});
  vec2 celda = vec2(mod(aVariacion.x, ${col}), floor(aVariacion.x / ${col}));
  uvArte = vec2((celda.x + local.x) * ${cw}, 1.0 - (celda.y + 1.0 - local.y) * ${ch});
} else {
  vec2 local = clamp(uv, ${margen}, ${margenMax});
  float franja = aZona - 1.0;
  uvArte = vec2(local.x, 1.0 - (${arriba} + (franja + 1.0 - local.y) * ${altoPanel}));
}
#ifdef USE_MAP
vMapUv = uvArte;
#endif
#ifdef USE_NORMALMAP
vNormalMapUv = uvArte;
#endif
#ifdef USE_ROUGHNESSMAP
vRoughnessMapUv = uvArte;
#endif
`;
  mat.customProgramCacheKey = () => "salon-arte";
  mat.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("void main() {", "attribute vec4 aVariacion;\nattribute float aZona;\nvarying float vBrillo;\nvoid main() {")
      .replace("#include <uv_vertex>", `#include <uv_vertex>\n${uvArte}`);
    shader.fragmentShader = shader.fragmentShader
      .replace("void main() {", "varying float vBrillo;\nvoid main() {")
      .replace("#include <map_fragment>", "#include <map_fragment>\ndiffuseColor.rgb *= vBrillo;");
  };
}

/** Material del vinilo. El verde del normal map de texturas-proc va invertido: se compensa con la escala en y. */
function crearMaterialArte(arte: ArteSalon): MeshStandardMaterial {
  const mat = new MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    map: arte.color,
    normalMap: arte.normal,
    normalScale: new Vector2(ESCALA_NORMAL_ARTE, -ESCALA_NORMAL_ARTE),
    roughnessMap: arte.rough,
    roughness: 1,
    metalness: 0,
  });
  parchearArte(mat);
  return mat;
}

interface Materiales {
  arte: MeshStandardMaterial;
  detalle: MeshStandardMaterial;
  metal: MeshStandardMaterial;
  vidrio: MeshStandardMaterial;
  pantalla: MeshStandardMaterial;
  marquesina: MeshStandardMaterial;
}

/** Metal pintado: el color va en el vértice y el grano (normal + rugosidad) viene del PBR a escala de detalle. */
function crearMaterialMetal(): MeshStandardMaterial {
  const pbr = cargarPBR("metal", 2, 2);
  return new MeshStandardMaterial({
    color: 0xffffff,
    vertexColors: true,
    normalMap: pbr.normal,
    normalScale: new Vector2(0.5, 0.5),
    roughnessMap: pbr.rough,
    roughness: 0.9,
    metalness: 0.6,
  });
}

function crearMateriales(atlasPantallas: Texture, atlasMarquesinas: Texture, arte: ArteSalon): Materiales {
  const pantalla = new MeshStandardMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: atlasPantallas,
    emissiveIntensity: INTENSIDAD_PANTALLA,
    roughness: 0.08,
    metalness: 0,
  });
  parchearCelda(pantalla, {
    clave: "salon-pantalla",
    columnas: COLUMNAS_PANTALLAS,
    anchoCelda: ANCHO_CELDA,
    altoCelda: ALTO_CELDA,
    anchoAtlas: LADO_ATLAS,
    altoAtlas: LADO_ATLAS,
    scanlines: true,
  });
  const marquesina = new MeshStandardMaterial({
    color: 0x444444,
    map: atlasMarquesinas,
    emissive: 0xffffff,
    emissiveMap: atlasMarquesinas,
    emissiveIntensity: INTENSIDAD_MARQUESINA,
    roughness: 0.6,
    metalness: 0,
  });
  parchearCelda(marquesina, {
    clave: "salon-marquesina",
    columnas: COLUMNAS_MARQUESINAS,
    anchoCelda: ANCHO_MARQ,
    altoCelda: ALTO_MARQ,
    anchoAtlas: ANCHO_ATLAS_MARQ,
    altoAtlas: ALTO_ATLAS_MARQ,
    scanlines: false,
  });
  return {
    arte: crearMaterialArte(arte),
    detalle: new MeshStandardMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.5, metalness: 0 }),
    metal: crearMaterialMetal(),
    vidrio: new MeshStandardMaterial({ color: 0xcfe0e6, transparent: true, opacity: 0.14, roughness: 0.05, metalness: 0, depthWrite: false }),
    pantalla,
    marquesina,
  };
}

// ---------- instanciación ----------

/** Una colocación con sus colores y celdas ya resueltos. */
interface Item {
  coloc: Colocacion;
  lateral: Color;
  frente: Color;
  celdaPantalla: number;
  celdaMarquesina: number;
  matriz: Matrix4;
  /** Celda de arte del lateral y variación propia de la instancia. */
  arte: number;
  desfaseU: number;
  desfaseV: number;
  brillo: number;
}

function matrizDe(c: Colocacion): Matrix4 {
  const m = new Matrix4();
  m.compose(new Vector3(c.x, 0, c.z), new Quaternion().setFromAxisAngle(new Vector3(0, 1, 0), c.giroY), new Vector3(1, 1, 1));
  return m;
}

/** Cuatro verticales en modo atracción y dos apagadas, repartidas por el salón. */
function celdaVertical(titulo: number, contador: number): number {
  if (contador % 25 === 7) return CELDA_ATRACCION;
  if (contador % 50 === 30) return CELDA_APAGADA;
  return titulo;
}

function resolverItem(c: Colocacion, contadorVertical: number, contadorGrua: number): Item {
  const item: Item = {
    coloc: c,
    lateral: new Color("#888888"),
    frente: new Color("#666666"),
    celdaPantalla: 0,
    celdaMarquesina: 0,
    matriz: matrizDe(c),
    arte: 0,
    desfaseU: 0,
    desfaseV: 0,
    brillo: 1,
  };
  if (c.silueta === "pinball") {
    item.lateral.set(PINBALLS[c.titulo].cuerpo);
    item.frente.set(PINBALLS[c.titulo].acento);
    item.celdaPantalla = CELDA_CAMPO_PINBALL;
    item.celdaMarquesina = celdaPinball(c.titulo, 0);
  } else if (c.silueta === "grua") {
    const par = COLORES_GRUA[contadorGrua % COLORES_GRUA.length];
    item.lateral.set(par[0]);
    item.frente.set(par[1]);
    item.celdaMarquesina = CELDA_PREMIOS;
  } else if (c.silueta === "airhockey") {
    item.lateral.set("#3a4560");
    item.frente.set("#b9c4cc");
    item.celdaMarquesina = CELDA_AIRHOCKEY;
  } else {
    const t = TITULOS[c.titulo];
    item.lateral.set(t.lateral);
    item.frente.set(t.frente);
    const vertical = c.silueta === "verticalA" || c.silueta === "verticalB";
    item.celdaPantalla = vertical ? celdaVertical(c.titulo, contadorVertical) : c.titulo;
    item.celdaMarquesina = c.titulo;
  }
  return item;
}

/** Reparte arte, desfase de UV y brillo (±VARIACION_BRILLO) de forma estable según el índice de la colocación. */
function asignarVariacion(item: Item, indice: number): void {
  item.arte = Math.floor(pseudoazar(indice * PRIMO_ARTE + item.coloc.titulo) * NUM_ARTES) % NUM_ARTES;
  item.desfaseU = (pseudoazar(indice + 100) - 0.5) * 2 * DESFASE_UV_MAX;
  item.desfaseV = (pseudoazar(indice + 200) - 0.5) * 2 * DESFASE_UV_MAX;
  item.brillo = 1 + (pseudoazar(indice + 300) - 0.5) * 2 * VARIACION_BRILLO;
}

function prepararItems(colocaciones: Colocacion[]): Item[] {
  const items: Item[] = [];
  let verticales = 0;
  let gruas = 0;
  for (let i = 0; i < colocaciones.length; i++) {
    const c = colocaciones[i];
    items.push(resolverItem(c, verticales, gruas));
    asignarVariacion(items[i], i);
    if (c.silueta === "verticalA" || c.silueta === "verticalB") verticales++;
    if (c.silueta === "grua") gruas++;
  }
  return items;
}

function crearMalla(geo: BufferGeometry, mat: MeshStandardMaterial, n: number, proyecta: boolean): InstancedMesh {
  const malla = new InstancedMesh(geo, mat, n);
  malla.castShadow = proyecta;
  malla.receiveShadow = true;
  malla.frustumCulled = false;
  return malla;
}

/** Atributo por instancia aVariacion: celda de arte, desfase U, desfase V y brillo. El frente usa otra celda. */
function atributoVariacion(items: Item[], frente: boolean): InstancedBufferAttribute {
  const datos = new Float32Array(items.length * 4);
  for (let i = 0; i < items.length; i++) {
    const arte = frente ? (items[i].arte + SALTO_ARTE_FRENTE) % NUM_ARTES : items[i].arte;
    datos[i * 4] = arte;
    datos[i * 4 + 1] = items[i].desfaseU;
    datos[i * 4 + 2] = items[i].desfaseV;
    datos[i * 4 + 3] = items[i].brillo;
  }
  return new InstancedBufferAttribute(datos, 4);
}

function mallaTinte(geo: BufferGeometry, mat: MeshStandardMaterial, items: Item[], frente: boolean): InstancedMesh {
  const malla = crearMalla(geo, mat, items.length, true);
  for (let i = 0; i < items.length; i++) {
    malla.setMatrixAt(i, items[i].matriz);
    malla.setColorAt(i, frente ? items[i].frente : items[i].lateral);
  }
  geo.setAttribute("aVariacion", atributoVariacion(items, frente));
  return malla;
}

function mallaSimple(geo: BufferGeometry, mat: MeshStandardMaterial, items: Item[], proyecta: boolean): InstancedMesh {
  const malla = crearMalla(geo, mat, items.length, proyecta);
  for (let i = 0; i < items.length; i++) malla.setMatrixAt(i, items[i].matriz);
  return malla;
}

/** Malla con celda del atlas por instancia; cada instancia genera una por tira (la marquesina del pinball lleva tres). */
function mallaConCelda(geo: BufferGeometry, mat: MeshStandardMaterial, items: Item[], tiras: number[], pantalla: boolean): InstancedMesh {
  const malla = crearMalla(geo, mat, items.length * tiras.length, true);
  const celdas = new Float32Array(items.length * tiras.length);
  const desplazo = new Matrix4();
  for (let i = 0; i < items.length; i++) {
    for (let k = 0; k < tiras.length; k++) {
      const n = i * tiras.length + k;
      malla.setMatrixAt(n, desplazo.makeTranslation(0, tiras[k], 0).premultiply(items[i].matriz));
      celdas[n] = (pantalla ? items[i].celdaPantalla : items[i].celdaMarquesina) + k;
    }
  }
  geo.setAttribute("aCelda", new InstancedBufferAttribute(celdas, 1));
  return malla;
}

function montarSilueta(modelo: Modelo, items: Item[], mats: Materiales, grupo: Group, mallas: InstancedMesh[]): void {
  if (modelo.lateral) mallas.push(mallaTinte(modelo.lateral, mats.arte, items, false));
  if (modelo.frente) mallas.push(mallaTinte(modelo.frente, mats.arte, items, true));
  if (modelo.detalle) mallas.push(mallaSimple(modelo.detalle, mats.detalle, items, true));
  if (modelo.metal) mallas.push(mallaSimple(modelo.metal, mats.metal, items, true));
  if (modelo.vidrio) mallas.push(mallaSimple(modelo.vidrio, mats.vidrio, items, false));
  if (modelo.pantalla) mallas.push(mallaConCelda(modelo.pantalla, mats.pantalla, items, [0], true));
  if (modelo.marquesina) mallas.push(mallaConCelda(modelo.marquesina, mats.marquesina, items, modelo.tiras, false));
  for (let i = 0; i < mallas.length; i++) grupo.add(mallas[i]);
}

function esMovil(): boolean {
  return window.matchMedia("(pointer: coarse)").matches || window.innerWidth < 768;
}

function geometriasDe(modelo: Modelo): BufferGeometry[] {
  const lista = [modelo.lateral, modelo.frente, modelo.detalle, modelo.metal, modelo.vidrio, modelo.pantalla, modelo.marquesina];
  const res: BufferGeometry[] = [];
  for (let i = 0; i < lista.length; i++) {
    const g = lista[i];
    if (g) res.push(g);
  }
  return res;
}

/** Dibuja todas las colocaciones del plano. Las sombras son estáticas: las actualiza el motor. */
export function crearSalon(colocaciones: Colocacion[]): Salon {
  const movil = esMovil();
  const atlasPantallas = crearAtlasPantallas(movil);
  const atlasMarquesinas = crearAtlasMarquesinas(movil);
  const arte = crearArteSalon(movil, [panelDeMandos(VERTICAL_A), panelDeMandos(VERTICAL_B)]);
  const mats = crearMateriales(atlasPantallas.textura, atlasMarquesinas.textura, arte);
  const grupo = new Group();
  grupo.name = "salon";
  const items = prepararItems(colocaciones);
  const mallas: InstancedMesh[] = [];
  const geometrias: BufferGeometry[] = [];

  for (let s = 0; s < ORDEN_SILUETAS.length; s++) {
    const silueta = ORDEN_SILUETAS[s];
    const deEstaSilueta: Item[] = [];
    for (let i = 0; i < items.length; i++) {
      if (items[i].coloc.silueta === silueta) deEstaSilueta.push(items[i]);
    }
    if (deEstaSilueta.length === 0) continue;
    const modelo = CONSTRUCTORES[silueta]();
    geometrias.push(...geometriasDe(modelo));
    montarSilueta(modelo, deEstaSilueta, mats, grupo, mallas);
  }

  return {
    grupo,
    actualizar(t: number): void {
      atlasPantallas.actualizar(t);
    },
    destruir(): void {
      for (let i = 0; i < mallas.length; i++) {
        grupo.remove(mallas[i]);
        mallas[i].dispose();
      }
      for (let i = 0; i < geometrias.length; i++) geometrias[i].dispose();
      mats.arte.dispose();
      mats.detalle.dispose();
      mats.metal.dispose();
      mats.vidrio.dispose();
      mats.pantalla.dispose();
      mats.marquesina.dispose();
      atlasPantallas.destruir();
      atlasMarquesinas.destruir();
      arte.destruir();
    },
  };
}
