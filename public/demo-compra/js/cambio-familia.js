"use strict";
/*
 * Entrar en una familia y pasar a otra (sin DOM). La regla que no se puede romper: nada de la familia
 * anterior sube nunca a la nueva. Por eso se borra todo antes de guardar la sesión nueva, que además no
 * se usa hasta que la app se vuelve a abrir.
 */

/* De qué familia es lo que queda en el móvil cuando no hay sesión */
const CLAVE_FAMILIA_DE_LOS_DATOS = "listaCompra.familiaDeLosDatos";
const CLAVE_DE_PRUEBA = "listaCompra.pruebaDeGuardado";
const AVISO_NO_DEJA_GUARDAR = "Este móvil no deja guardar datos. Sal del modo privado y vuelve a intentarlo.";
const AVISO_MISMA_FAMILIA = "Ese es el código de la familia en la que ya estás. No se ha cambiado nada.";
const AVISO_NO_SE_HA_SALIDO = "No se ha cambiado nada: tus fotos siguen aquí.";
const AVISO_RESPUESTA_RARA = "El servidor no ha respondido como se esperaba. No se ha cambiado nada.";
const AVISO_SIRI_SIN_ANULAR = "No se ha podido anular tu Siri de la familia anterior.";

/* Todo lo que es de una familia. Se conservan el tema, la letra, el cristal y el permiso de fotos */
function clavesDeLaFamilia() {
  return [CLAVE_DATOS, CLAVE_RESPALDO, CLAVE_COLA, CLAVE_SINCRO, CLAVE_APARTADOS, CLAVE_SIN_ACCESO, CLAVE_HISTORIAL,
    CLAVE_HISTORIAL_FAMILIA, CLAVE_ANTES_DE_UNIRSE, CLAVE_PARECIDOS, CLAVE_EXTERNO, CLAVE_SOLO_LOCAL,
    CLAVE_FOTOS_RECETAS, CLAVE_INDICE_DE_FOTOS];
}

/* null: el móvil nunca ha estado en una familia (lo de "solo local" se trata como siempre) */
function familiaDeLoGuardado() {
  if (estaSincronizado()) { return familiaDeSesion(); }
  const marca = leerGuardado(CLAVE_FAMILIA_DE_LOS_DATOS);
  if (marca !== null) { return Number(marca); }
  /* Móviles que perdieron el acceso antes de que hubiera dos familias */
  const quedaAlgo = leerGuardado(CLAVE_SIN_ACCESO) !== null || leerGuardado(CLAVE_HISTORIAL_FAMILIA) !== null;
  return quedaAlgo ? 1 : null;
}

function recordarFamiliaDeLosDatos(familia) {
  return escribirGuardado(CLAVE_FAMILIA_DE_LOS_DATOS, String(familia));
}

/*
 * La sesión se quita la primera y la marca de familia dura hasta que haya otra sesión: si la app se
 * cierra a medias, no queda nada que se pueda enviar y la siguiente entrada vuelve a limpiar
 */
async function olvidarFamiliaAnterior(familia) {
  recordarFamiliaDeLosDatos(familia);
  borrarGuardado(CLAVE_SESION);
  sincro.sesion = null;
  clearTimeout(sincro.temporizador);
  ocultarAviso();
  /* También lo que está en memoria: un guardado de última hora no puede devolverlo al móvil */
  Object.assign(datos, datosVacios());
  fijarBase();
  reiniciarSincronizacion();
  const claves = clavesDeLaFamilia();
  for (let i = 0; i < claves.length; i++) {
    borrarGuardado(claves[i]);
  }
  olvidarFotosDeRecetasLeidas();
  await olvidarFotosDeFamilia();
  await olvidarCatalogos();
  await anularSuscripcionLocal();
}

function textoDeFotosSinSubir(total) {
  const cuantas = total === 1 ? "Hay 1 foto sin subir." : "Hay " + total + " fotos sin subir.";
  return cuantas + " Si sales se pierden.";
}

/* false si pasar a la familia de "credencial" perdería fotos y quien lo hace no quiere perderlas */
async function permiteDejarLasFotos(credencial) {
  const anterior = familiaDeLoGuardado();
  if (anterior === null || anterior === familiaDeCredencial(credencial)) { return true; }
  /* Si el almacén aún se está abriendo, faltaría contar la cola */
  await fotosFamilia.abriendo;
  const total = fotosSinSubir();
  return total === 0 || confirmarSalidaConFotos(total);
}

/* Tras cualquier entrada (alta, invitación, recuperación o código); false si no se puede guardar la sesión */
async function entrarEnFamilia(credencial, primero) {
  const anterior = familiaDeLoGuardado();
  if (anterior !== null && anterior !== familiaDeCredencial(credencial)) { await olvidarFamiliaAnterior(anterior); }
  return guardarSesion(credencial, primero);
}

/* ---------- Con el código de familia ---------- */
function puedeGuardar() {
  const correcto = escribirGuardado(CLAVE_DE_PRUEBA, "1");
  borrarGuardado(CLAVE_DE_PRUEBA);
  return correcto;
}

function esCredencial(respuesta) {
  return Boolean(respuesta) && typeof respuesta.token === "string" && typeof respuesta.dispositivoId === "string" &&
    esHueco(respuesta.usuario);
}

/* Para y espera al ciclo en marcha: mientras se cambia no se envía ni se recibe */
async function pararSincronizacion() {
  sincro.pausada = true;
  clearTimeout(sincro.temporizador);
  await sincro.ciclo;
  await envioDeFotos.ciclo;
}

function reanudarSincronizacion() {
  sincro.pausada = false;
  sincronizar();
}

/* Devuelve false si falla: quien llama decide si importa */
async function intentarPeticion(ruta, token) {
  try {
    await pedirApi("DELETE", ruta, undefined, undefined, token);
    return true;
  } catch (error) {
    console.warn("No se ha podido pedir DELETE " + ruta + ":", error.message);
    return false;
  }
}

/* Con la sesión que se deja. Nada de esto impide el cambio: devuelve el aviso que haya que dar, o "" */
async function salirDeLaFamilia(anularSiri) {
  const siriAnulado = !anularSiri || await intentarPeticion("/api/siri/token");
  await intentarPeticion("/api/avisos");
  await intentarPeticion("/api/sesion");
  return siriAnulado ? "" : AVISO_SIRI_SIN_ANULAR;
}

async function pedirUnirse(codigo, nombreDispositivo) {
  const credencial = await pedirApi("POST", "/api/unirse", { codigo: codigo, nombreDispositivo: nombreDispositivo });
  if (!esCredencial(credencial)) { throw new FalloDeApi(0, AVISO_RESPUESTA_RARA); }
  return credencial;
}

/* El código era el de la familia actual: se retira el acceso que se acaba de crear y todo sigue igual */
async function descartarSiEsLaMisma(credencial) {
  if (!estaSincronizado() || familiaDeCredencial(credencial) !== familiaDeSesion()) { return; }
  await intentarPeticion("/api/sesion", credencial.token);
  throw new FalloDeApi(0, AVISO_MISMA_FAMILIA);
}

/* Si se quiere conservar las fotos, se retira el acceso que se acaba de crear y todo sigue igual */
async function exigirPermisoDeFotos(credencial) {
  if (await permiteDejarLasFotos(credencial)) { return; }
  await intentarPeticion("/api/sesion", credencial.token);
  throw new FalloDeApi(0, AVISO_NO_SE_HA_SALIDO);
}

/*
 * Si algo falla antes de tener el acceso nuevo, no se borra ni se cambia nada. Devuelve el aviso que haya
 * que dar antes de volver a abrir la app, o ""
 */
async function conectarConCodigo(codigo, nombreDispositivo, anularSiri) {
  if (!puedeGuardar()) { throw new FalloDeApi(0, AVISO_NO_DEJA_GUARDAR); }
  await pararSincronizacion();
  let credencial = null;
  try {
    credencial = await pedirUnirse(codigo, nombreDispositivo);
    await descartarSiEsLaMisma(credencial);
    await exigirPermisoDeFotos(credencial);
  } catch (error) {
    reanudarSincronizacion();
    throw error;
  }
  const aviso = estaSincronizado() ? await salirDeLaFamilia(anularSiri) : "";
  /* Sin sesión no hay nada que enviar: la sincronización no necesita seguir parada */
  const guardada = await entrarEnFamilia(credencial, false);
  if (!guardada) { throw new FalloDeApi(0, AVISO_NO_DEJA_GUARDAR); }
  return aviso;
}

/* ---------- Elegir quién eres ---------- */
function faltaElegirUsuario() {
  return estaSincronizado() && sincro.sesion.elegir === true;
}

function darPorElegido() {
  delete sincro.sesion.elegir;
  anotarGuardado(escribirGuardado(CLAVE_SESION, JSON.stringify(sincro.sesion)));
}
