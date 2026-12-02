"use client";

import { useRef } from "react";
import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";
import { ESTADOS_TRAY, TRAYECTORIA, type EstadoTray } from "@/data/portfolio";

const PASOS_PISTA = 24; // el progreso avanza a saltos, como una barra de píxeles

// Casilla cuadrada según el estado: hecha (llena), en curso (amarilla y parpadea) o por venir (hueca discontinua).
const CASILLA: Record<EstadoTray, string> = {
  hecho: "border-accent bg-accent",
  ahora: "parpadeo-corto border-highlight bg-highlight",
  luego: "border-dashed border-muted bg-surface",
};
const FECHA: Record<EstadoTray, string> = {
  hecho: "text-accent-text",
  ahora: "text-highlight",
  luego: "text-muted",
};
const FICHA_ESTADO: Record<Exclude<EstadoTray, "hecho">, string> = {
  ahora: "ficha-ocre",
  luego: "",
};

/** Pista de progreso: un camino de bloques con una casilla por etapa; el camino se rellena al hacer scroll. */
export function Timeline() {
  const ref = useRef<HTMLOListElement>(null);
  const reduce = useReducedMotion() ?? false;
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start 75%", "end 55%"] });
  // El relleno se recorta (no se estira) para que los bloques conserven su tamaño.
  const recorte = useTransform(scrollYProgress, (v) => `inset(0 0 ${100 - (Math.round(v * PASOS_PISTA) / PASOS_PISTA) * 100}% 0)`);

  return (
    <ol ref={ref} className="relative max-w-[840px]">
      <span aria-hidden="true" className="pista-camino absolute bottom-2 left-[10px] top-2 w-2 opacity-70" />
      <motion.span aria-hidden="true" className="pista-relleno absolute bottom-2 left-[10px] top-2 w-2" style={{ clipPath: reduce ? "none" : recorte }} />
      {TRAYECTORIA.map((t) => (
        <li key={t.titulo} className="relative pb-12 pl-14 last:pb-0">
          <span aria-hidden="true" className={`absolute left-0 top-1 size-7 border-4 ${CASILLA[t.estado]}`} />
          <p className={`mb-2 flex flex-wrap items-center gap-x-4 gap-y-1 font-[family-name:var(--font-silkscreen)] text-[1rem] uppercase ${FECHA[t.estado]}`}>
            {t.fecha}
            {t.estado !== "hecho" && <span className={`ficha ${FICHA_ESTADO[t.estado]}`}>{ESTADOS_TRAY[t.estado]}</span>}
          </p>
          <h3 className="font-display text-[1.05rem] leading-snug text-paper">{t.titulo}</h3>
          <p className="mt-2 text-[1.7rem] leading-tight text-accent-text">{t.lugar}</p>
          {t.texto && <p className="mt-2 max-w-[56ch] text-paper">{t.texto}</p>}
        </li>
      ))}
    </ol>
  );
}
