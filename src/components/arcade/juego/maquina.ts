// Máquina recreativa protagonista, construida con primitivas y texturas de canvas suaves.
// Convención: el grupo tiene el origen en el suelo y la trasera en z = TRASERA_Z; z local = d.
import {
  BoxGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  CircleGeometry,
  Color,
  CylinderGeometry,
  ExtrudeGeometry,
  Group,
  InstancedMesh,
  LatheGeometry,
  Mesh,
  MeshBasicMaterial,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PlaneGeometry,
  RingGeometry,
  Shape,
  SphereGeometry,
  TubeGeometry,
  Vector2,
  Vector3,
  type BufferGeometry,
  type Material,
  type Texture,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { cargarPBR, type JuegoPBR } from "./cargador-pbr";
import {
  crearTexturaSuave,
  dibujarLuzMonedas,
  dibujarMarquesina,
  dibujarPanelMandos,
  esperarFuenteBungee,
  texturaMetalColor,
  texturaNormalCaucho,
  texturaNormalTornillo,
  texturasLateral,
  texturasRejilla,
  type Dibujo,
} from "./maquina-arte";
import {
  ALTAVOZ,
  BISEL,
  BOTON_1P,
  BOTON_2P,
  BOTONES,
  COLOR,
  DESPLAZAMIENTO_J2,
  EMISIVA,
  JOYSTICK,
  LATERAL,
  MARQUESINA,
  MONEDERO,
  MOLDURA,
  PALANCA,
  PANEL,
  PANTALLA,
  PBR,
  PULSADOR,
  RADIO_2P,
  RADIO_BOTON,
  RADIO_START,
  REDONDEO,
  RUGOSIDAD,
  TORNILLO,
  TORNILLOS_PANEL,
  TORNILLOS_PLACA,
  type PosicionPanel,
} from "./maquina-constantes";
import { crearCristalCRT, PantallaMaquina, type CristalCRT } from "./pantalla";
import { TRASERA_Z } from "./plano";
import type { Maquina } from "./tipos";

const GRADO = Math.PI / 180;
const FRECUENCIA_HALO = 1.2;
const BISEL_LATERAL = 0.01;
/** Cuánto se enciende la luz interior del START al resaltarlo, además del brillo base. */
const AMPLITUD_LUZ_START = 1.5;
/** Caja de impacto del START: tamaño y altura sobre el panel. */
const HITBOX = { ancho: 0.18, alto: 0.12, fondo: 0.1, altura: 0.03 } as const;

interface Liberable {
  dispose(): void;
}

/** Recursos creados que hay que liberar y texturas que se repintan cuando llega la fuente. */
interface Recursos {
  liberables: Liberable[];
  repintables: { textura: CanvasTexture; dibujar: Dibujo }[];
  /** Texturas PBR compartidas (las libera el motor con liberarPBR, no se destruyen aquí). */
  metal: JuegoPBR;
  /** Texturas procedimentales de la caché común (se liberan con liberarTexturasProc). */
  metalColor: Texture;
  caucho: Texture;
  tornillo: Texture;
}

function registrar<T extends Liberable>(rec: Recursos, recurso: T): T {
  rec.liberables.push(recurso);
  return recurso;
}

function crearArte(rec: Recursos, ancho: number, alto: number, dibujar: Dibujo): CanvasTexture {
  const textura = registrar(rec, crearTexturaSuave(ancho, alto, dibujar));
  rec.repintables.push({ textura, dibujar });
  return textura;
}

function crearMaterial(rec: Recursos, color: number, rugosidad: number): MeshStandardMaterial {
  return registrar(rec, new MeshStandardMaterial({ color, roughness: rugosidad, metalness: 0 }));
}

/** Pintura satinada con el relieve y la rugosidad de una textura PBR (sin su color: manda el color pedido). */
function crearPintado(rec: Recursos, color: number, rugosidad: number, juego: JuegoPBR, escalaNormal: number): MeshStandardMaterial {
  return registrar(
    rec,
    new MeshStandardMaterial({
      color,
      roughness: rugosidad,
      metalness: 0,
      normalMap: juego.normal,
      normalScale: new Vector2(escalaNormal, escalaNormal),
      roughnessMap: juego.rough,
    }),
  );
}

/** Metal cepillado con las texturas de metal y los roces procedimentales como color. */
function crearMetal(rec: Recursos, color: number, rugosidad: number, metalicidad: number): MeshStandardMaterial {
  const material = crearPintado(rec, color, rugosidad, rec.metal, PBR.normalMetal);
  material.metalness = metalicidad;
  material.map = rec.metalColor;
  return material;
}

/** Goma negra con grano fino. */
function crearCaucho(rec: Recursos): MeshStandardMaterial {
  return registrar(
    rec,
    new MeshStandardMaterial({
      color: COLOR.caucho,
      roughness: RUGOSIDAD.caucho,
      metalness: 0,
      normalMap: rec.caucho,
      normalScale: new Vector2(PBR.normalCaucho, PBR.normalCaucho),
    }),
  );
}

/** Caja con las aristas redondeadas. */
function crearCajaRedonda(rec: Recursos, ancho: number, alto: number, fondo: number, radio: number = REDONDEO.radio): RoundedBoxGeometry {
  return registrar(rec, new RoundedBoxGeometry(ancho, alto, fondo, REDONDEO.segmentos, radio));
}

function repintar(textura: CanvasTexture, dibujar: Dibujo): void {
  const canvas = textura.image as HTMLCanvasElement;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  dibujar(ctx, canvas.width, canvas.height);
  textura.needsUpdate = true;
}

const auxiliar = new Object3D();

/** Una sola malla instanciada con las posiciones dadas (y un color por instancia si se pasan). */
function crearInstancias(
  rec: Recursos,
  padre: Object3D,
  geometria: BufferGeometry,
  material: Material,
  posiciones: readonly Vector3[],
  colores?: readonly Color[],
): InstancedMesh {
  const malla = registrar(rec, new InstancedMesh(geometria, material, posiciones.length));
  for (let i = 0; i < posiciones.length; i++) {
    auxiliar.position.copy(posiciones[i]);
    auxiliar.updateMatrix();
    malla.setMatrixAt(i, auxiliar.matrix);
    if (colores) malla.setColorAt(i, colores[i]);
  }
  padre.add(malla);
  return malla;
}

/** Perfil lateral (d, y) de la máquina. */
function crearPerfilLateral(): Shape {
  const forma = new Shape();
  forma.moveTo(0, 0);
  forma.lineTo(0.72, 0);
  forma.lineTo(0.72, 0.8);
  forma.lineTo(0.88, 0.85);
  forma.lineTo(0.88, 0.93);
  forma.lineTo(0.6, 0.99);
  forma.quadraticCurveTo(0.49, 1.25, 0.52, 1.5);
  forma.lineTo(0.55, 1.64);
  forma.lineTo(0.55, 1.78);
  forma.quadraticCurveTo(0.55, 1.85, 0.42, 1.85);
  forma.lineTo(0, 1.85);
  forma.closePath();
  return forma;
}

/** Profundidad d del frente inclinado del bisel a una altura y. */
function frenteBisel(y: number): number {
  return BISEL.centroD - Math.tan(BISEL.grados * GRADO) * (y - BISEL.centroY);
}

/** Perfil del cuerpo negro: igual que el lateral, pero con el frente recto e inclinado donde va el bisel. */
function crearPerfilCuerpo(): Shape {
  const forma = new Shape();
  forma.moveTo(0, 0);
  forma.lineTo(0.72, 0);
  forma.lineTo(0.72, 0.8);
  forma.lineTo(0.88, 0.85);
  forma.lineTo(0.88, 0.92);
  forma.lineTo(frenteBisel(0.98), 0.98);
  forma.lineTo(frenteBisel(1.52), 1.52);
  forma.lineTo(0.55, 1.64);
  forma.lineTo(0.55, 1.78);
  forma.quadraticCurveTo(0.55, 1.85, 0.42, 1.85);
  forma.lineTo(0, 1.85);
  forma.closePath();
  return forma;
}

/** Extruye un perfil (d, y) a lo ancho (con canto suavizado si bisel > 0) y lo centra en x = 0, con d sobre el eje z. */
function extruirLateralmente(perfil: Shape, grosor: number, bisel: number): ExtrudeGeometry {
  const profundidad = grosor - 2 * bisel;
  const geometria = new ExtrudeGeometry(perfil, {
    depth: profundidad,
    curveSegments: 16,
    bevelEnabled: bisel > 0,
    bevelThickness: bisel,
    bevelSize: bisel,
    bevelOffset: -bisel,
    bevelSegments: 4,
  });
  geometria.rotateY(-Math.PI / 2);
  geometria.translate(profundidad / 2, 0, 0);
  return geometria;
}

/** Moldura de goma (T-molding) que sigue el contorno del lateral; se centra en su plano medio y asoma por el canto. */
function crearGeometriaMoldura(rec: Recursos, perfil: Shape): TubeGeometry {
  const muestras = perfil.getSpacedPoints(MOLDURA.muestras);
  // El último punto de un contorno cerrado repite el primero
  muestras.pop();
  const puntos: Vector3[] = [];
  for (let i = 0; i < muestras.length; i++) {
    puntos.push(new Vector3(0, muestras[i].y, muestras[i].x));
  }
  const curva = new CatmullRomCurve3(puntos, true, "centripetal");
  return registrar(rec, new TubeGeometry(curva, MOLDURA.muestras * 2, MOLDURA.radio, MOLDURA.segmentosRadiales, true));
}

function construirLaterales(rec: Recursos, grupo: Group, matCaucho: MeshStandardMaterial): void {
  const perfil = crearPerfilLateral();
  const geometria = registrar(rec, extruirLateralmente(perfil, LATERAL.grosor, BISEL_LATERAL));
  const geometriaMoldura = crearGeometriaMoldura(rec, perfil);
  // El color ya lleva el vinilo pintado: el material no lo tiñe
  const texturas = texturasLateral();
  const material = registrar(
    rec,
    new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0,
      map: texturas.color,
      normalMap: texturas.normal,
      normalScale: new Vector2(PBR.normalLateral, PBR.normalLateral),
      roughnessMap: texturas.rough,
    }),
  );
  const lados = [-LATERAL.x, LATERAL.x];
  for (let i = 0; i < lados.length; i++) {
    const lateral = new Mesh(geometria, material);
    lateral.position.x = lados[i];
    lateral.castShadow = true;
    lateral.add(new Mesh(geometriaMoldura, matCaucho));
    grupo.add(lateral);
  }
}

function construirCuerpo(rec: Recursos, grupo: Group, matCuerpo: MeshStandardMaterial): void {
  const geometria = registrar(rec, extruirLateralmente(crearPerfilCuerpo(), LATERAL.anchoInterior, 0));
  const cuerpo = new Mesh(geometria, matCuerpo);
  cuerpo.castShadow = true;
  grupo.add(cuerpo);
}

/** Bisel de revolución con labio y pared interior; la rejilla va hundida al fondo. El eje queda sobre z. */
function crearGeometriaBiselAltavoz(rec: Recursos): LatheGeometry {
  const r = ALTAVOZ.radio;
  const l = ALTAVOZ.largo;
  const perfil = [
    new Vector2(r, 0),
    new Vector2(r, l * 0.88),
    new Vector2(r * ALTAVOZ.labioExterior, l),
    new Vector2(r * ALTAVOZ.radioRejilla, l * 0.88),
    new Vector2(r * ALTAVOZ.radioRejilla, l * ALTAVOZ.hundimientoRejilla),
  ];
  const geometria = registrar(rec, new LatheGeometry(perfil, ALTAVOZ.lados));
  geometria.rotateX(Math.PI / 2);
  return geometria;
}

function construirAltavoces(rec: Recursos, grupo: Group): void {
  const texturas = texturasRejilla();
  const matAro = crearMaterial(rec, COLOR.aro, RUGOSIDAD.cuerpo);
  const matRejilla = registrar(
    rec,
    new MeshStandardMaterial({
      color: 0xffffff,
      roughness: 1,
      metalness: 0.6,
      map: texturas.color,
      normalMap: texturas.normal,
      normalScale: new Vector2(PBR.normalRejilla, PBR.normalRejilla),
      roughnessMap: texturas.rough,
    }),
  );
  const rejilla = registrar(rec, new CircleGeometry(ALTAVOZ.radio * ALTAVOZ.radioRejilla, ALTAVOZ.lados));
  rejilla.translate(0, 0, ALTAVOZ.largo * ALTAVOZ.hundimientoRejilla);
  const posiciones = [new Vector3(-ALTAVOZ.x, ALTAVOZ.y, MARQUESINA.d), new Vector3(ALTAVOZ.x, ALTAVOZ.y, MARQUESINA.d)];
  crearInstancias(rec, grupo, crearGeometriaBiselAltavoz(rec), matAro, posiciones);
  crearInstancias(rec, grupo, rejilla, matRejilla, posiciones);
}

function construirMarquesina(rec: Recursos, grupo: Group): void {
  // Marquesina retroiluminada: el mismo dibujo como color y como emisivo
  const arte = crearArte(rec, 512, 280, dibujarMarquesina);
  const matArte = registrar(
    rec,
    new MeshStandardMaterial({ map: arte, emissiveMap: arte, emissive: 0xffffff, emissiveIntensity: EMISIVA.marquesina, roughness: 0.5, metalness: 0 }),
  );
  const plano = new Mesh(registrar(rec, new PlaneGeometry(MARQUESINA.ancho, MARQUESINA.alto)), matArte);
  plano.position.set(0, MARQUESINA.y, MARQUESINA.d + 0.003);
  grupo.add(plano);
}

/** Bisel hundido con su marco y la pantalla emisiva. Devuelve la pantalla y su malla. */
function construirMonitor(rec: Recursos, grupo: Group, matCuerpo: MeshStandardMaterial): { pantalla: PantallaMaquina; malla: Mesh; cristal: CristalCRT } {
  const monitor = new Group();
  monitor.position.set(0, BISEL.centroY, BISEL.centroD);
  monitor.rotation.x = -BISEL.grados * GRADO;
  grupo.add(monitor);

  const matBisel = registrar(
    rec,
    new MeshStandardMaterial({ color: COLOR.bisel, roughness: RUGOSIDAD.bisel, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 }),
  );
  const bisel = new Mesh(registrar(rec, new PlaneGeometry(BISEL.ancho, BISEL.alto)), matBisel);
  bisel.position.z = 0.002;
  monitor.add(bisel);

  // Marco que sobresale: da la sensación de que el bisel está hundido
  const grosorMarco = 0.03;
  const horizontal = crearCajaRedonda(rec, BISEL.ancho + grosorMarco * 2, grosorMarco, 0.02, 0.008);
  const vertical = crearCajaRedonda(rec, grosorMarco, BISEL.alto, 0.02, 0.008);
  const mitadAncho = BISEL.ancho / 2 + grosorMarco / 2;
  const mitadAlto = BISEL.alto / 2 + grosorMarco / 2;
  const piezas: [RoundedBoxGeometry, number, number][] = [
    [horizontal, 0, mitadAlto],
    [horizontal, 0, -mitadAlto],
    [vertical, mitadAncho, 0],
    [vertical, -mitadAncho, 0],
  ];
  for (let i = 0; i < piezas.length; i++) {
    const marco = new Mesh(piezas[i][0], matCuerpo);
    marco.position.set(piezas[i][1], piezas[i][2], 0.004);
    monitor.add(marco);
  }

  // Pantalla: cristal abombado de CRT con el juego como emisivo HDR y clearcoat que refleja el entorno
  const pantalla = new PantallaMaquina();
  const cristal = crearCristalCRT(pantalla, PANTALLA.ancho, PANTALLA.alto, EMISIVA.pantalla, RUGOSIDAD.pantalla);
  registrar(rec, cristal.geometria);
  registrar(rec, cristal.material);
  cristal.malla.position.z = 0.005;
  monitor.add(cristal.malla);
  return { pantalla, malla: cristal.malla, cristal };
}

/** Elementos del panel que luego se animan o se pulsan. */
interface PartesPanel {
  boton1P: Mesh;
  hitbox: Mesh;
  halo: Mesh;
  matBoton1P: MeshPhysicalMaterial;
  matHalo: MeshStandardMaterial;
  matLuzStart: MeshBasicMaterial;
  colorLuzStart: Color;
}

/** Posición en el panel: u desde el centro, v desde el borde frontal, altura sobre la cara superior. */
function posicionPanel(u: number, v: number, altura: number): Vector3 {
  return new Vector3(u, PANEL.grosor / 2 + altura, PANEL.fondo / 2 - v);
}

function colocarEnPanel(objeto: Mesh, posicion: PosicionPanel, altura: number): void {
  objeto.position.copy(posicionPanel(posicion[0], posicion[1], altura));
}

/** Fuelle de goma del joystick: cono con pliegues ondulados (revolución). */
function crearGeometriaFuelle(rec: Recursos): LatheGeometry {
  const perfil: Vector2[] = [];
  for (let i = 0; i <= JOYSTICK.puntosFuelle; i++) {
    const t = i / JOYSTICK.puntosFuelle;
    const cono = JOYSTICK.radioFuelleAlto + (JOYSTICK.radioFuelle - JOYSTICK.radioFuelleAlto) * Math.pow(1 - t, 1.5);
    const pliegue = JOYSTICK.amplitudPliegue * Math.sin(t * JOYSTICK.pliegues * 2 * Math.PI);
    perfil.push(new Vector2(cono + pliegue, JOYSTICK.alturaFuelle * t));
  }
  return registrar(rec, new LatheGeometry(perfil, JOYSTICK.segmentos));
}

/** Guardapolvo: plato de goma abombado con un agujero para el vástago. */
function crearGeometriaGuardapolvo(rec: Recursos): LatheGeometry {
  const r = JOYSTICK.radioGuardapolvo;
  const h = JOYSTICK.alturaGuardapolvo;
  const perfil = [new Vector2(r, 0), new Vector2(r * 0.92, h * 0.4), new Vector2(r * 0.5, h * 0.85), new Vector2(JOYSTICK.radioFuelle, h)];
  return registrar(rec, new LatheGeometry(perfil, JOYSTICK.segmentos));
}

/** Dos joysticks con bola brillante, vástago cromado, fuelle de goma y guardapolvo (4 mallas instanciadas). */
function construirPalancas(rec: Recursos, panel: Group): void {
  const bases = [
    posicionPanel(PALANCA[0], PALANCA[1], 0),
    posicionPanel(PALANCA[0] + DESPLAZAMIENTO_J2, PALANCA[1], 0),
  ];
  const matCaucho = crearCaucho(rec);
  const matCromo = registrar(rec, new MeshStandardMaterial({ color: COLOR.cromo, roughness: RUGOSIDAD.cromo, metalness: 1 }));
  const matBola = registrar(
    rec,
    new MeshPhysicalMaterial({ color: 0xffffff, roughness: RUGOSIDAD.bola, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.1 }),
  );

  const vastago = registrar(rec, new CylinderGeometry(JOYSTICK.radioVastago, JOYSTICK.radioVastago, JOYSTICK.alturaVastago, JOYSTICK.segmentosVastago));
  vastago.translate(0, JOYSTICK.alturaVastago / 2, 0);
  const bola = registrar(rec, new SphereGeometry(JOYSTICK.radioBola, JOYSTICK.segmentos, JOYSTICK.segmentosBola));
  bola.translate(0, JOYSTICK.alturaBola, 0);

  const sobreArandela: Vector3[] = [];
  for (let i = 0; i < bases.length; i++) {
    sobreArandela.push(posicionPanel(bases[i].x, PALANCA[1], PULSADOR.arandelaBase));
  }
  crearInstancias(rec, panel, crearGeometriaFuelle(rec), matCaucho, bases);
  crearInstancias(rec, panel, vastago, matCromo, bases);
  crearInstancias(rec, panel, crearGeometriaGuardapolvo(rec), matCaucho, sobreArandela);
  crearInstancias(rec, panel, bola, matBola, bases, [new Color(COLOR.botonBlanco), new Color(COLOR.botonAzul)]);
}

/** Geometrías de un pulsador de radio y altura dados: cápsula abombada, copa oscura, arandela y disco de luz interior. */
interface GeometriasPulsador {
  capsula: LatheGeometry;
  copa: LatheGeometry;
  arandela: LatheGeometry;
  luz: CircleGeometry;
}

function crearGeometriasPulsador(rec: Recursos, radio: number, altura: number): GeometriasPulsador {
  const capsula = [
    new Vector2(radio, 0),
    new Vector2(radio, altura * 0.45),
    new Vector2(radio * 0.92, altura * 0.78),
    new Vector2(radio * 0.6, altura * 0.97),
    new Vector2(0, altura),
  ];
  const radioCopa = radio * PULSADOR.copaHolgura;
  const alturaCopa = altura * PULSADOR.copaAltura;
  const copa = [new Vector2(radioCopa, 0), new Vector2(radioCopa, alturaCopa), new Vector2(radio * 0.97, alturaCopa)];
  const radioArandela = radio * PULSADOR.arandelaAncho;
  const grosor = PULSADOR.arandelaAltura;
  const arandela = [
    new Vector2(radioArandela, 0),
    new Vector2(radioArandela * 0.96, grosor * 0.6),
    new Vector2(radioCopa * 1.1, grosor),
    new Vector2(radioCopa, grosor * 0.75),
  ];
  const luz = new CircleGeometry(radio * PULSADOR.luzRadio, PULSADOR.segmentosLuz);
  luz.rotateX(-Math.PI / 2);
  luz.translate(0, altura * PULSADOR.luzAltura, 0);
  return {
    capsula: registrar(rec, new LatheGeometry(capsula, PULSADOR.segmentos)),
    copa: registrar(rec, new LatheGeometry(copa, PULSADOR.segmentos)),
    arandela: registrar(rec, new LatheGeometry(arandela, PULSADOR.segmentos)),
    luz: registrar(rec, luz),
  };
}

/** Cápsula translúcida con clearcoat; el color y la emisión interior los pone quien la usa. */
function crearMaterialCapsula(rec: Recursos, color: number): MeshPhysicalMaterial {
  return registrar(
    rec,
    new MeshPhysicalMaterial({
      color,
      transparent: true,
      opacity: PULSADOR.opacidad,
      roughness: RUGOSIDAD.capsula,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.1,
    }),
  );
}

/** Un pulsador suelto (START o 2P): devuelve la cápsula, que es la pieza ancla. */
function construirPulsador(
  rec: Recursos,
  panel: Group,
  posicion: PosicionPanel,
  radio: number,
  altura: number,
  matCapsula: MeshPhysicalMaterial,
  matLuz: MeshBasicMaterial,
  matCopa: MeshStandardMaterial,
  matArandela: MeshStandardMaterial,
): Mesh {
  const geometrias = crearGeometriasPulsador(rec, radio, altura);
  const capsula = new Mesh(geometrias.capsula, matCapsula);
  colocarEnPanel(capsula, posicion, PULSADOR.profundidadBase);
  const luz = new Mesh(geometrias.luz, matLuz);
  colocarEnPanel(luz, posicion, PULSADOR.profundidadBase);
  const copa = new Mesh(geometrias.copa, matCopa);
  colocarEnPanel(copa, posicion, PULSADOR.copaBase);
  const arandela = new Mesh(geometrias.arandela, matArandela);
  colocarEnPanel(arandela, posicion, PULSADOR.arandelaBase);
  panel.add(luz, copa, arandela, capsula);
  return capsula;
}

/** Doce botones de acción (seis por jugador) en cuatro mallas instanciadas. */
function construirBotones(rec: Recursos, panel: Group, matCopa: MeshStandardMaterial, matArandela: MeshStandardMaterial): void {
  const geometrias = crearGeometriasPulsador(rec, RADIO_BOTON, PULSADOR.alturaGeneral);
  const matCapsula = crearMaterialCapsula(rec, 0xffffff);
  const matLuz = registrar(rec, new MeshBasicMaterial({ color: 0xffffff }));
  const jugadores = [new Color(COLOR.botonBlanco), new Color(COLOR.botonAzul)];
  const desplazamientos = [0, DESPLAZAMIENTO_J2];
  const posiciones: Vector3[] = [];
  const sobreArandela: Vector3[] = [];
  const sobreCopa: Vector3[] = [];
  const colores: Color[] = [];
  const luces: Color[] = [];
  for (let j = 0; j < jugadores.length; j++) {
    for (let i = 0; i < BOTONES.length; i++) {
      const u = BOTONES[i][0] + desplazamientos[j];
      posiciones.push(posicionPanel(u, BOTONES[i][1], PULSADOR.profundidadBase));
      sobreArandela.push(posicionPanel(u, BOTONES[i][1], PULSADOR.arandelaBase));
      sobreCopa.push(posicionPanel(u, BOTONES[i][1], PULSADOR.copaBase));
      colores.push(jugadores[j]);
      luces.push(jugadores[j].clone().multiplyScalar(PULSADOR.brilloInterior));
    }
  }
  crearInstancias(rec, panel, geometrias.capsula, matCapsula, posiciones, colores);
  crearInstancias(rec, panel, geometrias.luz, matLuz, posiciones, luces);
  crearInstancias(rec, panel, geometrias.copa, matCopa, sobreCopa);
  crearInstancias(rec, panel, geometrias.arandela, matArandela, sobreArandela);
}

/** START (1P: grande, rojo, con luz y halo) y 2P (negro), cada uno con su copa y arandela. */
function construirBotonesInicio(rec: Recursos, panel: Group, matCopa: MeshStandardMaterial, matArandela: MeshStandardMaterial): PartesPanel {
  const matBoton1P = crearMaterialCapsula(rec, COLOR.botonStart);
  matBoton1P.emissive.set(COLOR.halo);
  matBoton1P.emissiveIntensity = 0;
  const colorLuzStart = new Color(COLOR.botonStart).multiplyScalar(PULSADOR.brilloInterior);
  const matLuzStart = registrar(rec, new MeshBasicMaterial({ color: colorLuzStart.clone() }));
  const boton1P = construirPulsador(rec, panel, BOTON_1P, RADIO_START, PULSADOR.alturaStart, matBoton1P, matLuzStart, matCopa, matArandela);

  const matBoton2P = crearMaterialCapsula(rec, COLOR.botonDos);
  const matLuz2P = registrar(rec, new MeshBasicMaterial({ color: new Color(COLOR.botonDos).multiplyScalar(PULSADOR.brilloInterior) }));
  construirPulsador(rec, panel, BOTON_2P, RADIO_2P, PULSADOR.alturaGeneral, matBoton2P, matLuz2P, matCopa, matArandela);

  // Halo del 1P: anillo emisivo HDR, solo visible al resaltar
  const matHalo = registrar(
    rec,
    new MeshStandardMaterial({ color: 0x000000, emissive: COLOR.halo, emissiveIntensity: 1, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }),
  );
  const halo = new Mesh(registrar(rec, new RingGeometry(RADIO_START + PULSADOR.haloInterior, RADIO_START + PULSADOR.haloExterior, PULSADOR.segmentosHalo)), matHalo);
  halo.rotation.x = -Math.PI / 2;
  colocarEnPanel(halo, BOTON_1P, PULSADOR.haloAltura);
  halo.visible = false;
  panel.add(halo);

  // Caja de impacto invisible, generosa para que sea fácil acertar (sin llegar al 2P)
  const matHitbox = registrar(rec, new MeshStandardMaterial({ visible: false }));
  const hitbox = new Mesh(registrar(rec, new BoxGeometry(HITBOX.ancho, HITBOX.alto, HITBOX.fondo)), matHitbox);
  colocarEnPanel(hitbox, BOTON_1P, HITBOX.altura);
  panel.add(hitbox);

  return { boton1P, hitbox, halo, matBoton1P, matHalo, matLuzStart, colorLuzStart };
}

/** Tornillos de cabeza con cruz en una sola malla instanciada. `frente` los orienta hacia +z en vez de hacia +y. */
function construirTornillos(rec: Recursos, padre: Object3D, posiciones: readonly Vector3[], frente: boolean): void {
  const geometria = registrar(rec, new CylinderGeometry(TORNILLO.radio, TORNILLO.radio, TORNILLO.altura, TORNILLO.lados));
  geometria.translate(0, TORNILLO.altura / 2, 0);
  if (frente) geometria.rotateX(Math.PI / 2);
  const material = registrar(
    rec,
    new MeshStandardMaterial({
      color: COLOR.metal,
      roughness: RUGOSIDAD.metalDesgastado,
      metalness: 0.9,
      map: rec.metalColor,
      normalMap: rec.tornillo,
      normalScale: new Vector2(PBR.normalTornillo, PBR.normalTornillo),
    }),
  );
  crearInstancias(rec, padre, geometria, material, posiciones);
}

function construirPanelMandos(rec: Recursos, grupo: Group, matCuerpo: MeshStandardMaterial): PartesPanel {
  const panel = new Group();
  panel.position.set(0, PANEL.y, PANEL.d);
  panel.rotation.x = PANEL.grados * GRADO;
  grupo.add(panel);

  const caja = new Mesh(crearCajaRedonda(rec, PANEL.ancho, PANEL.grosor, PANEL.fondo), matCuerpo);
  caja.castShadow = true;
  panel.add(caja);

  // Arte del panel: 1024x384 tiene la misma proporción que 0,80 x 0,30
  const textura = crearArte(rec, 1024, 384, dibujarPanelMandos);
  const matArte = registrar(
    rec,
    new MeshStandardMaterial({ map: textura, emissiveMap: textura, emissive: 0xffffff, emissiveIntensity: EMISIVA.panel, roughness: 0.45, metalness: 0 }),
  );
  const arte = new Mesh(registrar(rec, new PlaneGeometry(PANEL.ancho, PANEL.fondo)), matArte);
  arte.rotation.x = -Math.PI / 2;
  arte.position.y = PANEL.grosor / 2 + 0.0005;
  panel.add(arte);

  const matCopa = crearMaterial(rec, COLOR.copa, RUGOSIDAD.caucho);
  const matArandela = crearMetal(rec, COLOR.metal, RUGOSIDAD.metalDesgastado, 0.8);
  construirPalancas(rec, panel);
  construirBotones(rec, panel, matCopa, matArandela);
  const posicionesTornillos: Vector3[] = [];
  for (let i = 0; i < TORNILLOS_PANEL.length; i++) {
    posicionesTornillos.push(posicionPanel(TORNILLOS_PANEL[i][0], TORNILLOS_PANEL[i][1], 0));
  }
  construirTornillos(rec, panel, posicionesTornillos, false);
  return construirBotonesInicio(rec, panel, matCopa, matArandela);
}

/** Faldón con la placa metálica del monedero: tapa del retorno, ranuras emisivas, luz roja «25» y tornillos. */
function construirFaldon(rec: Recursos, grupo: Group): void {
  const frente = MONEDERO.frente;
  const matPlaca = crearMetal(rec, COLOR.metal, RUGOSIDAD.metalDesgastado, 0.8);
  const placa = new Mesh(crearCajaRedonda(rec, MONEDERO.placaAncho, MONEDERO.placaAlto, 0.006, 0.002), matPlaca);
  placa.position.set(0, MONEDERO.centroY, frente + 0.003);
  grupo.add(placa);

  const matHueco = crearMaterial(rec, COLOR.hueco, RUGOSIDAD.cuerpo);
  const hueco = new Mesh(registrar(rec, new PlaneGeometry(MONEDERO.huecoAncho, MONEDERO.huecoAlto)), matHueco);
  hueco.position.set(0, MONEDERO.centroY, frente + 0.0065);
  grupo.add(hueco);

  const tapa = new Mesh(crearCajaRedonda(rec, MONEDERO.tapaAncho, MONEDERO.tapaAlto, MONEDERO.tapaFondo, 0.002), matPlaca);
  tapa.position.set(0, MONEDERO.tapaY, frente + 0.0065 + MONEDERO.tapaFondo / 2);
  grupo.add(tapa);

  // Ranuras: fondo negro con la luz ámbar de dentro
  const matRanura = registrar(
    rec,
    new MeshStandardMaterial({ color: COLOR.ranura, emissive: COLOR.ranuraEmisiva, emissiveIntensity: EMISIVA.ranura, roughness: RUGOSIDAD.cuerpo, metalness: 0 }),
  );
  const geometriaRanura = registrar(rec, new PlaneGeometry(MONEDERO.ranuraAncho, MONEDERO.ranuraAlto));
  const ranuras = [-MONEDERO.ranuraX, MONEDERO.ranuraX];
  for (let i = 0; i < ranuras.length; i++) {
    const ranura = new Mesh(geometriaRanura, matRanura);
    ranura.position.set(ranuras[i], MONEDERO.ranuraY, frente + 0.0075);
    grupo.add(ranura);
  }

  const luzMonedas = crearArte(rec, 128, 64, dibujarLuzMonedas);
  const matLuz = registrar(rec, new MeshStandardMaterial({ map: luzMonedas, emissiveMap: luzMonedas, emissive: 0xffffff, emissiveIntensity: EMISIVA.luzMonedas, roughness: 0.5 }));
  const luz = new Mesh(registrar(rec, new PlaneGeometry(0.05, 0.025)), matLuz);
  luz.position.set(0, MONEDERO.luzY, frente + 0.0075);
  grupo.add(luz);

  const tornillos: Vector3[] = [];
  for (let i = 0; i < TORNILLOS_PLACA.length; i++) {
    tornillos.push(new Vector3(TORNILLOS_PLACA[i][0], MONEDERO.centroY + TORNILLOS_PLACA[i][1], frente + 0.006));
  }
  construirTornillos(rec, grupo, tornillos, true);
}

export function crearMaquina(): Maquina {
  const rec: Recursos = {
    liberables: [],
    repintables: [],
    metal: cargarPBR("metal", PBR.repeticion),
    metalColor: texturaMetalColor(),
    caucho: texturaNormalCaucho(),
    tornillo: texturaNormalTornillo(),
  };
  const grupo = new Group();
  grupo.position.set(0, 0, TRASERA_Z);

  const matCuerpo = crearPintado(rec, COLOR.cuerpo, RUGOSIDAD.cuerpo, rec.metal, PBR.normalCuerpo);
  construirLaterales(rec, grupo, crearCaucho(rec));
  construirCuerpo(rec, grupo, matCuerpo);
  construirAltavoces(rec, grupo);
  construirMarquesina(rec, grupo);
  const { pantalla, malla, cristal } = construirMonitor(rec, grupo, matCuerpo);
  const partes = construirPanelMandos(rec, grupo, matCuerpo);
  construirFaldon(rec, grupo);

  // Con el grupo ya posicionado, las anclas se leen en coordenadas de mundo
  grupo.updateMatrixWorld(true);
  const centroPantalla = malla.getWorldPosition(new Vector3());
  const botonStart = partes.boton1P.getWorldPosition(new Vector3());

  let resaltado = false;
  let destruida = false;

  /** Luz interior del START: brillo base multiplicado por `factor`. */
  function ajustarLuzStart(factor: number): void {
    partes.matLuzStart.color.copy(partes.colorLuzStart).multiplyScalar(factor);
  }

  // Las texturas con texto se repintan cuando Bungee Inline está lista
  void esperarFuenteBungee().then(() => {
    if (destruida) return;
    for (let i = 0; i < rec.repintables.length; i++) {
      repintar(rec.repintables[i].textura, rec.repintables[i].dibujar);
    }
  });

  return {
    grupo,
    objetivosStart: [partes.hitbox],
    resaltarStart(on: boolean): void {
      resaltado = on;
      partes.halo.visible = on;
      if (!on) {
        partes.matBoton1P.emissiveIntensity = 0;
        ajustarLuzStart(1);
      }
    },
    pantalla: { estado: (e) => pantalla.estado(e) },
    anclas: { centroPantalla, botonStart },
    actualizar(t: number): void {
      pantalla.actualizar(t);
      cristal.actualizar();
      if (!resaltado) return;
      const pulso = 0.5 + 0.5 * Math.sin(2 * Math.PI * FRECUENCIA_HALO * t);
      partes.matBoton1P.emissiveIntensity = 0.3 + 1.2 * pulso;
      partes.matHalo.emissiveIntensity = 1.5 + 3 * pulso;
      partes.halo.scale.setScalar(1 + 0.12 * pulso);
      ajustarLuzStart(1 + AMPLITUD_LUZ_START * pulso);
    },
    destruir(): void {
      destruida = true;
      pantalla.destruir();
      for (let i = 0; i < rec.liberables.length; i++) rec.liberables[i].dispose();
      rec.liberables.length = 0;
      grupo.removeFromParent();
    },
  };
}
