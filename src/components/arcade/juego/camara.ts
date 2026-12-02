// Cámara en primera persona: curva del recorrido, poses fijas, mezcla entre poses y balanceo al andar.
import { CatmullRomCurve3, MathUtils, PerspectiveCamera, Vector3 } from "three";
import {
  BALANCEO,
  CURVA_RECORRIDO,
  FOV,
  MIRADA_PANTALLA,
  POSES,
  type Punto,
} from "./constantes";

export interface Pose {
  posicion: Vector3;
  objetivo: Vector3;
  /** Campo de visión vertical en grados. */
  fov: number;
}

/** Desplazamientos y giros que se suman a la pose base (radianes y metros). */
export interface Balanceo {
  x: number;
  y: number;
  alabeo: number;
  cabeceo: number;
}

/** Giro extra de mirada (ratón), en radianes. */
export interface Mirada {
  guinada: number;
  cabeceo: number;
}

export function crearPose(): Pose {
  return { posicion: new Vector3(), objetivo: new Vector3(), fov: FOV.recorrido };
}

export function crearBalanceo(): Balanceo {
  return { x: 0, y: 0, alabeo: 0, cabeceo: 0 };
}

export function crearMirada(): Mirada {
  return { guinada: 0, cabeceo: 0 };
}

// --- Easings ---

export function easeInOutCubic(t: number): number {
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeInCubic(t: number): number {
  return t * t * t;
}

/** Progreso 0..1 a partir de un tiempo transcurrido y una duración. */
export function progreso(transcurrido: number, duracion: number): number {
  return MathUtils.clamp(transcurrido / duracion, 0, 1);
}

// --- Campo de visión ---

/** FOV vertical base, ampliado en pantallas estrechas para que quepa el ancho; con tope. */
export function fovAdaptado(base: number, aspecto: number): number {
  const minimo = 2 * Math.atan(Math.tan(MathUtils.degToRad(FOV.semiAnguloMinimo)) / aspecto);
  return Math.min(FOV.tope, Math.max(base, MathUtils.radToDeg(minimo)));
}

// --- Poses ---

function fijarPunto(destino: Vector3, p: Punto): void {
  destino.set(p[0], p[1], p[2]);
}

export function poseFachada(destino: Pose, aspecto: number): void {
  fijarPunto(destino.posicion, POSES.fachada.posicion);
  fijarPunto(destino.objetivo, POSES.fachada.objetivo);
  destino.fov = fovAdaptado(FOV.recorrido, aspecto);
}

export function poseMaquina(destino: Pose, aspecto: number): void {
  fijarPunto(destino.posicion, POSES.maquina.posicion);
  fijarPunto(destino.objetivo, POSES.maquina.objetivo);
  destino.fov = fovAdaptado(FOV.maquina, aspecto);
}

/** Pose al meterse en la pantalla: mira al centro de la pantalla con un FOV algo más cerrado. */
export function poseDentro(destino: Pose, centroPantalla: Vector3, aspecto: number): void {
  fijarPunto(destino.posicion, POSES.dentro.posicion);
  destino.objetivo.copy(centroPantalla);
  destino.fov = fovAdaptado(FOV.dentro, aspecto);
}

/** Mezcla dos poses (t entre 0 y 1) y deja el resultado en `destino`. */
export function mezclarPose(a: Pose, b: Pose, t: number, destino: Pose): void {
  destino.posicion.lerpVectors(a.posicion, b.posicion, t);
  destino.objetivo.lerpVectors(a.objetivo, b.objetivo, t);
  destino.fov = MathUtils.lerp(a.fov, b.fov, t);
}

// --- Recorrido por el local ---

export interface Recorrido {
  /** Longitud total de la curva en metros. */
  largo: number;
  /** Pose a `s` metros del inicio; a partir del 70 % la mirada baja a la pantalla. */
  poseEn(s: number, centroPantalla: Vector3, aspecto: number, destino: Pose): void;
}

export function crearRecorrido(): Recorrido {
  const puntos: Vector3[] = [];
  for (let i = 0; i < CURVA_RECORRIDO.length; i++) {
    const p = CURVA_RECORRIDO[i];
    puntos.push(new Vector3(p[0], p[1], p[2]));
  }
  const curva = new CatmullRomCurve3(puntos, false, "centripetal");
  const largo = curva.getLength();
  const adelante = new Vector3();

  return {
    largo,
    poseEn(s, centroPantalla, aspecto, destino) {
      const sc = MathUtils.clamp(s, 0, largo);
      curva.getPointAt(sc / largo, destino.posicion);
      const sAdelante = Math.min(largo, sc + MIRADA_PANTALLA.distanciaAdelante);
      curva.getPointAt(sAdelante / largo, adelante);
      const tramo = (sc / largo - MIRADA_PANTALLA.desdeFraccion) / (1 - MIRADA_PANTALLA.desdeFraccion);
      const peso = easeInOutCubic(MathUtils.clamp(tramo, 0, 1));
      destino.objetivo.lerpVectors(adelante, centroPantalla, peso);
      destino.fov = fovAdaptado(FOV.recorrido, aspecto);
    },
  };
}

// --- Balanceo y aplicación a la cámara ---

/** Balanceo según la distancia recorrida y la intensidad k (0..1, proporcional a la velocidad). */
export function calcularBalanceo(distancia: number, k: number, destino: Balanceo): void {
  const fase = (2 * Math.PI * distancia) / BALANCEO.periodo;
  destino.x = BALANCEO.lateral * k * Math.sin(fase);
  destino.y = BALANCEO.alturaVertical * k * Math.sin(2 * fase);
  destino.alabeo = MathUtils.degToRad(BALANCEO.alabeoGrados) * k * Math.sin(fase);
  destino.cabeceo =
    MathUtils.degToRad(BALANCEO.cabeceoGrados) * k * Math.sin(2 * fase + BALANCEO.desfaseCabeceo);
}

/** Coloca la cámara en la pose, sumando balanceo y mirada, y actualiza su FOV y matrices. */
export function aplicarPose(camara: PerspectiveCamera, pose: Pose, balanceo: Balanceo, mirada: Mirada): void {
  camara.position.set(pose.posicion.x + balanceo.x, pose.posicion.y + balanceo.y, pose.posicion.z);
  camara.lookAt(pose.objetivo);
  camara.rotateY(mirada.guinada);
  camara.rotateX(mirada.cabeceo + balanceo.cabeceo);
  camara.rotateZ(balanceo.alabeo);
  if (camara.fov !== pose.fov) {
    camara.fov = pose.fov;
    camara.updateProjectionMatrix();
  }
  camara.updateMatrixWorld();
}
