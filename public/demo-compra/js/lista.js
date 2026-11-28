"use strict";
/* Pendientes, compra en dos pasos y sugerencias */

/* ---------- Órdenes escritas o dictadas ---------- */

/* Con salida, lo añadido es un encargo para su tienda */
function ejecutarAnadir(orden, lineas, salida) {
  const pedido = pedidoDeOrden(orden, salida ? salida.tienda : null);
  const yaEstaba = Boolean(salida) && buscarSumable(pedido) !== null;
  const pendiente = anadirPendiente(pedido);
  if (salida) { marcarEncargo(pendiente, salida, yaEstaba); }
  let linea = (yaEstaba ? "Ya estaba; se suma: " : "") + lineaPendiente(pendiente);
  if (orden.unidad && orden.unidad !== pedido.unidad) {
    linea += " (no se vende por " + nombreUnidad(orden.unidad, 2) + ")";
  }
  lineas.push(linea);
}

/* Quita las coincidencias exactas o, si no hay, las que contienen el nombre */
function quitarPorNombre(nombre, tienda) {
  const buscado = sinPlural(nombre);
  let posiciones = posicionesQueCumplen(buscado, tienda, true);
  if (posiciones.length === 0) { posiciones = posicionesQueCumplen(buscado, tienda, false); }
  const quitados = [];
  for (let i = posiciones.length - 1; i >= 0; i--) {
    quitados.push(datos.pendientes.splice(posiciones[i], 1)[0]);
  }
  return quitados;
}

function posicionesQueCumplen(buscado, tienda, exacto) {
  const posiciones = [];
  for (let i = 0; i < datos.pendientes.length; i++) {
    if (tienda && datos.pendientes[i].tienda !== tienda) { continue; }
    const nombre = sinPlural(productoPorId(datos.pendientes[i].productoId).nombre);
    if (exacto ? nombre === buscado : (" " + nombre + " ").includes(" " + buscado + " ")) {
      posiciones.push(i);
    }
  }
  return posiciones;
}

/* Devuelve true si ha quitado algo */
function ejecutarQuitar(orden, lineas) {
  const quitados = quitarPorNombre(orden.nombre, orden.tienda);
  if (quitados.length === 0) {
    lineas.push("No encuentro «" + orden.nombre + "» en la lista");
    return false;
  }
  for (let i = 0; i < quitados.length; i++) {
    lineas.push("Quitado: " + lineaPendiente(quitados[i]));
  }
  return true;
}

/* Cambia los datos según la frase. Un encargo solo puede añadir. */
function aplicarFrase(frase, salida) {
  const ordenes = interpretarFrase(frase);
  const lineas = [];
  let hayCambios = false;
  for (let i = 0; i < ordenes.length; i++) {
    if (!ordenes[i].nombre) { continue; }
    if (!ordenes[i].quitando) {
      ejecutarAnadir(ordenes[i], lineas, salida);
      hayCambios = true;
    } else if (salida) {
      lineas.push("En un encargo solo se puede añadir");
    } else {
      hayCambios = ejecutarQuitar(ordenes[i], lineas) || hayCambios;
    }
  }
  if (salida && hayCambios) { salida.respuestas[ui.usuario] = "encargos"; }
  if (lineas.length === 0) { lineas.push("No he encontrado ningún artículo."); }
  return { lineas: lineas, hayCambios: hayCambios };
}

function ejecutarFrase(frase, tiendaForzada) {
  const copia = iniciarCambio();
  const salida = tiendaForzada ? salidaParaEncargo(tiendaForzada) : null;
  const resultado = aplicarFrase(frase, salida);
  if (resultado.hayCambios) { registrarCambio(); }
  renderizar();
  const titulo = salida && resultado.hayCambios ? "Encargo añadido" : "He entendido…";
  mostrarAviso(titulo, resultado.lineas, resultado.hayCambios ? copia : null);
}

function alEnviarBarra(evento) {
  evento.preventDefault();
  const campo = porId("texto-nuevo");
  const frase = campo.value.trim();
  if (!frase) { return; }
  campo.value = "";
  ejecutarFrase(frase);
}

/* ---------- Añadir a la lista ---------- */

/* Añade varios pedidos de una vez, con aviso y Deshacer */
function anadirVarios(titulo, pedidos) {
  const copia = iniciarCambio();
  const lineas = [];
  for (let i = 0; i < pedidos.length; i++) {
    lineas.push(lineaPendiente(anadirPendiente(pedidos[i])));
  }
  terminarCambio();
  mostrarAviso(titulo, lineas, copia);
}

/* ---------- Compra en dos pasos ---------- */
function pendientesDeTienda(tienda) {
  return tienda === TODOS ? datos.pendientes : filtrarPor(datos.pendientes, "tienda", tienda);
}

function articulosEnCarro() {
  return filtrarPor(pendientesDeTienda(ui.filtro), "enCarro", true);
}

function alternarCarro(valor) {
  const pendiente = buscarPorId(datos.pendientes, valor);
  if (!pendiente) { return; }
  ocultarAviso();
  pendiente.enCarro = !pendiente.enCarro;
  terminarCambio();
}

/*
 * Crea la compra de un supermercado. Solo cierra el "Voy yo" si compra quien iba:
 * si compra otra persona, la salida y los encargos que falten siguen activos.
 */
function registrarCompra(tienda, articulos) {
  const lineas = [];
  for (let i = 0; i < articulos.length; i++) {
    const articulo = articulos[i];
    lineas.push({ id: nuevoId(), productoId: articulo.productoId, cantidad: articulo.cantidad, unidad: articulo.unidad });
    productoPorId(articulo.productoId).tiendaHabitual = tienda;
    quitarPorId(datos.pendientes, articulo.id);
  }
  const compra = { id: nuevoId(), fecha: new Date(HOY).toISOString(), tienda: tienda, quien: ui.usuario, ticket: null, lineas: lineas };
  datos.compras.unshift(compra);
  const salida = salidaDe(tienda);
  const sinComprar = salida && salida.quien === ui.usuario ? cerrarSalida(salida) : [];
  return { compra: compra, sinComprar: sinComprar };
}

/* Lo contado suma unidades; lo demás pasa a "Hay" */
function sumarLoComprado(existencia, articulo, avisos) {
  if (!cuentaDe(existencia)) {
    existencia.estado = "hay";
    return;
  }
  const resultado = sumarCompra(existencia, articulo);
  if (resultado && avisos) { avisos.push(textoReposicion(resultado)); }
}

/*
 * Guarda en Casa los productos seguidos, con su caducidad, y devuelve sus ids sin repetir.
 * En "avisos", si se pasa, anota lo que la lista haya cambiado sola.
 */
function guardarCompradosEnCasa(articulos, avisos) {
  const guardados = [];
  for (let i = 0; i < articulos.length; i++) {
    const producto = productoPorId(articulos[i].productoId);
    if (!producto.seguirEnCasa) { continue; }
    const previa = existenciaDe(producto.id);
    /* Solo cuenta la fecha anterior si había una (lo acabado no la tiene) */
    const anterior = previa && previa.caduca ? { caduca: previa.caduca, estimada: previa.estimada } : null;
    sumarLoComprado(asegurarExistencia(producto, ubicacionPrevista(producto)), articulos[i], avisos);
    if (!guardados.includes(producto.id)) {
      ponerCaducidadDeCompra(producto, anterior);
      guardados.push(producto.id);
    }
  }
  return guardados;
}

function confirmarCompra() {
  const articulos = articulosEnCarro().slice();
  if (articulos.length === 0) { return; }
  const copia = iniciarCambio();
  const compras = [];
  const sinComprar = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    const deTienda = filtrarPor(articulos, "tienda", TIENDAS[i]);
    if (deTienda.length === 0) { continue; }
    const registro = registrarCompra(TIENDAS[i], deTienda);
    compras.push(registro.compra);
    sinComprar.push(...registro.sinComprar);
  }
  const avisos = lineasSinComprar(sinComprar);
  ui.guardadosEnCasa = guardarCompradosEnCasa(articulos, avisos);
  terminarCambio();
  /* El botón de confirmar desaparece con la compra */
  enfocarEncabezado();
  avisarCompra(compras, avisos, copia);
}

function lineasSinComprar(encargos) {
  const lineas = [];
  for (let i = 0; i < encargos.length; i++) {
    lineas.push("Sin comprar: " + productoPorId(encargos[i].productoId).nombre + " (encargo de " + encargos[i].autor + ")");
  }
  return lineas;
}

function avisarCompra(compras, lineas, copia) {
  const total = ui.guardadosEnCasa.length;
  const extras = [];
  if (total > 0) {
    extras.push(crearBoton("boton boton-borde boton-ancho", "abrirMover", undefined, "Cambiar dónde se guardan"));
  }
  for (let i = 0; i < compras.length; i++) {
    extras.push(crearCampoTicket(compras[i], "Ticket de " + compras[i].tienda + " en € (opcional)"));
  }
  const titulo = total === 0 ? "Compra guardada" : total + (total === 1 ? " cosa guardada" : " cosas guardadas") + " en Casa";
  mostrarAviso(titulo, lineas, copia, extras);
}

/* ---------- Pintado: Lista ---------- */
function renderizarLista() {
  renderizarPreguntas();
  renderizarSalidasActivas();
  renderizarVoyYo();
  renderizarFiltro();
  renderizarTotal();
  renderizarSugerencias();
  renderizarBloques();
}

function renderizarFiltro() {
  const filtro = porId("filtro");
  const opciones = [TODOS].concat(TIENDAS);
  filtro.replaceChildren();
  for (let i = 0; i < opciones.length; i++) {
    const ficha = crearFicha("filtrar", opciones[i], opciones[i], ui.filtro === opciones[i]);
    const salida = salidaDe(opciones[i]);
    if (salida) { ficha.appendChild(crear("span", "ficha-salida", textoQuienVa(salida))); }
    ficha.appendChild(crear("span", "ficha-total", textoProductos(pendientesDeTienda(opciones[i]).length)));
    filtro.appendChild(ficha);
  }
  renderizarBotonSuper();
}

/* El botón del menú dice qué se está viendo; con filtro se puede quitar sin abrirlo */
function renderizarBotonSuper() {
  const filtrado = ui.filtro !== TODOS;
  const total = " · " + textoProductos(pendientesDeTienda(ui.filtro).length);
  porId("boton-super-texto").textContent = (filtrado ? "Solo " + ui.filtro : "Súper: " + TODOS) + total;
  porId("boton-super").classList.toggle("activo", filtrado);
  porId("quitar-filtro").hidden = !filtrado;
}

function renderizarTotal() {
  const articulos = pendientesDeTienda(ui.filtro);
  let suma = 0;
  let sinPrecio = 0;
  for (let i = 0; i < articulos.length; i++) {
    const precio = precioLinea(articulos[i], articulos[i].tienda);
    if (precio === null) {
      sinPrecio++;
    } else {
      suma += precio;
    }
  }
  const total = porId("total");
  /* Los precios son de ejemplo */
  total.hidden = !esDemo() || articulos.length === 0;
  total.textContent = "Estimado: " + formatearPrecio(suma) + " · " + sinPrecio + " sin precio (precios de ejemplo)";
}

function compararPrioridad(primero, segundo) {
  return ordenPrioridad(primero.prioridad) - ordenPrioridad(segundo.prioridad);
}

function pendientesDeSeccion(articulos, seccion) {
  const resultado = [];
  for (let i = 0; i < articulos.length; i++) {
    if (productoPorId(articulos[i].productoId).seccion === seccion) { resultado.push(articulos[i]); }
  }
  return resultado.sort(compararPrioridad);
}

function agruparPorSeccion(articulos, ordenSecciones) {
  const secciones = [];
  for (let i = 0; i < ordenSecciones.length; i++) {
    const deSeccion = pendientesDeSeccion(articulos, ordenSecciones[i]);
    if (deSeccion.length > 0) {
      secciones.push({ seccion: buscarSeccion(ordenSecciones[i]), articulos: deSeccion });
    }
  }
  return secciones;
}

/* Agrupa por supermercado y sección, en el orden de cada uno; omite los vacíos */
function agrupar(articulos) {
  const grupos = [];
  for (let i = 0; i < datos.tiendas.length; i++) {
    const tienda = datos.tiendas[i];
    const deTienda = filtrarPor(articulos, "tienda", tienda.nombre);
    if (deTienda.length === 0) { continue; }
    const secciones = agruparPorSeccion(deTienda, tienda.ordenSecciones);
    grupos.push({ tienda: tienda.nombre, total: deTienda.length, secciones: secciones });
  }
  return grupos;
}

/* Con un supermercado se sigue su recorrido; con todos, el orden general de las secciones */
function ordenDeSeccionesEnLista() {
  return ui.filtro === TODOS ? idsDe(SECCIONES) : buscarTienda(ui.filtro).ordenSecciones;
}

/* En la Lista solo hay pasillos: cada categoría sale una vez */
function renderizarBloques() {
  const contenedor = porId("bloques");
  const secciones = agruparPorSeccion(pendientesDeTienda(ui.filtro), ordenDeSeccionesEnLista());
  contenedor.replaceChildren();
  for (let i = 0; i < secciones.length; i++) {
    contenedor.appendChild(crearPasillo(secciones[i]));
  }
  if (secciones.length === 0) {
    contenedor.appendChild(crear("p", "vacio", "No queda nada pendiente aquí. Añade algo abajo."));
  }
}

function crearTituloBloque(grupo) {
  const titulo = crear("h2", "bloque-titulo");
  titulo.append(crear("span", "", grupo.tienda), crear("span", "bloque-total", textoProductos(grupo.total)));
  return titulo;
}

function crearPasillo(grupo) {
  const clave = grupo.seccion.id;
  const abierta = !ui.plegadas[clave];
  const pasillo = crear("div", "pasillo s-" + grupo.seccion.id);
  const titulo = crear("h3");
  const cartel = crearCartel(crearBoton("cartel", "plegar", clave), grupo.seccion.icono, grupo.seccion.nombre, grupo.articulos.length);
  cartel.setAttribute("aria-expanded", String(abierta));
  cartel.appendChild(crearIcono(ICONO_FLECHA, 22, "flecha"));
  titulo.appendChild(cartel);
  const estante = crear("ul", "estante");
  estante.hidden = !abierta;
  for (let i = 0; i < grupo.articulos.length; i++) {
    estante.appendChild(crearFila(grupo.articulos[i]));
  }
  pasillo.append(titulo, estante);
  return pasillo;
}

function crearEtiquetas(pendiente) {
  const etiquetas = crear("span", "etiquetas");
  /* La prioridad de siempre no se anuncia: se ve y se cambia en la ficha */
  if (pendiente.prioridad !== "normal") {
    const prioridad = buscarPorId(PRIORIDADES, pendiente.prioridad);
    etiquetas.appendChild(crearEtiqueta("p-" + prioridad.id, prioridad.icono, prioridad.nombre));
  }
  if (pendiente.enCarro) {
    etiquetas.appendChild(crearEtiqueta("etiqueta-carro", ICONO_CARRO, "En el carro"));
  }
  if (pendiente.origen === "auto") {
    etiquetas.appendChild(crearEtiqueta("etiqueta-auto", ICONO_AUTOMATICO, "Apuntada sola"));
  }
  if (pendiente.salidaId) {
    etiquetas.appendChild(crearEtiqueta("etiqueta-encargo", ICONO_ENCARGO, "Encargo de " + pendiente.autor));
  }
  if (pendiente.sinEnviar) { etiquetas.appendChild(crearEtiquetaSinEnviar()); }
  return etiquetas;
}

function crearFila(pendiente) {
  const producto = productoPorId(pendiente.productoId);
  const fila = crear("li", pendiente.enCarro ? "fila en-carro" : "fila");
  const casilla = crearCasilla("alternarCarro", pendiente.id, pendiente.enCarro, "En el carro: " + producto.nombre);
  const detalle = crearBoton("detalle", "abrirDetalle", pendiente.id);
  const texto = crear("span", "texto");
  const meta = crear("span", "meta");
  /* Con todos los supermercados a la vez, cada fila dice cuál es el suyo */
  const tienda = ui.filtro === TODOS ? " · " + pendiente.tienda : "";
  meta.append(crear("span", "cantidad", textoCantidad(pendiente)), tienda);
  texto.append(crear("span", "nombre", producto.nombre), meta, crearEtiquetas(pendiente));
  detalle.setAttribute("aria-haspopup", "dialog");
  detalle.append(crearMiniatura(producto.seccion, fotoDe(producto)), texto,
    crear("span", "solo-lectores", ". Ver ficha: cantidad y prioridad"));
  fila.append(casilla, detalle, crearBotonQuitar(pendiente));
  return fila;
}

function lineaWhatsapp(pendiente) {
  const urgente = pendiente.prioridad === "urgente" ? " (URGENTE)" : "";
  return "- " + productoPorId(pendiente.productoId).nombre + ": " + textoCantidad(pendiente) + urgente;
}

function actualizarEnlaceWhatsapp() {
  const lineas = ["Lista de la compra"];
  const grupos = agrupar(datos.pendientes);
  for (let i = 0; i < grupos.length; i++) {
    lineas.push("", "*" + grupos[i].tienda.toUpperCase() + "*");
    for (let j = 0; j < grupos[i].secciones.length; j++) {
      const grupo = grupos[i].secciones[j];
      lineas.push("_" + grupo.seccion.nombre + "_");
      for (let k = 0; k < grupo.articulos.length; k++) {
        lineas.push(lineaWhatsapp(grupo.articulos[k]));
      }
    }
  }
  if (grupos.length === 0) { lineas.push("No queda nada pendiente."); }
  porId("whatsapp").href = "https://wa.me/?text=" + encodeURIComponent(lineas.join("\n"));
}

/* ---------- Sugerencias: queda poco y recordatorios ---------- */
/* Días (de más reciente a más antiguo, sin repetir) en que se compró un producto */
function diasDeCompra(productoId) {
  const dias = [];
  for (let i = 0; i < datos.compras.length; i++) {
    if (posicionPor(datos.compras[i].lineas, "productoId", productoId) < 0) { continue; }
    const hace = diasDesde(datos.compras[i].fecha);
    if (!dias.includes(hace)) { dias.push(hace); }
  }
  return dias.sort(compararNumeros);
}

/* Cada cuántos días se compra, solo si ya toca volver a comprarlo; si no, null */
function intervaloVencido(productoId) {
  const dias = diasDeCompra(productoId);
  if (dias.length < MINIMO_PARA_RECORDAR) { return null; }
  const intervalo = (dias[dias.length - 1] - dias[0]) / (dias.length - 1);
  return dias[0] > intervalo * MARGEN_RECORDATORIO ? Math.round(intervalo) : null;
}

function calcularSugerencias() {
  const pocas = [];
  const recordatorios = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado || pendienteDeProducto(producto.id)) { continue; }
    const existencia = existenciaDe(producto.id);
    const estado = existencia ? estadoDe(existencia) : null;
    if (estado === "poco") {
      pocas.push({ clave: "poco-" + producto.id, producto: producto, texto: "Queda poco: " + producto.nombre + ". ¿Apuntar?" });
      continue;
    }
    if (estado === "hay") { continue; }
    const intervalo = intervaloVencido(producto.id);
    if (intervalo !== null) {
      const texto = "Soléis comprar " + minusculaInicial(producto.nombre) + " cada " + intervalo + " días. ¿Apuntar?";
      recordatorios.push({ clave: "frecuencia-" + producto.id, producto: producto, texto: texto });
    }
  }
  return recordatorios.concat(pocas);
}

function sugerenciasVisibles() {
  const todas = calcularSugerencias();
  const visibles = [];
  for (let i = 0; i < todas.length; i++) {
    if (!ui.descartadas[todas[i].clave]) { visibles.push(todas[i]); }
  }
  return visibles;
}

function crearSugerencia(sugerencia) {
  const fila = crear("li", "", sugerencia.texto);
  const botones = crear("div", "par");
  const apuntar = crearBoton("boton boton-borde", "apuntarSugerencia", sugerencia.producto.id, "Apuntar");
  apuntar.setAttribute("aria-label", "Apuntar " + sugerencia.producto.nombre);
  const descartar = crearBoton("boton boton-borde", "descartarSugerencia", sugerencia.clave, "Descartar");
  descartar.setAttribute("aria-label", "Descartar sugerencia de " + sugerencia.producto.nombre);
  botones.append(apuntar, descartar);
  fila.appendChild(botones);
  return fila;
}

function crearBotonSugerencias(total) {
  const boton = crearBoton("boton boton-borde boton-sugerencias", "alternarSugerencias", undefined, "Sugerencias (" + total + ")");
  boton.dataset.foco = "alternarSugerencias";
  boton.setAttribute("aria-expanded", String(ui.sugerenciasAbiertas));
  boton.appendChild(crearIcono(ICONO_FLECHA, 22, "flecha"));
  return boton;
}

function renderizarSugerencias() {
  const contenedor = porId("sugerencias");
  const sugerencias = sugerenciasVisibles();
  contenedor.replaceChildren();
  if (sugerencias.length === 0) { return; }
  const lista = crear("ul", "sugerencias");
  lista.hidden = !ui.sugerenciasAbiertas;
  for (let i = 0; i < sugerencias.length; i++) {
    lista.appendChild(crearSugerencia(sugerencias[i]));
  }
  contenedor.append(crearBotonSugerencias(sugerencias.length), lista);
}

function alternarSugerencias() {
  ui.sugerenciasAbiertas = !ui.sugerenciasAbiertas;
  renderizar();
}

function apuntarSugerencia(valor) {
  anadirVarios("Apuntado en la lista", [pedidoDe(productoPorId(valor))]);
}

function descartarSugerencia(clave) {
  ui.descartadas[clave] = true;
  renderizar();
}

/* ---------- Pintado: modo compra y botones fijos ---------- */
function renderizarCompra() {
  const articulos = pendientesDeTienda(ui.filtro);
  const grupos = agrupar(articulos);
  const contenedor = porId("compra-lista");
  contenedor.replaceChildren();
  for (let i = 0; i < grupos.length; i++) {
    const bloque = crearTarjeta("bloque");
    const lista = crear("ul", "compra-lista");
    for (let j = 0; j < grupos[i].secciones.length; j++) {
      const grupo = grupos[i].secciones[j];
      for (let k = 0; k < grupo.articulos.length; k++) {
        lista.appendChild(crearFilaCompra(grupo.articulos[k], grupo.seccion));
      }
    }
    bloque.append(crearTituloBloque(grupos[i]), lista);
    contenedor.appendChild(bloque);
  }
  const enCarro = articulosEnCarro().length;
  porId("progreso-texto").textContent = enCarro + " de " + articulos.length + " en el carro";
  porId("progreso").max = Math.max(articulos.length, 1);
  porId("progreso").value = enCarro;
  porId("compra-vacio").hidden = articulos.length > 0;
  renderizarContadorEncargos(articulos);
}

function renderizarContadorEncargos(articulos) {
  let total = 0;
  let enCarro = 0;
  for (let i = 0; i < articulos.length; i++) {
    if (!articulos[i].salidaId) { continue; }
    total++;
    if (articulos[i].enCarro) { enCarro++; }
  }
  ponerTexto(porId("compra-encargos"), total === 0 ? "" : "Encargos " + enCarro + "/" + total);
}

function crearFilaCompra(pendiente, seccion) {
  const elemento = crear("li", "compra-articulo s-" + seccion.id);
  const boton = crearBoton("compra-fila", "alternarCarro", pendiente.id);
  boton.dataset.foco = "compra-" + pendiente.id;
  hacerMarcable(boton, pendiente.enCarro);
  const texto = crear("span", "texto");
  texto.append(
    crear("span", "nombre", productoPorId(pendiente.productoId).nombre),
    crear("span", "meta", textoCantidad(pendiente) + " · " + seccion.nombre),
    crearEtiquetas(pendiente)
  );
  boton.append(crearCaja(), texto);
  elemento.append(boton, crearBotonQuitar(pendiente));
  return elemento;
}
