"use strict";
/*
 * Quién forma la familia (sin DOM). Los datos guardan el id de un "hueco" (Papá, Mamá, Hijo, Hija o M5-M8);
 * cada familia le pone nombre, dice si es administrador y cuáles están activos. Sin lista del servidor
 * (modo local, demo antigua, servidor sin actualizar o sesión de antes) valen los cuatro de siempre.
 * La pantalla se entera de los cambios por alCambiarMiembros.
 */

const PATRON_HUECO_ANADIDO = /^M[5-8]$/;

function esHueco(id) {
  return USUARIOS.includes(id) || PATRON_HUECO_ANADIDO.test(id);
}

function miembrosDeSiempre() {
  const miembros = [];
  for (let i = 0; i < USUARIOS.length; i++) {
    miembros.push({ id: USUARIOS[i], nombre: USUARIOS[i], admin: ADMINISTRADORES.includes(USUARIOS[i]) });
  }
  return miembros;
}

function esListaDeMiembros(lista) {
  if (!Array.isArray(lista) || lista.length === 0) { return false; }
  for (let i = 0; i < lista.length; i++) {
    if (!lista[i] || !esHueco(lista[i].id) || typeof lista[i].nombre !== "string" || !lista[i].nombre) { return false; }
  }
  return true;
}

function miembrosDeLaFamilia() {
  const guardados = estaSincronizado() ? sincro.sesion.miembros : null;
  return esListaDeMiembros(guardados) ? guardados : miembrosDeSiempre();
}

function idsDeMiembros(miembros, soloAdministradores) {
  const ids = [];
  for (let i = 0; i < miembros.length; i++) {
    if (!soloAdministradores || miembros[i].admin === true) { ids.push(miembros[i].id); }
  }
  return ids;
}

function usuariosActivos() {
  return idsDeMiembros(miembrosDeLaFamilia(), false);
}

function administradoresActivos() {
  return idsDeMiembros(miembrosDeLaFamilia(), true);
}

function esAdmin(id) {
  return administradoresActivos().includes(id);
}

/* El nombre que se enseña; lo que no sea de un miembro activo ("Alguien", un hueco apagado) sale tal cual */
function nombreDe(id) {
  const miembros = miembrosDeLaFamilia();
  for (let i = 0; i < miembros.length; i++) {
    if (miembros[i].id === id) { return miembros[i].nombre; }
  }
  return id;
}

function nombresVisibles(ids) {
  const nombres = [];
  for (let i = 0; i < ids.length; i++) {
    nombres.push(nombreDe(ids[i]));
  }
  return nombres;
}

/* "Mamá, Hijo e Hija" */
function enumerarNombres(nombres) {
  if (nombres.length < 2) { return nombres.join(""); }
  const ultimo = nombres[nombres.length - 1];
  const union = /^h?i/.test(normalizar(ultimo)) ? " e " : " y ";
  return nombres.slice(0, -1).join(", ") + union + ultimo;
}

/* ---------- De qué familia es ---------- */
/* Las sesiones de antes de que hubiera dos familias no lo dicen: son de la 1 */
function familiaDeSesion() {
  return (estaSincronizado() && sincro.sesion.familia) || 1;
}

/* Invitación y recuperación no dicen la familia, pero el id del dispositivo la lleva delante ("2_...") */
function familiaDeCredencial(credencial) {
  const conPrefijo = /^([2-9])_/.exec(credencial.dispositivoId);
  return credencial.familia || (conPrefijo ? Number(conPrefijo[1]) : 1);
}

/* Lo que dice el servidor de la familia; uno sin actualizar no lo dice y se conserva lo que hubiera */
function adoptarFamilia(respuesta) {
  if (!estaSincronizado() || !esListaDeMiembros(respuesta.miembros)) { return; }
  const antes = JSON.stringify(miembrosDeLaFamilia());
  sincro.sesion.familia = respuesta.familia || familiaDeSesion();
  sincro.sesion.miembros = respuesta.miembros;
  anotarGuardado(escribirGuardado(CLAVE_SESION, JSON.stringify(sincro.sesion)));
  if (JSON.stringify(respuesta.miembros) !== antes) { alCambiarMiembros(); }
}

/* Los nombres y los permisos pueden cambiar sin que cambie nada en este móvil */
async function refrescarMiembros() {
  if (!estaSincronizado() || sincro.pausada) { return; }
  try {
    adoptarFamilia(await pedirApi("GET", "/api/sesion"));
  } catch (error) {
    /* La sesión que ya no vale la atiende la sincronización; sin conexión se sigue con lo guardado */
    if (error.estado === 401) { sincronizar(); }
  }
}
