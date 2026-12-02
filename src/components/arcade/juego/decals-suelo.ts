// Decals del suelo: manchas, chicles, quemaduras de cigarro y zonas de desgaste sobre la moqueta.
// Todo va en una sola malla (1 llamada de dibujo). El material multiplica contra lo que hay debajo,
// así que el atlas es blanco donde no hay marca y solo oscurece donde sí la hay.
import {
  BufferAttribute,
  BufferGeometry,
  Mesh,
  MeshBasicMaterial,
  MultiplyBlending,
  type Texture,
} from "three";
import { DECALS_SUELO } from "./ambiente-constantes";
import { ZF } from "./plano";
import { crearAltura, crearCanvas, generadorAleatorio, texturaProc } from "./texturas-proc";

const D = DECALS_SUELO;
const LADO_CELDA = D.atlas / D.celdas;
const LADO_RUIDO = 256;
const CANALES = 4;
const MAXIMO_BYTE = 255;
const VERTICES_POR_DECAL = 4;
const INDICES_POR_DECAL = 6;
/** Los taburetes quedan a esta distancia (m) del eje de la hilera de pared; las quemaduras caen cerca. */
const X_TABURETES = 5.7;
const DISPERSION_TABURETE = 0.3;
const GIRO_DESGASTE = 0.12;
const ESCALA_RUIDO_BAJO = 3;
const ESCALA_RUIDO_FINO = 16;
const OCTAVAS_RUIDO_BAJO = 4;
const OCTAVAS_RUIDO_FINO = 3;
/** Desfase entre celdas al leer el ruido, para que dos celdas de una familia no sean iguales. */
const DESFASE_CELDA = 37;

type Forma = (r: number, bajo: number, fino: number) => number;

interface Ruidos {
  bajoA: Uint8ClampedArray;
  bajoB: Uint8ClampedArray;
  fino: Uint8ClampedArray;
}

/** Datos RGBA de un canvas de altura (el ruido es gris: basta el canal rojo). */
function leerRuido(altura: HTMLCanvasElement): Uint8ClampedArray {
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("decals-suelo: la altura no tiene contexto 2D");
  return ctx.getImageData(0, 0, LADO_RUIDO, LADO_RUIDO).data;
}

function crearRuidos(): Ruidos {
  const bajo = { octavas: OCTAVAS_RUIDO_BAJO, escala: ESCALA_RUIDO_BAJO };
  const fino = { octavas: OCTAVAS_RUIDO_FINO, escala: ESCALA_RUIDO_FINO };
  return {
    bajoA: leerRuido(crearAltura(LADO_RUIDO, LADO_RUIDO, D.semilla, bajo)),
    bajoB: leerRuido(crearAltura(LADO_RUIDO, LADO_RUIDO, D.semilla + 1, bajo)),
    fino: leerRuido(crearAltura(LADO_RUIDO, LADO_RUIDO, D.semilla + 2, fino)),
  };
}

/** Valor del ruido en [0,1] con envoltura, desplazado por `desfase`. */
function muestra(datos: Uint8ClampedArray, x: number, y: number, desfase: number): number {
  const px = (x + desfase) % LADO_RUIDO;
  const py = (y + desfase * 2) % LADO_RUIDO;
  return datos[(py * LADO_RUIDO + px) * CANALES] / MAXIMO_BYTE;
}

function suavizado(borde0: number, borde1: number, valor: number): number {
  const t = Math.min(1, Math.max(0, (valor - borde0) / (borde1 - borde0)));
  return t * t * (3 - 2 * t);
}

// Cada forma recibe la distancia al centro de la celda (0 centro, 1 borde) y dos ruidos; devuelve opacidad 0..1.

/** Mancha de líquido: cuerpo irregular, aro más oscuro en el borde y alguna gota suelta. */
const formaMancha: Forma = function formaMancha(r, bajo, fino) {
  const borde = 0.42 + bajo * 0.4;
  const cuerpo = suavizado(borde, borde - 0.1, r) * (0.7 + 0.3 * fino);
  const aro = Math.exp(-Math.pow((r - borde + 0.05) / 0.04, 2)) * 0.45;
  const gota = r < 0.92 && r > borde && fino > 0.8 ? 0.7 : 0;
  return Math.min(1, cuerpo + aro + gota);
};

/** Chicle aplastado: mota compacta con el canto más oscuro y superficie granulosa. */
const formaChicle: Forma = function formaChicle(r, bajo, fino) {
  const borde = 0.5 + (bajo - 0.5) * 0.35;
  const cuerpo = suavizado(borde, borde - 0.05, r);
  const canto = 0.75 + 0.25 * suavizado(borde - 0.25, borde, r);
  return cuerpo * canto * (0.85 + 0.3 * fino);
};

/** Quemadura de cigarro: núcleo negro y halo marrón difuso. */
const formaQuemadura: Forma = function formaQuemadura(r, bajo, fino) {
  const nucleo = suavizado(0.26 + (bajo - 0.5) * 0.12, 0.16, r);
  const halo = 0.45 * suavizado(0.7, 0.28, r) * (0.6 + 0.4 * fino);
  return Math.min(1, nucleo + halo);
};

/** Desgaste por pisadas: mancha ancha y muy suave, con vetas del pelo aplastado. */
const formaDesgaste: Forma = function formaDesgaste(r, bajo, fino) {
  const suave = Math.pow(1 - suavizado(0.15, 0.97, r), 1.5);
  return suave * (0.45 + bajo * 0.7) * (0.8 + 0.2 * fino);
};

interface Familia {
  cantidad: number;
  forma: Forma;
  colores: readonly (readonly number[])[];
  opacidad: number;
}

/** Familias en el orden en que ocupan las celdas del atlas. */
function listarFamilias(): Familia[] {
  const n = D.celdasPorFamilia;
  const o = D.opacidad;
  return [
    { cantidad: n.mancha, forma: formaMancha, colores: D.coloresMancha, opacidad: o.mancha },
    { cantidad: n.chicle, forma: formaChicle, colores: D.coloresChicle, opacidad: o.chicle },
    { cantidad: n.desgaste, forma: formaDesgaste, colores: [D.colorDesgaste], opacidad: o.desgaste },
    { cantidad: n.quemadura, forma: formaQuemadura, colores: [D.colorQuemadura], opacidad: o.quemadura },
  ];
}

/** Pinta una celda: mezcla el color contra blanco según la opacidad de la forma. */
function pintarCelda(
  datos: Uint8ClampedArray,
  celda: number,
  familia: Familia,
  color: readonly number[],
  ruidos: Ruidos,
): void {
  const x0 = (celda % D.celdas) * LADO_CELDA;
  const y0 = Math.floor(celda / D.celdas) * LADO_CELDA;
  const mitad = LADO_CELDA / 2;
  const bajos = celda % 2 === 0 ? ruidos.bajoA : ruidos.bajoB;
  const desfase = celda * DESFASE_CELDA;
  for (let y = 0; y < LADO_CELDA; y++) {
    for (let x = 0; x < LADO_CELDA; x++) {
      const u = (x - mitad) / mitad;
      const v = (y - mitad) / mitad;
      const r = Math.sqrt(u * u + v * v);
      const bajo = muestra(bajos, x % LADO_RUIDO, y % LADO_RUIDO, desfase);
      const fino = muestra(ruidos.fino, x % LADO_RUIDO, y % LADO_RUIDO, desfase);
      const a = Math.min(1, familia.forma(r, bajo, fino) * familia.opacidad);
      const i = ((y0 + y) * D.atlas + x0 + x) * CANALES;
      for (let c = 0; c < 3; c++) {
        datos[i + c] = MAXIMO_BYTE * (1 - a) + color[c] * a;
      }
    }
  }
}

/** Atlas blanco con una marca por celda (celdas en el orden de listarFamilias). */
function fabricarAtlas(): HTMLCanvasElement {
  const { canvas, ctx } = crearCanvas(D.atlas, D.atlas);
  const imagen = ctx.createImageData(D.atlas, D.atlas);
  imagen.data.fill(MAXIMO_BYTE);
  const ruidos = crearRuidos();
  const familias = listarFamilias();
  const azar = generadorAleatorio(D.semilla);
  let celda = 0;
  for (let f = 0; f < familias.length; f++) {
    const familia = familias[f];
    for (let k = 0; k < familia.cantidad; k++) {
      const color = familia.colores[Math.floor(azar() * familia.colores.length)];
      pintarCelda(imagen.data, celda, familia, color, ruidos);
      celda++;
    }
  }
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

/** Acumula quads horizontales (con giro y UV propios) en buffers ya dimensionados. */
interface Acumulador {
  anadir(x: number, z: number, ancho: number, largo: number, giro: number, celda: number): void;
  geometria(): BufferGeometry;
}

function crearAcumulador(total: number): Acumulador {
  const posiciones = new Float32Array(total * VERTICES_POR_DECAL * 3);
  const uvs = new Float32Array(total * VERTICES_POR_DECAL * 2);
  const indices = new Uint16Array(total * INDICES_POR_DECAL);
  const esquinas = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];
  let n = 0;

  function anadir(x: number, z: number, ancho: number, largo: number, giro: number, celda: number): void {
    const cos = Math.cos(giro);
    const sin = Math.sin(giro);
    const columna = celda % D.celdas;
    const fila = Math.floor(celda / D.celdas);
    const uMin = (columna + D.margenUV) / D.celdas;
    const uMax = (columna + 1 - D.margenUV) / D.celdas;
    // La textura se voltea en Y: la fila 0 del canvas queda arriba (v alto).
    const vMin = 1 - (fila + 1 - D.margenUV) / D.celdas;
    const vMax = 1 - (fila + D.margenUV) / D.celdas;
    for (let e = 0; e < VERTICES_POR_DECAL; e++) {
      const lx = (esquinas[e][0] * ancho) / 2;
      const lz = (esquinas[e][1] * largo) / 2;
      const v = n * VERTICES_POR_DECAL + e;
      posiciones[v * 3] = x + lx * cos - lz * sin;
      posiciones[v * 3 + 1] = D.alturaY;
      posiciones[v * 3 + 2] = z + lx * sin + lz * cos;
      uvs[v * 2] = esquinas[e][0] < 0 ? uMin : uMax;
      uvs[v * 2 + 1] = esquinas[e][1] < 0 ? vMin : vMax;
    }
    const base = n * VERTICES_POR_DECAL;
    const i = n * INDICES_POR_DECAL;
    // Orden antihorario visto desde arriba (+y).
    indices[i] = base;
    indices[i + 1] = base + 2;
    indices[i + 2] = base + 1;
    indices[i + 3] = base;
    indices[i + 4] = base + 3;
    indices[i + 5] = base + 2;
    n++;
  }

  function geometria(): BufferGeometry {
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(posiciones, 3));
    g.setAttribute("uv", new BufferAttribute(uvs, 2));
    g.setIndex(new BufferAttribute(indices, 1));
    return g;
  }

  return { anadir, geometria };
}

/** Valor entre minimo y minimo + variacion, según un par [minimo, variacion]. */
function entre(rango: readonly number[], azar: number): number {
  return rango[0] + rango[1] * azar;
}

/** Primera celda del atlas de cada familia (mismo orden que listarFamilias). */
function inicioCeldas(): { mancha: number; chicle: number; desgaste: number; quemadura: number } {
  const n = D.celdasPorFamilia;
  return {
    mancha: 0,
    chicle: n.mancha,
    desgaste: n.mancha + n.chicle,
    quemadura: n.mancha + n.chicle + n.desgaste,
  };
}

function posicionAleatoria(azar: () => number): { x: number; z: number } {
  return {
    x: (azar() * 2 - 1) * D.semiancho,
    z: D.zCerca + azar() * (D.zLejos - D.zCerca),
  };
}

function repartirManchas(a: Acumulador, azar: () => number, inicio: number): void {
  for (let i = 0; i < D.cantidad.manchas; i++) {
    const p = posicionAleatoria(azar);
    const lado = entre(D.tamano.mancha, azar());
    const variante = inicio + Math.floor(azar() * D.celdasPorFamilia.mancha);
    a.anadir(p.x, p.z, lado, lado, azar() * Math.PI * 2, variante);
  }
}

/** Chicles: la mitad por el local y la otra mitad pegada a las hileras de pared, donde se sienta la gente. */
function repartirChicles(a: Acumulador, azar: () => number, inicio: number): void {
  for (let i = 0; i < D.cantidad.chicles; i++) {
    const p = posicionAleatoria(azar);
    if (i % 2 === 0) {
      const signo = azar() < 0.5 ? -1 : 1;
      p.x = signo * (D.xChiclesPared + azar() * (D.semiancho - D.xChiclesPared));
    }
    const lado = entre(D.tamano.chicle, azar());
    const variante = inicio + Math.floor(azar() * D.celdasPorFamilia.chicle);
    a.anadir(p.x, p.z, lado, lado, azar() * Math.PI * 2, variante);
  }
}

/** Quemaduras: junto a los taburetes, que es donde se fuma. */
function repartirQuemaduras(a: Acumulador, azar: () => number, inicio: number): void {
  for (let i = 0; i < D.cantidad.quemaduras; i++) {
    const signo = azar() < 0.5 ? -1 : 1;
    const x = signo * X_TABURETES + (azar() * 2 - 1) * DISPERSION_TABURETE;
    const z = ZF[Math.floor(azar() * ZF.length)] + (azar() * 2 - 1) * DISPERSION_TABURETE;
    const lado = entre(D.tamano.quemadura, azar());
    const variante = inicio + Math.floor(azar() * D.celdasPorFamilia.quemadura);
    a.anadir(x, z, lado, lado, azar() * Math.PI * 2, variante);
  }
}

/** Desgaste: óvalos largos y casi alineados con z sobre los pasillos. */
function repartirDesgaste(a: Acumulador, azar: () => number, inicio: number): void {
  for (let i = 0; i < D.cantidad.desgaste; i++) {
    const pasillo = D.pasillos[i % D.pasillos.length];
    const x = pasillo + (azar() * 2 - 1) * D.dispersionPasillo;
    const z = D.zCerca + azar() * (D.zLejos - D.zCerca);
    const giro = (azar() * 2 - 1) * GIRO_DESGASTE;
    const variante = inicio + Math.floor(azar() * D.celdasPorFamilia.desgaste);
    a.anadir(x, z, entre(D.tamano.desgasteAncho, azar()), entre(D.tamano.desgasteLargo, azar()), giro, variante);
  }
}

/** Malla única con todas las marcas del suelo. El atlas se libera con `liberarAtlasDecals`. */
export function crearDecalsSuelo(): Mesh {
  const c = D.cantidad;
  const acumulador = crearAcumulador(c.manchas + c.chicles + c.quemaduras + c.desgaste);
  const azar = generadorAleatorio(D.semilla);
  const inicio = inicioCeldas();
  repartirDesgaste(acumulador, azar, inicio.desgaste);
  repartirManchas(acumulador, azar, inicio.mancha);
  repartirChicles(acumulador, azar, inicio.chicle);
  repartirQuemaduras(acumulador, azar, inicio.quemadura);

  const atlas = texturaProc("decals-suelo", "color", fabricarAtlas);
  const material = new MeshBasicMaterial({
    map: atlas,
    blending: MultiplyBlending,
    premultipliedAlpha: true,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: D.offsetFactor,
    polygonOffsetUnits: D.offsetUnidades,
    toneMapped: false,
    fog: false,
  });
  const malla = new Mesh(acumulador.geometria(), material);
  malla.name = "decals-suelo";
  return malla;
}

/** Libera el atlas del material (la geometría y el material los libera quien recorre el grupo). */
export function liberarAtlasDecals(malla: Mesh): void {
  const atlas: Texture | null = (malla.material as MeshBasicMaterial).map;
  if (atlas) atlas.dispose();
}
