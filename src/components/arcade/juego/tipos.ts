// Contratos entre las piezas del juego en primera persona: motor, sala, salón y máquina.
import type { Group, Object3D, Vector3 } from "three";

export type Fase =
  | "fachada"
  | "abriendo"
  | "andando"
  | "llegando"
  | "enMaquina"
  | "volviendo"
  | "start"
  | "dentro";

/** Tipo de mueble de una colocación del plano. */
export type Silueta = "verticalA" | "verticalB" | "cocktail" | "carreras" | "pinball" | "grua" | "airhockey";

/** Una máquina colocada en el local. El frente es +z local; giroY +π/2 mira a +x. */
export interface Colocacion {
  silueta: Silueta;
  /** Índice en TITULOS (verticales, cocktails, carreras) o en PINBALLS (pinball); -1 si no lleva título. */
  titulo: number;
  x: number;
  z: number;
  giroY: number;
}

/** Todas las máquinas de relleno montadas (instanciadas). */
export interface Salon {
  grupo: Group;
  actualizar(t: number, dt: number): void;
  destruir(): void;
}

/** Ambiente de la sala: conos de luz, polvo y demás elementos decorativos vivos. */
export interface Ambiente {
  grupo: Object3D;
  actualizar(t: number, dt: number): void;
  destruir(): void;
}

export interface Sala {
  /** Todo el local, la fachada y las puertas. */
  grupo: Group;
  puertas: {
    /** Mallas que se pueden pulsar (hojas de cristal, tiradores). */
    objetivos: Object3D[];
    /** Desliza las hojas 0,95 m cada una en 1,4 s (easeInOutCubic). Resuelve al terminar. */
    abrir(): Promise<void>;
  };
  /** Se llama en cada fotograma: animación de las pantallas de las máquinas laterales y demás elementos vivos. */
  actualizar(t: number, dt: number): void;
  destruir(): void;
}

export type EstadoPantalla = "atraccion" | "pulsaStart" | "listo";

export interface Maquina {
  /** La máquina protagonista, con su trasera en z=-15,9. */
  grupo: Group;
  /** Mallas pulsables para START: el botón 1P y la pantalla. */
  objetivosStart: Object3D[];
  /** Enciende o apaga el halo del botón 1P (pulsa a 1,2 Hz). */
  resaltarStart(on: boolean): void;
  pantalla: { estado(e: EstadoPantalla): void };
  anclas: { centroPantalla: Vector3; botonStart: Vector3 };
  actualizar(t: number, dt: number): void;
  destruir(): void;
}

export interface OpcionesMotor {
  inicio: "fachada" | "enMaquina";
  alFase(f: Fase): void;
  alError(e: unknown): void;
  /** Se avisa una sola vez, cuando el jugador ya ha andado un poco por el pasillo (más de 0,3 m). */
  alMover?(): void;
  /** Se avisa una sola vez, tras compileAsync y el primer fotograma. */
  alListo?(): void;
  /** Se avisa cada vez que el puntero se bloquea o se libera (mirada libre con el ratón). */
  alBloqueo?(bloqueado: boolean): void;
  debug?: boolean;
  pruebas?: PruebasMotor;
}

/** Parámetros de prueba (?nivel, ?sinbloom) para aislar la causa de los pantallazos negros. */
export interface PruebasMotor {
  /** Nivel de efectos inicial. */
  nivel?: number;
  sinBloom?: boolean;
}

export interface Motor {
  /** Pulsar las puertas o START según la fase. Lo usan el botón accesible y las teclas Enter y Espacio. */
  pulsar(): void;
  /** Lleva el avance hasta el final del pasillo (alternativa para lectores de pantalla). Solo actúa andando. */
  irAMaquina(): void;
  /** Activa o desactiva la mirada libre con el ratón bloqueado; al desactivarla vuelve el cursor. */
  permitirMiradaLibre(valor: boolean): void;
  destruir(): void;
}

export type CrearMotor = (contenedor: HTMLElement, op: OpcionesMotor) => Motor;
