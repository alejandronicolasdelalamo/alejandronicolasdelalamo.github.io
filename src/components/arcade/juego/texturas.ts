// Ayudas para pintar texto de píxeles en los canvas 2D (fuente Silkscreen de next/font).

/** Espera a que la fuente de píxeles esté lista antes de pintar texto en los canvas. */
export async function esperarFuentePixel(): Promise<void> {
  try {
    const familia = familiaPixel().split(",")[0].trim();
    await document.fonts.load(`8px ${familia}`);
  } catch {
    /* sin la fuente se usa el fallback monospace */
  }
}

/** Nombre de la fuente de píxeles tal como la sirve next/font (variable CSS --font-silkscreen), para usar en ctx.font. */
export function familiaPixel(): string {
  const v = getComputedStyle(document.documentElement).getPropertyValue("--font-silkscreen").trim();
  return v ? `${v}, monospace` : "monospace";
}
