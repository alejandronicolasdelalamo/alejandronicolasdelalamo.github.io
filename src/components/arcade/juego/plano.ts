// Plano del salón: dónde va cada máquina. Frente = +z local; giroY +π/2 mira a +x.
import type { Colocacion, Silueta } from "./tipos";
import { NUM_VERTICALES, TITULOS_CARRERAS, TITULOS_COCKTAIL } from "./catalogo";

/** Dimensiones del local en metros (puerta en z=0). */
export const LOCAL = { semiancho: 7, largo: 28, alto: 3 };

/** z de la trasera de la máquina protagonista. */
export const TRASERA_Z = -27.9;

const PASO = 0.8;
const MEDIA_VUELTA = Math.PI / 2;

/** Redondea a 2 decimales para evitar ruido de coma flotante. */
function redondear(v: number): number {
  return Math.round(v * 100) / 100;
}

/** Lista de n posiciones z desde `inicio`, restando PASO cada vez. */
function tramo(inicio: number, n: number): number[] {
  const zs: number[] = [];
  for (let i = 0; i < n; i++) {
    zs.push(redondear(inicio - i * PASO));
  }
  return zs;
}

/** z de las 15 máquinas de cada hilera (8 antes y 7 después del pasillo transversal). */
export const ZF: number[] = tramo(-4.4, 8).concat(tramo(-12.8, 7));

/** z de las 5 máquinas extra al fondo, solo en las hileras de pared. */
export const ZE: number[] = tramo(-20.0, 5);

/** Hileras de verticales: x, giro y z que ocupan. */
const HILERAS: { x: number; giroY: number; zs: number[] }[] = [
  { x: -6.55, giroY: MEDIA_VUELTA, zs: ZF.concat(ZE) },
  { x: -2.05, giroY: MEDIA_VUELTA, zs: ZF },
  { x: -2.95, giroY: -MEDIA_VUELTA, zs: ZF },
  { x: 2.05, giroY: -MEDIA_VUELTA, zs: ZF },
  { x: 2.95, giroY: MEDIA_VUELTA, zs: ZF },
  { x: 6.55, giroY: -MEDIA_VUELTA, zs: ZF.concat(ZE) },
];

/** Por hilera la silueta va A, A, B, A, A, B... */
function siluetaVertical(i: number): Silueta {
  return i % 3 === 2 ? "verticalB" : "verticalA";
}

/** Título de vertical: (hilera×5 + i×7) mod 15; nunca repite dos seguidos (7 no es múltiplo de 15). */
function tituloVertical(hilera: number, i: number): number {
  return (hilera * 5 + i * 7) % NUM_VERTICALES;
}

function colocarVerticales(): Colocacion[] {
  const res: Colocacion[] = [];
  for (let h = 0; h < HILERAS.length; h++) {
    const hilera = HILERAS[h];
    for (let i = 0; i < hilera.zs.length; i++) {
      res.push({
        silueta: siluetaVertical(i),
        titulo: tituloVertical(h, i),
        x: hilera.x,
        z: hilera.zs[i],
        giroY: hilera.giroY,
      });
    }
  }
  return res;
}

function colocarEntrada(): Colocacion[] {
  const res: Colocacion[] = [];
  const zsGruas = [-1.4, -2.4, -3.4];
  for (let i = 0; i < zsGruas.length; i++) {
    res.push({ silueta: "grua", titulo: -1, x: -6.3, z: zsGruas[i], giroY: MEDIA_VUELTA });
  }
  res.push({ silueta: "cocktail", titulo: TITULOS_COCKTAIL[0], x: -4.0, z: -1.8, giroY: 0 });
  res.push({ silueta: "cocktail", titulo: TITULOS_COCKTAIL[1], x: -4.0, z: -3.2, giroY: 0 });
  return res;
}

function colocarFondo(): Colocacion[] {
  const res: Colocacion[] = [];
  // Cabinas de carreras (centro z=-26,9)
  res.push({ silueta: "carreras", titulo: TITULOS_CARRERAS[0], x: -2.6, z: -26.9, giroY: 0 });
  res.push({ silueta: "carreras", titulo: TITULOS_CARRERAS[1], x: -4.0, z: -26.9, giroY: 0 });
  // Air-hockey a lo largo de z
  res.push({ silueta: "airhockey", titulo: -1, x: -5.6, z: -25.6, giroY: 0 });
  // Pinballs (centro z=-26,7)
  const xsPinball = [2.4, 3.3, 4.2];
  for (let i = 0; i < xsPinball.length; i++) {
    res.push({ silueta: "pinball", titulo: i, x: xsPinball[i], z: -26.7, giroY: 0 });
  }
  // Cocktails del rincón derecho
  res.push({ silueta: "cocktail", titulo: TITULOS_COCKTAIL[2], x: 5.8, z: -25.2, giroY: 0 });
  res.push({ silueta: "cocktail", titulo: TITULOS_COCKTAIL[0], x: 5.8, z: -26.8, giroY: 0 });
  return res;
}

/** Todas las máquinas del plano: 100 verticales + entrada (5) + fondo (8) = 113. */
export const COLOCACIONES: Colocacion[] = colocarVerticales().concat(colocarEntrada(), colocarFondo());
