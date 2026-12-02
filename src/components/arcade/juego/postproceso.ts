// Postprocesado del juego: RenderPass -> efectos (bloom, AgX, viñeta, grano) -> SMAA.
// El renderer trabaja sin tone mapping y en half float: la exposición y el AgX se aplican aquí.
import { HalfFloatType, Uniform } from "three";
import type { Camera, Scene, WebGLRenderer } from "three";
import {
  BloomEffect,
  Effect,
  EffectComposer,
  EffectPass,
  NoiseEffect,
  RenderPass,
  SMAAEffect,
  ToneMappingEffect,
  ToneMappingMode,
  VignetteEffect,
} from "postprocessing";
import { EFECTOS, ES_MOVIL, EXPOSICION, POSTPROCESO } from "./constantes";
import type { PruebasMotor } from "./tipos";

/** Multiplica el color lineal por la exposición, justo antes del tone mapping. */
class ExposicionEffect extends Effect {
  constructor(exposicion: number) {
    super(
      "ExposicionEffect",
      "uniform float exposicion; void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) { outputColor = vec4(inputColor.rgb * exposicion, inputColor.a); }",
      { uniforms: new Map([["exposicion", new Uniform(exposicion)]]) },
    );
  }
}

export interface Postproceso {
  /** Nivel de efectos actual (0 = todo activo, EFECTOS.nivelMaximo = el más ligero). */
  readonly nivel: number;
  /** Dibuja un fotograma completo en el lienzo. */
  renderizar(dt: number): void;
  /** Reajusta los buffers al tamaño CSS ya aplicado con su pixelRatio. */
  ajustarTamano(ancho: number, alto: number): void;
  /** Baja un nivel de efectos; false si ya estaba en el más ligero. */
  bajarNivel(): boolean;
  /** Apaga bloom, viñeta y grano de 0 (completos) a 1 (nada): el último fotograma del zoom debe verse limpio. */
  atenuar(u: number): void;
  destruir(): void;
}

function prefiereMovimientoReducido(): boolean {
  return typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

class PostprocesoJuego implements Postproceso {
  nivel = ES_MOVIL ? EFECTOS.nivelInicialMovil : 0;

  private readonly composer: EffectComposer;
  private readonly bloom: BloomEffect;
  private readonly vineta: VignetteEffect;
  private readonly grano: NoiseEffect | null;
  private readonly sinBloom: boolean;
  private atenuacion = 0;

  constructor(renderer: WebGLRenderer, escena: Scene, camara: Camera, pruebas?: PruebasMotor) {
    this.sinBloom = pruebas?.sinBloom === true;
    if (pruebas?.nivel !== undefined) this.nivel = Math.min(EFECTOS.nivelMaximo, Math.max(0, Math.round(pruebas.nivel)));
    // Sin multimuestreo: el antialiasing lo da SMAA al final.
    this.composer = new EffectComposer(renderer, { frameBufferType: HalfFloatType, multisampling: 0 });
    this.composer.addPass(new RenderPass(escena, camara));

    this.bloom = new BloomEffect({
      mipmapBlur: true,
      luminanceThreshold: POSTPROCESO.bloom.umbral,
      luminanceSmoothing: POSTPROCESO.bloom.suavizado,
      intensity: POSTPROCESO.bloom.intensidad,
      radius: POSTPROCESO.bloom.radio,
    });
    this.vineta = new VignetteEffect({ offset: POSTPROCESO.vineta.desfase, darkness: POSTPROCESO.vineta.oscuridad });
    this.grano = prefiereMovimientoReducido() ? null : new NoiseEffect({ premultiply: true });
    if (this.grano) this.grano.blendMode.opacity.value = POSTPROCESO.grano;

    const efectos: Effect[] = [
      this.bloom,
      new ExposicionEffect(EXPOSICION),
      new ToneMappingEffect({ mode: ToneMappingMode.AGX }),
      this.vineta,
    ];
    if (this.grano) efectos.push(this.grano);
    this.composer.addPass(new EffectPass(camara, ...efectos));
    this.composer.addPass(new EffectPass(camara, new SMAAEffect()));

    this.aplicarIntensidades();
  }

  private aplicarIntensidades(): void {
    const resto = 1 - this.atenuacion;
    let factorBloom = this.nivel >= EFECTOS.nivelMaximo ? POSTPROCESO.bloom.factorReducido : 1;
    if (this.sinBloom) factorBloom = 0;
    this.bloom.intensity = POSTPROCESO.bloom.intensidad * factorBloom * resto;
    this.vineta.darkness = POSTPROCESO.vineta.oscuridad * resto;
    if (this.grano) this.grano.blendMode.opacity.value = POSTPROCESO.grano * resto;
  }

  renderizar(dt: number): void {
    this.composer.render(dt);
  }

  ajustarTamano(ancho: number, alto: number): void {
    this.composer.setSize(ancho, alto, false);
  }

  bajarNivel(): boolean {
    if (this.nivel >= EFECTOS.nivelMaximo) return false;
    this.nivel++;
    this.aplicarIntensidades();
    return true;
  }

  atenuar(u: number): void {
    if (u === this.atenuacion) return;
    this.atenuacion = u;
    this.aplicarIntensidades();
  }

  destruir(): void {
    this.composer.dispose();
  }
}

export function crearPostproceso(
  renderer: WebGLRenderer,
  escena: Scene,
  camara: Camera,
  pruebas?: PruebasMotor,
): Postproceso {
  return new PostprocesoJuego(renderer, escena, camara, pruebas);
}
