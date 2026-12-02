"use strict";
/*
 * Lo que la familia hace con las recetas (sin DOM): colecciones de todos y votos de cada uno. Son ajustes
 * de datos.ajustesRecetas y gana la última escritura. Quien llama pone el cambio y el Deshacer.
 *   "coleccion:<slug>" = ["n:<Nombre>", idReceta...]
 *   "voto:<usuario>" = ["si:<idReceta>", "no:<idReceta>"...], del más antiguo al más nuevo
 */

const MAXIMO_DE_COLECCIONES = 8;
const MAXIMO_NOMBRE_DE_COLECCION = 24;
/* El servidor admite 200 textos por ajuste y uno es el nombre */
const MAXIMO_DE_RECETAS_POR_COLECCION = 199;
const CLAVE_DE_NOMBRE = "n:";
/* Lo que no admite el patrón de identificador del servidor (letras con tildes y eñes, sí) */
const PATRON_FUERA_DEL_NOMBRE = /[^\p{L}\p{N}:_ .-]/gu;

const VOTO_SI = "si";
const VOTO_NO = "no";
const MAXIMO_DE_VOTOS = 200;
const PUNTOS_POR_VOTO_SI = 1;
const PUNTOS_POR_VOTO_NO = -2;
const MINIMO_DE_PUNTOS_POR_VOTOS = -4;

/* ---------- Colecciones ---------- */
/* El nombre tal como se va a guardar; "" si no queda nada que valga */
function nombreDeColeccionLimpio(nombre) {
  const limpio = nombre.normalize("NFC").replace(/\s+/g, " ").replace(PATRON_FUERA_DEL_NOMBRE, "")
    .replace(/ +/g, " ").trim();
  return Array.from(limpio).slice(0, MAXIMO_NOMBRE_DE_COLECCION).join("").trim();
}

/* Dos nombres que solo cambian en tildes, mayúsculas o signos son la misma colección */
function slugDeColeccion(nombre) {
  return normalizar(nombre).replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "coleccion";
}

/* { id: slug, nombre, recetas: [ids, también de recetas que esta versión no tenga] } */
function coleccionDesdeAjuste(ajuste) {
  const coleccion = { id: ajuste.id.slice(PREFIJO_COLECCION.length), nombre: "", recetas: [] };
  for (let i = 0; i < ajuste.valor.length; i++) {
    if (ajuste.valor[i].startsWith(CLAVE_DE_NOMBRE)) {
      coleccion.nombre = ajuste.valor[i].slice(CLAVE_DE_NOMBRE.length);
    } else {
      coleccion.recetas.push(ajuste.valor[i]);
    }
  }
  return coleccion;
}

/* Por nombre */
function leerColecciones() {
  const colecciones = [];
  for (let i = 0; i < datos.ajustesRecetas.length; i++) {
    if (datos.ajustesRecetas[i].id.startsWith(PREFIJO_COLECCION)) {
      colecciones.push(coleccionDesdeAjuste(datos.ajustesRecetas[i]));
    }
  }
  return colecciones.sort(compararNombre);
}

/* null si no existe */
function leerColeccion(slug) {
  const valor = valorDeAjusteDeRecetas(PREFIJO_COLECCION + slug);
  return valor ? coleccionDesdeAjuste({ id: PREFIJO_COLECCION + slug, valor: valor }) : null;
}

function guardarColeccion(coleccion) {
  ponerValorEn(datos.ajustesRecetas, PREFIJO_COLECCION + coleccion.id,
    [CLAVE_DE_NOMBRE + coleccion.nombre].concat(coleccion.recetas));
}

/*
 * Una colección nace con su primera receta (vacía no se guarda). Si ya hay una con ese nombre, la receta va
 * a ella. Devuelve su slug, o null si el nombre no vale o ya no caben más colecciones o recetas
 */
function crearColeccion(nombre, recetaId) {
  const limpio = nombreDeColeccionLimpio(nombre);
  if (!limpio) { return null; }
  const slug = slugDeColeccion(limpio);
  if (leerColeccion(slug)) { return meterEnColeccion(slug, recetaId) ? slug : null; }
  if (leerColecciones().length >= MAXIMO_DE_COLECCIONES) { return null; }
  guardarColeccion({ id: slug, nombre: limpio, recetas: [recetaId] });
  return slug;
}

/* true si la receta queda en la colección */
function meterEnColeccion(slug, recetaId) {
  const coleccion = leerColeccion(slug);
  if (!coleccion) { return false; }
  if (coleccion.recetas.includes(recetaId)) { return true; }
  if (coleccion.recetas.length >= MAXIMO_DE_RECETAS_POR_COLECCION) { return false; }
  coleccion.recetas.push(recetaId);
  guardarColeccion(coleccion);
  return true;
}

/* Al quitar la última, la colección se borra */
function quitarDeColeccion(slug, recetaId) {
  const coleccion = leerColeccion(slug);
  if (!coleccion) { return; }
  const posicion = coleccion.recetas.indexOf(recetaId);
  if (posicion < 0) { return; }
  coleccion.recetas.splice(posicion, 1);
  if (coleccion.recetas.length === 0) {
    borrarColeccion(slug);
  } else {
    guardarColeccion(coleccion);
  }
}

function borrarColeccion(slug) {
  quitarPorId(datos.ajustesRecetas, PREFIJO_COLECCION + slug);
}

/* ---------- Votos ---------- */
/* El de ese usuario, o null: "si" o "no" */
function votoDe(recetaId, usuario) {
  return leerVotos(usuario)[recetaId] || null;
}

/* { idReceta: "si" | "no" } de ese usuario */
function leerVotos(usuario) {
  const valor = valorDeAjusteDeRecetas(PREFIJO_VOTO + usuario) || [];
  const votos = {};
  for (let i = 0; i < valor.length; i++) {
    const parte = partirDato(valor[i]);
    votos[parte.dato] = parte.clave;
  }
  return votos;
}

/* Los votos de quien usa el móvil sin el de esa receta, en su orden */
function misVotosSin(recetaId) {
  const valor = valorDeAjusteDeRecetas(PREFIJO_VOTO + ui.usuario) || [];
  const resto = [];
  for (let i = 0; i < valor.length; i++) {
    if (partirDato(valor[i]).dato !== recetaId) { resto.push(valor[i]); }
  }
  return resto;
}

/* Cada uno escribe los suyos. "voto": "si" o "no". Si ya no caben, se van los más antiguos */
function votar(recetaId, voto) {
  const valor = misVotosSin(recetaId).concat(voto + ":" + recetaId);
  ponerValorEn(datos.ajustesRecetas, PREFIJO_VOTO + ui.usuario, valor.slice(-MAXIMO_DE_VOTOS));
}

function quitarVoto(recetaId) {
  if (votoDe(recetaId, ui.usuario) === null) { return; }
  const valor = misVotosSin(recetaId);
  if (valor.length === 0) {
    quitarPorId(datos.ajustesRecetas, PREFIJO_VOTO + ui.usuario);
  } else {
    ponerValorEn(datos.ajustesRecetas, PREFIJO_VOTO + ui.usuario, valor);
  }
}

function apuntarVotosDe(porReceta, usuario) {
  const votos = leerVotos(usuario);
  const ids = Object.keys(votos);
  for (let i = 0; i < ids.length; i++) {
    if (!porReceta.has(ids[i])) { porReceta.set(ids[i], { si: [], no: [] }); }
    const resumen = porReceta.get(ids[i]);
    if (votos[ids[i]] === VOTO_SI) { resumen.si.push(usuario); }
    if (votos[ids[i]] === VOTO_NO) { resumen.no.push(usuario); }
  }
}

/* Map idReceta -> { si: [usuarios], no: [usuarios] }, solo de las recetas con algún voto */
function votosPorReceta() {
  const porReceta = new Map();
  for (let i = 0; i < datos.ajustesRecetas.length; i++) {
    const id = datos.ajustesRecetas[i].id;
    if (id.startsWith(PREFIJO_VOTO)) { apuntarVotosDe(porReceta, id.slice(PREFIJO_VOTO.length)); }
  }
  return porReceta;
}

/* Quién ha dicho que sí y quién que no. Para muchas recetas a la vez, votosPorReceta() */
function resumenDeVotos(recetaId) {
  return votosPorReceta().get(recetaId) || { si: [], no: [] };
}

/* +1 por cada sí y -2 por cada no, sin bajar de -4 */
function puntosPorVotos(votos, recetaId) {
  const resumen = votos.get(recetaId);
  if (!resumen) { return 0; }
  const puntos = resumen.si.length * PUNTOS_POR_VOTO_SI + resumen.no.length * PUNTOS_POR_VOTO_NO;
  return Math.max(MINIMO_DE_PUNTOS_POR_VOTOS, puntos);
}
