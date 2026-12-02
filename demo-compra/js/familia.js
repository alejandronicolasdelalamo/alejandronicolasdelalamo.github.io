"use strict";
/* Pantallas de la familia: alta, invitaciones, móviles, Siri y qué se ve en cada modo */

/* Para las rutas que un servidor sin actualizar todavía no tiene */
const AVISO_SIN_RUTA = "Esta función todavía no está disponible. Prueba más adelante.";
/* Apartados plegables de Ajustes: los de todos y los de los administradores */
const BLOQUES_DE_TODOS = ["bloque-avisos", "bloque-fotos"];
const BLOQUES_DE_ADMINISTRADOR = ["bloque-copias", "bloque-recuperacion"];
/* Diálogos cuyo contenido es de quien usaba la app */
const DIALOGOS_DE_PERSONA = ["familia", "otra-familia", "siri", "pregunta", "encargo", "oferta", "apuntar-precio",
  "detalle-oferta", "ocultadas", "comparar-oferta", "vincular"];

/* Móviles descargados y el que está pendiente de confirmar que se le quita el acceso */
const familiaVista = { dispositivos: [], porConfirmar: null };

function esAdministrador() {
  return estaSincronizado() && esAdmin(sincro.sesion.usuario);
}

/* "Solo Papá y Mamá pueden invitar y quitar móviles." */
function textoSoloAdministradores() {
  const nombres = nombresVisibles(administradoresActivos());
  if (nombres.length === 0) { return "Aquí nadie puede invitar ni quitar móviles."; }
  return "Solo " + enumerarNombres(nombres) + (nombres.length === 1 ? " puede" : " pueden") + " invitar y quitar móviles.";
}

function ocultar(id, oculto) {
  porId(id).hidden = oculto;
}

/* ---------- Qué se ve en cada modo ---------- */
function textoModo() {
  if (!estaSincronizado()) { return "La lista se guarda solo en este móvil."; }
  const nota = esAdministrador() ? "" : " " + textoSoloAdministradores();
  return "Eres " + nombreDe(sincro.sesion.usuario) + " en este móvil." + nota;
}

/* Lo que se oculta también se pliega: al plegarse olvida lo que tenía en pantalla */
function mostrarBloques(ids, visibles) {
  for (let i = 0; i < ids.length; i++) {
    ocultar(ids[i], !visibles);
    if (!visibles) { porId(ids[i]).open = false; }
  }
}

function prepararModo() {
  const soloDemo = document.querySelectorAll(".solo-demo");
  for (let i = 0; i < soloDemo.length; i++) {
    soloDemo[i].hidden = !esDemo();
  }
  ocultar("zona-soy", estaSincronizado());
  ocultar("zona-familia", esDemo() && !hayServidorDeDemo());
  porId("familia-estado").textContent = textoModo();
  ocultar("boton-familia", !esAdministrador());
  ocultar("boton-siri", !estaSincronizado());
  ocultar("boton-conectar", estaSincronizado());
  ocultar("boton-otra-familia", !estaSincronizado());
  ocultar("zona-cambiar-usuario", !estaSincronizado());
  mostrarBloques(BLOQUES_DE_TODOS, estaSincronizado());
  mostrarBloques(BLOQUES_DE_ADMINISTRADOR, esAdministrador());
}

/* ---------- Cambiar de usuario ---------- */
function mostrarOtrosUsuarios(visibles) {
  ocultar("otros-usuarios", !visibles);
  porId("boton-cambiar-usuario").setAttribute("aria-expanded", String(visibles));
}

function pintarOtrosUsuarios() {
  const zona = porId("otros-usuarios");
  const ids = usuariosActivos();
  zona.replaceChildren();
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] !== sincro.sesion.usuario) {
      zona.appendChild(crearBoton("boton boton-primario", "elegirUsuario", ids[i], nombreDe(ids[i])));
    }
  }
}

function alternarOtrosUsuarios() {
  const abrir = porId("otros-usuarios").hidden;
  ponerTexto(porId("usuario-nota"), "");
  if (abrir) { pintarOtrosUsuarios(); }
  mostrarOtrosUsuarios(abrir);
}

/* El diálogo impide hacer cambios a medias, que no se sabría a nombre de quién van */
async function elegirUsuario(usuario) {
  const espera = porId("cambiando-usuario");
  if (espera.open) { return; }
  ocultarAviso();
  ponerTexto(porId("usuario-nota"), "");
  espera.showModal();
  let motivo = "";
  try {
    await cambiarDeUsuario(usuario);
  } catch (error) {
    atenderFalloDeSesion(error);
    motivo = textoDeFallo(error, AVISO_SIN_RUTA);
  }
  espera.close();
  if (motivo) {
    ponerTexto(porId("usuario-nota"), motivo);
  } else {
    mostrarAviso("Ahora eres " + nombreDe(usuario) + " en este móvil", [], null);
  }
}

/* El servidor ha cambiado nombres, permisos o quién está */
function alCambiarMiembros() {
  pintarMiembrosEnAjustes();
  if (!porId("otros-usuarios").hidden) { pintarOtrosUsuarios(); }
  prepararModo();
  alRecibirCambios();
}

/* ---------- Elegir quién eres, al entrar con el código de familia ---------- */
function pintarQuienEres() {
  const zona = porId("quien-eres-opciones");
  const ids = usuariosActivos();
  zona.replaceChildren();
  for (let i = 0; i < ids.length; i++) {
    zona.appendChild(crearBoton("boton boton-primario", "soyEsteUsuario", ids[i], nombreDe(ids[i])));
  }
}

function preguntarQuienEres() {
  if (!faltaElegirUsuario() || !sincro.iniciado || porId("quien-eres").open) { return; }
  ponerTexto(porId("quien-eres-nota"), "");
  pintarQuienEres();
  porId("quien-eres").showModal();
}

function cerrarQuienEres() {
  if (porId("quien-eres").open) { porId("quien-eres").close(); }
}

/* Quedarse con quien ya se es no necesita conexión; cambiar, sí */
async function soyEsteUsuario(usuario) {
  if (porId("cambiando-usuario").open) { return; }
  if (usuario !== sincro.sesion.usuario) {
    ponerTexto(porId("quien-eres-nota"), "");
    porId("cambiando-usuario").showModal();
    try {
      await cambiarDeUsuario(usuario);
    } catch (error) {
      atenderFalloDeSesion(error);
      ponerTexto(porId("quien-eres-nota"), textoDeFallo(error, AVISO_SIN_RUTA));
    }
    porId("cambiando-usuario").close();
    if (!estaSincronizado() || sincro.sesion.usuario !== usuario) { return; }
  }
  darPorElegido();
  cerrarQuienEres();
  mostrarAviso("Ahora eres " + nombreDe(usuario) + " en este móvil", [], null);
}

/* ---------- Cambiar de familia ---------- */
function textoCambiosSinEnviar() {
  const total = lotesRetenidos().length;
  return total === 0 ? "" : " Hay " + textoDeCambios(total) + " sin enviar: se perderán.";
}

function abrirOtraFamilia() {
  ocultarAviso();
  porId("otra-familia-codigo").value = "";
  porId("otra-familia-siri").checked = false;
  ponerTexto(porId("otra-familia-nota"), "");
  porId("otra-familia").showModal();
}

function confirmarCambioDeFamilia() {
  return preguntar("¿Cambiar de familia?",
    "Se borrarán de este móvil la lista, la casa, los gastos, el historial y las fotos propias de la familia actual. " +
    "En los demás móviles no cambia nada." + textoCambiosSinEnviar(), "Sí, cambiar de familia");
}

/* El diálogo de espera impide tocar nada mientras se cambia */
async function conectarYReabrir(codigo, nombre, anularSiri, notaId) {
  const espera = porId("cambiando-familia");
  if (espera.open) { return; }
  ponerTexto(porId(notaId), "");
  espera.showModal();
  try {
    const aviso = await conectarConCodigo(codigo, nombre, anularSiri);
    if (aviso) { await preguntar("Ya estás en la otra familia", aviso, "Entendido", "Cerrar"); }
    /* Se vuelve a abrir la app ya como miembro de la familia nueva */
    location.reload();
  } catch (error) {
    espera.close();
    atenderFalloDeSesion(error);
    ponerTexto(porId(notaId), textoDeFallo(error, AVISO_SIN_RUTA));
  }
}

async function enviarOtraFamilia(evento) {
  evento.preventDefault();
  const codigo = porId("otra-familia-codigo").value.trim();
  if (!codigo) {
    ponerTexto(porId("otra-familia-nota"), "Escribe el código de la otra familia.");
    return;
  }
  /* Antes de preguntar se intenta enviar lo pendiente a la familia actual */
  confirmarCambios();
  await sincronizar();
  if (!(await confirmarCambioDeFamilia())) { return; }
  const nombre = porId("otra-familia-nombre").value.trim() || "Móvil";
  conectarYReabrir(codigo, nombre, porId("otra-familia-siri").checked, "otra-familia-nota");
}

function enviarCodigoDeFamilia(evento) {
  evento.preventDefault();
  const codigo = porId("alta-familia-codigo").value.trim();
  if (!codigo) {
    ponerTexto(porId("alta-error"), "Escribe el código de familia.");
    return;
  }
  conectarYReabrir(codigo, nombreDeEsteMovil(), false, "alta-error");
}

/* Se borra ya, sin esperar a que se plieguen los bloques: puede haber códigos a la vista */
function olvidarLoDeLaPersona() {
  mostrarBloques(BLOQUES_DE_ADMINISTRADOR, false);
  olvidarCopias();
  olvidarCodigos();
  porId("recuperacion-quedan").textContent = "";
  porId("recuperacion-explicacion").textContent = "";
  porId("recuperacion-consejo").textContent = "";
  olvidarFamilia();
  ponerTokenDeSiri("");
  ponerTexto(porId("siri-nota"), "");
}

function alCambiarDeUsuario() {
  ocultarAviso();
  for (let i = 0; i < DIALOGOS_DE_PERSONA.length; i++) {
    const dialogo = porId(DIALOGOS_DE_PERSONA[i]);
    if (dialogo.open) { dialogo.close(); }
  }
  olvidarLoDeLaPersona();
  mostrarOtrosUsuarios(false);
  prepararModo();
  renderizar();
  prepararPush();
}

/* ---------- Alta ---------- */
/* Sin sesión: las opciones de entrada. Con sesión: se está descargando la lista */
function mostrarAlta(mensaje) {
  ocultarAviso();
  ocultar("alta-opciones", estaSincronizado());
  ocultar("alta-descarga", !estaSincronizado());
  ponerTexto(porId("alta-error"), mensaje);
  if (!porId("alta").open) { porId("alta").showModal(); }
}

function conectarConFamilia() {
  dejarSoloEsteMovil();
  mostrarAlta("");
}

function usarSoloEsteMovil() {
  elegirSoloEsteMovil();
  porId("alta").close();
  renderizar();
}

/* Ni el alta, ni elegir quién eres, ni las esperas se cierran con Escape */
function alCancelarAlta(evento) {
  evento.preventDefault();
}

async function conectar(ruta, cuerpo, primero) {
  ponerTexto(porId("alta-error"), "Conectando…");
  try {
    const credencial = await pedirApi("POST", ruta, cuerpo);
    await exigirPermisoDeFotos(credencial);
    if (!(await entrarEnFamilia(credencial, primero))) {
      ponerTexto(porId("alta-error"), "Este móvil no deja guardar datos. Sal del modo privado y pide otro código.");
      return;
    }
    /* Se vuelve a abrir la app ya como miembro de la familia */
    location.reload();
  } catch (error) {
    ponerTexto(porId("alta-error"), textoDeFallo(error, AVISO_SIN_RUTA));
  }
}

function nombreDeEsteMovil() {
  return porId("alta-nombre").value.trim() || "Móvil";
}

function enviarInvitacion(evento) {
  evento.preventDefault();
  const codigo = porId("alta-codigo").value.trim();
  if (!codigo) {
    ponerTexto(porId("alta-error"), "Escribe el código que te han dado.");
    return;
  }
  conectar("/api/invitaciones/canjear", { codigo: codigo, nombreDispositivo: nombreDeEsteMovil() }, false);
}

function enviarCodigoDeRecuperacion(evento) {
  evento.preventDefault();
  const codigo = porId("alta-recuperacion-codigo").value.trim();
  if (!codigo) {
    ponerTexto(porId("alta-error"), "Escribe uno de tus códigos de recuperación.");
    return;
  }
  conectar("/api/recuperacion/canjear", { codigo: codigo, nombreDispositivo: nombreDeEsteMovil() }, false);
}

function enviarClaveDeAlta(evento) {
  evento.preventDefault();
  const clave = porId("alta-clave").value;
  if (!clave) {
    ponerTexto(porId("alta-error"), "Escribe la clave de alta.");
    return;
  }
  conectar("/api/alta", { clave: clave, nombreDispositivo: nombreDeEsteMovil() }, true);
}

function reintentarConexion() {
  sincronizar();
}

/* ---------- Avisos de la sincronización ---------- */
function alQuedarListo() {
  if (porId("alta").open) { porId("alta").close(); }
  renderizar();
  cargarExterno();
  preguntarQuienEres();
}

function textoPerdidaDeAcceso(sinEnviar) {
  const aviso = "Este móvil ya no tiene acceso. Pide una invitación nueva.";
  if (sinEnviar === 0) { return aviso; }
  return aviso + " Sin enviar: " + textoDeCambios(sinEnviar) +
    ". No se han borrado: si vuelves a entrar con el mismo usuario podrás enviarlos.";
}

function alPerderAcceso(sinEnviar) {
  anularSuscripcionLocal();
  cerrarQuienEres();
  pintarMiembrosEnAjustes();
  prepararModo();
  renderizar();
  mostrarAlta(textoPerdidaDeAcceso(sinEnviar));
}

/* Otro móvil puede haber quitado lo que estaba abierto */
function cerrarLoQueYaNoExiste() {
  if (ui.plantillaAbierta && !buscarPorId(datos.plantillas, ui.plantillaAbierta)) { ui.plantillaAbierta = null; }
  if (porId("casa-producto").open && !existenciaDe(ui.casaProducto)) { cerrarPanelCasa(); }
}

function alRecibirCambios() {
  cerrarLoQueYaNoExiste();
  /* Mientras se escribe un importe no se repinta: se perdería lo escrito */
  if (!document.activeElement || !document.activeElement.dataset.ticket) { renderizar(); }
}

function avisarDeSincronizacion(titulo, lineas) {
  mostrarAviso(titulo, lineas, null);
}

/* ---------- Invitaciones y móviles ---------- */
function olvidarFamilia() {
  familiaVista.dispositivos = [];
  familiaVista.porConfirmar = null;
  porId("invitacion-codigo").textContent = "";
  ponerTexto(porId("invitacion-nota"), "");
  ponerTexto(porId("familia-error"), "");
  porId("dispositivos").replaceChildren();
}

function abrirFamilia() {
  ocultarAviso();
  olvidarFamilia();
  pintarMiembrosEnAjustes();
  porId("familia").showModal();
  descargarDispositivos();
}

/* "texto404" sustituye al mensaje del servidor cuando no encuentra lo pedido */
function textoDeFallo(error, texto404) {
  return error.estado === 404 && texto404 ? texto404 : error.message;
}

/* La sesión ya no vale: lo atiende la sincronización */
function atenderFalloDeSesion(error) {
  if (error.estado === 401) { sincronizar(); }
}

/*
 * Devuelve la respuesta, o null tras escribir el fallo en el elemento "errorId". También null si
 * mientras tanto se ha cambiado de usuario: lo pedido por otro no se enseña
 */
async function pedirEnFamilia(metodo, ruta, cuerpo, errorId, texto404) {
  ponerTexto(porId(errorId), "");
  const solicitante = ui.usuario;
  try {
    const respuesta = await pedirApi(metodo, ruta, cuerpo);
    return ui.usuario === solicitante ? respuesta : null;
  } catch (error) {
    atenderFalloDeSesion(error);
    ponerTexto(porId(errorId), textoDeFallo(error, texto404));
    return null;
  }
}

async function descargarDispositivos() {
  const respuesta = await pedirEnFamilia("GET", "/api/dispositivos", undefined, "familia-error");
  if (!respuesta) { return; }
  familiaVista.dispositivos = respuesta.dispositivos;
  pintarDispositivos();
}

async function crearCodigoDeInvitacion() {
  const usuario = porId("invitacion-usuario").value;
  const respuesta = await pedirEnFamilia("POST", "/api/invitaciones", { usuario: usuario }, "familia-error");
  if (!respuesta) { return; }
  const hora = new Date(respuesta.caduca).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  porId("invitacion-codigo").textContent = respuesta.codigo;
  ponerTexto(porId("invitacion-nota"),
    "Que " + nombreDe(respuesta.usuario) + " lo escriba en su móvil antes de las " + hora + ". Solo sirve una vez.");
}

function crearFilaDispositivo(dispositivo, ahora) {
  const propio = dispositivo.id === sincro.sesion.dispositivoId;
  const nombre = nombreDe(dispositivo.usuario) + " · " + dispositivo.nombre + (propio ? " (este móvil)" : "");
  const uso = dispositivo.ultimoUso === null ? "sin usar todavía" : "usado " + textoHace(dispositivo.ultimoUso, ahora);
  const info = crear("span", "info");
  info.append(crear("span", "nombre", nombre), crear("span", "meta", uso));
  const fila = crear("li");
  fila.appendChild(info);
  if (!propio) {
    const confirmando = familiaVista.porConfirmar === dispositivo.id;
    const boton = crearBoton("boton boton-borde", "quitarAcceso", dispositivo.id, confirmando ? "Sí, quitar" : "Quitar acceso");
    boton.setAttribute("aria-label", (confirmando ? "Confirmar: quitar acceso a " : "Quitar acceso a ") + nombre);
    fila.appendChild(boton);
  }
  return fila;
}

function pintarDispositivos() {
  const lista = porId("dispositivos");
  const ahora = Date.now();
  lista.replaceChildren();
  for (let i = 0; i < familiaVista.dispositivos.length; i++) {
    lista.appendChild(crearFilaDispositivo(familiaVista.dispositivos[i], ahora));
  }
}

/* El primer toque pide confirmación y el segundo quita el acceso */
async function quitarAcceso(id) {
  if (familiaVista.porConfirmar !== id) {
    familiaVista.porConfirmar = id;
    pintarDispositivos();
    porId("dispositivos").querySelector('[data-valor="' + id + '"]').focus();
    return;
  }
  familiaVista.porConfirmar = null;
  const respuesta = await pedirEnFamilia("DELETE", "/api/dispositivos/" + id, undefined, "familia-error");
  if (respuesta) { descargarDispositivos(); }
}

/* ---------- Configurar Siri ---------- */
/* El token solo está en pantalla: al cerrar se borra y no se guarda en ningún sitio */
function ponerTokenDeSiri(token) {
  porId("siri-token").value = token;
  ocultar("siri-zona-token", token === "");
}

function abrirSiri() {
  ocultarAviso();
  ponerTokenDeSiri("");
  ponerTexto(porId("siri-nota"), "");
  porId("siri-direccion").value = location.origin + "/api/siri";
  porId("siri").showModal();
}

function alCerrarSiri() {
  ponerTokenDeSiri("");
}

async function crearTokenDeSiri() {
  const respuesta = await pedirEnFamilia("POST", "/api/siri/token", undefined, "siri-nota");
  if (!respuesta) { return; }
  ponerTokenDeSiri(respuesta.token);
  ponerTexto(porId("siri-nota"), "Cópialo ahora: no se volverá a mostrar. El anterior ya no funciona.");
}

async function anularTokenDeSiri() {
  const respuesta = await pedirEnFamilia("DELETE", "/api/siri/token", undefined, "siri-nota");
  if (!respuesta) { return; }
  ponerTokenDeSiri("");
  ponerTexto(porId("siri-nota"), respuesta.revocados > 0 ? "Token anulado." : "No tenías ningún token.");
}

/* Si no se puede copiar solo, se deja el texto seleccionado */
async function copiarCampo(id) {
  const campo = porId(id);
  try {
    await navigator.clipboard.writeText(campo.value);
    ponerTexto(porId("siri-nota"), "Copiado.");
  } catch (error) {
    campo.focus();
    campo.select();
    ponerTexto(porId("siri-nota"), "Mantén pulsado el texto seleccionado y elige Copiar.");
  }
}

/* ---------- Arranque ---------- */
function iniciarConexion() {
  if (!estaSincronizado()) {
    ponerSalidasAlDia();
    if (necesitaAlta()) { mostrarAlta(""); }
    return;
  }
  if (!sincro.iniciado) { mostrarAlta(""); }
  preguntarQuienEres();
  refrescarMiembros();
  sincronizar();
  cargarExterno();
}
