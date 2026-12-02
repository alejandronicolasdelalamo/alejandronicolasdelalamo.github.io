"use client";

import { useEffect, useRef, useState } from "react";

interface Props {
  texto: string;
  /** Si se indica, manda sobre el observador: el texto aparece cuando pasa a true (p. ej. al encender la pantalla). */
  activo?: boolean;
  className?: string;
}

/**
 * Texto que aparece letra a letra, una sola vez, cuando entra en pantalla.
 * Las letras visibles son decorativas (aria-hidden) y el texto real va en un span solo para lectores de pantalla.
 * La animación es de steps() y está en retro.css; con reducir movimiento el texto se ve entero.
 */
export function TextoLetras({ texto, activo, className = "" }: Props) {
  const raiz = useRef<HTMLSpanElement>(null);
  const [visto, setVisto] = useState(false);

  useEffect(() => {
    if (activo !== undefined) return;
    const el = raiz.current;
    if (!el) return;
    const obs = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        setVisto(true);
        obs.disconnect();
      },
      { threshold: 0.4 },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [activo]);

  const encendido = activo ?? visto;
  const palabras = texto.split(" ");
  // Posición de la primera letra de cada palabra, para escalonar la aparición.
  const inicios: number[] = [];
  let acumulado = 0;
  for (let p = 0; p < palabras.length; p++) {
    inicios.push(acumulado);
    acumulado += palabras[p].length;
  }

  return (
    <span ref={raiz} className={`${encendido ? "letras-visto" : "letras-espera"} ${className}`}>
      <span className="sr-only">{texto}</span>
      <span aria-hidden="true">
        {palabras.map((palabra, p) => (
          <span key={p}>
            <span className="inline-block">
              {palabra.split("").map((letra, i) => (
                <span key={i} className="letra" style={{ "--i": inicios[p] + i } as React.CSSProperties}>
                  {letra}
                </span>
              ))}
            </span>
            {p < palabras.length - 1 && " "}
          </span>
        ))}
      </span>
    </span>
  );
}
