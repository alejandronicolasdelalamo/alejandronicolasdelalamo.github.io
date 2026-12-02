import { ImageResponse } from "next/og";
import { tramosFicha } from "@/components/logo-datos";

export const dynamic = "force-static";
export const alt = "Alejandro Nicolás, desarrollador multiplataforma en formación";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const ESCALA = 20;

/** Imagen para compartir: la ficha a la izquierda y el nombre con el lema a la derecha. */
export default function Image() {
  const tramos = tramosFicha();
  const rects = [];
  for (let i = 0; i < tramos.length; i++) {
    const t = tramos[i];
    rects.push(<rect key={i} x={t.x} y={t.y} width={t.ancho} height={1} fill={t.color} />);
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0c0a10" }}>
        <svg
          viewBox="0 0 16 16"
          width={16 * ESCALA}
          height={16 * ESCALA}
          style={{ position: "absolute", left: 120, top: 155 }}
        >
          {rects}
        </svg>
        <div style={{ position: "absolute", left: 520, top: 190, display: "flex", flexDirection: "column" }}>
          <div style={{ fontSize: 64, fontWeight: 700, color: "#ece4d4" }}>ALEJANDRO NICOLÁS</div>
          <div style={{ fontSize: 32, color: "#b3a4cf", marginTop: 24 }}>Portfolio · DAM</div>
          <div style={{ fontSize: 28, color: "#c9a86a", marginTop: 40 }}>PULSA START</div>
        </div>
      </div>
    ),
    { ...size },
  );
}
