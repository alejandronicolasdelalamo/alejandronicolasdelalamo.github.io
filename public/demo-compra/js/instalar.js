"use strict";
/* Registro del service worker (uso sin conexión) y aviso de versión nueva */

/* La versión que espera y si el usuario ya ha pedido cambiar a ella */
const actualizacion = { esperando: null, pedida: false };

function ofrecerVersion(trabajador) {
  actualizacion.esperando = trabajador;
  porId("version-nueva").hidden = false;
}

/* Sin controlador es la primera instalación: no hay nada que actualizar */
function vigilarInstalacion(trabajador) {
  function alCambiarEstado() {
    if (trabajador.state === "installed" && navigator.serviceWorker.controller) { ofrecerVersion(trabajador); }
  }
  trabajador.addEventListener("statechange", alCambiarEstado);
}

/* Una app abierta durante días también tiene que enterarse al volver a ella */
function buscarVersionNueva(registro) {
  function sinConexion() {
    /* Se volverá a mirar la próxima vez */
  }
  if (document.visibilityState === "visible") { registro.update().catch(sinConexion); }
}

function atenderRegistro(registro) {
  if (registro.waiting && navigator.serviceWorker.controller) { ofrecerVersion(registro.waiting); }
  function alEncontrarVersion() {
    vigilarInstalacion(registro.installing);
  }
  function alVolver() {
    buscarVersionNueva(registro);
  }
  registro.addEventListener("updatefound", alEncontrarVersion);
  document.addEventListener("visibilitychange", alVolver);
}

function alCambiarControlador() {
  if (actualizacion.pedida) { location.reload(); }
}

function alFallarRegistro(error) {
  console.warn("Sin uso sin conexión:", error.message);
}

/* Con file:// (la demostración) no hay service worker */
function registrarServiceWorker() {
  if (esDemo() || !("serviceWorker" in navigator)) { return; }
  navigator.serviceWorker.addEventListener("controllerchange", alCambiarControlador);
  navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).then(atenderRegistro, alFallarRegistro);
}

/* Los datos y lo que falta por enviar están guardados: al recargar no se pierden */
function actualizarApp() {
  confirmarCambios();
  actualizacion.pedida = true;
  /* Si otra pestaña ya la ha activado, basta con recargar */
  if (actualizacion.esperando.state !== "installed") {
    location.reload();
    return;
  }
  actualizacion.esperando.postMessage("actualizar");
}
