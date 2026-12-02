import { ImageResponse } from "next/og";
import { tramosFicha } from "@/components/logo-datos";

export const dynamic = "force-static";
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

const ESCALA = 9;

/** Icono de iOS: fondo oscuro con la ficha de Nico ampliada x9 en (18, 18). */
export default function Icon() {
  const tramos = tramosFicha();
  const rects = [];
  for (let i = 0; i < tramos.length; i++) {
    const t = tramos[i];
    rects.push(<rect key={i} x={t.x} y={t.y} width={t.ancho} height={1} fill={t.color} />);
  }
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", background: "#0b0c14" }}>
        <svg
          viewBox="0 0 16 16"
          width={16 * ESCALA}
          height={16 * ESCALA}
          style={{ position: "absolute", left: 18, top: 18 }}
        >
          {rects}
        </svg>
      </div>
    ),
    { ...size },
  );
}
