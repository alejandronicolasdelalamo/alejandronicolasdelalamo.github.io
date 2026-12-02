import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Genera una carpeta `out/` con HTML estático: se puede publicar en GitHub Pages, Netlify o Vercel.
  output: "export",
  // Para publicar en una subruta (GitHub Pages de un repositorio de proyecto); sin la variable, en la raíz
  basePath: process.env.NEXT_PUBLIC_BASE_PATH || undefined,
  images: { unoptimized: true },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
