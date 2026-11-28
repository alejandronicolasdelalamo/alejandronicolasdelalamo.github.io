"use strict";
/* Pintado general, navegación, acciones, eventos y arranque */

function vistaActual() {
  return ui.enCompra ? "compra" : ui.pestana;
}

/* En cada pantalla solo se destaca una acción principal */
function renderizarAccionesFijas() {
  const vista = vistaActual();
  const enCarro = articulosEnCarro().length;
  const confirmar = (vista === "lista" || vista === "compra") && enCarro > 0;
  porId("zona-confirmar").hidden = !confirmar;
  porId("boton-confirmar").textContent = "Ya está comprado (" + enCarro + ")";
  porId("boton-modo-compra").className = "boton " + (confirmar ? "boton-borde" : "boton-primario");
  renderizarBotonIdeas(vista);
}

/* Lo que se pinta en cada vista */
const RENDER_VISTA = {
  lista: renderizarLista, casa: renderizarCasa, ideas: renderizarIdeas, gastos: renderizarGastos,
  ajustes: renderizarAjustes, compra: renderizarCompra
};

/* Lo que está a la vista o debe estar al día en cualquier pantalla */
function renderizarComun() {
  renderizarUsuario();
  actualizarFranja();
  renderizarAccionesFijas();
  renderizarInsignias();
  actualizarEnlaceWhatsapp();
}

/* Lo desactivado, lo oculto y lo que está dentro de algo inerte no puede recibir el foco */
function estaDisponible(elemento) {
  return !elemento.disabled && !elemento.closest("[inert]") && elemento.getClientRects().length > 0;
}

/* Con un menú abierto, el foco solo puede estar dentro de él */
function zonaDeFoco(elemento) {
  return elemento.closest("dialog.menu[open]") || porId("contenido");
}

/* Controles de una zona que pueden recibir el foco, en orden de lectura */
function controlesDisponibles(zona) {
  const todos = zona.querySelectorAll("button, a[href], input, select");
  const resultado = [];
  for (let i = 0; i < todos.length; i++) {
    if (estaDisponible(todos[i])) { resultado.push(todos[i]); }
  }
  return resultado;
}

function controlConClave(controles, clave) {
  for (let i = 0; i < controles.length; i++) {
    if (controles[i].dataset.foco === clave) { return controles[i]; }
  }
  return null;
}

/*
 * Si lo que tenía el foco desaparece, queda oculto o se desactiva, el foco pasa a su sustituto,
 * al control que ahora ocupa su posición o, en último caso, al encabezado.
 */
function recuperarFoco(anterior, zona, clave, posicion) {
  if (document.activeElement === anterior && estaDisponible(anterior)) { return; }
  const controles = controlesDisponibles(zona);
  const mismo = clave ? controlConClave(controles, clave) : null;
  if (mismo) {
    mismo.focus({ preventScroll: true });
  } else if (controles[posicion]) {
    controles[posicion].focus();
  } else {
    enfocarEncabezado();
  }
}

/* Repinta la vista visible y lo común, y conserva el foco del teclado */
function renderizar() {
  actualizarHoy();
  const anterior = document.activeElement;
  const habiaFoco = Boolean(anterior) && anterior !== document.body;
  /* La zona y la posición se toman antes de pintar: después el elemento puede no estar */
  const zona = habiaFoco ? zonaDeFoco(anterior) : null;
  const posicion = habiaFoco ? controlesDisponibles(zona).indexOf(anterior) : -1;
  RENDER_VISTA[vistaActual()]();
  renderizarComun();
  if (habiaFoco) { recuperarFoco(anterior, zona, anterior.dataset.foco, posicion); }
}

/* ---------- Navegación ---------- */
function mostrarVista() {
  const vista = vistaActual();
  const vistas = Object.keys(RENDER_VISTA);
  for (let i = 0; i < vistas.length; i++) {
    porId("vista-" + vistas[i]).hidden = vistas[i] !== vista;
  }
  porId("app").classList.toggle("en-compra", ui.enCompra);
  porId("barra").hidden = vista !== "lista";
  porId("boton-menu-compra").hidden = vista !== "lista";
  porId("contenido").scrollTop = 0;
}

function dejarDeMirarLista() {
  const vista = vistaActual();
  if (vista === "lista" || vista === "compra") { marcarEncargosVistos(); }
}

function cambiarPestana(pestana) {
  dejarDeMirarLista();
  ui.pestana = pestana;
  const botones = document.querySelectorAll(".pestana");
  for (let i = 0; i < botones.length; i++) {
    if (botones[i].dataset.valor === pestana) {
      botones[i].setAttribute("aria-current", "page");
      porId("titulo").textContent = botones[i].dataset.titulo;
    } else {
      botones[i].removeAttribute("aria-current");
    }
  }
  ocultarAviso();
  mostrarVista();
  renderizar();
  alCambiarDeAjustes(pestana);
}

function filtrar(tienda) {
  ui.filtro = tienda;
  renderizar();
}

function plegar(clave) {
  ui.plegadas[clave] = !ui.plegadas[clave];
  renderizar();
}

function entrarCompra() {
  ui.enCompra = true;
  porId("compra-tienda").textContent = ui.filtro === TODOS ? "Modo compra" : ui.filtro;
  ocultarAviso();
  mostrarVista();
  renderizar();
  porId("boton-salir").focus();
}

function salirCompra() {
  dejarDeMirarLista();
  ui.enCompra = false;
  ocultarAviso();
  mostrarVista();
  renderizar();
}

/* ---------- Eventos ---------- */
const ACCIONES = {
  cambiarPestana: cambiarPestana, filtrar: filtrar, plegar: plegar, alternarCarro: alternarCarro,
  confirmarCompra: confirmarCompra, abrirMover: abrirMover, voyYo: voyYo, cancelarSalida: cancelarSalida,
  terminarSalida: terminarSalida, noNecesitoNada: noNecesitoNada, abrirEncargo: abrirEncargo, rellenarEncargo: rellenarEncargo,
  alternarGastar: alternarGastar, alternarTodasGastar: alternarTodasGastar, alternarMas: alternarMas, alternarFechaTarjeta: alternarFechaTarjeta,
  gastado: gastado, apuntarGastado: apuntarGastado, congelar: congelar, aunEstaBien: aunEstaBien, yaNoEsta: yaNoEsta,
  elegirCaducidad: elegirCaducidad, ponerOtraFecha: ponerOtraFecha, elegirCaducidadHoja: elegirCaducidadHoja,
  alternarSugerencias: alternarSugerencias, apuntarSugerencia: apuntarSugerencia, descartarSugerencia: descartarSugerencia,
  abrirDetalle: abrirDetalle, abrirFicha: abrirFicha, cambiarCantidad: cambiarCantidad, guardarFicha: guardarFicha,
  abrirMenuSuper: abrirMenuSuper, abrirMenuCompra: abrirMenuCompra,
  cerrarHoja: cerrarHoja, elegirFoto: elegirFoto, quitarFoto: quitarFoto,
  entrarCompra: entrarCompra, salirCompra: salirCompra,
  marcarEstado: marcarEstado, quedaUnoMenos: quedaUnoMenos, quedaUnoMas: quedaUnoMas, cambiarMinimo: cambiarMinimo,
  pedirRestablecer: pedirRestablecer, restablecerDemo: restablecerDemo, abrirNuevoCasa: abrirNuevoCasa,
  cambiarVistaCasa: cambiarVistaCasa, abrirMueble: abrirMueble, cerrarMueble: cerrarMueble, alternarParte: alternarParte,
  abrirProductoCasa: abrirProductoCasa, estadoDesdePanel: estadoDesdePanel, gastadoDesdePanel: gastadoDesdePanel,
  congelarDesdePanel: congelarDesdePanel, fichaDesdePanel: fichaDesdePanel, verEnCasa: verEnCasa,
  abrirEscaner: abrirEscaner, mostrarCamara: mostrarCamara, leerCodigo: leerCodigo, confirmarCodigo: confirmarCodigo,
  abrirEscanerGastar: abrirEscanerGastar, ponerZoom: ponerZoom, elegirFormaEscaner: elegirFormaEscaner, elegirFotoDeCodigo: elegirFotoDeCodigo, fotoDesdeEscaner: fotoDesdeEscaner, manualDesdeEscaner: manualDesdeEscaner,
  abrirTique: abrirTique, elegirFotoDeTique: elegirFotoDeTique, revisarTextoPegado: revisarTextoPegado,
  anadirConFoto: anadirConFoto, escribirAMano: escribirAMano, cambiarCantidadConfirmar: cambiarCantidadConfirmar,
  elegirFotoConfirmar: elegirFotoConfirmar, quitarFotoConfirmar: quitarFotoConfirmar,
  aceptarEnvioDeFotos: aceptarEnvioDeFotos, cancelarLectura: cancelarLectura,
  elegirPastilla: elegirPastilla, abrirPlantilla: abrirPlantilla, cerrarPlantilla: cerrarPlantilla,
  seleccionar: seleccionar, marcarLinea: marcarLinea, alternarFavorito: alternarFavorito,
  anadirIdeas: anadirIdeas, anadirOferta: anadirOferta,
  alternarCompra: alternarCompra, volverAAnadir: volverAAnadir, moverSeccion: moverSeccion,
  abrirEscucha: abrirEscucha, pararEscucha: pararEscucha, cancelarEscucha: cancelarEscucha,
  deshacer: deshacer, ocultarAviso: ocultarAviso,
  abrirHistorial: abrirHistorial, verMasHistorial: verMasHistorial,
  usarSoloEsteMovil: usarSoloEsteMovil, conectarConFamilia: conectarConFamilia, reintentarConexion: reintentarConexion,
  alternarOtrosUsuarios: alternarOtrosUsuarios, elegirUsuario: elegirUsuario,
  abrirFamilia: abrirFamilia, crearCodigoDeInvitacion: crearCodigoDeInvitacion, quitarAcceso: quitarAcceso,
  reintentarApartados: reintentarApartados, enviarRecuperados: enviarRecuperados,
  quitarDeLista: quitarDeLista, quitarDesdeFicha: quitarDesdeFicha, eliminarDeCasa: eliminarDeCasa,
  eliminarDeCasaDesdeFicha: eliminarDeCasaDesdeFicha, pedirBorrarProducto: pedirBorrarProducto, borrarProducto: borrarProducto,
  actualizarApp: actualizarApp,
  abrirSiri: abrirSiri, crearTokenDeSiri: crearTokenDeSiri, anularTokenDeSiri: anularTokenDeSiri, copiarCampo: copiarCampo,
  aceptarPregunta: aceptarPregunta, hacerCopiaAhora: hacerCopiaAhora, verTodasLasCopias: verTodasLasCopias,
  prepararCopiaParaGuardar: prepararCopiaParaGuardar, guardarCopiaPreparada: guardarCopiaPreparada,
  pedirRestaurarCopia: pedirRestaurarCopia, crearCodigosNuevos: crearCodigosNuevos, copiarCodigos: copiarCodigos,
  compartirCodigos: compartirCodigos, prepararFotos: prepararFotos, guardarFotosPreparadas: guardarFotosPreparadas,
  elegirArchivoDeFotos: elegirArchivoDeFotos, activarAvisos: activarAvisos, desactivarAvisos: desactivarAvisos,
  enviarAvisoDePrueba: enviarAvisoDePrueba
};

function alPulsar(evento) {
  const objetivo = evento.target.closest("[data-accion]");
  if (!objetivo) { return; }
  const accion = objetivo.dataset.accion;
  if (!Object.hasOwn(ACCIONES, accion)) { return; }
  cerrarMenuDe(objetivo);
  ACCIONES[accion](objetivo.dataset.valor);
}

document.addEventListener("click", alPulsar);
document.addEventListener("change", alCambiarTicket);
porId("barra").addEventListener("submit", alEnviarBarra);
porId("buscar-casa").addEventListener("input", alBuscarEnCasa);
window.addEventListener("resize", alRedimensionarCocina);
/* El aviso encoge la zona principal sin que cambie la ventana */
new ResizeObserver(ajustarAltoEscena).observe(porId("contenido"));
porId("vista-casa").addEventListener("keydown", alTeclaCasa);
porId("casa-producto").addEventListener("close", alCerrarPanelCasa);
porId("buscar-favoritos").addEventListener("input", renderizarIdeas);
porId("vista-ajustes").addEventListener("change", alCambiarAjuste);
porId("hoja-seccion").addEventListener("change", alCambiarMemoria);
porId("hoja-tienda").addEventListener("change", alCambiarMemoria);
porId("hoja-seguir").addEventListener("change", alCambiarSeguir);
porId("hoja-contar").addEventListener("change", pintarZonaCuenta);
porId("hoja-archivo").addEventListener("change", alElegirArchivo);
porId("hoja-chips").addEventListener("change", alCambiarFechaHoja);
porId("encargo-formulario").addEventListener("submit", enviarEncargo);
porId("mover-lista").addEventListener("change", alMover);
/* El evento close cubre tanto "Listo" como la tecla Escape */
porId("mover").addEventListener("close", reanudarAviso);
porId("zona-aviso").addEventListener("touchstart", alTocarAviso, { passive: true });
porId("zona-aviso").addEventListener("touchend", alSoltarAviso);
porId("zona-aviso").addEventListener("touchcancel", alSoltarAviso);
porId("nuevo-formulario").addEventListener("submit", guardarNuevo);
porId("nuevo-nombre").addEventListener("input", alEscribirNombre);
porId("nuevo-seccion").addEventListener("change", alElegirSeccionNueva);
porId("consentimiento").addEventListener("close", alCerrarConsentimiento);
/* Escape cancela la lectura igual que el botón */
porId("leyendo").addEventListener("cancel", cancelarLectura);
porId("producto-archivo").addEventListener("change", alElegirFotoDeProducto);
porId("confirmar-formulario").addEventListener("submit", enviarConfirmacion);
porId("confirmar-nombre").addEventListener("input", alEscribirNombreConfirmar);
porId("confirmar-seccion").addEventListener("change", alElegirSeccionConfirmar);
porId("confirmar-unidad").addEventListener("change", alElegirUnidadConfirmar);
porId("confirmar-destino").addEventListener("change", pintarDestinoConfirmar);
porId("confirmar-archivo").addEventListener("change", alElegirFotoConfirmar);
porId("escaner-formulario").addEventListener("submit", enviarNumero);
porId("escaner-archivo").addEventListener("change", alElegirFotoDeCodigo);
/* La cámara se apaga se cierre como se cierre */
porId("escaner").addEventListener("close", pararCamara);
document.addEventListener("visibilitychange", alOcultarConEscaner);
porId("tique-archivo").addEventListener("change", alElegirFotoDeTique);
porId("tique-formulario").addEventListener("submit", enviarTique);
porId("tique-cabecera").addEventListener("input", alCambiarCabeceraDeTique);
porId("tique-lineas").addEventListener("input", alCambiarLineaDeTique);
porId("tique-pendientes").addEventListener("change", alCambiarQuitarDeTique);
/* La tecla Escape cierra la escucha sin pasar por los botones */
porId("escucha").addEventListener("cancel", cancelarEscucha);

const menus = document.querySelectorAll("dialog.menu");
for (let i = 0; i < menus.length; i++) {
  menus[i].addEventListener("close", alCerrarMenu);
  menus[i].addEventListener("click", alPulsarFondoMenu);
}

porId("alta-invitacion").addEventListener("submit", enviarInvitacion);
porId("alta-primero").addEventListener("submit", enviarClaveDeAlta);
porId("alta").addEventListener("cancel", alCancelarAlta);
porId("cambiando-usuario").addEventListener("cancel", alCancelarAlta);
porId("siri").addEventListener("close", alCerrarSiri);
porId("alta-recuperacion").addEventListener("submit", enviarCodigoDeRecuperacion);
porId("pregunta").addEventListener("close", alCerrarPregunta);
porId("bloque-copias").addEventListener("toggle", alAbrirCopias);
porId("bloque-recuperacion").addEventListener("toggle", alAbrirRecuperacion);
porId("bloque-fotos").addEventListener("toggle", olvidarFotosPreparadas);
porId("fotos-archivo").addEventListener("change", alElegirArchivoDeFotos);
porId("push-opciones").addEventListener("change", alCambiarAvisos);
window.addEventListener("online", sincronizar);
window.addEventListener("offline", alPerderRed);
document.addEventListener("visibilitychange", alCambiarVisibilidad);

iniciarDatos();
renderizarAjustesFijos();
prepararModo();
renderizar();
iniciarConexion();
registrarServiceWorker();
iniciarAvisos();
