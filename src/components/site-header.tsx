"use client";

import { useEffect, useRef, useState } from "react";
import { PERFIL } from "@/data/portfolio";
import { LogoFicha, useGiroFicha } from "./logo-ficha";
import { bloquearScroll, irA, liberarScroll } from "./smooth-scroll";

const ENLACES = [
  { id: "perfil", texto: "Perfil" },
  { id: "proyectos", texto: "Proyectos" },
  { id: "trayectoria", texto: "Trayectoria" },
  { id: "dominio", texto: "Qué domino" },
  { id: "enlaces", texto: "Enlaces" },
];

export function SiteHeader() {
  const [activo, setActivo] = useState<string | null>(null);
  const [abierto, setAbierto] = useState(false);
  const boton = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const { ref: fichaRef, girar } = useGiroFicha();

  // Marca en el menú la sección que está en el centro de la pantalla.
  useEffect(() => {
    const obs = new IntersectionObserver(
      (entradas) => entradas.forEach((e) => e.isIntersecting && setActivo(e.target.id)),
      { rootMargin: "-45% 0px -50% 0px" },
    );
    [...ENLACES.map((e) => e.id), "contacto"].forEach((id) => {
      const el = document.getElementById(id);
      if (el) obs.observe(el);
    });
    return () => obs.disconnect();
  }, []);

  // Menú móvil: bloquea el scroll, lleva el foco al primer enlace y se cierra con Escape.
  useEffect(() => {
    if (!abierto) return;
    bloquearScroll();
    panel.current?.querySelector("a")?.focus();
    const alPulsar = (e: KeyboardEvent) => e.key === "Escape" && setAbierto(false);
    window.addEventListener("keydown", alPulsar);
    const botonMenu = boton.current;
    return () => {
      window.removeEventListener("keydown", alPulsar);
      liberarScroll();
      botonMenu?.focus();
    };
  }, [abierto]);

  return (
    <header
      // Durante la intro (html[data-intro=dentro]) es transparente y sin borde; después recupera su fondo sólido.
      className="fixed inset-x-0 top-0 z-50 border-b-4 border-shade bg-surface pt-[var(--bisel)] [html[data-intro=dentro]_&]:border-transparent [html[data-intro=dentro]_&]:bg-transparent"
    >
      <div className="mx-auto flex min-h-16 max-w-[1320px] items-center justify-between gap-4 px-5 sm:px-10">
        <a
          href="#inicio"
          aria-label={`NICO, ${PERFIL.nombre}, inicio`}
          onMouseEnter={girar}
          onFocus={girar}
          className="inline-flex items-center gap-2 rounded-md py-1 no-underline"
        >
          <span ref={fichaRef} className="inline-flex">
            <LogoFicha tamano={32} />
          </span>
          <span className="font-[family-name:var(--font-silkscreen)] text-[18px] leading-none text-[#f6ead2]">NICO</span>
        </a>

        {/* Menú de juego: el cursor de bloque marca la sección activa (parpadea) y la que se señala */}
        <nav aria-label="Principal" className="hidden items-center gap-1 md:flex">
          {ENLACES.map(({ id, texto }) => (
            <a key={id} href={`#${id}`} aria-current={activo === id ? "location" : undefined} className="menu-item whitespace-nowrap">
              <span aria-hidden="true" className="cursor-b" />
              {texto}
            </a>
          ))}
          <a href="#contacto" className="btn btn-accent btn-sm ml-3 no-underline">
            Contacto
          </a>
        </nav>

        <button
          ref={boton}
          type="button"
          aria-expanded={abierto}
          aria-controls="menu-movil"
          onClick={() => setAbierto((a) => !a)}
          className="btn btn-line btn-sm md:hidden"
        >
          <span aria-hidden="true" className="cursor-b cursor-b-on" />
          {abierto ? "Cerrar" : "Menú"}
        </button>
      </div>

      {abierto && (
        <div ref={panel} id="menu-movil" data-lenis-prevent className="fixed inset-x-0 bottom-0 top-[calc(4rem+var(--bisel))] z-50 overflow-y-auto bg-canvas px-4 pb-10 pt-6 md:hidden">
          <nav aria-label="Menú móvil">
            <ul className="grid gap-1">
              {[...ENLACES, { id: "contacto", texto: "Contacto" }].map(({ id, texto }) => (
                <li key={id}>
                  <a
                    href={`#${id}`}
                    onClick={(e) => {
                      // Primero se cierra el menú (y se libera el scroll); después se va a la sección.
                      e.preventDefault();
                      setAbierto(false);
                      setTimeout(() => irA(id), 50);
                    }}
                    className="fila-menu flex min-h-14 items-center gap-3 px-1 font-display text-[1.05rem] text-paper no-underline"
                  >
                    <span aria-hidden="true" className={`cursor-b ${activo === id ? "cursor-b-on parpadeo" : ""}`} />
                    {texto}
                  </a>
                </li>
              ))}
            </ul>
          </nav>
          <a className="btn btn-accent mt-8 w-full" href={PERFIL.cv} download>
            Descargar CV
          </a>
        </div>
      )}
    </header>
  );
}
