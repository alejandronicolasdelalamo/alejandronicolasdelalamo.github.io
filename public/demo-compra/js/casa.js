"use strict";
/* Pestaña Casa */

/* ---------- Casa ---------- */
function productosEnUbicacion(ubicacion, buscado) {
  const resultado = [];
  for (let i = 0; i < datos.existencias.length; i++) {
    const producto = productoPorId(datos.existencias[i].productoId);
    if (producto.ubicacion === ubicacion && contieneTexto(producto.nombre, buscado)) { resultado.push(producto); }
  }
  return resultado.sort(compararNombre);
}

function renderizarCasa() {
  const buscado = porId("buscar-casa").value;
  const enLista = ui.casaVista === "lista";
  renderizarGastarPrimero();
  pintarSelectorVista();
  porId("casa").hidden = !enLista;
  porId("cocina").hidden = enLista;
  if (enLista) {
    renderizarListaCasa(buscado);
  } else {
    actualizarCocina(buscado);
  }
  if (porId("casa-producto").open) { pintarPanelCasa(); }
}

function pintarSelectorVista() {
  const botones = porId("vistas-casa").querySelectorAll("button[data-valor]");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === ui.casaVista));
  }
}

function alBuscarEnCasa() {
  renderizarCasa();
  if (porId("buscar-casa").value.trim()) { dejarResultadosALaVista(); }
}

/* Si lo encontrado queda por debajo de la pantalla, el buscador sube arriba del todo */
function dejarResultadosALaVista() {
  const zona = porId(ui.casaVista === "lista" ? "casa" : "casa-buscar");
  if (zona.getBoundingClientRect().bottom > porId("contenido").getBoundingClientRect().bottom) {
    porId("casa-buscar").scrollIntoView({ block: "start" });
  }
}

function renderizarListaCasa(buscado) {
  const contenedor = porId("casa");
  let encontrados = 0;
  contenedor.replaceChildren();
  porId("casa-resultados").hidden = true;
  for (let i = 0; i < UBICACIONES.length; i++) {
    const productos = productosEnUbicacion(UBICACIONES[i].id, buscado);
    encontrados += productos.length;
    if (productos.length > 0 || !buscado.trim()) {
      contenedor.appendChild(crearUbicacion(UBICACIONES[i], productos));
    }
  }
  const sinResultados = Boolean(buscado.trim()) && encontrados === 0;
  ponerTexto(porId("casa-vacio"), sinResultados ? "No hay nada en casa con ese nombre." : "");
}

function crearUbicacion(ubicacion, productos) {
  const zona = crearTarjeta("zona-casa u-" + ubicacion.id);
  const titulo = crearCartel(crear("h3", "cartel"), ubicacion.icono, ubicacion.nombre, productos.length);
  const estante = crear("ul", "estante");
  for (let i = 0; i < productos.length; i++) {
    estante.appendChild(crearFilaCasa(productos[i]));
  }
  if (productos.length === 0) { estante.appendChild(crear("li", "vacio", "Nada aquí todavía.")); }
  zona.append(titulo, estante);
  return zona;
}

function crearBotonFicha(producto, descripcion) {
  const boton = crearBoton("detalle", "abrirFicha", producto.id);
  const texto = crear("span", "texto");
  texto.append(crear("span", "nombre", producto.nombre), crear("span", "meta", descripcion));
  boton.append(crearMiniatura(producto.seccion, fotoDe(producto)), texto);
  return boton;
}

function crearFilaCasa(producto) {
  const existencia = existenciaDe(producto.id);
  const fila = crear("li", "fila-casa");
  const descripcion = pendienteDeProducto(producto.id) ? "Ya está en la lista" : "Ver ficha";
  const botones = producto.cuenta ? crearBotonesCuenta(producto, existencia) : crearBotonesEstado(producto, existencia);
  const ficha = crearBotonFicha(producto, descripcion);
  if (producto.cuenta) {
    ficha.querySelector(".nombre").after(crear("span", "casa-cantidad", textoQuedan(existencia)));
  }
  if (existencia.caduca) { ficha.querySelector(".texto").appendChild(crearPlazo(existencia.caduca, existencia.estimada)); }
  fila.append(ficha, botones, crearBotonEliminarDeCasa(producto));
  return fila;
}

function crearBotonEliminarDeCasa(producto) {
  const boton = crearBoton("boton boton-borde boton-ancho boton-eliminar", "eliminarDeCasa", producto.id);
  boton.setAttribute("aria-label", "Eliminar de casa: " + producto.nombre);
  boton.append(crearIcono(ICONO_PAPELERA, 22), "Eliminar de casa");
  return boton;
}

function crearGrupoCuantoQueda(clase, producto) {
  const grupo = crear("div", clase);
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", "Cuánto queda de " + producto.nombre);
  return grupo;
}

function crearBotonesEstado(producto, existencia) {
  const botones = crearGrupoCuantoQueda("estados", producto);
  for (let i = 0; i < ESTADOS_CASA.length; i++) {
    const opcion = crearBoton("estado-casa e-" + ESTADOS_CASA[i].id, "marcarEstado", producto.id + ":" + ESTADOS_CASA[i].id);
    opcion.setAttribute("aria-pressed", String(existencia.estado === ESTADOS_CASA[i].id));
    opcion.append(crearIcono(ICONO_MARCA, 18), ESTADOS_CASA[i].nombre);
    botones.appendChild(opcion);
  }
  return botones;
}

function crearBotonesCuenta(producto, existencia) {
  const botones = crearGrupoCuantoQueda("cuenta-fila", producto);
  const menos = crearBoton("boton boton-primario", "quedaUnoMenos", producto.id, "Queda uno menos");
  menos.setAttribute("aria-label", "Queda uno menos de " + producto.nombre);
  menos.disabled = existencia.cantidad <= 0;
  const mas = crearBoton("boton boton-borde", "quedaUnoMas", producto.id, "+1");
  mas.setAttribute("aria-label", "Uno más de " + producto.nombre);
  botones.append(menos, mas);
  return botones;
}

/* ---------- Gastar y reponer de uno en uno ---------- */
function cambiarCantidadEnCasa(productoId, paso) {
  const producto = productoPorId(productoId);
  const existencia = existenciaDe(productoId);
  const copia = iniciarCambio();
  const reposicion = ponerCantidad(existencia, existencia.cantidad + paso);
  terminarCambio();
  const titulo = reposicion ? textoReposicion(reposicion) : textoQuedanDe(producto, existencia);
  const apuntado = Boolean(reposicion) && reposicion.tipo === "apuntado";
  /* El panel tapa el aviso: al apuntarse algo se cierra para que se vea */
  if (apuntado && porId("casa-producto").open) { cerrarPanelCasa(); }
  mostrarAviso(titulo, apuntado ? [lineaPendiente(reposicion.pendiente)] : [], copia);
}

function quedaUnoMenos(productoId) {
  cambiarCantidadEnCasa(productoId, -1);
}

function quedaUnoMas(productoId) {
  cambiarCantidadEnCasa(productoId, 1);
}

/* "Se acabó" apunta el producto en la lista sin duplicarlo */
function marcarEstado(valor) {
  const partes = valor.split(":");
  const producto = productoPorId(partes[0]);
  const existencia = existenciaDe(producto.id);
  const nuevo = partes[1];
  const faltaApuntar = nuevo === "acabado" && !pendienteDeProducto(producto.id);
  if (existencia.estado === nuevo && !faltaApuntar) { return; }
  const copia = iniciarCambio();
  if (nuevo === "acabado") {
    marcarAcabado(existencia);
  } else {
    existencia.estado = nuevo;
  }
  const linea = faltaApuntar ? lineaPendiente(anadirPendiente(pedidoDe(producto))) : null;
  terminarCambio();
  if (nuevo !== "acabado") { return; }
  if (linea) {
    mostrarAviso("Apuntado en la lista", [linea], copia);
  } else {
    mostrarAviso("Ya estaba en la lista", [producto.nombre], copia);
  }
}
