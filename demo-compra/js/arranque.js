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
  porId("boton-modo-compra").classList.toggle("destacada", !confirmar);
  /* Una sola acción destacada: con compra por confirmar, el escáner pasa a segundo plano */
  porId("barra-escaner").classList.toggle("boton-primario", !confirmar);
  porId("barra-escaner").classList.toggle("boton-borde", confirmar);
}

/* Lo que se pinta en cada vista */
const RENDER_VISTA = {
  lista: renderizarLista, casa: renderizarCasa, ofertas: renderizarOfertas, recetas: renderizarRecetas, gastos: renderizarGastos,
  ajustes: renderizarAjustes, compra: renderizarCompra
};

/* Lo que está a la vista o debe estar al día en cualquier pantalla */
function renderizarComun() {
  repintarFotosPendientes();
  renderizarUsuario();
  actualizarFranja();
  renderizarAccionesFijas();
  renderizarInsignias();
  actualizarEnlaceWhatsapp();
  renderizarHojasAbiertas();
}

/* La de Habituales (que también enseña las plantillas) y las de Recetas */
function renderizarHojasAbiertas() {
  if (porId("hoja-habituales").open) { renderizarIdeas(); }
  renderizarHojasDeRecetas();
}

/* Lo desactivado, lo oculto y lo que está dentro de algo inerte no puede recibir el foco */
function estaDisponible(elemento) {
  return !elemento.disabled && !elemento.closest("[inert]") && elemento.getClientRects().length > 0;
}

/* Con una hoja abierta, el foco solo puede estar dentro de ella */
function zonaDeFoco(elemento) {
  return elemento.closest("dialog[open]") || porId("contenido");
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
  } else if (controles[posicion] && (controles[posicion].tagName !== "INPUT" || anterior.tagName === "INPUT")) {
    /* De un botón no se salta a un campo: en el iPhone podría abrir el teclado */
    controles[posicion].focus();
  } else {
    enfocarEncabezado();
  }
}

/* Repinta la vista visible y lo común, y conserva el foco del teclado */
function renderizar() {
  /* Las filas se vuelven a crear: lo que se estuviera deslizando se deja como estaba */
  cancelarGesto();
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
  porId("app").dataset.vista = vista;
  porId("barra").hidden = vista !== "lista";
  porId("boton-menu-compra").hidden = vista !== "lista";
  porId("boton-habituales").hidden = vista !== "lista";
  porId("contenido").scrollTop = 0;
}

function dejarDeMirarLista() {
  const vista = vistaActual();
  if (vista === "lista" || vista === "compra") { marcarEncargosVistos(); }
}

function cambiarPestana(pestana) {
  dejarDeMirarLista();
  quitarErrorDeBusqueda();
  guardarScrollDeNivel(ui.pestana);
  ui.pestana = pestana;
  anotarPestanaEnElHistorial(pestana);
  /* Las pestañas y el engranaje de Ajustes */
  const botones = document.querySelectorAll('[data-accion="cambiarPestana"]');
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
  restaurarScrollDeNivel(pestana);
  alCambiarDeAjustes(pestana);
}

function filtrar(tienda) {
  ui.filtro = tienda;
  renderizar();
}

function entrarCompra() {
  ui.enCompra = true;
  porId("compra-tienda").replaceChildren(ui.filtro === TODOS ? "Modo compra" : crearMarcaTienda(ui.filtro, false));
  ocultarAviso();
  mostrarVista();
  renderizar();
  porId(porId("compra-cabecera").hidden ? "boton-volver-lista" : "boton-salir").focus();
}

function salirCompra() {
  dejarDeMirarLista();
  ui.enCompra = false;
  ocultarAviso();
  mostrarVista();
  renderizar();
}

/* La app puede llevar días abierta: al volver, "hoy" es otro y puede haber ofertas que ya no valen */
function alVolverALaVista() {
  if (document.visibilityState !== "visible") { return; }
  volverAComprobarCatalogos();
  renderizar();
  cargarExterno();
  programarDescargaDeCatalogos();
}

/* ---------- Eventos ---------- */
const ACCIONES = {
  cambiarPestana: cambiarPestana, filtrar: filtrar, alternarCarro: alternarCarro, plegar: plegar,
  apuntarEscrito: apuntarEscrito, abrirApartado: abrirApartado, cerrarApartado: cerrarApartado,
  abrirPresupuesto: abrirPresupuesto, quitarPresupuesto: quitarPresupuesto,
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
  tirar: tirar, tirarDesdePanel: tirarDesdePanel, abrirNivelDeCasa: abrirNivelDeCasa, abrirAnadirACasa: abrirAnadirACasa,
  abrirEscaner: abrirEscaner, mostrarCamara: mostrarCamara, leerCodigo: leerCodigo, confirmarCodigo: confirmarCodigo,
  abrirEscanerGastar: abrirEscanerGastar, ponerZoom: ponerZoom, elegirFormaEscaner: elegirFormaEscaner, elegirFotoDeCodigo: elegirFotoDeCodigo, fotoDesdeEscaner: fotoDesdeEscaner, manualDesdeEscaner: manualDesdeEscaner,
  abrirTique: abrirTique, elegirFotoDeTique: elegirFotoDeTique, revisarTextoPegado: revisarTextoPegado,
  anadirConFoto: anadirConFoto, escribirAMano: escribirAMano, cambiarCantidadConfirmar: cambiarCantidadConfirmar,
  elegirFotoConfirmar: elegirFotoConfirmar, quitarFotoConfirmar: quitarFotoConfirmar,
  aceptarEnvioDeFotos: aceptarEnvioDeFotos, cancelarLectura: cancelarLectura,
  elegirPastilla: elegirPastilla, abrirPlantilla: abrirPlantilla, cerrarPlantilla: cerrarPlantilla,
  abrirHabituales: abrirHabituales, anadirHabitual: anadirHabitual, marcarLinea: marcarLinea, alternarFavorito: alternarFavorito,
  abrirNivelDeRecetas: abrirNivelDeRecetas, volverDeNivel: volverDeNivel, verMasRecetas: verMasRecetas,
  anadirACasaDesdeRecetas: anadirACasaDesdeRecetas,
  alternarRecetaFavorita: alternarRecetaFavorita, abrirRecetaGuardada: abrirRecetaGuardada,
  abrirFiltrosDeRecetas: abrirFiltrosDeRecetas, elegirFiltroDeReceta: elegirFiltroDeReceta,
  cambiarPersonasDeFiltro: cambiarPersonasDeFiltro, quitarFiltrosDeRecetas: quitarFiltrosDeRecetas,
  abrirReceta: abrirReceta, cambiarPersonasDeReceta: cambiarPersonasDeReceta,
  anadirLoQueFaltaDeReceta: anadirLoQueFaltaDeReceta,
  elegirModoDeRecetas: elegirModoDeRecetas, sorprenderme: sorprenderme, cambiarDeSemana: cambiarDeSemana,
  rehacerSemana: rehacerSemana, rehacerMasBarato: rehacerMasBarato, crearMenuConLoDeSiempre: crearMenuConLoDeSiempre,
  irAlDia: irAlDia,
  abrirPlato: abrirPlato, abrirMenuDePlato: abrirMenuDePlato, cambiarPlato: cambiarPlato, alternarFijado: alternarFijado,
  cambiarPersonasDePlato: cambiarPersonasDePlato, quitarPlatoDelMenu: quitarPlatoDelMenu,
  abrirListaDeSemana: abrirListaDeSemana, alternarYaTengoDeSemana: alternarYaTengoDeSemana,
  anadirListaDeSemana: anadirListaDeSemana,
  abrirAsistente: abrirAsistente, seguirAsistente: seguirAsistente, volverEnAsistente: volverEnAsistente,
  elegirSuperDelMenu: elegirSuperDelMenu, alternarSinTope: alternarSinTope, cambiarPersonasDelMenu: cambiarPersonasDelMenu,
  elegirComidasDelMenu: elegirComidasDelMenu, alternarDiaDelMenu: alternarDiaDelMenu,
  alternarPrioridad: alternarPrioridad, elegirTiempoDelMenu: elegirTiempoDelMenu, alternarAparato: alternarAparato,
  alternarDieta: alternarDieta, alternarAlergenoDelMenu: alternarAlergenoDelMenu, alternarNoGusta: alternarNoGusta,
  abrirCocina: abrirCocina, pasoAnteriorDeCocina: pasoAnteriorDeCocina, pasoSiguienteDeCocina: pasoSiguienteDeCocina,
  ponerTemporizador: ponerTemporizador, pararTemporizador: pararTemporizador,
  preguntarSiHecho: preguntarSiHecho, alternarAcabadoDeHecho: alternarAcabadoDeHecho,
  guardarRespuestaDeHecho: guardarRespuestaDeHecho, responderQueNoSeHizo: responderQueNoSeHizo,
  responderMismaCompra: responderMismaCompra,
  anadirIdeas: anadirIdeas, anadirOferta: anadirOferta, filtrarOfertas: filtrarOfertas,
  abrirOfertaNueva: abrirOfertaNueva, editarOferta: editarOferta, elegirFinDeOferta: elegirFinDeOferta,
  pedirBorrarOferta: pedirBorrarOferta, verMasComparaciones: verMasComparaciones,
  verMasExternas: verMasExternas, abrirComparar: abrirComparar,
  ampliarFoto: ampliarFoto, abrirDetalleOferta: abrirDetalleOferta, fichaDesdeDetalle: fichaDesdeDetalle, compararProducto: compararProducto,
  elegirPestanaOfertas: elegirPestanaOfertas, abrirFiltrosDePrecios: abrirFiltrosDePrecios,
  quitarFiltrosDePrecios: quitarFiltrosDePrecios, buscarEnTodos: buscarEnTodos, verMasCompras: verMasCompras,
  elegirVistaDePrecios: elegirVistaDePrecios, elegirCategoriaDeCatalogo: elegirCategoriaDeCatalogo,
  alternarOrdenDeCatalogo: alternarOrdenDeCatalogo, reintentarCatalogo: reintentarCatalogo,
  pedirParecidos: pedirParecidos, esEsteParecido: esEsteParecido,
  abrirOpcionesDeEquivalente: abrirOpcionesDeEquivalente, noEsLoMismo: noEsLoMismo, esElMismo: esElMismo, compararOferta: compararOferta, compararBusqueda: compararBusqueda,
  compararDesdeFicha: compararDesdeFicha,
  editarExterna: editarExterna, ocultarInteres: ocultarInteres, preferirMarca: preferirMarca,
  abrirOcultadas: abrirOcultadas, recuperarOculta: recuperarOculta, abrirVincular: abrirVincular,
  elegirEnlace: elegirEnlace, quitarEnlace: quitarEnlace,
  borrarBusqueda: borrarBusqueda, buscarSugerencia: buscarSugerencia, anadirBusqueda: anadirBusqueda,
  anadirResultado: anadirResultado, anadirVisto: anadirVisto,
  apuntarPrecioDeFicha: apuntarPrecioDeFicha, apuntarPrecioDeConfirmar: apuntarPrecioDeConfirmar,
  apuntarPrecioEscaneado: apuntarPrecioEscaneado,
  alternarCompra: alternarCompra, volverAAnadir: volverAAnadir, moverSeccion: moverSeccion,
  abrirEscucha: abrirEscucha, pararEscucha: pararEscucha, cancelarEscucha: cancelarEscucha,
  deshacer: deshacer, ocultarAviso: ocultarAviso,
  abrirHistorial: abrirHistorial, verMasHistorial: verMasHistorial,
  usarSoloEsteMovil: usarSoloEsteMovil, conectarConFamilia: conectarConFamilia, reintentarConexion: reintentarConexion,
  alternarOtrosUsuarios: alternarOtrosUsuarios, elegirUsuario: elegirUsuario,
  soyEsteUsuario: soyEsteUsuario, abrirOtraFamilia: abrirOtraFamilia,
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
  elegirArchivoDeFotos: elegirArchivoDeFotos, exportarCopiaDeFotos: exportarCopiaDeFotos,
  hacerFotoConfirmar: hacerFotoConfirmar, aplazarFotoConfirmar: aplazarFotoConfirmar,
  abrirCreditosDeFotos: abrirCreditosDeFotos, abrirProductosSinFoto: abrirProductosSinFoto, hacerFotoPendiente: hacerFotoPendiente,
  elegirFotoPendiente: elegirFotoPendiente, noPedirFoto: noPedirFoto, volverAPedirFotos: volverAPedirFotos, activarAvisos: activarAvisos, desactivarAvisos: desactivarAvisos,
  enviarAvisoDePrueba: enviarAvisoDePrueba,
  alternarVoto: alternarVoto, abrirColecciones: abrirColecciones, alternarEnColeccion: alternarEnColeccion,
  borrarColeccionElegida: borrarColeccionElegida,
  elegirFotoDeReceta: elegirFotoDeReceta, pedirQuitarFotoDeReceta: pedirQuitarFotoDeReceta,
  repetirSemanaAnterior: repetirSemanaAnterior, repetirEnLaSiguiente: repetirEnLaSiguiente,
  abrirPreciosAnteriores: abrirPreciosAnteriores,
  ponerFotoDeBloque: ponerFotoDeBloque, quitarFotoDeBloque: quitarFotoDeBloque, deshacerFotoQuitada: deshacerFotoQuitada,
  abrirRecetaPropiaNueva: abrirRecetaPropiaNueva, abrirEdicionDeReceta: abrirEdicionDeReceta,
  elegirTipoDeRecetaPropia: elegirTipoDeRecetaPropia, elegirFotoDeRecetaPropia: elegirFotoDeRecetaPropia,
  cambiarRacionesDeRecetaPropia: cambiarRacionesDeRecetaPropia, anadirIngredienteDeRecetaPropia: anadirIngredienteDeRecetaPropia,
  quitarIngredienteDeRecetaPropia: quitarIngredienteDeRecetaPropia, anadirPasoDeRecetaPropia: anadirPasoDeRecetaPropia,
  pedirBorrarReceta: pedirBorrarReceta,
  abrirFotosApartadas: abrirFotosApartadas, usarMiFotoApartada: usarMiFotoApartada, dejarFotoSuya: dejarFotoSuya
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
porId("texto-nuevo").addEventListener("input", renderizarEscritura);
porId("presupuesto-formulario").addEventListener("submit", enviarPresupuesto);
porId("buscar-casa").addEventListener("input", alBuscarEnCasa);
porId("recetas-buscar").addEventListener("input", alBuscarReceta);
porId("recetas-buscar-formulario").addEventListener("submit", enviarBusquedaDeReceta);
window.addEventListener("popstate", alCambiarElHistorial);
porId("busqueda-texto").addEventListener("input", alEscribirBusqueda);
/* En la fase de captura: el error se quita antes de que cada campo vuelva a comprobarse */
document.addEventListener("input", quitarErrorAlEscribir, true);
porId("tique").addEventListener("change", completarDecimales);
window.addEventListener("resize", alRedimensionarCocina);
/* El aviso encoge la zona principal sin que cambie la ventana */
new ResizeObserver(ajustarAltoEscena).observe(porId("contenido"));
porId("vista-casa").addEventListener("keydown", alTeclaCasa);
porId("casa-producto").addEventListener("close", alCerrarPanelCasa);
porId("buscar-favoritos").addEventListener("input", renderizarIdeas);
porId("hoja-habituales").addEventListener("close", alCerrarHojaDeHabituales);
porId("receta").addEventListener("close", alCerrarFichaDeReceta);
porId("plato-menu").addEventListener("change", alElegirDestinoDePlato);
porId("plato-menu").addEventListener("change", alElegirHuecoDeSobras);
porId("asistente").addEventListener("close", alCerrarAsistente);
porId("asistente-deslizador").addEventListener("input", alMoverElPresupuesto);
porId("asistente-buscar").addEventListener("input", pintarAsistente);
porId("lista-semana").addEventListener("close", devolverAviso);
porId("cocinar").addEventListener("close", alCerrarCocina);
porId("hecho").addEventListener("change", alCambiarHecho);
porId("hecho").addEventListener("input", alEscribirImporteDeHecho);
document.addEventListener("visibilitychange", alVolverCocinando);
porId("recetas-super").addEventListener("change", alElegirSuperDeRecetas);
porId("receta-archivo").addEventListener("change", alElegirFotoDeReceta);
porId("coleccion-formulario").addEventListener("submit", enviarColeccionNueva);
porId("receta").addEventListener("change", alElegirHuecoDeReceta);
porId("receta-propia-formulario").addEventListener("submit", enviarRecetaPropia);
porId("receta-propia-formulario").addEventListener("input", alEscribirEnRecetaPropia);
porId("receta-propia-formulario").addEventListener("keydown", alTeclaEnRecetaPropia);
porId("receta-propia-archivo").addEventListener("change", alElegirArchivoDeRecetaPropia);
porId("colecciones").addEventListener("close", alCerrarColecciones);
porId("filtro-presupuesto").addEventListener("input", alEscribirPresupuestoDeRecetas);
porId("filtro-presupuesto-formulario").addEventListener("submit", enviarPresupuestoDeRecetas);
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
porId("confirmar-camara").addEventListener("change", alElegirFotoConfirmar);
porId("pendientes-camara").addEventListener("change", alElegirFotoPendiente);
porId("pendientes-galeria").addEventListener("change", alElegirFotoPendiente);
porId("fotos-pendientes").addEventListener("close", devolverAviso);
porId("comparar-oferta").addEventListener("close", devolverAviso);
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
porId("oferta-formulario").addEventListener("submit", enviarOferta);
porId("vincular-formulario").addEventListener("submit", enviarBusquedaDeEnlace);
porId("vincular-formulario").addEventListener("input", alCambiarBusquedaDeEnlace);
porId("busqueda-formulario").addEventListener("submit", enviarBusqueda);
porId("oferta-producto").addEventListener("change", alElegirProductoDeOferta);
porId("precio-formulario").addEventListener("submit", enviarPrecio);
porId("precio-tienda").addEventListener("change", proponerDatosDeTienda);
porId("precio-unidad").addEventListener("change", pintarContenidoDePrecio);

const menus = document.querySelectorAll("dialog.menu");
for (let i = 0; i < menus.length; i++) {
  menus[i].addEventListener("close", alCerrarMenu);
  menus[i].addEventListener("click", alPulsarFondoMenu);
}

porId("alta-invitacion").addEventListener("submit", enviarInvitacion);
porId("alta-primero").addEventListener("submit", enviarClaveDeAlta);
porId("alta").addEventListener("cancel", alCancelarAlta);
porId("alta-familia").addEventListener("submit", enviarCodigoDeFamilia);
porId("otra-familia-formulario").addEventListener("submit", enviarOtraFamilia);
porId("cambiando-familia").addEventListener("cancel", alCancelarAlta);
porId("quien-eres").addEventListener("cancel", alCancelarAlta);
porId("cambiando-usuario").addEventListener("cancel", alCancelarAlta);
porId("siri").addEventListener("close", alCerrarSiri);
porId("alta-recuperacion").addEventListener("submit", enviarCodigoDeRecuperacion);
porId("pregunta").addEventListener("close", alCerrarPregunta);
porId("pregunta").addEventListener("cancel", alCancelarPregunta);
porId("foto-familia-archivo").addEventListener("change", alElegirFotoDeFamilia);
porId("bloque-copias").addEventListener("toggle", alAbrirCopias);
porId("bloque-recuperacion").addEventListener("toggle", alAbrirRecuperacion);
porId("bloque-fotos").addEventListener("toggle", olvidarFotosPreparadas);
porId("fotos-archivo").addEventListener("change", alElegirArchivoDeFotos);
porId("push-opciones").addEventListener("change", alCambiarAvisos);
window.addEventListener("storage", alCambiarFotosDeRecetasFuera);
window.addEventListener("online", sincronizar);
window.addEventListener("offline", alPerderRed);
document.addEventListener("visibilitychange", alCambiarVisibilidad);
document.addEventListener("visibilitychange", alVolverALaVista);

iniciarGestos();
iniciarTeclado();
iniciarDatos();
porId("app").dataset.vista = vistaActual();
renderizarAjustesFijos();
renderizarFolletos();
prepararModo();
renderizar();
iniciarConexion();
iniciarFotosFamilia();
programarDescargaDeCatalogos();
registrarServiceWorker();
iniciarAvisos();
abrirDondeDigaElAviso(location.search);
