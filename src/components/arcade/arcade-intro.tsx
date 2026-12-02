"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { animate, useMotionValue } from "motion/react";
import { useIntro } from "./intro-context";
import { ES_MOVIL } from "./juego/constantes";
import type { CrearMotor, Fase, Motor, PruebasMotor } from "./juego/tipos";
import { FUENTES, P_REDUCIDO } from "./timeline";

/**
 * Estados del overlay:
 * - sala: motor 3D en marcha; hasta el primer fotograma se ve una pantalla de carga sobria.
 * - respaldo: solo el póster SVG, con botón START en el DOM (sin WebGL, fallo del motor o ?sinwebgl).
 * - saliendo: fundido de 300 ms al saltar la intro.
 * - encendiendo / apagando: transición CRT al entrar al portfolio o al volver a la sala.
 */
type Estado = "sala" | "respaldo" | "saliendo" | "encendiendo" | "apagando" | "oculto";

const TEXTO_FASE: Record<Fase, string> = {
  fachada: "Estás en la puerta de un salón recreativo de noche. Pulsa el botón para abrir las puertas.",
  abriendo: "Las puertas se abren.",
  andando: "Caminas por el pasillo hacia la máquina del fondo. Con ratón, arrastra hacia abajo o usa la rueda; con el dedo, desliza hacia arriba; con teclado, usa las flechas. También hay un botón para avanzar hasta la máquina.",
  llegando: "Llegas a la máquina.",
  enMaquina: "Estás delante de la máquina. Pulsa START para entrar al portfolio.",
  start: "Player 1 ready.",
  dentro: "Entrando al portfolio.",
  volviendo: "Das unos pasos atrás, de vuelta al pasillo.",
};

// El póster de respaldo solo se descarga si hace falta: así no engorda el código de la intro.
const ArcadeScene = dynamic(() => import("./arcade-scene").then((m) => m.ArcadeScene), { ssr: false });

const MS_FUNDIDO_SALIR = 300;
const MS_LIMITE_CARGA = 12000; // si el motor no avisa de estar listo en este tiempo, se pasa al respaldo
const MS_PISTA_FACHADA = 4000; // cuánto se ve la pista en la fachada antes de ocultarse

const BOTON_SALTAR =
  "absolute right-4 top-4 z-20 min-h-11 rounded-md border-2 border-accent-text bg-ink/80 px-5 font-semibold text-accent-text hover:bg-accent-text hover:text-ink disabled:opacity-60";
const BOTON_MIRADA =
  "absolute left-4 top-4 z-20 min-h-11 rounded-md border-2 border-paper bg-ink/80 px-4 text-sm text-paper hover:bg-paper hover:text-ink";
const BOTON_FASE_VISIBLE =
  "absolute bottom-8 left-1/2 min-h-12 -translate-x-1/2 rounded-md border-2 border-highlight bg-ink/85 px-6 text-highlight hover:bg-highlight hover:text-ink";
// Con el 3D en marcha el botón no se ve (el clic va a la máquina), pero el teclado lo alcanza y entonces aparece.
const BOTON_FASE_OCULTO =
  "sr-only focus-visible:not-sr-only focus-visible:absolute focus-visible:bottom-8 focus-visible:left-1/2 focus-visible:min-h-12 focus-visible:-translate-x-1/2 focus-visible:rounded-md focus-visible:border-2 focus-visible:border-highlight focus-visible:bg-ink/85 focus-visible:px-6 focus-visible:text-highlight";

/** Pista de cómo avanzar. Parpadea con steps() y no se anima con movimiento reducido. */
function PistaAvance({ temporal }: { temporal: boolean }) {
  const [caducada, setCaducada] = useState(false);
  const [tactil] = useState(() => window.matchMedia("(pointer: coarse)").matches);

  // En la fachada solo se enseña unos segundos
  useEffect(() => {
    if (!temporal) return;
    const temporizador = window.setTimeout(() => setCaducada(true), MS_PISTA_FACHADA);
    return () => window.clearTimeout(temporizador);
  }, [temporal]);

  if (caducada) return null;
  return (
    <>
      <style>{`@keyframes pista-parpadeo{50%{opacity:.45}}@media (prefers-reduced-motion:no-preference){[data-pista]{animation:pista-parpadeo 1.6s steps(2,jump-none) infinite}}`}</style>
      <p
        aria-hidden="true"
        data-pista
        className="pointer-events-none absolute bottom-6 left-1/2 w-max max-w-[90vw] -translate-x-1/2 border-2 border-paper bg-ink/75 px-4 py-2 text-center font-[family-name:var(--font-silkscreen)] text-xs text-paper shadow-[3px_3px_0_#000] sm:text-sm"
      >
        {tactil ? "Desliza hacia arriba para andar" : "Arrastra hacia abajo o usa la rueda para andar"}
      </p>
    </>
  );
}

/** Invitación a mirar con el ratón (o cómo soltarlo cuando ya está bloqueado). */
function PistaMirada({ bloqueado }: { bloqueado: boolean }) {
  return (
    <p className="pointer-events-none absolute left-1/2 top-6 w-max max-w-[90vw] -translate-x-1/2 border-2 border-paper bg-ink/75 px-4 py-2 text-center font-[family-name:var(--font-silkscreen)] text-xs text-paper shadow-[3px_3px_0_#000] sm:text-sm">
      {bloqueado ? "Pulsa Esc o Q para recuperar el ratón" : "Haz clic para mirar con el ratón"}
    </p>
  );
}

/** Parámetros de prueba de la URL: ?nivel=N y ?sinbloom. */
function leerPruebas(params: URLSearchParams): PruebasMotor {
  const nivel = params.has("nivel") ? Number(params.get("nivel")) : Number.NaN;
  return {
    nivel: Number.isNaN(nivel) ? undefined : nivel,
    sinBloom: params.has("sinbloom"),
  };
}

/** Pantalla de carga mientras el motor 3D compila: mismo fondo que el renderer, sin dibujos. Los puntos aparecen por pasos y se quedan. */
function PantallaCarga({ visible }: { visible: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 flex items-center justify-center bg-[#1b1714]"
      style={{
        opacity: visible ? 1 : 0,
        visibility: visible ? "visible" : "hidden",
        transition: `opacity 400ms, visibility 0s linear ${visible ? 0 : 400}ms`,
      }}
    >
      <style>{`@keyframes carga-punto{from{opacity:0}to{opacity:1}}@media (prefers-reduced-motion:no-preference){[data-punto]{animation:carga-punto 1ms steps(1) both}[data-punto="1"]{animation-delay:.4s}[data-punto="2"]{animation-delay:.8s}[data-punto="3"]{animation-delay:1.2s}}`}</style>
      <p className="font-[family-name:var(--font-silkscreen)] text-xs text-[#ece4d4] sm:text-sm">
        Abriendo el salón
        <span data-punto="1">.</span>
        <span data-punto="2">.</span>
        <span data-punto="3">.</span>
      </p>
    </div>
  );
}

/** Comprueba que el navegador da un contexto WebGL (y lo suelta enseguida). */
function hayWebGL(): boolean {
  try {
    const lienzo = document.createElement("canvas");
    const gl = lienzo.getContext("webgl2") ?? lienzo.getContext("webgl");
    gl?.getExtension("WEBGL_lose_context")?.loseContext();
    return gl !== null;
  } catch {
    return false;
  }
}

interface TransicionProps {
  modo: "encender" | "apagar";
  /** Solo al encender: el momento en que la pantalla está en blanco y ya se puede mostrar el portfolio debajo. */
  alMitad?: () => void;
  alAcabar: () => void;
}

/** Paso de la pantalla de la máquina al portfolio (fundido de 0,7 s) y de vuelta (0,5 s). */
function TransicionCrt({ modo, alMitad, alAcabar }: TransicionProps) {
  const telon = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const elTelon = telon.current;
    if (!elTelon) return;
    let cancelado = false;

    // Fundido suave del tono de la pantalla apagada al portfolio (y al revés): sin rayas ni destellos.
    async function encender() {
      alMitad?.();
      await animate(elTelon!, { opacity: 0 }, { duration: 0.7, ease: "easeOut" });
    }

    async function apagar() {
      await animate(elTelon!, { opacity: 1 }, { duration: 0.5, ease: "easeIn" });
    }

    const secuencia = modo === "encender" ? encender() : apagar();
    secuencia.then(() => !cancelado && alAcabar());
    return () => {
      cancelado = true;
    };
  }, [modo, alMitad, alAcabar]);

  return (
    <>
      <div ref={telon} className="absolute inset-0 bg-canvas" style={{ opacity: modo === "encender" ? 1 : 0 }} />
    </>
  );
}

/**
 * Intro del salón recreativo: overlay a pantalla completa con el motor 3D (pantalla de carga mientras compila y póster SVG solo de respaldo). Sale siempre y se puede saltar desde el primer instante.
 * Debajo, el portfolio renderiza normal y queda inert mientras dura.
 */
export function ArcadeIntro() {
  const { fase, listo, inicio, terminar } = useIntro();
  const [estado, setEstado] = useState<Estado>("sala");
  const [faseMotor, setFaseMotor] = useState<Fase | null>(null);
  const [fotogramaListo, setFotogramaListo] = useState(false);
  const [faseVista, setFaseVista] = useState(fase);
  const [seHaMovido, setSeHaMovido] = useState(false);
  const [punteroBloqueado, setPunteroBloqueado] = useState(false);
  const [miradaLibre, setMiradaLibre] = useState(true);
  const contenedor = useRef<HTMLDivElement>(null);
  const botonFase = useRef<HTMLButtonElement>(null);
  const motor = useRef<Motor | null>(null);
  const temporizadorSaltar = useRef<number | null>(null);
  const pulsarPendiente = useRef(false);
  const progresoPoster = useMotionValue(P_REDUCIDO);

  // Cuando cambia la fase de la página: se oculta el overlay al salir y se prepara el apagado CRT al volver.
  if (fase !== faseVista) {
    setFaseVista(fase);
    if (fase === "portfolio" && (estado === "sala" || estado === "respaldo" || estado === "saliendo")) setEstado("oculto");
    if (fase === "intro" && estado === "oculto") {
      setEstado("apagando");
      setFaseMotor(null);
      setFotogramaListo(false);
      setSeHaMovido(false);
    }
  }

  const hayMotor = estado === "sala" || estado === "saliendo";
  const activo = estado === "sala" || estado === "respaldo";

  // Carga dinámica del motor 3D tras hidratar. Cualquier fallo lleva al respaldo SVG.
  useEffect(() => {
    const el = contenedor.current;
    if (!listo || fase !== "intro" || !hayMotor || !el) return;
    let cancelado = false;
    // Si el motor no avisa de estar listo a tiempo (carga lenta o bloqueo), se pasa al respaldo.
    const vigilante = window.setTimeout(() => {
      if (!cancelado) setEstado("respaldo");
    }, MS_LIMITE_CARGA);

    async function arrancar(destino: HTMLElement) {
      const params = new URLSearchParams(window.location.search);
      if (params.has("sinwebgl") || !hayWebGL()) throw new Error("Sin WebGL");
      const modulo = await import("./juego/motor");
      if (cancelado) return;
      const crearMotor: CrearMotor = modulo.crearMotor;
      motor.current = crearMotor(destino, {
        inicio,
        alFase: (f) => {
          setFaseMotor(f);
          if (f === "dentro") setEstado((e) => (e === "saliendo" ? e : "encendiendo"));
        },
        alMover: () => setSeHaMovido(true),
        alBloqueo: setPunteroBloqueado,
        debug: params.has("debug"),
        pruebas: leerPruebas(params),
        alError: (e) => {
          console.error("[arcade] el motor 3D se detuvo, se muestra el póster:", e);
          setEstado("respaldo");
        },
        // El motor avisa cuando ya compiló los shaders y pintó el primer fotograma: se funde el póster al 3D
        alListo: () => {
          window.clearTimeout(vigilante);
          if (!cancelado) setFotogramaListo(true);
        },
      });
      if (pulsarPendiente.current) {
        pulsarPendiente.current = false;
        motor.current.pulsar();
      }
    }

    arrancar(el).catch(() => {
      if (!cancelado) setEstado("respaldo");
    });
    return () => {
      cancelado = true;
      window.clearTimeout(vigilante);
      motor.current?.destruir();
      motor.current = null;
    };
  }, [listo, fase, hayMotor, inicio]);

  // Al desmontar se cancela el salto pendiente
  useEffect(
    () => () => {
      if (temporizadorSaltar.current !== null) window.clearTimeout(temporizadorSaltar.current);
    },
    [],
  );

  // Con START pulsado en el 3D ya no se puede saltar (en el respaldo siempre se puede); un salto en curso no se repite
  const enRespaldo = estado === "respaldo";
  const saltoBloqueado = !enRespaldo && (faseMotor === "start" || faseMotor === "dentro");
  const saltar = useCallback(() => {
    if (saltoBloqueado || temporizadorSaltar.current !== null) return;
    setEstado("saliendo");
    temporizadorSaltar.current = window.setTimeout(() => {
      temporizadorSaltar.current = null;
      terminar("saltar");
    }, MS_FUNDIDO_SALIR);
  }, [terminar, saltoBloqueado]);

  // Escape salta la intro
  useEffect(() => {
    if (!activo) return;
    const alPulsar = (e: KeyboardEvent) => {
      if (e.key === "Escape") saltar();
    };
    window.addEventListener("keydown", alPulsar);
    return () => window.removeEventListener("keydown", alPulsar);
  }, [activo, saltar]);

  // Al llegar a la máquina el botón de la fase reaparece: si el foco se había perdido, vuelve a él
  useEffect(() => {
    if (faseMotor === "enMaquina" && document.activeElement === document.body) botonFase.current?.focus();
  }, [faseMotor]);

  const alternarMiradaLibre = useCallback((valor?: boolean) => {
    setMiradaLibre((actual) => {
      const nuevo = valor ?? !actual;
      motor.current?.permitirMiradaLibre(nuevo);
      return nuevo;
    });
  }, []);

  // Q devuelve el ratón y apaga la mirada libre (Esc lo suelta el navegador pero la deja activa)
  useEffect(() => {
    const alPulsarQ = (e: KeyboardEvent) => {
      if (e.code === "KeyQ" && !e.ctrlKey && !e.altKey && !e.metaKey) alternarMiradaLibre(false);
    };
    window.addEventListener("keydown", alPulsarQ);
    return () => window.removeEventListener("keydown", alPulsarQ);
  }, [alternarMiradaLibre]);

  const alEncender = useCallback(() => terminar("start"), [terminar]);
  const alTerminarEncendido = useCallback(() => setEstado("oculto"), []);
  const alTerminarApagado = useCallback(() => setEstado("sala"), []);

  function pulsar() {
    if (estado === "respaldo") setEstado("encendiendo");
    else if (motor.current) motor.current.pulsar();
    else pulsarPendiente.current = true; // el motor aún está cargando: se pulsa en cuanto exista
  }

  const faseVisible: Fase = enRespaldo ? "enMaquina" : (faseMotor ?? inicio);
  const etiquetaBoton = faseVisible === "fachada" ? "Abrir las puertas" : faseVisible === "enMaquina" ? "Pulsar START" : null;
  const transicion = estado === "encendiendo" || estado === "apagando";
  const mostrarPista = estado === "sala" && faseMotor !== null && !seHaMovido && (faseVisible === "andando" || faseVisible === "fachada");

  return (
    <>
      <noscript>
        {/* Sin JavaScript: no hay intro y el marco de pantalla se ve desde el principio. */}
        <style>{`[data-intro-overlay]{display:none!important}.crt-capa{opacity:1!important}`}</style>
      </noscript>

      {estado !== "oculto" && (
        <div
          role="region"
          aria-label="Intro: salón recreativo"
          data-intro-overlay
          data-transicion={transicion ? "" : undefined}
          data-lenis-prevent
          className={`fixed inset-0 z-[65] overflow-hidden overscroll-none ${estado === "apagando" ? "" : "bg-ink"}`}
          style={{ opacity: estado === "saliendo" ? 0 : 1, transition: `opacity ${MS_FUNDIDO_SALIR}ms` }}
        >
          {/* Primero en el DOM: lo primero que alcanza el Tab */}
          <button type="button" onClick={saltar} disabled={estado === "saliendo" || transicion || saltoBloqueado} className={BOTON_SALTAR}>
            Saltar la intro
          </button>

          <p aria-live="polite" className="sr-only">
            {enRespaldo ? "Versión sin 3D del salón recreativo. Pulsa START para entrar al portfolio." : TEXTO_FASE[faseVisible]}
          </p>

          {hayMotor && <div ref={contenedor} aria-hidden="true" className="absolute inset-0" />}

          {hayMotor && <PantallaCarga visible={!fotogramaListo} />}

          {enRespaldo && !transicion && (
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-clip">
              <ArcadeScene progreso={progresoPoster} reduce />
            </div>
          )}

          {etiquetaBoton && !transicion && (
            <button
              ref={botonFase}
              type="button"
              onClick={pulsar}
              style={{ fontFamily: FUENTES.silkscreen }}
              className={enRespaldo ? BOTON_FASE_VISIBLE : BOTON_FASE_OCULTO}
            >
              {etiquetaBoton}
            </button>
          )}

          {/* Lectores de pantalla: alternativa sin arrastrar ni usar la rueda */}
          {faseVisible === "andando" && !enRespaldo && !transicion && (
            <button
              type="button"
              onClick={() => motor.current?.irAMaquina()}
              style={{ fontFamily: FUENTES.silkscreen }}
              className={BOTON_FASE_OCULTO}
            >
              Avanzar hasta la máquina
            </button>
          )}

          {mostrarPista && <PistaAvance key={faseVisible} temporal={faseVisible === "fachada"} />}

          {estado === "sala" && faseVisible === "andando" && !ES_MOVIL && (miradaLibre || punteroBloqueado) && <PistaMirada bloqueado={punteroBloqueado} />}

          {estado === "sala" && faseVisible === "andando" && !ES_MOVIL && !punteroBloqueado && (
            <button type="button" onClick={() => alternarMiradaLibre()} aria-pressed={miradaLibre} className={BOTON_MIRADA}>
              {miradaLibre ? "Quitar mirada libre" : "Activar mirada libre"}
            </button>
          )}

          {estado === "encendiendo" && <TransicionCrt modo="encender" alMitad={alEncender} alAcabar={alTerminarEncendido} />}
          {estado === "apagando" && <TransicionCrt modo="apagar" alAcabar={alTerminarApagado} />}
        </div>
      )}
    </>
  );
}

/** Botón del pie de página para volver a la sala. Con movimiento reducido no hay juego: se oculta con CSS para no desajustar la hidratación. */
export function VolverASala() {
  const { volverASala } = useIntro();
  return (
    <button type="button" onClick={volverASala} className="text-accent-text underline-offset-4 hover:underline motion-reduce:hidden">
      Volver a la sala
    </button>
  );
}
