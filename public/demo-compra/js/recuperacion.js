"use strict";
/* Códigos para recuperar el acceso (solo Papá y Mamá). Los códigos nunca se guardan en el móvil */

/* Los recién creados, solo mientras están en pantalla */
const recuperacionVista = { texto: "" };

function notaDeRecuperacion(texto) {
  ponerTexto(porId("recuperacion-nota"), texto);
}

function textoCodigosQueQuedan(estado) {
  if (estado.creado === null) { return "Todavía no has creado ningún código."; }
  const fecha = fechaCorta(estado.creado);
  if (estado.quedan === 1) { return "Te queda 1 código sin usar (creado el " + fecha + ")."; }
  return "Te quedan " + estado.quedan + " códigos sin usar (creados el " + fecha + ").";
}

function pintarTextosDeRecuperacion() {
  const usuario = sincro.sesion.usuario;
  const otro = usuario === ADMINISTRADORES[0] ? ADMINISTRADORES[1] : ADMINISTRADORES[0];
  porId("recuperacion-explicacion").textContent = "Si pierdes este móvil o se borra la app, con un código vuelves a entrar como " +
    usuario + " sin depender de nadie. Cada código sirve una sola vez.";
  porId("recuperacion-consejo").textContent =
    "Lo más seguro es que " + otro + " tenga también la app: así cada uno puede invitar al otro.";
}

function ponerCodigos(codigos) {
  const lista = porId("recuperacion-codigos");
  lista.replaceChildren();
  for (let i = 0; i < codigos.length; i++) {
    lista.appendChild(crear("li", "", codigos[i]));
  }
  recuperacionVista.texto = codigos.join("\n");
  porId("recuperacion-zona-codigos").hidden = codigos.length === 0;
  porId("recuperacion-compartir").hidden = !navigator.share;
}

function olvidarCodigos() {
  ponerCodigos([]);
  notaDeRecuperacion("");
}

async function consultarCodigosQueQuedan() {
  const respuesta = await pedirEnFamilia("GET", "/api/recuperacion", undefined, "recuperacion-nota", AVISO_SIN_RUTA);
  porId("recuperacion-quedan").textContent = respuesta ? textoCodigosQueQuedan(respuesta) : "";
}

function alAbrirRecuperacion() {
  olvidarCodigos();
  porId("recuperacion-quedan").textContent = "";
  if (!porId("bloque-recuperacion").open || !esAdministrador()) { return; }
  pintarTextosDeRecuperacion();
  consultarCodigosQueQuedan();
}

async function crearCodigosNuevos() {
  const acepta = await preguntar("¿Crear códigos nuevos?", "Los códigos anteriores dejarán de valer.", "Sí, crearlos");
  if (!acepta) { return; }
  const respuesta = await pedirEnFamilia("POST", "/api/recuperacion", undefined, "recuperacion-nota", AVISO_SIN_RUTA);
  if (!respuesta) { return; }
  ponerCodigos(respuesta.codigos);
  porId("recuperacion-quedan").textContent =
    textoCodigosQueQuedan({ quedan: respuesta.codigos.length, creado: respuesta.creado });
  notaDeRecuperacion("Guárdalos ahora: no se volverán a mostrar.");
}

function textoParaGuardarCodigos() {
  return "Códigos de recuperación de La compra (" + sincro.sesion.usuario + "):\n" + recuperacionVista.texto;
}

async function copiarCodigos() {
  try {
    await navigator.clipboard.writeText(textoParaGuardarCodigos());
    notaDeRecuperacion("Copiados.");
  } catch (error) {
    notaDeRecuperacion("No se han podido copiar. Apúntalos en papel.");
  }
}

async function compartirCodigos() {
  try {
    await navigator.share({ text: textoParaGuardarCodigos() });
  } catch (error) {
    if (error.name !== "AbortError") { notaDeRecuperacion("No se han podido compartir. Prueba a copiarlos."); }
  }
}
