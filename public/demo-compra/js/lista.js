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
  renderizarEscritura();
  ejecutarFrase(frase);
}

/* ---------- Sugerencias al escribir ---------- */
/* Lo escrito, si pide añadir una sola cosa; si no, null */
function ordenEscrita() {
  const ordenes = interpretarFrase(porId("texto-nuevo").value.trim());
  return ordenes.length === 1 && ordenes[0].nombre && !ordenes[0].quitando ? ordenes[0] : null;
}

function productosParaLoEscrito(nombre) {
  const busqueda = analizarBusqueda(nombre);
  if (!busqueda) { return []; }
  const propuestos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (!producto.retirado && coincideTexto(producto.nombre, busqueda.palabras)) { propuestos.push(producto); }
  }
  return propuestos.sort(compararNombre).slice(0, MAXIMO_AL_ESCRIBIR);
}

function crearOpcionAlEscribir(producto) {
  const boton = crearBoton("opcion-escrita", "apuntarEscrito", producto.id);
  boton.appendChild(crear("span", "", producto.nombre));
  if (pendienteDeProducto(producto.id)) { boton.appendChild(crear("span", "meta", "ya está en la lista")); }
  const fila = crear("li");
  fila.appendChild(boton);
  return fila;
}

function renderizarEscritura() {
  const orden = ordenEscrita();
  const productos = orden ? productosParaLoEscrito(orden.nombre) : [];
  const lista = porId("escribiendo");
  lista.replaceChildren();
  for (let i = 0; i < productos.length; i++) {
    lista.appendChild(crearOpcionAlEscribir(productos[i]));
  }
  lista.hidden = productos.length === 0;
  /* Con solo espacios no hay nada que añadir: sigue el escáner */
  porId("barra-anadir").classList.toggle("con-texto", porId("texto-nuevo").value.trim() !== "");
}

/* Se conserva la cantidad y el súper escritos; el nombre es el del producto elegido */
function apuntarEscrito(valor) {
  const orden = ordenEscrita();
  if (!orden) { return; }
  orden.nombre = productoPorId(valor).nombre;
  const campo = porId("texto-nuevo");
  campo.value = "";
  renderizarEscritura();
  const copia = iniciarCambio();
  const lineas = [];
  ejecutarAnadir(orden, lineas, null);
  terminarCambio();
  mostrarAviso("Añadido a la lista", lineas, copia);
  campo.focus();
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
    ponerEstado(existencia, "hay");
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
    lineas.push("Sin comprar: " + productoPorId(encargos[i].productoId).nombre + " (encargo de " + nombreDe(encargos[i].autor) + ")");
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
  renderizarCabeceraDeLista();
  renderizarSugerencias();
  renderizarBloques();
  renderizarListaVacia();
}

/* Cuántas cosas quedan, bajo el título, y cuántas lleva la cesta */
function renderizarCabeceraDeLista() {
  const total = pendientesDeTienda(ui.filtro).length;
  /* A cero no se dice nada: ya lo cuenta el estado vacío */
  ponerTexto(porId("cuenta-lista"), total === 0 ? "" : total + (total === 1 ? " cosa por comprar" : " cosas por comprar"));
  const enCarro = articulosEnCarro().length;
  porId("cesta-numero").textContent = String(enCarro);
  porId("cesta-numero").hidden = enCarro === 0;
  const detalle = enCarro === 0 ? "" : ", " + enCarro + " en el carro";
  porId("boton-menu-compra").setAttribute("aria-label", "Comprar y compartir" + detalle);
}

function renderizarFiltro() {
  const filtro = porId("filtro");
  const opciones = [TODOS].concat(TIENDAS);
  filtro.replaceChildren();
  for (let i = 0; i < opciones.length; i++) {
    const ficha = crearFicha("filtrar", opciones[i], "", ui.filtro === opciones[i]);
    ficha.appendChild(opciones[i] === TODOS ? crear("span", "", TODOS) : crearMarcaTienda(opciones[i], false));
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
  porId("boton-super-texto").replaceChildren(filtrado ?
    crearLineaConMarca("span", ui.filtro, true, "Solo", textoProductos(pendientesDeTienda(ui.filtro).length)) :
    "Súper: " + TODOS + total);
  porId("boton-super").classList.toggle("activo", filtrado);
  /* Sin nada apuntado no hay nada que filtrar */
  porId("acciones-lista").hidden = !filtrado && datos.pendientes.length === 0;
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
  const estimado = sinPrecio === articulos.length ? "sin precio" : formatearPrecio(suma) + " · " + sinPrecio + " sin precio";
  total.textContent = "Estimado: " + estimado + " (precios de ejemplo)";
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
}

function renderizarListaVacia() {
  const contenedor = porId("lista-vacia");
  contenedor.replaceChildren();
  if (pendientesDeTienda(ui.filtro).length > 0) { return; }
  if (ui.filtro !== TODOS) {
    const verTodo = crearBoton("boton boton-borde", "filtrar", TODOS, "Ver todos los súper");
    contenedor.appendChild(crearEstadoVacio(ICONO_MARCA, "Nada pendiente en " + ui.filtro, "En los demás puede quedar algo.", verTodo));
    return;
  }
  contenedor.appendChild(crearEstadoVacio(ICONO_CARRO, "No falta nada", "Escribe abajo o toca la estrella de arriba.", null));
}

function crearTituloBloque(grupo) {
  const titulo = crear("h2", "bloque-titulo");
  titulo.append(crearMarcaTienda(grupo.tienda, true), crear("span", "bloque-total", textoProductos(grupo.total)));
  return titulo;
}

/* La cabecera de cada pasillo lo pliega o lo despliega */
function crearCabeceraDePasillo(grupo, abierta) {
  const boton = crearBoton("pasillo-cabecera", "plegar", grupo.seccion.id);
  boton.dataset.foco = "plegar-" + grupo.seccion.id;
  boton.setAttribute("aria-expanded", String(abierta));
  boton.append(crear("span", "pasillo-nombre", grupo.seccion.nombre),
    crear("span", "pasillo-total", String(grupo.articulos.length)), crearIcono(ICONO_FLECHA, 22, "flecha"));
  const titulo = crear("h2", "pasillo-rotulo");
  titulo.appendChild(boton);
  return titulo;
}

function crearPasillo(grupo) {
  const abierta = !ui.plegadas[grupo.seccion.id];
  const pasillo = crear("div", "grupo-pasillo");
  const baldosas = crear("ul", "baldosas");
  baldosas.hidden = !abierta;
  for (let i = 0; i < grupo.articulos.length; i++) {
    baldosas.appendChild(crearFila(grupo.articulos[i]));
  }
  pasillo.append(crearCabeceraDePasillo(grupo, abierta), baldosas);
  return pasillo;
}

function plegar(seccion) {
  ui.plegadas[seccion] = !ui.plegadas[seccion];
  renderizar();
}

/* Si la foto no carga no se pone ningún dibujo en su lugar */
function crearHuecoSinFoto() {
  const hueco = crear("span");
  hueco.hidden = true;
  return hueco;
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
    etiquetas.appendChild(crearEtiqueta("etiqueta-encargo", ICONO_ENCARGO, "Encargo de " + nombreDe(pendiente.autor)));
  }
  if (pendiente.sinEnviar) { etiquetas.appendChild(crearEtiquetaSinEnviar()); }
  return etiquetas;
}

function crearFila(pendiente) {
  const producto = productoPorId(pendiente.productoId);
  const fila = crear("li", pendiente.enCarro ? "baldosa deslizable en-carro" : "baldosa deslizable");
  const casilla = crearCasilla("alternarCarro", pendiente.id, pendiente.enCarro, "En el carro: " + producto.nombre);
  const detalle = crearBoton("detalle", "abrirDetalle", pendiente.id);
  const texto = crear("span", "texto");
  const meta = crear("span", "meta linea-con-marca");
  /* Con todos los supermercados a la vez, cada una dice cuál es el suyo */
  meta.appendChild(crear("span", "", textoCantidad(pendiente)));
  if (ui.filtro === TODOS) { meta.appendChild(crearMarcaTienda(pendiente.tienda, true)); }
  texto.append(crear("span", "nombre", producto.nombre), meta, crearEtiquetas(pendiente));
  detalle.setAttribute("aria-haspopup", "dialog");
  detalle.append(texto, crear("span", "solo-lectores", ". Ver ficha: cantidad, prioridad y quitar de la lista"));
  const piezas = [casilla];
  const foto = fotoEnListaYCasa(producto);
  if (foto) { piezas.push(crearFoto(foto, "baldosa-foto", crearHuecoSinFoto)); }
  piezas.push(detalle);
  fila.appendChild(crearFrenteDeslizable(pendiente, piezas));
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

/* ---------- Sugerencias: queda poco, recordatorios y temporada ---------- */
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
  const sugerencias = recordatorios.concat(pocas);
  const deTemporada = sugerenciaDeTemporada(sugerencias);
  return deTemporada ? sugerencias.concat(deTemporada) : sugerencias;
}

/* Tiene que empezar por la palabra: el zumo de naranja o el yogur de fresa no son fruta de temporada */
function seLlamaComo(producto, palabras) {
  const nombre = sinPlural(producto.nombre) + " ";
  for (let i = 0; i < palabras.length; i++) {
    if (nombre.startsWith(sinPlural(palabras[i]) + " ")) { return true; }
  }
  return false;
}

/* Algo que la familia ha comprado alguna vez, pero no últimamente, y que no está apuntado ni en casa */
function sePuedeProponerDeTemporada(producto) {
  if (producto.retirado || pendienteDeProducto(producto.id)) { return false; }
  if (producto.seccion !== "fruta" && producto.seccion !== SIN_CLASIFICAR) { return false; }
  const existencia = existenciaDe(producto.id);
  if (existencia && estadoDe(existencia) === "hay") { return false; }
  const dias = diasDeCompra(producto.id);
  return dias.length > 0 && dias[0] >= DIAS_SIN_COMPRAR_LO_DE_TEMPORADA;
}

function yaSeSugiere(sugerencias, producto) {
  for (let i = 0; i < sugerencias.length; i++) {
    if (sugerencias[i].producto.id === producto.id) { return true; }
  }
  return false;
}

/* El primer producto de la familia, en el orden de la tabla, que esté en temporada y se pueda proponer */
function productoDeTemporada(mes, otras) {
  for (let i = 0; i < PRODUCTOS_DE_TEMPORADA.length; i++) {
    if (!PRODUCTOS_DE_TEMPORADA[i].meses.includes(mes)) { continue; }
    for (let j = 0; j < datos.productos.length; j++) {
      const producto = datos.productos[j];
      if (seLlamaComo(producto, PRODUCTOS_DE_TEMPORADA[i].palabras) && sePuedeProponerDeTemporada(producto) &&
          !yaSeSugiere(otras, producto)) {
        return producto;
      }
    }
  }
  return null;
}

/*
 * Como mucho una, sin repetir lo que ya se sugiere por otra cosa. Descartarla no trae otra en su lugar: la
 * elegida no depende de lo descartado
 */
function sugerenciaDeTemporada(otras) {
  const hoy = sumarDias(0);
  const producto = productoDeTemporada(mesDeFecha(hoy), otras);
  if (!producto) { return null; }
  return {
    clave: "temporada-" + producto.id + "-" + hoy.slice(0, 7), producto: producto,
    texto: "Es temporada de " + minusculaInicial(producto.nombre) + ". ¿Apuntar?"
  };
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
  const boton = crearBoton("boton boton-sugerencias", "alternarSugerencias", undefined, "Sugerencias (" + total + ")");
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
  pintarCompraVacia(articulos.length === 0);
  renderizarContadorEncargos(articulos);
}

/* Sin pendientes no hay cabecera ni contador: solo el aviso y el botón de volver */
function pintarCompraVacia(vacia) {
  porId("compra-cabecera").hidden = vacia;
  porId("compra-vacio").hidden = !vacia;
  ponerTexto(porId("compra-vacio-nota"), ui.filtro === TODOS ? "La lista está al día." : "Nada pendiente en " + ui.filtro + ".");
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
  const elemento = crear("li", "compra-articulo deslizable s-" + seccion.id);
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
  elemento.appendChild(crearFrenteDeslizable(pendiente, [boton]));
  return elemento;
}
