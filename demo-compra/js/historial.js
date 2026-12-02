"use strict";
/* Historial "quién cambió qué": en modo local se guarda en el móvil y en familia lo da el servidor */

const CLAVE_HISTORIAL = "listaCompra.historial";
/* Lo último descargado, para verlo sin cobertura */
const CLAVE_HISTORIAL_FAMILIA = "listaCompra.historialFamilia";
const MAXIMO_HISTORIAL = 100;
/* El servidor da las entradas de 50 en 50 */
const ENTRADAS_POR_PAGINA = 50;

/* Lo que se está viendo en el diálogo */
const historialVisto = { entradas: [], hayMas: false };

/* ---------- Datos (sin DOM) ---------- */
function leerEntradas(clave) {
  const entradas = leerObjetoGuardado(clave);
  return Array.isArray(entradas) ? entradas : [];
}

function anotarEnHistorial(usuario, frase) {
  if (!frase) { return; }
  const entradas = leerEntradas(CLAVE_HISTORIAL);
  entradas.unshift({ usuario: usuario, texto: frase, creado: Date.now() });
  escribirGuardado(CLAVE_HISTORIAL, JSON.stringify(entradas.slice(0, MAXIMO_HISTORIAL)));
}

/* Lo hecho en este móvil que todavía no ha salido, lo más nuevo primero */
function entradasSinEnviar() {
  const entradas = [];
  for (let i = sincro.cola.length - 1; i >= 0; i--) {
    if (sincro.cola[i].texto) { entradas.push({ usuario: sincro.sesion.usuario, texto: sincro.cola[i].texto, creado: null }); }
  }
  return entradas;
}

function textoHace(creado, ahora) {
  if (creado === null) { return "sin enviar"; }
  const minutos = Math.floor((ahora - creado) / 60000);
  if (minutos < 1) { return "ahora mismo"; }
  if (minutos < 60) { return "hace " + minutos + " min"; }
  const horas = Math.floor(minutos / 60);
  if (horas < 24) { return "hace " + horas + " h"; }
  const dias = Math.floor(horas / 24);
  return "hace " + dias + (dias === 1 ? " día" : " días");
}

function textoEntrada(entrada, ahora) {
  return nombreDe(entrada.usuario) + " " + entrada.texto + " · " + textoHace(entrada.creado, ahora);
}

/* ---------- Pantalla ---------- */
function pintarHistorial() {
  const lista = porId("historial-lista");
  const entradas = estaSincronizado() ? entradasSinEnviar().concat(historialVisto.entradas) : historialVisto.entradas;
  const ahora = Date.now();
  lista.replaceChildren();
  for (let i = 0; i < entradas.length; i++) {
    lista.appendChild(crear("li", "", textoEntrada(entradas[i], ahora)));
  }
  if (entradas.length === 0) { lista.appendChild(crear("li", "", "Todavía no hay cambios.")); }
  porId("historial-mas").hidden = !historialVisto.hayMas;
}

/* Pide una página; con "antes", la anterior a lo que ya se ve */
async function descargarHistorial(antes) {
  ponerTexto(porId("historial-nota"), "Cargando…");
  try {
    const respuesta = await pedirApi("GET", "/api/actividad" + (antes ? "?antes=" + antes : ""));
    historialVisto.entradas = antes ? historialVisto.entradas.concat(respuesta.actividad) : respuesta.actividad;
    historialVisto.hayMas = respuesta.actividad.length === ENTRADAS_POR_PAGINA;
    if (!antes) { escribirGuardado(CLAVE_HISTORIAL_FAMILIA, JSON.stringify(respuesta.actividad)); }
    ponerTexto(porId("historial-nota"), "");
  } catch (error) {
    ponerTexto(porId("historial-nota"), "Sin conexión: se ve lo último descargado.");
  }
  pintarHistorial();
}

function abrirHistorial() {
  ocultarAviso();
  historialVisto.entradas = leerEntradas(estaSincronizado() ? CLAVE_HISTORIAL_FAMILIA : CLAVE_HISTORIAL);
  historialVisto.hayMas = false;
  ponerTexto(porId("historial-nota"), estaSincronizado() ? "" : "Cambios hechos en este móvil.");
  pintarHistorial();
  porId("historial").showModal();
  if (estaSincronizado()) { descargarHistorial(null); }
}

function verMasHistorial() {
  descargarHistorial(historialVisto.entradas[historialVisto.entradas.length - 1].seq);
}
