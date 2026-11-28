"use strict";
/* Guardado en el móvil (localStorage), migración y validación de lo guardado (sin DOM) */

const CLAVE_DATOS = "listaCompra.datos";
/* Copia de lo que no se pudo leer, para no perderlo sin remedio */
const CLAVE_RESPALDO = "listaCompra.ilegible";

/* El almacenamiento puede faltar, estar bloqueado o lleno: nunca debe romper la app */
function leerGuardado(clave) {
  try {
    return localStorage.getItem(clave);
  } catch (error) {
    return null;
  }
}

/* Devuelve true si se ha podido escribir */
function escribirGuardado(clave, texto) {
  try {
    localStorage.setItem(clave, texto);
    return true;
  } catch (error) {
    return false;
  }
}

function guardarDatos() {
  return escribirGuardado(CLAVE_DATOS, JSON.stringify(datos));
}

function borrarGuardado(clave) {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    /* Sin almacenamiento no hay nada que borrar */
  }
}

/* ---------- Migración ---------- */
/* La versión 1 numeraba con un único contador, así que el texto sigue sin repetirse */
function idTexto(id) {
  return "v1-" + id;
}

function migrarLineas(lineas) {
  for (let i = 0; i < lineas.length; i++) {
    lineas[i].id = idTexto(lineas[i].id);
    lineas[i].productoId = idTexto(lineas[i].productoId);
  }
}

/* Devuelve los productos por su id nuevo */
function migrarProductos(estado) {
  const productos = new Map();
  for (let i = 0; i < estado.productos.length; i++) {
    const producto = estado.productos[i];
    producto.id = idTexto(producto.id);
    producto.cuenta = cuentaPorDefecto(producto.nombre, producto.unidad);
    productos.set(producto.id, producto);
  }
  return productos;
}

function migrarExistencias(estado, productos) {
  for (let i = 0; i < estado.existencias.length; i++) {
    const existencia = estado.existencias[i];
    existencia.productoId = idTexto(existencia.productoId);
    const cuenta = productos.get(existencia.productoId).cuenta;
    existencia.cantidad = cuenta ? cantidadSegunEstado(cuenta, existencia.estado) : null;
    existencia.avisoArmado = !cuenta || existencia.cantidad > cuenta.minimo;
    if (cuenta) { existencia.estado = null; }
  }
}

/* Une las líneas repetidas bajo su id determinista; devuelve el id nuevo de cada id viejo */
function migrarPendientes(estado) {
  const nuevos = new Map();
  const unidos = [];
  for (let i = 0; i < estado.pendientes.length; i++) {
    const pendiente = estado.pendientes[i];
    const viejo = idTexto(pendiente.id);
    pendiente.productoId = idTexto(pendiente.productoId);
    if (pendiente.salidaId !== undefined) { pendiente.salidaId = idTexto(pendiente.salidaId); }
    pendiente.id = idPendiente(pendiente);
    nuevos.set(viejo, pendiente.id);
    const repetido = buscarPorId(unidos, pendiente.id);
    if (repetido) {
      sumarAPendiente(repetido, pendiente);
    } else {
      unidos.push(pendiente);
    }
  }
  estado.pendientes = unidos;
  return nuevos;
}

function migrarSalidas(estado, idsPendientes) {
  for (let i = 0; i < estado.salidas.length; i++) {
    const salida = estado.salidas[i];
    salida.id = idTexto(salida.id);
    salida.inicio = new Date(salida.inicio).toISOString();
    const vistos = [];
    for (let j = 0; j < salida.vistos.length; j++) {
      const nuevo = idsPendientes.get(idTexto(salida.vistos[j]));
      if (nuevo) { vistos.push(nuevo); }
    }
    salida.vistos = vistos;
  }
}

function migrarComprasPlantillasYAjustes(estado) {
  for (let i = 0; i < estado.compras.length; i++) {
    const compra = estado.compras[i];
    compra.id = idTexto(compra.id);
    compra.fecha = new Date(compra.fecha).toISOString();
    migrarLineas(compra.lineas);
  }
  for (let i = 0; i < estado.plantillas.length; i++) {
    estado.plantillas[i].id = idTexto(estado.plantillas[i].id);
    migrarLineas(estado.plantillas[i].lineas);
  }
  const corregidos = [];
  for (let i = 0; i < estado.corregidos.length; i++) {
    corregidos.push(crearCorreccion(idTexto(estado.corregidos[i])));
  }
  estado.corregidos = corregidos;
}

/* De ids numéricos, fechas Date y estados a mano a la versión 2 */
function migrarDesdeVersion1(guardado) {
  const estado = structuredClone(guardado);
  migrarExistencias(estado, migrarProductos(estado));
  migrarSalidas(estado, migrarPendientes(estado));
  migrarComprasPlantillasYAjustes(estado);
  estado.version = VERSION_DATOS;
  return estado;
}

/* Devuelve los datos en la versión actual, o null si la versión no se conoce */
function migrar(guardado) {
  if (guardado.version === VERSION_DATOS) { return guardado; }
  return guardado.version === undefined || guardado.version === 1 ? migrarDesdeVersion1(guardado) : null;
}

/* ---------- Validación ---------- */
function esTexto(valor) {
  return typeof valor === "string" && valor !== "";
}

function esObjeto(valor) {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function todosCumplen(lista, comprobacion, contexto) {
  if (!Array.isArray(lista)) { return false; }
  for (let i = 0; i < lista.length; i++) {
    if (!esObjeto(lista[i]) || !comprobacion(lista[i], contexto)) { return false; }
  }
  return true;
}

function cuentaValida(cuenta) {
  if (cuenta === null) { return true; }
  return esObjeto(cuenta) && Object.hasOwn(UNIDADES, cuenta.unidad) && Number.isFinite(cuenta.porCompra) &&
    Number.isFinite(cuenta.minimo) && (cuenta.reponer === null || Number.isFinite(cuenta.reponer));
}

/* Lo que nunca se ha guardado en Casa todavía no tiene sitio */
function sitioValido(ubicacion) {
  return ubicacion === null || posicionPor(UBICACIONES, "id", ubicacion) >= 0;
}

function productoValido(producto) {
  const fotoPropia = producto.imagen === null || String(producto.imagen).startsWith("data:image/");
  return esTexto(producto.id) && esTexto(producto.nombre) && esTexto(producto.seccion) &&
    Object.hasOwn(UNIDADES, producto.unidad) && Array.isArray(producto.codigos) && esObjeto(producto.precios) &&
    fotoPropia && sitioValido(producto.ubicacion) && cuentaValida(producto.cuenta);
}

function existenciaValida(existencia, productos) {
  const producto = productos.get(existencia.productoId);
  if (!producto) { return false; }
  const fecha = existencia.caduca === null || /^\d{4}-\d{2}-\d{2}$/.test(existencia.caduca);
  const nivel = producto.cuenta ? Number.isFinite(existencia.cantidad) :
    posicionPor(ESTADOS_CASA, "id", existencia.estado) >= 0;
  return fecha && nivel;
}

function lineaValida(linea, productos) {
  return esTexto(linea.id) && productos.has(linea.productoId) && Number.isFinite(linea.cantidad) &&
    Object.hasOwn(UNIDADES, linea.unidad);
}

function pendienteValido(pendiente, productos) {
  return lineaValida(pendiente, productos) && TIENDAS.includes(pendiente.tienda) &&
    posicionPor(PRIORIDADES, "id", pendiente.prioridad) >= 0;
}

function compraValida(compra, productos) {
  return esTexto(compra.id) && TIENDAS.includes(compra.tienda) && !Number.isNaN(Date.parse(compra.fecha)) &&
    (compra.ticket === null || Number.isFinite(compra.ticket)) && todosCumplen(compra.lineas, lineaValida, productos);
}

function salidaValida(salida) {
  return esTexto(salida.id) && TIENDAS.includes(salida.tienda) && esTexto(salida.quien) &&
    esObjeto(salida.respuestas) && Array.isArray(salida.vistos);
}

function plantillaValida(plantilla, productos) {
  return esTexto(plantilla.id) && esTexto(plantilla.nombre) && Array.isArray(plantilla.pasos) &&
    todosCumplen(plantilla.lineas, lineaValida, productos);
}

function tiendaValida(tienda) {
  return Array.isArray(tienda.ordenSecciones);
}

/* Están todos los supermercados, una vez cada uno */
function tiendasCompletas(tiendas) {
  if (!todosCumplen(tiendas, tiendaValida) || tiendas.length !== TIENDAS.length) { return false; }
  for (let i = 0; i < TIENDAS.length; i++) {
    if (posicionPor(tiendas, "nombre", TIENDAS[i]) < 0) { return false; }
  }
  return true;
}

function correccionValida(correccion, productos) {
  return esTexto(correccion.id) && productos.has(correccion.productoId);
}

function datosValidos(estado) {
  if (!todosCumplen(estado.productos, productoValido)) { return false; }
  const productos = indicePorClave(estado.productos, "id");
  return todosCumplen(estado.existencias, existenciaValida, productos) &&
    todosCumplen(estado.pendientes, pendienteValido, productos) &&
    todosCumplen(estado.compras, compraValida, productos) &&
    todosCumplen(estado.salidas, salidaValida) &&
    todosCumplen(estado.plantillas, plantillaValida, productos) &&
    todosCumplen(estado.corregidos, correccionValida, productos) &&
    tiendasCompletas(estado.tiendas);
}

/* ---------- Carga ---------- */
/* Devuelve los datos listos para usar o null si el texto no sirve */
function interpretarGuardado(texto) {
  try {
    const estado = migrar(JSON.parse(texto));
    return estado && datosValidos(estado) ? estado : null;
  } catch (error) {
    return null;
  }
}

/* Devuelve true si había datos guardados y se han recuperado */
function cargarDatos() {
  const texto = leerGuardado(CLAVE_DATOS);
  if (texto === null) { return false; }
  const estado = interpretarGuardado(texto);
  if (!estado) {
    escribirGuardado(CLAVE_RESPALDO, texto);
    return false;
  }
  Object.assign(datos, estado);
  return true;
}

/* Al abrir la app: lo guardado o, la primera vez, los datos de ejemplo (solo en la demostración) */
function iniciarDatos() {
  cargarConexion();
  actualizarHoy();
  if (cargarDatos()) {
    /* Las marcas "Sin enviar" eran de una cobertura simulada que ya no está activa */
    quitarMarcasSinEnviar();
  } else {
    /* Sin la copia local hay que volver a pedirlo todo */
    sincro.iniciado = false;
    if (esDemo()) {
      cargarEjemplos();
    } else {
      Object.assign(datos, datosVacios());
    }
  }
  fijarBase();
  anotarGuardado(guardarDatos());
}
