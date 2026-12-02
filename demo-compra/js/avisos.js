"use strict";
/* Avisos en este móvil (Web Push) */

const CLAVE_AVISOS = "listaCompra.avisos";
const MENSAJE_AVISO_PULSADO = "aviso-pulsado";
const TIPOS_DE_AVISO = ["salidas", "encargos", "lista", "reposicion", "bajadas"];
/* El único aviso que no lleva a la Lista: { valor de "?aviso=": pestaña } */
const PESTANA_DE_CADA_AVISO = { bajadas: "ofertas" };
const PREFERENCIAS_DE_PARTIDA = {
  avisos: { salidas: true, encargos: true, lista: false, reposicion: false, bajadas: true },
  contenido: true
};
const AVISO_SIN_INSTALAR = "Para recibir avisos, añade la app a la pantalla de inicio.";
const AVISO_NO_ADMITIDOS = "Este móvil o navegador no admite avisos.";
const AVISO_BLOQUEADOS = "Los avisos están bloqueados. En el iPhone abre Ajustes, entra en Notificaciones, " +
  "elige «La compra» y activa «Permitir notificaciones». Después vuelve aquí.";

const RESULTADOS_DE_PRUEBA = {
  ok: "Aviso de prueba enviado. Debería llegar en unos segundos.",
  caducada: "Los avisos de este móvil habían caducado. Pulsa «Activar avisos».",
  fallo: "No se ha podido enviar el aviso de prueba. Prueba más tarde."
};

/* La clave del servidor, si este móvil los tiene activos y lo elegido: { avisos, contenido } */
const pushVista = { clave: null, activo: false, preferencias: PREFERENCIAS_DE_PARTIDA };

function notaDePush(texto) {
  ponerTexto(porId("push-nota"), texto);
}

/* ---------- Qué permite el móvil ---------- */
function esAparatoDeApple() {
  return /iPad|iPhone|iPod/.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
}

function estaInstalada() {
  return navigator.standalone === true || window.matchMedia("(display-mode: standalone)").matches;
}

function admiteAvisos() {
  return "serviceWorker" in navigator && "PushManager" in window && "Notification" in window;
}

/* Por qué no se pueden activar aquí, o "" si se puede */
function motivoSinAvisos() {
  if (esAparatoDeApple() && !estaInstalada()) { return AVISO_SIN_INSTALAR; }
  if (!admiteAvisos()) { return AVISO_NO_ADMITIDOS; }
  return Notification.permission === "denied" ? AVISO_BLOQUEADOS : "";
}

/* ---------- Pantalla ---------- */
function textoEstadoDePush(motivo) {
  if (motivo) { return motivo; }
  return pushVista.activo ? "Este móvil recibe avisos." : "Este móvil no recibe avisos.";
}

function pintarPush() {
  const motivo = motivoSinAvisos();
  const activo = !motivo && pushVista.activo;
  porId("push-estado").textContent = textoEstadoDePush(motivo);
  porId("push-activar").hidden = Boolean(motivo) || activo;
  porId("push-activar").disabled = pushVista.clave === null;
  porId("push-opciones").hidden = !activo;
  for (let i = 0; i < TIPOS_DE_AVISO.length; i++) {
    porId("push-" + TIPOS_DE_AVISO[i]).checked = pushVista.preferencias.avisos[TIPOS_DE_AVISO[i]];
  }
  porId("push-contenido").checked = pushVista.preferencias.contenido;
}

function preferenciasEnPantalla() {
  const avisos = {};
  for (let i = 0; i < TIPOS_DE_AVISO.length; i++) {
    avisos[TIPOS_DE_AVISO[i]] = porId("push-" + TIPOS_DE_AVISO[i]).checked;
  }
  return { avisos: avisos, contenido: porId("push-contenido").checked };
}

/* ---------- Estado en el servidor ---------- */
async function pedirClaveDeAvisos() {
  const respuesta = await pedirApi("GET", "/api/avisos/clave");
  return respuesta.clave;
}

/* Lo que falte se toma de los valores de partida */
function leerEstadoDeAvisos(respuesta) {
  const contenido = typeof respuesta.contenido === "boolean" ? respuesta.contenido : PREFERENCIAS_DE_PARTIDA.contenido;
  const avisos = Object.assign({}, PREFERENCIAS_DE_PARTIDA.avisos, respuesta.avisos);
  return { activo: respuesta.suscrito === true, preferencias: { avisos: avisos, contenido: contenido } };
}

/* Al abrir Ajustes: así la clave ya está cuando se pulsa "Activar avisos" */
async function prepararPush() {
  if (!estaSincronizado()) { return; }
  notaDePush("");
  pintarPush();
  if (motivoSinAvisos()) { return; }
  try {
    pushVista.clave = await pedirClaveDeAvisos();
    const estado = leerEstadoDeAvisos(await pedirApi("GET", "/api/avisos"));
    pushVista.activo = estado.activo && Notification.permission === "granted";
    pushVista.preferencias = estado.preferencias;
  } catch (error) {
    atenderFalloDeSesion(error);
    notaDePush(textoDeFallo(error, AVISO_SIN_RUTA));
  }
  pintarPush();
}

/* ---------- Suscripción ---------- */
function bytesDeBase64Url(texto) {
  const binario = atob(texto.replace(/-/g, "+").replace(/_/g, "/"));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) {
    bytes[i] = binario.charCodeAt(i);
  }
  return bytes;
}

async function buscarSuscripcion() {
  const registro = await navigator.serviceWorker.ready;
  return registro.pushManager.getSubscription();
}

/* La que ya hay, si es de la misma clave; si no, una nueva */
async function suscribir(clave, claveAnterior) {
  const registro = await navigator.serviceWorker.ready;
  const actual = await registro.pushManager.getSubscription();
  if (actual && claveAnterior === clave) { return actual; }
  if (actual) { await actual.unsubscribe(); }
  return registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytesDeBase64Url(clave) });
}

function leerAvisosGuardados() {
  const guardado = leerObjetoGuardado(CLAVE_AVISOS);
  return guardado && guardado.dispositivoId === sincro.sesion.dispositivoId ? guardado : null;
}

function claveGuardada() {
  const guardado = leerAvisosGuardados();
  return guardado ? guardado.clave : null;
}

/* Manda la suscripción al servidor y recuerda en el móvil que los avisos están activos */
async function enviarSuscripcion(suscripcion, clave, preferencias) {
  const claves = suscripcion.toJSON().keys;
  await pedirApi("PUT", "/api/avisos", {
    endpoint: suscripcion.endpoint, p256dh: claves.p256dh, auth: claves.auth,
    avisos: preferencias.avisos, contenido: preferencias.contenido
  });
  escribirGuardado(CLAVE_AVISOS, JSON.stringify({
    dispositivoId: sincro.sesion.dispositivoId, clave: clave, endpoint: suscripcion.endpoint, preferencias: preferencias
  }));
}

async function guardarAvisos(preferencias) {
  const suscripcion = await suscribir(pushVista.clave, claveGuardada());
  await enviarSuscripcion(suscripcion, pushVista.clave, preferencias);
  pushVista.activo = true;
  pushVista.preferencias = preferencias;
}

/* Los fallos del navegador al suscribirse no tienen un texto que enseñar */
function atenderFalloDePush(error, porDefecto) {
  atenderFalloDeSesion(error);
  notaDePush(error instanceof FalloDeApi ? textoDeFallo(error, AVISO_SIN_RUTA) : porDefecto);
}

/* El permiso se pide lo primero, sin esperas antes: el iPhone solo lo admite justo al pulsar */
async function activarAvisos() {
  const permiso = Notification.requestPermission();
  notaDePush("");
  try {
    if ((await permiso) === "granted") {
      await guardarAvisos(pushVista.preferencias);
      notaDePush("Avisos activados.");
    }
  } catch (error) {
    atenderFalloDePush(error, "No se han podido activar los avisos en este móvil.");
  }
  pintarPush();
}

async function alCambiarAvisos() {
  notaDePush("Guardando…");
  try {
    await guardarAvisos(preferenciasEnPantalla());
    notaDePush("Guardado.");
  } catch (error) {
    atenderFalloDePush(error, "No se ha podido guardar el cambio.");
  }
  /* Si ha fallado, los interruptores vuelven a como estaban */
  pintarPush();
}

/* Quita la suscripción de este móvil sin hablar con el servidor */
async function anularSuscripcionLocal() {
  borrarGuardado(CLAVE_AVISOS);
  pushVista.activo = false;
  pushVista.preferencias = PREFERENCIAS_DE_PARTIDA;
  if (!admiteAvisos()) { return; }
  try {
    const registro = await navigator.serviceWorker.getRegistration();
    const suscripcion = registro ? await registro.pushManager.getSubscription() : null;
    if (suscripcion) { await suscripcion.unsubscribe(); }
  } catch (error) {
    console.warn("No se ha podido anular la suscripción:", error.message);
  }
}

async function desactivarAvisos() {
  const respuesta = await pedirEnFamilia("DELETE", "/api/avisos", undefined, "push-nota", AVISO_SIN_RUTA);
  if (!respuesta) { return; }
  await anularSuscripcionLocal();
  notaDePush("Avisos desactivados.");
  pintarPush();
}

async function enviarAvisoDePrueba() {
  const respuesta = await pedirEnFamilia("POST", "/api/avisos/prueba", undefined, "push-nota", AVISO_SIN_RUTA);
  if (!respuesta) { return; }
  /* El servidor ya la ha borrado: aquí también, para que la siguiente sea nueva */
  if (respuesta.resultado === "caducada") { await anularSuscripcionLocal(); }
  notaDePush(RESULTADOS_DE_PRUEBA[respuesta.resultado] || RESULTADOS_DE_PRUEBA.fallo);
  pintarPush();
}

/* Con los avisos activos, se repone la suscripción perdida o la de una clave antigua */
async function revisarSuscripcionAlArrancar() {
  if (!estaSincronizado() || !admiteAvisos() || Notification.permission !== "granted") { return; }
  const guardado = leerAvisosGuardados();
  if (!guardado) { return; }
  try {
    const clave = await pedirClaveDeAvisos();
    const actual = await buscarSuscripcion();
    if (actual && actual.endpoint === guardado.endpoint && guardado.clave === clave) { return; }
    await enviarSuscripcion(await suscribir(clave, guardado.clave), clave, guardado.preferencias);
  } catch (error) {
    /* Se volverá a intentar la próxima vez que se abra la app */
    console.warn("No se han podido revisar los avisos:", error.message);
  }
}

/* ---------- Al pulsar un aviso ---------- */
/* La pestaña a la que lleva "?aviso=...", o null si no dice nada o no se conoce (sin DOM) */
function pestanaDeAviso(consulta) {
  const aviso = new URLSearchParams(consulta).get("aviso");
  return Object.hasOwn(PESTANA_DE_CADA_AVISO, aviso) ? PESTANA_DE_CADA_AVISO[aviso] : null;
}

/* Al abrir la app desde un aviso. La dirección se limpia: al recargar no se vuelve a saltar */
function abrirDondeDigaElAviso(consulta) {
  const pestana = pestanaDeAviso(consulta);
  if (!pestana) { return; }
  history.replaceState(null, "", location.pathname);
  cambiarPestana(pestana);
}

/* La consulta de la dirección del aviso; un service worker anterior no la manda */
function consultaDeAvisoPulsado(direccion) {
  const corte = typeof direccion === "string" ? direccion.indexOf("?") : -1;
  return corte < 0 ? "" : direccion.slice(corte);
}

function alRecibirDelServiceWorker(evento) {
  if (!evento.data || evento.data.tipo !== MENSAJE_AVISO_PULSADO) { return; }
  if (ui.enCompra) { salirCompra(); }
  cambiarPestana(pestanaDeAviso(consultaDeAvisoPulsado(evento.data.url)) || "lista");
  sincronizar();
  cargarExterno();
}

function iniciarAvisos() {
  if (esDemo() || !("serviceWorker" in navigator)) { return; }
  navigator.serviceWorker.addEventListener("message", alRecibirDelServiceWorker);
  navigator.serviceWorker.startMessages();
  revisarSuscripcionAlArrancar();
}
