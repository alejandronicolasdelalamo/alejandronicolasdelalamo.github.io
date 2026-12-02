// Catálogo de títulos del salón (solo texto de marquesina y dibujos propios, sin arte de terceros).

export interface Titulo {
  nombre: string;
  /** Color del mueble en los laterales. */
  lateral: string;
  /** Color del mueble en el frente. */
  frente: string;
  marquesinaFondo: string;
  marquesinaTexto: string;
  /** Nombre del dibujo de pantalla (lo resuelve pantallas-salon.ts). */
  pantalla: string;
  /** true si es de monitor vertical (se pinta en columna 3:4 con bandas negras). */
  vertical: boolean;
}

export interface Pinball {
  nombre: string;
  cuerpo: string;
  acento: string;
}

/** Los 15 primeros son de vertical; los dos últimos son de carreras. El índice es la celda del atlas. */
export const TITULOS: Titulo[] = [
  { nombre: "PAC-MAN", lateral: "#c9a640", frente: "#2b2f5e", marquesinaFondo: "#2a2a6e", marquesinaTexto: "#e8c547", pantalla: "laberinto", vertical: true },
  { nombre: "SPACE INVADERS", lateral: "#26262b", frente: "#3a3a40", marquesinaFondo: "#1c1c20", marquesinaTexto: "#d8d2c4", pantalla: "invasores", vertical: true },
  { nombre: "ASTEROIDS", lateral: "#3b3f46", frente: "#2a2c31", marquesinaFondo: "#121316", marquesinaTexto: "#cfd3d8", pantalla: "vectorial", vertical: true },
  { nombre: "GALAGA", lateral: "#e9e2d0", frente: "#2e2e40", marquesinaFondo: "#20203a", marquesinaTexto: "#d9b04a", pantalla: "insectos", vertical: true },
  { nombre: "DONKEY KONG", lateral: "#2f4f8a", frente: "#a8443a", marquesinaFondo: "#a8443a", marquesinaTexto: "#efe3c8", pantalla: "vigas", vertical: true },
  { nombre: "FROGGER", lateral: "#4f7a4a", frente: "#2f3a2c", marquesinaFondo: "#2f3a2c", marquesinaTexto: "#d6e0b0", pantalla: "rana", vertical: true },
  { nombre: "PONG", lateral: "#7a5a3e", frente: "#d8cfbd", marquesinaFondo: "#d8cfbd", marquesinaTexto: "#3a2e24", pantalla: "palas", vertical: true },
  { nombre: "DEFENDER", lateral: "#2e2e33", frente: "#8a6a3a", marquesinaFondo: "#1e1e22", marquesinaTexto: "#c99a52", pantalla: "montanas", vertical: true },
  { nombre: "CENTIPEDE", lateral: "#6e5040", frente: "#3f5a3a", marquesinaFondo: "#3f2e26", marquesinaTexto: "#d9a86a", pantalla: "ciempies", vertical: true },
  { nombre: "DIG DUG", lateral: "#3e5f8a", frente: "#c4a46a", marquesinaFondo: "#2c3f5c", marquesinaTexto: "#f0e2c0", pantalla: "tierra", vertical: true },
  { nombre: "MISSILE COMMAND", lateral: "#2e3a55", frente: "#5a4a6e", marquesinaFondo: "#1f2638", marquesinaTexto: "#e0c48a", pantalla: "misiles", vertical: true },
  { nombre: "Q*BERT", lateral: "#7a4f8a", frente: "#2d2438", marquesinaFondo: "#2d2438", marquesinaTexto: "#e8a05a", pantalla: "piramide", vertical: true },
  { nombre: "JOUST", lateral: "#b89a40", frente: "#2a2520", marquesinaFondo: "#2a2520", marquesinaTexto: "#e6d6a8", pantalla: "jinetes", vertical: true },
  { nombre: "TETRIS", lateral: "#7a3a3a", frente: "#2a2030", marquesinaFondo: "#2a2030", marquesinaTexto: "#e2c9a0", pantalla: "pozo", vertical: true },
  { nombre: "STREET FIGHTER II", lateral: "#2c3e66", frente: "#9a6a3a", marquesinaFondo: "#1c2844", marquesinaTexto: "#e6cf9a", pantalla: "lucha", vertical: true },
  { nombre: "OUT RUN", lateral: "#9a3b34", frente: "#e2dccd", marquesinaFondo: "#e2dccd", marquesinaTexto: "#9a3b34", pantalla: "carreteraPalmeras", vertical: false },
  { nombre: "POLE POSITION", lateral: "#d8d2c4", frente: "#3a4a6a", marquesinaFondo: "#3a4a6a", marquesinaTexto: "#efe6d2", pantalla: "carreteraVallas", vertical: false },
];

/** Cuántos títulos (los primeros de TITULOS) son de monitor vertical. */
export const NUM_VERTICALES = 15;

/** Índices en TITULOS de los títulos que van en mesas cocktail: PAC-MAN, GALAGA, SPACE INVADERS. */
export const TITULOS_COCKTAIL: number[] = [0, 3, 1];

/** Índices en TITULOS de los juegos de las cabinas de carreras: OUT RUN, POLE POSITION. */
export const TITULOS_CARRERAS: number[] = [15, 16];

/** Pinballs con temas inventados; el cabezal se dibuja con el nombre. */
export const PINBALLS: Pinball[] = [
  { nombre: "MEDIANOCHE", cuerpo: "#2d2a4a", acento: "#c9a86a" },
  { nombre: "CAPITANA", cuerpo: "#7a3a3a", acento: "#e6d6a8" },
  { nombre: "COMETA", cuerpo: "#3e5a5a", acento: "#e8a05a" },
];
