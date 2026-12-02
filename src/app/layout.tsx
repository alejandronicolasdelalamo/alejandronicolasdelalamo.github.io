import type { Metadata, Viewport } from "next";
import { Bungee_Inline, Press_Start_2P, Silkscreen, VT323 } from "next/font/google";
import "lenis/dist/lenis.css";
import "./globals.css";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SuitDefs } from "@/components/suit";
import { PERFIL, SITIO } from "@/data/portfolio";
import { BASE, SIN_INTRO } from "@/lib/ruta";

// Fuentes alojadas por Next: sin parpadeo ni saltos de layout.
const pressStart = Press_Start_2P({ subsets: ["latin"], variable: "--font-press", weight: "400", display: "swap" }); // títulos
const vt323 = VT323({ subsets: ["latin"], variable: "--font-vt", weight: "400", display: "swap" }); // texto corrido
const bungeeInline = Bungee_Inline({ subsets: ["latin"], variable: "--font-bungee-inline", weight: "400", display: "swap" });
const silkscreen = Silkscreen({ subsets: ["latin"], variable: "--font-silkscreen", weight: "400", display: "swap" });

// La imagen para compartir sale de app/opengraph-image.tsx y los iconos de app/icon.svg y app/apple-icon.tsx.
export const metadata: Metadata = {
  metadataBase: new URL(SITIO.url),
  title: SITIO.titulo,
  description: SITIO.descripcion,
  authors: [{ name: PERFIL.nombreCompleto, url: SITIO.url }],
  alternates: { canonical: "/" },
  // La copia publicada en una subruta no se indexa: el sitio principal sigue siendo el de la raíz
  robots: BASE ? { index: false, follow: false } : undefined,
  openGraph: {
    type: "profile",
    url: "/",
    siteName: PERFIL.nombre,
    title: SITIO.titulo,
    description: "Proyectos de Android, backend, web y juegos, con su código, sus tecnologías y mi CV.",
    locale: "es_ES",
  },
  twitter: { card: "summary_large_image", title: SITIO.titulo, description: SITIO.descripcion },
};

export const viewport: Viewport = { themeColor: "#0c0a10", colorScheme: "dark" };

// Datos estructurados para buscadores: quién soy y dónde están mis perfiles.
const PERSONA = {
  "@context": "https://schema.org",
  "@type": "Person",
  name: PERFIL.nombreCompleto,
  jobTitle: PERFIL.rol,
  url: SITIO.url,
  image: `${SITIO.url}/yo.webp`,
  address: { "@type": "PostalAddress", addressLocality: "Madrid", addressCountry: "ES" },
  alumniOf: ["Ilerna", "4Geeks Academy"],
  sameAs: [PERFIL.github, PERFIL.linkedin],
};

// Se ejecuta antes del primer pintado: decide si se enseña la intro (data-intro="dentro") o se salta ("fuera")
// cuando hay hash en la URL o la persona prefiere menos movimiento. En cualquier otro caso la intro sale siempre.
const SCRIPT_INTRO = SIN_INTRO
  ? `document.documentElement.dataset.intro="fuera"`
  : `(function(){var d=document.documentElement,f=false;try{f=location.hash.length>1}catch(e){}try{f=f||matchMedia("(prefers-reduced-motion: reduce)").matches}catch(e){}d.dataset.intro=f?"fuera":"dentro"})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" suppressHydrationWarning className={`${pressStart.variable} ${vt323.variable} ${bungeeInline.variable} ${silkscreen.variable} antialiased`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_INTRO }} />
      </head>
      <body>
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(PERSONA) }} />
        <SuitDefs />
        <SmoothScroll />
        {children}
      </body>
    </html>
  );
}
