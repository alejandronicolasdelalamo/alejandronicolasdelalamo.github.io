// Atlas de pantallas del salón: 17 dibujos de juego propios (canvas 2D, animados) más «INSERT COIN»,
// el campo del pinball y una celda apagada. Una sola textura sirve a todas las máquinas.
import { CanvasTexture, LinearFilter, SRGBColorSpace } from "three";
import { TITULOS } from "./catalogo";

export const COLUMNAS_PANTALLAS = 4;
export const FILAS_PANTALLAS = 5;
export const ANCHO_CELDA = 256;
export const ALTO_CELDA = 192;
/** Celdas especiales detrás de los 17 títulos. */
export const CELDA_ATRACCION = 17;
export const CELDA_CAMPO_PINBALL = 18;
export const CELDA_APAGADA = 19;
/** Tamaño del atlas en escritorio (en móvil se pinta a la mitad). */
export const LADO_ATLAS = 1024;

/** Un dibujo recibe el contexto ya recortado a su zona, el tamaño de la zona y el tiempo en segundos. */
type Dibujo = (c: CanvasRenderingContext2D, w: number, h: number, t: number) => void;

export interface AtlasPantallas {
  textura: CanvasTexture;
  /** Repinta el atlas si toca por su frecuencia (10 fps escritorio, 6 móvil). */
  actualizar(t: number): void;
  destruir(): void;
}

const TAU = Math.PI * 2;

// ---------- utilidades de dibujo ----------

/** Número pseudoaleatorio estable en [0,1) a partir de una semilla. */
function azar(n: number): number {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function modulo(a: number, b: number): number {
  return ((a % b) + b) % b;
}

function rect(c: CanvasRenderingContext2D, color: string, x: number, y: number, w: number, h: number): void {
  c.fillStyle = color;
  c.fillRect(x, y, w, h);
}

function disco(c: CanvasRenderingContext2D, color: string, x: number, y: number, r: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

function linea(c: CanvasRenderingContext2D, color: string, ancho: number, x1: number, y1: number, x2: number, y2: number): void {
  c.strokeStyle = color;
  c.lineWidth = ancho;
  c.beginPath();
  c.moveTo(x1, y1);
  c.lineTo(x2, y2);
  c.stroke();
}

function texto(c: CanvasRenderingContext2D, color: string, tam: number, s: string, x: number, y: number, alinear: CanvasTextAlign = "left"): void {
  c.font = `bold ${tam}px monospace`;
  c.fillStyle = color;
  c.textAlign = alinear;
  c.textBaseline = "alphabetic";
  c.fillText(s, x, y);
}

/** Polígono relleno a partir de pares x,y. */
function poligono(c: CanvasRenderingContext2D, color: string, puntos: number[]): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(puntos[0], puntos[1]);
  for (let i = 2; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
  c.closePath();
  c.fill();
}

/** Sprite de mapa de bits: cada '#' es un cuadrado de lado p. */
function sprite(c: CanvasRenderingContext2D, color: string, filas: string[], x: number, y: number, p: number): void {
  c.fillStyle = color;
  for (let r = 0; r < filas.length; r++) {
    for (let k = 0; k < filas[r].length; k++) {
      if (filas[r][k] === "#") c.fillRect(x + k * p, y + r * p, p, p);
    }
  }
}

// ---------- 1 laberinto ----------

function fantasma(c: CanvasRenderingContext2D, color: string, x: number, y: number, t: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, 7, Math.PI, 0);
  c.lineTo(x + 7, y + 8);
  const onda = Math.sin(t * 14) > 0 ? 1.5 : -1.5;
  c.lineTo(x + 3.5, y + 6 + onda);
  c.lineTo(x, y + 8);
  c.lineTo(x - 3.5, y + 6 - onda);
  c.lineTo(x - 7, y + 8);
  c.closePath();
  c.fill();
  disco(c, "#f2eee4", x - 2.5, y - 1, 2.2);
  disco(c, "#f2eee4", x + 2.5, y - 1, 2.2);
  disco(c, "#2a3a8a", x - 2, y - 1, 1.1);
  disco(c, "#2a3a8a", x + 3, y - 1, 1.1);
}

const dibujarLaberinto: Dibujo = (c, w, h, t) => {
  rect(c, "#05051a", 0, 0, w, h);
  texto(c, "#d8d2c4", 9, "1UP  00340", 8, 11);
  c.strokeStyle = "#3346a8";
  c.lineWidth = 2;
  c.strokeRect(6, 16, w - 12, h - 30);
  for (let f = 0; f < 4; f++) {
    for (let k = 0; k < 3; k++) c.strokeRect(16 + k * 40, 30 + f * 38, 28, 20);
  }
  const lanes = [23, 59, 97, 135, 171];
  const pacX = 8 + modulo(t * 38, 128);
  for (let l = 0; l < lanes.length; l++) {
    for (let x = 12; x < w - 8; x += 12) {
      if (lanes[l] === 97 && x < pacX) continue;
      disco(c, "#e8d6a8", x, lanes[l], 1.4);
    }
  }
  disco(c, "#e8d6a8", 12, 23, 2.5 + Math.sin(t * 8));
  disco(c, "#e8d6a8", w - 12, 171, 2.5 + Math.sin(t * 8));
  const boca = 0.08 + 0.3 * Math.abs(Math.sin(t * 12));
  c.fillStyle = "#e8c547";
  c.beginPath();
  c.moveTo(pacX, 97);
  c.arc(pacX, 97, 8, boca, TAU - boca);
  c.closePath();
  c.fill();
  if (pacX - 26 > 8) fantasma(c, "#c97a8a", pacX - 26, 95, t);
  if (pacX - 44 > 8) fantasma(c, "#6aa8b8", pacX - 44, 95, t + 0.3);
  fantasma(c, "#c9895a", w - modulo(t * 30, 120) - 10, 133, t);
};

// ---------- 2 invasores ----------

const INVASOR_A = ["..#.....#..", "...#...#...", "..#######..", ".##.###.##.", "###########", "#.#######.#", "#.#.....#.#", "...##.##..."];
const INVASOR_B = ["..#.....#..", "#..#...#..#", "#.#######.#", "###.###.###", "###########", ".#########.", "..#.....#..", ".#.......#."];

const dibujarInvasores: Dibujo = (c, w, h, t) => {
  rect(c, "#000", 0, 0, w, h);
  texto(c, "#d8d2c4", 9, "SCORE 0120", 8, 11);
  const marco = Math.floor(t * 2) % 2;
  const dx = Math.sin(t * 0.7) * 14;
  const dy = Math.floor(modulo(t * 0.35, 4)) * 4;
  for (let fila = 0; fila < 5; fila++) {
    const color = fila < 1 ? "#c96b6b" : fila < 3 ? "#d8d2c4" : "#9ab8c8";
    for (let col = 0; col < 8; col++) {
      sprite(c, color, marco === 0 ? INVASOR_A : INVASOR_B, 12 + col * 16 + dx, 26 + fila * 14 + dy, 1.1);
    }
  }
  for (let k = 0; k < 4; k++) {
    const x = 14 + k * 34;
    rect(c, "#5fae5a", x, 140, 22, 10);
    rect(c, "#5fae5a", x + 4, 136, 14, 4);
    rect(c, "#000", x + 8, 146, 6, 4);
  }
  const cx = 72 + Math.sin(t * 1.3) * 50;
  rect(c, "#5fae5a", cx - 8, 170, 16, 5);
  rect(c, "#5fae5a", cx - 2, 166, 4, 4);
  rect(c, "#d8d2c4", cx - 0.75, 168 - modulo(t * 90, 130), 1.5, 5);
  rect(c, "#5fae5a", 0, 180, w, 1);
};

// ---------- 3 vectorial ----------

const dibujarVectorial: Dibujo = (c, w, h, t) => {
  rect(c, "#060607", 0, 0, w, h);
  texto(c, "#cfd3d8", 9, "00480", 8, 11);
  c.strokeStyle = "#cfd3d8";
  c.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const x = modulo(azar(i) * w + t * (8 + i * 3), w);
    const y = modulo(azar(i + 9) * h + t * (6 + i * 2), h);
    const r = 12 + azar(i + 3) * 12;
    const rot = t * (0.3 + i * 0.1);
    c.beginPath();
    for (let v = 0; v < 9; v++) {
      const radio = r * (0.75 + 0.25 * azar(i * 11 + v));
      const px = x + Math.cos(rot + (v * TAU) / 9) * radio;
      const py = y + Math.sin(rot + (v * TAU) / 9) * radio;
      if (v === 0) c.moveTo(px, py);
      else c.lineTo(px, py);
    }
    c.closePath();
    c.stroke();
  }
  c.save();
  c.translate(w / 2, h / 2);
  c.rotate(t * 0.6);
  c.beginPath();
  c.moveTo(0, -9);
  c.lineTo(6, 7);
  c.lineTo(0, 4);
  c.lineTo(-6, 7);
  c.closePath();
  c.stroke();
  c.restore();
  disco(c, "#cfd3d8", w / 2 + Math.cos(t * 0.6 - Math.PI / 2) * (12 + modulo(t * 40, 50)), h / 2 + Math.sin(t * 0.6 - Math.PI / 2) * (12 + modulo(t * 40, 50)), 1.2);
};

// ---------- 4 insectos ----------

function insecto(c: CanvasRenderingContext2D, color: string, x: number, y: number, t: number): void {
  const ala = Math.sin(t * 9) > 0 ? 3 : 1;
  poligono(c, "#6a7aa8", [x - 3, y - 1, x - 9, y - ala - 2, x - 3, y + 3]);
  poligono(c, "#6a7aa8", [x + 3, y - 1, x + 9, y - ala - 2, x + 3, y + 3]);
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, 4, 5, 0, 0, TAU);
  c.fill();
  disco(c, "#1a1a2a", x - 1.5, y - 1.5, 1);
  disco(c, "#1a1a2a", x + 1.5, y - 1.5, 1);
}

const dibujarInsectos: Dibujo = (c, w, h, t) => {
  rect(c, "#0a0a1c", 0, 0, w, h);
  for (let i = 0; i < 40; i++) {
    const brillo = 0.3 + azar(i + 50) * 0.6;
    rect(c, `rgba(220,220,235,${brillo})`, azar(i) * w, modulo(azar(i + 20) * h + t * (20 + azar(i + 7) * 40), h), 1.2, 1.2);
  }
  const colores = ["#c96b6b", "#d9b04a", "#6aa0c8", "#6aa0c8"];
  const sway = Math.sin(t * 1.1) * 6;
  for (let fila = 0; fila < 4; fila++) {
    for (let col = 0; col < 6; col++) {
      if (fila === 1 && col === 2) continue;
      insecto(c, colores[fila], 22 + col * 20 + sway, 30 + fila * 16, t + col * 0.2);
    }
  }
  const p = modulo(t * 0.35, 1);
  insecto(c, "#d9b04a", 62 + Math.sin(p * TAU * 2) * 30, 46 + p * 110, t);
  poligono(c, "#d8d2c4", [w / 2 - 7, 176, w / 2, 160, w / 2 + 7, 176]);
  rect(c, "#c96b6b", w / 2 - 1.5, 164, 3, 8);
  texto(c, "#d8d2c4", 9, "HI 20000", 8, 11);
};

// ---------- 5 vigas ----------

function yViga(nivel: number, x: number, w: number): number {
  const base = 44 + nivel * 28;
  return base + (nivel % 2 === 0 ? 1 : -1) * (x / w) * 10;
}

const dibujarVigas: Dibujo = (c, w, h, t) => {
  rect(c, "#0c0c14", 0, 0, w, h);
  for (let n = 0; n < 6; n++) {
    linea(c, "#b85a4a", 5, 0, yViga(n, 0, w), w, yViga(n, w, w));
    linea(c, "#d98a7a", 1, 0, yViga(n, 0, w) - 2.5, w, yViga(n, w, w) - 2.5);
    if (n < 5) {
      for (const xe of [34, 100]) {
        const y1 = yViga(n, xe, w) + 2;
        c.strokeStyle = "#7aa8c8";
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(xe, y1);
        c.lineTo(xe, yViga(n + 1, xe, w) - 2);
        c.moveTo(xe + 6, y1);
        c.lineTo(xe + 6, yViga(n + 1, xe + 6, w) - 2);
        c.stroke();
      }
    }
  }
  // simio de bloques arriba a la izquierda
  rect(c, "#7a5a3e", 8, 14, 24, 22);
  rect(c, "#9a7a5a", 12, 6, 16, 12);
  rect(c, "#c9a070", 14, 18, 12, 10);
  rect(c, "#1a1410", 15, 10, 3, 3);
  rect(c, "#1a1410", 22, 10, 3, 3);
  const brazo = Math.sin(t * 5) * 3;
  rect(c, "#7a5a3e", 2, 20 + brazo, 6, 14);
  rect(c, "#7a5a3e", 32, 20 - brazo, 6, 14);
  // barriles que ruedan
  for (let j = 0; j < 3; j++) {
    const p = modulo(t * 0.12 + j / 3, 1) * 5;
    const nivel = Math.min(4, Math.floor(p));
    const f = p - Math.floor(p);
    const x = nivel % 2 === 0 ? f * w : w - f * w;
    disco(c, "#c98a4a", x, yViga(nivel, x, w) - 7, 5);
    linea(c, "#6a4a2a", 1, x - 4, yViga(nivel, x, w) - 7, x + 4, yViga(nivel, x, w) - 7);
  }
  // saltarín: bloques rojo y azul
  const hx = 20 + modulo(t * 14, 90);
  const salto = Math.abs(Math.sin(t * 3)) * 8;
  rect(c, "#2f4f8a", hx, yViga(5, hx, w) - 11 - salto, 8, 6);
  rect(c, "#a8443a", hx + 1, yViga(5, hx, w) - 16 - salto, 6, 5);
  texto(c, "#d8d2c4", 9, "SCORE 004500", 8, 11);
};

// ---------- 6 rana ----------

const dibujarRana: Dibujo = (c, w, h, t) => {
  rect(c, "#2a4a3a", 0, 0, w, 16);
  rect(c, "#2a4a8a", 0, 16, w, 64);
  rect(c, "#4f7a4a", 0, 80, w, 16);
  rect(c, "#2a2a2e", 0, 96, w, 64);
  rect(c, "#4f7a4a", 0, 160, w, 32);
  for (let i = 0; i < 5; i++) rect(c, "#1e3a2c", 8 + i * 28, 2, 14, 12);
  for (let fila = 0; fila < 4; fila++) {
    const dir = fila % 2 === 0 ? 1 : -1;
    for (let k = 0; k < 3; k++) {
      const x = modulo(dir * t * (14 + fila * 5) + k * 56, w + 40) - 20;
      rect(c, "#7a5a3e", x, 20 + fila * 16, 26 + fila * 4, 10);
      rect(c, "#9a7a5a", x, 20 + fila * 16, 26 + fila * 4, 2);
    }
  }
  const coches = ["#c96b6b", "#d9b04a", "#6aa0c8", "#d8d2c4"];
  for (let fila = 0; fila < 4; fila++) {
    const dir = fila % 2 === 0 ? -1 : 1;
    for (let k = 0; k < 2; k++) {
      const x = modulo(dir * t * (22 + fila * 6) + k * 80, w + 40) - 20;
      rect(c, coches[fila], x, 99 + fila * 16, 20, 10);
      rect(c, "#1a1a1e", x + 3, 97 + fila * 16, 4, 2);
      rect(c, "#1a1a1e", x + 13, 97 + fila * 16, 4, 2);
    }
  }
  const ciclo = modulo(t * 1.2, 11);
  const fy = 168 - Math.floor(ciclo) * 14;
  const salto = Math.sin((ciclo % 1) * Math.PI) * 4;
  disco(c, "#8ac84a", 72, fy - salto, 5);
  rect(c, "#5a9a2a", 66, fy - salto + 3, 4, 3);
  rect(c, "#5a9a2a", 74, fy - salto + 3, 4, 3);
  disco(c, "#f2eee4", 70, fy - salto - 3, 1.4);
  disco(c, "#f2eee4", 74, fy - salto - 3, 1.4);
  texto(c, "#d6e0b0", 9, "SCORE 0240", 6, 186);
};

// ---------- 7 palas ----------

const dibujarPalas: Dibujo = (c, w, h, t) => {
  rect(c, "#101010", 0, 0, w, h);
  for (let x = 4; x < w; x += 12) rect(c, "#d8cfbd", x, h / 2 - 1, 6, 2);
  const bx = w / 2 + Math.sin(t * 1.9) * (w / 2 - 14);
  const by = h / 2 + Math.sin(t * 1.3 + 1) * (h / 2 - 28);
  rect(c, "#d8cfbd", bx - 3, by - 3, 6, 6);
  rect(c, "#d8cfbd", w / 2 + Math.sin(t * 1.9 - 0.4) * (w / 2 - 14) - 14, 12, 28, 5);
  rect(c, "#d8cfbd", w / 2 + Math.sin(t * 1.9 + 0.6) * (w / 2 - 14) - 14, h - 17, 28, 5);
  texto(c, "#d8cfbd", 26, String(Math.floor(t / 7) % 10), 22, h / 2 - 12, "center");
  texto(c, "#d8cfbd", 26, String(Math.floor(t / 11) % 10), 22, h / 2 + 34, "center");
};

// ---------- 8 montañas ----------

const dibujarMontanas: Dibujo = (c, w, h, t) => {
  rect(c, "#050508", 0, 0, w, h);
  rect(c, "#14141a", 0, 0, w, 26);
  c.strokeStyle = "#8a6a3a";
  c.strokeRect(14, 4, w - 28, 18);
  texto(c, "#c99a52", 8, "004200", 2, 36);
  const marca = Math.floor(t * 3) % 2 === 0 ? "#6aae7a" : "#c96b6b";
  for (let i = 0; i < 4; i++) rect(c, marca, 22 + azar(i) * (w - 50), 9 + azar(i + 5) * 8, 3, 3);
  c.strokeStyle = "#c9722a";
  c.lineWidth = 1.6;
  c.beginPath();
  for (let x = 0; x <= w; x += 4) {
    const s = x + t * 30;
    const y = 150 + Math.sin(s * 0.05) * 16 + Math.sin(s * 0.13) * 8;
    if (x === 0) c.moveTo(x, y);
    else c.lineTo(x, y);
  }
  c.stroke();
  const nx = w / 2 + Math.sin(t * 0.8) * 20;
  const ny = 90 + Math.sin(t * 1.4) * 22;
  poligono(c, "#d8d2c4", [nx - 9, ny + 4, nx + 9, ny, nx - 9, ny - 4]);
  linea(c, "#e8c547", 1.5, nx + 9, ny, nx + 9 + 30, ny);
  for (let i = 0; i < 3; i++) {
    const ex = modulo(w - t * (14 + i * 7) + i * 50, w);
    rect(c, "#6aae7a", ex, 60 + i * 35, 8, 8);
    rect(c, "#c96b6b", ex + 2, 62 + i * 35, 4, 2);
  }
};

// ---------- 9 ciempiés ----------

const dibujarCiempies: Dibujo = (c, w, h, t) => {
  rect(c, "#080505", 0, 0, w, h);
  for (let i = 0; i < 22; i++) {
    const x = 8 + Math.floor(azar(i) * 11) * 12;
    const y = 30 + Math.floor(azar(i + 30) * 11) * 12;
    c.fillStyle = i % 4 === 0 ? "#c96b6b" : "#d9a86a";
    c.beginPath();
    c.arc(x + 5, y + 8, 6, Math.PI, 0);
    c.fill();
    rect(c, "#8a5a3a", x + 3, y + 8, 4, 4);
  }
  const ancho = w - 20;
  for (let i = 0; i < 12; i++) {
    const s = t * 30 - i * 7 + 400;
    const fila = Math.floor(s / ancho);
    const px = modulo(s, ancho);
    const x = 10 + (fila % 2 === 0 ? px : ancho - px);
    const y = 18 + modulo(fila, 12) * 12;
    disco(c, i === 0 ? "#c96b6b" : "#6fae5a", x, y, 4.5);
    disco(c, "#2a3a22", x, y, 1.5);
  }
  const tx = w / 2 + Math.sin(t * 0.9) * 40;
  poligono(c, "#c9d8c9", [tx - 5, 184, tx, 172, tx + 5, 184]);
  rect(c, "#e8c547", tx - 0.8, 120 + modulo(-t * 80, 50), 1.6, 6);
  texto(c, "#d9a86a", 9, "012300", 8, 11);
};

// ---------- 10 tierra ----------

const dibujarTierra: Dibujo = (c, w, h, t) => {
  rect(c, "#5a8ab8", 0, 0, w, 40);
  rect(c, "#5a8a4a", 0, 36, w, 6);
  const franjas = ["#c4a46a", "#b8803a", "#9a5a3a", "#7a3a3a"];
  for (let i = 0; i < 4; i++) rect(c, franjas[i], 0, 42 + i * 37.5, w, 37.5);
  const camino = [[20, 42, 14, 60], [20, 90, 100, 14], [100, 90, 14, 60], [40, 130, 74, 14]];
  for (let i = 0; i < camino.length; i++) rect(c, "#14100e", camino[i][0], camino[i][1], camino[i][2], camino[i][3]);
  const px = 27 + modulo(t * 12, 80);
  rect(c, "#d8d2c4", px - 5, 88, 10, 12);
  rect(c, "#3a6aa8", px - 5, 94, 10, 6);
  disco(c, "#e8c8a0", px, 86, 4);
  const bomba = 4 + Math.sin(t * 3) * 1.5;
  linea(c, "#e8dcc0", 1.2, px + 5, 94, px + 22, 94);
  const mx = px + 22 + bomba * 2;
  disco(c, "#c96b6b", mx, 94, 6 + bomba);
  disco(c, "#f2eee4", mx - 2, 92, 1.6);
  disco(c, "#f2eee4", mx + 2, 92, 1.6);
  disco(c, "#6aae7a", 105, 134 + Math.sin(t * 2) * 3, 5);
  texto(c, "#f0e2c0", 9, "1UP 00900", 6, 11);
};

// ---------- 11 misiles ----------

const dibujarMisiles: Dibujo = (c, w, h, t) => {
  rect(c, "#080a14", 0, 0, w, h);
  rect(c, "#7a6a4a", 0, 176, w, 16);
  for (let i = 0; i < 6; i++) {
    const x = 10 + i * 22;
    rect(c, "#5a7aa8", x, 166, 14, 10);
    rect(c, "#7a9ac8", x + 3, 160, 3, 6);
    rect(c, "#7a9ac8", x + 8, 162, 3, 4);
  }
  for (let i = 0; i < 5; i++) {
    const p = modulo(t * 0.28 + i * 0.2, 1);
    const x0 = azar(i + 2) * w;
    const xd = 10 + azar(i + 40) * 120;
    const x = x0 + (xd - x0) * p;
    const y = 4 + 160 * p;
    linea(c, "rgba(201,107,107,0.8)", 1, x0, 4, x, y);
    rect(c, "#e8dcc0", x - 1, y - 1, 2, 2);
    if (p > 0.92) {
      const q = (p - 0.92) / 0.08;
      disco(c, `rgba(224,196,138,${1 - q * 0.6})`, x, y, 6 + q * 8);
    }
  }
  const cx = w / 2 + Math.sin(t * 1.1) * 40;
  const cy = 90 + Math.sin(t * 1.7) * 30;
  linea(c, "#e0c48a", 1, cx - 6, cy, cx + 6, cy);
  linea(c, "#e0c48a", 1, cx, cy - 6, cx, cy + 6);
  texto(c, "#e0c48a", 9, "000650", 8, 11);
};

// ---------- 12 pirámide ----------

function cubo(c: CanvasRenderingContext2D, cx: number, cy: number, s: number, cima: string): void {
  poligono(c, cima, [cx, cy, cx + s, cy + s / 2, cx, cy + s, cx - s, cy + s / 2]);
  poligono(c, "#3a5a9a", [cx - s, cy + s / 2, cx, cy + s, cx, cy + s * 2, cx - s, cy + s * 1.5]);
  poligono(c, "#2a3a6a", [cx + s, cy + s / 2, cx, cy + s, cx, cy + s * 2, cx + s, cy + s * 1.5]);
}

const dibujarPiramide: Dibujo = (c, w, h, t) => {
  rect(c, "#2d2438", 0, 0, w, h);
  const s = 11;
  for (let r = 0; r < 6; r++) {
    for (let k = 0; k <= r; k++) {
      const cx = w / 2 + (k - r / 2) * 2 * s;
      const cy = 38 + r * 1.5 * s;
      const cambiado = modulo(t * 0.5 + azar(r * 7 + k) * 6, 6) < 3;
      cubo(c, cx, cy, s, cambiado ? "#e8a05a" : "#7a4f8a");
    }
  }
  const salto = modulo(t * 1.1, 1);
  const paso = Math.floor(t * 1.1) % 5;
  const bx = w / 2 + (paso % 2 === 0 ? -1 : 1) * s * (paso / 2 + 0.5) * (1 - salto) * 0.5;
  const by = 30 + paso * 16 - Math.sin(salto * Math.PI) * 12;
  disco(c, "#e8a05a", bx, by, 6);
  disco(c, "#f2eee4", bx - 2, by - 1, 1.8);
  disco(c, "#f2eee4", bx + 2, by - 1, 1.8);
  rect(c, "#c96b6b", bx - 1, by + 1, 6, 2);
  texto(c, "#e8a05a", 9, "00250", 8, 11);
};

// ---------- 13 jinetes ----------

function jinete(c: CanvasRenderingContext2D, color: string, x: number, y: number, dir: number, t: number): void {
  const ala = Math.sin(t * 10) * 4;
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, 9, 5, 0, 0, TAU);
  c.fill();
  poligono(c, color, [x + dir * 8, y - 2, x + dir * 15, y - 1, x + dir * 8, y + 2]);
  poligono(c, "#e6d6a8", [x - 4, y - 2, x - 10, y - 8 + ala, x + 2, y - 3]);
  rect(c, "#e6d6a8", x - 2, y - 10, 4, 6);
  disco(c, "#e8c8a0", x, y - 12, 2.5);
  linea(c, "#8a6a3a", 1, x - 3, y + 4, x - 3, y + 9);
  linea(c, "#8a6a3a", 1, x + 3, y + 4, x + 3, y + 9);
}

const dibujarJinetes: Dibujo = (c, w, h, t) => {
  rect(c, "#12100e", 0, 0, w, h);
  const plataformas = [[10, 56, 50], [80, 56, 54], [30, 108, 84], [0, 150, 36], [108, 150, 36]];
  for (let i = 0; i < plataformas.length; i++) {
    rect(c, "#7a6a4a", plataformas[i][0], plataformas[i][1], plataformas[i][2], 7);
    rect(c, "#a89a6a", plataformas[i][0], plataformas[i][1], plataformas[i][2], 2);
  }
  rect(c, "#c9622a", 0, 178, w, 14);
  c.fillStyle = "#e8a05a";
  c.beginPath();
  c.moveTo(0, 178);
  for (let x = 0; x <= w; x += 4) c.lineTo(x, 178 + Math.sin(x * 0.2 + t * 4) * 2);
  c.lineTo(w, 192);
  c.lineTo(0, 192);
  c.fill();
  const x1 = 30 + modulo(t * 20, 90);
  jinete(c, "#8a6aa8", x1, 90 + Math.sin(t * 3) * 6, 1, t);
  jinete(c, "#6aa0c8", w - 20 - modulo(t * 15, 90), 40 + Math.sin(t * 2) * 8, -1, t + 1);
  texto(c, "#e6d6a8", 9, "P1 004200", 8, 11);
};

// ---------- 14 pozo ----------

const PILAS_TETRIS = ["#.#.##..#.", "####.####.", "#########.", "##.######."];
const PIEZAS: number[][][] = [
  [[0, 0], [1, 0], [2, 0], [1, 1]],
  [[0, 0], [1, 0], [1, 1], [2, 1]],
  [[0, 0], [0, 1], [1, 1], [2, 1]],
  [[0, 0], [1, 0], [0, 1], [1, 1]],
];
const COLORES_TETRIS = ["#c96b6b", "#d9b04a", "#6aa0c8", "#7aae6a", "#a07ac8", "#c98a4a"];

const dibujarPozo: Dibujo = (c, w, h, t) => {
  rect(c, "#15101c", 0, 0, w, h);
  const lado = 12;
  const x0 = (w - lado * 10) / 2;
  rect(c, "#0a0710", x0, 0, lado * 10, h);
  c.strokeStyle = "#5a4a6e";
  c.strokeRect(x0 - 1, 0, lado * 10 + 2, h);
  const parpadeo = Math.floor(t * 4) % 2 === 0;
  for (let f = 0; f < PILAS_TETRIS.length; f++) {
    const y = h - lado * (PILAS_TETRIS.length - f);
    for (let k = 0; k < 10; k++) {
      if (PILAS_TETRIS[f][k] !== "#") continue;
      const lleno = f === 2 && k === 9;
      rect(c, lleno && parpadeo ? "#f2eee4" : COLORES_TETRIS[(f * 3 + k) % COLORES_TETRIS.length], x0 + k * lado, y, lado - 1, lado - 1);
    }
  }
  if (Math.floor(t / 2) % 3 === 2) rect(c, `rgba(240,230,215,${0.5 + 0.5 * Math.sin(t * 14)})`, x0, h - lado * 2, lado * 10, lado - 1);
  const idx = Math.floor(t / 2.4) % PIEZAS.length;
  const caida = modulo(t, 2.4) / 2.4;
  const py = Math.floor(caida * 10);
  const px = 2 + ((idx * 3) % 5);
  for (let b = 0; b < 4; b++) {
    rect(c, COLORES_TETRIS[idx + 1], x0 + (px + PIEZAS[idx][b][0]) * lado, (py + PIEZAS[idx][b][1]) * lado, lado - 1, lado - 1);
  }
  texto(c, "#e2c9a0", 8, "LINES 12", 2, 10);
};

// ---------- 15 lucha ----------

function luchador(c: CanvasRenderingContext2D, color: string, x: number, y: number, dir: number, golpe: number): void {
  rect(c, "#14101a", x - 6, y - 14, 5, 14);
  rect(c, "#14101a", x + 1, y - 14, 5, 14);
  rect(c, color, x - 7, y - 36, 14, 24);
  disco(c, "#d9b890", x, y - 42, 5);
  rect(c, "#14101a", x - 5, y - 47, 10, 3);
  rect(c, color, x + dir * 6, y - 33, dir * (6 + golpe * 12), 5);
  rect(c, "#d9b890", x + dir * (6 + golpe * 12), y - 33, dir * 3, 5);
}

const dibujarLucha: Dibujo = (c, w, h, t) => {
  const cielo = c.createLinearGradient(0, 0, 0, 130);
  cielo.addColorStop(0, "#5a3a6a");
  cielo.addColorStop(1, "#d98a5a");
  c.fillStyle = cielo;
  c.fillRect(0, 0, w, 130);
  disco(c, "#f0c890", 100, 100, 16);
  poligono(c, "#3a2a4a", [20, 120, 72, 120, 72, 108, 46, 80, 20, 108]);
  rect(c, "#3a2a4a", 28, 108, 36, 14);
  rect(c, "#8a5a3a", 0, 130, w, 62);
  rect(c, "#6a4228", 0, 130, w, 3);
  const g1 = Math.max(0, Math.sin(t * 2.2));
  const g2 = Math.max(0, Math.sin(t * 2.2 + Math.PI));
  luchador(c, "#d8d2c4", 46 + g1 * 6, 176, 1, g1);
  luchador(c, "#9a3a3a", 98 - g2 * 6, 176, -1, g2);
  rect(c, "#2a1a20", 6, 8, 54, 8);
  rect(c, "#2a1a20", w - 60, 8, 54, 8);
  rect(c, "#e8c547", 7, 9, 52 * (0.8 - 0.15 * Math.floor(modulo(t, 6) / 3)), 6);
  rect(c, "#e8c547", w - 59 + 52 * 0.2, 9, 52 * 0.8, 6);
  texto(c, "#e6cf9a", 10, "99", w / 2, 16, "center");
};

// ---------- 16 y 17 carreteras ----------

interface ParamCarretera {
  cielo1: string;
  cielo2: string;
  cesped1: string;
  cesped2: string;
  asfalto: string;
  vallas: boolean;
  palmeras: boolean;
}

function palmera(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  linea(c, "#6a4a2a", 3 * s, x, y, x + 2 * s, y - 26 * s);
  c.fillStyle = "#5a8a4a";
  for (let i = 0; i < 5; i++) {
    const a = -Math.PI / 2 + (i - 2) * 0.7;
    c.beginPath();
    c.moveTo(x + 2 * s, y - 26 * s);
    c.lineTo(x + 2 * s + Math.cos(a - 0.2) * 14 * s, y - 26 * s + Math.sin(a - 0.2) * 12 * s + 6 * s);
    c.lineTo(x + 2 * s + Math.cos(a + 0.2) * 14 * s, y - 26 * s + Math.sin(a + 0.2) * 12 * s + 6 * s);
    c.fill();
  }
}

function coche(c: CanvasRenderingContext2D, color: string, x: number, y: number, s: number): void {
  rect(c, "#1a1a1e", x - 13 * s, y - 4 * s, 6 * s, 6 * s);
  rect(c, "#1a1a1e", x + 7 * s, y - 4 * s, 6 * s, 6 * s);
  rect(c, color, x - 11 * s, y - 9 * s, 22 * s, 8 * s);
  poligono(c, color, [x - 7 * s, y - 9 * s, x - 4 * s, y - 15 * s, x + 4 * s, y - 15 * s, x + 7 * s, y - 9 * s]);
  rect(c, "#cfe0e8", x - 3 * s, y - 14 * s, 6 * s, 4 * s);
}

function dibujarCarretera(c: CanvasRenderingContext2D, w: number, h: number, t: number, p: ParamCarretera): void {
  const horizonte = 84;
  const cielo = c.createLinearGradient(0, 0, 0, horizonte);
  cielo.addColorStop(0, p.cielo1);
  cielo.addColorStop(1, p.cielo2);
  c.fillStyle = cielo;
  c.fillRect(0, 0, w, horizonte);
  disco(c, "#f0c890", w * 0.7, horizonte - 14, 12);
  poligono(c, "#7a6a8a", [0, horizonte, 40, horizonte - 18, 90, horizonte]);
  poligono(c, "#8a7a9a", [60, horizonte, 120, horizonte - 24, 190, horizonte]);
  const curva = Math.sin(t * 0.5) * 70;
  for (let y = horizonte; y < h; y += 2) {
    const q = (y - horizonte) / (h - horizonte);
    const ancho = 8 + q * 190;
    const centro = w / 2 + curva * (1 - q) * (1 - q);
    const fase = Math.sin(24 / (q + 0.08) - t * 14) > 0;
    rect(c, fase ? p.cesped1 : p.cesped2, 0, y, w, 2);
    rect(c, fase ? "#c96b6b" : "#e8e2d4", centro - ancho * 1.12, y, ancho * 2.24, 2);
    rect(c, p.asfalto, centro - ancho, y, ancho * 2, 2);
    if (fase) rect(c, "#e8e2d4", centro - ancho * 0.03, y, ancho * 0.06, 2);
  }
  for (let i = 0; i < 4; i++) {
    const q = modulo(i / 4 - t * 0.22, 1);
    const y = horizonte + q * q * (h - horizonte);
    const qq = (y - horizonte) / (h - horizonte);
    const centro = w / 2 + curva * (1 - qq) * (1 - qq);
    const ancho = 8 + qq * 190;
    for (const lado of [-1, 1]) {
      const x = centro + lado * ancho * 1.5;
      if (p.palmeras) palmera(c, x, y, 0.3 + qq * 1.1);
      if (p.vallas) {
        rect(c, "#e8e2d4", x - 2 * qq * 4, y - 10 * qq * 2, 4 * qq * 4 + 2, 10 * qq * 2);
        rect(c, "#c96b6b", x - 2 * qq * 4, y - 6 * qq * 2, 4 * qq * 4 + 2, 3 * qq * 2);
      }
    }
  }
  if (p.vallas) {
    const qr = modulo(0.6 - t * 0.12, 1);
    const yr = horizonte + qr * (h - horizonte) * 0.8 + 6;
    const cr = w / 2 + curva * (1 - qr) * (1 - qr);
    coche(c, "#6aa0c8", cr + 10 * qr, yr, 0.3 + qr * 0.8);
  }
  coche(c, p.vallas ? "#d8d2c4" : "#c96b6b", w / 2 + Math.sin(t * 1.2) * 10, h - 8, 1.6);
  texto(c, "#e8e2d4", 10, p.palmeras ? "SPEED 188" : "TIME 58", 8, 14);
}

const dibujarCarreteraPalmeras: Dibujo = (c, w, h, t) =>
  dibujarCarretera(c, w, h, t, { cielo1: "#7ab0d8", cielo2: "#e8c8a0", cesped1: "#5a8a4a", cesped2: "#4a7a3e", asfalto: "#5a5a60", vallas: false, palmeras: true });

const dibujarCarreteraVallas: Dibujo = (c, w, h, t) =>
  dibujarCarretera(c, w, h, t, { cielo1: "#4a6a9a", cielo2: "#b8c8d8", cesped1: "#6a8a5a", cesped2: "#5a7a4e", asfalto: "#4a4a50", vallas: true, palmeras: false });

// ---------- celdas especiales ----------

const dibujarAtraccion: Dibujo = (c, w, h, t) => {
  rect(c, "#000", 0, 0, w, h);
  texto(c, "#8a8478", 10, "HIGH SCORE  100000", w / 2, 24, "center");
  if (modulo(t, 1.2) < 0.8) texto(c, "#d9b04a", 24, "INSERT COIN", w / 2, h / 2 + 8, "center");
  texto(c, "#8a8478", 10, "CREDIT 00", w / 2, h - 16, "center");
};

const dibujarCampoPinball: Dibujo = (c, _w, h, t) => {
  c.translate(80, 0);
  const w = 96;
  rect(c, "#1a1830", 0, 0, w, h);
  c.strokeStyle = "#d9b04a";
  c.lineWidth = 2;
  c.strokeRect(2, 2, w - 4, h - 4);
  const bumpers = [[28, 50], [66, 44], [48, 78]];
  for (let i = 0; i < bumpers.length; i++) {
    const r = 9 + Math.max(0, Math.sin(t * 5 + i * 2)) * 2;
    disco(c, "#c96b6b", bumpers[i][0], bumpers[i][1], r);
    disco(c, "#e8dcc0", bumpers[i][0], bumpers[i][1], r * 0.4);
  }
  for (let i = 0; i < 4; i++) rect(c, i % 2 === 0 ? "#6aa0c8" : "#d9b04a", 14 + i * 20, 112, 10, 4);
  poligono(c, "#5a4a8a", [4, 140, 30, 164, 4, 164]);
  poligono(c, "#5a4a8a", [w - 4, 140, w - 30, 164, w - 4, 164]);
  const golpe = Math.max(0, Math.sin(t * 3)) * 0.5;
  linea(c, "#e8dcc0", 6, 30, 166, 46 + 2 - golpe * 20, 174 - golpe * 10);
  linea(c, "#e8dcc0", 6, w - 30, 166, w - 46 - 2 + golpe * 20, 174 - golpe * 10);
  disco(c, "#d8dce0", 48 + Math.sin(t * 2.3) * 30, 100 + Math.abs(Math.sin(t * 1.7)) * 60, 3.5);
  texto(c, "#d9b04a", 9, "BALL 1", w / 2, 16, "center");
};

// ---------- atlas ----------

const DIBUJOS: Record<string, Dibujo> = {
  laberinto: dibujarLaberinto,
  invasores: dibujarInvasores,
  vectorial: dibujarVectorial,
  insectos: dibujarInsectos,
  vigas: dibujarVigas,
  rana: dibujarRana,
  palas: dibujarPalas,
  montanas: dibujarMontanas,
  ciempies: dibujarCiempies,
  tierra: dibujarTierra,
  misiles: dibujarMisiles,
  piramide: dibujarPiramide,
  jinetes: dibujarJinetes,
  pozo: dibujarPozo,
  lucha: dibujarLucha,
  carreteraPalmeras: dibujarCarreteraPalmeras,
  carreteraVallas: dibujarCarreteraVallas,
};

/** Ancho de la columna 3:4 de los juegos de monitor vertical. */
const ANCHO_COLUMNA = (ALTO_CELDA * 3) / 4;

/** Viñeta de tubo CRT: oscurece suavemente las esquinas de la imagen (`ancho` px desde el origen actual). */
function vineta(c: CanvasRenderingContext2D, ancho: number): void {
  const cx = ancho / 2;
  const cy = ALTO_CELDA / 2;
  const degradado = c.createRadialGradient(cx, cy, ALTO_CELDA * 0.3, cx, cy, Math.hypot(cx, cy));
  degradado.addColorStop(0, "rgba(0,0,0,0)");
  degradado.addColorStop(1, "rgba(0,0,0,0.45)");
  c.fillStyle = degradado;
  c.fillRect(0, 0, ancho, ALTO_CELDA);
}

/** Pinta una celda: fondo negro, y el dibujo en columna 3:4 (verticales) o a ancho completo, con viñeta de CRT. */
function pintarCelda(c: CanvasRenderingContext2D, celda: number, t: number): void {
  rect(c, "#000", 0, 0, ANCHO_CELDA, ALTO_CELDA);
  if (celda === CELDA_APAGADA) return;
  if (celda === CELDA_CAMPO_PINBALL) return dibujarCampoPinball(c, ANCHO_CELDA, ALTO_CELDA, t);
  if (celda === CELDA_ATRACCION) {
    dibujarAtraccion(c, ANCHO_CELDA, ALTO_CELDA, t);
    return vineta(c, ANCHO_CELDA);
  }
  const titulo = TITULOS[celda];
  if (!titulo.vertical) {
    DIBUJOS[titulo.pantalla](c, ANCHO_CELDA, ALTO_CELDA, t);
    return vineta(c, ANCHO_CELDA);
  }
  c.translate((ANCHO_CELDA - ANCHO_COLUMNA) / 2, 0);
  c.beginPath();
  c.rect(0, 0, ANCHO_COLUMNA, ALTO_CELDA);
  c.clip();
  DIBUJOS[titulo.pantalla](c, ANCHO_COLUMNA, ALTO_CELDA, t);
  vineta(c, ANCHO_COLUMNA);
}

/** Crea el atlas de pantallas. `movil` baja el tamaño a 512×512 y la frecuencia a 6 fps. */
export function crearAtlasPantallas(movil: boolean): AtlasPantallas {
  const lado = movil ? LADO_ATLAS / 2 : LADO_ATLAS;
  const escala = lado / LADO_ATLAS;
  const intervalo = 1 / (movil ? 6 : 10);
  const canvas = document.createElement("canvas");
  canvas.width = lado;
  canvas.height = lado;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No hay contexto 2D");
  ctx.imageSmoothingEnabled = true;

  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  textura.magFilter = LinearFilter;
  // El atlas se repinta a 10 fps: sin mipmaps no hay que regenerarlos en cada actualización.
  textura.minFilter = LinearFilter;
  textura.generateMipmaps = false;

  let ultimo = -Infinity;

  function repintar(t: number): void {
    for (let celda = 0; celda < CELDA_APAGADA; celda++) {
      const col = celda % COLUMNAS_PANTALLAS;
      const fila = Math.floor(celda / COLUMNAS_PANTALLAS);
      ctx!.save();
      ctx!.setTransform(escala, 0, 0, escala, col * ANCHO_CELDA * escala, fila * ALTO_CELDA * escala);
      ctx!.beginPath();
      ctx!.rect(0, 0, ANCHO_CELDA, ALTO_CELDA);
      ctx!.clip();
      pintarCelda(ctx!, celda, t);
      ctx!.restore();
    }
    // la celda apagada se queda negra
    ctx!.fillStyle = "#000";
    ctx!.fillRect(3 * ANCHO_CELDA * escala, 4 * ALTO_CELDA * escala, ANCHO_CELDA * escala, ALTO_CELDA * escala);
    textura.needsUpdate = true;
  }

  repintar(0);
  ultimo = 0;

  return {
    textura,
    actualizar(t: number): void {
      if (t - ultimo < intervalo) return;
      ultimo = t;
      repintar(t);
    },
    destruir(): void {
      textura.dispose();
    },
  };
}
