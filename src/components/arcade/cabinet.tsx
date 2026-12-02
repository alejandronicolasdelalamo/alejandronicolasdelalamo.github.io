"use client";

import { motion, useTransform, type MotionValue } from "motion/react";
import type { Ref } from "react";
import { PERFIL } from "@/data/portfolio";
import {
  COLORES,
  CRISTAL,
  FUENTES,
  MUEBLE_GIRO,
  MUEBLE_VIEWBOX,
  PERSPECTIVA_MUEBLE,
  TRAMOS,
  easeInOutCubic,
} from "./timeline";

const BLANCO_HUESO = "#eeeae2";
const METAL = "#6b6d72";
const LUZ_RANURA = "#c9a86a";
const FOSFORO_APAGADO = "#0b0b0c";
const FONDO_BOTON_START = "#3a3a3d";

// Rangos de los tramos como arrays normales (useTransform no admite readonly).
const AVANCE = [...TRAMOS.avance];
const ENCENDIDO = [...TRAMOS.encendido];
const DURACION_ENCENDIDO = TRAMOS.encendido[1] - TRAMOS.encendido[0];
const SALTO = 0.002; // ancho del "escalón" en los cambios de texto

// Estilo de los dos textos del cristal.
const ESTILO_TEXTO_CRISTAL = {
  fontFamily: FUENTES.silkscreen,
  fontSize: 34,
  letterSpacing: 2,
} as const;

// Parpadeo a 1 Hz sin interpolar (steps(1)).
const CSS_PARPADEO = `
@keyframes arcade-parpadeo { 0%, 49.99% { opacity: 1; } 50%, 100% { opacity: 0; } }
.arcade-parpadeo { animation: arcade-parpadeo 1s steps(1) infinite; }
`;

type CabinetProps = {
  progreso: MotionValue<number>;
  /** Escala del mueble ya calculada por la escena (incluye el tramo de meterse). */
  escala: MotionValue<number>;
  /** Caja del mueble a escala 1: la escena la mide para calcular sFill. */
  cajaRef: Ref<HTMLDivElement>;
  reduce: boolean;
};

/** Ranura de monedas con su luz naranja. */
function Ranura({ cx }: { cx: number }) {
  return (
    <g>
      <rect x={cx - 24} y={740} width={48} height={96} rx={8} fill={COLORES.zocalo} />
      <rect x={cx - 5} y={756} width={10} height={40} rx={3} fill={COLORES.biselHundido} />
      <rect x={cx - 18} y={806} width={36} height={8} rx={2} fill={LUZ_RANURA} />
    </g>
  );
}

/** Cara frontal del mueble: marquesina, pantalla, mandos y puerta de monedas. */
function CaraFrontal({ progreso }: Pick<CabinetProps, "progreso">) {
  // Textos del cristal: INSERT COIN en "jugar", PULSA START desde "start" hasta el encendido.
  const opacidadInsert = useTransform(
    progreso,
    [TRAMOS.jugar[0], TRAMOS.jugar[0] + SALTO, TRAMOS.start[0], TRAMOS.start[0] + SALTO],
    [0, 1, 1, 0],
  );
  const opacidadPulsa = useTransform(
    progreso,
    [
      TRAMOS.start[0],
      TRAMOS.start[0] + SALTO,
      TRAMOS.encendido[0],
      TRAMOS.encendido[0] + DURACION_ENCENDIDO / 2,
    ],
    [0, 1, 1, 0],
  );
  // Botón START: se enciende en su tramo y ya no se apaga.
  const opacidadStart = useTransform(progreso, [...TRAMOS.start], [0, 1]);
  // Encendido: cristal a #0b0c14 y raya de fósforo que se abre en vertical.
  const opacidadApagado = useTransform(progreso, ENCENDIDO, [0, 1]);
  const escalaRaya = useTransform(
    progreso,
    [TRAMOS.encendido[0], TRAMOS.encendido[0] + DURACION_ENCENDIDO * 0.6],
    [0.01, 1],
  );
  const opacidadRaya = useTransform(
    progreso,
    [
      TRAMOS.encendido[0],
      TRAMOS.encendido[0] + DURACION_ENCENDIDO * 0.1,
      TRAMOS.encendido[0] + DURACION_ENCENDIDO * 0.6,
      TRAMOS.encendido[1],
    ],
    [0, 1, 1, 0],
  );

  const nombre = PERFIL.nombre.toUpperCase();
  const claseParpadeo = "arcade-parpadeo";

  return (
    <svg
      viewBox={`0 0 ${MUEBLE_VIEWBOX.ancho} ${MUEBLE_VIEWBOX.alto}`}
      className="absolute inset-0 h-full w-full"
      style={{ backfaceVisibility: "hidden" }}
    >
      <defs>
        <radialGradient id="arc-luz-marquesina" cx="50%" cy="100%" r="90%">
          <stop offset="0" stopColor={COLORES.luzMarquesina} stopOpacity="0.45" />
          <stop offset="1" stopColor={COLORES.luzMarquesina} stopOpacity="0" />
        </radialGradient>
        <radialGradient id="arc-brillo-cristal" cx="30%" cy="22%" r="75%">
          <stop offset="0" stopColor="#ffffff" stopOpacity="0.06" />
          <stop offset="1" stopColor="#ffffff" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="arc-halo-start">
          <stop offset="0" stopColor={COLORES.crema} stopOpacity="0.6" />
          <stop offset="1" stopColor={COLORES.crema} stopOpacity="0" />
        </radialGradient>
        <clipPath id="arc-recorte-cristal">
          <rect x={CRISTAL.x} y={CRISTAL.y} width={CRISTAL.ancho} height={CRISTAL.alto} rx={28} />
        </clipPath>
        <pattern id="arc-scanlines" width="4" height="4" patternUnits="userSpaceOnUse">
          <rect width="4" height="1.5" fill={COLORES.fosforo} fillOpacity="0.08" />
        </pattern>
      </defs>
      <style>{CSS_PARPADEO}</style>

      {/* Cuerpo, zócalo y perfil de cantos */}
      <rect width={600} height={1000} fill={COLORES.muebleFrente} />
      <rect y={900} width={600} height={100} fill={COLORES.biselHundido} />
      <rect width={8} height={1000} fill={COLORES.canto} />
      <rect x={592} width={8} height={1000} fill={COLORES.canto} />
      <rect width={600} height={8} fill={COLORES.canto} />

      {/* Marquesina iluminada con el nombre */}
      <rect x={60} y={40} width={480} height={110} rx={10} fill={COLORES.cromoA} stroke={COLORES.cromoB} strokeWidth={4} />
      <rect x={72} y={52} width={456} height={86} rx={4} fill={COLORES.crema} />
      <rect x={72} y={52} width={456} height={86} rx={4} fill="url(#arc-luz-marquesina)" />
      <text
        x={303}
        y={114}
        textAnchor="middle"
        textLength={420}
        lengthAdjust="spacingAndGlyphs"
        fill={COLORES.sombra}
        style={{ fontFamily: FUENTES.bungeeInline, fontSize: 44 }}
      >
        {nombre}
      </text>
      <text
        x={300}
        y={111}
        textAnchor="middle"
        textLength={420}
        lengthAdjust="spacingAndGlyphs"
        fill={COLORES.marquesinaRojo}
        style={{ fontFamily: FUENTES.bungeeInline, fontSize: 44 }}
      >
        {nombre}
      </text>

      {/* Bisel hundido */}
      <rect x={70} y={190} width={460} height={330} rx={14} fill={COLORES.biselHundido} />
      <rect x={70} y={512} width={460} height={8} rx={4} fill="#2a2a2d" />

      {/* Cristal 4:3 con su contenido */}
      <rect x={CRISTAL.x} y={CRISTAL.y} width={CRISTAL.ancho} height={CRISTAL.alto} rx={28} fill={COLORES.cristal} />
      <g clipPath="url(#arc-recorte-cristal)">
        <rect x={CRISTAL.x} y={CRISTAL.y} width={CRISTAL.ancho} height={CRISTAL.alto} fill="url(#arc-brillo-cristal)" />
        <motion.g style={{ opacity: opacidadInsert }}>
          <text
            x={300}
            y={377}
            textAnchor="middle"
            fill={COLORES.fosforo}
            className={claseParpadeo}
            style={ESTILO_TEXTO_CRISTAL}
          >
            INSERT COIN
          </text>
        </motion.g>
        <motion.g style={{ opacity: opacidadPulsa }}>
          <text x={300} y={377} textAnchor="middle" fill={COLORES.fosforo} style={ESTILO_TEXTO_CRISTAL}>
            PULSA START
          </text>
        </motion.g>
        <motion.rect
          x={CRISTAL.x}
          y={CRISTAL.y}
          width={CRISTAL.ancho}
          height={CRISTAL.alto}
          fill={FOSFORO_APAGADO}
          style={{ opacity: opacidadApagado }}
        />
        <motion.rect
          x={CRISTAL.x}
          y={CRISTAL.y}
          width={CRISTAL.ancho}
          height={CRISTAL.alto}
          fill={COLORES.fosforo}
          style={{
            scaleY: escalaRaya,
            opacity: opacidadRaya,
            transformBox: "fill-box",
            transformOrigin: "center",
          }}
        />
        <rect x={CRISTAL.x} y={CRISTAL.y} width={CRISTAL.ancho} height={CRISTAL.alto} fill="url(#arc-scanlines)" />
      </g>

      {/* Panel de mandos inclinado */}
      <polygon points="70,560 530,560 565,660 35,660" fill={COLORES.panelMandos} />
      <polygon points="85,568 515,568 545,650 55,650" fill={COLORES.laminaMandos} />
      <ellipse cx={190} cy={622} rx={26} ry={9} fill={COLORES.biselHundido} />
      <line x1={190} y1={620} x2={190} y2={582} stroke={COLORES.cromoB} strokeWidth={8} strokeLinecap="round" />
      <circle cx={190} cy={570} r={20} fill={COLORES.canto} />
      <circle cx={290} cy={612} r={17} fill={COLORES.canto} />
      <circle cx={345} cy={612} r={17} fill={BLANCO_HUESO} />
      <circle cx={400} cy={612} r={17} fill={COLORES.violeta} />
      <circle cx={470} cy={616} r={16} fill={FONDO_BOTON_START} />
      <motion.g style={{ opacity: opacidadStart }}>
        <circle cx={470} cy={616} r={36} fill="url(#arc-halo-start)" />
        <circle cx={470} cy={616} r={16} fill={COLORES.crema} />
      </motion.g>

      {/* Puerta de monedas con dos ranuras */}
      <rect x={190} y={700} width={220} height={200} rx={12} fill={METAL} stroke={COLORES.biselHundido} strokeWidth={4} />
      <Ranura cx={250} />
      <Ranura cx={350} />
    </svg>
  );
}

/** Cara lateral: bandas diagonales planas sobre el cuerpo. */
function CaraLateral() {
  return (
    <svg viewBox="0 0 360 1000" className="absolute inset-0 h-full w-full" style={{ backfaceVisibility: "hidden" }}>
      <rect width={360} height={1000} fill={COLORES.muebleLateral} />
      <polygon points="0,560 360,160 360,250 0,650" fill={COLORES.violeta} />
      <polygon points="0,680 360,280 360,370 0,770" fill={COLORES.canto} />
      <polygon points="0,800 360,400 360,430 0,830" fill={BLANCO_HUESO} />
      <rect y={900} width={360} height={100} fill={COLORES.biselHundido} />
      <rect width={360} height={8} fill={COLORES.canto} />
      <rect width={8} height={1000} fill={COLORES.canto} />
      <rect x={352} width={8} height={1000} fill={COLORES.canto} />
    </svg>
  );
}

/** Mueble de la recreativa en CSS 3D: frontal y lateral que gira durante el avance. */
export function Cabinet({ progreso, escala, cajaRef }: CabinetProps) {
  const giro = useTransform(progreso, AVANCE, [MUEBLE_GIRO.inicio, MUEBLE_GIRO.fin], {
    ease: easeInOutCubic,
  });

  // Sin will-change a propósito: así el navegador repinta nítido al escalar.
  return (
    <motion.div
      className="absolute inset-x-0 top-[24.4%] flex h-[62%] justify-center md:top-[20%] md:h-[74%]"
      style={{ scale: escala, transformOrigin: "50% 36.5%", perspective: PERSPECTIVA_MUEBLE }}
    >
      <motion.div
        ref={cajaRef}
        className="relative h-full aspect-[3/5]"
        style={{ rotateY: giro, transformStyle: "preserve-3d" }}
      >
        <CaraFrontal progreso={progreso} />
        <div
          className="absolute left-full top-0 h-full w-[60%]"
          style={{ transformOrigin: "left center", transform: "rotateY(90deg)" }}
        >
          <CaraLateral />
        </div>
      </motion.div>
    </motion.div>
  );
}
