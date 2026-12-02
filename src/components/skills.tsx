import { PROYECTOS, STACK } from "@/data/portfolio";

/**
 * Inventario: cada área es un panel con una cuadrícula de casillas, una por tecnología.
 * Cada casilla enseña en qué proyectos la he usado, que es la prueba de que la domino.
 */
export function Skills() {
  return (
    <div className="grid gap-10 md:grid-cols-2 xl:grid-cols-3">
      {STACK.map((g) => (
        <section key={g.grupo} aria-labelledby={`g-${g.grupo}`} className="px-marco p-5">
          <h3 id={`g-${g.grupo}`} className="font-display text-[1.05rem] leading-snug text-paper">
            {g.grupo}
          </h3>
          <ul className="mt-4 grid grid-cols-2 gap-3">
            {g.items.map((tec) => {
              const usos = PROYECTOS.filter((p) => p.tecnologias.includes(tec));
              return (
                <li key={tec} className="casilla flex min-h-[5.5rem] flex-col justify-center gap-1 px-4 py-3">
                  <span className="text-[1.6rem] leading-none text-paper [overflow-wrap:anywhere]">{tec}</span>
                  <span className="text-[1.2rem] leading-none text-muted">{usos.length ? usos.map((p) => p.corto).join(", ") : "Formación"}</span>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
