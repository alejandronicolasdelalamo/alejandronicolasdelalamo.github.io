"use strict";
/*
 * Los precios anteriores de un producto vinculado a una tienda en línea: una línea bajo su precio y, al
 * tocarla, la hoja con sus cambios. Se piden al abrir el detalle, solo se guardan en memoria y, sin conexión
 * o con un error, no se enseña nada
 */

const DIAS_DE_CAMBIO_RECIENTE = 60;
const MAXIMO_DE_CAMBIOS_A_LA_VISTA = 12;

/* "pedidos": { clave: cambios } de esta sesión. "item" y "cambios": los de la línea a la vista */
const preciosAnteriores = { pedidos: new Map(), item: null, cambios: [] };

/* ---------- Cuentas y textos (sin DOM) ---------- */
function estaVinculado(item) {
  for (let i = 0; i < datos.productos.length; i++) {
    const enlaces = datos.productos[i].enlacesExternos;
    if (!datos.productos[i].retirado && enlaces && enlaces[item.cadena] === item.sku) { return true; }
  }
  return false;
}

/* Cada cambio es [día, precio, importe por medida o null, anterior]. Si el precio no cambió, no cuenta */
function cambiosDePrecio(cambios) {
  const reales = [];
  for (let i = 0; i < cambios.length; i++) {
    if (cambios[i][1] !== cambios[i][3]) { reales.push(cambios[i]); }
  }
  return reales;
}

/* "Antes 1,35 € (12 nov)" si el último cambio es reciente; si no, "" */
function textoDePrecioAnterior(cambios) {
  const ultimo = cambios[cambios.length - 1];
  if (!ultimo || ultimo[0] < sumarDias(-DIAS_DE_CAMBIO_RECIENTE)) { return ""; }
  return "Antes " + formatearPrecio(ultimo[3]) + " (" + textoDeDiaCorto(ultimo[0]) + ")";
}

/* "12 nov · 1,35 € · 0,90 €/L"; el precio por medida, corregido como el de hoy */
function textoDeCambioDePrecio(item, cambio) {
  const partes = [textoDeDiaCorto(cambio[0]), formatearPrecio(cambio[1])];
  if (cambio[2] !== null && item.porMedida) {
    partes.push(textoImportePorMedida(porMedidaDePrecio({
      nombre: item.nombre, precio: cambio[1], porMedida: { importe: cambio[2], medida: item.porMedida.medida }
    })));
  }
  return partes.join(" · ");
}

/* ---------- Pedirlos ---------- */
/* La clave lleva la fecha del precio de hoy: con una publicación nueva se vuelven a pedir */
async function pedirCambiosDePrecio(item) {
  const clave = [item.cadena, item.sku, item.capturado].join(" ");
  if (!preciosAnteriores.pedidos.has(clave)) {
    const respuesta = await pedirApi("POST", RUTA_EXTERNO + "/historial", { skus: [[item.cadena, item.sku]] });
    const suyo = respuesta.historial[0];
    preciosAnteriores.pedidos.set(clave, suyo ? cambiosDePrecio(suyo.cambios) : []);
  }
  return preciosAnteriores.pedidos.get(clave);
}

/* ---------- Pantalla ---------- */
async function rellenarPrecioAnterior(zona, item) {
  try {
    const cambios = await pedirCambiosDePrecio(item);
    const texto = textoDePrecioAnterior(cambios);
    /* Entretanto se ha podido abrir otro detalle */
    if (!texto || !zona.isConnected) { return; }
    preciosAnteriores.item = item;
    preciosAnteriores.cambios = cambios;
    zona.appendChild(crearBoton("boton-discreto", "abrirPreciosAnteriores", undefined, texto));
  } catch (error) {
    console.warn("No se han podido pedir los precios anteriores:", error.message);
  }
}

/* El hueco de la línea bajo el precio, o null si no es un precio de lo vinculado */
function crearZonaDePrecioAnterior(item) {
  const sirve = Boolean(item) && item.origen === "opencesta" && estaSincronizado() &&
    esPedidoDeSku(item.cadena, item.sku) && estaVinculado(item);
  if (!sirve) { return null; }
  const zona = crear("div", "precio-anterior");
  rellenarPrecioAnterior(zona, item);
  return zona;
}

/* Los últimos, el más reciente arriba */
function abrirPreciosAnteriores() {
  const cambios = preciosAnteriores.cambios;
  const primero = Math.max(0, cambios.length - MAXIMO_DE_CAMBIOS_A_LA_VISTA);
  const filas = [];
  for (let i = cambios.length - 1; i >= primero; i--) {
    filas.push(crear("li", "", textoDeCambioDePrecio(preciosAnteriores.item, cambios[i])));
  }
  porId("precios-anteriores-producto").textContent = preciosAnteriores.item.nombre;
  porId("precios-anteriores-lista").replaceChildren(...filas);
  porId("precios-anteriores").showModal();
  porId("precios-anteriores-titulo").focus();
}
