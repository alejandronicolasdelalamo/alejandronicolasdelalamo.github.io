"use client";

import { useState } from "react";
import { PERFIL, PROYECTOS, urlCodigo, type Visibilidad } from "@/data/portfolio";

const quitarProtocolo = (url: string) => url.replace(/^https?:\/\//, "");

function Copiar({ texto }: { texto: string }) {
  const [copiado, setCopiado] = useState(false);

  async function copiar() {
    try {
      await navigator.clipboard.writeText(texto);
      setCopiado(true);
      setTimeout(() => setCopiado(false), 1800);
    } catch {
      /* sin portapapeles: la URL sigue visible para copiarla a mano */
    }
  }

  return (
    <button
      type="button"
      onClick={copiar}
      aria-label={`Copiar ${texto}`}
      className="btn btn-line btn-sm min-w-[7rem] justify-self-start"
    >
      <span aria-live="polite">{copiado ? "Copiado" : "Copiar"}</span>
    </button>
  );
}

interface FilaProps {
  nombre: string;
  detalle?: string;
  url: string | null;
  nota?: string;
}

/** Una fila: nombre, la URL completa (o el motivo por el que no hay) y un botón para copiarla. */
function Fila({ nombre, detalle, url, nota }: FilaProps) {
  return (
    <li className="fila-menu grid items-center gap-x-6 gap-y-1 px-2 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]">
      <span className="flex items-start gap-3 text-[1.65rem] leading-tight text-paper">
        <span aria-hidden="true" className="cursor-b mt-[0.15em]" />
        <span>
          {nombre}
          {detalle && <span className="mt-0.5 block text-[1.15rem] text-muted">{detalle}</span>}
        </span>
      </span>
      {url ? (
        <a
          href={url}
          target={url.startsWith("/") ? undefined : "_blank"}
          rel="noopener noreferrer"
          className="min-w-0 break-all text-[1.4rem] text-accent-text underline decoration-2 underline-offset-4 hover:text-paper"
        >
          {quitarProtocolo(url)}
        </a>
      ) : (
        <span className="text-[1.4rem] text-muted">{nota}</span>
      )}
      {url ? <Copiar texto={url} /> : <span className="hidden sm:block" />}
    </li>
  );
}

function Grupo({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div>
      <h3 className="mb-4 font-display text-[1.05rem] leading-snug text-paper">{titulo}</h3>
      <ul className="border-t-4 border-dotted border-accent/45">{children}</ul>
    </div>
  );
}

const SIN_URL: Record<Visibilidad, string> = {
  publico: "",
  privado: "Código privado",
  local: "Código aún no publicado",
};

export function Links() {
  return (
    <div className="grid gap-14">
      <Grupo titulo="Apps en línea">
        {PROYECTOS.filter((p) => p.demo).map((p) => (
          <Fila key={p.id} nombre={p.titulo} url={p.demo!} />
        ))}
      </Grupo>

      <Grupo titulo="Código de los proyectos">
        {PROYECTOS.map((p) => (
          <Fila
            key={p.id}
            nombre={p.titulo}
            url={urlCodigo(p)}
            nota={SIN_URL[p.visibilidad]}
          />
        ))}
      </Grupo>

      <Grupo titulo="Perfiles, CV y certificado">
        <Fila nombre="GitHub" url={PERFIL.github} />
        <Fila nombre="LinkedIn" url={PERFIL.linkedin} />
        <Fila nombre="Certificado Full Stack" detalle="4Geeks Academy" url={PERFIL.certificado4Geeks} />
        <li className="fila-menu grid items-center gap-x-6 gap-y-1 px-2 py-4 sm:grid-cols-[minmax(0,15rem)_minmax(0,1fr)_auto]">
          <span className="flex items-start gap-3 text-[1.65rem] leading-tight text-paper">
            <span aria-hidden="true" className="cursor-b mt-[0.15em]" />
            Currículum
          </span>
          <span className="text-[1.4rem] text-muted">PDF de una página</span>
          <a className="btn btn-accent btn-sm justify-self-start" href={PERFIL.cv} download>
            Descargar
          </a>
        </li>
      </Grupo>
    </div>
  );
}
