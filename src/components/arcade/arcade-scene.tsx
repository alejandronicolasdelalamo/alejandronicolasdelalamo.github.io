"use client";

import {
  motion,
  useMotionTemplate,
  useMotionValue,
  useTransform,
  type MotionValue,
} from "motion/react";
import { useEffect, useRef, useState } from "react";
import { Cabinet } from "./cabinet";
import {
  COLORES,
  CRISTAL,
  ESCALAS,
  FUENTES,
  FUGA,
  LATERAL_X_VW,
  LUZ_SUELO,
  MUEBLE_VIEWBOX,
  P_REDUCIDO,
  SUELO_Y_PCT,
  TRAMOS,
  VELO,
  easeInCubic,
  easeInOutCubic,
  tramoLocal,
} from "./timeline";

type ArcadeSceneProps = {
  progreso: MotionValue<number>;
  reduce: boolean;
};

const MARGEN_SFILL = 1.04;
const ESCALA_PUERTA_FINAL = 3.5;

// Hitos de progreso a los que se refieren los cuatro valores de ESCALAS.
const HITOS_ESCALA = [0, TRAMOS.avance[0], TRAMOS.avance[1], TRAMOS.jugar[1], TRAMOS.meterse[1]];
const RANGO_PUERTA_SE_VA = [...TRAMOS.puertaSeVa];
const RANGO_PUERTA_CRUZA = [...TRAMOS.puertaCruza];
const RANGO_TEXTO = [...TRAMOS.texto];
const RANGO_LATERALES = [0, TRAMOS.lateralesSeVan[1]];

// Geometría de las capas (en % del escenario).
const SUELO_ARRIBA_PCT = 50;
const SUELO_ALTO_PCT = 100 - SUELO_ARRIBA_PCT;
const SUELO_FIN_OPACIDAD = 0.86;

/** Posición y alto del mueble y de los laterales: mismas clases para que casen. */
const CLASES_ALTO_MUEBLE = "top-[24.4%] h-[62%] md:top-[20%] md:h-[74%]";

// ---------- Suelo en perspectiva (trapecios precalculados) ----------

const SUELO_ANCHO = 1600;
const SUELO_ALTO = 450;
const SUELO_FILAS = 9;
const SUELO_COLUMNAS = 10;
const SUELO_SEPARACION = SUELO_ANCHO / SUELO_COLUMNAS;
const SUELO_FUGA_X = SUELO_ANCHO / 2;

/** y de la fila i: crece al cuadrado para que las filas cercanas sean más altas. */
function yFila(i: number): number {
  return SUELO_ALTO * ((i * i) / (SUELO_FILAS * SUELO_FILAS));
}

/** x de una columna (medida en el borde de abajo) a la altura y: converge en la fuga. */
function xColumna(columna: number, y: number): number {
  const xAbajo = SUELO_FUGA_X + (columna - SUELO_COLUMNAS / 2) * SUELO_SEPARACION;
  return SUELO_FUGA_X + (xAbajo - SUELO_FUGA_X) * (y / SUELO_ALTO);
}

function punto(x: number, y: number): string {
  return `${x.toFixed(1)} ${y.toFixed(1)}`;
}

/** Un trapecio por baldosa clara (tablero de ajedrez), todos en un solo path. */
function trazarBaldosasClaras(): string {
  let d = "";
  for (let fila = 0; fila < SUELO_FILAS; fila++) {
    const yA = yFila(fila);
    const yB = yFila(fila + 1);
    for (let col = 0; col < SUELO_COLUMNAS; col++) {
      if ((fila + col) % 2 !== 0) continue;
      d += `M${punto(xColumna(col, yA), yA)}L${punto(xColumna(col + 1, yA), yA)}`;
      d += `L${punto(xColumna(col + 1, yB), yB)}L${punto(xColumna(col, yB), yB)}Z`;
    }
  }
  return d;
}

/** Juntas: filas horizontales y columnas que se cierran hacia el punto de fuga. */
function trazarJuntas(): string {
  let d = "";
  for (let fila = 1; fila <= SUELO_FILAS; fila++) {
    const y = yFila(fila);
    d += `M${punto(0, y)}L${punto(SUELO_ANCHO, y)}`;
  }
  for (let col = 0; col <= SUELO_COLUMNAS; col++) {
    d += `M${punto(SUELO_FUGA_X, 0)}L${punto(xColumna(col, SUELO_ALTO), SUELO_ALTO)}`;
  }
  return d;
}

const BALDOSAS_CLARAS = trazarBaldosasClaras();
const JUNTAS = trazarJuntas();

// ---------- Hooks de apoyo ----------

/** Escala de una capa a partir de sus cuatro valores de ESCALAS. */
function useEscalaCapa(p: MotionValue<number>, escalas: readonly number[]) {
  return useTransform(p, HITOS_ESCALA, [escalas[0], escalas[0], escalas[1], escalas[2], escalas[3]]);
}

/** transform-origin en el punto de fuga para una capa que ocupa [arriba, arriba+alto] % del escenario. */
function useOrigenFuga(fugaY: MotionValue<number>, arribaPct: number, altoPct: number) {
  return useTransform(fugaY, (y) => `${FUGA.x}% ${((y - arribaPct) / altoPct) * 100}%`);
}

/** Escala del mueble: avance suavizado, jugar lineal y meterse acelerando hasta sFill. */
function calcularEscalaMueble(p: number, sFill: number): number {
  const [inicio, trasAvance, trasJugar] = ESCALAS.mueble;
  if (p < TRAMOS.avance[1]) {
    return inicio + (trasAvance - inicio) * easeInOutCubic(tramoLocal(p, TRAMOS.avance));
  }
  if (p < TRAMOS.jugar[1]) {
    return trasAvance + (trasJugar - trasAvance) * tramoLocal(p, TRAMOS.jugar);
  }
  return trasJugar + (sFill - trasJugar) * easeInCubic(tramoLocal(p, TRAMOS.meterse));
}

// ---------- Capas ----------

/** Pared de sala cálida: cornisa, parte alta crema, moldura, friso de madera con paneles y rodapié. */
function Pared() {
  const paneles = [];
  for (let i = 0; i < 8; i++) {
    paneles.push(
      <rect
        key={i}
        x={60 + i * 190}
        y={340}
        width={170}
        height={150}
        fill="#5e4c3d"
        stroke={COLORES.moldura}
        strokeWidth={3}
      />,
    );
  }
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <rect width={1600} height={560} fill={COLORES.pared} />
      <rect width={1600} height={18} fill={COLORES.techo} />
      <rect y={314} width={1600} height={186} fill={COLORES.friso} />
      <rect y={300} width={1600} height={14} fill={COLORES.moldura} />
      {paneles}
      <rect y={500} width={1600} height={60} fill={COLORES.zocalo} />
    </svg>
  );
}

/** Silueta de una recreativa apagada: cuerpo, marquesina, pantalla y mandos solo con canto. */
function RecreativaApagada({ x, y, ancho }: { x: number; y: number; ancho: number }) {
  const alto = 1000 - y;
  const margen = ancho * 0.08;
  const canto = {
    fill: COLORES.muebleFrente,
    stroke: COLORES.biselHundido,
    strokeOpacity: 0.6,
    strokeWidth: 1,
    vectorEffect: "non-scaling-stroke",
  } as const;
  const yMandos = y + alto * 0.5;
  const yMandosFin = y + alto * 0.58;
  return (
    <g>
      <rect x={x} y={y} width={ancho} height={alto} {...canto} />
      <rect x={x + margen} y={y + alto * 0.03} width={ancho - 2 * margen} height={alto * 0.08} {...canto} />
      <rect x={x + margen} y={y + alto * 0.15} width={ancho - 2 * margen} height={alto * 0.28} {...canto} />
      <polygon
        points={`${x + margen},${yMandos} ${x + ancho - margen},${yMandos} ${x + ancho},${yMandosFin} ${x},${yMandosFin}`}
        {...canto}
      />
    </g>
  );
}

/** Dos recreativas de un lado; la del borde queda recortada por la pantalla. */
function LadoLateral({ derecha }: { derecha: boolean }) {
  return (
    <div className={`absolute aspect-[2/5] ${CLASES_ALTO_MUEBLE} ${derecha ? "right-0" : "left-0"}`}>
      <svg viewBox="0 0 400 1000" className={`h-full w-full ${derecha ? "-scale-x-100" : ""}`}>
        <RecreativaApagada x={-70} y={80} ancho={240} />
        <RecreativaApagada x={215} y={170} ancho={170} />
      </svg>
    </div>
  );
}

/** Marco oscuro de la puerta, en primer plano. */
function MarcoPuerta() {
  return (
    <svg viewBox="0 0 1600 900" preserveAspectRatio="none" className="absolute inset-0 h-full w-full">
      <path fillRule="evenodd" fill="#2a211c" d="M0 0H1600V900H0Z M230 60H1370V900H230Z" />
      <path d="M230 900V60H1370V900" fill="none" stroke={COLORES.moldura} strokeWidth={10} />
    </svg>
  );
}

// ---------- Escena ----------

export function ArcadeScene({ progreso, reduce }: ArcadeSceneProps) {
  // Con movimiento reducido todo se evalúa en un progreso fijo.
  const fijo = useMotionValue(P_REDUCIDO);
  const p = reduce ? fijo : progreso;

  const raizRef = useRef<HTMLDivElement>(null);
  const cajaMuebleRef = useRef<HTMLDivElement>(null);
  const [enPantalla, setEnPantalla] = useState(true);
  const sFill = useMotionValue(8);

  // will-change solo mientras la escena está visible.
  useEffect(() => {
    const raiz = raizRef.current;
    if (!raiz) return;
    const observador = new IntersectionObserver((entradas) => {
      setEnPantalla(entradas[0].isIntersecting);
    });
    observador.observe(raiz);
    return () => observador.disconnect();
  }, []);

  // sFill: escala a la que el cristal (medido a escala 1) cubre toda la ventana.
  useEffect(() => {
    const caja = cajaMuebleRef.current;
    if (!caja) return;
    const medir = () => {
      const anchoCristal = (caja.offsetWidth * CRISTAL.ancho) / MUEBLE_VIEWBOX.ancho;
      const altoCristal = (caja.offsetHeight * CRISTAL.alto) / MUEBLE_VIEWBOX.alto;
      if (anchoCristal === 0 || altoCristal === 0) return;
      const ajuste = Math.max(window.innerWidth / anchoCristal, window.innerHeight / altoCristal);
      sFill.set(ajuste * MARGEN_SFILL);
    };
    medir();
    const observador = new ResizeObserver(medir);
    observador.observe(caja);
    window.addEventListener("resize", medir);
    return () => {
      observador.disconnect();
      window.removeEventListener("resize", medir);
    };
  }, [sFill]);

  const willChange = enPantalla ? "transform" : "auto";

  // Punto de fuga: baja del 44 % al 50 % con el progreso.
  const fugaY = useTransform<number, number>(p, [0, 1], [FUGA.yInicio, FUGA.yFin]);
  const origenEscenario = useMotionTemplate`${FUGA.x}% ${fugaY}%`;
  const origenSuelo = useOrigenFuga(fugaY, SUELO_ARRIBA_PCT, SUELO_ALTO_PCT);

  const escalaPared = useEscalaCapa(p, ESCALAS.pared);
  const escalaLaterales = useEscalaCapa(p, ESCALAS.laterales);
  const escalaSuelo = useEscalaCapa(p, ESCALAS.suelo);
  const escalaMueble = useTransform<number, number>([p, sFill], ([pv, sf]) => calcularEscalaMueble(pv, sf));

  const lateralIzquierdoX = useTransform(p, RANGO_LATERALES, ["0vw", `${-LATERAL_X_VW}vw`]);
  const lateralDerechoX = useTransform(p, RANGO_LATERALES, ["0vw", `${LATERAL_X_VW}vw`]);
  const opacidadLaterales = useTransform(p, [...TRAMOS.lateralesSeVan], [1, 0]);

  const sueloY = useTransform(p, [0, SUELO_FIN_OPACIDAD], ["0%", `${SUELO_Y_PCT}%`]);
  const opacidadSuelo = useTransform(p, [SUELO_FIN_OPACIDAD - 0.12, SUELO_FIN_OPACIDAD], [1, 0]);
  const opacidadLuzSuelo = useTransform(p, [0, TRAMOS.jugar[1]], [LUZ_SUELO.inicio, LUZ_SUELO.fin]);

  const escalaPuerta = useTransform(p, RANGO_PUERTA_SE_VA, [1, ESCALA_PUERTA_FINAL]);
  const opacidadPuerta = useTransform(p, RANGO_PUERTA_SE_VA, [1, 0]);
  const opacidadVelo = useTransform(p, RANGO_PUERTA_CRUZA, [VELO.inicio, VELO.fin]);
  const opacidadTexto = useTransform(p, RANGO_TEXTO, [1, 0]);

  return (
    <div
      ref={raizRef}
      className="absolute inset-0 overflow-clip"
      style={{ backgroundColor: COLORES.pared }}
    >
      {/* Suelo: va detrás de la pared (que lo tapa hasta el zócalo) para que no queden huecos al escalar */}
      <motion.div
        className="absolute inset-x-0 bottom-0"
        style={{
          top: `${SUELO_ARRIBA_PCT}%`,
          scale: escalaSuelo,
          y: sueloY,
          opacity: opacidadSuelo,
          transformOrigin: origenSuelo,
          willChange,
        }}
      >
        <svg
          viewBox={`0 0 ${SUELO_ANCHO} ${SUELO_ALTO}`}
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full"
        >
          <defs>
            <radialGradient id="arc-luz-suelo">
              <stop offset="0" stopColor={COLORES.luzPantalla} stopOpacity="0.8" />
              <stop offset="1" stopColor={COLORES.luzPantalla} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={SUELO_ANCHO} height={SUELO_ALTO} fill={COLORES.baldosaB} />
          <path d={BALDOSAS_CLARAS} fill={COLORES.baldosaA} />
          <path d={JUNTAS} fill="none" stroke={COLORES.junta} strokeWidth={3} />
          <motion.ellipse
            cx={800}
            cy={370}
            rx={380}
            ry={90}
            fill="url(#arc-luz-suelo)"
            style={{ opacity: opacidadLuzSuelo }}
          />
        </svg>
      </motion.div>

      <motion.div
        className="absolute inset-0"
        style={{ scale: escalaPared, transformOrigin: origenEscenario, willChange }}
      >
        <Pared />
      </motion.div>

      <motion.div
        className="absolute inset-0"
        style={{
          scale: escalaLaterales,
          x: lateralIzquierdoX,
          opacity: opacidadLaterales,
          transformOrigin: origenEscenario,
          willChange,
        }}
      >
        <LadoLateral derecha={false} />
      </motion.div>
      <motion.div
        className="absolute inset-0"
        style={{
          scale: escalaLaterales,
          x: lateralDerechoX,
          opacity: opacidadLaterales,
          transformOrigin: origenEscenario,
          willChange,
        }}
      >
        <LadoLateral derecha />
      </motion.div>

      <Cabinet progreso={p} escala={escalaMueble} cajaRef={cajaMuebleRef} reduce={reduce} />

      <motion.div
        className="absolute inset-0"
        style={{
          scale: escalaPuerta,
          opacity: opacidadPuerta,
          transformOrigin: origenEscenario,
          willChange,
        }}
      >
        <MarcoPuerta />
      </motion.div>

      <motion.div className="absolute inset-0 bg-black" style={{ opacity: opacidadVelo }} />

      <motion.p
        className="absolute inset-x-0 bottom-[15%] text-center text-sm uppercase tracking-[0.2em]"
        style={{
          opacity: opacidadTexto,
          color: COLORES.crema,
          fontFamily: FUENTES.silkscreen,
        }}
      >
        Desliza para entrar
      </motion.p>
    </div>
  );
}
