// Ambiente y props del salón: conos de luz falsos, polvo en suspensión, taburetes de cuero, neones, cables,
// plantas y luz falsa de suelo y paredes.
// Total: 11 llamadas de dibujo extra (conos, polvo, asientos, patas, neón, cables, decals del suelo,
// hojas, macetas, pozos de luz, luces de pared).
import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CatmullRomCurve3,
  Color,
  CylinderGeometry,
  DoubleSide,
  Float32BufferAttribute,
  Group,
  InstancedMesh,
  LatheGeometry,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  Object3D,
  Points,
  ShaderMaterial,
  TorusGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
} from "three";
import type { Material, Scene, WebGLRenderer } from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { CABLES, CONOS, NEON, POLVO, TABURETES } from "./ambiente-constantes";
import { crearDecalsSuelo, liberarAtlasDecals } from "./decals-suelo";
import { crearLucesSala } from "./luces-sala";
import { UNIFORMES_PARPADEO, ajustarParpadeo } from "./paneles-luz";
import { crearPlantas } from "./plantas";
import { LOCAL, ZF } from "./plano";
import { CUERO, GOMA_CABLE, METAL_TABURETE } from "./props-constantes";
import { texturasCuero, texturasGoma } from "./props-arte";
import { relieveDesgaste } from "./sala-desgaste";
import { posicionesPaneles } from "./sala-decor";
import type { Ambiente } from "./tipos";

const PI = Math.PI;

// ---------------------------------------------------------------------------
// Conos de luz bajo los paneles del techo
// ---------------------------------------------------------------------------

const VERTICE_CONO = /* glsl */ `
varying float vAltura;
varying float vVista;
varying float vDistancia;
void main() {
  vec4 pos = vec4(position, 1.0);
  vec3 n = normal;
  #ifdef USE_INSTANCING
    pos = instanceMatrix * pos;
    n = mat3(instanceMatrix) * n;
  #endif
  vec4 mv = modelViewMatrix * pos;
  vec3 nv = normalize(normalMatrix * n);
  vAltura = uv.y;
  // Fresnel invertido: el cono brilla donde se mira a traves y se funde en la silueta.
  vVista = abs(dot(nv, normalize(-mv.xyz)));
  vDistancia = length(mv.xyz);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAGMENTO_CONO = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacidad;
uniform vec2 uCerca;
varying float vAltura;
varying float vVista;
varying float vDistancia;
void main() {
  float degradado = pow(clamp(vAltura, 0.0, 1.0), 1.6);
  float borde = pow(clamp(vVista, 0.0, 1.0), 1.5);
  float cerca = smoothstep(uCerca.x, uCerca.y, vDistancia);
  gl_FragColor = vec4(uColor, uOpacidad * degradado * borde * cerca);
}
`;

function crearConos(): InstancedMesh {
  const geometria = new CylinderGeometry(CONOS.radioArriba, CONOS.radioAbajo, CONOS.altura, CONOS.segmentos, 1, true);
  geometria.translate(0, -CONOS.altura / 2, 0);
  const material = new ShaderMaterial({
    uniforms: {
      uColor: { value: new Color(CONOS.color[0], CONOS.color[1], CONOS.color[2]) },
      uOpacidad: { value: CONOS.opacidad },
      uCerca: { value: new Vector2(CONOS.desvaneceCerca[0], CONOS.desvaneceCerca[1]) },
    },
    vertexShader: VERTICE_CONO,
    fragmentShader: FRAGMENTO_CONO,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    side: DoubleSide,
  });
  const paneles = posicionesPaneles();
  const malla = new InstancedMesh(geometria, material, paneles.length);
  const m = new Matrix4();
  for (let i = 0; i < paneles.length; i++) {
    m.makeTranslation(paneles[i].x, LOCAL.alto - 0.02, paneles[i].z);
    malla.setMatrixAt(i, m);
  }
  malla.frustumCulled = false;
  return malla;
}

// ---------------------------------------------------------------------------
// Polvo en suspensión
// ---------------------------------------------------------------------------

const VERTICE_POLVO = /* glsl */ `
uniform float uTiempo;
uniform float uEscala;
uniform float uTamano;
uniform float uDeriva;
uniform float uAscenso;
uniform vec2 uRangoY;
attribute float aSemilla;
varying float vBrillo;
void main() {
  vec3 p = position;
  float s = aSemilla;
  p.x += sin(uTiempo * 0.13 * (0.5 + s) + s * 40.0) * uDeriva;
  p.z += cos(uTiempo * 0.11 * (0.5 + s) + s * 70.0) * uDeriva;
  float alto = uRangoY.y - uRangoY.x;
  p.y = mod(p.y - uRangoY.x + uTiempo * uAscenso * (0.3 + s), alto) + uRangoY.x;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_PointSize = max(1.0, uEscala * uTamano * (0.6 + s * 0.8) / -mv.z);
  // Parpadeo lento y fundido al acercarse a la camara.
  vBrillo = (0.55 + 0.45 * sin(uTiempo * (0.4 + s) + s * 20.0)) * smoothstep(0.4, 1.6, -mv.z);
  gl_Position = projectionMatrix * mv;
}
`;

const FRAGMENTO_POLVO = /* glsl */ `
uniform vec3 uColor;
uniform float uOpacidad;
varying float vBrillo;
void main() {
  float d = length(gl_PointCoord - 0.5);
  float a = smoothstep(0.5, 0.0, d);
  gl_FragColor = vec4(uColor, a * uOpacidad * vBrillo);
}
`;

function crearPolvo(): Points {
  const n = POLVO.cantidad;
  const pos = new Float32Array(n * 3);
  const semilla = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    pos[i * 3] = (Math.random() * 2 - 1) * POLVO.semiancho;
    pos[i * 3 + 1] = POLVO.yMin + Math.random() * (POLVO.yMax - POLVO.yMin);
    pos[i * 3 + 2] = POLVO.zLejos + Math.random() * (POLVO.zCerca - POLVO.zLejos);
    semilla[i] = Math.random();
  }
  const geometria = new BufferGeometry();
  geometria.setAttribute("position", new BufferAttribute(pos, 3));
  geometria.setAttribute("aSemilla", new BufferAttribute(semilla, 1));
  const material = new ShaderMaterial({
    uniforms: {
      uTiempo: { value: 0 },
      uEscala: { value: 800 },
      uTamano: { value: POLVO.tamano },
      uDeriva: { value: POLVO.deriva },
      uAscenso: { value: POLVO.ascenso },
      uRangoY: { value: new Vector2(POLVO.yMin, POLVO.yMax) },
      uColor: { value: new Color(POLVO.color[0], POLVO.color[1], POLVO.color[2]) },
      uOpacidad: { value: POLVO.opacidad },
    },
    vertexShader: VERTICE_POLVO,
    fragmentShader: FRAGMENTO_POLVO,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
  });
  const puntos = new Points(geometria, material);
  puntos.frustumCulled = false;
  return puntos;
}

// ---------------------------------------------------------------------------
// Taburetes de cuero (instanciados)
// ---------------------------------------------------------------------------

/** Asiento acolchado: perfil de revolución con el borde redondeado. */
function geometriaAsiento(): BufferGeometry {
  const r = TABURETES.radioAsiento;
  const h = TABURETES.grosorAsiento;
  const perfil = [
    new Vector2(0.001, 0),
    new Vector2(r * 0.85, 0),
    new Vector2(r, h * 0.35),
    new Vector2(r, h * 0.7),
    new Vector2(r * 0.8, h),
    new Vector2(0.001, h * 1.1),
  ];
  return new LatheGeometry(perfil, 20);
}

/** Poste, base y aro reposapiés en una sola geometría (origen en el suelo). */
function geometriaPatas(): BufferGeometry {
  const poste = new CylinderGeometry(TABURETES.radioPoste, TABURETES.radioPoste, TABURETES.alturaAsiento, 8).translate(0, TABURETES.alturaAsiento / 2, 0);
  const base = new CylinderGeometry(TABURETES.radioBase, TABURETES.radioBase * 1.05, 0.025, 16).translate(0, 0.0125, 0);
  const aro = new TorusGeometry(0.11, 0.01, 6, 16).rotateX(PI / 2).translate(0, TABURETES.alturaApoyo, 0);
  const patas = mergeGeometries([poste, base, aro], false);
  poste.dispose();
  base.dispose();
  aro.dispose();
  return patas;
}

/** Posiciones (x, z) de los taburetes: 15 en total, alternando una máquina de cada hilera de pared. */
function posicionesTaburetes(): { x: number; z: number }[] {
  const res: { x: number; z: number }[] = [];
  for (let i = 0; i < ZF.length; i += 2) {
    res.push({ x: TABURETES.xIzquierda + TABURETES.separacion, z: ZF[i] });
  }
  for (let i = 1; i < ZF.length; i += 2) {
    res.push({ x: TABURETES.xDerecha - TABURETES.separacion, z: ZF[i] });
  }
  return res;
}

function crearTaburetes(): { asientos: InstancedMesh; patas: InstancedMesh } {
  const cuero = texturasCuero();
  const materialAsiento = new MeshStandardMaterial({
    color: TABURETES.colorCuero,
    map: cuero.color,
    normalMap: cuero.normal,
    normalScale: new Vector2(CUERO.normalEscala, CUERO.normalEscala),
    roughnessMap: cuero.rough,
    roughness: 1,
    metalness: 0,
  });
  const cromado = relieveDesgaste("taburete-metal", METAL_TABURETE.rugosidadBase, METAL_TABURETE.rugosidadVariacion, METAL_TABURETE.semilla);
  const materialPatas = new MeshStandardMaterial({
    color: TABURETES.colorMetal,
    metalness: 0.9,
    roughness: 1,
    roughnessMap: cromado.roughnessMap,
    normalMap: cromado.normalMap,
    normalScale: new Vector2(TABURETES.cromadoNormal, TABURETES.cromadoNormal),
  });
  const lugares = posicionesTaburetes();
  const asientos = new InstancedMesh(geometriaAsiento(), materialAsiento, lugares.length);
  const patas = new InstancedMesh(geometriaPatas(), materialPatas, lugares.length);
  const objeto = new Object3D();
  for (let i = 0; i < lugares.length; i++) {
    // Giro fijo distinto por taburete para que no parezcan clones.
    objeto.rotation.set(0, i * 2.4, 0);
    objeto.position.set(lugares[i].x, 0, lugares[i].z);
    objeto.updateMatrix();
    patas.setMatrixAt(i, objeto.matrix);
    objeto.position.y = TABURETES.alturaAsiento;
    objeto.updateMatrix();
    asientos.setMatrixAt(i, objeto.matrix);
  }
  return { asientos, patas };
}

// ---------------------------------------------------------------------------
// Tubos de neón
// ---------------------------------------------------------------------------

/** Puntos de una curva sobre una pared lateral: x fija, (y, z) calculados por `forma` para u en [0, 1]. */
function puntosEnPared(x: number, n: number, cerrado: boolean, forma: (u: number) => [number, number]): Vector3[] {
  const pts: Vector3[] = [];
  const total = cerrado ? n : n + 1;
  for (let i = 0; i < total; i++) {
    const [y, z] = forma(i / n);
    pts.push(new Vector3(x, y, z));
  }
  return pts;
}

/** Tubo con color HDR por vértice (intensidad > 1 para que el bloom lo haga brillar). */
function tuboNeon(puntos: Vector3[], cerrado: boolean, color: readonly number[]): BufferGeometry {
  const curva = new CatmullRomCurve3(puntos, cerrado, "centripetal");
  const g = new TubeGeometry(curva, puntos.length * 4, NEON.radioTubo, 8, cerrado);
  const n = g.getAttribute("position").count;
  const datos = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) {
    datos[i * 3] = color[0] * NEON.intensidad;
    datos[i * 3 + 1] = color[1] * NEON.intensidad;
    datos[i * 3 + 2] = color[2] * NEON.intensidad;
  }
  g.setAttribute("color", new Float32BufferAttribute(datos, 3));
  return g;
}

function crearNeones(): Mesh {
  const izq = -NEON.xPared;
  const der = NEON.xPared;
  const c = NEON.colores;
  const tubos = [
    // Ola larga en la pared izquierda.
    tuboNeon(puntosEnPared(izq, 24, false, (u) => [2.25 + Math.sin(u * 4 * PI) * 0.14, -8.3 - u * 2.0]), false, c.ambar),
    // Aro en la pared derecha.
    tuboNeon(puntosEnPared(der, 28, true, (u) => [2.2 + Math.sin(u * 2 * PI) * 0.3, -15 + Math.cos(u * 2 * PI) * 0.3]), true, c.coral),
    // Arco en la pared izquierda.
    tuboNeon(puntosEnPared(izq, 16, false, (u) => [1.85 + Math.sin(u * PI) * 0.5, -19.2 - u * 1.4]), false, c.amarillo),
    // Ola corta en la pared derecha, hacia el fondo.
    tuboNeon(puntosEnPared(der, 18, false, (u) => [2.3 + Math.cos(u * 3 * PI) * 0.12, -21 - u * 1.5]), false, c.ambar),
  ];
  const geometria = mergeGeometries(tubos, false);
  for (let i = 0; i < tubos.length; i++) tubos[i].dispose();
  return new Mesh(geometria, new MeshBasicMaterial({ vertexColors: true, toneMapped: false }));
}

// ---------------------------------------------------------------------------
// Cables con catenaria
// ---------------------------------------------------------------------------

/** Curva colgante entre dos puntos con la flecha máxima en el centro (parábola, aproximación de catenaria). */
function catenaria(desde: Vector3, hasta: Vector3, flecha: number, puntos: number): Vector3[] {
  const res: Vector3[] = [];
  for (let i = 0; i <= puntos; i++) {
    const u = i / puntos;
    const p = new Vector3().lerpVectors(desde, hasta, u);
    p.y -= flecha * 4 * u * (1 - u);
    res.push(p);
  }
  return res;
}

/** Cables que cruzan el pasillo transversal entre las dos mitades de algunas hileras. */
function crearCables(): Mesh {
  const geometrias: BufferGeometry[] = [];
  for (let i = 0; i < CABLES.hileras.length; i++) {
    const x = CABLES.hileras[i];
    // Dos hebras ligeramente separadas y con distinta flecha.
    for (let k = 0; k < 2; k++) {
      const xHebra = x + (k - 0.5) * 0.06;
      const y = CABLES.altura - k * 0.08;
      const desde = new Vector3(xHebra, y, CABLES.zDesde);
      const hasta = new Vector3(xHebra, y, CABLES.zHasta);
      const curva = new CatmullRomCurve3(catenaria(desde, hasta, CABLES.flecha * (1 + k * 0.4), CABLES.puntos));
      geometrias.push(new TubeGeometry(curva, CABLES.puntos * 2, CABLES.radio, CABLES.segmentosRadiales, false));
    }
  }
  const geometria = mergeGeometries(geometrias, false);
  for (let i = 0; i < geometrias.length; i++) geometrias[i].dispose();
  const goma = texturasGoma();
  const material = new MeshStandardMaterial({
    color: CABLES.color,
    map: goma.color,
    normalMap: goma.normal,
    normalScale: new Vector2(GOMA_CABLE.normalEscala, GOMA_CABLE.normalEscala),
    roughnessMap: goma.rough,
    roughness: 1,
    metalness: 0,
  });
  return new Mesh(geometria, material);
}

// ---------------------------------------------------------------------------
// Ensamblado
// ---------------------------------------------------------------------------

/** Crea el ambiente y lo añade a la escena. */
export function crearAmbiente(escena: Scene, renderer: WebGLRenderer): Ambiente {
  const grupo = new Group();
  grupo.name = "ambiente";
  const conos = crearConos();
  const polvo = crearPolvo();
  const taburetes = crearTaburetes();
  const decals = crearDecalsSuelo();
  const plantas = crearPlantas();
  const lucesSala = crearLucesSala();
  grupo.add(conos, polvo, taburetes.asientos, taburetes.patas, crearNeones(), crearCables(), decals, plantas.grupo, lucesSala.grupo);
  escena.add(grupo);

  // Con "reducir movimiento" no hay polvo flotando ni parpadeo de fluorescentes.
  const movimientoReducido = typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  polvo.visible = !movimientoReducido;
  ajustarParpadeo(movimientoReducido);

  const uniformesPolvo = (polvo.material as ShaderMaterial).uniforms;
  const tamanoBuffer = new Vector2();

  function actualizar(t: number): void {
    UNIFORMES_PARPADEO.uTiempoParp.value = t;
    if (!polvo.visible) return;
    renderer.getDrawingBufferSize(tamanoBuffer);
    uniformesPolvo.uTiempo.value = t;
    // Píxeles por metro a 1 m de distancia con FOV vertical de 60 grados.
    uniformesPolvo.uEscala.value = tamanoBuffer.y * 0.866;
  }

  function destruir(): void {
    escena.remove(grupo);
    grupo.traverse((o) => {
      const malla = o as Mesh;
      if (malla.geometry) malla.geometry.dispose();
      if (malla.material) (malla.material as Material).dispose();
    });
    // Las texturas del cuero, la goma y las plantas las libera liberarTexturasProc().
    liberarAtlasDecals(decals);
    plantas.destruir();
    lucesSala.destruir();
    taburetes.asientos.dispose();
    taburetes.patas.dispose();
    conos.dispose();
  }

  return { grupo, actualizar, destruir };
}
