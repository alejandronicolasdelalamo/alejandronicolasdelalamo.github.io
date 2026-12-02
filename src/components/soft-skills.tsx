import { PERFIL } from "@/data/portfolio";

/** Habilidades personales, tal y como aparecen en mi CV. */
export function SoftSkills() {
  return (
    <div className="mt-14 flex flex-wrap items-center gap-x-6 gap-y-4">
      <h3 className="font-display text-[1.05rem] leading-snug text-paper">Habilidades personales</h3>
      <ul className="flex flex-wrap gap-2">
        {PERFIL.habilidades.map((h) => (
          <li key={h} className="ficha ficha-morada">
            {h}
          </li>
        ))}
      </ul>
    </div>
  );
}
