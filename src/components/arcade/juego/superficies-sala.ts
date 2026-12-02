// Detalle de suelo, paredes y techo sin coste por fotograma extra de geometría: un parche de shader que
// rompe la repetición con dos capas de manchas (albedo y rugosidad), añade una normal de detalle a dos
// escalas y mete suciedad, zonas de paso y esquinas oscuras. Las coordenadas salen de la posición en el mundo.
import type { MeshStandardMaterial, Texture } from "three";
import { LOCAL } from "./plano";
import { SUPERFICIES } from "./sala-constantes";
import { crearAltura, crearCanvas, normalDesdeAltura, texturaProc } from "./texturas-proc";

export type TipoSuperficie = "suelo" | "pared" | "techo";

export interface MapasSuperficie {
  mancha: Texture;
  detalle: Texture;
}

const CANALES = 4;
const MAXIMO_BYTE = 255;
const CANALES_MANCHA = 3;
const SEMILLA_ENTRE_CANALES = 17;
const DESFASE_MEDIO = 0.37;
const DESFASE_DETALLE = 0.5;
/** Escala de las vetas verticales de agua en la pared (por metro). */
const VETAS_X = 0.35;
const VETAS_Y = 0.045;

/** Datos RGBA de un canvas de altura. */
function leerCanal(altura: HTMLCanvasElement): Uint8ClampedArray {
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("superficies-sala: la altura no tiene contexto 2D");
  return ctx.getImageData(0, 0, altura.width, altura.height).data;
}

/** Estira un canal al rango completo 0..255 (el fbm normalizado se queda cerca del gris medio). */
function estirar(datos: Uint8ClampedArray): void {
  let minimo = MAXIMO_BYTE;
  let maximo = 0;
  for (let i = 0; i < datos.length; i += CANALES) {
    minimo = Math.min(minimo, datos[i]);
    maximo = Math.max(maximo, datos[i]);
  }
  const rango = Math.max(1, maximo - minimo);
  for (let i = 0; i < datos.length; i += CANALES) datos[i] = ((datos[i] - minimo) / rango) * MAXIMO_BYTE;
}

/** Mapa de manchas: tres ruidos fbm distintos, uno por canal (R albedo, G rugosidad, B vetas y suciedad). */
function fabricarMancha(): HTMLCanvasElement {
  const m = SUPERFICIES.mancha;
  const { canvas, ctx } = crearCanvas(m.lado, m.lado);
  const imagen = ctx.createImageData(m.lado, m.lado);
  for (let c = 0; c < CANALES_MANCHA; c++) {
    const origen = leerCanal(crearAltura(m.lado, m.lado, m.semilla + c * SEMILLA_ENTRE_CANALES, { escala: m.escala + c, octavas: m.octavas }));
    estirar(origen);
    for (let i = 0; i < origen.length; i += CANALES) imagen.data[i + c] = origen[i];
  }
  for (let i = CANALES - 1; i < imagen.data.length; i += CANALES) imagen.data[i] = MAXIMO_BYTE;
  ctx.putImageData(imagen, 0, 0);
  return canvas;
}

function fabricarDetalle(): HTMLCanvasElement {
  const d = SUPERFICIES.detalle;
  return normalDesdeAltura(crearAltura(d.lado, d.lado, d.semilla, { escala: d.escala, octavas: d.octavas }), d.grosor);
}

/** Mapas compartidos por todas las superficies (cacheados en texturas-proc; los libera liberarTexturasProc). */
export function crearMapasSuperficie(): MapasSuperficie {
  return {
    mancha: texturaProc("superficies-mancha", "rough", fabricarMancha),
    detalle: texturaProc("superficies-detalle", "normal", fabricarDetalle),
  };
}

/** Número GLSL: siempre con punto decimal. */
function f(valor: number): string {
  return valor.toFixed(3);
}

const DECLARACIONES = /* glsl */ `
uniform sampler2D tMancha;
uniform sampler2D tDetalle;
varying vec3 vPosMundo;
// Perturba la normal (espacio de vista) con un mapa de normales cuyas coordenadas son planas en el mundo.
vec3 perturbarDetalle(vec3 n, vec3 pos, vec2 uv, vec3 m) {
  vec3 q0 = dFdx(pos);
  vec3 q1 = dFdy(pos);
  vec2 st0 = dFdx(uv);
  vec2 st1 = dFdy(uv);
  vec3 perp1 = cross(q1, n);
  vec3 perp0 = cross(n, q0);
  vec3 t = perp1 * st0.x + perp0 * st1.x;
  vec3 b = perp1 * st0.y + perp0 * st1.y;
  float det = max(dot(t, t), dot(b, b));
  float escala = det == 0.0 ? 0.0 : inversesqrt(det);
  return normalize(t * (m.x * escala) + b * (m.y * escala) + n * m.z);
}
`;

/** Coordenadas planas sobre la superficie: suelo y techo en planta, pared en (largo, altura). */
function coordenadas(tipo: TipoSuperficie): string {
  return tipo === "pared" ? "vec2(vPosMundo.x + vPosMundo.z, vPosMundo.y)" : "vPosMundo.xz";
}

/** Albedo: manchas a dos escalas y el efecto propio de cada superficie. Deja `rug` y `extraRug` para la rugosidad. */
function codigoAlbedo(tipo: TipoSuperficie): string {
  const s = SUPERFICIES[tipo];
  const base = `
    vec2 pS = ${coordenadas(tipo)};
    vec3 mA = texture2D(tMancha, pS / ${f(SUPERFICIES.periodos.amplio)}).rgb;
    vec3 mM = texture2D(tMancha, pS.yx / ${f(SUPERFICIES.periodos.medio)} + ${f(DESFASE_MEDIO)}).rgb;
    float tono = (mA.r - 0.5) * ${f(s.albedoAmplio)} + (mM.r - 0.5) * ${f(s.albedoMedio)};
    float rug = (mA.g - 0.5) + (mM.g - 0.5) * 0.6;
    float extraRug = 0.0;
    diffuseColor.rgb *= 1.0 + tono;`;
  if (tipo === "suelo") {
    let paso = "float paso = 0.0;";
    for (let i = 0; i < SUPERFICIES.pasillos.length; i++) {
      paso += `\n    { float dp = (vPosMundo.x - ${f(SUPERFICIES.pasillos[i])}) / ${f(SUPERFICIES.radioPasillo)}; paso += exp(-dp * dp); }`;
    }
    return `${base}
    ${paso}
    paso = min(paso, 1.0) * (0.55 + 0.45 * mM.b);
    diffuseColor.rgb *= 1.0 - paso * ${f(SUPERFICIES.suelo.pasoOscuro)};
    extraRug = -paso * ${f(SUPERFICIES.suelo.pasoRugosidad)};`;
  }
  if (tipo === "pared") {
    const p = SUPERFICIES.pared;
    return `${base}
    float suciedad = (1.0 - smoothstep(0.0, ${f(p.alturaSuciedad)}, vPosMundo.y)) * ${f(p.suciedadBase)} * (0.6 + 0.8 * mM.b);
    float veta = smoothstep(0.55, 0.9, texture2D(tMancha, vec2(pS.x * ${f(VETAS_X)}, pS.y * ${f(VETAS_Y)})).b) * ${f(p.vetas)} * smoothstep(1.0, 2.9, vPosMundo.y);
    diffuseColor.rgb *= 1.0 - suciedad - veta;
    extraRug = suciedad * 0.3;`;
  }
  const t = SUPERFICIES.techo;
  return `${base}
    float aEsquina = min(${f(LOCAL.semiancho)} - abs(vPosMundo.x), min(-vPosMundo.z, vPosMundo.z + ${f(LOCAL.largo)}));
    diffuseColor.rgb *= mix(1.0 - ${f(t.esquinaOscura)}, 1.0, smoothstep(0.0, ${f(t.anchoEsquina)}, aEsquina));`;
}

/** Normal de detalle a dos escalas, apilada sobre la del material. */
function codigoNormal(): string {
  const d = SUPERFICIES.detalle;
  const [r1, r2] = d.repeticiones;
  const [k1, k2] = d.fuerzas;
  return `
    {
      vec2 uv1 = pS * ${f(r1)};
      vec2 uv2 = pS.yx * ${f(r2)} + ${f(DESFASE_DETALLE)};
      vec3 d1 = texture2D(tDetalle, uv1).xyz * 2.0 - 1.0;
      vec3 d2 = texture2D(tDetalle, uv2).xyz * 2.0 - 1.0;
      d1.xy *= ${f(k1)};
      d2.xy *= ${f(k2)};
      normal = perturbarDetalle(normal, -vViewPosition, uv1, d1);
      normal = perturbarDetalle(normal, -vViewPosition, uv2, d2);
    }`;
}

/** El AO horneado del suelo también oscurece la luz directa: así las sombras de contacto se ven con todas las luces. */
const CODIGO_AO_DIRECTO = `
    #ifdef USE_AOMAP
    reflectedLight.directDiffuse *= mix(1.0, ambientOcclusion, ${f(SUPERFICIES.aoDirecto)});
    reflectedLight.directSpecular *= mix(1.0, ambientOcclusion, ${f(SUPERFICIES.aoDirecto)});
    #endif`;

/** Añade al material el detalle de superficie. Se llama una vez por material, antes de compilar. */
export function parchearSuperficie(material: MeshStandardMaterial, tipo: TipoSuperficie, mapas: MapasSuperficie): void {
  const s = SUPERFICIES[tipo];
  material.onBeforeCompile = (shader) => {
    shader.uniforms.tMancha = { value: mapas.mancha };
    shader.uniforms.tDetalle = { value: mapas.detalle };
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vPosMundo;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvPosMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    let fragmento = shader.fragmentShader
      .replace("#include <common>", `#include <common>\n${DECLARACIONES}`)
      .replace("#include <map_fragment>", `#include <map_fragment>\n${codigoAlbedo(tipo)}`)
      .replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + rug * ${f(s.rugosidad)} + extraRug, ${f(SUPERFICIES.rugosidadMinima)}, 1.0);`,
      )
      .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>\n${codigoNormal()}`);
    if (tipo === "suelo") fragmento = fragmento.replace("#include <aomap_fragment>", `#include <aomap_fragment>\n${CODIGO_AO_DIRECTO}`);
    shader.fragmentShader = fragmento;
  };
  material.customProgramCacheKey = () => `superficie-${tipo}`;
}
