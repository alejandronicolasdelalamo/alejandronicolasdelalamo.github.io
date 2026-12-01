"use strict";
/* Comparar súper en pantalla: lo que costaría en cada uno, el mejor reparto y por qué no hay precios */

function nombresDeCadenas(cadenas) {
  const nombres = [];
  for (let i = 0; i < cadenas.length; i++) {
    nombres.push(tiendaDeCadena(cadenas[i]));
  }
  return nombres.join(" + ");
}

/* Pide los tres catálogos; null mientras no haya ninguno */
function preciosAlComparar() {
  asegurarCatalogos();
  return preciosDeComparar();
}

function hayCatalogoFallido() {
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    if (catalogos.fallidos[CADENAS_CON_PRECIOS[i]]) { return true; }
  }
  return false;
}

/* Si de alguno todavía no se sabe si llegará */
function faltaPorLlegarAlgunCatalogo() {
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    const cadena = CADENAS_CON_PRECIOS[i];
    if (!catalogos.cargados[cadena] && !catalogos.fallidos[cadena]) { return true; }
  }
  return false;
}

/* Lo que hay que saber de los precios al comparar, o "" */
function textoDeEstadoDeComparar(precios) {
  if (!estaSincronizado()) { return "Los precios se ven al conectar con la familia."; }
  if (precios === null) {
    if (faltaPorLlegarAlgunCatalogo()) { return "Descargando precios…"; }
    return hayCatalogoFallido() ? "Sin conexión. Sin precios." : "Todavía no hay precios publicados.";
  }
  const porCadena = cadenasDePrecios(precios);
  const sin = [];
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    if (!porCadena[CADENAS_CON_PRECIOS[i]]) { sin.push(tiendaDeCadena(CADENAS_CON_PRECIOS[i])); }
  }
  return sin.length > 0 ? "Todavía sin precios de " + sin.join(" ni ") + "." : "";
}

function crearTotalDeUnSuper(solo) {
  const fila = crear("li", "reparto-super");
  const detalle = solo.sinPrecio > 0 ? " · le faltan " + solo.sinPrecio : "";
  fila.append(crearMarcaTienda(tiendaDeCadena(solo.cadena), true),
    crear("span", "reparto-importe", formatearPrecio(solo.total) + detalle));
  return fila;
}

function textoDeAhorro(reparto) {
  if (!reparto.ahorro) { return ""; }
  return "Ahorráis " + formatearPrecio(reparto.ahorro.importe) + " frente a ir solo a " +
    tiendaDeCadena(reparto.ahorro.cadena) + ".";
}

/* "Mejor: Día + Mercadona · 45,30 €" y lo que se ahorra; sin el total si ya se dice más arriba */
function crearMejorReparto(reparto, conTotal) {
  const caja = crear("div", "reparto-mejor");
  const donde = reparto.cadenas.length === 1 ? "todo en " : "";
  caja.appendChild(crear("p", "reparto-titulo",
    "Mejor: " + donde + nombresDeCadenas(reparto.cadenas) + (conTotal ? " · " + formatearPrecio(reparto.total) : "")));
  const ahorro = textoDeAhorro(reparto);
  if (ahorro) { caja.appendChild(crear("p", "reparto-ahorro", ahorro)); }
  if (reparto.sinPrecio > 0) { caja.appendChild(crear("p", "meta", "Sin precio en ningún súper: " + reparto.sinPrecio)); }
  return caja;
}

/* Cuánto sale todo en cada súper y el mejor reparto; nada si no hay nada con precio que comprar */
function crearBloqueDeReparto(reparto, conTotal) {
  if (!reparto || reparto.cadenas.length === 0) { return []; }
  const lista = crear("ul", "reparto-supers");
  lista.setAttribute("aria-label", "Comprando todo en un solo súper");
  for (let i = 0; i < reparto.porSuper.length; i++) {
    lista.appendChild(crearTotalDeUnSuper(reparto.porSuper[i]));
  }
  const detalle = crear("details", "plegable");
  const contenido = crear("div", "plegable-contenido");
  contenido.appendChild(lista);
  detalle.append(crear("summary", "", "Todo en un solo súper"), contenido);
  return [crearMejorReparto(reparto, conTotal !== false), detalle];
}
