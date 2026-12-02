// Entrada del usuario: rueda, arrastre (ratón y dedo), teclado, clic y mirada libre con Pointer Lock. No conoce las fases: solo avisa.
import { MathUtils, Vector2 } from "three";
import { MIRADA_RATON, MOVIMIENTO } from "./constantes";

export interface CallbacksControles {
  /** Metros de avance pedidos (negativo = retroceder). */
  alAvanzar(metros: number): void;
  /** Paso de teclado: 1 avanza, -1 retrocede. */
  alTecla(direccion: 1 | -1): void;
  /** Clic o toque sin arrastre, en coordenadas normalizadas (-1..1, y hacia arriba). Con el puntero bloqueado es la mira central (0, 0). */
  alClic(x: number, y: number): void;
  /** Enter o Espacio. */
  alPulsarTecla(): void;
  /** El puntero se ha bloqueado o liberado (también cuando lo libera el navegador con Esc). */
  alBloqueo(bloqueado: boolean): void;
}

/** Giro acumulado con el puntero bloqueado, en radianes (guiñada positiva = a la izquierda, cabeceo positivo = arriba). */
export interface MiradaLibre {
  guinada: number;
  cabeceo: number;
}

export interface Controles {
  /** Posición del puntero en coordenadas normalizadas. */
  readonly puntero: Vector2;
  /** Hay un ratón sobre el canvas (no táctil). */
  readonly ratonDentro: boolean;
  readonly arrastrando: boolean;
  /** El puntero está bloqueado en el canvas. */
  readonly bloqueado: boolean;
  /** Giro acumulado del ratón con el puntero bloqueado. */
  readonly miradaLibre: MiradaLibre;
  /** Pide bloquear el puntero; solo si el último clic fue de ratón. */
  pedirBloqueo(): void;
  /** Libera el puntero si está bloqueado y borra el giro acumulado. */
  soltarBloqueo(): void;
  /** Activa o desactiva la mirada libre: al desactivarla se suelta el puntero y los clics ya no lo bloquean. */
  permitirBloqueo(valor: boolean): void;
  destruir(): void;
}

const TECLAS_AVANZAR = ["KeyW", "ArrowUp", "PageDown"];
const TECLAS_RETROCEDER = ["KeyS", "ArrowDown", "PageUp"];

const GUINADA_LIBRE_MAX = MathUtils.degToRad(MIRADA_RATON.guinadaLibreMaxGrados);
const CABECEO_LIBRE_MAX = MathUtils.degToRad(MIRADA_RATON.cabeceoLibreMaxGrados);

/** Los controles interactivos del DOM gestionan ellos mismos Enter y Espacio. */
function esControlInteractivo(destino: EventTarget | null): boolean {
  return destino instanceof Element && destino.closest("button, a, input, select, textarea") !== null;
}

/** Desplazamiento relativo de un evento con el salto máximo aplicado. */
function limitarSalto(pixeles: number): number {
  return MathUtils.clamp(pixeles, -MIRADA_RATON.saltoMaxPixeles, MIRADA_RATON.saltoMaxPixeles);
}

export function crearControles(canvas: HTMLCanvasElement, cb: CallbacksControles): Controles {
  const puntero = new Vector2();
  const miradaLibre: MiradaLibre = { guinada: 0, cabeceo: 0 };
  let ratonDentro = false;
  let arrastrando = false;
  let bloqueado = false;
  let permitido = true;
  let ultimoEsRaton = false;
  let idPuntero = -1;
  let ultimoY = 0;
  let inicioX = 0;
  let inicioY = 0;
  let recorridoTotal = 0;

  function actualizarPuntero(e: PointerEvent): void {
    const r = canvas.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  }

  function reiniciarMiradaLibre(): void {
    miradaLibre.guinada = 0;
    miradaLibre.cabeceo = 0;
  }

  function alRueda(e: WheelEvent): void {
    e.preventDefault();
    const unidad = e.deltaMode === 1 ? MOVIMIENTO.ruedaPixelesPorLinea : 1;
    const delta = MathUtils.clamp(e.deltaY * unidad, -MOVIMIENTO.ruedaMax, MOVIMIENTO.ruedaMax);
    cb.alAvanzar(delta * MOVIMIENTO.ruedaPorUnidad);
  }

  function alBajar(e: PointerEvent): void {
    if (e.pointerType === "mouse" && e.button !== 0) return;
    ultimoEsRaton = e.pointerType === "mouse";
    if (!bloqueado) actualizarPuntero(e);
    arrastrando = true;
    idPuntero = e.pointerId;
    ultimoY = e.clientY;
    inicioX = e.clientX;
    inicioY = e.clientY;
    recorridoTotal = 0;
    // Con el puntero bloqueado o con un puntero ya inactivo el navegador lanza InvalidStateError
    if (!bloqueado) {
      try {
        canvas.setPointerCapture(e.pointerId);
      } catch {
        /* sin captura el arrastre sigue funcionando mientras el puntero esté sobre el lienzo */
      }
    }
  }

  /** Con el puntero bloqueado: el movimiento relativo gira la mirada; con el botón pulsado, el eje vertical camina. */
  function moverBloqueado(e: PointerEvent): void {
    const dx = limitarSalto(e.movementX);
    const dy = limitarSalto(e.movementY);
    miradaLibre.guinada = MathUtils.clamp(
      miradaLibre.guinada - dx * MIRADA_RATON.sensibilidad,
      -GUINADA_LIBRE_MAX,
      GUINADA_LIBRE_MAX,
    );
    if (arrastrando && e.pointerId === idPuntero) {
      recorridoTotal += Math.hypot(dx, dy);
      if (dy !== 0) cb.alAvanzar(dy * MOVIMIENTO.ratonPorPixel);
      return;
    }
    miradaLibre.cabeceo = MathUtils.clamp(
      miradaLibre.cabeceo - dy * MIRADA_RATON.sensibilidad,
      -CABECEO_LIBRE_MAX,
      CABECEO_LIBRE_MAX,
    );
  }

  function alMover(e: PointerEvent): void {
    if (e.pointerType === "mouse") {
      ratonDentro = true;
      if (bloqueado) {
        moverBloqueado(e);
        return;
      }
      actualizarPuntero(e);
    }
    if (!arrastrando || e.pointerId !== idPuntero) return;
    const dy = e.clientY - ultimoY;
    ultimoY = e.clientY;
    recorridoTotal = Math.hypot(e.clientX - inicioX, e.clientY - inicioY);
    // Ratón: arrastrar hacia abajo avanza. Dedo: arrastrar hacia arriba avanza.
    const metros = e.pointerType === "mouse" ? dy * MOVIMIENTO.ratonPorPixel : -dy * MOVIMIENTO.dedoPorPixel;
    if (metros !== 0) cb.alAvanzar(metros);
  }

  function alSubir(e: PointerEvent): void {
    if (!arrastrando || e.pointerId !== idPuntero) return;
    arrastrando = false;
    idPuntero = -1;
    if (!bloqueado) actualizarPuntero(e);
    if (recorridoTotal >= MOVIMIENTO.umbralClic) return;
    if (bloqueado) cb.alClic(0, 0);
    else cb.alClic(puntero.x, puntero.y);
  }

  function alCancelar(e: PointerEvent): void {
    if (e.pointerId !== idPuntero) return;
    arrastrando = false;
    idPuntero = -1;
  }

  function alSalir(e: PointerEvent): void {
    if (e.pointerType === "mouse") ratonDentro = false;
  }

  function alCambiarBloqueo(): void {
    const ahora = document.pointerLockElement === canvas;
    if (ahora === bloqueado) return;
    bloqueado = ahora;
    // Al soltar, la mirada vuelve al modo por posición del cursor
    if (!ahora) reiniciarMiradaLibre();
    cb.alBloqueo(ahora);
  }

  function pedirBloqueo(): void {
    if (!permitido || !ultimoEsRaton || bloqueado) return;
    // La promesa se rechaza si el navegador lo deniega (p. ej. tras salir con Esc hace un instante)
    void Promise.resolve(canvas.requestPointerLock()).catch(() => undefined);
  }

  function permitirBloqueo(valor: boolean): void {
    permitido = valor;
    if (!valor) soltarBloqueo();
  }

  function soltarBloqueo(): void {
    reiniciarMiradaLibre();
    if (document.pointerLockElement === canvas) document.exitPointerLock();
  }

  function alTeclaBajada(e: KeyboardEvent): void {
    if (e.ctrlKey || e.altKey || e.metaKey) return;
    if (TECLAS_AVANZAR.indexOf(e.code) >= 0) {
      e.preventDefault();
      cb.alTecla(1);
    } else if (TECLAS_RETROCEDER.indexOf(e.code) >= 0) {
      e.preventDefault();
      cb.alTecla(-1);
    } else if ((e.code === "Enter" || e.code === "Space") && !esControlInteractivo(e.target)) {
      e.preventDefault();
      cb.alPulsarTecla();
    }
  }

  canvas.addEventListener("wheel", alRueda, { passive: false });
  canvas.addEventListener("pointerdown", alBajar);
  canvas.addEventListener("pointermove", alMover);
  canvas.addEventListener("pointerup", alSubir);
  canvas.addEventListener("pointercancel", alCancelar);
  canvas.addEventListener("pointerleave", alSalir);
  document.addEventListener("pointerlockchange", alCambiarBloqueo);
  window.addEventListener("keydown", alTeclaBajada);

  return {
    puntero,
    miradaLibre,
    get ratonDentro() {
      return ratonDentro;
    },
    get arrastrando() {
      return arrastrando;
    },
    get bloqueado() {
      return bloqueado;
    },
    pedirBloqueo,
    soltarBloqueo,
    permitirBloqueo,
    destruir() {
      canvas.removeEventListener("wheel", alRueda);
      canvas.removeEventListener("pointerdown", alBajar);
      canvas.removeEventListener("pointermove", alMover);
      canvas.removeEventListener("pointerup", alSubir);
      canvas.removeEventListener("pointercancel", alCancelar);
      canvas.removeEventListener("pointerleave", alSalir);
      document.removeEventListener("pointerlockchange", alCambiarBloqueo);
      window.removeEventListener("keydown", alTeclaBajada);
      if (document.pointerLockElement === canvas) document.exitPointerLock();
    },
  };
}
