// Publica la copia con la intro 3D en el repositorio `arcade`, que cuelga de /portfolio-arcade.
// Uso: npm run deploy:arcade
import { execSync } from "node:child_process";

process.env.DEPLOY_REMOTE = "arcade";
process.env.NEXT_PUBLIC_BASE_PATH = "/portfolio-arcade";
process.env.NEXT_PUBLIC_SIN_INTRO = "0";
execSync("node scripts/deploy.mjs", { stdio: "inherit", env: process.env });
