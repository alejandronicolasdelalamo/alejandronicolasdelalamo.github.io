"use client";

import { type CSSProperties, type PointerEvent } from "react";
import { motion, useMotionValue, useReducedMotion, useScroll, useSpring, useTransform, type MotionValue } from "motion/react";
import { PERFIL, PROYECTOS } from "@/data/portfolio";
import { useIntro } from "./arcade/intro-context";
import { PreviewCard } from "./preview-card";
import { TextoLetras } from "./texto-letras";

const MANO = PROYECTOS.filter((p) => p.destacado).slice(0, 4);
const ABANICO = [
  { giro: -10, baja: 16 },
  { giro: -3.5, baja: 0 },
  { giro: 3.5, baja: 0 },
  { giro: 10, baja: 16 },
];
const SEPARACION = 0.74; // distancia entre cartas, medida en anchos de carta

const CARTA_FUERA = { x: 420, y: -260, rotate: 35, opacity: 0 };
const CARTA_DENTRO = { x: 0, y: 0, rotate: 0, opacity: 1 };

interface CartaProps {
  project: (typeof MANO)[number];
  index: number;
  spread: MotionValue<number>;
  cursorX: MotionValue<number>;
  cursorY: MotionValue<number>;
  reduce: boolean;
  encendida: boolean;
}

/**
 * Una carta tiene tres capas para que sus animaciones no se pisen:
 * 1) reparto inicial (llega volando y se da la vuelta), 2) abanico con el scroll y la inclinación del cursor,
 * 3) elevación al pasar el ratón.
 */
function CartaMano({ project, index, spread, cursorX, cursorY, reduce, encendida }: CartaProps) {
  const { giro, baja } = ABANICO[index];
  const x = useTransform(spread, (s) => `calc(var(--cw) * ${(index - 1.5) * SEPARACION * s})`);
  const rotate = useTransform(spread, (s) => giro * s);
  const rotateY = useTransform(cursorX, (v) => v * 16);
  const rotateX = useTransform(cursorY, (v) => v * -12);

  return (
    <motion.div
      className="absolute bottom-0 left-1/2 -ml-[calc(var(--cw)/2)] h-[calc(var(--cw)*1.4)] w-(--cw) [transform-style:preserve-3d]"
      initial={reduce ? false : CARTA_FUERA}
      animate={encendida || reduce ? CARTA_DENTRO : CARTA_FUERA}
      transition={{ type: "spring", stiffness: 60, damping: 15, delay: 0.4 + index * 0.18 }}
    >
      <motion.div
        className="relative size-full [transform-style:preserve-3d]"
        style={{ x, y: baja, rotate, rotateX, rotateY, transformOrigin: "50% 150%" }}
      >
        <motion.a
          href={`#proyecto-${project.id}`}
          className="relative block size-full [transform-style:preserve-3d]"
          whileHover={reduce ? undefined : { y: -30, z: 80, scale: 1.05 }}
          whileFocus={reduce ? undefined : { y: -30, z: 80, scale: 1.05 }}
          transition={{ type: "spring", stiffness: 300, damping: 20 }}
        >
          <PreviewCard project={project} />
        </motion.a>
      </motion.div>
    </motion.div>
  );
}

export function Hero() {
  const reduce = useReducedMotion() ?? false;

  const { encendida } = useIntro();

  // Con el scroll, el abanico se abre y el texto sube un poco más despacio.
  const { scrollY } = useScroll();
  const avance = useTransform(scrollY, (y) => Math.min(1, Math.max(0, y / (typeof window === "undefined" ? 1 : window.innerHeight))));
  const spread = useTransform(avance, [0, 1], reduce ? [1, 1] : [1, 1.7]);
  const textoY = useTransform(avance, [0, 1], reduce ? [0, 0] : [0, -70]);

  // El cursor inclina las cartas (valores de -0.5 a 0.5 suavizados con un muelle).
  const cx = useMotionValue(0);
  const cy = useMotionValue(0);
  const cursorX = useSpring(cx, { stiffness: 110, damping: 18 });
  const cursorY = useSpring(cy, { stiffness: 110, damping: 18 });

  function alMover(e: PointerEvent<HTMLElement>) {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    cx.set((e.clientX - r.left) / r.width - 0.5);
    cy.set((e.clientY - r.top) / r.height - 0.5);
  }
  function alSalir() {
    cx.set(0);
    cy.set(0);
  }

  return (
    <section
      onPointerMove={alMover}
      onPointerLeave={alSalir}
      className="flex min-h-[100svh] items-center pb-[clamp(40px,6vw,72px)] pt-28 sm:pt-16"
    >
      <div className="mx-auto grid w-full max-w-[1320px] items-center gap-14 px-5 sm:px-10 xl:grid-cols-[minmax(0,1fr)_660px]">
        <motion.div style={{ y: textoY }}>
          {/* Los nombres se encienden letra a letra cuando la pantalla de la máquina se enciende */}
          <h1
            tabIndex={-1}
            className="font-display text-[clamp(1.6rem,7.4vw,3.2rem)] leading-[1.35] text-paper outline-none [text-shadow:-3px_0_#0c0a10,3px_0_#0c0a10,0_-3px_#0c0a10,0_3px_#0c0a10,6px_6px_0_#3a2d52] xl:text-[clamp(2.4rem,3.6vw,3.6rem)]"
          >
            <TextoLetras texto="Alejandro" activo={encendida || reduce} className="block" />
            <TextoLetras texto="Nicolás" activo={encendida || reduce} className="block" />
          </h1>
          <p className="mt-8 text-[1.9rem] leading-tight text-accent-text">{PERFIL.rol}</p>
          <p className="mt-4 max-w-[46ch] text-[1.55rem] leading-snug text-paper">
            Hago apps Android con Kotlin, backends con Java y Spring Boot y webs con React y TypeScript. Estudio segundo de DAM en Ilerna.
          </p>
          <div className="mt-8 flex flex-wrap gap-x-5 gap-y-3">
            <a className="btn btn-accent" href="#proyectos">Ver proyectos</a>
            <a className="btn btn-line" href={PERFIL.cv} download>Descargar CV</a>
          </div>
        </motion.div>

        <div>
          <div
            className="relative mx-auto h-[calc(var(--cw)*1.4+80px)] w-full max-w-[660px] [perspective:1400px]"
            style={{ "--cw": "clamp(100px, 25vw, 200px)" } as CSSProperties}
            role="group"
            aria-label="Proyectos destacados"
          >
            {MANO.map((p, i) => (
              <CartaMano key={p.id} project={p} index={i} spread={spread} cursorX={cursorX} cursorY={cursorY} reduce={reduce} encendida={encendida} />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
