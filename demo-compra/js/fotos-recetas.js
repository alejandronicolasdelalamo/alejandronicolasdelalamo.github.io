"use strict";
/*
 * Las fotos propias de las recetas (sin DOM): { id de receta: foto }. Son solo de este móvil y van en una
 * clave aparte: no se sincronizan y, si lo guardado se estropea, los datos no se enteran
 */

const CLAVE_FOTOS_RECETAS = "listaCompra.fotosRecetas";

/* Lo leído, para no ir al almacenamiento en cada tarjeta; null: hay que volver a leerlo */
const fotosDeRecetas = { leidas: null };

/* Lo guardado tal cual; vacío si no hay nada o no se entiende */
function leerFotosDeRecetas() {
  if (fotosDeRecetas.leidas === null) {
    const guardadas = leerObjetoGuardado(CLAVE_FOTOS_RECETAS);
    fotosDeRecetas.leidas = esObjeto(guardadas) ? guardadas : {};
  }
  return fotosDeRecetas.leidas;
}

function olvidarFotosDeRecetasLeidas() {
  fotosDeRecetas.leidas = null;
}

/* Otra pestaña ha cambiado lo guardado ("clave" null: se ha borrado todo) */
function alCambiarFotosDeRecetasFuera(evento) {
  if (evento.key === null || evento.key === CLAVE_FOTOS_RECETAS) { olvidarFotosDeRecetasLeidas(); }
}

function borrarFotosDeRecetas() {
  borrarGuardado(CLAVE_FOTOS_RECETAS);
  olvidarFotosDeRecetasLeidas();
}

/* La de esa receta, o null */
function fotoPropiaDeReceta(recetaId) {
  const fotos = leerFotosDeRecetas();
  const foto = Object.hasOwn(fotos, recetaId) ? fotos[recetaId] : null;
  return typeof foto === "string" && foto.startsWith("data:image/") ? foto : null;
}

/* Lo que ocupan todas: cuentan para el mismo tope que las de los productos */
function letrasDeFotosDeRecetas() {
  const fotos = Object.values(leerFotosDeRecetas());
  let total = 0;
  for (let i = 0; i < fotos.length; i++) {
    total += typeof fotos[i] === "string" ? fotos[i].length : 0;
  }
  return total;
}

/* Devuelve false si el móvil no la guarda: entonces se queda como estaba */
function guardarFotosDeRecetas(fotos) {
  const guardadas = escribirGuardado(CLAVE_FOTOS_RECETAS, JSON.stringify(fotos));
  if (guardadas) { olvidarFotosDeRecetasLeidas(); }
  return guardadas;
}

/* false si no cabe */
function ponerFotoDeReceta(recetaId, foto) {
  if (!cabeFotoPropia(foto, fotoPropiaDeReceta(recetaId))) { return false; }
  const fotos = Object.assign({}, leerFotosDeRecetas());
  fotos[recetaId] = foto;
  return guardarFotosDeRecetas(fotos);
}

function quitarFotoDeReceta(recetaId) {
  const fotos = Object.assign({}, leerFotosDeRecetas());
  delete fotos[recetaId];
  return guardarFotosDeRecetas(fotos);
}
