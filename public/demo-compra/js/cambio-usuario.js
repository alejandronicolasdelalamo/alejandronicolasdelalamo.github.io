"use strict";
/*
 * Cambiar de usuario en un móvil de la familia (sin DOM). El usuario lo fija el token en el
 * servidor: antes de cambiarlo todo tiene que haber salido, para que no quede a nombre de otro.
 * La pantalla se entera por alCambiarDeUsuario.
 */

const AVISO_CAMBIO_SIN_RED = "No hay conexión. Para cambiar de usuario hace falta.";
const AVISO_CAMBIO_CON_APARTADOS = "Hay cambios que no se han podido enviar. Reinténtalos antes de cambiar, " +
  "para que no queden a nombre de otra persona.";
const AVISO_CAMBIO_CON_COLA = "Todavía quedan cambios sin enviar. Espera a que se envíen y vuelve a intentarlo, " +
  "para que no queden a nombre de otra persona.";
const AVISO_CAMBIO_SIN_SERVIDOR = "El servidor no responde. Prueba más tarde.";
const AVISO_CAMBIO_SIN_CONFIRMAR = "No se ha podido confirmar el cambio. Se comprobará en cuanto haya conexión.";
const AVISO_CAMBIO_SIN_ACCESO = "Este móvil ya no tiene acceso.";

/* Lo que diga el servidor manda sobre lo que hay guardado */
function adoptarUsuario(usuario) {
  if (!esHueco(usuario) || usuario === sincro.sesion.usuario) { return; }
  sincro.sesion.usuario = usuario;
  ui.usuario = usuario;
  anotarGuardado(escribirGuardado(CLAVE_SESION, JSON.stringify(sincro.sesion)));
  alCambiarDeUsuario();
}

function marcarUsuarioPorConfirmar(pendiente) {
  sincro.usuarioPorConfirmar = pendiente;
  guardarMarcas();
}

async function confirmarUsuario() {
  const sesion = await pedirApi("GET", "/api/sesion");
  confirmarCambios();
  adoptarFamilia(sesion);
  adoptarUsuario(sesion.usuario);
  marcarUsuarioPorConfirmar(false);
}

/* Por qué no se puede cambiar ahora, o "" si se puede */
function motivoParaNoCambiar() {
  if (sincro.sinRed) { return AVISO_CAMBIO_SIN_RED; }
  if (sincro.apartados.length > 0) { return AVISO_CAMBIO_CON_APARTADOS; }
  if (sincro.cola.length > 0) { return AVISO_CAMBIO_CON_COLA; }
  return sincro.fallos > 0 ? AVISO_CAMBIO_SIN_SERVIDOR : "";
}

/* Envía lo pendiente (o espera al ciclo en marcha); si algo se queda sin salir, lanza el motivo */
async function enviarTodoAntesDeCambiar() {
  confirmarCambios();
  await sincronizar();
  if (!estaSincronizado()) { throw new FalloDeApi(401, AVISO_CAMBIO_SIN_ACCESO); }
  confirmarCambios();
  const motivo = motivoParaNoCambiar();
  if (motivo) { throw new FalloDeApi(0, motivo); }
}

/* Con un 4xx el servidor no ha cambiado nada; sin respuesta o con un 5xx no se sabe */
function esRechazo(error) {
  return error.estado >= 400 && error.estado < 500;
}

/* La sincronización queda parada: lo que se haga mientras tanto no sale hasta saber de quién es */
async function pedirCambioDeUsuario(usuario) {
  sincro.pausada = true;
  clearTimeout(sincro.temporizador);
  marcarUsuarioPorConfirmar(true);
  try {
    const sesion = await pedirApi("POST", "/api/sesion/usuario", { usuario: usuario });
    adoptarFamilia(sesion);
    adoptarUsuario(sesion.usuario);
    marcarUsuarioPorConfirmar(false);
  } catch (error) {
    if (esRechazo(error)) { marcarUsuarioPorConfirmar(false); }
    throw error;
  } finally {
    sincro.pausada = false;
  }
}

/* Lanza FalloDeApi con el texto que hay que enseñar si no consta que se haya cambiado */
async function cambiarDeUsuario(usuario) {
  await enviarTodoAntesDeCambiar();
  try {
    await pedirCambioDeUsuario(usuario);
  } catch (error) {
    /* Al sincronizar se sabe si el servidor llegó a hacerlo */
    await sincronizar();
    if (esRechazo(error)) { throw error; }
    if (!estaSincronizado() || sincro.sesion.usuario !== usuario) { throw new FalloDeApi(0, AVISO_CAMBIO_SIN_CONFIRMAR); }
    return;
  }
  sincronizar();
}
