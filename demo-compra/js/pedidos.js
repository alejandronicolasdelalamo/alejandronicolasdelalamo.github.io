"use strict";
/* Líneas de la lista: cómo se piden y se suman (sin DOM; lo comparte el servidor) */

/* Lo que pide una orden del intérprete, con la unidad y el supermercado ya decididos */
function pedidoDeOrden(orden, tiendaForzada) {
  const nombre = corregirNombre(orden.nombre);
  const unidad = elegirUnidad(orden, unidadesPermitidas(nombre));
  const producto = obtenerProducto(nombre, unidad);
  return {
    productoId: producto.id, cantidad: orden.cantidad || 1, unidad: unidad,
    tienda: elegirTienda(producto, orden.tienda, tiendaForzada), prioridad: orden.prioridad
  };
}

function lineaPendiente(pendiente) {
  const urgente = pendiente.prioridad === "urgente" ? " · Urgente" : "";
  return productoPorId(pendiente.productoId).nombre + ": " + textoCantidad(pendiente) + " · " + pendiente.tienda + urgente;
}

function pendienteDeProducto(productoId) {
  return datos.pendientes[posicionPor(datos.pendientes, "productoId", productoId)];
}

/* El id sale del contenido: dos móviles que piden lo mismo suman en la misma línea */
function idPendiente(pedido) {
  return "pend:" + pedido.productoId + ":" + pedido.unidad + ":" + pedido.tienda;
}

/* Línea con el mismo producto, unidad y supermercado, aunque ya esté en el carro */
function buscarSumable(pedido) {
  return buscarPorId(datos.pendientes, idPendiente(pedido)) || null;
}

function ordenPrioridad(id) {
  return posicionPor(PRIORIDADES, "id", id);
}

/* Una línea a la que se le suma algo deja de ser la que se apuntó sola */
function sumarAPendiente(pendiente, pedido) {
  pendiente.cantidad = redondear(pendiente.cantidad + pedido.cantidad);
  if (pedido.prioridad && ordenPrioridad(pedido.prioridad) < ordenPrioridad(pendiente.prioridad)) {
    pendiente.prioridad = pedido.prioridad;
  }
  delete pendiente.origen;
}

function anadirPendiente(pedido) {
  recuperarSiRetirado(productoPorId(pedido.productoId));
  const existente = buscarSumable(pedido);
  if (existente) {
    sumarAPendiente(existente, pedido);
    return existente;
  }
  const pendiente = {
    id: idPendiente(pedido), productoId: pedido.productoId, cantidad: pedido.cantidad, unidad: pedido.unidad, tienda: pedido.tienda,
    prioridad: pedido.prioridad || "normal", autor: ui.usuario, enCarro: false
  };
  datos.pendientes.push(pendiente);
  return pendiente;
}

/* Datos para pedir un producto como se suele pedir */
function pedidoDe(producto) {
  const habitual = pedidoHabitual(producto);
  return { productoId: producto.id, cantidad: habitual.cantidad, unidad: habitual.unidad, tienda: elegirTienda(producto, null) };
}
