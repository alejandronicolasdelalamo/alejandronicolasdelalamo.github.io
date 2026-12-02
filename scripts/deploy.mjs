// Compila el sitio y publica la carpeta out/ en la rama gh-pages de un repositorio.
// Uso: npm run deploy          (sitio principal, remoto `origin`, solo desde la rama master)
//      npm run deploy:arcade   (copia con la intro 3D, remoto `arcade`, en /portfolio-arcade)
import { execSync } from "node:child_process";
import { existsSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";

const ejecutar = (comando, opciones = {}) => execSync(comando, { stdio: "inherit", ...opciones });
const leer = (comando) => execSync(comando, { encoding: "utf8" }).trim();

const remoto = process.env.DEPLOY_REMOTE ?? "origin";
const origen = leer(`git remote get-url ${remoto}`);

// El sitio principal solo se actualiza desde master: así no se pisa por error con otra rama
if (remoto === "origin" && leer("git branch --show-current") !== "master") {
  throw new Error("El sitio principal solo se publica desde la rama master. Para la copia con intro 3D usa npm run deploy:arcade.");
}
const out = path.resolve("out");

// El sitio principal es el portfolio sin intro; la copia con intro 3D la publica deploy-arcade.mjs
if (remoto === "origin") process.env.NEXT_PUBLIC_SIN_INTRO = "1";

console.log("Compilando…");
ejecutar("npm run build");
if (!existsSync(out)) throw new Error("No se generó la carpeta out/.");

// .nojekyll evita que GitHub Pages ignore las carpetas que empiezan por guion bajo (como _next).
writeFileSync(path.join(out, ".nojekyll"), "");

// Se crea un repositorio nuevo dentro de out/ solo con lo que hay que publicar.
rmSync(path.join(out, ".git"), { recursive: true, force: true });
ejecutar("git init -q -b gh-pages", { cwd: out });
ejecutar("git add -A", { cwd: out });
ejecutar('git commit -q -m "Publicar el portfolio"', { cwd: out });
ejecutar(`git push -f "${origen}" gh-pages`, { cwd: out });
rmSync(path.join(out, ".git"), { recursive: true, force: true });

console.log("Publicado en la rama gh-pages.");
