// Carga de texturas PBR de /public/texturas/<nombre>/{color,normal,rough,ao}.jpg (512 px, CC0 de ambientCG).
// TextureLoader devuelve la textura al instante y la imagen llega después: el material se compila sin esperar.
import { conBase } from "@/lib/ruta";
import { LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, SRGBColorSpace, TextureLoader, type Texture } from "three";

export type NombrePBR = "moqueta" | "friso" | "pared" | "techo" | "vinilo" | "metal" | "cuero";

export interface JuegoPBR {
  color: Texture;
  normal: Texture;
  rough: Texture;
  /** Solo moqueta y techo traen AO. */
  ao: Texture | null;
}

const CON_AO: readonly NombrePBR[] = ["moqueta", "techo"];
const cargador = new TextureLoader();
const cache = new Map<string, JuegoPBR>();

function una(ruta: string, srgb: boolean, anisotropia: number): Texture {
  const t = cargador.load(ruta);
  t.wrapS = RepeatWrapping;
  t.wrapT = RepeatWrapping;
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.minFilter = LinearMipmapLinearFilter;
  t.generateMipmaps = true;
  t.anisotropy = anisotropia;
  return t;
}

/** Devuelve (y cachea) las texturas de un material. `repeticionU/V` = veces que se repite el mosaico. */
export function cargarPBR(nombre: NombrePBR, repeticionU = 1, repeticionV = repeticionU, anisotropia = 4): JuegoPBR {
  const clave = `${nombre}|${repeticionU}|${repeticionV}`;
  const guardado = cache.get(clave);
  if (guardado) return guardado;
  const base = `${conBase("/texturas")}/${nombre}/`;
  const juego: JuegoPBR = {
    color: una(base + "color.jpg", true, anisotropia),
    normal: una(base + "normal.jpg", false, anisotropia),
    rough: una(base + "rough.jpg", false, anisotropia),
    ao: CON_AO.indexOf(nombre) >= 0 ? una(base + "ao.jpg", false, anisotropia) : null,
  };
  const lista = [juego.color, juego.normal, juego.rough, juego.ao];
  for (let i = 0; i < lista.length; i++) {
    const t = lista[i];
    if (t) t.repeat.set(repeticionU, repeticionV);
  }
  cache.set(clave, juego);
  return juego;
}

/** Libera todas las texturas cargadas (al destruir el motor). */
export function liberarPBR(): void {
  cache.forEach((j) => {
    j.color.dispose();
    j.normal.dispose();
    j.rough.dispose();
    if (j.ao) j.ao.dispose();
  });
  cache.clear();
}
