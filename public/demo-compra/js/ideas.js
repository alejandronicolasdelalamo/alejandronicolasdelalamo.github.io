"use strict";
/* La hoja de Habituales (la estrella de la Lista) y las plantillas guardadas. Por dentro se sigue llamando "ideas" */

/* Con una plantilla abierta, el botón de abajo añade lo marcado */
function renderizarBotonIdeas() {
  const elegidos = ui.plantillaAbierta ? pedidosElegidos().length : 0;
  porId("zona-ideas").hidden = elegidos === 0;
  porId("boton-ideas").textContent = textoBotonIdeas(elegidos);
}

function textoBotonIdeas(elegidos) {
  return "Añadir " + elegidos + " a la lista";
}

/* ---------- Ideas ---------- */
function productosFavoritos(buscado) {
  const resultado = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    /* Al buscar se ve todo el catálogo para poder marcar favoritos nuevos */
    if (buscado ? contieneTexto(producto.nombre, buscado) : producto.favorito) { resultado.push(producto); }
  }
  return resultado.sort(compararNombre);
}

/* Productos presentes en dos o más compras del historial, de más a menos veces; se calcula cada vez */
function productosCompradosVariasVeces() {
  const frecuentes = [];
  for (let i = 0; i < datos.productos.length; i++) {
    if (datos.productos[i].retirado) { continue; }
    const veces = diasDeCompra(datos.productos[i].id).length;
    if (veces > 1) { frecuentes.push({ producto: datos.productos[i], veces: veces }); }
  }
  return frecuentes.sort(compararVeces);
}

function productosFrecuentes() {
  return productosCompradosVariasVeces().slice(0, MAXIMO_FRECUENTES);
}

function compararVeces(primero, segundo) {
  return segundo.veces - primero.veces || compararNombre(primero.producto, segundo.producto);
}

/* Las líneas de productos borrados no se ofrecen */
function lineasVigentes(plantilla) {
  const lineas = [];
  for (let i = 0; i < plantilla.lineas.length; i++) {
    if (!productoPorId(plantilla.lineas[i].productoId).retirado) { lineas.push(plantilla.lineas[i]); }
  }
  return lineas;
}

/* Lo marcado en la plantilla abierta */
function pedidosElegidos() {
  const elegidos = [];
  const lineas = lineasVigentes(buscarPorId(datos.plantillas, ui.plantillaAbierta));
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    if (estaMarcada(linea.productoId)) {
      const tienda = elegirTienda(productoPorId(linea.productoId), null);
      elegidos.push({ productoId: linea.productoId, cantidad: linea.cantidad, unidad: linea.unidad, tienda: tienda });
    }
  }
  return elegidos;
}

function tenemosEnCasa(productoId) {
  const existencia = existenciaDe(productoId);
  return Boolean(existencia) && estadoDe(existencia) === "hay";
}

/* Por defecto se marca lo que no está en "Hay"; el usuario puede cambiarlo */
function estaMarcada(productoId) {
  const elegida = ui.marcas[productoId];
  return elegida === undefined ? !tenemosEnCasa(productoId) : elegida;
}

/* Casilla con su texto a la vista: marcarla todavía no añade nada */
function crearCasillaDeLista(accion, producto, marcada) {
  const casilla = crearCasilla(accion, producto.id, marcada, "Añadir a la lista: " + producto.nombre);
  casilla.classList.add("casilla-texto");
  casilla.appendChild(crear("span", "", "Añadir a la lista"));
  return casilla;
}

/* El nombre abre la ficha y debajo va la casilla */
function crearFilaElegible(producto, descripcion, casilla) {
  const fila = crear("li", "fila-compacta fila-elegible");
  const cuerpo = crear("div", "fila-compacta-cuerpo");
  cuerpo.appendChild(crearBotonFicha(producto, descripcion));
  fila.appendChild(cuerpo);
  fila.appendChild(casilla);
  return fila;
}

function crearEstrella(producto) {
  const estrella = crearBoton("boton boton-borde boton-icono estrella", "alternarFavorito", producto.id);
  estrella.setAttribute("aria-pressed", String(producto.favorito));
  estrella.setAttribute("aria-label", "Favorito: " + producto.nombre);
  estrella.appendChild(crearIcono(ICONO_ESTRELLA, 24));
  return estrella;
}

/* La fila entera añade el producto de un toque; al lado, su estrella */
function crearFilaIdea(producto, nota) {
  const anadir = crearBoton("fila-compacta-cuerpo habitual-anadir", "anadirHabitual", producto.id);
  let descripcion = textoCantidad(pedidoHabitual(producto)) + (nota ? " · " + nota : "");
  if (pendienteDeProducto(producto.id)) { descripcion += " · ya está en la lista"; }
  anadir.setAttribute("aria-label", "Añadir a la lista: " + producto.nombre + ", " + descripcion);
  const textos = crear("span", "habitual-textos");
  textos.append(crear("span", "fila-compacta-nombre", producto.nombre), crear("span", "fila-compacta-meta", descripcion));
  anadir.append(textos, crearIcono(ICONO_MAS, 22));
  const fila = crear("li", "fila-compacta habitual-fila");
  fila.append(anadir, crearEstrella(producto));
  return fila;
}

function pintarFavoritos(contenedor) {
  const buscado = porId("buscar-favoritos").value.trim();
  const productos = productosFavoritos(buscado);
  const lista = crear("ul", "filas");
  for (let i = 0; i < productos.length; i++) {
    lista.appendChild(crearFilaIdea(productos[i], ""));
  }
  if (productos.length > 0) {
    contenedor.appendChild(lista);
  } else if (buscado) {
    contenedor.appendChild(crear("p", "vacio", "No hay ningún producto con ese nombre."));
  } else {
    contenedor.appendChild(crearEstadoVacio(ICONO_ESTRELLA, "Todavía no hay favoritos",
      "Busca un producto arriba y márcalo con la estrella.", null));
  }
}

function pintarFrecuentes(contenedor) {
  const frecuentes = productosFrecuentes();
  if (frecuentes.length === 0) {
    contenedor.appendChild(crearEstadoVacio(ICONO_ESTRELLA, "Todavía no hay frecuentes",
      "Aquí saldrá lo que compréis dos veces o más.", null));
    return;
  }
  const lista = crear("ul", "filas");
  for (let i = 0; i < frecuentes.length; i++) {
    lista.appendChild(crearFilaIdea(frecuentes[i].producto, "comprado " + frecuentes[i].veces + " veces"));
  }
  contenedor.append(crear("p", "nota", "Calculado con vuestro historial de compras."), lista);
}

function crearBotonDePlantilla(plantilla, accion) {
  const boton = crearBoton("boton boton-borde boton-ancho plantilla", accion, plantilla.id);
  boton.append(crear("span", "", plantilla.nombre), crear("span", "meta", textoProductos(lineasVigentes(plantilla).length)));
  return boton;
}

function pintarPlantillas(contenedor) {
  const plantillas = filtrarPor(datos.plantillas, "tipo", ui.pastilla);
  for (let i = 0; i < plantillas.length; i++) {
    contenedor.appendChild(crearBotonDePlantilla(plantillas[i], "abrirPlantilla"));
  }
}

function crearFilaPlantilla(linea) {
  const producto = productoPorId(linea.productoId);
  const casilla = crearCasillaDeLista("marcarLinea", producto, estaMarcada(producto.id));
  let nota = textoCantidad(linea);
  if (tenemosEnCasa(producto.id)) { nota += " · ya tenéis"; }
  if (pendienteDeProducto(producto.id)) { nota += " · ya está en la lista"; }
  return crearFilaElegible(producto, nota, casilla);
}

function pintarPlantillaAbierta(contenedor) {
  const plantilla = buscarPorId(datos.plantillas, ui.plantillaAbierta);
  const lista = crear("ul", "filas apartado");
  const lineas = lineasVigentes(plantilla);
  for (let i = 0; i < lineas.length; i++) {
    lista.appendChild(crearFilaPlantilla(lineas[i]));
  }
  const titulo = crear("h2", "apartado", plantilla.nombre);
  titulo.id = "plantilla-titulo";
  titulo.tabIndex = -1;
  contenedor.append(crearBoton("boton boton-borde apartado", "cerrarPlantilla", undefined, "Volver"), titulo, lista);
  if (plantilla.pasos.length === 0) { return; }
  const pasos = crear("ol", "pasos");
  for (let i = 0; i < plantilla.pasos.length; i++) {
    pasos.appendChild(crear("li", "", plantilla.pasos[i]));
  }
  contenedor.append(crear("h3", "nota", "Pasos"), pasos);
}

/* "Listas" solo sale si hay alguna: la app no permite crearlas */
function pastillaConContenido(id) {
  const siempre = id === "favoritos" || id === "frecuentes";
  return siempre || filtrarPor(datos.plantillas, "tipo", id).length > 0;
}

function renderizarPastillas() {
  const contenedor = porId("pastillas");
  contenedor.replaceChildren();
  if (!pastillaConContenido(ui.pastilla)) { ui.pastilla = "favoritos"; }
  for (let i = 0; i < PASTILLAS.length; i++) {
    if (!pastillaConContenido(PASTILLAS[i].id)) { continue; }
    const segmento = crearBoton("segmento", "elegirPastilla", PASTILLAS[i].id, PASTILLAS[i].nombre);
    segmento.setAttribute("aria-pressed", String(ui.pastilla === PASTILLAS[i].id));
    contenedor.appendChild(segmento);
  }
}

/* Una receta guardada se abre desde Recetas: sin segmentos y con su propio título */
function plantillaAbiertaEsReceta() {
  return Boolean(ui.plantillaAbierta) && buscarPorId(datos.plantillas, ui.plantillaAbierta).tipo === "receta";
}

function renderizarIdeas() {
  /* Otro móvil ha podido borrar la que se estaba viendo */
  if (ui.plantillaAbierta && !buscarPorId(datos.plantillas, ui.plantillaAbierta)) { ui.plantillaAbierta = null; }
  const esReceta = plantillaAbiertaEsReceta();
  if (!esReceta) { renderizarPastillas(); }
  porId("hoja-habituales-titulo").textContent = esReceta ? "Receta guardada" : "Habituales";
  porId("pastillas").hidden = esReceta;
  porId("zona-buscar-favoritos").hidden = Boolean(ui.plantillaAbierta) || ui.pastilla !== "favoritos";
  const contenedor = porId("ideas");
  contenedor.replaceChildren();
  if (ui.plantillaAbierta) {
    pintarPlantillaAbierta(contenedor);
  } else if (ui.pastilla === "favoritos") {
    pintarFavoritos(contenedor);
  } else if (ui.pastilla === "frecuentes") {
    pintarFrecuentes(contenedor);
  } else {
    pintarPlantillas(contenedor);
  }
  renderizarBotonIdeas();
}

/* ---------- La hoja ---------- */
function mostrarHojaDeHabituales() {
  renderizarIdeas();
  abrirMenu("hoja-habituales", "boton-habituales");
  llevarAvisoA(porId("hoja-habituales").firstElementChild);
}

function abrirHabituales() {
  ocultarAviso();
  ui.plantillaAbierta = null;
  porId("buscar-favoritos").value = "";
  mostrarHojaDeHabituales();
}

function alCerrarHojaDeHabituales() {
  ui.plantillaAbierta = null;
  devolverAviso();
}

function subirHojaDeHabituales() {
  ocultarAviso();
  renderizar();
  porId("hoja-habituales").scrollTop = 0;
}

function elegirPastilla(pastilla) {
  ui.pastilla = pastilla;
  ui.plantillaAbierta = null;
  subirHojaDeHabituales();
}

function abrirPlantilla(valor) {
  ui.plantillaAbierta = valor;
  ui.marcas = {};
  subirHojaDeHabituales();
  porId("plantilla-titulo").focus({ preventScroll: true });
}

/* El foco vuelve al botón de la plantilla que estaba abierta; una receta guardada cierra la hoja */
function cerrarPlantilla() {
  if (plantillaAbiertaEsReceta()) {
    cerrarHoja("hoja-habituales");
    return;
  }
  const cerrada = ui.plantillaAbierta;
  ui.plantillaAbierta = null;
  subirHojaDeHabituales();
  porId("ideas").querySelector('[data-valor="' + cerrada + '"]').focus();
}

function marcarLinea(valor) {
  ui.marcas[valor] = !estaMarcada(valor);
  renderizar();
}

function alternarFavorito(valor) {
  ocultarAviso();
  const producto = productoPorId(valor);
  producto.favorito = !producto.favorito;
  terminarCambio();
}

/*
 * Un toque añade uno. Mientras el aviso sigue a la vista, lo siguiente se suma a él y un solo Deshacer
 * lo quita todo. Lo que ya está en la lista no se duplica
 */
let grupoDeHabituales = null;

function anadirHabitual(productoId) {
  const sigue = grupoDeHabituales !== null && ui.deshacer === grupoDeHabituales.cambio;
  if (!sigue) { grupoDeHabituales = { cambio: iniciarCambio(), lineas: [] }; }
  const producto = productoPorId(productoId);
  const yaEstaba = Boolean(pendienteDeProducto(productoId));
  grupoDeHabituales.lineas.push(yaEstaba ?
    producto.nombre + ": ya estaba en la lista" : lineaPendiente(anadirPendiente(pedidoDe(producto))));
  terminarCambio();
  mostrarAviso("Añadido a la lista", grupoDeHabituales.lineas, grupoDeHabituales.cambio);
}

/* Lo que ya está en la lista no se duplica al venir de una lista o receta */
function anadirIdeas() {
  const pedidos = pedidosElegidos();
  const copia = iniciarCambio();
  const lineas = [];
  for (let i = 0; i < pedidos.length; i++) {
    if (pendienteDeProducto(pedidos[i].productoId)) {
      lineas.push(productoPorId(pedidos[i].productoId).nombre + ": ya estaba en la lista");
    } else {
      lineas.push(lineaPendiente(anadirPendiente(pedidos[i])));
    }
  }
  registrarCambio();
  cerrarPlantilla();
  mostrarAviso("Añadido a la lista", lineas, copia);
}
