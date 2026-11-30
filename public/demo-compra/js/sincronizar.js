"use strict";
/*
 * Sincronización con la familia (sin DOM): sesión, cola de lotes, envío con reintentos y novedades.
 * La pantalla se entera por alQuedarListo, alRecibirCambios, alPerderAcceso y avisarDeSincronizacion.
 */

const CLAVE_SESION = "listaCompra.sesion";
const CLAVE_COLA = "listaCompra.cola";
const CLAVE_SINCRO = "listaCompra.sincro";
const CLAVE_SOLO_LOCAL = "listaCompra.soloLocal";
/* Las promos de las webs guardadas para verlas sin conexión (externo.js) */
const CLAVE_EXTERNO = "externo-v1";
/* Copia de lo que tenía el móvil antes de unirse a una familia que ya tenía datos */
const CLAVE_ANTES_DE_UNIRSE = "listaCompra.antesDeUnirse";
const ESPERA_ENVIO = 500;
const ESPERA_SONDEO = 20000;
const ESPERA_REINTENTO = 2000;
const ESPERA_MAXIMA_REINTENTO = 60000;
const ESPERA_MAXIMA_PETICION = 15000;
/* Con estas respuestas, repetir el mismo lote no sirve de nada */
const RECHAZOS_DEFINITIVOS = [400, 409, 413, 415];
const MAXIMO_DESHECHOS = 50;
const FRASE_PRIMERA_SUBIDA = "empezó la lista de la familia";
const AVISO_SIN_CONEXION = "No hay conexión con el servidor.";

const sincro = {
  /* { token, usuario, dispositivoId, primero } o null en modo local */
  sesion: null,
  cola: [],
  /* Lotes que el servidor no acepta, a la espera de reintentarlos */
  apartados: [],
  /* { loteId, fallos, contarDesde } del lote que está dando 5xx */
  atasco: null,
  /* Se ha dejado sin aplicar algo recibido porque aquí había cambios sin enviar */
  hayOmitidos: false,
  /* Último seq recibido y si ya se ha cargado el estado completo */
  desde: 0,
  iniciado: false,
  /* Hay que volver a pedir el estado completo (tras deshacer, un conflicto o un rechazo) */
  pendienteEstado: false,
  ocupado: false,
  otraVez: false,
  /* El ciclo en marcha, para quien tenga que esperarlo */
  ciclo: null,
  /* Mientras se cambia de usuario no se envía ni se recibe */
  pausada: false,
  /* Se ha pedido cambiar de usuario y no consta cómo ha acabado */
  usuarioPorConfirmar: false,
  sinRed: false,
  /* La hora de la última respuesta del servidor (cabecera Date), o null si aún no se sabe */
  horaServidor: null,
  fallos: 0,
  temporizador: 0
};

class FalloDeApi extends Error {
  constructor(estado, mensaje) {
    super(mensaje);
    this.name = "FalloDeApi";
    /* 0: no se ha podido hablar con el servidor */
    this.estado = estado;
  }
}

/* Llegó cuando ya no se usa la sesión con la que se pidió: no se hace nada con ella */
class FalloDeSesionAnterior extends FalloDeApi {
  constructor() {
    super(0, "La sesión ha cambiado.");
    this.name = "FalloDeSesionAnterior";
  }
}

/* ---------- Modo ---------- */
/* La demo publicada pone esta marca: sus peticiones las atiende un servidor falso dentro de la página */
function hayServidorDeDemo() {
  return globalThis.LISTA_SERVIDOR_DEMO === true;
}

/* Con file:// o con el servidor falso la app es la demostración: datos de ejemplo y nada de red real */
function esDemo() {
  return typeof location === "undefined" || location.protocol === "file:" || hayServidorDeDemo();
}

function estaSincronizado() {
  return sincro.sesion !== null;
}

function usaSoloEsteMovil() {
  return leerGuardado(CLAVE_SOLO_LOCAL) !== null;
}

/* En la web, sin sesión y sin haber elegido usar solo este móvil, toca la pantalla de alta */
function necesitaAlta() {
  return (!esDemo() || hayServidorDeDemo()) && !estaSincronizado() && !usaSoloEsteMovil();
}

function actualizarHoy() {
  HOY = esDemo() ? new Date(FECHA_DEMO) : new Date();
}

/* ---------- Lo que se guarda de la conexión ---------- */
function leerObjetoGuardado(clave) {
  try {
    return JSON.parse(leerGuardado(clave));
  } catch (error) {
    return null;
  }
}

function guardarCola() {
  return escribirConPrioridad(CLAVE_COLA, JSON.stringify(sincro.cola));
}

function guardarMarcas() {
  const marcas = {
    desde: sincro.desde, iniciado: sincro.iniciado, pendienteEstado: sincro.pendienteEstado,
    atasco: sincro.atasco, hayOmitidos: sincro.hayOmitidos, usuarioPorConfirmar: sincro.usuarioPorConfirmar
  };
  escribirGuardado(CLAVE_SINCRO, JSON.stringify(marcas));
}

function cargarConexion() {
  if (esDemo() && !hayServidorDeDemo()) { return; }
  sincro.sesion = leerObjetoGuardado(CLAVE_SESION);
  if (!estaSincronizado()) { return; }
  Object.assign(sincro, leerObjetoGuardado(CLAVE_SINCRO));
  sincro.cola = leerObjetoGuardado(CLAVE_COLA) || [];
  sincro.apartados = leerObjetoGuardado(CLAVE_APARTADOS) || [];
  /* El usuario lo fija el token */
  ui.usuario = sincro.sesion.usuario;
}

function reiniciarSincronizacion() {
  sincro.cola = [];
  sincro.desde = 0;
  sincro.iniciado = false;
  sincro.pendienteEstado = false;
  sincro.apartados = [];
  sincro.atasco = null;
  sincro.hayOmitidos = false;
  sincro.usuarioPorConfirmar = false;
  /* Se pasa por aquí al cerrar la sesión y al entrar en otra familia */
  borrarGuardado(CLAVE_EXTERNO);
  olvidarCatalogos();
  guardarCola();
  guardarApartados();
  guardarMarcas();
}

/* Tras el alta o el canje; devuelve false si el móvil no deja guardar la sesión */
function guardarSesion(credencial, primero) {
  const sesion = {
    token: credencial.token, usuario: credencial.usuario, dispositivoId: credencial.dispositivoId, primero: primero,
    familia: familiaDeCredencial(credencial)
  };
  if (esListaDeMiembros(credencial.miembros)) { sesion.miembros = credencial.miembros; }
  /* Con el código de familia se entra como el primer miembro y después se pregunta quién es */
  if (credencial.elegir === true) { sesion.elegir = true; }
  reiniciarSincronizacion();
  borrarGuardado(CLAVE_SOLO_LOCAL);
  const guardada = escribirGuardado(CLAVE_SESION, JSON.stringify(sesion));
  if (guardada) { borrarGuardado(CLAVE_FAMILIA_DE_LOS_DATOS); }
  return guardada;
}

function elegirSoloEsteMovil() {
  return escribirGuardado(CLAVE_SOLO_LOCAL, "1");
}

function dejarSoloEsteMovil() {
  borrarGuardado(CLAVE_SOLO_LOCAL);
}

/* Lo que no se había enviado no se borra: queda guardado para ese usuario */
function perderAcceso() {
  confirmarCambios();
  clearTimeout(sincro.temporizador);
  const sinEnviar = conservarSinEnviar(sincro.sesion.usuario);
  recordarFamiliaDeLosDatos(familiaDeSesion());
  /* En modo local solo se puede elegir entre los cuatro de siempre */
  if (!USUARIOS.includes(ui.usuario)) { ui.usuario = USUARIOS[0]; }
  sincro.sesion = null;
  borrarGuardado(CLAVE_SESION);
  reiniciarSincronizacion();
  alPerderAcceso(sinEnviar);
}

/* ---------- Cola de lotes ---------- */
/* Mete en la cola los lotes de un cambio y devuelve sus ids. La frase va solo en el primero */
function encolar(grupos, frase, deshace) {
  const trozos = trocearOperaciones(grupos);
  const ids = [];
  for (let i = 0; i < trozos.length; i++) {
    const lote = { loteId: nuevoId(), operaciones: trozos[i] };
    if (i === 0 && frase) { lote.texto = frase.slice(0, MAXIMO_TEXTO_SERVIDOR); }
    if (deshace) { lote.deshace = deshace.slice(-MAXIMO_DESHECHOS); }
    sincro.cola.push(lote);
    ids.push(lote.loteId);
  }
  if (ids.length === 0) { return ids; }
  anotarGuardado(guardarCola());
  if (sincro.ocupado) {
    sincro.otraVez = true;
  } else {
    programar(ESPERA_ENVIO);
  }
  actualizarFranja();
  return ids;
}

/* Recuerda en el cambio abierto sus lotes y cómo estaba cada entidad antes y después */
function apuntarEnCambio(cambio, tocadas, ids) {
  cambio.lotes.push(...ids);
  for (let i = 0; i < tocadas.length; i++) {
    const anterior = buscarTocada(cambio.tocadas, tocadas[i]);
    if (anterior) {
      anterior.despues = tocadas[i].despues;
    } else {
      cambio.tocadas.push(Object.assign({}, tocadas[i]));
    }
  }
}

function buscarTocada(lista, tocada) {
  for (let i = 0; i < lista.length; i++) {
    if (lista[i].tipo === tocada.tipo && lista[i].id === tocada.id) { return lista[i]; }
  }
  return null;
}

/* Cada cambio confirmado va a la familia o, en modo local, al historial de este móvil */
function publicarCambio(tocadas, frase, cambio) {
  if (cambio && frase && !cambio.frase) { cambio.frase = frase; }
  if (!estaSincronizado()) {
    anotarEnHistorial(ui.usuario, frase);
    return;
  }
  const ids = encolar(gruposDeEnvio(tocadas, false), frase);
  if (cambio) { apuntarEnCambio(cambio, tocadas, ids); }
}

/*
 * Deshacer en familia: se pide al servidor el inverso de los lotes del cambio, que solo se aplica
 * donde nadie más haya tocado. Después se vuelve a pedir el estado, que es el que manda.
 */
function publicarDeshacer(cambio, frase) {
  depurar(datos);
  fijarBase();
  anotarGuardado(guardarDatos());
  if (cambio.lotes.length === 0) { return; }
  const invertidas = [];
  for (let i = 0; i < cambio.tocadas.length; i++) {
    const tocada = cambio.tocadas[i];
    /* El catálogo no se borra: otro móvil puede estar usando ya el producto nuevo */
    if (tocada.tipo === "producto" && !tocada.antes) { continue; }
    invertidas.push({ tipo: tocada.tipo, id: tocada.id, antes: tocada.despues, despues: tocada.antes });
  }
  sincro.pendienteEstado = true;
  guardarMarcas();
  encolar(gruposDeEnvio(invertidas, true), frase, cambio.lotes);
}

/* ---------- Red ---------- */
function tokenDeSesion() {
  return estaSincronizado() ? sincro.sesion.token : null;
}

function exigirMismaSesion(token) {
  if (tokenDeSesion() !== token) { throw new FalloDeSesionAnterior(); }
}

/* "otroToken" sustituye al de la sesión */
function opcionesDePeticion(metodo, senal, otroToken) {
  const opciones = { method: metodo, headers: {}, cache: "no-store" };
  const token = otroToken || tokenDeSesion();
  if (token) { opciones.headers.Authorization = "Bearer " + token; }
  if (senal) {
    opciones.signal = senal;
  } else if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) {
    opciones.signal = AbortSignal.timeout(ESPERA_MAXIMA_PETICION);
  }
  return opciones;
}

function falloDeRespuesta(estado, contenido) {
  return new FalloDeApi(estado, (contenido && contenido.error) || "El servidor no responde.");
}

function anotarHoraDelServidor(respuesta) {
  const hora = Date.parse(respuesta.headers.get("Date"));
  if (!Number.isNaN(hora)) { sincro.horaServidor = hora; }
}

/* Con "senal", quien llama decide cuánto esperar y puede cancelar */
async function pedirApi(metodo, ruta, cuerpo, senal, otroToken) {
  const pedidaCon = tokenDeSesion();
  const opciones = opcionesDePeticion(metodo, senal, otroToken);
  if (cuerpo !== undefined) {
    opciones.headers["Content-Type"] = "application/json";
    opciones.body = JSON.stringify(cuerpo);
  }
  let respuesta = null;
  let contenido = null;
  try {
    respuesta = await fetch(ruta, opciones);
    anotarHoraDelServidor(respuesta);
    contenido = await respuesta.json();
  } catch (error) {
    exigirMismaSesion(pedidaCon);
    if (!respuesta || respuesta.ok) { throw new FalloDeApi(0, AVISO_SIN_CONEXION); }
  }
  exigirMismaSesion(pedidaCon);
  if (!respuesta.ok) { throw falloDeRespuesta(respuesta.status, contenido); }
  return contenido;
}

/* Descarga un archivo tal como lo manda el servidor; los errores llegan como JSON */
async function pedirArchivoApi(ruta) {
  const pedidaCon = tokenDeSesion();
  let respuesta = null;
  let contenido = null;
  try {
    respuesta = await fetch(ruta, opcionesDePeticion("GET"));
    contenido = respuesta.ok ? await respuesta.blob() : await respuesta.json();
  } catch (error) {
    if (!respuesta || respuesta.ok) { throw new FalloDeApi(0, AVISO_SIN_CONEXION); }
  }
  exigirMismaSesion(pedidaCon);
  if (!respuesta.ok) { throw falloDeRespuesta(respuesta.status, contenido); }
  return contenido;
}

function avisarConflictoDeDeshacer(conflictos) {
  const quien = conflictos[0].quien ? nombreDe(conflictos[0].quien) : "otra persona";
  avisarDeSincronizacion("No se puede deshacer: " + quien + " lo cambió",
    conflictos.length > 1 ? ["Lo demás sí se ha deshecho."] : []);
}

async function enviarLote(lote) {
  try {
    const respuesta = await pedirApi("POST", "/api/lote", lote);
    if (respuesta.conflictos.length === 0) { return; }
    sincro.pendienteEstado = true;
    if (lote.deshace) { avisarConflictoDeDeshacer(respuesta.conflictos); }
  } catch (error) {
    if (!RECHAZOS_DEFINITIVOS.includes(error.estado)) { throw error; }
    sincro.pendienteEstado = true;
    avisarDeSincronizacion("Un cambio no se ha podido guardar en la familia", []);
  }
}

/* En orden y de uno en uno; un lote repetido no se aplica dos veces */
async function enviarCola() {
  while (sincro.cola.length > 0) {
    const lote = sincro.cola[0];
    if (dependeDeLotes(lote, sincro.apartados)) {
      apartar(lote);
    } else {
      await enviarLote(lote);
      quitarDeCola(lote);
      guardarCola();
      guardarMarcas();
    }
    actualizarFranja();
  }
}

/* Lo recibido no se compara ni se vuelve a enviar, y no dispara la reposición */
function adoptar(nuevos) {
  depurar(nuevos);
  /* La excepción: la marca de borrado que se quita aquí sí se envía */
  encolar(gruposDeRecuperacion(recuperarRetiradosEnUso(nuevos)));
  if (comparar(datos, nuevos).length === 0) { return; }
  Object.assign(datos, nuevos);
  fijarBase();
  anotarGuardado(guardarDatos());
  alRecibirCambios();
}

function conservarFotos(nuevos) {
  for (let i = 0; i < nuevos.productos.length; i++) {
    const anterior = productoPorId(nuevos.productos[i].id);
    if (anterior) { nuevos.productos[i].imagen = anterior.imagen; }
  }
}

/* Lo que tiene cambios sin enviar se queda como está en este móvil: lo recibido lo pisaría */
function conservarLoNoEnviado(nuevos, sinEnviar) {
  const operaciones = Array.from(sinEnviar.values());
  for (let i = 0; i < operaciones.length; i++) {
    const definicion = definicionDeRecibida(operaciones[i]);
    if (!definicion) { continue; }
    const lista = nuevos[definicion.lista];
    const posicion = posicionPor(lista, definicion.clave, operaciones[i].id);
    const local = entidadEn(datos, definicion, operaciones[i].id);
    if (!local) {
      if (posicion >= 0) { lista.splice(posicion, 1); }
    } else if (posicion >= 0) {
      lista[posicion] = local;
    } else {
      lista.push(local);
    }
  }
}

function adoptarEstado(estado) {
  const nuevos = datosVacios();
  ponerEntidades(nuevos, estado.entidades);
  conservarFotos(nuevos);
  const sinEnviar = entidadesSinEnviar();
  conservarLoNoEnviado(nuevos, sinEnviar);
  sincro.hayOmitidos = sinEnviar.size > 0;
  sincro.desde = estado.hasta;
  sincro.pendienteEstado = false;
  adoptar(nuevos);
  guardarMarcas();
}

async function traerEstado() {
  const estado = await pedirApi("GET", "/api/estado");
  confirmarCambios();
  adoptarUsuario(estado.usuario);
  adoptarEstado(estado);
  anotarFotosHasta(estado.fotosHasta);
}

function sinLoNoEnviado(cambios) {
  const sinEnviar = entidadesSinEnviar();
  const libres = [];
  for (let i = 0; i < cambios.length; i++) {
    if (!sinEnviar.has(claveDeOperacion(cambios[i]))) { libres.push(cambios[i]); }
  }
  return libres;
}

async function recibirNovedades() {
  /* Lo que se dejó sin aplicar se recupera cuando ya no queda nada por enviar */
  if (sincro.pendienteEstado || (sincro.hayOmitidos && lotesRetenidos().length === 0)) {
    await traerEstado();
    return;
  }
  const cambios = [];
  let pagina = { hasta: sincro.desde };
  do {
    pagina = await pedirApi("GET", "/api/cambios?desde=" + pagina.hasta);
    if (pagina.requiereEstado) {
      await traerEstado();
      return;
    }
    cambios.push(...pagina.cambios);
  } while (pagina.hayMas);
  confirmarCambios();
  adoptarUsuario(pagina.usuario);
  sincro.desde = pagina.hasta;
  const libres = sinLoNoEnviado(cambios);
  if (libres.length < cambios.length) { sincro.hayOmitidos = true; }
  if (libres.length > 0) {
    const nuevos = structuredClone(datos);
    ponerEntidades(nuevos, libres);
    adoptar(nuevos);
  }
  guardarMarcas();
  anotarFotosHasta(pagina.fotosHasta);
}

/* El primer móvil sube lo que ya tenga: fuera de la demostración nunca hay datos de ejemplo */
function subirDatosDeEsteMovil() {
  const vacios = datosVacios();
  vacios.tiendas = [];
  encolar(gruposDeEnvio(entidadesTocadas(comparar(vacios, datos), vacios, datos), false), FRASE_PRIMERA_SUBIDA);
}

async function cargarEstadoInicial() {
  const estado = await pedirApi("GET", "/api/estado");
  adoptarUsuario(estado.usuario);
  if (sincro.sesion.primero && estado.entidades.length === 0) {
    sincro.desde = estado.hasta;
    /* La copia local, que se sube entera, ya lleva lo que quedó sin enviar */
    olvidarRecuperables(sincro.sesion.usuario);
    subirDatosDeEsteMovil();
  } else {
    if (datos.productos.length > 0) { escribirGuardado(CLAVE_ANTES_DE_UNIRSE, JSON.stringify(datos)); }
    adoptarEstado(estado);
  }
  sincro.iniciado = true;
  guardarMarcas();
  anotarFotosHasta(estado.fotosHasta);
  alQuedarListo();
}

/* ---------- Ciclo ---------- */
async function pasoDeSincronizacion() {
  /* Antes de enviar nada hay que saber a nombre de quién saldría */
  if (sincro.usuarioPorConfirmar) { await confirmarUsuario(); }
  if (!sincro.iniciado) { await cargarEstadoInicial(); }
  try {
    await enviarCola();
  } catch (error) {
    await atenderEnvioFallido(error);
    return;
  }
  await recibirNovedades();
  /* Solo con todo al día se sabe qué ofertas viejas y qué salidas siguen ahí */
  if (sincro.cola.length === 0 && !sincro.hayOmitidos) {
    limpiarOfertasViejas();
    ponerSalidasAlDia();
  }
  /* Algo se ha hecho mientras se recibía */
  if (sincro.cola.length > 0) { sincro.otraVez = true; }
}

/*
 * Aunque no se pueda enviar, se recibe. Que recibir funcione indica además que el 5xx es cosa
 * de ese lote y no una caída del servidor: solo entonces cuenta para trocearlo o apartarlo.
 */
async function atenderEnvioFallido(error) {
  if (error.estado === 401 || error instanceof FalloDeSesionAnterior) { throw error; }
  const lote = sincro.cola[0];
  await recibirNovedades();
  if (!tratarAtasco(lote, error)) { throw error; }
  sincro.otraVez = true;
}

function anotarFallo(error) {
  if (error instanceof FalloDeSesionAnterior) { return; }
  if (error.estado === 401) {
    perderAcceso();
    return;
  }
  if (!(error instanceof FalloDeApi)) { console.error("Fallo al sincronizar:", error); }
  sincro.fallos++;
  sincro.sinRed = error.estado === 0;
}

/* Nunca hay dos ciclos a la vez: si se pide otro durante uno, se repite al terminar */
function sincronizar() {
  if (!estaSincronizado() || sincro.pausada) { return Promise.resolve(); }
  if (sincro.ocupado) {
    sincro.otraVez = true;
  } else {
    sincro.ciclo = hacerCiclo();
  }
  return sincro.ciclo;
}

async function hacerCiclo() {
  sincro.ocupado = true;
  clearTimeout(sincro.temporizador);
  try {
    do {
      sincro.otraVez = false;
      await pasoDeSincronizacion();
    } while (sincro.otraVez);
    sincro.fallos = 0;
    sincro.sinRed = false;
    /* Las fotos van después de los cambios, y sin hacerlos esperar */
    if (sincro.cola.length === 0) { sincronizarFotos(); }
  } catch (error) {
    anotarFallo(error);
  } finally {
    sincro.ocupado = false;
  }
  programarSiguiente();
  actualizarFranja();
}

function programar(espera) {
  clearTimeout(sincro.temporizador);
  sincro.temporizador = setTimeout(sincronizar, espera);
}

function esperaTrasFallos(fallos) {
  return Math.min(ESPERA_MAXIMA_REINTENTO, ESPERA_REINTENTO * Math.pow(2, fallos - 1));
}

/* Solo se sondea con la app a la vista; tras un fallo se espera cada vez más */
function programarSiguiente() {
  if (!estaSincronizado() || document.visibilityState !== "visible") { return; }
  programar(sincro.fallos > 0 ? esperaTrasFallos(sincro.fallos) : ESPERA_SONDEO);
}

function alCambiarVisibilidad() {
  if (document.visibilityState === "visible") {
    /* En familia las salidas se ponen al día al sincronizar, cuando se sabe cómo están */
    if (!estaSincronizado()) { ponerSalidasAlDia(); }
    refrescarMiembros();
    sincronizar();
  } else if (sincro.cola.length === 0) {
    clearTimeout(sincro.temporizador);
  }
}

function alPerderRed() {
  sincro.sinRed = true;
  actualizarFranja();
}

function textoFranjaDeConexion() {
  const total = sincro.cola.length;
  const cuantos = " · " + total + (total === 1 ? " cambio" : " cambios");
  if (sincro.sinRed) { return "Sin cobertura" + cuantos; }
  return sincro.fallos > 0 && total > 0 ? "El servidor no responde" + cuantos : "";
}
