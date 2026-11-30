"use strict";
/* Hoja de confirmación genérica: pregunta algo y espera la respuesta */

/* Quien espera la respuesta */
/* "cancelada": se ha cerrado con Escape o "atrás", sin pulsar ningún botón */
const pregunta = { responder: null, cancelada: false };
const RESPUESTA_SI = "si";

/* Devuelve una promesa con true solo si se pulsa el botón de aceptar (Escape es "no") */
function preguntar(titulo, texto, textoSi, textoNo) {
  function esperar(resolver) {
    pregunta.responder = resolver;
    pregunta.cancelada = false;
    porId("pregunta-titulo").textContent = titulo;
    porId("pregunta-texto").textContent = texto;
    porId("pregunta-si").textContent = textoSi;
    porId("pregunta-no").textContent = textoNo || "Cancelar";
    porId("pregunta").returnValue = "";
    porId("pregunta").showModal();
  }
  return new Promise(esperar);
}

function alCancelarPregunta() {
  pregunta.cancelada = true;
}

function seCancelo() {
  return pregunta.cancelada;
}

function aceptarPregunta() {
  porId("pregunta").close(RESPUESTA_SI);
}

function alCerrarPregunta() {
  const responder = pregunta.responder;
  pregunta.responder = null;
  if (responder) { responder(porId("pregunta").returnValue === RESPUESTA_SI); }
}
