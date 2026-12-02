// Plantas del local: hojas curvas y variadas (una malla instanciada) y macetas de terracota
// con tierra (otra malla instanciada). Dos llamadas de dibujo para todas las plantas.
import { BufferGeometry, Color, DoubleSide, Float32BufferAttribute, Group, InstancedMesh, LatheGeometry, MeshStandardMaterial, Object3D, Vector2 } from "three";
import { FOLLAJE, HOJA, MACETA, PUESTOS_PLANTA, TEXTURA_HOJA } from "./plantas-constantes";
import { texturasHoja } from "./hoja-arte";
import { texturasMaceta } from "./plantas-arte";
import { generadorAleatorio } from "./texturas-proc";

const COMPONENTES_VERTICE = 3;
const COMPONENTES_UV = 2;
const VERTICES_POR_FILA = 3;
const EXPONENTE_ANCHO = 0.9;
const ATENUACION_VENA_PUNTA = 0.6;
const JITTER_GIRO = 0.4;
const PESO_RADIO_INTERNO = 0.55;
const PESO_LARGO_INTERNO = 0.6;
const SIN_TINTE = [1, 1, 1];

/** Punto de la vena en el arco de la hoja (y hacia delante, z hacia la cara cóncava) y su seno y coseno. */
function puntoVena(t: number): { y: number; z: number; seno: number; coseno: number } {
  const angulo = HOJA.curvatura * t;
  return {
    y: Math.sin(angulo) / HOJA.curvatura,
    z: (1 - Math.cos(angulo)) / HOJA.curvatura,
    seno: Math.sin(angulo),
    coseno: Math.cos(angulo),
  };
}

/** Hoja de 1 m en el eje y: arco, pliegue en V, degradado base-punta y vena central más clara. */
function geometriaHoja(): BufferGeometry {
  const posiciones: number[] = [];
  const colores: number[] = [];
  const uvs: number[] = [];
  const indices: number[] = [];
  const base = new Color(HOJA.colorBase);
  const punta = new Color(HOJA.colorPunta);
  const vena = new Color(HOJA.colorVena);
  const color = new Color();
  const centro = new Color();
  for (let i = 0; i <= HOJA.segmentos; i++) {
    const t = i / HOJA.segmentos;
    const p = puntoVena(t);
    const ancho = HOJA.anchoMax * Math.pow(Math.sin(Math.PI * Math.pow(t, HOJA.sesgoAncho)), EXPONENTE_ANCHO);
    const desplazamiento = HOJA.pliegue * ancho;
    color.copy(base).lerp(punta, t);
    centro.copy(color).lerp(vena, HOJA.mezclaVena * (1 - ATENUACION_VENA_PUNTA * t));
    // El brillo del borde alterna entre filas: da la sensación de venas laterales.
    const borde = HOJA.brilloBorde * (i % 2 === 0 ? 1 + HOJA.alternanciaVena : 1 - HOJA.alternanciaVena);
    // Orden de cada fila: borde izquierdo, vena, borde derecho.
    posiciones.push(-ancho, p.y - p.seno * desplazamiento, p.z + p.coseno * desplazamiento);
    posiciones.push(0, p.y, p.z);
    posiciones.push(ancho, p.y - p.seno * desplazamiento, p.z + p.coseno * desplazamiento);
    colores.push(color.r * borde, color.g * borde, color.b * borde);
    colores.push(centro.r, centro.g, centro.b);
    colores.push(color.r * borde, color.g * borde, color.b * borde);
    // La textura cubre la hoja entera: u de borde a borde y v de la base a la punta.
    uvs.push(0, t, 0.5, t, 1, t);
  }
  for (let i = 0; i < HOJA.segmentos; i++) {
    const a = i * VERTICES_POR_FILA;
    const b = a + VERTICES_POR_FILA;
    indices.push(a, b, a + 1, a + 1, b, b + 1);
    indices.push(a + 1, b + 1, a + 2, a + 2, b + 1, b + 2);
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute("position", new Float32BufferAttribute(posiciones, COMPONENTES_VERTICE));
  geometria.setAttribute("color", new Float32BufferAttribute(colores, COMPONENTES_VERTICE));
  geometria.setAttribute("uv", new Float32BufferAttribute(uvs, COMPONENTES_UV));
  geometria.setIndex(indices);
  geometria.computeVertexNormals();
  return geometria;
}

/** Maceta y tierra con un perfil de revolución; la v de cada punto reparte terracota y tierra en la textura. */
function geometriaMaceta(): BufferGeometry {
  const perfil: Vector2[] = [];
  for (let j = 0; j < MACETA.perfil.length; j++) perfil.push(new Vector2(MACETA.perfil[j][0], MACETA.perfil[j][1]));
  const geometria = new LatheGeometry(perfil, MACETA.segmentos);
  const uv = geometria.getAttribute("uv");
  for (let i = 0; i < uv.count; i++) uv.setY(i, MACETA.perfil[i % perfil.length][2]);
  return geometria;
}

function cantidadHojas(escala: number): number {
  return Math.round(FOLLAJE.hojasPorEscala * escala);
}

function totalHojas(): number {
  let total = 0;
  for (let p = 0; p < PUESTOS_PLANTA.length; p++) total += cantidadHojas(PUESTOS_PLANTA[p].escala);
  return total;
}

/** Hojas de todas las plantas: matriz y color propios para que ninguna sea igual a otra. */
function crearHojas(): InstancedMesh {
  const texturas = texturasHoja();
  const material = new MeshStandardMaterial({
    vertexColors: true,
    map: texturas.color,
    normalMap: texturas.normal,
    normalScale: new Vector2(TEXTURA_HOJA.normalEscala, TEXTURA_HOJA.normalEscala),
    roughnessMap: texturas.rough,
    roughness: 1,
    metalness: 0,
    // Luz tenue que finge la translucidez de la hoja.
    emissive: new Color(TEXTURA_HOJA.emisivaColor),
    emissiveMap: texturas.color,
    emissiveIntensity: TEXTURA_HOJA.emisivaIntensidad,
    side: DoubleSide,
  });
  const malla = new InstancedMesh(geometriaHoja(), material, totalHojas());
  const azar = generadorAleatorio(FOLLAJE.semilla);
  const objeto = new Object3D();
  // Primero el giro alrededor de la vertical y luego la inclinación de la hoja.
  objeto.rotation.order = "YXZ";
  const color = new Color();
  let n = 0;
  for (let p = 0; p < PUESTOS_PLANTA.length; p++) {
    const puesto = PUESTOS_PLANTA[p];
    const cantidad = cantidadHojas(puesto.escala);
    for (let k = 0; k < cantidad; k++) {
      // f = 0 en las hojas internas (erguidas y largas) y cerca de 1 en las externas (caídas y cortas).
      const f = k / cantidad;
      const giro = k * FOLLAJE.anguloAureo + azar() * JITTER_GIRO;
      const inclinacion = FOLLAJE.inclinacionMin + (FOLLAJE.inclinacionMax - FOLLAJE.inclinacionMin) * (PESO_RADIO_INTERNO * f + (1 - PESO_RADIO_INTERNO) * azar());
      const largo = puesto.escala * (FOLLAJE.largoMin + (FOLLAJE.largoMax - FOLLAJE.largoMin) * (PESO_LARGO_INTERNO * (1 - f) + (1 - PESO_LARGO_INTERNO) * azar()));
      const ancho = largo * (1 - FOLLAJE.variacionAncho / 2 + FOLLAJE.variacionAncho * azar());
      const radio = FOLLAJE.radioOrigen * puesto.escala * azar();
      objeto.rotation.set(inclinacion, giro, 0);
      objeto.position.set(puesto.x + Math.sin(giro) * radio, MACETA.alturaTierra * puesto.escala, puesto.z + Math.cos(giro) * radio);
      objeto.scale.set(ancho, largo, largo);
      objeto.updateMatrix();
      malla.setMatrixAt(n, objeto.matrix);
      const brillo = FOLLAJE.brilloMin + FOLLAJE.brilloVar * azar();
      const tinte = azar() < FOLLAJE.probAmarilla ? FOLLAJE.tinteAmarilla : SIN_TINTE;
      color.setRGB(brillo * tinte[0], brillo * tinte[1], brillo * tinte[2]);
      malla.setColorAt(n, color);
      n++;
    }
  }
  malla.frustumCulled = false;
  return malla;
}

function crearMacetas(): InstancedMesh {
  const texturas = texturasMaceta();
  const material = new MeshStandardMaterial({
    map: texturas.color,
    normalMap: texturas.normal,
    normalScale: new Vector2(MACETA.normalEscala, MACETA.normalEscala),
    roughnessMap: texturas.rough,
    roughness: 1,
    metalness: 0,
  });
  const malla = new InstancedMesh(geometriaMaceta(), material, PUESTOS_PLANTA.length);
  const objeto = new Object3D();
  for (let p = 0; p < PUESTOS_PLANTA.length; p++) {
    const puesto = PUESTOS_PLANTA[p];
    // Giro distinto por maceta para que el dibujo de la textura no coincida.
    objeto.rotation.set(0, p * FOLLAJE.anguloAureo, 0);
    objeto.position.set(puesto.x, 0, puesto.z);
    objeto.scale.setScalar(puesto.escala);
    objeto.updateMatrix();
    malla.setMatrixAt(p, objeto.matrix);
  }
  malla.castShadow = true;
  malla.receiveShadow = true;
  malla.frustumCulled = false;
  return malla;
}

/** Plantas del local; las texturas de hoja y maceta las libera liberarTexturasProc(). */
export function crearPlantas(): { grupo: Group; destruir(): void } {
  const grupo = new Group();
  grupo.name = "plantas";
  const hojas = crearHojas();
  const macetas = crearMacetas();
  grupo.add(macetas, hojas);
  return {
    grupo,
    destruir(): void {
      grupo.removeFromParent();
      hojas.geometry.dispose();
      (hojas.material as MeshStandardMaterial).dispose();
      hojas.dispose();
      macetas.geometry.dispose();
      (macetas.material as MeshStandardMaterial).dispose();
      macetas.dispose();
    },
  };
}
