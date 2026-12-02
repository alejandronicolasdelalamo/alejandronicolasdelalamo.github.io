"use client";

import { useState } from "react";
import { PERFIL } from "@/data/portfolio";
import { Badge } from "./badge";
import { TextoLetras } from "./texto-letras";

// El relleno superior de la sección; la acreditación sube esa misma distancia para colgar justo del borde de "Enlaces".
const RELLENO_ARRIBA = "pt-[clamp(72px,min(10vw,10svh),128px)] max-lg:pt-[clamp(72px,10vw,128px)]";
const SUBIR_AL_BORDE = "-mt-[clamp(72px,min(10vw,10svh),128px)] max-lg:-mt-[clamp(72px,10vw,128px)]";

export function Contact() {
  const [aviso, setAviso] = useState("");

  async function copiar() {
    let mensaje = "Correo copiado";
    try {
      await navigator.clipboard.writeText(PERFIL.email);
    } catch {
      mensaje = "No se pudo copiar. Selecciónalo y cópialo a mano.";
    }
    setAviso(mensaje);
    setTimeout(() => setAviso(""), 2400);
  }

  return (
    <section id="contacto" aria-labelledby="t-contacto" className={`fondo-final pb-[clamp(72px,10vw,128px)] text-paper lg:pb-[clamp(36px,5svh,96px)] ${RELLENO_ARRIBA}`}>
      <div className="mx-auto grid max-w-[1320px] items-start gap-x-16 gap-y-12 px-5 sm:px-10 lg:grid-cols-[minmax(0,1fr)_380px]">
        <div className={`lg:order-2 ${SUBIR_AL_BORDE}`}>
          <Badge />
        </div>

        {/* Pantalla final: un marco de píxel con el mensaje, el correo y los botones */}
        <div className="px-marco p-6 sm:p-8 lg:order-1">
          <h2 id="t-contacto" className="max-w-[26ch] font-display text-[clamp(1rem,2.9vw,1.7rem)] leading-[1.7] text-paper">
            <TextoLetras texto="Si tienes una vacante o una duda sobre mis proyectos, escríbeme." />
          </h2>
          <a
            href={`mailto:${PERFIL.email}`}
            className="mt-8 flex max-w-full items-center gap-3 text-[clamp(1.4rem,5.6vw,2.2rem)] leading-tight text-accent-text underline decoration-4 underline-offset-[6px] [overflow-wrap:anywhere] hover:text-paper"
          >
            <span aria-hidden="true" className="cursor-b cursor-b-on parpadeo no-underline" />
            {PERFIL.email}
          </a>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3">
            <button type="button" className="btn btn-ink" onClick={copiar}>
              Copiar correo
            </button>
            <a className="btn btn-paper" href={PERFIL.cv} download>
              Descargar CV
            </a>
          </div>
        </div>
      </div>
      <p
        role="status"
        aria-live="polite"
        className={`px-marco fixed bottom-10 left-1/2 z-[90] max-w-[90vw] -translate-x-1/2 px-[18px] py-3 text-paper ${aviso ? "opacity-100" : "pointer-events-none opacity-0"}`}
      >
        {aviso}
      </p>
    </section>
  );
}
