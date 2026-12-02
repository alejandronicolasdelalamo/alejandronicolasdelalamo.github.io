// Pantalla de la máquina protagonista: canvas 480x360 (dibujado en coordenadas 160x120 a triple resolución) con tres estados. Solo se repinta si cambia algo.
// También crea el cristal del CRT (abombado, con barril, scanlines y viñeta que se apagan en el estado "listo").
import { MeshPhysicalMaterial, Mesh, PlaneGeometry, type CanvasTexture, type WebGLProgramParametersWithUniforms } from "three";
import { crearTexturaSuave } from "./maquina-arte";
import { esperarFuentePixel, familiaPixel } from "./texturas";
import type { EstadoPantalla } from "./tipos";

const ANCHO = 160;
const ALTO = 120;
/** Píxeles de canvas por unidad lógica de dibujo. */
const ESCALA = 3;
const SEGUNDOS_ALTERNA = 4;
const SEGUNDOS_PARPADEO = 0.53;
/** Velocidad (1/s) a la que se apagan o se encienden las deformaciones y filtros del CRT. */
const VELOCIDAD_EFECTO = 3;
const MAX_SALTO_T = 0.1;

interface Puesto {
  ordinal: string;
  nombre: string;
  puntos: string;
  etapa: number;
  porcentaje: string;
}

const PUESTOS: readonly Puesto[] = [
  { ordinal: "1st", nombre: "NIC", puntos: "1000000", etapa: 3, porcentaje: "90%" },
  { ordinal: "2nd", nombre: "ALE", puntos: "900000", etapa: 3, porcentaje: "85%" },
  { ordinal: "3rd", nombre: "DAM", puntos: "800000", etapa: 3, porcentaje: "80%" },
  { ordinal: "4th", nombre: "KOT", puntos: "700000", etapa: 2, porcentaje: "75%" },
  { ordinal: "5th", nombre: "CAP", puntos: "600000", etapa: 2, porcentaje: "70%" },
  { ordinal: "6th", nombre: "NIC", puntos: "500000", etapa: 2, porcentaje: "65%" },
  { ordinal: "7th", nombre: "ALE", puntos: "400000", etapa: 1, porcentaje: "60%" },
  { ordinal: "8th", nombre: "DAM", puntos: "300000", etapa: 1, porcentaje: "55%" },
  { ordinal: "9th", nombre: "KOT", puntos: "200000", etapa: 1, porcentaje: "50%" },
  { ordinal: "10th", nombre: "CAP", puntos: "100000", etapa: 1, porcentaje: "45%" },
];

export class PantallaMaquina {
  readonly textura: CanvasTexture;
  private readonly ctx: CanvasRenderingContext2D;
  private estadoActual: EstadoPantalla = "atraccion";
  private claveDibujada = "";
  private forzarRepintado = true;
  private efectoActual = 1;
  private ultimoT = 0;

  constructor() {
    this.textura = crearTexturaSuave(ANCHO * ESCALA, ALTO * ESCALA, () => {});
    const ctx = (this.textura.image as HTMLCanvasElement).getContext("2d");
    if (!ctx) throw new Error("No hay contexto 2D");
    this.ctx = ctx;
    // Cuando la fuente de píxeles esté lista hay que repintar con ella
    void esperarFuentePixel().then(() => {
      this.forzarRepintado = true;
    });
    this.actualizar(0);
  }

  estado(e: EstadoPantalla): void {
    this.estadoActual = e;
  }

  /** Intensidad de los efectos de CRT: 1 en la sala y 0 cuando la pantalla está lista (coincide con el portfolio del DOM). */
  get efecto(): number {
    return this.efectoActual;
  }

  /** Llamar en cada fotograma: solo repinta cuando cambia el texto o el parpadeo. */
  actualizar(t: number): void {
    this.actualizarEfecto(t);
    const clave = this.claveDe(t);
    if (clave === this.claveDibujada && !this.forzarRepintado) return;
    this.claveDibujada = clave;
    this.forzarRepintado = false;
    this.pintar(t);
    this.textura.needsUpdate = true;
  }

  destruir(): void {
    this.textura.dispose();
  }

  private actualizarEfecto(t: number): void {
    const dt = Math.min(MAX_SALTO_T, Math.max(0, t - this.ultimoT));
    this.ultimoT = t;
    const objetivo = this.estadoActual === "listo" ? 0 : 1;
    const paso = VELOCIDAD_EFECTO * dt;
    if (this.efectoActual < objetivo) this.efectoActual = Math.min(objetivo, this.efectoActual + paso);
    else this.efectoActual = Math.max(objetivo, this.efectoActual - paso);
  }

  private parpadeoVisible(t: number): boolean {
    return Math.floor(t / SEGUNDOS_PARPADEO) % 2 === 0;
  }

  private mostrandoRanking(t: number): boolean {
    return Math.floor(t / SEGUNDOS_ALTERNA) % 2 === 0;
  }

  private claveDe(t: number): string {
    if (this.estadoActual === "listo") return "listo";
    if (this.estadoActual === "pulsaStart") return `start${this.parpadeoVisible(t)}`;
    if (this.mostrandoRanking(t)) return "ranking";
    return `moneda${this.parpadeoVisible(t)}`;
  }

  private pintar(t: number): void {
    this.ctx.setTransform(ESCALA, 0, 0, ESCALA, 0, 0);
    if (this.estadoActual === "listo") this.pintarListo();
    else if (this.estadoActual === "pulsaStart") this.pintarPulsaStart(this.parpadeoVisible(t));
    else if (this.mostrandoRanking(t)) this.pintarRanking();
    else this.pintarInsertCoin(this.parpadeoVisible(t));
  }

  private fuente(px: number): string {
    return `${px}px ${familiaPixel()}`;
  }

  private texto(txt: string, x: number, y: number, color: string, px: number, alinear: CanvasTextAlign): void {
    const ctx = this.ctx;
    ctx.font = this.fuente(px);
    ctx.textAlign = alinear;
    ctx.textBaseline = "top";
    ctx.fillStyle = color;
    ctx.fillText(txt, x, y);
  }

  /** Fondo de camuflaje con manchas fijas (generador simple para que no cambie al repintar). */
  private pintarCamuflaje(): void {
    const ctx = this.ctx;
    ctx.fillStyle = "#2d3b2a";
    ctx.fillRect(0, 0, ANCHO, ALTO);
    let semilla = 7;
    for (let i = 0; i < 36; i++) {
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      const x = semilla % ANCHO;
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      const y = semilla % ALTO;
      semilla = (semilla * 1103515245 + 12345) % 2147483648;
      const ancho = 10 + (semilla % 24);
      ctx.fillStyle = i % 4 === 0 ? "#252f23" : "#3e4d36";
      ctx.fillRect(x, y, ancho, 6 + (ancho % 9));
    }
  }

  private pintarRanking(): void {
    const ctx = this.ctx;
    this.pintarCamuflaje();
    ctx.fillStyle = "#000000";
    ctx.fillRect(0, 0, ANCHO, 9);
    this.texto("1P 0", 3, 2, "#c96b6b", 6, "left");
    this.texto("TOP 1000000", ANCHO / 2, 2, "#7fae7a", 6, "center");
    this.texto("2P 0", ANCHO - 3, 2, "#6aa0c8", 6, "right");
    this.texto("SCORE RANKING", ANCHO / 2, 12, "#f5c16c", 8, "center");

    for (let i = 0; i < PUESTOS.length; i++) {
      const puesto = PUESTOS[i];
      const y = 26 + i * 8.5;
      this.texto(puesto.ordinal, 3, y, "#ffe14d", 6, "left");
      this.texto(puesto.nombre, 30, y, i % 2 === 0 ? "#c96b6b" : "#6aa0c8", 6, "left");
      this.texto(`${puesto.puntos}pts`, 100, y, "#9fd0ff", 6, "right");
      this.texto(String(puesto.etapa), 112, y, "#f0e6ff", 6, "left");
      this.texto(puesto.porcentaje, ANCHO - 4, y, "#7fae7a", 6, "right");
    }
    this.texto("Start Stage", ANCHO - 4, ALTO - 8, "#e9d8ff", 6, "right");
  }

  private pintarFondoOscuro(): void {
    this.ctx.fillStyle = "#05060a";
    this.ctx.fillRect(0, 0, ANCHO, ALTO);
  }

  private pintarInsertCoin(visible: boolean): void {
    this.pintarFondoOscuro();
    if (visible) this.texto("INSERT COIN", ANCHO / 2, 50, "#ffe14d", 12, "center");
    this.texto("CREDIT 0", ANCHO / 2, 100, "#9fd0ff", 6, "center");
  }

  private pintarPulsaStart(visible: boolean): void {
    const ctx = this.ctx;
    this.pintarFondoOscuro();
    if (visible) this.texto("PULSA START", ANCHO / 2, 40, "#ffe14d", 14, "center");
    // Flecha hacia el botón: está justo debajo de la pantalla
    ctx.fillStyle = "#ffe14d";
    ctx.beginPath();
    ctx.moveTo(ANCHO / 2 - 8, 80);
    ctx.lineTo(ANCHO / 2 + 8, 80);
    ctx.lineTo(ANCHO / 2, 96);
    ctx.closePath();
    ctx.fill();
    ctx.fillRect(ANCHO / 2 - 3, 68, 6, 12);
  }

  private pintarListo(): void {
    this.pintarFondoOscuro();
    this.texto("PLAYER 1", ANCHO / 2, 36, "#c96b6b", 14, "center");
    this.texto("READY", ANCHO / 2, 62, "#ffe14d", 14, "center");
  }
}

const SEGMENTOS_X = 24;
const SEGMENTOS_Y = 18;
/** Rugosidad mínima admitida (más baja da Inf en el buffer HalfFloat). */
const COAT_RUGOSIDAD = 0.1;
/** Cuánto se comprimen los bordes (barril) y cuánto sobresale el centro del cristal (m). */
const BARRIL = 0.06;
const ABOMBADO = 0.01;
const LINEAS_PANTALLA = ALTO;
const CAMBIO_MINIMO_CURVATURA = 0.003;

/** Scanlines (se desvanecen cuando son más finas que ~3 píxeles) y viñeta, ambas escaladas por uEfecto. */
const GLSL_FILTRO_CRT = `
  vec2 pc = vEmissiveMapUv - 0.5;
  float fase = vEmissiveMapUv.y * ${LINEAS_PANTALLA.toFixed(1)} * 6.2831853;
  float finura = fwidth(vEmissiveMapUv.y * ${LINEAS_PANTALLA.toFixed(1)});
  float amp = 0.16 * uEfecto * (1.0 - smoothstep(0.25, 0.5, finura));
  float scan = 1.0 - amp * (0.5 + 0.5 * sin(fase));
  float vig = 1.0 - uEfecto * 0.4 * smoothstep(0.08, 0.32, dot(pc, pc));
  totalEmissiveRadiance *= scan * vig;
`;

export interface CristalCRT {
  malla: Mesh;
  geometria: PlaneGeometry;
  material: MeshPhysicalMaterial;
  /** Llamar en cada fotograma, después de pantalla.actualizar. */
  actualizar(): void;
}

/** Cristal del CRT: el juego como emisivo HDR bajo una capa de clearcoat que refleja el entorno. */
export function crearCristalCRT(pantalla: PantallaMaquina, ancho: number, alto: number, emisiva: number, rugosidad: number): CristalCRT {
  const geometria = new PlaneGeometry(ancho, alto, SEGMENTOS_X, SEGMENTOS_Y);
  const uvBase = Float32Array.from(geometria.attributes.uv.array);
  const uniforme = { value: 1 };
  const material = new MeshPhysicalMaterial({
    color: 0x000000,
    emissive: 0xffffff,
    emissiveMap: pantalla.textura,
    emissiveIntensity: emisiva,
    roughness: rugosidad,
    metalness: 0,
    clearcoat: 1,
    clearcoatRoughness: COAT_RUGOSIDAD,
    envMapIntensity: 0.6,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.uEfecto = uniforme;
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nuniform float uEfecto;")
      .replace("#include <emissivemap_fragment>", `#include <emissivemap_fragment>\n${GLSL_FILTRO_CRT}`);
  };

  /** Deforma uv (barril) y z (abombado) según la intensidad c entre 0 y 1. */
  function curvar(c: number): void {
    const k = BARRIL * c;
    const uv = geometria.attributes.uv;
    const pos = geometria.attributes.position;
    for (let i = 0; i < uv.count; i++) {
      const dx = uvBase[2 * i] - 0.5;
      const dy = uvBase[2 * i + 1] - 0.5;
      const r2 = 4 * (dx * dx + dy * dy);
      const factor = (1 + k * r2) / (1 + 2 * k);
      uv.setXY(i, 0.5 + dx * factor, 0.5 + dy * factor);
      pos.setZ(i, ABOMBADO * c * (1 - r2 / 2));
    }
    uv.needsUpdate = true;
    pos.needsUpdate = true;
    geometria.computeVertexNormals();
  }

  let curvaturaAplicada = 1;
  curvar(curvaturaAplicada);

  return {
    malla: new Mesh(geometria, material),
    geometria,
    material,
    actualizar(): void {
      const efecto = pantalla.efecto;
      uniforme.value = efecto;
      material.clearcoat = 0.15 + 0.85 * efecto;
      if (Math.abs(efecto - curvaturaAplicada) < CAMBIO_MINIMO_CURVATURA) return;
      curvaturaAplicada = efecto;
      curvar(efecto);
    },
  };
}
