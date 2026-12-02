# Portfolio de Alejandro Nicolás

Web personal con mis proyectos, mi trayectoria y mi CV. Hecha con Next.js (exportación estática), React, Tailwind CSS y Motion.

**Web publicada:** https://alejandronicolasdelalamo.github.io

**Versión con intro 3D:** https://alejandronicolasdelalamo.github.io/portfolio-arcade/

![Fachada del salón recreativo de la intro](docs/fachada.jpg)

## Intro 3D (versión arcade)

Antes del portfolio hay un recorrido en primera persona por un salón recreativo de los 80, hecho con three.js: se abren las puertas, se camina hasta la máquina del fondo, se pulsa START y se entra a la pantalla, que es el portfolio. Se puede saltar desde el primer momento. Los modelos y las texturas se generan con código (texturas procedimentales y unas pocas texturas CC0 de ambientCG); el diseño partió de un boceto en Figma.

La intro está en `src/components/arcade/`. Si el equipo no tiene WebGL o va muy justo, se muestra un póster en SVG y el portfolio funciona igual.

## Cómo se usa

```bash
npm install
npm run dev      # desarrollo en http://localhost:3000
npm run build    # genera la carpeta out/ (HTML estático)
npm run deploy        # portfolio sin intro: compila y publica out/ en gh-pages (solo desde master)
npm run deploy:arcade # publica la versión con intro 3D en /portfolio-arcade
```

## Dónde se cambia cada cosa

| Qué | Dónde |
|---|---|
| Datos, textos, historia, proyectos y trayectoria | `src/data/portfolio.ts` |
| Colores y fuentes | `src/app/globals.css` y `src/app/layout.tsx` |
| Capturas de los proyectos | `public/projects/` (WebP) |
| Foto y CV | `public/yo.webp` y `public/CV_Alejandro_Nicolas_del_Alamo.pdf` |

Para añadir un proyecto, copia uno de la lista `PROYECTOS` en `src/data/portfolio.ts` y cambia sus campos. Las tarjetas, la matriz de tecnologías y la lista de enlaces se actualizan solas.

## Publicación

GitHub Pages sirve la rama `gh-pages`. El script `scripts/deploy.mjs` compila el sitio y sube el contenido de `out/` a esa rama.
