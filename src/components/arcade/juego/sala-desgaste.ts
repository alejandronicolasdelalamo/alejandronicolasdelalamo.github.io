// Desgaste del local con texturas-proc: relieve y rugosidad variable para los materiales lisos y metálicos,
// y suciedad, rayones y roces sobre las celdas de los rótulos.
import type { Texture } from "three";
import { DESGASTE_SALA } from "./sala-constantes";
import type { Celda } from "./sala-constantes";
import { aplicarRayones, aplicarRoces, aplicarSuciedad, crearAltura, normalDesdeAltura, ruidoRugosidad, texturaProc } from "./texturas-proc";

const MAPA_LADO = 256;
const ESCALA_RUIDO = 12;
const OCTAVAS_RUIDO = 4;
const FUERZA_NORMAL = 2.4;
const RAYONES_RELIEVE = 90;
const RAYONES_MAPA = 70;
const ROCES_MAPA = 40;

/** Altura fbm con rayones claros (surcos) y oscuros (marcas) para que el normal los muestre. */
function alturaConRayones(semilla: number): HTMLCanvasElement {
  const altura = crearAltura(MAPA_LADO, MAPA_LADO, semilla, { escala: ESCALA_RUIDO, octavas: OCTAVAS_RUIDO });
  const ctx = altura.getContext("2d");
  if (!ctx) throw new Error("sala-desgaste: sin contexto 2D");
  aplicarRayones(ctx, MAPA_LADO, MAPA_LADO, semilla + 4, RAYONES_RELIEVE, "#ffffff");
  aplicarRayones(ctx, MAPA_LADO, MAPA_LADO, semilla + 5, RAYONES_RELIEVE, "#000000");
  return altura;
}

/** Relieve fino y rugosidad con variación y rayones (más rugosos) para un material; repite `repeticion` veces por cara. */
export function relieveDesgaste(clave: string, base: number, variacion: number, semilla: number): { normalMap: Texture; roughnessMap: Texture } {
  const rugosidad = texturaProc(`${clave}-rough`, "rough", () => {
    const canvas = ruidoRugosidad(MAPA_LADO, MAPA_LADO, semilla + 1, base, variacion);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("sala-desgaste: sin contexto 2D");
    aplicarRayones(ctx, MAPA_LADO, MAPA_LADO, semilla + 2, RAYONES_MAPA, "#ffffff");
    aplicarRoces(ctx, MAPA_LADO, MAPA_LADO, semilla + 3, ROCES_MAPA, "#ffffff");
    return canvas;
  });
  const normal = texturaProc(`${clave}-normal`, "normal", () => normalDesdeAltura(alturaConRayones(semilla), FUERZA_NORMAL));
  rugosidad.repeat.set(DESGASTE_SALA.repeticion, DESGASTE_SALA.repeticion);
  normal.repeat.set(DESGASTE_SALA.repeticion, DESGASTE_SALA.repeticion);
  return { normalMap: normal, roughnessMap: rugosidad };
}

/** Ensucia y desgasta una celda del atlas de rótulos sin salirse de ella. */
export function desgastarCelda(ctx: CanvasRenderingContext2D, celda: Celda, semilla: number): void {
  const d = DESGASTE_SALA.rotulo;
  ctx.save();
  ctx.beginPath();
  ctx.rect(celda.x, celda.y, celda.w, celda.h);
  ctx.clip();
  ctx.translate(celda.x, celda.y);
  aplicarSuciedad(ctx, celda.w, celda.h, semilla, d.suciedad, d.cargaAbajo);
  aplicarRayones(ctx, celda.w, celda.h, semilla + 1, d.rayones, d.colorRayon);
  aplicarRoces(ctx, celda.w, celda.h, semilla + 2, d.roces, d.colorRoce);
  ctx.restore();
}
