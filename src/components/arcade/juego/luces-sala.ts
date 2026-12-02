// Luz falsa del local con quads aditivos (sin luces nuevas): pozos de luz cálida sobre la moqueta
// y la encimera, y lavados, apliques y halos de neón sobre las paredes. Dos llamadas de dibujo.
import { AdditiveBlending, Group, InstancedBufferAttribute, InstancedMesh, Object3D, PlaneGeometry, ShaderMaterial } from "three";
import { NEON } from "./ambiente-constantes";
import { LUZ_PARED, POZOS, TIPO_LUZ_PARED } from "./luces-sala-constantes";
import { GLSL_PARPADEO, UNIFORMES_PARPADEO, gananciaPanel, semillaParpadeo } from "./paneles-luz";
import { LOCAL } from "./plano";
import { posicionesPaneles } from "./sala-decor";

const PI = Math.PI;
const PANELES_POR_FILA = 3;
const GIRO_PARED_IZQUIERDA = PI / 2;
const GIRO_PARED_DERECHA = -PI / 2;

const VERTICE_POZO = /* glsl */ `
${GLSL_PARPADEO}
attribute vec3 aColor;
attribute float aParpadeo;
varying vec2 vUv;
varying vec3 vColor;
void main() {
  vUv = uv;
  vColor = aColor * parpadeoLuz(aParpadeo);
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

const FRAGMENTO_POZO = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float d = dot(p, p);
  // Campana que llega a cero en el borde del quad.
  float a = exp(-d * 3.0) * (1.0 - smoothstep(0.55, 1.0, d));
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

const VERTICE_PARED = /* glsl */ `
attribute vec3 aColor;
attribute float aTipo;
varying vec2 vUv;
varying vec3 vColor;
varying float vTipo;
void main() {
  vUv = uv;
  vColor = aColor;
  vTipo = aTipo;
  gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
}
`;

const FRAGMENTO_PARED = /* glsl */ `
varying vec2 vUv;
varying vec3 vColor;
varying float vTipo;
void main() {
  vec2 p = vUv * 2.0 - 1.0;
  float d = dot(p, p);
  float a;
  if (vTipo < 0.5) {
    // Halo redondo (neones): se estira con el quad.
    a = exp(-d * 3.5) * (1.0 - smoothstep(0.5, 1.0, d));
  } else if (vTipo < 1.5) {
    // Lavado: más claro junto al techo, se apaga hacia abajo y a los lados.
    a = pow(clamp(vUv.y, 0.0, 1.0), 2.2) * exp(-p.x * p.x * 2.6) * (1.0 - smoothstep(0.6, 1.0, abs(p.x)));
  } else {
    // Aplique: halo pequeño y abanico de luz hacia arriba y hacia abajo.
    float halo = exp(-d * 7.0) * (1.0 - smoothstep(0.5, 1.0, d));
    float ancho = mix(0.12, 0.5, abs(p.y));
    float abanico = exp(-(p.x * p.x) / (ancho * ancho)) * pow(max(0.0, 1.0 - abs(p.y)), 1.6) * 0.55;
    a = halo + abanico * (1.0 - smoothstep(0.7, 1.0, abs(p.x)));
  }
  gl_FragColor = vec4(vColor * a, 1.0);
}
`;

/** Un quad de luz: posición, giro en Y, tamaño, color ya multiplicado por la intensidad y datos del shader. */
interface QuadLuz {
  x: number;
  y: number;
  z: number;
  giro: number;
  ancho: number;
  alto: number;
  color: readonly number[];
  /** Pozos: semilla de parpadeo. Paredes: tipo de luz. */
  dato: number;
}

function materialAditivo(vertexShader: string, fragmentShader: string, suelo: boolean): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: suelo ? { ...UNIFORMES_PARPADEO } : {},
    vertexShader,
    fragmentShader,
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    polygonOffset: true,
    polygonOffsetFactor: suelo ? POZOS.offsetFactor : LUZ_PARED.offsetFactor,
    polygonOffsetUnits: suelo ? POZOS.offsetUnidades : LUZ_PARED.offsetUnidades,
  });
}

/** Malla instanciada con un atributo de color y otro escalar por instancia (nombre del escalar configurable). */
function mallaDeQuads(geometria: PlaneGeometry, material: ShaderMaterial, quads: QuadLuz[], nombreDato: string): InstancedMesh {
  const malla = new InstancedMesh(geometria, material, quads.length);
  const colores = new Float32Array(quads.length * 3);
  const datos = new Float32Array(quads.length);
  const objeto = new Object3D();
  for (let i = 0; i < quads.length; i++) {
    const q = quads[i];
    objeto.position.set(q.x, q.y, q.z);
    objeto.rotation.set(0, q.giro, 0);
    objeto.scale.set(q.ancho, q.alto, 1);
    objeto.updateMatrix();
    malla.setMatrixAt(i, objeto.matrix);
    colores[i * 3] = q.color[0];
    colores[i * 3 + 1] = q.color[1];
    colores[i * 3 + 2] = q.color[2];
    datos[i] = q.dato;
  }
  geometria.setAttribute("aColor", new InstancedBufferAttribute(colores, 3));
  geometria.setAttribute(nombreDato, new InstancedBufferAttribute(datos, 1));
  malla.frustumCulled = false;
  return malla;
}

function escalar(color: readonly number[], factor: number): number[] {
  return [color[0] * factor, color[1] * factor, color[2] * factor];
}

/** Pozos bajo cada panel, bajo el foco del mostrador (en la encimera) y delante de la máquina protagonista. */
function quadsPozos(): QuadLuz[] {
  const paneles = posicionesPaneles();
  const quads: QuadLuz[] = [];
  for (let i = 0; i < paneles.length; i++) {
    quads.push({
      x: paneles[i].x,
      y: POZOS.alturaY,
      z: paneles[i].z,
      giro: 0,
      ancho: POZOS.ancho,
      alto: POZOS.fondo,
      color: escalar(POZOS.color, POZOS.intensidad * gananciaPanel(i)),
      dato: semillaParpadeo(i),
    });
  }
  const m = POZOS.mostrador;
  quads.push({ x: m.x, y: m.y, z: m.z, giro: 0, ancho: m.radio * 2, alto: m.radio * 2, color: escalar(m.color, m.intensidad), dato: 0 });
  const p = POZOS.protagonista;
  quads.push({ x: p.x, y: POZOS.alturaY, z: p.z, giro: 0, ancho: p.ancho, alto: p.fondo, color: escalar(p.color, p.intensidad), dato: 0 });
  return quads;
}

/** Lavados de las filas de paneles, apliques y halos de los neones sobre las paredes. */
function quadsPared(): QuadLuz[] {
  const xIzquierda = -LOCAL.semiancho + LUZ_PARED.separacion;
  const xDerecha = LOCAL.semiancho - LUZ_PARED.separacion;
  const paneles = posicionesPaneles();
  const l = LUZ_PARED.lavado;
  const quads: QuadLuz[] = [];
  const yLavado = l.yBase + l.alto / 2;
  for (let i = 0; i < paneles.length; i += PANELES_POR_FILA) {
    const z = paneles[i].z;
    quads.push({ x: xIzquierda, y: yLavado, z, giro: GIRO_PARED_IZQUIERDA, ancho: l.ancho, alto: l.alto, color: escalar(l.color, l.intensidad * gananciaPanel(i)), dato: TIPO_LUZ_PARED.lavado });
    quads.push({ x: xDerecha, y: yLavado, z, giro: GIRO_PARED_DERECHA, ancho: l.ancho, alto: l.alto, color: escalar(l.color, l.intensidad * gananciaPanel(i + 2)), dato: TIPO_LUZ_PARED.lavado });
  }
  // Pared del fondo: un lavado bajo cada panel de la última fila.
  const ultimaFila = paneles.length - PANELES_POR_FILA;
  for (let i = ultimaFila; i < paneles.length; i++) {
    quads.push({ x: paneles[i].x, y: yLavado, z: -LOCAL.largo + LUZ_PARED.separacion, giro: 0, ancho: l.ancho, alto: l.alto, color: escalar(l.color, l.intensidadFondo * gananciaPanel(i)), dato: TIPO_LUZ_PARED.lavado });
  }
  const a = LUZ_PARED.aplique;
  for (let i = 0; i < a.izquierda.length; i++) {
    quads.push({ x: xIzquierda, y: a.y, z: a.izquierda[i], giro: GIRO_PARED_IZQUIERDA, ancho: a.ancho, alto: a.alto, color: escalar(a.color, a.intensidad), dato: TIPO_LUZ_PARED.aplique });
  }
  for (let i = 0; i < a.derecha.length; i++) {
    quads.push({ x: xDerecha, y: a.y, z: a.derecha[i], giro: GIRO_PARED_DERECHA, ancho: a.ancho, alto: a.alto, color: escalar(a.color, a.intensidad), dato: TIPO_LUZ_PARED.aplique });
  }
  for (let i = 0; i < NEON.halos.length; i++) {
    const h = NEON.halos[i];
    const izquierda = h.lado < 0;
    quads.push({
      x: izquierda ? xIzquierda : xDerecha,
      y: h.y,
      z: h.z,
      giro: izquierda ? GIRO_PARED_IZQUIERDA : GIRO_PARED_DERECHA,
      ancho: h.ancho,
      alto: h.alto,
      color: escalar(h.color, h.intensidad),
      dato: TIPO_LUZ_PARED.halo,
    });
  }
  return quads;
}

/** Pozos de luz y luces de pared; se añaden al grupo que se pase y se liberan con destruir(). */
export function crearLucesSala(): { grupo: Group; destruir(): void } {
  const grupo = new Group();
  grupo.name = "luces-sala";
  const geometriaPozos = new PlaneGeometry(1, 1).rotateX(-PI / 2);
  const geometriaPared = new PlaneGeometry(1, 1);
  const materialPozos = materialAditivo(VERTICE_POZO, FRAGMENTO_POZO, true);
  const materialPared = materialAditivo(VERTICE_PARED, FRAGMENTO_PARED, false);
  const pozos = mallaDeQuads(geometriaPozos, materialPozos, quadsPozos(), "aParpadeo");
  const paredes = mallaDeQuads(geometriaPared, materialPared, quadsPared(), "aTipo");
  grupo.add(pozos, paredes);
  return {
    grupo,
    destruir(): void {
      grupo.removeFromParent();
      geometriaPozos.dispose();
      geometriaPared.dispose();
      materialPozos.dispose();
      materialPared.dispose();
      pozos.dispose();
      paredes.dispose();
    },
  };
}
