"use strict";
/* Pestaña Ideas y ofertas */

function renderizarBotonIdeas(vista) {
  const elegidos = vista === "ideas" ? pedidosElegidos().length : 0;
  porId("zona-ideas").hidden = elegidos === 0;
  porId("boton-ideas").textContent = textoBotonIdeas(elegidos);
}

function textoBotonIdeas(elegidos) {
  if (!ui.plantillaAbierta) { return "Añadir seleccionados (" + elegidos + ")"; }
  return elegidos === 1 ? "Añadir la que falta" : "Añadir las " + elegidos + " que faltan";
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

/* Productos presentes en dos o más compras del historial, calculados cada vez */
function productosFrecuentes() {
  const frecuentes = [];
  for (let i = 0; i < datos.productos.length; i++) {
    if (datos.productos[i].retirado) { continue; }
    const veces = diasDeCompra(datos.productos[i].id).length;
    if (veces > 1) { frecuentes.push({ producto: datos.productos[i], veces: veces }); }
  }
  return frecuentes.sort(compararVeces).slice(0, MAXIMO_FRECUENTES);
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

/* Pedidos marcados en la pantalla de Ideas que se está viendo */
function pedidosElegidos() {
  const elegidos = [];
  if (ui.plantillaAbierta) {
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
  if (ui.pastilla === "favoritos" || ui.pastilla === "frecuentes") {
    for (let i = 0; i < datos.productos.length; i++) {
      if (ui.seleccion[datos.productos[i].id]) { elegidos.push(pedidoDe(datos.productos[i])); }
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

function crearFilaElegible(casilla, cuerpo) {
  const fila = crear("li", "elegible");
  fila.append(casilla, cuerpo);
  return fila;
}

function crearEstrella(producto) {
  const estrella = crearBoton("boton estrella", "alternarFavorito", producto.id);
  estrella.setAttribute("aria-pressed", String(producto.favorito));
  estrella.setAttribute("aria-label", "Favorito: " + producto.nombre);
  estrella.append(crearIcono(ICONO_ESTRELLA, 20), "Favorito");
  return estrella;
}

function crearFilaIdea(producto, nota) {
  const casilla = crearCasilla("seleccionar", producto.id, Boolean(ui.seleccion[producto.id]), "Seleccionar " + producto.nombre);
  const cuerpo = crear("div", "cuerpo");
  const descripcion = textoCantidad(pedidoHabitual(producto)) + (nota ? " · " + nota : "");
  cuerpo.append(crearBotonFicha(producto, descripcion), crearEstrella(producto));
  return crearFilaElegible(casilla, cuerpo);
}

function pintarFavoritos(contenedor) {
  const buscado = porId("buscar-favoritos").value.trim();
  const productos = productosFavoritos(buscado);
  const lista = crear("ul", "simple");
  for (let i = 0; i < productos.length; i++) {
    lista.appendChild(crearFilaIdea(productos[i], ""));
  }
  const vacio = buscado ? "No hay ningún producto con ese nombre." : "Marca productos con la estrella para verlos aquí.";
  contenedor.appendChild(productos.length > 0 ? lista : crear("p", "vacio", vacio));
}

function pintarFrecuentes(contenedor) {
  const frecuentes = productosFrecuentes();
  const lista = crear("ul", "simple");
  for (let i = 0; i < frecuentes.length; i++) {
    lista.appendChild(crearFilaIdea(frecuentes[i].producto, "comprado " + frecuentes[i].veces + " veces"));
  }
  contenedor.append(crear("p", "nota", "Calculado con vuestro historial de compras."), lista);
}

function pintarPlantillas(contenedor) {
  const plantillas = filtrarPor(datos.plantillas, "tipo", ui.pastilla);
  for (let i = 0; i < plantillas.length; i++) {
    const boton = crearBoton("boton boton-borde boton-ancho plantilla", "abrirPlantilla", plantillas[i].id);
    boton.append(crear("span", "", plantillas[i].nombre), crear("span", "meta", textoProductos(lineasVigentes(plantillas[i]).length)));
    contenedor.appendChild(boton);
  }
}

function crearFilaPlantilla(linea) {
  const producto = productoPorId(linea.productoId);
  const casilla = crearCasilla("marcarLinea", producto.id, estaMarcada(producto.id), "Añadir " + producto.nombre);
  let nota = textoCantidad(linea);
  if (tenemosEnCasa(producto.id)) { nota += " · ya tenéis"; }
  if (pendienteDeProducto(producto.id)) { nota += " · ya está en la lista"; }
  const cuerpo = crear("div", "cuerpo");
  cuerpo.appendChild(crearBotonFicha(producto, nota));
  return crearFilaElegible(casilla, cuerpo);
}

function pintarPlantillaAbierta(contenedor) {
  const plantilla = buscarPorId(datos.plantillas, ui.plantillaAbierta);
  const lista = crear("ul", "simple apartado");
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

function renderizarPastillas() {
  const contenedor = porId("pastillas");
  contenedor.replaceChildren();
  for (let i = 0; i < PASTILLAS.length; i++) {
    /* Las ofertas son inventadas: solo en la demostración */
    if (PASTILLAS[i].id === "ofertas" && !esDemo()) { continue; }
    const activa = ui.pastilla === PASTILLAS[i].id;
    contenedor.appendChild(crearFicha("elegirPastilla", PASTILLAS[i].id, PASTILLAS[i].nombre, activa));
  }
}

function renderizarIdeas() {
  renderizarPastillas();
  porId("zona-buscar-favoritos").hidden = ui.pastilla !== "favoritos";
  const contenedor = porId("ideas");
  contenedor.replaceChildren();
  if (ui.plantillaAbierta) {
    pintarPlantillaAbierta(contenedor);
  } else if (ui.pastilla === "favoritos") {
    pintarFavoritos(contenedor);
  } else if (ui.pastilla === "frecuentes") {
    pintarFrecuentes(contenedor);
  } else if (ui.pastilla === "ofertas") {
    pintarOfertas(contenedor);
  } else {
    pintarPlantillas(contenedor);
  }
}

function irArriba() {
  ocultarAviso();
  renderizar();
  porId("contenido").scrollTop = 0;
}

function elegirPastilla(pastilla) {
  ui.pastilla = pastilla;
  ui.plantillaAbierta = null;
  ui.seleccion = {};
  irArriba();
}

function abrirPlantilla(valor) {
  ui.plantillaAbierta = valor;
  ui.marcas = {};
  irArriba();
  porId("plantilla-titulo").focus({ preventScroll: true });
}

/* El foco vuelve al botón de la plantilla que estaba abierta */
function cerrarPlantilla() {
  const cerrada = ui.plantillaAbierta;
  ui.plantillaAbierta = null;
  irArriba();
  porId("ideas").querySelector('[data-valor="' + cerrada + '"]').focus();
}

function seleccionar(valor) {
  ui.seleccion[valor] = !ui.seleccion[valor];
  renderizar();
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

/* Lo que ya está en la lista no se duplica al venir de una lista o receta */
function anadirDePlantilla(pedidos) {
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

function anadirIdeas() {
  const pedidos = pedidosElegidos();
  if (ui.plantillaAbierta) {
    anadirDePlantilla(pedidos);
    return;
  }
  ui.seleccion = {};
  anadirVarios("Añadido a la lista", pedidos);
}

/* ---------- Ofertas ---------- */
function crearOferta(oferta, posicion) {
  const tarjeta = crear("li", "oferta");
  const antes = crear("span", "precio-antes", "Antes ");
  antes.appendChild(crear("s", "", formatearPrecio(oferta.antes)));
  const precios = crear("p", "precios");
  precios.append(antes, crear("span", "precio-ahora", "Ahora " + formatearPrecio(oferta.ahora)));
  const anadir = crearBoton("boton boton-borde", "anadirOferta", posicion, "Añadir a la lista");
  anadir.setAttribute("aria-label", "Añadir a la lista: " + oferta.nombre + " de " + oferta.tienda);
  const botones = crear("div", "par");
  botones.appendChild(anadir);
  const producto = productoPorNombre(oferta.nombre);
  if (producto) {
    const ficha = crearBoton("boton boton-borde", "abrirFicha", producto.id, "Ver ficha");
    ficha.setAttribute("aria-label", "Ver ficha de " + oferta.nombre);
    botones.appendChild(ficha);
  }
  tarjeta.append(
    crear("h3", "", oferta.nombre + " en " + oferta.tienda),
    crear("p", "meta", oferta.formato + " · Ejemplo"),
    precios,
    botones
  );
  return tarjeta;
}

function agregarApartadoOfertas(contenedor, titulo, tarjetas) {
  if (tarjetas.length === 0) { return; }
  const apartado = crearTarjeta("apartado");
  const lista = crear("ul", "ofertas");
  for (let i = 0; i < tarjetas.length; i++) {
    lista.appendChild(tarjetas[i]);
  }
  apartado.append(crear("h2", "", titulo), lista);
  contenedor.appendChild(apartado);
}

function precioMinimo(precios) {
  let minimo = precios[0][1];
  for (let i = 1; i < precios.length; i++) {
    minimo = Math.min(minimo, precios[i][1]);
  }
  return minimo;
}

function crearComparativa(comparativa) {
  const lista = crear("ul", "simple apartado");
  for (let i = 0; i < comparativa.precios.length; i++) {
    const tienda = comparativa.precios[i][0];
    const precio = comparativa.precios[i][1];
    const barato = precio === precioMinimo(comparativa.precios);
    const fila = crear("li", barato ? "mas-barato" : "");
    fila.append(crear("span", "info", tienda + (barato ? " · Más barato" : "")), crear("span", "precio", formatearPrecio(precio)));
    lista.appendChild(fila);
  }
  return lista;
}

function pintarOfertas(contenedor) {
  const aviso = crear("p", "aviso-ejemplo");
  aviso.append(crearIcono(PRIORIDADES[0].icono, 28), crear("span", "", "Precios inventados de ejemplo. No son ofertas reales."));
  contenedor.append(aviso, crear("p", "nota", "Actualizado (fecha de ejemplo): " + textoFechaLarga(HOY)));
  const vigiladas = [];
  const otras = [];
  for (let i = 0; i < OFERTAS.length; i++) {
    const tarjeta = crearOferta(OFERTAS[i], i);
    const producto = productoPorNombre(OFERTAS[i].nombre);
    if (producto && producto.vigilado) {
      vigiladas.push(tarjeta);
    } else {
      otras.push(tarjeta);
    }
  }
  agregarApartadoOfertas(contenedor, "De tus productos vigilados", vigiladas);
  agregarApartadoOfertas(contenedor, "Otras ofertas", otras);
  contenedor.append(crear("h2", "", "Comparar precios"), crear("p", "nota", "Precios inventados de ejemplo."));
  for (let i = 0; i < COMPARATIVAS.length; i++) {
    contenedor.append(crear("h3", "nota", COMPARATIVAS[i].producto), crearComparativa(COMPARATIVAS[i]));
  }
}

function anadirOferta(valor) {
  const oferta = OFERTAS[Number(valor)];
  const producto = obtenerProducto(oferta.nombre, oferta.unidad);
  anadirVarios("Añadido a la lista", [{ productoId: producto.id, cantidad: oferta.cantidad, unidad: oferta.unidad, tienda: oferta.tienda }]);
}
