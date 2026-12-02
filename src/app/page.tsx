import { ArcadeIntro, VolverASala } from "@/components/arcade/arcade-intro";
import { SIN_INTRO } from "@/lib/ruta";
import { IntroProvider } from "@/components/arcade/intro-context";
import { Contact } from "@/components/contact";
import { CrtFrame } from "@/components/crt-frame";
import { Hero } from "@/components/hero";
import { Links } from "@/components/links";
import { Profile } from "@/components/profile";
import { Projects } from "@/components/projects";
import { SectionHead } from "@/components/section-head";
import { SiteHeader } from "@/components/site-header";
import { Skills } from "@/components/skills";
import { SoftSkills } from "@/components/soft-skills";
import { Timeline } from "@/components/timeline";
import { PERFIL } from "@/data/portfolio";

const SECCION = "py-[clamp(72px,9vw,120px)]";
const BANDA = "banda";
const CONTENEDOR = "mx-auto max-w-[1320px] px-5 sm:px-10";

// Deja #pagina inert desde el primer pintado, antes de hidratar, mientras la intro está activa.
// Si la intro se salta, el script del <head> ya dejó data-intro="fuera" y no hace nada.
const SCRIPT_INERT = `if(document.documentElement.dataset.intro==="dentro")document.getElementById("pagina").setAttribute("inert","")`;

export default function Home() {
  return (
    <IntroProvider>
      {/* Overlay de la intro: primero en el DOM para que el Tab llegue antes a «Saltar la intro» */}
      {!SIN_INTRO && <ArcadeIntro />}
      <CrtFrame />
      {/* #pagina queda inert mientras dura la intro: el script de debajo lo marca antes de hidratar, de ahí suppressHydrationWarning */}
      <div id="pagina" suppressHydrationWarning>
        <SiteHeader />
        {/* overflow-x-clip: el abanico de la portada entra volando desde fuera */}
        <main className="overflow-x-clip">
          <div id="inicio">
            <Hero />
          </div>

          <section id="perfil" aria-labelledby="t-perfil" className={`${SECCION} ${BANDA}`}>
            <div className={CONTENEDOR}>
              <SectionHead id="t-perfil" title="Perfil" />
              <Profile />
            </div>
          </section>

          <Projects />

          <section id="trayectoria" aria-labelledby="t-tray" className={`${SECCION} ${BANDA}`}>
            <div className={CONTENEDOR}>
              <SectionHead id="t-tray" title="Trayectoria" />
              <Timeline />
            </div>
          </section>

          <section id="dominio" aria-labelledby="t-dominio" className={SECCION}>
            <div className={CONTENEDOR}>
              <SectionHead id="t-dominio" title="Qué domino" />
              <Skills />
              <SoftSkills />
            </div>
          </section>

          <section id="enlaces" aria-labelledby="t-enlaces" className={`${SECCION} ${BANDA}`}>
            <div className={CONTENEDOR}>
              <SectionHead id="t-enlaces" title="Enlaces" />
              <Links />
            </div>
          </section>

          <Contact />
        </main>

        <footer className="border-t-4 border-shade bg-ink text-[1.3rem] text-muted">
          <div className="mx-auto flex max-w-[1320px] flex-wrap items-center justify-between gap-x-6 gap-y-2 px-5 py-6 sm:px-10">
            <span>© {new Date().getFullYear()} {PERFIL.nombreCompleto}</span>
            <span>
              Código de esta web en{" "}
              <a className="text-accent-text underline decoration-2 underline-offset-4 hover:text-paper" href={`${PERFIL.github}/alejandronicolasdelalamo.github.io`} target="_blank" rel="noopener noreferrer">
                GitHub
              </a>
            </span>
            {!SIN_INTRO && <VolverASala />}
          </div>
        </footer>
      </div>
      <script dangerouslySetInnerHTML={{ __html: SCRIPT_INERT }} />
    </IntroProvider>
  );
}
