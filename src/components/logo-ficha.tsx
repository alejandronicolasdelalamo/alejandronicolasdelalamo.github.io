"use client";

import { useRef } from "react";

/** La ficha de Nico: pixel art 16x16. Cada letra es un color; el punto es transparente. */
import { tramosFicha } from "./logo-datos";

/** Ficha dibujada como SVG de rejilla 16x16, con bordes nítidos. */
export function LogoFicha({ tamano = 32, className }: { tamano?: number; className?: string }) {
  const tramos = tramosFicha();
  const rects = [];
  for (let i = 0; i < tramos.length; i++) {
    const t = tramos[i];
    rects.push(<rect key={i} x={t.x} y={t.y} width={t.ancho} height={1} fill={t.color} />);
  }
  return (
    <svg
      viewBox="0 0 16 16"
      width={tamano}
      height={tamano}
      shapeRendering="crispEdges"
      aria-hidden="true"
      className={className}
    >
      {rects}
    </svg>
  );
}

/** Ficha que gira sobre sí misma (scaleX 1 -> 0 -> 1, 400 ms, a saltos) cuando se llama a `girar`. */
export function useGiroFicha() {
  const ref = useRef<HTMLSpanElement>(null);

  function girar() {
    const el = ref.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    el.animate(
      [{ transform: "scaleX(1)" }, { transform: "scaleX(0)" }, { transform: "scaleX(1)" }],
      { duration: 400, easing: "steps(4)" },
    );
  }

  return { ref, girar };
}
