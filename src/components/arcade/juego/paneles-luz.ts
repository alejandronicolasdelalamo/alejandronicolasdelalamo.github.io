// Paneles del techo: variación fija de brillo por panel y parpadeo suave de algunos fluorescentes.
// El tiempo y la amplitud son uniformes compartidos con los pozos de luz del suelo.
import type { MeshBasicMaterial } from "three";
import { DIFUSOR, PANELES_LUZ } from "./luces-sala-constantes";

/** Uniformes comunes del parpadeo (los lee también el shader de los pozos). */
export const UNIFORMES_PARPADEO = {
  uTiempoParp: { value: 0 },
  uAmplitudParp: { value: PANELES_LUZ.amplitud as number },
};

/** Fragmento GLSL: factor de brillo (0..1) de un fluorescente; semilla <= 0 es un panel estable. */
export const GLSL_PARPADEO = /* glsl */ `
uniform float uTiempoParp;
uniform float uAmplitudParp;
float parpadeoLuz(float semilla) {
  if (semilla <= 0.0) return 1.0;
  float f = uTiempoParp * 0.7 + semilla * 13.0;
  float onda = sin(f * 3.1) * sin(f * 1.7 + 1.0);
  float caida = smoothstep(0.5, 0.95, onda);
  float temblor = 0.25 * sin(uTiempoParp * 41.0 + semilla * 7.0) * caida;
  return 1.0 - uAmplitudParp * (caida + temblor);
}
`;

/** Con reduced-motion no hay parpadeo. */
export function ajustarParpadeo(movimientoReducido: boolean): void {
  UNIFORMES_PARPADEO.uAmplitudParp.value = movimientoReducido ? 0 : PANELES_LUZ.amplitud;
}

/** Brillo fijo (1 ± variación) del panel `indice`, repartido con un hash determinista. */
export function gananciaPanel(indice: number): number {
  const s = Math.sin(indice * PANELES_LUZ.hashSeno) * PANELES_LUZ.hashFactor;
  const azar = s - Math.floor(s);
  return 1 + (azar * 2 - 1) * PANELES_LUZ.variacion;
}

/** Semilla de parpadeo del panel (0 si es estable); en los parpadeantes es siempre mayor que 0. */
export function semillaParpadeo(indice: number): number {
  const posicion = PANELES_LUZ.parpadeantes.indexOf(indice);
  return posicion < 0 ? 0 : posicion + 1;
}

/**
 * Aspecto del difusor de un fluorescente (uv del panel: u a lo largo del tubo, v a lo ancho): dos tubos más
 * brillantes con sus casquillos más oscuros, borde de la chapa y estrías finas del plástico prismático.
 */
const GLSL_DIFUSOR = /* glsl */ `
float aspectoDifusor(vec2 uv) {
  float da = (uv.y - ${DIFUSOR.posicionTubo.toFixed(2)}) / ${DIFUSOR.anchoTubo.toFixed(2)};
  float db = (uv.y - ${(1 - DIFUSOR.posicionTubo).toFixed(2)}) / ${DIFUSOR.anchoTubo.toFixed(2)};
  float casquillo = smoothstep(0.02, ${DIFUSOR.largoCasquillo.toFixed(2)}, min(uv.x, 1.0 - uv.x));
  float tubos = (exp(-da * da) + exp(-db * db)) * casquillo;
  float borde = smoothstep(0.0, 0.05, min(uv.y, 1.0 - uv.y)) * smoothstep(0.0, 0.015, min(uv.x, 1.0 - uv.x));
  float estrias = 1.0 - ${DIFUSOR.estrias.toFixed(2)} * abs(sin(uv.x * ${DIFUSOR.frecuenciaEstrias.toFixed(1)}));
  return (${DIFUSOR.base.toFixed(2)} + ${DIFUSOR.realce.toFixed(2)} * tubos) * borde * estrias;
}
`;

/** Añade al material de los paneles el parpadeo por vértice (atributo aParpadeo) y el difusor con tubos (aDifusor). */
export function parchearPanel(material: MeshBasicMaterial): void {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTiempoParp = UNIFORMES_PARPADEO.uTiempoParp;
    shader.uniforms.uAmplitudParp = UNIFORMES_PARPADEO.uAmplitudParp;
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", `#include <common>\nattribute float aParpadeo;\nattribute float aDifusor;\nvarying float vDifusor;\nvarying vec2 vUvDifusor;\n${GLSL_PARPADEO}`)
      .replace("#include <color_vertex>", "#include <color_vertex>\nvDifusor = aDifusor;\nvUvDifusor = uv;\n#ifdef USE_COLOR\nvColor *= parpadeoLuz(aParpadeo);\n#endif");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", `#include <common>\nvarying float vDifusor;\nvarying vec2 vUvDifusor;\n${GLSL_DIFUSOR}`)
      .replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= mix(1.0, aspectoDifusor(vUvDifusor), vDifusor);");
  };
  material.customProgramCacheKey = () => "panel-parpadeo-difusor";
}
