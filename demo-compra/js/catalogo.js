"use strict";
/* Catálogo de productos y existencias de casa (sin DOM; lo comparte el servidor) */

/* Texto aleatorio para que dos móviles no repitan identificadores */
function nuevoId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let id = "i";
  for (let i = 0; i < bytes.length; i++) {
    id += bytes[i].toString(16).padStart(2, "0");
  }
  return id;
}

function productoPorId(id) {
  return buscarPorId(datos.productos, id);
}

function posicionDeAlias(alias, nombre) {
  const buscado = sinPlural(nombre);
  for (let i = 0; i < alias.length; i++) {
    if (sinPlural(alias[i]) === buscado) { return i; }
  }
  return -1;
}

/* Manda el nombre y, si nadie se llama así, lo aprendido al corregir. Lo borrado no cuenta */
function productoPorNombre(nombre) {
  const buscado = sinPlural(nombre);
  let porAlias = null;
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    if (sinPlural(producto.nombre) === buscado) { return producto; }
    if (!porAlias && posicionDeAlias(producto.alias || [], nombre) >= 0) { porAlias = producto; }
  }
  return porAlias;
}

function productoPorCodigo(codigo) {
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado && datos.productos[i].codigos.includes(codigo)) { return datos.productos[i]; }
  }
  return null;
}

function crearProducto(nombre, seccion, unidad) {
  const producto = {
    id: nuevoId(), nombre: nombre, seccion: seccion, unidad: unidad, ubicacion: null, imagen: null,
    codigos: [], favorito: false, vigilado: false, seguirEnCasa: true, precios: {}, tiendaHabitual: null,
    cuenta: cuentaPorDefecto(nombre, unidad)
  };
  datos.productos.push(producto);
  return producto;
}

/* Devuelve el producto del catálogo o lo crea clasificándolo con el diccionario */
function obtenerProducto(nombre, unidad) {
  const existente = productoPorNombre(nombre);
  if (existente) { return existente; }
  const dato = buscarEnDiccionario(nombre);
  return crearProducto(nombre, dato.seccion, unidad || dato.unidades[0]);
}

function unidadesPermitidas(nombre) {
  const producto = productoPorNombre(nombre);
  const unidades = buscarEnDiccionario(nombre).unidades.slice();
  if (!producto) { return unidades; }
  const posicion = unidades.indexOf(producto.unidad);
  if (posicion >= 0 && !producto.unidadCorregida) { return unidades; }
  /* La unidad corregida a mano pasa a ser la de por defecto */
  if (posicion >= 0) { unidades.splice(posicion, 1); }
  unidades.unshift(producto.unidad);
  return unidades;
}

/* Hay un precio por producto y súper: el id es siempre el mismo en todos los móviles */
function idPrecio(productoId, tienda) {
  return "precio:" + productoId + ":" + tienda;
}

/*
 * Lo que costaría la línea según el último precio visto en ese súper; null si no se conoce para esa unidad.
 * "producto.precios" es de versiones anteriores: ya no se escribe y solo sirve de reserva.
 */
function precioLinea(linea, tienda) {
  const producto = productoPorId(linea.productoId);
  const visto = datos.precios[posicionPor(datos.precios, "id", idPrecio(producto.id, tienda))];
  if (visto && visto.unidad === linea.unidad) { return visto.precio * linea.cantidad; }
  if (producto.unidad !== linea.unidad || producto.precios[tienda] === undefined) { return null; }
  return producto.precios[tienda] * linea.cantidad;
}

/* Última línea comprada de un producto */
function ultimaLineaComprada(productoId) {
  for (let i = 0; i < datos.compras.length; i++) {
    const posicion = posicionPor(datos.compras[i].lineas, "productoId", productoId);
    if (posicion >= 0) { return datos.compras[i].lineas[posicion]; }
  }
  return null;
}

/* Cantidad y unidad con las que se suele pedir */
function pedidoHabitual(producto) {
  let anterior = ultimaLineaComprada(producto.id);
  /* Tras corregir la unidad, lo comprado con la antigua ya no sirve de modelo */
  if (anterior && producto.unidadCorregida && anterior.unidad !== producto.unidad) { anterior = null; }
  return anterior ? { cantidad: anterior.cantidad, unidad: anterior.unidad } : { cantidad: 1, unidad: producto.unidad };
}

/* La tienda forzada (la de un encargo) manda sobre todo lo demás */
function elegirTienda(producto, tiendaDicha, tiendaForzada) {
  const porFiltro = ui.filtro === TODOS ? TIENDA_INICIAL : ui.filtro;
  return tiendaForzada || tiendaDicha || producto.tiendaHabitual || porFiltro;
}

/* Recuerda que el usuario ha corregido un producto */
function crearCorreccion(productoId) {
  return { id: "corregido:" + productoId, productoId: productoId };
}

function existenciaDe(productoId) {
  return datos.existencias[posicionPor(datos.existencias, "productoId", productoId)];
}

function ubicacionPrevista(producto) {
  return producto.ubicacion || buscarSeccion(producto.seccion).ubicacion;
}

/* Quien vuelve a usar un producto borrado del todo le quita la marca. El null llega al servidor */
function recuperarSiRetirado(producto) {
  if (producto.retirado) { producto.retirado = null; }
}

/* Recuerda dónde se guarda y devuelve su existencia, vacía si es nueva */
function asegurarExistencia(producto, ubicacion) {
  recuperarSiRetirado(producto);
  producto.seguirEnCasa = true;
  producto.ubicacion = ubicacion;
  let existencia = existenciaDe(producto.id);
  if (!existencia) {
    existencia = crearExistencia(producto);
    datos.existencias.push(existencia);
  }
  return existencia;
}

/* Guarda el producto como "Hay" */
function guardarEnCasa(producto, ubicacion) {
  const existencia = asegurarExistencia(producto, ubicacion);
  if (estadoDe(existencia) === "hay") { return; }
  if (producto.cuenta) {
    ponerCantidad(existencia, cantidadSegunEstado(producto.cuenta, "hay"));
  } else {
    ponerEstado(existencia, "hay");
  }
}

function moverEnCasa(producto, ubicacion) {
  producto.ubicacion = ubicacion;
}

function dejarDeSeguir(producto) {
  producto.seguirEnCasa = false;
  const posicion = posicionPor(datos.existencias, "productoId", producto.id);
  if (posicion >= 0) { datos.existencias.splice(posicion, 1); }
}

/* Todos los supermercados con las secciones en su orden inicial */
function tiendasPorDefecto() {
  const tiendas = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    const orden = [];
    for (let j = 0; j < SECCIONES.length; j++) {
      orden.push(SECCIONES[j].id);
    }
    tiendas.push({ nombre: TIENDAS[i], ordenSecciones: orden });
  }
  return tiendas;
}

/* Las secciones añadidas a la app después de guardar el orden van al final: sin ellas, sus productos no salen */
function completarSecciones(tienda) {
  const orden = tienda.ordenSecciones.slice();
  for (let i = 0; i < SECCIONES.length; i++) {
    if (!orden.includes(SECCIONES[i].id)) { orden.push(SECCIONES[i].id); }
  }
  tienda.ordenSecciones = orden;
}

/* Datos sin nada apuntado todavía */
function datosVacios() {
  return {
    version: VERSION_DATOS, productos: [], existencias: [], pendientes: [], compras: [], salidas: [],
    corregidos: [], plantillas: [], precios: [], ofertas: [], intereses: [], tarjetas: [], presupuesto: [], recetasFavoritas: [],
    platos: [], ajustesRecetas: [], recetasPropias: [],
    tiendas: tiendasPorDefecto()
  };
}
