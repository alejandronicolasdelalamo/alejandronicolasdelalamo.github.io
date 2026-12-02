"use strict";
/*
 * "Nuestras recetas" (sin DOM): las que escribe la familia, en datos.recetasPropias, puestas en la misma forma
 * que las del recetario para que la lista, la ficha y el menú las traten igual. Solo el nombre y si es comida o
 * cena son obligatorios: lo que no se sabe va a null y no se enseña. Quien llama pone el cambio y el Deshacer.
 */

const MAXIMO_DE_NOMBRE_DE_RECETA = 60;
const MAXIMO_DE_INGREDIENTES_PROPIOS = 40;
const MAXIMO_DE_PASOS_PROPIOS = 20;
const MAXIMO_DE_LETRAS_DE_PASO = 300;
/* La del servidor */
const MAXIMA_CANTIDAD_DE_INGREDIENTE = 100000;
const RACIONES_DE_PARTIDA = 4;
const UNIDADES_DE_RECETA_PROPIA = ["g", "ml", "ud", "al gusto"];
const LETRAS_DE_ID_DE_RECETA = 10;
const ALFABETO_DE_ID_DE_RECETA = "0123456789abcdefghijklmnopqrstuvwxyz";
const PATRON_DE_CANTIDAD_DE_INGREDIENTE = /^\d{1,6}([.,]\d{1,3})?$/;

/* Un ingrediente que esta versión no conoce (lo ha escrito una más nueva) no cuenta */
function ingredienteConocido(linea) {
  return esObjeto(linea) && Object.hasOwn(INGREDIENTES_DE_RECETA, linea.i) &&
    UNIDADES_DE_RECETA_PROPIA.includes(linea.u) && Number.isFinite(linea.c);
}

/* { conocidos, desconocidos } */
function separarIngredientes(entidad) {
  const lineas = Array.isArray(entidad.ingredientes) ? entidad.ingredientes : [];
  const separados = { conocidos: [], desconocidos: [] };
  for (let i = 0; i < lineas.length; i++) {
    (ingredienteConocido(lineas[i]) ? separados.conocidos : separados.desconocidos).push(lineas[i]);
  }
  return separados;
}

function pasosDeEntidad(entidad) {
  const pasos = Array.isArray(entidad.pasos) ? entidad.pasos : [];
  const validos = [];
  for (let i = 0; i < pasos.length; i++) {
    if (esTexto(pasos[i])) { validos.push(pasos[i]); }
  }
  return validos;
}

/*
 * No se sabe cuánto se tarda, cómo se cocina ni su proteína: van sin valor. "completa" solo vale si están
 * todos los ingredientes y esta versión los conoce: sin ello no pasa los filtros de alérgenos y dieta
 */
function recetaEnForma(entidad) {
  const ingredientes = separarIngredientes(entidad);
  const conocidos = ingredientes.conocidos;
  return {
    id: entidad.id, nombre: entidad.nombre, tipo: entidad.tipo, propia: true,
    raciones: entidad.raciones || RACIONES_DE_PARTIDA, ingredientes: conocidos, pasos: pasosDeEntidad(entidad),
    completa: entidad.completa === true && conocidos.length > 0 && ingredientes.desconocidos.length === 0,
    minutos: null, tecnica: [], proteina: null, aparato: null
  };
}

function todasLasRecetas() {
  const propias = [];
  for (let i = 0; i < datos.recetasPropias.length; i++) {
    propias.push(recetaEnForma(datos.recetasPropias[i]));
  }
  return RECETAS.concat(propias);
}

/* undefined si esta versión no la tiene o se ha borrado */
function recetaPorId(id) {
  const delRecetario = buscarPorId(RECETAS, id);
  if (delRecetario) { return delRecetario; }
  const propia = buscarPorId(datos.recetasPropias, id);
  return propia ? recetaEnForma(propia) : undefined;
}

/*
 * El servidor anterior rechaza el lote entero que lleve una receta. El que las admite es el mismo que anuncia
 * las fotos (ver anotarFotosHasta); sin familia se quedan en el móvil
 */
function sePuedenGuardarRecetasPropias() {
  if (!estaSincronizado()) { return true; }
  return indiceDeFotos().anunciado && indiceDeFotos().familia === familiaDeSesion();
}

function idDeRecetaNueva() {
  const bytes = crypto.getRandomValues(new Uint8Array(LETRAS_DE_ID_DE_RECETA));
  let id = PREFIJO_RECETA_PROPIA;
  for (let i = 0; i < bytes.length; i++) {
    id += ALFABETO_DE_ID_DE_RECETA[bytes[i] % ALFABETO_DE_ID_DE_RECETA.length];
  }
  return id;
}

/* ---------- De lo escrito en la hoja a lo que se guarda ---------- */
function enUnaLinea(texto, maximo) {
  return texto.replace(/[\s\u0000-\u001f\u007f]+/g, " ").trim().slice(0, maximo).trim();
}

/* 0 si está vacío; null si no es una cantidad */
function cantidadDeIngredienteEscrita(texto) {
  const escrito = texto.trim();
  if (escrito === "") { return 0; }
  if (!PATRON_DE_CANTIDAD_DE_INGREDIENTE.test(escrito)) { return null; }
  const cantidad = Number(escrito.replace(",", "."));
  return cantidad <= MAXIMA_CANTIDAD_DE_INGREDIENTE ? cantidad : null;
}

/* Sin cantidad va "al gusto" */
function lineaParaGuardar(escrita) {
  const cantidad = escrita.u === "al gusto" ? 0 : cantidadDeIngredienteEscrita(escrita.cantidad) || 0;
  const linea = { i: escrita.i, c: cantidad, u: cantidad > 0 ? escrita.u : "al gusto" };
  if (escrita.opcional) { linea.opcional = true; }
  return linea;
}

/*
 * "borrador": { nombre, tipo, raciones, lineas: [{ i, cantidad (texto), u, opcional }], desconocidos, pasos,
 * completa }. Lo que esta versión no conoce se guarda tal cual: no se pierde al editar
 */
function camposDeBorrador(borrador) {
  const ingredientes = [];
  for (let i = 0; i < borrador.lineas.length; i++) {
    ingredientes.push(lineaParaGuardar(borrador.lineas[i]));
  }
  ingredientes.push(...borrador.desconocidos);
  const pasos = [];
  for (let i = 0; i < borrador.pasos.length; i++) {
    const paso = enUnaLinea(borrador.pasos[i], MAXIMO_DE_LETRAS_DE_PASO);
    if (paso) { pasos.push(paso); }
  }
  return {
    nombre: enUnaLinea(borrador.nombre, MAXIMO_DE_NOMBRE_DE_RECETA), tipo: borrador.tipo, raciones: borrador.raciones,
    ingredientes: ingredientes, pasos: pasos, completa: borrador.completa && ingredientes.length > 0
  };
}

/* La crea o cambia sus campos */
function ponerRecetaPropia(id, campos) {
  const entidad = buscarPorId(datos.recetasPropias, id);
  if (entidad) {
    Object.assign(entidad, campos);
  } else {
    datos.recetasPropias.push(Object.assign({ id: id }, campos,
      { autor: ui.usuario, creada: new Date().toISOString() }));
  }
}

/* Favoritas, votos, colecciones y menú guardan su id: no se tocan y así Deshacer lo devuelve todo */
function borrarRecetaPropia(id) {
  quitarPorId(datos.recetasPropias, id);
}
