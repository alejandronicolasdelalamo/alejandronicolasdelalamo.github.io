import { TextoLetras } from "./texto-letras";

/** Cabecera de sección: cartel de nivel con borde de píxel y una línea de apoyo opcional. */
export function SectionHead({ id, title, children }: { id: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-12 flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
      <h2 id={id} className="cartel">
        <TextoLetras texto={title} />
      </h2>
      {children && <p className="max-w-[46ch] text-muted">{children}</p>}
    </div>
  );
}
