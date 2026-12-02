"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { SIN_INTRO } from "@/lib/ruta";
import { bloquearScroll, irArriba, liberarScroll } from "../smooth-scroll";

/** "intro": el overlay del salón recreativo está encima. "portfolio": la página ya se puede usar. */
export type FasePagina = "intro" | "portfolio";
/** Cómo se sale de la intro: pulsando START en la máquina o saltándola. */
export type ModoFin = "start" | "saltar";
export type InicioSala = "fachada" | "enMaquina";

interface IntroValor {
  fase: FasePagina;
  /** true cuando ya se ha decidido si se enseña la intro (tras hidratar). */
  listo: boolean;
  /** Pasa a true una sola vez, cuando el portfolio ya se ve (o si se llega por un enlace con hash). */
  encendida: boolean;
  /** Desde dónde arranca el motor: la fachada la primera vez, la máquina al volver a la sala. */
  inicio: InicioSala;
  /** Cierra la intro (por START o saltando): libera el scroll y lleva el foco al título. */
  terminar: (modo: ModoFin) => void;
  /** Vuelve a la sala desde el pie de página: sube al inicio y se queda delante de la máquina. */
  volverASala: () => void;
}

const IntroContexto = createContext<IntroValor | null>(null);

export function IntroProvider({ children }: { children: ReactNode }) {
  const [fase, setFase] = useState<FasePagina>(SIN_INTRO ? "portfolio" : "intro");
  const [listo, setListo] = useState(SIN_INTRO);
  const [encendida, setEncendida] = useState(SIN_INTRO);
  const [inicio, setInicio] = useState<InicioSala>("fachada");
  const enfocarTitulo = useRef(false);

  // Tras hidratar: el script del <head> ya decidió (hash o movimiento reducido) y lo dejó en data-intro.
  useEffect(() => {
    if (SIN_INTRO) return;
    const cuadro = requestAnimationFrame(() => {
      const reducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (document.documentElement.dataset.intro === "fuera" || reducido) {
        setFase("portfolio");
        setEncendida(true);
      }
      setListo(true);
    });
    return () => cancelAnimationFrame(cuadro);
  }, []);

  // Sincroniza la página con la fase: atributo del <html>, inert, scroll y foco.
  useEffect(() => {
    if (!listo) return;
    const pagina = document.getElementById("pagina");
    if (fase === "intro") {
      document.documentElement.dataset.intro = "dentro";
      pagina?.setAttribute("inert", "");
      bloquearScroll();
      return;
    }
    document.documentElement.dataset.intro = "fuera";
    pagina?.removeAttribute("inert");
    liberarScroll();
    if (enfocarTitulo.current) {
      enfocarTitulo.current = false;
      document.querySelector<HTMLElement>("#inicio h1")?.focus({ preventScroll: true });
    }
  }, [fase, listo]);

  const terminar = useCallback(() => {
    enfocarTitulo.current = true;
    setEncendida(true);
    setFase("portfolio");
  }, []);

  const volverASala = useCallback(() => {
    irArriba();
    setInicio("enMaquina");
    setFase("intro");
  }, []);

  const valor = useMemo(
    () => ({ fase, listo, encendida, inicio, terminar, volverASala }),
    [fase, listo, encendida, inicio, terminar, volverASala],
  );
  return <IntroContexto.Provider value={valor}>{children}</IntroContexto.Provider>;
}

export function useIntro(): IntroValor {
  const valor = useContext(IntroContexto);
  if (!valor) throw new Error("useIntro necesita estar dentro de IntroProvider");
  return valor;
}
