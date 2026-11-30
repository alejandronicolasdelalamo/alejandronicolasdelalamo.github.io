"use strict";
/* Precios en pantalla: cómo se escriben, los "Precios vistos" de la ficha y la hoja "Apuntar precio" */

const SEPARADOR_DE_CODIGO = "|";
const ERROR_DE_CONTENIDO = "No entiendo el contenido. Escríbelo como 6x1 l, 500 g o 12 ud.";

/* "1,35 € / paquete" */
function textoPrecioDeVenta(valor, unidad) {
  return formatearPrecio(valor) + " / " + nombreUnidad(unidad, 1);
}

/* El precio por kilo, litro o unidad si se sabe; si no, el de la unidad de venta */
function textoPrecioComparable(valor, unidad, contenido) {
  if (contenido) { return textoPorMedida(valor, contenido); }
  return unidad === null ? formatearPrecio(valor) : textoPrecioDeVenta(valor, unidad);
}

function detalleDePrecio(precio) {
  const partes = ["visto el " + diaYMesDe(precio.fecha)];
  const contenido = contenidoDePrecio(precio.unidad, precio.contenido);
  if (contenido && !vendidoPorMedida(precio.unidad)) { partes.push(textoPorMedida(precio.precio, contenido)); }
  if (precio.promocion) { partes.push("en oferta"); }
  if (esAntiguo(precio.fecha)) { partes.push("antiguo"); }
  if (precio.formato) { partes.push(precio.formato); }
  if (precio.localidad) { partes.push(precio.localidad); }
  return partes.join(" · ");
}

/* ---------- Ficha de producto ---------- */
function crearPrecioVisto(precio) {
  const fila = crear("li", esAntiguo(precio.fecha) ? "precio-antiguo" : "");
  const info = crear("div", "info");
  info.append(
    crear("span", "nombre", textoPrecioDeVenta(precio.precio, precio.unidad)),
    crear("span", "meta", detalleDePrecio(precio))
  );
  fila.append(crearMarcaTienda(precio.tienda, true), info);
  return fila;
}

function pintarPreciosDeHoja() {
  const precios = preciosDeProducto(ui.hoja.productoId);
  const lista = porId("hoja-precios");
  lista.replaceChildren();
  for (let i = 0; i < precios.length; i++) {
    lista.appendChild(crearPrecioVisto(precios[i]));
  }
  lista.hidden = precios.length === 0;
  porId("hoja-sin-precios").hidden = precios.length > 0;
}

/* ---------- Hoja "Apuntar precio" ---------- */
function opcionesDeTienda() {
  const opciones = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    opciones.push({ id: TIENDAS[i], nombre: TIENDAS[i] });
  }
  return opciones;
}

function pintarContenidoDePrecio() {
  porId("precio-zona-contenido").hidden = vendidoPorMedida(porId("precio-unidad").value);
}

/* Lo que ya se sabe de ese súper se propone, para escribir menos */
function proponerDatosDeTienda() {
  const tienda = porId("precio-tienda").value;
  const producto = productoPorId(ui.precio.productoId);
  const sabido = buscarPorId(datos.precios, idPrecio(producto.id, tienda));
  porId("precio-unidad").value = sabido ? sabido.unidad : producto.unidad;
  porId("precio-contenido").value = textoContenido(sabido ? sabido.contenido : null);
  porId("precio-localidad").value = ultimaLocalidad(tienda);
  pintarContenidoDePrecio();
}

function tiendaPropuesta(producto) {
  return producto.tiendaHabitual || (ui.filtro === TODOS ? TIENDA_INICIAL : ui.filtro);
}

function abrirHojaDePrecio(productoId, origen, ean) {
  const producto = productoPorId(productoId);
  ui.precio = { productoId: productoId, origen: origen, ean: ean };
  porId("precio-producto").textContent = producto.nombre;
  crearOpciones(porId("precio-tienda"), opcionesDeTienda(), tiendaPropuesta(producto));
  crearOpciones(porId("precio-unidad"), opcionesDeUnidad(), producto.unidad);
  proponerDatosDeTienda();
  porId("precio-valor").value = "";
  porId("precio-oferta").checked = false;
  porId("precio-fecha").value = textoDeFecha(HOY);
  porId("precio-fecha").max = textoDeFecha(HOY);
  porId("precio-error").hidden = true;
  porId("apuntar-precio").showModal();
}

function apuntarPrecioDeFicha() {
  abrirHojaDePrecio(ui.hoja.productoId, ORIGEN_MANO, null);
}

function apuntarPrecioDeConfirmar() {
  const producto = productoPorCodigo(ui.confirmar.codigo);
  if (producto) { abrirHojaDePrecio(producto.id, ORIGEN_ESCANER, ui.confirmar.codigo); }
}

/* Botón con el producto y el código recién escaneados */
function crearBotonPrecioEscaneado(clase, productoId, codigo) {
  const valor = productoId + SEPARADOR_DE_CODIGO + codigo;
  return crearBoton(clase, "apuntarPrecioEscaneado", valor, "Apuntar precio");
}

function apuntarPrecioEscaneado(valor) {
  const partes = valor.split(SEPARADOR_DE_CODIGO);
  if (porId("escaner").open) { cerrarHoja("escaner"); }
  abrirHojaDePrecio(partes[0], ORIGEN_ESCANER, partes[1]);
}

function leerHojaDePrecio() {
  const unidad = porId("precio-unidad").value;
  const escrito = vendidoPorMedida(unidad) ? "" : porId("precio-contenido").value.trim();
  return {
    productoId: ui.precio.productoId, tienda: porId("precio-tienda").value,
    precio: leerImporte(porId("precio-valor").value), unidad: unidad, fecha: porId("precio-fecha").value,
    origen: ui.precio.origen, ean: ui.precio.ean, localidad: porId("precio-localidad").value,
    contenido: leerContenido(escrito), contenidoEscrito: escrito, promocion: porId("precio-oferta").checked
  };
}

/* Por qué no se puede apuntar, o null si se puede */
function errorDePrecio(visto) {
  if (!precioEnRango(visto.precio)) { return "Escribe el precio, como 1,35."; }
  if (visto.contenidoEscrito && !visto.contenido) { return ERROR_DE_CONTENIDO; }
  if (!visto.fecha || visto.fecha > textoDeFecha(HOY)) { return "La fecha no puede ser posterior a hoy."; }
  const sabido = buscarPorId(datos.precios, idPrecio(visto.productoId, visto.tienda));
  return sabido && sabido.fecha > visto.fecha ?
    "Ya hay un precio más reciente de ese súper, del " + diaYMesDe(sabido.fecha) + "." : null;
}

function enviarPrecio(evento) {
  evento.preventDefault();
  const visto = leerHojaDePrecio();
  const error = errorDePrecio(visto);
  porId("precio-error").hidden = error === null;
  porId("precio-error").textContent = error || "";
  if (error) { return; }
  cerrarHoja("apuntar-precio");
  const copia = iniciarCambio();
  anotarPrecio(visto);
  terminarCambio();
  if (porId("hoja").open) { pintarPreciosDeHoja(); }
  const linea = productoPorId(visto.productoId).nombre + " · " + visto.tienda + " · " +
    textoPrecioDeVenta(redondearCentimos(visto.precio), visto.unidad);
  mostrarAviso("Precio apuntado", [linea], copia);
}
