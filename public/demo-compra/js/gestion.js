"use strict";
/* Eliminar (de la lista, de casa o del todo) y corregir el nombre o la unidad de un producto */

const MAXIMO_ALIAS = 20;

/* ---------- Modelo (sin DOM) ---------- */
function quitarPendientesDe(productoId) {
  for (let i = datos.pendientes.length - 1; i >= 0; i--) {
    if (datos.pendientes[i].productoId === productoId) { datos.pendientes.splice(i, 1); }
  }
}

function quitarExistenciaDe(productoId) {
  const posicion = posicionPor(datos.existencias, "productoId", productoId);
  if (posicion >= 0) { datos.existencias.splice(posicion, 1); }
}

/*
 * Desaparece del mueble sin quedar como acabado. Sin existencia no hay reposición, y se retira
 * lo que se hubiera apuntado solo. Si se vuelve a comprar, se guarda otra vez.
 * Devuelve cuántas líneas han salido de la lista.
 */
function quitarDeCasa(producto) {
  quitarExistenciaDe(producto.id);
  let retiradas = 0;
  while (retirarLineaAutomatica(producto)) {
    retiradas++;
  }
  return retiradas;
}

/*
 * Borrar del todo. El producto no se elimina de los datos porque las compras pasadas apuntan a él:
 * queda marcado como retirado (su lápida) y deja de verse y de reconocerse.
 */
function retirarProducto(producto) {
  quitarPendientesDe(producto.id);
  quitarExistenciaDe(producto.id);
  const correccion = posicionPor(datos.corregidos, "productoId", producto.id);
  if (correccion >= 0) { datos.corregidos.splice(correccion, 1); }
  producto.favorito = false;
  producto.vigilado = false;
  producto.retirado = true;
}

/*
 * Recuerda un nombre mal apuntado para reconocerlo la próxima vez. Las palabras que existen
 * (pan, pera…) no se guardan: cambiar "Pan" por "Pan integral" no es corregir un error.
 */
function aprenderAlias(producto, nombre) {
  if (!tienePalabraDesconocida(nombre)) { return; }
  const anteriores = producto.alias || [];
  if (posicionDeAlias(anteriores, nombre) >= 0) { return; }
  producto.alias = anteriores.concat(nombre).slice(-MAXIMO_ALIAS);
}

function olvidarAlias(producto, nombre) {
  const posicion = posicionDeAlias(producto.alias || [], nombre);
  if (posicion < 0) { return; }
  producto.alias = producto.alias.slice();
  producto.alias.splice(posicion, 1);
}

/* Pasa la existencia al producto bueno, salvo que ya tenga la suya */
function pasarExistencia(origen, destino) {
  const existencia = existenciaDe(origen.id);
  if (!existencia || existenciaDe(destino.id)) { return; }
  const nivel = estadoDe(existencia);
  const nueva = asegurarExistencia(destino, ubicacionPrevista(origen));
  fijarEstado(nueva, nivel);
  if (destino.cuenta && origen.cuenta) {
    nueva.cantidad = existencia.cantidad;
    nueva.avisoArmado = existencia.avisoArmado;
  }
  ponerCaducidad(nueva, existencia.caduca, existencia.estimada);
}

function pasarPendientes(origen, destino) {
  const lineas = filtrarPor(datos.pendientes, "productoId", origen.id);
  for (let i = 0; i < lineas.length; i++) {
    lineas[i].productoId = destino.id;
    recolocarPendiente(lineas[i]);
  }
}

/* En cada cadena manda el enlace que ya tuviera el producto que queda */
function pasarEnlacesExternos(origen, destino) {
  if (!origen.enlacesExternos) { return; }
  destino.enlacesExternos = Object.assign({}, origen.enlacesExternos, destino.enlacesExternos);
}

/* Lo oculto o preferido de un producto va con él, salvo que el que queda ya tenga lo suyo */
function pasarIntereses(origen, destino) {
  const anterior = interesDe("producto", origen.id);
  if (!anterior) { return; }
  quitarPorId(datos.intereses, anterior.id);
  if (!interesDe("producto", destino.id)) {
    datos.intereses.push(Object.assign({}, anterior, { id: idDeInteres("producto", destino.id), clave: destino.id }));
  }
}

/* El nombre corregido es el de otro producto: todo pasa a él y el mal apuntado se retira */
function juntarProductos(origen, destino) {
  pasarPendientes(origen, destino);
  pasarExistencia(origen, destino);
  pasarPrecios(origen, destino);
  pasarEnlacesExternos(origen, destino);
  pasarIntereses(origen, destino);
  const nombres = [origen.nombre].concat(origen.alias || []);
  for (let i = 0; i < nombres.length; i++) {
    aprenderAlias(destino, nombres[i]);
  }
  retirarProducto(origen);
}

/* Devuelve el producto que queda con ese nombre: el mismo o aquel con el que se ha juntado */
function renombrarProducto(producto, nombre) {
  const otro = productoPorNombre(nombre);
  if (otro && otro !== producto) {
    juntarProductos(producto, otro);
    return otro;
  }
  const anterior = producto.nombre;
  producto.nombre = nombre;
  olvidarAlias(producto, nombre);
  if (sinPlural(anterior) !== sinPlural(nombre)) { aprenderAlias(producto, anterior); }
  if (producto.seccion === SIN_CLASIFICAR) { producto.seccion = buscarEnDiccionario(nombre).seccion; }
  return producto;
}

/* Cambia la unidad habitual, la de la cuenta de casa y la de las líneas pedidas con la anterior */
function cambiarUnidadDeProducto(producto, unidad) {
  const anterior = producto.unidad;
  producto.unidad = unidad;
  producto.unidadCorregida = true;
  if (producto.cuenta && !UNIDADES_FRACCIONABLES.includes(unidad)) {
    producto.cuenta = Object.assign({}, producto.cuenta, { unidad: unidad });
  }
  const lineas = filtrarPor(datos.pendientes, "productoId", producto.id);
  for (let i = 0; i < lineas.length; i++) {
    if (lineas[i].unidad !== anterior) { continue; }
    lineas[i].unidad = unidad;
    recolocarPendiente(lineas[i]);
  }
}

/* ---------- Pantalla ---------- */
/*
 * Lo que se desliza de una fila. "Borrar" va a continuación, fuera de la vista: aparece al deslizar y
 * también al llegar a él con el teclado o el lector de pantalla
 */
function crearFrenteDeslizable(pendiente, piezas) {
  const frente = crear("div", "deslizable-frente");
  const borrar = crearBoton("borrar-deslizando", "quitarDeLista", pendiente.id, "Borrar");
  borrar.setAttribute("aria-label", "Borrar " + productoPorId(pendiente.productoId).nombre + " de la lista");
  frente.append(...piezas, borrar);
  return frente;
}

function quitarDeLista(valor) {
  const pendiente = buscarPorId(datos.pendientes, valor);
  if (!pendiente) { return; }
  const copia = iniciarCambio();
  const linea = lineaPendiente(pendiente);
  quitarPorId(datos.pendientes, valor);
  terminarCambio();
  mostrarAviso("Quitado de la lista", [linea], copia);
}

function cerrarDialogos(ids) {
  for (let i = 0; i < ids.length; i++) {
    if (porId(ids[i]).open) { cerrarHoja(ids[i]); }
  }
}

function eliminarDeCasa(productoId) {
  const producto = productoPorId(productoId);
  if (!existenciaDe(productoId)) { return; }
  cerrarDialogos(["hoja", "casa-producto"]);
  const copia = iniciarCambio();
  const retiradas = quitarDeCasa(producto);
  terminarCambio();
  const lineas = [producto.nombre];
  if (retiradas > 0) { lineas.push("También sale de la lista, donde se había apuntado sola"); }
  mostrarAviso("Eliminado de casa", lineas, copia);
}

function quitarDesdeFicha() {
  const pendienteId = ui.hoja.pendienteId;
  cerrarHoja("hoja");
  quitarDeLista(pendienteId);
}

function eliminarDeCasaDesdeFicha() {
  eliminarDeCasa(ui.hoja.productoId);
}

function pedirBorrarProducto() {
  const producto = productoPorId(ui.hoja.productoId);
  porId("borrar-producto-titulo").textContent = "¿Borrar «" + producto.nombre + "» del todo?";
  porId("borrar-producto").showModal();
}

function borrarProducto() {
  const producto = productoPorId(ui.hoja.productoId);
  cerrarDialogos(["borrar-producto", "hoja"]);
  const copia = iniciarCambio();
  retirarProducto(producto);
  terminarCambio();
  mostrarAviso("Producto borrado del todo", [producto.nombre, "Las compras pasadas se conservan."], copia);
}
