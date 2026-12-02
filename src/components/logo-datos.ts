// Datos de la ficha pixel art (sin código de cliente: lo usan también los iconos del servidor).
export const FICHA_FILAS = [
  ".....KKKKKK.....",
  "...KKYYYYYYKK...",
  "..KYLLYYYYYYBK..",
  ".KYLYYYYYYYYYBK.",
  ".KLYYYYYYYYYYBK.",
  "KYLYYNNYYNNYYYBK",
  "KYLYYNNNYNNYYYBK",
  "KYYYYNNNNNNYYYBK",
  "KYYYYNNYNNNYYYBK",
  "KYYYYNNYYNNYYYBK",
  "KYYYYNNYYNNYYBBK",
  ".KYYYYYYYYYYYBK.",
  ".KYYYYYYYYYYBBK.",
  "..KYYYYYYYYBBK..",
  "...KKBBBBBBKK...",
  ".....KKKKKK.....",
];

export const FICHA_COLORES: Record<string, string> = {
  K: "#3b2205",
  Y: "#f7c948",
  L: "#fff0a6",
  B: "#d18f1f",
  N: "#6b3d07",
};

export type TramoFicha = { x: number; y: number; ancho: number; color: string };

/** Agrupa los píxeles contiguos de cada fila en tramos del mismo color (un rect por tramo). */
export function tramosFicha(): TramoFicha[] {
  const tramos: TramoFicha[] = [];
  for (let y = 0; y < FICHA_FILAS.length; y++) {
    const fila = FICHA_FILAS[y];
    let x = 0;
    while (x < fila.length) {
      const letra = fila[x];
      if (letra === ".") {
        x++;
        continue;
      }
      let fin = x;
      while (fin + 1 < fila.length && fila[fin + 1] === letra) fin++;
      tramos.push({ x, y, ancho: fin - x + 1, color: FICHA_COLORES[letra] });
      x = fin + 1;
    }
  }
  return tramos;
}

