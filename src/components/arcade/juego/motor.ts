// Motor del juego en primera persona: escena, máquina de fases, bucle, calidad adaptativa y limpieza.
import {
  Color,
  CubeCamera,
  FogExp2,
  HalfFloatType,
  MathUtils,
  NoToneMapping,
  PCFShadowMap,
  PerspectiveCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  SRGBColorSpace,
  Vector2,
  Vector3,
  WebGLCubeRenderTarget,
  WebGLRenderer,
} from "three";
import type { InstancedMesh, Material, Mesh, Object3D, Texture, WebGLRenderTarget } from "three";
import {
  ALCANCE_RAYO,
  BALANCEO,
  CALIDAD,
  ENTORNO,
  ES_MOVIL,
  ESCALONES_PIXEL_RATIO,
  FONDO,
  FOV,
  MIRADA_RATON,
  MOVIMIENTO,
  NIEBLA,
  PLANO_LEJANO,
  RESOLUCION,
  RETORNO,
  TIEMPOS,
} from "./constantes";
import {
  aplicarPose,
  calcularBalanceo,
  crearBalanceo,
  crearMirada,
  crearPose,
  crearRecorrido,
  easeInCubic,
  easeInOutCubic,
  mezclarPose,
  poseDentro,
  poseFachada,
  poseMaquina,
  progreso,
} from "./camara";
import { crearAmbiente } from "./ambiente";
import { liberarPBR } from "./cargador-pbr";
import { crearControles, type Controles } from "./controles";
import { crearMaquina } from "./maquina";
import { COLOCACIONES } from "./plano";
import { crearPostproceso, type Postproceso } from "./postproceso";
import { crearSala } from "./sala";
import { crearSalon } from "./maquinas-salon";
import type { Ambiente, CrearMotor, Fase, Maquina, Motor, OpcionesMotor, Sala, Salon } from "./tipos";

/** Metros andados a partir de los cuales se avisa de que el jugador ya se mueve. */
const MOVIMIENTO_MINIMO_AVISO = 0.3;
/** Un fotograma largo (pestaña en segundo plano, bloqueo) no cuenta más que esto en la media de rendimiento. */
const DT_MAXIMO_MEDIA = 0.25;
/** Medias lentas seguidas, ya en la resolución mínima, que hacen falta para pasar al respaldo. */
const MEDIAS_LENTAS_PARA_RESPALDO = 2;

/** Libera geometrías, materiales y las texturas que cuelgan de ellos, recorriendo el árbol. */
function liberarObjeto(objeto: Object3D): void {
  const malla = objeto as Mesh;
  if (malla.geometry) malla.geometry.dispose();
  if (malla.material) {
    const materiales = Array.isArray(malla.material) ? malla.material : [malla.material];
    for (let i = 0; i < materiales.length; i++) liberarMaterial(materiales[i]);
  }
  if ((objeto as InstancedMesh).isInstancedMesh) (objeto as InstancedMesh).dispose();
  for (let i = 0; i < objeto.children.length; i++) liberarObjeto(objeto.children[i]);
}

function liberarMaterial(material: Material): void {
  const valores = Object.values(material);
  for (let i = 0; i < valores.length; i++) {
    const valor = valores[i] as Texture | null;
    if (valor && valor.isTexture) valor.dispose();
  }
  material.dispose();
}

class MotorJuego implements Motor {
  private readonly contenedor: HTMLElement;
  private readonly opciones: OpcionesMotor;
  private readonly escena = new Scene();
  private readonly camara = new PerspectiveCamera(FOV.recorrido, 16 / 9, 0.05, PLANO_LEJANO);
  private readonly rayo = new Raycaster();
  private readonly ndc = new Vector2();
  private readonly recorrido = crearRecorrido();

  private renderer!: WebGLRenderer;
  private canvas!: HTMLCanvasElement;
  private entornoRT: WebGLRenderTarget | null = null;
  private post!: Postproceso;
  private ambiente!: Ambiente;
  private sala!: Sala;
  private salon!: Salon;
  private maquina!: Maquina;
  private controles!: Controles;
  private observador!: ResizeObserver;
  private panelDebug: HTMLDivElement | null = null;
  private dbgNegros = 0;
  private dbgGpuMs = 0;
  private consultaGpu: WebGLQuery | null = null;

  // Fases y tiempos
  private fase: Fase;
  private tFase = 0;
  private t = 0;
  private terminado = false;
  private destruido = false;

  // Avance por el pasillo
  private s = 0;
  private sObj = 0;
  private v = 0;
  private avisadoMovimiento = false;
  /** 0..1: cuánto se ha atenuado el postprocesado durante el zoom final a la pantalla. */
  private cierre = 0;

  // Cámara
  private aspecto = 16 / 9;
  private readonly poseBase = crearPose();
  private readonly poseA = crearPose();
  private readonly poseB = crearPose();
  private readonly balanceo = crearBalanceo();
  private readonly mirada = crearMirada();
  /** Con movimiento reducido no hay balanceo ni inercia en la mirada. */
  private readonly movimientoReducido = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  private readonly posicionPrevia = new Vector3();
  private hayPosicionPrevia = false;
  private distanciaAndada = 0;
  private intensidadBalanceo = 0;
  /** Metros hacia atrás pedidos desde la máquina, acumulados hasta llegar al umbral de `volviendo`. */
  private retrocesoPedido = 0;

  // Compilación y arranque
  /** true cuando sala, salón y máquina ya existen: hasta entonces las órdenes externas se ignoran. */
  private montado = false;
  private compilado = false;
  private avisadoListo = false;

  // Calidad adaptativa
  private ancho = 1;
  private alto = 1;
  /** El contenedor o el escalón de resolución han cambiado: se reajusta al empezar el siguiente fotograma. */
  private tamanoPendiente = false;
  private nivel = ES_MOVIL ? RESOLUCION.escalonInicialMovil : 0;
  private acumulado = 0;
  private fotogramas = 0;
  private mediasLentas = 0;
  private calentamiento = CALIDAD.fotogramasCalentamiento;
  private ultimoInstante = 0;

  // Depuración
  private dbgFotogramas = 0;
  private dbgTiempo = 0;
  private dbgProgramas = -1;
  /** Estado del cursor de puntero, para lanzar el rayo solo si algo ha cambiado. */
  private cursorSobreObjetivo = false;
  private cursorFase: Fase | null = null;
  private readonly cursorPuntero = new Vector2(Number.NaN, Number.NaN);
  private cursorRaton = false;
  private cursorArrastrando = false;

  constructor(contenedor: HTMLElement, opciones: OpcionesMotor) {
    this.contenedor = contenedor;
    this.opciones = opciones;
    this.fase = opciones.inicio;
    // El montaje corre en segundo plano: el motor se devuelve enseguida y alListo/alError avisan.
    void this.montar();
  }

  // --- Construcción ---

  /** Monta el motor; si algo falla a medias suelta lo ya creado (sobre todo el contexto WebGL) y avisa del error. */
  private async montar(): Promise<void> {
    try {
      await this.construir();
    } catch (e) {
      const yaDestruido = this.destruido;
      this.destruir();
      if (!yaDestruido) this.opciones.alError(e);
    }
  }

  /** Cede el hilo para que el navegador pueda pintar y atender al usuario entre dos trozos pesados del montaje. */
  private async cederHilo(): Promise<void> {
    const planificador = (globalThis as { scheduler?: { yield?: () => Promise<void> } }).scheduler;
    if (planificador?.yield) await planificador.yield();
    else await new Promise<void>((resolver) => setTimeout(resolver, 0));
  }

  private async construir(): Promise<void> {
    const opciones = this.opciones;
    this.crearRenderer();
    await this.crearEscena();
    if (this.destruido) return;
    this.controles = crearControles(this.canvas, {
      alAvanzar: (m) => this.alAvanzar(m),
      alTecla: (d) => this.alTecla(d),
      alClic: (x, y) => this.alClic(x, y),
      alPulsarTecla: () => this.pulsar(),
      alBloqueo: (b) => this.opciones.alBloqueo?.(b),
    });
    // El tamaño real se aplica al principio del fotograma, nunca en mitad de uno
    this.observador = new ResizeObserver(() => {
      this.tamanoPendiente = true;
    });
    this.observador.observe(this.contenedor);
    document.addEventListener("visibilitychange", this.alCambiarVisibilidad);
    if (opciones.debug) this.crearPanelDebug();
    this.ajustarTamano();
    this.entrarEnFase(this.fase);
    this.montado = true;
    opciones.alFase(this.fase);
    await this.compilarYArrancar();
  }

  private crearRenderer(): void {
    // El antialiasing (SMAA), la exposición y el tone mapping los pone el postprocesado.
    this.renderer = new WebGLRenderer({ antialias: false, stencil: false, powerPreference: elegirGpu() });
    this.renderer.outputColorSpace = SRGBColorSpace;
    this.renderer.toneMapping = NoToneMapping;
    // Sombras estáticas: se calculan una sola vez cuando todo está montado (ver compilarYArrancar).
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = PCFShadowMap;
    this.renderer.shadowMap.autoUpdate = false;
    this.renderer.info.autoReset = false;
    this.canvas = this.renderer.domElement;
    this.canvas.setAttribute("aria-hidden", "true");
    const estilo = this.canvas.style;
    estilo.width = "100%";
    estilo.height = "100%";
    estilo.display = "block";
    estilo.touchAction = "none";
    this.canvas.addEventListener("webglcontextlost", this.alPerderContexto);
    this.contenedor.appendChild(this.canvas);
  }

  /** Crea la escena por trozos, cediendo el hilo entre los pesados para bajar el bloqueo del hilo principal. */
  private async crearEscena(): Promise<void> {
    this.escena.background = new Color(FONDO);
    this.escena.fog = new FogExp2(NIEBLA.color, NIEBLA.densidad);
    this.crearEntornoProvisional();
    await this.cederHilo();
    if (this.destruido) return;
    this.sala = crearSala();
    await this.cederHilo();
    if (this.destruido) return;
    this.salon = crearSalon(COLOCACIONES);
    await this.cederHilo();
    if (this.destruido) return;
    this.maquina = crearMaquina();
    this.ambiente = crearAmbiente(this.escena, this.renderer);
    this.escena.add(this.sala.grupo, this.salon.grupo, this.maquina.grupo, this.ambiente.grupo);
    this.post = crearPostproceso(this.renderer, this.escena, this.camara, this.opciones.pruebas);
    this.maquina.pantalla.estado("atraccion");
  }

  /**
   * Entorno vacío con el mismo formato que el definitivo: los materiales se compilan ya con mapa de entorno
   * y al sustituirlo después por el capturado no hace falta recompilar.
   */
  private crearEntornoProvisional(): void {
    const generador = new PMREMGenerator(this.renderer);
    this.entornoRT = generador.fromScene(new Scene());
    this.escena.environment = this.entornoRT.texture;
    this.escena.environmentIntensity = ENTORNO.intensidad;
    generador.dispose();
  }

  /** Captura una vez el salón desde mitad del pasillo en un cubemap y lo prefiltra como entorno de reflejos. */
  private capturarEntorno(): void {
    const cubo = new WebGLCubeRenderTarget(ENTORNO.resolucionCubo, { type: HalfFloatType });
    const camaraCubo = new CubeCamera(ENTORNO.planoCercano, PLANO_LEJANO, cubo);
    camaraCubo.position.set(ENTORNO.posicion[0], ENTORNO.posicion[1], ENTORNO.posicion[2]);
    // El polvo y los conos de luz no deben quedar horneados en el reflejo.
    this.ambiente.grupo.visible = false;
    camaraCubo.update(this.renderer, this.escena);
    this.ambiente.grupo.visible = true;
    const generador = new PMREMGenerator(this.renderer);
    const definitivo = generador.fromCubemap(cubo.texture);
    generador.dispose();
    cubo.dispose();
    this.entornoRT?.dispose();
    this.entornoRT = definitivo;
    this.escena.environment = definitivo.texture;
  }

  /**
   * Compila los shaders, calcula la sombra estática una vez con todo montado y arranca el bucle.
   * El aviso `alListo` llega tras el primer fotograma dibujado.
   */
  private async compilarYArrancar(): Promise<void> {
    this.colocarCamaraInicial();
    await this.renderer.compileAsync(this.escena, this.camara);
    if (this.destruido) return;
    this.renderer.shadowMap.needsUpdate = true;
    this.capturarEntorno();
    this.compilado = true;
    this.arrancarBucle();
  }

  /** Deja la cámara en la pose de la fase inicial para que compileAsync vea la escena desde donde se mirará. */
  private colocarCamaraInicial(): void {
    this.calcularPose(0);
    aplicarPose(this.camara, this.poseBase, this.balanceo, this.mirada);
  }

  private crearPanelDebug(): void {
    const panel = document.createElement("div");
    panel.style.cssText =
      "position:absolute;left:8px;top:8px;padding:4px 6px;font:12px monospace;color:#7CFC00;" +
      "background:rgba(0,0,0,.6);pointer-events:none;z-index:5;white-space:pre";
    this.contenedor.appendChild(panel);
    this.panelDebug = panel;
  }

  // --- API pública ---

  pulsar(): void {
    if (!this.montado) return;
    if (this.fase === "fachada") this.cambiarFase("abriendo");
    else if (this.fase === "enMaquina") this.cambiarFase("start");
  }

  permitirMiradaLibre(valor: boolean): void {
    this.controles?.permitirBloqueo(valor);
  }

  irAMaquina(): void {
    if (!this.montado) return;
    if (this.fase === "andando") this.sObj = this.recorrido.largo;
  }

  destruir(): void {
    if (this.destruido) return;
    this.destruido = true;
    this.renderer?.setAnimationLoop(null);
    document.removeEventListener("visibilitychange", this.alCambiarVisibilidad);
    this.observador?.disconnect();
    this.controles?.destruir();
    this.sala?.destruir();
    this.salon?.destruir();
    this.maquina?.destruir();
    this.ambiente?.destruir();
    this.post?.destruir();
    liberarObjeto(this.escena);
    liberarPBR();
    this.entornoRT?.dispose();
    this.canvas?.removeEventListener("webglcontextlost", this.alPerderContexto);
    this.canvas?.remove();
    this.panelDebug?.remove();
    this.renderer?.dispose();
    this.renderer?.forceContextLoss();
  }

  // --- Fases ---

  private cambiarFase(nueva: Fase): void {
    this.entrarEnFase(nueva);
    this.opciones.alFase(nueva);
  }

  /** Efectos de entrar en una fase (sin avisar al exterior). */
  private entrarEnFase(nueva: Fase): void {
    this.fase = nueva;
    this.tFase = 0;
    if (nueva === "llegando") {
      // Se suelta el puntero y la mirada vuelve a 0 suavemente
      this.controles.soltarBloqueo();
    } else if (nueva === "abriendo") {
      this.sala.puertas.abrir().catch((e: unknown) => this.opciones.alError(e));
    } else if (nueva === "enMaquina") {
      this.retrocesoPedido = 0;
      this.maquina.pantalla.estado("pulsaStart");
      this.maquina.resaltarStart(true);
    } else if (nueva === "volviendo") {
      this.maquina.resaltarStart(false);
      this.maquina.pantalla.estado("atraccion");
    } else if (nueva === "start") {
      this.maquina.resaltarStart(false);
      this.maquina.pantalla.estado("listo");
    } else if (nueva === "dentro") {
      this.cierre = 1;
      this.terminado = true;
    }
  }

  /** Avanza el temporizador de la fase y calcula la pose base de la cámara. */
  private calcularPose(dt: number): void {
    const centro = this.maquina.anclas.centroPantalla;
    this.tFase += dt;
    switch (this.fase) {
      case "fachada":
        poseFachada(this.poseBase, this.aspecto);
        break;
      case "abriendo":
        this.poseAbriendo(centro);
        break;
      case "andando":
        this.avanzarDinamica(dt);
        this.recorrido.poseEn(this.s, centro, this.aspecto, this.poseBase);
        break;
      case "llegando":
        this.recorrido.poseEn(this.s, centro, this.aspecto, this.poseA);
        poseMaquina(this.poseB, this.aspecto);
        mezclarPose(this.poseA, this.poseB, easeInOutCubic(progreso(this.tFase, TIEMPOS.llegando)), this.poseBase);
        if (this.tFase >= TIEMPOS.llegando) this.cambiarFase("enMaquina");
        break;
      case "enMaquina":
        poseMaquina(this.poseBase, this.aspecto);
        break;
      case "volviendo":
        this.poseVolviendo(centro);
        break;
      case "start":
        this.poseStart(centro);
        break;
      case "dentro":
        poseDentro(this.poseBase, centro, this.aspecto);
        break;
    }
  }

  private poseAbriendo(centro: Vector3): void {
    poseFachada(this.poseA, this.aspecto);
    this.recorrido.poseEn(0, centro, this.aspecto, this.poseB);
    const u = progreso(this.tFase - TIEMPOS.retrasoCamaraAbriendo, TIEMPOS.abriendo - TIEMPOS.retrasoCamaraAbriendo);
    mezclarPose(this.poseA, this.poseB, easeInOutCubic(u), this.poseBase);
    if (this.tFase >= TIEMPOS.abriendo) {
      this.s = 0;
      this.sObj = 0;
      this.v = 0;
      this.cambiarFase("andando");
    }
  }

  /** De la pose de máquina a la del recorrido, un poco antes del final; después sigue andando. */
  private poseVolviendo(centro: Vector3): void {
    const sRetorno = this.recorrido.largo - RETORNO.distanciaAlFinal;
    poseMaquina(this.poseA, this.aspecto);
    this.recorrido.poseEn(sRetorno, centro, this.aspecto, this.poseB);
    mezclarPose(this.poseA, this.poseB, easeInOutCubic(progreso(this.tFase, TIEMPOS.volviendo)), this.poseBase);
    if (this.tFase >= TIEMPOS.volviendo) {
      this.s = sRetorno;
      this.sObj = sRetorno;
      this.v = 0;
      this.cambiarFase("andando");
    }
  }

  private poseStart(centro: Vector3): void {
    poseMaquina(this.poseA, this.aspecto);
    if (this.tFase < TIEMPOS.startListo) {
      this.poseBase.posicion.copy(this.poseA.posicion);
      this.poseBase.objetivo.copy(this.poseA.objetivo);
      this.poseBase.fov = this.poseA.fov;
      return;
    }
    poseDentro(this.poseB, centro, this.aspecto);
    const u = progreso(this.tFase - TIEMPOS.startListo, TIEMPOS.startZoom);
    this.cierre = easeInCubic(u);
    mezclarPose(this.poseA, this.poseB, easeInCubic(u), this.poseBase);
    if (u >= 1) this.cambiarFase("dentro");
  }

  /** Velocidad con aceleración y frenada hacia el objetivo de avance. */
  private avanzarDinamica(dt: number): void {
    const largo = this.recorrido.largo;
    const restante = Math.max(0, largo - this.s);
    let vMax = MOVIMIENTO.vMax;
    if (restante < MOVIMIENTO.tramoFinal) {
      vMax = MathUtils.lerp(MOVIMIENTO.vFinal, MOVIMIENTO.vMax, restante / MOVIMIENTO.tramoFinal);
    }
    const vDeseada = MathUtils.clamp(MOVIMIENTO.ganancia * (this.sObj - this.s), MOVIMIENTO.vAtras, vMax);
    const acelera = Math.abs(vDeseada) > Math.abs(this.v) && vDeseada * this.v >= 0;
    const limite = (acelera ? MOVIMIENTO.aceleracion : MOVIMIENTO.frenada) * dt;
    this.v += MathUtils.clamp(vDeseada - this.v, -limite, limite);
    this.s = MathUtils.clamp(this.s + this.v * dt, 0, largo);
    if (!this.avisadoMovimiento && this.s > MOVIMIENTO_MINIMO_AVISO) {
      this.avisadoMovimiento = true;
      this.opciones.alMover?.();
    }
    if (this.s <= 0) this.v = Math.max(this.v, 0);
    if (this.s >= largo - MOVIMIENTO.margenLlegada) this.cambiarFase("llegando");
  }

  // --- Entrada ---

  private alAvanzar(metros: number): void {
    if (this.fase === "enMaquina") {
      this.pedirRetroceso(metros);
      return;
    }
    if (this.fase !== "andando") return;
    const ventana = MOVIMIENTO.ventanaObjetivo;
    this.sObj = MathUtils.clamp(this.sObj + metros, Math.max(0, this.s - ventana), Math.min(this.recorrido.largo, this.s + ventana));
  }

  private alTecla(direccion: 1 | -1): void {
    if (this.fase === "enMaquina") {
      this.pedirRetroceso(direccion * MOVIMIENTO.pasoTecla);
      return;
    }
    if (this.fase !== "andando") return;
    this.sObj = MathUtils.clamp(this.s + direccion * MOVIMIENTO.pasoTecla, 0, this.recorrido.largo);
  }

  /** Desde la máquina, acumula lo pedido hacia atrás; al llegar al umbral se vuelve al recorrido. */
  private pedirRetroceso(metros: number): void {
    this.retrocesoPedido = metros < 0 ? this.retrocesoPedido - metros : 0;
    if (this.retrocesoPedido >= RETORNO.umbral) this.cambiarFase("volviendo");
  }

  private alClic(x: number, y: number): void {
    if (this.fase === "fachada") this.pulsar();
    else if (this.fase === "enMaquina" && this.golpeaObjetivo(x, y)) this.pulsar();
    else if (this.fase === "andando" && !ES_MOVIL) this.controles.pedirBloqueo();
  }

  /** Objetos pulsables en la fase actual (puertas o START). */
  private objetivosActuales(): Object3D[] {
    if (this.fase === "fachada") return this.sala.puertas.objetivos;
    if (this.fase === "enMaquina") return this.maquina.objetivosStart;
    return [];
  }

  private golpeaObjetivo(x: number, y: number): boolean {
    const objetivos = this.objetivosActuales();
    if (objetivos.length === 0) return false;
    this.rayo.far = ALCANCE_RAYO;
    this.rayo.setFromCamera(this.ndc.set(x, y), this.camara);
    return this.rayo.intersectObjects(objetivos, true).length > 0;
  }

  /** Cursor de mano sobre lo pulsable. El rayo solo se lanza en fachada y enMaquina y si el puntero ha cambiado. */
  private actualizarCursor(): void {
    const c = this.controles;
    if (this.fase !== "fachada" && this.fase !== "enMaquina") {
      this.fijarCursor(false);
      this.cursorFase = null;
      return;
    }
    const sinCambios =
      this.cursorFase === this.fase &&
      this.cursorRaton === c.ratonDentro &&
      this.cursorArrastrando === c.arrastrando &&
      this.cursorPuntero.x === c.puntero.x &&
      this.cursorPuntero.y === c.puntero.y;
    if (sinCambios) return;
    this.cursorFase = this.fase;
    this.cursorRaton = c.ratonDentro;
    this.cursorArrastrando = c.arrastrando;
    this.cursorPuntero.copy(c.puntero);
    this.fijarCursor(c.ratonDentro && !c.arrastrando && this.golpeaObjetivo(c.puntero.x, c.puntero.y));
  }

  private fijarCursor(encima: boolean): void {
    if (encima === this.cursorSobreObjetivo) return;
    this.cursorSobreObjetivo = encima;
    this.canvas.style.cursor = encima ? "pointer" : "";
  }

  // --- Cámara por fotograma ---

  private colocarCamara(dt: number): void {
    this.actualizarBalanceo(dt);
    this.actualizarMirada(dt);
    aplicarPose(this.camara, this.poseBase, this.balanceo, this.mirada);
  }

  /** La intensidad del balanceo sigue a la velocidad real de la cámara, sea cual sea la fase. */
  private actualizarBalanceo(dt: number): void {
    const pos = this.poseBase.posicion;
    let velocidad = 0;
    if (this.hayPosicionPrevia && dt > 0) {
      const paso = pos.distanceTo(this.posicionPrevia);
      this.distanciaAndada += paso;
      velocidad = paso / dt;
    }
    this.posicionPrevia.copy(pos);
    this.hayPosicionPrevia = true;
    const objetivo = Math.min(1, velocidad / MOVIMIENTO.vMax);
    if (this.movimientoReducido) return;
    this.intensidadBalanceo += (objetivo - this.intensidadBalanceo) * (1 - Math.exp(-BALANCEO.suavizado * dt));
    calcularBalanceo(this.distanciaAndada, this.intensidadBalanceo, this.balanceo);
  }

  /**
   * Mirada con el ratón, solo andando: libre si el puntero está bloqueado (con el botón pulsado el cabeceo se congela
   * porque el eje vertical camina) y, si no, según la posición del cursor sin arrastrar.
   */
  private actualizarMirada(dt: number): void {
    const c = this.controles;
    const andando = this.fase === "andando";
    let guinadaObj = 0;
    let cabeceoObj = 0;
    if (andando && c.bloqueado) {
      guinadaObj = c.miradaLibre.guinada;
      cabeceoObj = c.miradaLibre.cabeceo;
    } else if (andando && c.ratonDentro && !c.arrastrando) {
      guinadaObj = -c.puntero.x * MathUtils.degToRad(MIRADA_RATON.guinadaGrados);
      cabeceoObj = c.puntero.y * MathUtils.degToRad(MIRADA_RATON.cabeceoGrados);
    }
    const suavizado = c.bloqueado ? MIRADA_RATON.suavizadoLibre : MIRADA_RATON.suavizado;
    const f = this.movimientoReducido ? 1 : 1 - Math.exp(-suavizado * dt);
    this.mirada.guinada += (guinadaObj - this.mirada.guinada) * f;
    this.mirada.cabeceo += (cabeceoObj - this.mirada.cabeceo) * f;
  }

  // --- Tamaño y calidad ---

  /** Solo se llama al principio de un fotograma (o antes del primero): redimensionar el lienzo a mitad de uno lo corrompe. */
  private ajustarTamano(): void {
    this.tamanoPendiente = false;
    this.ancho = Math.max(1, this.contenedor.clientWidth || window.innerWidth);
    this.alto = Math.max(1, this.contenedor.clientHeight || window.innerHeight);
    this.aspecto = this.ancho / this.alto;
    const pixelRatio = this.pixelRatioDeEscalon(this.nivel);
    if (pixelRatio !== this.renderer.getPixelRatio()) this.registrar(`pixelRatio=${pixelRatio.toFixed(2)}`);
    this.renderer.setPixelRatio(pixelRatio);
    this.post.ajustarTamano(this.ancho, this.alto);
    this.camara.aspect = this.aspecto;
    this.camara.updateProjectionMatrix();
  }

  /** pixelRatio del escalón: nunca más que el de la pantalla, el tope ni lo que cabe en el presupuesto de píxeles. */
  private pixelRatioDeEscalon(escalon: number): number {
    const porPresupuesto = Math.sqrt(RESOLUCION.pixelesMax / (this.ancho * this.alto));
    const techo = Math.min(window.devicePixelRatio || 1, RESOLUCION.pixelRatioMax, porPresupuesto);
    return Math.min(techo, ESCALONES_PIXEL_RATIO[escalon]);
  }

  /** Baja al siguiente escalón que de verdad reduzca el pixelRatio (o al último). */
  private bajarEscalon(): void {
    const actual = this.pixelRatioDeEscalon(this.nivel);
    const ultimo = ESCALONES_PIXEL_RATIO.length - 1;
    do {
      this.nivel++;
    } while (this.nivel < ultimo && this.pixelRatioDeEscalon(this.nivel) >= actual);
    this.tamanoPendiente = true;
  }

  /** Media de 90 fotogramas: baja primero los efectos, luego la resolución, y pide el respaldo si va muy lento. */
  private medirRendimiento(dtReal: number): void {
    if (this.terminado) return;
    if (this.calentamiento > 0) {
      this.calentamiento--;
      return;
    }
    this.acumulado += Math.min(dtReal, DT_MAXIMO_MEDIA) * 1000;
    this.fotogramas++;
    if (this.fotogramas < CALIDAD.fotogramasMedia) return;
    const media = this.acumulado / this.fotogramas;
    this.acumulado = 0;
    this.fotogramas = 0;
    const enNivelMinimo = this.nivel >= ESCALONES_PIXEL_RATIO.length - 1;
    if (media <= CALIDAD.umbralBajar) {
      this.mediasLentas = 0;
    } else if (this.post.bajarNivel()) {
      // Primero los efectos (AO, bloom); tras el cambio se vuelve a calentar para no medir el salto
      this.mediasLentas = 0;
      this.calentamiento = CALIDAD.fotogramasCalentamiento;
      this.registrar(`efectos=${this.post.nivel}`);
    } else if (!enNivelMinimo) {
      // Después la resolución, también cuando va muy lento; no se vuelve a subir
      this.mediasLentas = 0;
      this.bajarEscalon();
    } else if (media > CALIDAD.umbralRespaldo) {
      this.mediasLentas++;
      if (this.mediasLentas >= MEDIAS_LENTAS_PARA_RESPALDO) this.opciones.alError(new Error("Rendimiento insuficiente"));
    } else {
      this.mediasLentas = 0;
    }
  }

  // --- Bucle ---

  private arrancarBucle(): void {
    if (!this.compilado || document.hidden) return;
    this.ultimoInstante = performance.now();
    this.renderer.setAnimationLoop(this.bucle);
  }

  private readonly alCambiarVisibilidad = (): void => {
    if (this.destruido || this.terminado) return;
    if (document.hidden) {
      this.renderer.setAnimationLoop(null);
    } else {
      this.calentamiento = CALIDAD.fotogramasCalentamiento;
      this.acumulado = 0;
      this.fotogramas = 0;
      this.mediasLentas = 0;
      this.arrancarBucle();
    }
  };

  private readonly alPerderContexto = (e: Event): void => {
    e.preventDefault();
    this.opciones.alError(new Error("Contexto WebGL perdido"));
  };

  private readonly bucle = (): void => {
    // En pantallas de 144 Hz o más no se dibuja en cada ciclo: tope de unos 60 fotogramas por segundo
    if (performance.now() - this.ultimoInstante < INTERVALO_MINIMO_MS) return;
    try {
      this.fotograma();
    } catch (e) {
      this.renderer.setAnimationLoop(null);
      this.opciones.alError(e);
    }
  };

  private fotograma(): void {
    const ahora = performance.now();
    const dtReal = (ahora - this.ultimoInstante) / 1000;
    this.ultimoInstante = ahora;
    const dt = Math.min(dtReal, 0.05);
    this.t += dt;
    if (this.tamanoPendiente) this.ajustarTamano();

    this.calcularPose(dt);
    this.sala.actualizar(this.t, dt);
    this.salon.actualizar(this.t, dt);
    this.maquina.actualizar(this.t, dt);
    this.ambiente.actualizar(this.t, dt);
    this.colocarCamara(dt);
    this.actualizarCursor();

    this.renderer.info.reset();
    this.post.atenuar(this.cierre);
    this.medirGpu(() => this.post.renderizar(dt));
    this.avisarListo();
    this.actualizarDebug(dtReal);
    this.medirRendimiento(dtReal);

    // Al entrar en la pantalla se deja el último fotograma; el integrador destruye el motor.
    if (this.terminado) this.renderer.setAnimationLoop(null);
  }

  /** Avisa una sola vez, tras compileAsync y el primer fotograma dibujado. */
  private avisarListo(): void {
    if (this.avisadoListo) return;
    this.avisadoListo = true;
    this.opciones.alListo?.();
  }

  /** Traza con marca de tiempo (solo con ?debug) para cruzar los cambios con los pantallazos negros. */
  private registrar(mensaje: string): void {
    if (!this.opciones.debug) return;
    const linea = `[arcade ${Math.round(performance.now())} ms] ${mensaje}`;
    console.info(linea);
    const w = window as unknown as { __arcadeLog?: string[] };
    (w.__arcadeLog ??= []).push(linea);
  }

  /** Con ?debug mide el tiempo real de GPU de un fotograma de cada pocos (extensión de consultas de tiempo). */
  private medirGpu(dibujar: () => void): void {
    if (!this.panelDebug) {
      dibujar();
      return;
    }
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const ext = gl.getExtension("EXT_disjoint_timer_query_webgl2");
    if (!ext) {
      dibujar();
      return;
    }
    if (this.consultaGpu) {
      const lista = gl.getQueryParameter(this.consultaGpu, gl.QUERY_RESULT_AVAILABLE);
      const fallo = gl.getParameter(ext.GPU_DISJOINT_EXT);
      if (lista) {
        if (!fallo) this.dbgGpuMs = Number(gl.getQueryParameter(this.consultaGpu, gl.QUERY_RESULT)) / 1e6;
        gl.deleteQuery(this.consultaGpu);
        this.consultaGpu = null;
      }
      dibujar();
      return;
    }
    const consulta = gl.createQuery();
    gl.beginQuery(ext.TIME_ELAPSED_EXT, consulta);
    dibujar();
    gl.endQuery(ext.TIME_ELAPSED_EXT);
    this.consultaGpu = consulta;
  }

  /** Solo con ?debug: muestrea la pantalla y cuenta los fotogramas con zonas negras (ver `negros=` en el panel). */
  private comprobarNegro(): void {
    const gl = this.renderer.getContext();
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    const ancho = gl.drawingBufferWidth;
    const alto = gl.drawingBufferHeight;
    const pixel = new Uint8Array(4);
    let oscuros = 0;
    let total = 0;
    for (let j = 1; j < 6; j++) {
      for (let i = 1; i < 10; i++) {
        gl.readPixels(Math.floor((ancho * i) / 10), Math.floor((alto * j) / 6), 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        total++;
        if (pixel[0] + pixel[1] + pixel[2] < 3) oscuros++;
      }
    }
    // Una escena nocturna tiene algún punto oscuro; más de un cuarto del cuadro a 0 es un fallo
    if (oscuros > total / 4) {
      this.dbgNegros++;
      this.registrar(`negro ${oscuros}/${total} fase=${this.fase} px=${this.renderer.getPixelRatio()} ${gl.drawingBufferWidth}x${gl.drawingBufferHeight}`);
    }
  }

  private actualizarDebug(dtReal: number): void {
    if (!this.panelDebug) return;
    // La lectura de píxeles frena el fotograma: se hace solo de vez en cuando
    if (this.dbgFotogramas % 15 === 0) this.comprobarNegro();
    const programas = this.renderer.info.programs?.length ?? 0;
    if (programas !== this.dbgProgramas) {
      this.dbgProgramas = programas;
      this.registrar(`programs=${programas}`);
    }
    this.dbgFotogramas++;
    this.dbgTiempo += dtReal;
    if (this.dbgTiempo < 0.5) return;
    const info = this.renderer.info.render;
    const ratio = this.renderer.getPixelRatio().toFixed(2);
    this.panelDebug.textContent =
      `${Math.round(this.dbgFotogramas / this.dbgTiempo)} fps\n` +
      `${info.calls} draw calls\n${info.triangles} tris\npx=${ratio} efectos=${this.post.nivel} fase=${this.fase}\n` +
      `programs=${programas} negros=${this.dbgNegros} gpu=${this.dbgGpuMs.toFixed(1)}ms`;
    this.dbgFotogramas = 0;
    this.dbgTiempo = 0;
  }
}

/** Motor vacío para cuando la construcción falla: el error ya se ha notificado. */
const MOTOR_NULO: Motor = { pulsar() {}, irAMaquina() {}, permitirMiradaLibre() {}, destruir() {} };

export const crearMotor: CrearMotor = (contenedor, opciones) => {
  try {
    return new MotorJuego(contenedor, opciones);
  } catch (e) {
    opciones.alError(e);
    return MOTOR_NULO;
  }
};/** Tiempo mínimo entre fotogramas (ms): con 165 Hz solo se dibuja un ciclo de cada tres. */
const INTERVALO_MINIMO_MS = 14;

/**
 * GPU del lienzo. En portátiles con dos tarjetas, dibujar en la potente y mostrar en la integrada
 * (la que lleva la pantalla) da fotogramas a medias en Chrome; por defecto se usa la que muestra la imagen.
 * Con ?gpu=alto se fuerza la potente y con ?gpu=bajo la de bajo consumo.
 */
function elegirGpu(): WebGLPowerPreference {
  const pedido = new URLSearchParams(window.location.search).get("gpu");
  if (pedido === "alto") return "high-performance";
  if (pedido === "bajo") return "low-power";
  return "low-power";
}


