import Image from "next/image";
import { PERFIL } from "@/data/portfolio";
import { LogoFicha } from "./logo-ficha";

/** Retrato. Si todavía no hay foto, se ve la ficha. */
function Retrato() {
  return (
    <figure className="mx-auto w-full max-w-[260px] md:mx-0 md:max-w-none">
      <div className="px-marco relative aspect-[4/5] overflow-hidden">
        {PERFIL.foto ? (
          <Image src={PERFIL.foto} alt={PERFIL.fotoAlt} fill sizes="(min-width: 768px) 340px, 260px" className="object-cover" />
        ) : (
          <div aria-hidden="true" className="grid size-full place-items-center">
            <LogoFicha tamano={96} />
          </div>
        )}
      </div>
    </figure>
  );
}

export function Profile() {
  const [intro, ...resto] = PERFIL.historia;
  return (
    <div className="grid items-start gap-12 md:grid-cols-[340px_minmax(0,1fr)] md:gap-16">
      <Retrato />
      <div>
        <p className="max-w-[52ch] text-[1.95rem] leading-tight text-paper">{intro}</p>
        <div className="mt-5 grid max-w-[62ch] gap-4 leading-snug text-[#d9d1c1]">
          {resto.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>

        {/* Ficha del jugador: datos en casillas hundidas */}
        <dl className="mt-10 grid max-w-[62ch] gap-3 sm:grid-cols-2">
          {PERFIL.datos.map(({ etiqueta, valor }) => (
            <div key={etiqueta} className="casilla px-5 py-3">
              <dt className="font-[family-name:var(--font-silkscreen)] text-[1rem] uppercase text-accent-text">{etiqueta}</dt>
              <dd className="mt-1 text-paper">{valor}</dd>
            </div>
          ))}
        </dl>

        <div className="mt-10 flex flex-wrap gap-x-5 gap-y-3">
          <a className="btn btn-accent" href={PERFIL.cv} download>Descargar CV en PDF</a>
          <a className="btn btn-line" href={PERFIL.linkedin} target="_blank" rel="noopener noreferrer">Ver LinkedIn</a>
        </div>
      </div>
    </div>
  );
}
