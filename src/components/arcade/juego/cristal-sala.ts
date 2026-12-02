// Cristal de la fachada y las puertas: material sin transmisión con reflejo del entorno, canto verdoso,
// huellas y suciedad en la rugosidad, ligera ondulación, y las juntas y tornillería de los marcos.
import { Color, CylinderGeometry, DoubleSide, MeshPhysicalMaterial, Vector2 } from "three";
import type { BufferGeometry } from "three";
import { caja, colorear, tono } from "./sala-decor";
import { COLORES, CRISTAL, CRISTAL_DETALLE } from "./sala-constantes";
import { aplicarRayones, crearAltura, crearCanvas, generadorAleatorio, normalDesdeAltura, texturaProc } from "./texturas-proc";

const MAXIMO_BYTE = 255;
const ESCALA_ONDULACION = 3;
const OCTAVAS_ONDULACION = 2;
const LADO_ONDULACION = 256;
const FUERZA_ONDULACION = 0.6;
/** Radios (px) de las manchas anchas y de las huellas. */
const RADIO_MANCHA_MIN = 20;
const RADIO_MANCHA_VAR = 70;
const RADIO_HUELLA_X = 9;
const RADIO_HUELLA_Y = 12;
const SURCOS_HUELLA = 4;
const CHORRETONES = 14;
const SEGMENTOS_TORNILLO = 6;
const RADIO_TORNILLO = 0.009;
const FONDO_TORNILLO = 0.012;
const SEPARACION_TORNILLOS = 0.6;

/** Valor de un canal (0..1) a 0..255 como texto para rgb(). */
function byte(valor: number): number {
  return Math.round(Math.min(1, Math.max(0, valor)) * MAXIMO_BYTE);
}

/** Banda de canto en el canal rojo: se suma con "lighter" para no tocar los otros canales. */
function pintarCanto(ctx: CanvasRenderingContext2D, lado: number): void {
  const g = Math.max(2, CRISTAL_DETALLE.borde * lado);
  // Cada banda: gradiente (x0, y0, x1, y1) y rectángulo (x, y, ancho, alto) que cubre.
  const bandas = [
    { grad: [0, 0, 0, g], rect: [0, 0, lado, g] },
    { grad: [0, lado, 0, lado - g], rect: [0, lado - g, lado, g] },
    { grad: [0, 0, g, 0], rect: [0, 0, g, lado] },
    { grad: [lado, 0, lado - g, 0], rect: [lado - g, 0, g, lado] },
  ];
  ctx.save();
  ctx.globalCompositeOperation = "lighter";
  for (let i = 0; i < bandas.length; i++) {
    const [x0, y0, x1, y1] = bandas[i].grad;
    const degradado = ctx.createLinearGradient(x0, y0, x1, y1);
    degradado.addColorStop(0, "rgba(255,0,0,1)");
    degradado.addColorStop(1, "rgba(255,0,0,0)");
    ctx.fillStyle = degradado;
    const [x, y, w, h] = bandas[i].rect;
    ctx.fillRect(x, y, w, h);
  }
  ctx.restore();
}

/** Mancha ancha y suave de mugre (sube la rugosidad y la opacidad). */
function pintarMancha(ctx: CanvasRenderingContext2D, x: number, y: number, radio: number, intensidad: number): void {
  const g = ctx.createRadialGradient(x, y, 0, x, y, radio);
  const c = CRISTAL_DETALLE;
  g.addColorStop(0, `rgba(0,${byte(c.rugosidadSucia)},${byte(intensidad)},${(0.25 + intensidad * 0.35).toFixed(2)})`);
  g.addColorStop(1, `rgba(0,${byte(c.rugosidadSucia)},${byte(intensidad)},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x - radio, y - radio, radio * 2, radio * 2);
}

/** Huella de un dedo: óvalo con surcos concéntricos, algo más rugoso que el cristal limpio. */
function pintarHuella(ctx: CanvasRenderingContext2D, x: number, y: number, giro: number): void {
  const c = CRISTAL_DETALLE;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(giro);
  ctx.strokeStyle = `rgba(0,${byte(c.rugosidadSucia)},${byte(0.55)},0.55)`;
  ctx.lineWidth = 1.2;
  for (let k = 1; k <= SURCOS_HUELLA; k++) {
    ctx.beginPath();
    ctx.ellipse(0, 0, (RADIO_HUELLA_X * k) / SURCOS_HUELLA, (RADIO_HUELLA_Y * k) / SURCOS_HUELLA, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

/** Chorretón vertical de agua sucia que baja desde arriba. */
function pintarChorreton(ctx: CanvasRenderingContext2D, x: number, largo: number, lado: number): void {
  const c = CRISTAL_DETALLE;
  const g = ctx.createLinearGradient(x, 0, x, largo);
  g.addColorStop(0, `rgba(0,${byte(c.rugosidadSucia)},${byte(0.5)},0.3)`);
  g.addColorStop(1, `rgba(0,${byte(c.rugosidadSucia)},${byte(0.5)},0)`);
  ctx.fillStyle = g;
  ctx.fillRect(x, 0, Math.max(1, lado * 0.004), largo);
}

/**
 * Mapa de datos del cristal en un solo canvas: R = canto verdoso, G = rugosidad, B = mugre (opacidad).
 * La hoja entera usa el UV 0..1, así que el canto queda en el perímetro de cada vidrio.
 */
function fabricarDatosCristal(): HTMLCanvasElement {
  const c = CRISTAL_DETALLE;
  const lado = c.mapa;
  const { canvas, ctx } = crearCanvas(lado, lado);
  const azar = generadorAleatorio(c.semilla);
  ctx.fillStyle = `rgb(0,${byte(c.rugosidadLimpia)},0)`;
  ctx.fillRect(0, 0, lado, lado);
  for (let i = 0; i < c.manchas; i++) {
    pintarMancha(ctx, azar() * lado, azar() * lado, RADIO_MANCHA_MIN + azar() * RADIO_MANCHA_VAR, 0.3 + azar() * 0.5);
  }
  for (let i = 0; i < CHORRETONES; i++) pintarChorreton(ctx, azar() * lado, lado * (0.2 + azar() * 0.6), lado);
  const [desde, hasta] = c.alturaMano;
  for (let i = 0; i < c.huellas; i++) {
    pintarHuella(ctx, azar() * lado, lado * (desde + azar() * (hasta - desde)), (azar() - 0.5) * 1.4);
  }
  aplicarRayones(ctx, lado, lado, c.semilla + 1, 24, `rgb(0,${byte(c.rugosidadSucia)},${byte(0.4)})`);
  pintarCanto(ctx, lado);
  return canvas;
}

function fabricarOndulacion(): HTMLCanvasElement {
  const altura = crearAltura(LADO_ONDULACION, LADO_ONDULACION, CRISTAL_DETALLE.semilla + 2, { escala: ESCALA_ONDULACION, octavas: OCTAVAS_ONDULACION });
  return normalDesdeAltura(altura, FUERZA_ONDULACION);
}

const ESCALA_FRESNEL = CRISTAL.exponenteFresnel.toFixed(1);

/** Cristal sin transmisión: opacidad por fresnel, canto verdoso y mugre desde el mapa de datos. */
export function crearCristal(): MeshPhysicalMaterial {
  const datos = texturaProc("cristal-datos", "rough", fabricarDatosCristal);
  const ondulacion = texturaProc("cristal-ondulacion", "normal", fabricarOndulacion);
  const material = new MeshPhysicalMaterial({
    color: COLORES.cristal,
    transparent: true,
    opacity: CRISTAL.opacidadFrente,
    roughness: 1,
    roughnessMap: datos,
    normalMap: ondulacion,
    normalScale: new Vector2(CRISTAL_DETALLE.ondulacion, CRISTAL_DETALLE.ondulacion),
    metalness: 0,
    specularIntensity: CRISTAL.especular,
    ior: CRISTAL.ior,
    depthWrite: false,
    side: DoubleSide,
  });
  const canto = new Color(CRISTAL_DETALLE.colorBorde);
  material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <map_fragment>",
        `#include <map_fragment>
        vec3 datosCristal = texture2D(roughnessMap, vRoughnessMapUv).rgb;
        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(${canto.r.toFixed(3)}, ${canto.g.toFixed(3)}, ${canto.b.toFixed(3)}), datosCristal.r);`,
      )
      // `normal` ya viene girada hacia la cámara en los dos lados del cristal.
      .replace(
        "#include <opaque_fragment>",
        `float fresnelCristal = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), ${ESCALA_FRESNEL});
        float opacidadCristal = mix(${CRISTAL.opacidadFrente.toFixed(2)}, ${CRISTAL.opacidadRasante.toFixed(2)}, fresnelCristal) + datosCristal.b * ${CRISTAL_DETALLE.opacidadSucia.toFixed(2)};
        diffuseColor.a = clamp(mix(opacidadCristal, 0.9, datosCristal.r), 0.0, 1.0);
        #include <opaque_fragment>`,
      );
  };
  material.customProgramCacheKey = () => "cristal-sala-v2";
  return material;
}

/**
 * Juntas de goma alrededor del hueco de cristal de una hoja (centro de la hoja en el origen).
 * El hueco va del larguero inferior (2 secciones de marco) al superior (1 sección).
 */
export function juntasHoja(ancho: number, alto: number, seccion: number): BufferGeometry[] {
  const j = CRISTAL_DETALLE.junta;
  const xMax = ancho / 2 - seccion;
  const yBajo = -alto / 2 + seccion * 2;
  const yAlto = alto / 2 - seccion;
  const altoHueco = yAlto - yBajo;
  return [
    caja(xMax * 2, j.grosor, j.fondo, 0, yAlto - j.grosor, 0, j.color),
    caja(xMax * 2, j.grosor, j.fondo, 0, yBajo, 0, j.color),
    caja(j.grosor, altoHueco - j.grosor * 2, j.fondo, -xMax + j.grosor / 2, yBajo + j.grosor, 0, j.color),
    caja(j.grosor, altoHueco - j.grosor * 2, j.fondo, xMax - j.grosor / 2, yBajo + j.grosor, 0, j.color),
  ];
}

/** Junta de goma sobre el larguero inferior y bajo el superior de un escaparate. */
export function juntasEscaparate(ancho: number, xCentro: number, yBajo: number, yAlto: number): BufferGeometry[] {
  const j = CRISTAL_DETALLE.junta;
  const grosorMarco = 0.03;
  return [
    caja(ancho, j.grosor, j.fondo, xCentro, yBajo + grosorMarco, 0, j.color),
    caja(ancho, j.grosor, j.fondo, xCentro, yAlto - grosorMarco - j.grosor, 0, j.color),
  ];
}

/** Tornillos de cabeza redonda en fila sobre el larguero de un escaparate (caras +z y -z). */
export function tornillosEscaparate(ancho: number, xCentro: number, y: number, fondoMarco: number): BufferGeometry[] {
  const res: BufferGeometry[] = [];
  const cantidad = Math.max(1, Math.floor(ancho / SEPARACION_TORNILLOS));
  const color = tono(COLORES.aluminio, 0.6);
  for (let i = 0; i < cantidad; i++) {
    const x = xCentro - ancho / 2 + ((i + 0.5) * ancho) / cantidad;
    for (let lado = -1; lado <= 1; lado += 2) {
      const g = new CylinderGeometry(RADIO_TORNILLO, RADIO_TORNILLO, FONDO_TORNILLO, SEGMENTOS_TORNILLO).rotateX(Math.PI / 2);
      res.push(colorear(g.translate(x, y, lado * (fondoMarco / 2 + FONDO_TORNILLO / 2 - 0.001)), color));
    }
  }
  return res;
}
