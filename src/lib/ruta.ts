// Prefijo de las rutas cuando el sitio no cuelga de la raíz del dominio (p. ej. /portfolio-arcade en GitHub Pages).
// Se fija al compilar con NEXT_PUBLIC_BASE_PATH; vacío en la publicación principal.
export const BASE: string = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

/** Antepone el prefijo a una ruta absoluta del propio sitio ("/yo.webp" -> "/portfolio-arcade/yo.webp"). */
export function conBase(ruta: string): string {
  return BASE + ruta;
}
