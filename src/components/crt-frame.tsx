"use client";

import { useIntro } from "./arcade/intro-context";

/** Marco fijo de la pantalla CRT: cristal casi invisible con esquinas curvas, reflejo, viñeteado y scanlines finas. Solo se ve con el portfolio (no en la sala). */
export function CrtFrame() {
  const { fase } = useIntro();

  return (
    <div
      aria-hidden="true"
      className={`crt-capa pointer-events-none fixed inset-0 z-[60] transition-opacity duration-300 contain-strict ${
        fase === "portfolio" ? "opacity-100" : "opacity-0"
      }`}
    >
      <div className="crt-hueco">
        <div className="crt-vineteado" />
        <div className="crt-curva" />
        <div className="crt-reflejo" />
        <div className="crt-scanlines" />
      </div>
    </div>
  );
}
