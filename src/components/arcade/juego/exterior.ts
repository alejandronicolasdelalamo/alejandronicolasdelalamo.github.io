// Exterior de la tienda: fachada de ladrillo y piedra, rótulo con letras corpóreas y neón, toldos, vinilos,
// calle mojada con farolas y un coche, y el cielo de noche. Todo es estático salvo el parpadeo del neón,
// y cada pieza se fusiona por material (los herrajes van a los acumuladores de la sala).
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  Color,
  CylinderGeometry,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  PlaneGeometry,
  PointLight,
  Quaternion,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  Vector2,
  Vector3,
} from "three";
import type { Material, Texture } from "three";
import { ES_MOVIL } from "./constantes";
import { LOCAL } from "./plano";
import { ACERA, FACHADA } from "./sala-constantes";
import { caja, cilindro, colorear, fusionarYLiberar, ubicar, uvDeCelda } from "./sala-decor";
import type { Acumuladores } from "./sala-decor";
import { pintarCarteles, pintarCielo, pintarHalo, pintarVinilos, texturaPanelRotulo, texturasAcera, texturasAsfalto, texturasLadrillo, texturasPiedra, texturasToldo } from "./exterior-arte";
import type { ConjuntoPBR } from "./exterior-arte";
import {
  ANCHO_LETRA,
  ANISOTROPIA_ATLAS,
  ATLAS_CARTELES,
  ATLAS_VINILOS,
  BANDA_CRISTAL,
  CALLE,
  CARTELES,
  CIELO,
  COCHE,
  FAROLA,
  HALO,
  HIDRANTE,
  PARPADEO,
  PIEDRA,
  ROTULO,
  SUPERFICIES,
  TINTES,
  TOLDO,
  VINILOS,
  Z_VINILO,
} from "./exterior-constantes";
import { liberarTexturasProc } from "./texturas-proc";

const PI = Math.PI;
const EJE_Y = new Vector3(0, 1, 0);
const Z_CALZADA = ACERA.largo + CALLE.bordillo;
const Z_ACERA_LEJANA = Z_CALZADA + CALLE.anchoCalzada + CALLE.bordillo;
const SEGMENTOS_VARILLA = 6;
const SEGMENTOS_ESFERA_ANCHO = 6;
const SEGMENTOS_ESFERA_ALTO = 4;
const SEGMENTOS_RUEDA = 14;
const SEGMENTOS_LLANTA = 10;
const SEGMENTOS_POSTE = 10;
const PASOS_ARCO_LETRA = 8;
const PASOS_ARCO_CERRADO = 18;
const ORDEN_RENDER_CIELO = -10;
const ORDEN_RENDER_DECALES = 1;
const OFFSET_POLIGONO = -2;
const RADIO_LINER = 0.34;
const ALTURA_LINTERNA = 0.005;

type Punto2 = readonly [number, number];
type Pintor = (ctx: CanvasRenderingContext2D, ancho: number, alto: number, familia: string) => void;

interface Repintable {
  textura: CanvasTexture;
  pintar: Pintor;
}

interface Recursos {
  geometrias: BufferGeometry[];
  materiales: Material[];
  texturas: Texture[];
  repintables: Repintable[];
}

export interface Exterior {
  grupo: Group;
  actualizar(t: number): void;
  /** Vuelve a pintar vinilos y carteles cuando la fuente de los rótulos ya está cargada. */
  repintar(): void;
  destruir(): void;
}

// ---------------------------------------------------------------------------
// Utilidades
// ---------------------------------------------------------------------------

function registrar<T extends Material>(r: Recursos, material: T): T {
  r.materiales.push(material);
  return material;
}

/** Fusiona las geometrías, las añade al grupo con el material y las registra para liberarlas. */
function montar(r: Recursos, grupo: Group, geometrias: BufferGeometry[], material: Material): Mesh {
  const geometria = fusionarYLiberar(geometrias);
  r.geometrias.push(geometria);
  const malla = new Mesh(geometria, material);
  grupo.add(malla);
  return malla;
}

function reducirMovimiento(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** UV en metros según la cara dominante de cada vértice (la textura repite cada `metros`). */
function uvEnMetros(g: BufferGeometry, metros: number): BufferGeometry {
  const pos = g.getAttribute("position");
  const nor = g.getAttribute("normal");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) {
    const nx = Math.abs(nor.getX(i));
    const ny = Math.abs(nor.getY(i));
    const nz = Math.abs(nor.getZ(i));
    if (nz >= nx && nz >= ny) uv.setXY(i, pos.getX(i) / metros, pos.getY(i) / metros);
    else if (ny >= nx) uv.setXY(i, pos.getX(i) / metros, pos.getZ(i) / metros);
    else uv.setXY(i, pos.getZ(i) / metros, pos.getY(i) / metros);
  }
  return g;
}

/** UV de un suelo horizontal: u sigue a x y v a z desde `origenZ`. */
function uvDeSuelo(g: BufferGeometry, metros: number, origenZ: number): BufferGeometry {
  const pos = g.getAttribute("position");
  const uv = g.getAttribute("uv");
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / metros, (pos.getZ(i) - origenZ) / metros);
  return g;
}

function suelo(ancho: number, largo: number, zInicio: number, y: number, metros: number, origenZ: number): BufferGeometry {
  const g = new PlaneGeometry(ancho, largo).rotateX(-PI / 2).translate(0, y, zInicio + largo / 2);
  return uvDeSuelo(g, metros, origenZ);
}

function cajaPiedra(ancho: number, alto: number, fondo: number, x: number, y0: number, z: number): BufferGeometry {
  return uvEnMetros(new BoxGeometry(ancho, alto, fondo).translate(x, y0 + alto / 2, z), PIEDRA.metrosPorTextura);
}

/** Cilindro hueco entre dos puntos (varilla, tubo o brazo). */
function varilla(a: Vector3, b: Vector3, radio: number, segmentos: number): BufferGeometry {
  const direccion = new Vector3().subVectors(b, a);
  const largo = direccion.length();
  const g = new CylinderGeometry(radio, radio, largo, segmentos, 1, true);
  g.applyQuaternion(new Quaternion().setFromUnitVectors(EJE_Y, direccion.normalize()));
  return g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2);
}

/** Refleja una geometría en z dejando las caras hacia fuera (invierte normales y orden de los índices). */
function reflejarEnZ(g: BufferGeometry): BufferGeometry {
  g.scale(1, 1, -1);
  const indice = g.getIndex();
  if (indice) {
    for (let i = 0; i < indice.count; i += 3) {
      const segundo = indice.getX(i + 1);
      indice.setX(i + 1, indice.getX(i + 2));
      indice.setX(i + 2, segundo);
    }
  }
  return g;
}

/** Textura de canvas propia (se libera con el resto); si `repintable`, se repinta cuando llega la fuente. */
function texturaDeCanvas(r: Recursos, ancho: number, alto: number, pintar: Pintor, familia: string, repintable: boolean): CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = ancho;
  canvas.height = alto;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("exterior: no hay contexto 2D");
  pintar(ctx, ancho, alto, familia);
  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  textura.anisotropy = ANISOTROPIA_ATLAS;
  r.texturas.push(textura);
  if (repintable) r.repintables.push({ textura, pintar });
  return textura;
}

function materialSuperficie(r: Recursos, textura: ConjuntoPBR, tinte: string): MeshStandardMaterial {
  return registrar(
    r,
    new MeshStandardMaterial({ color: tinte, map: textura.color, normalMap: textura.normal, roughnessMap: textura.rough, roughness: 1, metalness: 0 }),
  );
}

// ---------------------------------------------------------------------------
// Fachada: ladrillo y piedra
// ---------------------------------------------------------------------------

/** Rectángulos [x0, x1, y0, y1] de pared de ladrillo, con huecos para la puerta y los escaparates. */
function panosDeLadrillo(): number[][] {
  const c = FACHADA.cristalera;
  const sp = FACHADA.semianchoPuerta;
  const altoHueco = FACHADA.altoPuerta + 0.1;
  const panos: number[][] = [
    [-LOCAL.semiancho, LOCAL.semiancho, altoHueco, FACHADA.alto],
    [-FACHADA.semianchoVecinos, -LOCAL.semiancho, 0, FACHADA.alto],
    [LOCAL.semiancho, FACHADA.semianchoVecinos, 0, FACHADA.alto],
  ];
  for (let lado = -1; lado <= 1; lado += 2) {
    const a = Math.min(lado * c.xInterior, lado * c.xExterior);
    const b = Math.max(lado * c.xInterior, lado * c.xExterior);
    panos.push([Math.min(lado * sp, lado * c.xInterior), Math.max(lado * sp, lado * c.xInterior), 0, altoHueco]);
    panos.push([Math.min(lado * c.xExterior, lado * LOCAL.semiancho), Math.max(lado * c.xExterior, lado * LOCAL.semiancho), 0, altoHueco]);
    panos.push([a, b, 0, c.yBajo]);
    panos.push([a, b, c.yAlto, altoHueco]);
  }
  return panos;
}

/** Ladrillo con el UV en metros, para que el aparejo no se estire ni se corte. */
function construirLadrillo(r: Recursos, grupo: Group): void {
  const geos: BufferGeometry[] = [];
  const panos = panosDeLadrillo();
  for (let i = 0; i < panos.length; i++) {
    const [x0, x1, y0, y1] = panos[i];
    const g = new PlaneGeometry(x1 - x0, y1 - y0).translate((x0 + x1) / 2, (y0 + y1) / 2, 0);
    const pos = g.getAttribute("position");
    const uv = g.getAttribute("uv");
    for (let k = 0; k < pos.count; k++) uv.setXY(k, pos.getX(k) / FACHADA.tamLadrillo, pos.getY(k) / FACHADA.tamLadrillo);
    geos.push(g);
  }
  montar(r, grupo, geos, materialSuperficie(r, texturasLadrillo(), TINTES.ladrillo));
}

/** Zócalo, alféizares, pilastras, umbral, cornisa y bordillos, todos de piedra. */
function geometriasPiedra(): BufferGeometry[] {
  const c = FACHADA.cristalera;
  const sp = FACHADA.semianchoPuerta;
  const p = PIEDRA;
  const vecinos = FACHADA.semianchoVecinos;
  const geos: BufferGeometry[] = [];
  for (let lado = -1; lado <= 1; lado += 2) {
    geos.push(cajaPiedra(vecinos - sp, p.zocalo.alto, p.zocalo.saliente, (lado * (sp + vecinos)) / 2, 0, p.zocalo.saliente / 2));
    geos.push(cajaPiedra(c.xExterior - c.xInterior + 0.1, p.alfeizar.alto, p.alfeizar.saliente, (lado * (c.xInterior + c.xExterior)) / 2, c.yBajo - p.alfeizar.alto, p.alfeizar.saliente / 2));
    geos.push(cajaPiedra(p.pilastra.ancho, FACHADA.alto, p.pilastra.saliente, lado * p.pilastra.x, 0, p.pilastra.saliente / 2));
  }
  geos.push(cajaPiedra(p.umbral.ancho, p.umbral.alto, p.umbral.fondo, 0, 0, p.umbral.z));
  geos.push(cajaPiedra(vecinos * 2, p.cornisa.alto, p.cornisa.saliente, 0, FACHADA.alto, p.cornisa.saliente / 2));
  geos.push(cajaPiedra(vecinos * 2, p.repisa.alto, p.repisa.saliente, 0, FACHADA.alto - p.repisa.alto, p.repisa.saliente / 2));
  geos.push(cajaPiedra(ACERA.semiancho * 2, CALLE.desnivel, CALLE.bordillo, 0, -CALLE.desnivel, ACERA.largo + CALLE.bordillo / 2));
  geos.push(cajaPiedra(ACERA.semiancho * 2, CALLE.desnivel, CALLE.bordillo, 0, -CALLE.desnivel, Z_ACERA_LEJANA - CALLE.bordillo / 2));
  return geos;
}

// ---------------------------------------------------------------------------
// Calle: aceras y asfalto mojado
// ---------------------------------------------------------------------------

function construirAceras(r: Recursos, grupo: Group): void {
  const ancho = ACERA.semiancho * 2;
  const metros = 1;
  const geos = [suelo(ancho, ACERA.largo, 0, 0, metros, 0), suelo(ancho, CALLE.anchoAceraLejana, Z_ACERA_LEJANA, 0, metros, 0)];
  montar(r, grupo, geos, materialSuperficie(r, texturasAcera(), TINTES.acera));
}

/** Calzada hundida: barniz (clearcoat) solo en los charcos, que reflejan el entorno. */
function construirCalzada(r: Recursos, grupo: Group): void {
  const a = SUPERFICIES.asfalto;
  const t = texturasAsfalto();
  const material = registrar(
    r,
    new MeshPhysicalMaterial({
      color: TINTES.asfalto,
      map: t.color,
      normalMap: t.normal,
      roughnessMap: t.rough,
      roughness: 1,
      metalness: 0,
      clearcoat: 1,
      clearcoatMap: t.charcos,
      clearcoatRoughness: a.rugosidadBarniz,
    }),
  );
  const geo = suelo(ACERA.semiancho * 2, CALLE.anchoCalzada, Z_CALZADA, -CALLE.desnivel, a.metrosPorTextura, Z_CALZADA);
  montar(r, grupo, [geo], material);
}

// ---------------------------------------------------------------------------
// Rótulo «RECREATIVOS»: letras corpóreas con tubo de neón
// ---------------------------------------------------------------------------

/** Puntos de un arco de elipse (en grados; el fin puede ser menor que el inicio). */
function arco(cx: number, cy: number, rx: number, ry: number, gradosInicio: number, gradosFin: number, pasos: number): Punto2[] {
  const puntos: Punto2[] = [];
  for (let i = 0; i <= pasos; i++) {
    const angulo = ((gradosInicio + ((gradosFin - gradosInicio) * i) / pasos) * PI) / 180;
    puntos.push([cx + Math.cos(angulo) * rx, cy + Math.sin(angulo) * ry]);
  }
  return puntos;
}

/** Trazos de una letra en el cuadrado unidad (y hacia arriba): líneas centrales del tubo. */
function trazosDeLetra(letra: string): Punto2[][] {
  switch (letra) {
    case "R":
      return [
        [[0, 0], [0, 1], [0.62, 1], ...arco(0.62, 0.75, 0.38, 0.25, 90, -90, PASOS_ARCO_LETRA).slice(1), [0, 0.5]],
        [[0.4, 0.5], [1, 0]],
      ];
    case "E":
      return [[[1, 1], [0, 1], [0, 0], [1, 0]], [[0, 0.5], [0.8, 0.5]]];
    case "C":
      return [arco(0.5, 0.5, 0.5, 0.5, 40, 320, PASOS_ARCO_LETRA * 2)];
    case "A":
      return [[[0, 0], [0.5, 1], [1, 0]], [[0.22, 0.38], [0.78, 0.38]]];
    case "T":
      return [[[0, 1], [1, 1]], [[0.5, 1], [0.5, 0]]];
    case "I":
      return [[[0.5, 0], [0.5, 1]]];
    case "V":
      return [[[0, 1], [0.5, 0], [1, 1]]];
    case "O":
      return [arco(0.5, 0.5, 0.5, 0.5, 0, 360, PASOS_ARCO_CERRADO)];
    case "S":
      return [[...arco(0.5, 0.75, 0.5, 0.25, 25, 270, PASOS_ARCO_LETRA + 1), ...arco(0.5, 0.25, 0.5, 0.25, 90, -155, PASOS_ARCO_LETRA + 1).slice(1)]];
    default:
      throw new Error(`exterior: letra sin trazos (${letra})`);
  }
}

function anchoTotalRotulo(): number {
  let total = 0;
  for (let i = 0; i < ROTULO.texto.length; i++) total += ANCHO_LETRA[ROTULO.texto[i]] + (i > 0 ? ROTULO.hueco : 0);
  return total;
}

/** Caja plana que cubre un tramo del trazo: el cuerpo de la letra. */
function tramoDeCuerpo(a: Vector2, b: Vector2): BufferGeometry {
  const angulo = Math.atan2(b.y - a.y, b.x - a.x);
  return new BoxGeometry(a.distanceTo(b) + ROTULO.grosorCuerpo, ROTULO.grosorCuerpo, ROTULO.fondoCuerpo)
    .rotateZ(angulo)
    .translate((a.x + b.x) / 2, (a.y + b.y) / 2, ROTULO.zCuerpo);
}

/** Cuerpo y tubo de un trazo: un tubo por tramo y una esfera en cada vértice para redondear las esquinas. */
function anadirTrazo(puntos: Vector2[], cuerpos: BufferGeometry[], tubos: BufferGeometry[]): void {
  for (let i = 0; i < puntos.length; i++) {
    const p = puntos[i];
    tubos.push(new SphereGeometry(ROTULO.radioTubo, SEGMENTOS_ESFERA_ANCHO, SEGMENTOS_ESFERA_ALTO).translate(p.x, p.y, ROTULO.zTubo));
    if (i === 0) continue;
    const anterior = puntos[i - 1];
    cuerpos.push(tramoDeCuerpo(anterior, p));
    tubos.push(varilla(new Vector3(anterior.x, anterior.y, ROTULO.zTubo), new Vector3(p.x, p.y, ROTULO.zTubo), ROTULO.radioTubo, SEGMENTOS_VARILLA));
  }
}

interface GeometriasLetras {
  cuerpos: BufferGeometry[];
  tubos: BufferGeometry[];
  tubosParpadeo: BufferGeometry[];
}

function geometriasLetras(): GeometriasLetras {
  const res: GeometriasLetras = { cuerpos: [], tubos: [], tubosParpadeo: [] };
  const margen = ROTULO.grosorCuerpo / 2;
  const yBase = FACHADA.letrero.y - ROTULO.altoLetra / 2;
  let x = -anchoTotalRotulo() / 2;
  for (let i = 0; i < ROTULO.texto.length; i++) {
    const letra = ROTULO.texto[i];
    const ancho = ANCHO_LETRA[letra];
    const trazos = trazosDeLetra(letra);
    for (let t = 0; t < trazos.length; t++) {
      const puntos: Vector2[] = [];
      for (let k = 0; k < trazos[t].length; k++) {
        puntos.push(new Vector2(x + margen + trazos[t][k][0] * (ancho - margen * 2), yBase + trazos[t][k][1] * ROTULO.altoLetra));
      }
      anadirTrazo(puntos, res.cuerpos, i === PARPADEO.letra ? res.tubosParpadeo : res.tubos);
    }
    x += ancho + ROTULO.hueco;
  }
  return res;
}

interface Rotulo {
  /** Material del tubo de la letra que parpadea. */
  tuboParpadeo: MeshBasicMaterial;
  colorTubo: Color;
}

function construirRotulo(r: Recursos, grupo: Group): Rotulo {
  const l = FACHADA.letrero;
  const colorTubo = new Color(ROTULO.colorTubo).multiplyScalar(ROTULO.intensidadTubo);
  const panel = registrar(r, new MeshStandardMaterial({ map: texturaPanelRotulo(), roughness: 0.55, metalness: 0.2 }));
  const cuerpo = registrar(r, new MeshStandardMaterial({ color: ROTULO.colorCuerpo, roughness: 0.55, metalness: 0 }));
  const tubo = registrar(r, new MeshBasicMaterial({ color: colorTubo, toneMapped: false }));
  const tuboParpadeo = registrar(r, new MeshBasicMaterial({ color: colorTubo.clone(), toneMapped: false }));
  const letras = geometriasLetras();
  montar(r, grupo, [new PlaneGeometry(l.ancho, l.alto).translate(0, l.y, ROTULO.zPanel)], panel);
  montar(r, grupo, letras.cuerpos, cuerpo);
  montar(r, grupo, letras.tubos, tubo);
  montar(r, grupo, letras.tubosParpadeo, tuboParpadeo);

  // Resplandor cálido alrededor de las letras, aditivo y sin escribir profundidad
  const halo = texturaDeCanvas(r, HALO.ancho, HALO.alto, pintarHalo, "", false);
  const materialHalo = registrar(
    r,
    new MeshBasicMaterial({
      map: halo,
      color: new Color(ROTULO.colorTubo),
      transparent: true,
      opacity: ROTULO.halo.opacidad,
      blending: AdditiveBlending,
      depthWrite: false,
    }),
  );
  montar(r, grupo, [new PlaneGeometry(ROTULO.halo.ancho, ROTULO.halo.alto).translate(0, l.y, ROTULO.halo.z)], materialHalo);
  return { tuboParpadeo, colorTubo };
}

/** Intensidad relativa (0..1) de la letra que parpadea en el instante `t`. */
function intensidadParpadeo(t: number): number {
  const local = t % PARPADEO.periodo;
  if (local >= PARPADEO.duracion) return 1;
  const paso = Math.floor((local / PARPADEO.duracion) * PARPADEO.patron.length);
  return PARPADEO.patron[paso] === 1 ? 1 : PARPADEO.apagada;
}

// ---------------------------------------------------------------------------
// Toldos de lona con ondas y festón
// ---------------------------------------------------------------------------

/** Festón del borde: semicírculo (0..1) en cada franja. */
function festonEn(x: number): number {
  const fraccion = (((x / TOLDO.franja) % 1) + 1) % 1;
  return Math.sqrt(Math.max(0, 1 - (2 * fraccion - 1) * (2 * fraccion - 1)));
}

/** Rampa que baja desde la pared más el volante con festón, en una sola malla continua. */
function geometriaToldo(x0: number, x1: number): BufferGeometry {
  const t = TOLDO;
  const ancho = x1 - x0;
  const columnas = Math.round((ancho / t.franja) * t.muestrasPorFranja);
  const filas = t.filasRampa + t.filasVolante;
  const largoRampa = Math.hypot(t.saliente, t.yPared - t.yFrente);
  const metrosUV = t.franja * 2;
  const posiciones: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  for (let f = 0; f <= filas; f++) {
    for (let c = 0; c <= columnas; c++) {
      const x = x0 + (c / columnas) * ancho;
      const ola = Math.cos((x / t.franja) * 2 * PI) * t.amplitudOla;
      let y: number;
      let z: number;
      let recorrido: number;
      if (f <= t.filasRampa) {
        const s = f / t.filasRampa;
        y = t.yPared + (t.yFrente - t.yPared) * s - t.flecha * Math.sin(PI * s) + ola * s;
        z = t.saliente * s;
        recorrido = largoRampa * s;
      } else {
        const p = (f - t.filasRampa) / t.filasVolante;
        const caida = (t.alturaVolante + t.alturaFeston * festonEn(x)) * p;
        y = t.yFrente + ola - caida;
        z = t.saliente + t.abombadoVolante * Math.sin(PI * p);
        recorrido = largoRampa + caida;
      }
      posiciones.push(x, y, z);
      uvs.push(x / metrosUV, recorrido / metrosUV);
    }
  }
  for (let f = 0; f < filas; f++) {
    for (let c = 0; c < columnas; c++) {
      const a = f * (columnas + 1) + c;
      const abajo = a + columnas + 1;
      indices.push(a, abajo, a + 1, a + 1, abajo, abajo + 1);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(posiciones, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uvs, 2));
  g.setIndex(indices);
  g.computeVertexNormals();
  return g;
}

function construirToldos(r: Recursos, grupo: Group): void {
  const material = materialSuperficie(r, texturasToldo(), TINTES.toldo);
  material.side = DoubleSide;
  const geos: BufferGeometry[] = [];
  for (let lado = -1; lado <= 1; lado += 2) {
    const x0 = Math.min(lado * TOLDO.xInterior, lado * TOLDO.xExterior);
    const x1 = Math.max(lado * TOLDO.xInterior, lado * TOLDO.xExterior);
    geos.push(geometriaToldo(x0, x1));
  }
  montar(r, grupo, geos, material);
}

/** Varillas del toldo: carril en la pared, brazos y barra del frente (van a los herrajes de la sala). */
function acumularHerrajesToldo(acc: Acumuladores): void {
  const t = TOLDO;
  for (let lado = -1; lado <= 1; lado += 2) {
    const x0 = Math.min(lado * t.xInterior, lado * t.xExterior);
    const x1 = Math.max(lado * t.xInterior, lado * t.xExterior);
    acc.metal.push(colorear(varilla(new Vector3(x0, t.yPared - 0.02, 0.03), new Vector3(x1, t.yPared - 0.02, 0.03), t.radioBarra, SEGMENTOS_VARILLA), t.colorHerraje));
    acc.metal.push(colorear(varilla(new Vector3(x0, t.yFrente - 0.02, t.saliente - 0.01), new Vector3(x1, t.yFrente - 0.02, t.saliente - 0.01), t.radioBarra, SEGMENTOS_VARILLA), t.colorHerraje));
    for (let k = 0; k < t.brazos; k++) {
      const x = x0 + 0.1 + (k * (x1 - x0 - 0.2)) / (t.brazos - 1);
      acc.metal.push(colorear(varilla(new Vector3(x, t.yPared - 0.03, 0.04), new Vector3(x, t.yFrente - 0.03, t.saliente - 0.01), t.radioBrazo, SEGMENTOS_VARILLA), t.colorHerraje));
    }
  }
}

// ---------------------------------------------------------------------------
// Vinilos de los cristales y carteles pegados
// ---------------------------------------------------------------------------

function construirVinilos(r: Recursos, grupo: Group, familia: string): void {
  const textura = texturaDeCanvas(r, ATLAS_VINILOS.ancho, ATLAS_VINILOS.alto, pintarVinilos, familia, true);
  const material = registrar(r, new MeshStandardMaterial({ map: textura, transparent: true, depthWrite: false, roughness: 0.5, metalness: 0 }));
  const geos: BufferGeometry[] = [];
  for (let i = 0; i < VINILOS.length; i++) {
    const v = VINILOS[i];
    const celda = ATLAS_VINILOS.celdas[v.celda];
    geos.push(uvDeCelda(new PlaneGeometry(v.ancho, (v.ancho * celda.h) / celda.w), celda, ATLAS_VINILOS).translate(v.x, v.y, Z_VINILO));
  }
  // Franja esmerilada en cada hoja de los escaparates
  const c = FACHADA.cristalera;
  const banda = ATLAS_VINILOS.celdas.banda;
  for (let lado = -1; lado <= 1; lado += 2) {
    for (let k = 0; k < c.divisiones; k++) {
      const x = lado * (c.xInterior + ((c.xExterior - c.xInterior) * (k + 0.5)) / c.divisiones);
      const alto = (BANDA_CRISTAL.ancho * banda.h) / banda.w;
      geos.push(uvDeCelda(new PlaneGeometry(BANDA_CRISTAL.ancho, alto), banda, ATLAS_VINILOS).translate(x, BANDA_CRISTAL.y, Z_VINILO));
    }
  }
  const malla = montar(r, grupo, geos, material);
  malla.renderOrder = ORDEN_RENDER_DECALES;
}

function construirCarteles(r: Recursos, grupo: Group, familia: string): void {
  const textura = texturaDeCanvas(r, ATLAS_CARTELES.ancho, ATLAS_CARTELES.alto, pintarCarteles, familia, true);
  const material = registrar(
    r,
    new MeshStandardMaterial({
      map: textura,
      transparent: true,
      depthWrite: false,
      roughness: 0.85,
      metalness: 0,
      polygonOffset: true,
      polygonOffsetFactor: OFFSET_POLIGONO,
      polygonOffsetUnits: OFFSET_POLIGONO,
    }),
  );
  const geos: BufferGeometry[] = [];
  for (let i = 0; i < CARTELES.length; i++) {
    const c = CARTELES[i];
    const celda = ATLAS_CARTELES.celdas[c.celda];
    geos.push(uvDeCelda(new PlaneGeometry(c.ancho, c.alto), celda, ATLAS_CARTELES).rotateZ(c.giro).translate(c.x, c.y, c.z));
  }
  const malla = montar(r, grupo, geos, material);
  malla.renderOrder = ORDEN_RENDER_DECALES;
}

// ---------------------------------------------------------------------------
// Farolas de sodio e hidrante
// ---------------------------------------------------------------------------

/** Centro de la cabeza de la farola de un lado (-1 izquierda, 1 derecha): de ahí sale la luz. */
function posicionCabeza(lado: number): Vector3 {
  const f = FAROLA;
  return new Vector3(lado * f.x, f.alturaPoste + f.alturaBrazo - f.cabeza.alto, f.zPoste - f.largoBrazo);
}

function acumularFarolas(acc: Acumuladores): void {
  const f = FAROLA;
  for (let lado = -1; lado <= 1; lado += 2) {
    const x = lado * f.x;
    const cabeza = posicionCabeza(lado);
    acc.metal.push(cilindro(f.radioBase, f.radioBase * 1.2, f.alturaBase, x, 0, f.zPoste, f.color, false, SEGMENTOS_POSTE));
    acc.metal.push(cilindro(f.radioPoste, f.radioPoste * 1.2, f.alturaPoste, x, 0, f.zPoste, f.color, false, SEGMENTOS_POSTE));
    const codo = new Vector3(x, f.alturaPoste + f.alturaBrazo, f.zPoste - f.largoBrazo * 0.45);
    acc.metal.push(colorear(varilla(new Vector3(x, f.alturaPoste - 0.05, f.zPoste), codo, f.radioBrazo, SEGMENTOS_POSTE), f.color));
    acc.metal.push(colorear(varilla(codo, new Vector3(x, f.alturaPoste + f.alturaBrazo, cabeza.z), f.radioBrazo, SEGMENTOS_POSTE), f.color));
    acc.metal.push(caja(f.cabeza.ancho, f.cabeza.alto, f.cabeza.fondo, x, cabeza.y, cabeza.z, f.color));
  }
}

function acumularHidrante(acc: Acumuladores): void {
  const h = HIDRANTE;
  acc.metal.push(cilindro(h.radio, h.radio * 1.1, h.alto, h.x, 0, h.z, h.color, false, SEGMENTOS_POSTE));
  acc.metal.push(cilindro(h.radio * 1.25, h.radio * 1.25, 0.05, h.x, h.alto, h.z, h.color, false, SEGMENTOS_POSTE));
  acc.metal.push(caja(h.radio * 4, h.radio * 0.9, h.radio * 0.9, h.x, h.alto * 0.55, h.z, h.color));
}

function factorSodio(): number {
  return FAROLA.intensidadSodio;
}

/** Cristales emisivos de las farolas (valor HDR para que el bloom los haga brillar). */
function construirLuces(r: Recursos, grupo: Group): void {
  const f = FAROLA;
  const geos: BufferGeometry[] = [];
  for (let lado = -1; lado <= 1; lado += 2) {
    const cabeza = posicionCabeza(lado);
    const cristal = new PlaneGeometry(f.cristal.ancho, f.cristal.fondo).rotateX(PI / 2).translate(cabeza.x, cabeza.y - ALTURA_LINTERNA, cabeza.z);
    geos.push(colorear(cristal, f.sodio, factorSodio));
  }
  montar(r, grupo, geos, registrar(r, new MeshBasicMaterial({ vertexColors: true, toneMapped: false })));
}

/** Una luz puntual cálida por farola (solo escritorio: en móvil cada luz cuesta demasiado). */
function construirLucesSodio(grupo: Group): void {
  if (ES_MOVIL) return;
  const f = FAROLA;
  for (let lado = -1; lado <= 1; lado += 2) {
    const luz = new PointLight(f.sodio, f.luz.intensidad, f.luz.distancia, f.luz.decay);
    const cabeza = posicionCabeza(lado);
    luz.position.set(cabeza.x, cabeza.y - ALTURA_LINTERNA * 4, cabeza.z);
    grupo.add(luz);
  }
}

// ---------------------------------------------------------------------------
// Coche de los 80
// ---------------------------------------------------------------------------

/** Perfil lateral del casco con los pasos de rueda recortados en los bajos. */
function perfilCasco(): Vector2[] {
  const c = COCHE;
  const puntos: Vector2[] = [];
  for (let i = 0; i < c.perfil.length; i++) puntos.push(new Vector2(c.perfil[i][0], c.perfil[i][1]));
  for (let w = 0; w < c.ruedaX.length; w++) {
    for (let i = 0; i <= c.pasosArco; i++) {
      const angulo = PI - (PI * i) / c.pasosArco;
      puntos.push(new Vector2(c.ruedaX[w] + Math.cos(angulo) * c.radioPaso, c.alturaSuelo + Math.sin(angulo) * c.radioPaso));
    }
  }
  return puntos;
}

/** Cristal plano e inclinado (parabrisas o luneta) separado un poco de la chapa, hacia `hacia`. */
function cristalInclinado(c: { base: readonly number[]; arriba: readonly number[]; ancho: number }, hacia: Vector2): BufferGeometry {
  const direccion = new Vector2(c.arriba[0] - c.base[0], c.arriba[1] - c.base[1]);
  const normal = new Vector2(-direccion.y, direccion.x).normalize();
  const volteo = normal.dot(hacia) < 0;
  if (volteo) normal.negate();
  const dx = normal.x * COCHE.relieveCristal;
  const dy = normal.y * COCHE.relieveCristal;
  const m = c.ancho / 2;
  const g = new BufferGeometry();
  g.setAttribute(
    "position",
    new Float32BufferAttribute([c.base[0] + dx, c.base[1] + dy, -m, c.base[0] + dx, c.base[1] + dy, m, c.arriba[0] + dx, c.arriba[1] + dy, m, c.arriba[0] + dx, c.arriba[1] + dy, -m], 3),
  );
  g.setAttribute("normal", new Float32BufferAttribute([normal.x, normal.y, 0, normal.x, normal.y, 0, normal.x, normal.y, 0, normal.x, normal.y, 0], 3));
  g.setAttribute("uv", new Float32BufferAttribute([0, 0, 1, 0, 1, 1, 0, 1], 2));
  g.setIndex(volteo ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]);
  return g;
}

/** Ventanilla lateral en el plano del lado +z y su reflejo en el lado -z. */
function ventanillas(): BufferGeometry[] {
  const c = COCHE;
  const z = c.ancho / 2 + c.bisel + c.relieveCristal;
  const res: BufferGeometry[] = [];
  for (let i = 0; i < c.ventanas.length; i++) {
    const puntos: Vector2[] = [];
    for (let k = 0; k < c.ventanas[i].length; k++) puntos.push(new Vector2(c.ventanas[i][k][0], c.ventanas[i][k][1]));
    const lado = new ShapeGeometry(new Shape(puntos)).translate(0, 0, z);
    res.push(lado, reflejarEnZ(lado.clone()));
  }
  return res;
}

function cajaColor(ancho: number, alto: number, fondo: number, x: number, y: number, z: number, color: string): BufferGeometry {
  return colorear(new BoxGeometry(ancho, alto, fondo).translate(x, y, z), color);
}

/** Ruedas, pasos de rueda, parachoques, faros, pilotos, retrovisores y cristales: todo lo que no es pintura. */
function partesOscurasCoche(): BufferGeometry[] {
  const c = COCHE;
  const partes: BufferGeometry[] = [];
  const largoLiner = c.zRueda * 2 - 0.1;
  for (let w = 0; w < c.ruedaX.length; w++) {
    const x = c.ruedaX[w];
    partes.push(colorear(new CylinderGeometry(RADIO_LINER, RADIO_LINER, largoLiner, SEGMENTOS_RUEDA).rotateX(PI / 2).translate(x, c.radioRueda, 0), c.colorParachoques));
    for (let lado = -1; lado <= 1; lado += 2) {
      partes.push(colorear(new CylinderGeometry(c.radioRueda, c.radioRueda, c.anchoRueda, SEGMENTOS_RUEDA).rotateX(PI / 2).translate(x, c.radioRueda, lado * c.zRueda), c.colorGoma));
      partes.push(colorear(new CylinderGeometry(c.radioRueda * 0.55, c.radioRueda * 0.55, c.anchoRueda + 0.012, SEGMENTOS_LLANTA).rotateX(PI / 2).translate(x, c.radioRueda, lado * c.zRueda), c.colorLlanta));
    }
  }
  const anchoTotal = c.ancho + c.bisel * 2;
  const xFrente = c.perfil[0][0] + c.bisel;
  const xTrasera = c.perfil[c.perfil.length - 1][0] - c.bisel;
  partes.push(cajaColor(0.16, 0.2, anchoTotal + 0.04, xFrente + 0.02, 0.45, 0, c.colorParachoques));
  partes.push(cajaColor(0.16, 0.2, anchoTotal + 0.04, xTrasera - 0.02, 0.45, 0, c.colorParachoques));
  for (let lado = -1; lado <= 1; lado += 2) {
    partes.push(cajaColor(0.04, 0.16, 0.3, xFrente + 0.01, 0.72, lado * 0.5, c.colorFaro));
    partes.push(cajaColor(0.04, 0.14, 0.34, xTrasera - 0.01, 0.78, lado * 0.55, c.colorPiloto));
    partes.push(cajaColor(0.1, 0.08, 0.16, c.retrovisorX, 1.05, lado * (anchoTotal / 2 + 0.06), c.colorParachoques));
  }
  const cristales = [...ventanillas(), cristalInclinado(c.parabrisas, new Vector2(1, 1)), cristalInclinado(c.luneta, new Vector2(-1, 1))];
  for (let i = 0; i < cristales.length; i++) partes.push(colorear(cristales[i], c.colorCristal));
  return partes;
}

interface Coche {
  casco: BufferGeometry;
  oscuras: BufferGeometry[];
}

function geometriasCoche(): Coche {
  const c = COCHE;
  const casco = new ExtrudeGeometry(new Shape(perfilCasco()), {
    depth: c.ancho,
    bevelEnabled: true,
    bevelThickness: c.bisel,
    bevelSize: c.bisel,
    bevelSegments: 2,
    steps: 1,
  }).translate(0, 0, -c.ancho / 2);
  const oscuras = partesOscurasCoche();
  // Se apoya en la calzada, que está más baja que la acera
  const todas = ubicar([casco, ...oscuras], c.x, c.z, c.giro);
  for (let i = 0; i < todas.length; i++) todas[i].translate(0, -CALLE.desnivel, 0);
  return { casco, oscuras };
}

function construirCoche(r: Recursos, grupo: Group, casco: BufferGeometry): void {
  const material = registrar(
    r,
    new MeshPhysicalMaterial({ color: COCHE.color, metalness: 0.55, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.12 }),
  );
  r.geometrias.push(casco);
  grupo.add(new Mesh(casco, material));
}

// ---------------------------------------------------------------------------
// Cielo nocturno
// ---------------------------------------------------------------------------

function construirCielo(r: Recursos, grupo: Group): void {
  const textura = new CanvasTexture(pintarCielo());
  textura.colorSpace = SRGBColorSpace;
  r.texturas.push(textura);
  const material = registrar(r, new MeshBasicMaterial({ map: textura, side: BackSide, fog: false, depthWrite: false }));
  const geometria = new SphereGeometry(CIELO.radio, CIELO.segmentos[0], CIELO.segmentos[1]);
  r.geometrias.push(geometria);
  const cielo = new Mesh(geometria, material);
  cielo.position.set(CIELO.centro[0], CIELO.centro[1], CIELO.centro[2]);
  cielo.renderOrder = ORDEN_RENDER_CIELO;
  cielo.frustumCulled = false;
  grupo.add(cielo);
}

// ---------------------------------------------------------------------------
// Ensamblado
// ---------------------------------------------------------------------------

/**
 * Crea el exterior. Los herrajes (carcasa del rótulo, varillas del toldo, farolas, hidrante y piezas oscuras
 * del coche) se añaden a los acumuladores de la sala, que los fusiona; el resto se monta en su propio grupo.
 * `familia` devuelve la familia de la fuente de los rótulos.
 */
export function crearExterior(acc: Acumuladores, familia: () => string): Exterior {
  const r: Recursos = { geometrias: [], materiales: [], texturas: [], repintables: [] };
  const grupo = new Group();
  grupo.name = "exterior";

  construirCielo(r, grupo);
  construirLadrillo(r, grupo);
  montar(r, grupo, geometriasPiedra(), materialSuperficie(r, texturasPiedra(), TINTES.piedra));
  construirAceras(r, grupo);
  construirCalzada(r, grupo);
  const rotulo = construirRotulo(r, grupo);
  construirToldos(r, grupo);
  construirVinilos(r, grupo, familia());
  construirCarteles(r, grupo, familia());
  construirLuces(r, grupo);
  construirLucesSodio(grupo);
  const coche = geometriasCoche();
  construirCoche(r, grupo, coche.casco);

  const l = FACHADA.letrero;
  acc.metal.push(caja(l.ancho + 0.1, l.alto + 0.1, 0.14, 0, l.y - (l.alto + 0.1) / 2, 0.07, ROTULO.colorCarcasa));
  acumularHerrajesToldo(acc);
  acumularFarolas(acc);
  acumularHidrante(acc);
  for (let i = 0; i < coche.oscuras.length; i++) acc.metal.push(coche.oscuras[i]);

  const parpadea = !reducirMovimiento();
  let ultimaIntensidad = 1;

  return {
    grupo,
    actualizar(t: number): void {
      if (!parpadea) return;
      const intensidad = intensidadParpadeo(t);
      if (intensidad === ultimaIntensidad) return;
      ultimaIntensidad = intensidad;
      rotulo.tuboParpadeo.color.copy(rotulo.colorTubo).multiplyScalar(intensidad);
    },
    repintar(): void {
      for (let i = 0; i < r.repintables.length; i++) {
        const item = r.repintables[i];
        const canvas = item.textura.image as HTMLCanvasElement;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;
        item.pintar(ctx, canvas.width, canvas.height, familia());
        item.textura.needsUpdate = true;
      }
    },
    destruir(): void {
      grupo.removeFromParent();
      for (let i = 0; i < r.geometrias.length; i++) r.geometrias[i].dispose();
      for (let i = 0; i < r.materiales.length; i++) r.materiales[i].dispose();
      for (let i = 0; i < r.texturas.length; i++) r.texturas[i].dispose();
      liberarTexturasProc();
    },
  };
}
