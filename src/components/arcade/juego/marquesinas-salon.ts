// Atlas de marquesinas del salón: 4×8 celdas de 256×64 con el título en Bungee Inline y una ilustración propia.
// Las celdas 17 a 25 son las tiras de los cabezales de pinball (3 por máquina), 26 «PREMIOS» y 27 «AIR HOCKEY».
import { CanvasTexture, LinearFilter, LinearMipmapLinearFilter, SRGBColorSpace } from "three";
import { PINBALLS, TITULOS } from "./catalogo";

export const COLUMNAS_MARQUESINAS = 4;
export const FILAS_MARQUESINAS = 8;
export const ANCHO_MARQ = 256;
export const ALTO_MARQ = 64;
/** Tamaño del atlas en escritorio (en móvil se pinta a la mitad). */
export const ANCHO_ATLAS_MARQ = 1024;
export const ALTO_ATLAS_MARQ = 512;

/** Celda de la tira `k` (0 a 2) del cabezal del pinball `p`. */
export function celdaPinball(p: number, k: number): number {
  return 17 + p * 3 + k;
}
export const CELDA_PREMIOS = 26;
export const CELDA_AIRHOCKEY = 27;

export interface AtlasMarquesinas {
  textura: CanvasTexture;
  destruir(): void;
}

const TAU = Math.PI * 2;
type Contexto = CanvasRenderingContext2D;

/** Familia de Bungee Inline tal como la sirve next/font (variable CSS --font-bungee-inline). */
function familiaBungee(): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-bungee-inline").trim();
  return v ? `${v}, system-ui, sans-serif` : "system-ui, sans-serif";
}

// ---------- ilustraciones pequeñas (centro cx,cy; tamaño s) ----------

function disco(c: Contexto, color: string, x: number, y: number, r: number): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
}

function poligono(c: Contexto, color: string, puntos: number[]): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(puntos[0], puntos[1]);
  for (let i = 2; i < puntos.length; i += 2) c.lineTo(puntos[i], puntos[i + 1]);
  c.closePath();
  c.fill();
}

function iconoComecocos(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(x, y);
  c.arc(x, y, s, 0.55, TAU - 0.55);
  c.closePath();
  c.fill();
  disco(c, color, x + s * 1.3, y, s * 0.18);
}

function iconoInvasor(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  const p = s / 4;
  c.fillRect(x - 3 * p, y - p, 6 * p, 2 * p);
  c.fillRect(x - 2 * p, y - 2 * p, 4 * p, p);
  c.fillRect(x - 3 * p, y + p, p, p);
  c.fillRect(x + 2 * p, y + p, p, p);
  c.fillRect(x - 2 * p, y - 3 * p, p, p);
  c.fillRect(x + p, y - 3 * p, p, p);
}

function iconoRoca(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath();
  for (let i = 0; i < 8; i++) {
    const r = s * (i % 2 === 0 ? 1 : 0.7);
    c.lineTo(x + Math.cos((i * TAU) / 8) * r, y + Math.sin((i * TAU) / 8) * r);
  }
  c.closePath();
  c.stroke();
}

function iconoNave(c: Contexto, x: number, y: number, s: number, color: string): void {
  poligono(c, color, [x, y - s, x + s * 0.8, y + s, x, y + s * 0.5, x - s * 0.8, y + s]);
}

function iconoBarril(c: Contexto, x: number, y: number, s: number, color: string): void {
  disco(c, color, x, y, s);
  c.strokeStyle = "rgba(0,0,0,0.45)";
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - s, y);
  c.lineTo(x + s, y);
  c.stroke();
}

function iconoRana(c: Contexto, x: number, y: number, s: number, color: string): void {
  disco(c, color, x, y + s * 0.2, s * 0.8);
  disco(c, color, x - s * 0.45, y - s * 0.5, s * 0.3);
  disco(c, color, x + s * 0.45, y - s * 0.5, s * 0.3);
}

function iconoPelota(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(x - s, y - s, s * 0.35, s * 1.4);
  c.fillRect(x + s * 0.65, y - s * 0.4, s * 0.35, s * 1.4);
  c.fillRect(x - s * 0.2, y - s * 0.2, s * 0.4, s * 0.4);
}

function iconoMontana(c: Contexto, x: number, y: number, s: number, color: string): void {
  poligono(c, color, [x - s * 1.2, y + s, x - s * 0.3, y - s, x + s * 0.2, y + s * 0.2, x + s * 0.6, y - s * 0.5, x + s * 1.2, y + s]);
}

function iconoSeta(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.arc(x, y, s, Math.PI, 0);
  c.fill();
  c.fillRect(x - s * 0.35, y, s * 0.7, s * 0.9);
}

function iconoPala(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(x - s * 0.3, y - s, s * 0.6, s * 1.5);
  c.fillRect(x - s * 0.8, y - s * 0.2, s * 1.6, s * 0.4);
  disco(c, color, x, y + s * 0.8, s * 0.35);
}

function iconoMisil(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.strokeStyle = color;
  c.lineWidth = 2;
  c.beginPath();
  c.moveTo(x - s, y - s);
  c.lineTo(x + s * 0.6, y + s * 0.6);
  c.stroke();
  disco(c, color, x + s * 0.7, y + s * 0.7, s * 0.4);
}

function iconoCubo(c: Contexto, x: number, y: number, s: number, color: string): void {
  poligono(c, color, [x, y - s, x + s, y - s / 2, x, y, x - s, y - s / 2]);
  poligono(c, "rgba(0,0,0,0.35)", [x - s, y - s / 2, x, y, x, y + s, x - s, y + s / 2]);
  poligono(c, "rgba(0,0,0,0.6)", [x + s, y - s / 2, x, y, x, y + s, x + s, y + s / 2]);
}

function iconoAve(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, s, s * 0.55, 0, 0, TAU);
  c.fill();
  poligono(c, color, [x + s * 0.8, y - s * 0.2, x + s * 1.5, y, x + s * 0.8, y + s * 0.2]);
  poligono(c, color, [x - s * 0.5, y - s * 0.2, x - s, y - s * 0.9, x + s * 0.2, y - s * 0.3]);
}

function iconoPieza(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  const p = s * 0.6;
  c.fillRect(x - p * 1.5, y - p, p, p);
  c.fillRect(x - p * 0.5, y - p, p, p);
  c.fillRect(x + p * 0.5, y - p, p, p);
  c.fillRect(x - p * 0.5, y, p, p);
}

function iconoPuno(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(x - s * 0.8, y - s * 0.5, s * 1.2, s);
  c.fillRect(x + s * 0.2, y - s * 0.3, s * 0.8, s * 0.6);
  poligono(c, color, [x - s * 1.2, y - s * 1.1, x - s * 0.8, y - s * 0.6, x - s * 1.2, y - s * 0.4]);
}

function iconoCarretera(c: Contexto, x: number, y: number, s: number, color: string): void {
  poligono(c, color, [x - s * 0.25, y - s, x + s * 0.25, y - s, x + s * 1.1, y + s, x - s * 1.1, y + s]);
  c.fillStyle = "rgba(0,0,0,0.4)";
  c.fillRect(x - s * 0.05, y - s * 0.8, s * 0.1, s * 0.4);
  c.fillRect(x - s * 0.08, y, s * 0.16, s * 0.5);
}

function iconoCoche(c: Contexto, x: number, y: number, s: number, color: string): void {
  c.fillStyle = color;
  c.fillRect(x - s, y - s * 0.2, s * 2, s * 0.6);
  poligono(c, color, [x - s * 0.5, y - s * 0.2, x - s * 0.2, y - s * 0.8, x + s * 0.4, y - s * 0.8, x + s * 0.7, y - s * 0.2]);
  disco(c, "rgba(0,0,0,0.6)", x - s * 0.55, y + s * 0.45, s * 0.28);
  disco(c, "rgba(0,0,0,0.6)", x + s * 0.55, y + s * 0.45, s * 0.28);
}

/** Un icono por título, en el mismo orden que TITULOS. */
const ICONOS: ((c: Contexto, x: number, y: number, s: number, color: string) => void)[] = [
  iconoComecocos, iconoInvasor, iconoRoca, iconoNave, iconoBarril, iconoRana, iconoPelota, iconoMontana,
  iconoSeta, iconoPala, iconoMisil, iconoCubo, iconoAve, iconoPieza, iconoPuno, iconoCarretera, iconoCoche,
];

// ---------- texto ----------

/** Escribe `lineas` centradas en x, ajustando el tamaño para que quepan en `maximo` px de ancho. */
function escribirLineas(c: Contexto, lineas: string[], x: number, yCentro: number, maximo: number, tamMax: number, familia: string): void {
  c.textAlign = "center";
  c.textBaseline = "middle";
  let tam = tamMax;
  for (let i = 0; i < lineas.length; i++) {
    c.font = `${tam}px ${familia}`;
    while (c.measureText(lineas[i]).width > maximo && tam > 8) {
      tam -= 1;
      c.font = `${tam}px ${familia}`;
    }
  }
  c.font = `${tam}px ${familia}`;
  const paso = tam * 0.95;
  const y0 = yCentro - ((lineas.length - 1) * paso) / 2;
  for (let i = 0; i < lineas.length; i++) c.fillText(lineas[i], x, y0 + i * paso + 1);
}

/** Parte un nombre largo en dos líneas por el espacio más cercano a la mitad. */
function partirNombre(nombre: string): string[] {
  if (nombre.length <= 10 || nombre.indexOf(" ") < 0) return [nombre];
  let mejor = -1;
  for (let i = 0; i < nombre.length; i++) {
    if (nombre[i] === " " && (mejor < 0 || Math.abs(i - nombre.length / 2) < Math.abs(mejor - nombre.length / 2))) mejor = i;
  }
  return [nombre.slice(0, mejor), nombre.slice(mejor + 1)];
}

// ---------- celdas ----------

function pintarTitulo(c: Contexto, indice: number, familia: string): void {
  const t = TITULOS[indice];
  c.fillStyle = t.marquesinaFondo;
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.strokeStyle = t.marquesinaTexto;
  c.globalAlpha = 0.4;
  c.lineWidth = 2;
  c.strokeRect(4, 4, ANCHO_MARQ - 8, ALTO_MARQ - 8);
  c.globalAlpha = 1;
  ICONOS[indice](c, 34, 32, 14, t.marquesinaTexto);
  c.fillStyle = t.marquesinaTexto;
  escribirLineas(c, partirNombre(t.nombre), 150, 32, 168, 26, familia);
}

function pintarCabezalNombre(c: Contexto, p: number, familia: string): void {
  const pin = PINBALLS[p];
  c.fillStyle = pin.cuerpo;
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.strokeStyle = pin.acento;
  c.lineWidth = 3;
  c.strokeRect(4, 4, ANCHO_MARQ - 8, ALTO_MARQ - 8);
  c.fillStyle = pin.acento;
  escribirLineas(c, [pin.nombre], 128, 33, 220, 32, familia);
}

/** Ilustración central del cabezal: luna y estrellas, barco o cometa según el tema. */
function pintarCabezalDibujo(c: Contexto, p: number): void {
  const pin = PINBALLS[p];
  const cielo = c.createLinearGradient(0, 0, 0, ALTO_MARQ);
  cielo.addColorStop(0, pin.cuerpo);
  cielo.addColorStop(1, "#14101c");
  c.fillStyle = cielo;
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.fillStyle = pin.acento;
  if (p === 0) {
    disco(c, pin.acento, 128, 32, 22);
    disco(c, pin.cuerpo, 138, 26, 20);
    for (let i = 0; i < 10; i++) c.fillRect(14 + i * 25 + (i % 3) * 4, 8 + ((i * 17) % 40), 3, 3);
  } else if (p === 1) {
    c.fillRect(70, 48, 116, 8);
    poligono(c, pin.acento, [70, 48, 186, 48, 170, 58, 86, 58]);
    poligono(c, "#e8dcc0", [126, 8, 126, 44, 92, 44]);
    poligono(c, "#e8dcc0", [132, 14, 132, 44, 164, 44]);
    c.fillRect(126, 6, 2, 40);
  } else {
    disco(c, pin.acento, 190, 22, 11);
    for (let i = 0; i < 6; i++) {
      c.globalAlpha = 0.8 - i * 0.12;
      poligono(c, pin.acento, [190 - i * 28, 22 - 8 + i * 2, 190 - i * 28 - 40, 22, 190 - i * 28, 22 + 8 - i * 2]);
    }
    c.globalAlpha = 1;
  }
}

function pintarCabezalMarcador(c: Contexto, p: number, familia: string): void {
  const pin = PINBALLS[p];
  c.fillStyle = "#14101c";
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.fillStyle = "#2a2036";
  c.fillRect(10, 12, 236, 40);
  c.fillStyle = pin.acento;
  c.textAlign = "center";
  c.textBaseline = "middle";
  c.font = `20px ${familia}`;
  c.fillText("0 0 0 0 0 0", 128, 33);
}

function pintarPremios(c: Contexto, familia: string): void {
  c.fillStyle = "#6a4a7a";
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.strokeStyle = "#efe3c8";
  c.globalAlpha = 0.4;
  c.lineWidth = 2;
  c.strokeRect(4, 4, ANCHO_MARQ - 8, ALTO_MARQ - 8);
  c.globalAlpha = 1;
  c.fillStyle = "#e8a05a";
  c.fillRect(20, 26, 28, 22);
  c.fillStyle = "#efe3c8";
  c.fillRect(32, 26, 4, 22);
  c.fillRect(20, 34, 28, 4);
  disco(c, "#efe3c8", 29, 22, 5);
  disco(c, "#efe3c8", 39, 22, 5);
  escribirLineas(c, ["PREMIOS"], 150, 32, 168, 30, familia);
}

function pintarAirHockey(c: Contexto, familia: string): void {
  c.fillStyle = "#2a3a55";
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
  c.strokeStyle = "#e8dcc0";
  c.globalAlpha = 0.4;
  c.lineWidth = 2;
  c.strokeRect(4, 4, ANCHO_MARQ - 8, ALTO_MARQ - 8);
  c.globalAlpha = 1;
  disco(c, "#c96b6b", 30, 32, 13);
  disco(c, "#e8dcc0", 30, 32, 5);
  disco(c, "#6aa0c8", 62, 32, 8);
  c.fillStyle = "#e8dcc0";
  escribirLineas(c, ["AIR", "HOCKEY"], 160, 32, 140, 26, familia);
}

function pintarCelda(c: Contexto, celda: number, familia: string): void {
  if (celda < TITULOS.length) return pintarTitulo(c, celda, familia);
  if (celda === CELDA_PREMIOS) return pintarPremios(c, familia);
  if (celda === CELDA_AIRHOCKEY) return pintarAirHockey(c, familia);
  const p = Math.floor((celda - 17) / 3);
  const k = (celda - 17) % 3;
  if (k === 0) pintarCabezalNombre(c, p, familia);
  else if (k === 1) pintarCabezalDibujo(c, p);
  else pintarCabezalMarcador(c, p, familia);
}

/** Efecto de metacrilato retroiluminado: el centro brilla y los bordes caen un poco. */
function retroiluminar(c: Contexto): void {
  const degradado = c.createLinearGradient(0, 0, 0, ALTO_MARQ);
  degradado.addColorStop(0, "rgba(0,0,0,0.3)");
  degradado.addColorStop(0.5, "rgba(0,0,0,0)");
  degradado.addColorStop(1, "rgba(0,0,0,0.3)");
  c.fillStyle = degradado;
  c.fillRect(0, 0, ANCHO_MARQ, ALTO_MARQ);
}

/** Crea el atlas de marquesinas. Se pinta ya con la fuente de reserva y se repinta cuando Bungee Inline está cargada. */
export function crearAtlasMarquesinas(movil: boolean): AtlasMarquesinas {
  const escala = movil ? 0.5 : 1;
  const canvas = document.createElement("canvas");
  canvas.width = ANCHO_ATLAS_MARQ * escala;
  canvas.height = ALTO_ATLAS_MARQ * escala;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("No hay contexto 2D");
  ctx.imageSmoothingEnabled = true;

  const textura = new CanvasTexture(canvas);
  textura.colorSpace = SRGBColorSpace;
  textura.magFilter = LinearFilter;
  textura.minFilter = LinearMipmapLinearFilter;
  textura.generateMipmaps = true;
  textura.anisotropy = movil ? 4 : 8;

  let destruido = false;

  function pintarTodo(): void {
    const familia = familiaBungee();
    const total = CELDA_AIRHOCKEY + 1;
    for (let celda = 0; celda < total; celda++) {
      const col = celda % COLUMNAS_MARQUESINAS;
      const fila = Math.floor(celda / COLUMNAS_MARQUESINAS);
      ctx!.save();
      ctx!.setTransform(escala, 0, 0, escala, col * ANCHO_MARQ * escala, fila * ALTO_MARQ * escala);
      ctx!.beginPath();
      ctx!.rect(0, 0, ANCHO_MARQ, ALTO_MARQ);
      ctx!.clip();
      pintarCelda(ctx!, celda, familia);
      retroiluminar(ctx!);
      ctx!.restore();
    }
    textura.needsUpdate = true;
  }

  pintarTodo();
  const familia = familiaBungee();
  document.fonts
    .load(`24px ${familia}`)
    .then(() => {
      if (!destruido) pintarTodo();
    })
    .catch(() => {
      /* sin la fuente se queda la de reserva */
    });

  return {
    textura,
    destruir(): void {
      destruido = true;
      textura.dispose();
    },
  };
}
