"use strict";
/*
 * "Buscar precios parecidos" de Comparar (sin DOM). Cada búsqueda gasta cuota del servidor: solo se hace al
 * pedirla, lo hallado se guarda en el móvil hasta el día siguiente y hay un tope diario. Son parecidos por
 * nombre: no compiten ni se vinculan solos.
 */

const CLAVE_PARECIDOS = "listaCompra.parecidos";
const MAXIMO_BUSQUEDAS_DE_PARECIDOS = 20;
const MAXIMO_PARECIDOS_GUARDADOS = 30;
const MAXIMO_PARECIDOS_POR_CADENA = 2;
/* Los que se están pidiendo, para no gastar dos búsquedas con dos toques */
const parecidosPidiendose = new Set();

/* { dia, usadas, resultados: { nombre: [precios] } }; lo de otro día no vale */
function parecidosDeHoy() {
  const guardado = leerObjetoGuardado(CLAVE_PARECIDOS);
  const hoy = textoDeFecha(HOY);
  return guardado && guardado.dia === hoy ? guardado : { dia: hoy, usadas: 0, resultados: {} };
}

function guardarParecidos(parecidos) {
  escribirGuardado(CLAVE_PARECIDOS, JSON.stringify(parecidos));
}

function claveDeParecidos(producto) {
  return normalizar(producto.nombre);
}

/* Lo hallado hoy para ese producto, o null si no se ha buscado */
function parecidosGuardados(producto) {
  const resultados = parecidosDeHoy().resultados;
  const clave = claveDeParecidos(producto);
  return Object.hasOwn(resultados, clave) ? resultados[clave] : null;
}

/* De lo que contesta el servidor, lo que se llama como el producto, de menor a mayor por medida */
function candidatosParecidos(consulta, precios) {
  const candidatos = [];
  const items = itemsDeBusqueda(precios);
  for (let i = 0; i < items.length; i++) {
    candidatos.push(candidatoDeItem(items[i]));
  }
  const palabras = relajarBusqueda(consulta.palabras, { precios: candidatos }).palabras;
  const elegidos = ordenarPorMedida(filtrarCandidatos(candidatos, palabras));
  return repartirPorTipo({ precios: elegidos }, palabras).precios.principales;
}

/* Los precios del servidor que corresponden a esos candidatos, en su orden */
function preciosDeCandidatos(candidatos, precios) {
  const elegidos = [];
  for (let i = 0; i < candidatos.length && elegidos.length < MAXIMO_PARECIDOS_GUARDADOS; i++) {
    for (let j = 0; j < precios.length; j++) {
      if (precios[j].cadena === candidatos[i].item.cadena && precios[j].sku === candidatos[i].item.sku) {
        elegidos.push(precios[j]);
        break;
      }
    }
  }
  return elegidos;
}

/* Guarda lo hallado y solo entonces gasta una de las de hoy. Devuelve por qué no se ha podido, o null */
async function buscarParecidosDe(producto) {
  const clave = claveDeParecidos(producto);
  const consulta = analizarBusqueda(producto.nombre);
  if (!consulta) { return "Ese nombre es muy corto para buscar."; }
  if (parecidosGuardados(producto) || parecidosPidiendose.has(clave)) { return null; }
  if (!estaSincronizado()) { return "Hace falta estar conectado con la familia."; }
  /* Las que están en camino también cuentan, para no pasarse del tope */
  if (parecidosDeHoy().usadas + parecidosPidiendose.size >= MAXIMO_BUSQUEDAS_DE_PARECIDOS) {
    return "Hoy no quedan búsquedas. Mañana más.";
  }
  parecidosPidiendose.add(clave);
  const respuesta = await pedirPreciosDeBusqueda(consulta);
  parecidosPidiendose.delete(clave);
  if (respuesta.estado !== "completo") { return "No se ha podido buscar ahora."; }
  /* Entretanto se han podido hacer otras búsquedas */
  const alVolver = parecidosDeHoy();
  alVolver.usadas++;
  alVolver.resultados[clave] = preciosDeCandidatos(candidatosParecidos(consulta, respuesta.precios), respuesta.precios);
  guardarParecidos(alVolver);
  return null;
}

/* Los que se enseñan: pocos por súper y solo de los súper que aún no están vinculados */
function itemsParecidos(producto, precios) {
  const enlaces = producto.enlacesExternos || {};
  const items = itemsDeBusqueda(precios);
  const porCadena = {};
  const elegidos = [];
  for (let i = 0; i < items.length; i++) {
    const cadena = items[i].cadena;
    porCadena[cadena] = (porCadena[cadena] || 0) + 1;
    if (!enlaces[cadena] && porCadena[cadena] <= MAXIMO_PARECIDOS_POR_CADENA) { elegidos.push(items[i]); }
  }
  return elegidos;
}

/* Todos los guardados hoy, para poder abrir su detalle */
function itemsDeTodosLosParecidos() {
  const listas = Object.values(parecidosDeHoy().resultados);
  let items = [];
  for (let i = 0; i < listas.length; i++) {
    items = items.concat(itemsDeBusqueda(listas[i]));
  }
  return items;
}
