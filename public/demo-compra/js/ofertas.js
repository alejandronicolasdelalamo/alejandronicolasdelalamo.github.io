"use strict";
/* Pestaña Precios: Precios, Ofertas (Para ti y Todas) y Comparar, el súper, los folletos y la hoja de una oferta */

const COMPARACIONES_POR_TANDA = 20;
const VALOR_TEXTO_LIBRE = "";
const FILAS_DE_OFERTAS_DE_ENTRADA = 20;
const PESTANA_PARA_TI = "paraTi";
const PESTANA_TODAS = "todas";
const VISTA_PRECIOS = "precios";
const VISTA_OFERTAS = "ofertas";
const VISTA_COMPARAR = "comparar";
/* Lo que está a la vista. No se guarda */
const vistaDePrecios = { elegida: VISTA_PRECIOS };
const pestanaDeOfertas = { elegida: PESTANA_PARA_TI };

/* ---------- Filtros: súper y, en el catálogo, categoría y orden ---------- */
function renderizarTiendasDeOfertas() {
  const contenedor = porId("ofertas-tiendas");
  const opciones = [TODOS].concat(TIENDAS);
  contenedor.replaceChildren();
  for (let i = 0; i < opciones.length; i++) {
    const ficha = crearFicha("filtrarOfertas", opciones[i], "", ui.ofertasTienda === opciones[i]);
    ficha.appendChild(opciones[i] === TODOS ? crear("span", "", TODOS) : crearMarcaTienda(opciones[i], false));
    contenedor.appendChild(ficha);
  }
}

/* La categoría y el orden solo cuentan mientras se mira un catálogo */
function textosDeFiltrosDeCatalogo() {
  const textos = [];
  if (!catalogoALaVista()) { return textos; }
  if (vistaDeCatalogo.categoria !== TODAS_LAS_CATEGORIAS) { textos.push(nombreDeCategoria(vistaDeCatalogo.categoria)); }
  if (vistaDeCatalogo.porMedida) { textos.push("más barato por kg/L"); }
  return textos;
}

/* Nada filtra a escondidas: lo puesto se ve en las tres pestañas, con el logo del súper una sola vez */
function renderizarFiltroActivo() {
  const hayTienda = ui.ofertasTienda !== TODOS;
  const textos = textosDeFiltrosDeCatalogo();
  const total = (hayTienda ? 1 : 0) + textos.length;
  porId("filtro-activo").hidden = total === 0;
  porId("filtros-numero").hidden = total === 0;
  porId("filtros-numero").textContent = String(total);
  const piezas = [];
  if (hayTienda) { piezas.push(crearLineaConMarca("span", ui.ofertasTienda, false, "Solo")); }
  if (textos.length > 0) { piezas.push(crear("span", "", textos.join(" · "))); }
  porId("filtro-activo-texto").replaceChildren(...piezas);
}

function abrirFiltrosDePrecios() {
  abrirMenu("filtros-precios", "boton-filtros");
}

function filtrarOfertas(tienda) {
  ui.ofertasTienda = tienda;
  ui.comparacionesVisibles = COMPARACIONES_POR_TANDA;
  limpiarCampoDeBusqueda();
  renderizar();
}

function quitarFiltrosDePrecios() {
  vistaDeCatalogo.categoria = TODAS_LAS_CATEGORIAS;
  vistaDeCatalogo.porMedida = false;
  filtrarOfertas(TODOS);
}

/* ---------- Para ti y Todas ---------- */
/* Primero las de la familia; de fuera, lo que interesa y, en Todas, también el resto. Sin precios normales */
function filasDeLaListaDeOfertas(conTodas) {
  const filas = [];
  const familiares = ofertasVigentes(ui.ofertasTienda);
  for (let i = 0; i < familiares.length; i++) {
    filas.push(filaDeOfertaFamiliar(familiares[i]));
  }
  const clasificadas = clasificarItems(ofertasDeFueraDelFiltro());
  const entradas = clasificadas.lista.concat(clasificadas.interesan, conTodas ? clasificadas.resto : []);
  for (let i = 0; i < entradas.length; i++) {
    filas.push(filaDeItemExterno(entradas[i].item));
  }
  /* Con un solo súper, su logo ya está arriba: no se repite en cada fila */
  for (let i = 0; i < filas.length; i++) {
    filas[i].sinMarca = ui.ofertasTienda !== TODOS;
  }
  return filas;
}

function piezasDeListaDeOfertas(conTodas) {
  const filas = filasDeLaListaDeOfertas(conTodas);
  const piezas = [];
  const aviso = textoDePublicacionVieja();
  if (aviso) { piezas.push(crear("p", "busqueda-aviso", aviso)); }
  if (filas.length === 0) {
    piezas.push(crear("p", "vacio", conTodas ? "No hay ofertas ahora." : "Nada para ti ahora. Mira en Todas."));
  } else {
    const clave = conTodas ? PESTANA_TODAS : PESTANA_PARA_TI;
    piezas.push(crearListaPaginada(clave, "ofertas", filas, crearFilaDeOferta, FILAS_DE_OFERTAS_DE_ENTRADA));
  }
  if (!estaSincronizado()) {
    piezas.push(crear("p", "nota separado", "Las ofertas de las webs se ven al conectar con la familia."));
  }
  return piezas;
}

function marcarSegmento(grupo, elegido) {
  const botones = porId(grupo).querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === elegido));
  }
}

function renderizarPestanaDeOfertas() {
  const elegida = pestanaDeOfertas.elegida;
  marcarSegmento("ofertas-pestanas", elegida);
  porId("ofertas-extras").hidden = elegida !== PESTANA_TODAS;
  porId("ofertas-lista").replaceChildren(...piezasDeListaDeOfertas(elegida === PESTANA_TODAS));
  renderizarBotonDeOcultadas();
}

/* Lo que se pinta en cada vista: [zona, función] */
function zonasDePrecios() {
  return {
    [VISTA_PRECIOS]: ["precios-normales", renderizarPreciosNormales],
    [VISTA_OFERTAS]: ["ofertas-zona", renderizarPestanaDeOfertas],
    [VISTA_COMPARAR]: ["comparar", renderizarComparacion]
  };
}

function renderizarVistaDePrecios() {
  const elegida = vistaDePrecios.elegida;
  const zonas = zonasDePrecios();
  marcarSegmento("precios-vistas", elegida);
  const vistas = Object.keys(zonas);
  for (let i = 0; i < vistas.length; i++) {
    porId(zonas[vistas[i]][0]).hidden = vistas[i] !== elegida;
  }
  zonas[elegida][1]();
}

function elegirVistaDePrecios(vista) {
  limpiarCampoDeBusqueda();
  vistaDePrecios.elegida = vista;
  ocultarAviso();
  renderizar();
}

function elegirPestanaOfertas(pestana) {
  pestanaDeOfertas.elegida = pestana;
  ocultarAviso();
  renderizar();
}

/* ---------- Añadir a la lista ---------- */
/* El producto va con la unidad de siempre y en el súper de la oferta */
function anadirOferta(valor) {
  const oferta = buscarPorId(datos.ofertas, valor);
  if (!oferta) { return; }
  cerrarDetalle();
  const copia = iniciarCambio();
  const enlazado = oferta.productoId ? productoPorId(oferta.productoId) : null;
  /* Aunque esté borrado: al apuntarlo se recupera, en vez de crear otro igual */
  const producto = enlazado || obtenerProducto(conMayuscula(oferta.nombre));
  anadirALaLista(producto, oferta.tienda, copia);
}

/* Acaba el cambio ya abierto y lo cuenta. Sin súper, manda el de costumbre del producto */
function anadirALaLista(producto, tienda, copia) {
  const pedido = pedidoDe(producto);
  const pendiente = anadirPendiente(tienda ? Object.assign(pedido, { tienda: tienda }) : pedido);
  terminarCambio();
  mostrarAviso("Añadido a la lista", [lineaPendiente(pendiente)], copia);
}

/* ---------- Folletos ---------- */
/* No cambian nunca: se pintan al abrir la app */
function renderizarFolletos() {
  const lista = porId("folletos-lista");
  for (let i = 0; i < FOLLETOS.length; i++) {
    const enlace = crear("a", "boton boton-borde boton-ancho folleto");
    enlace.href = FOLLETOS[i].url;
    enlace.target = "_blank";
    enlace.rel = "noopener noreferrer";
    enlace.appendChild(crearLineaConMarca("span", FOLLETOS[i].tienda, true, null, FOLLETOS[i].texto));
    const fila = crear("li");
    fila.appendChild(enlace);
    lista.appendChild(fila);
  }
}

function renderizarOfertas() {
  renderizarZonaDeBusqueda();
  if (ui.busqueda) { return; }
  renderizarTiendasDeOfertas();
  renderizarVistaDePrecios();
  porId("filtros-de-catalogo").hidden = !catalogoALaVista();
  renderizarFiltroActivo();
}

/* ---------- Hoja de una oferta ---------- */
function productosParaOferta(enlazado) {
  const productos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado || datos.productos[i].id === enlazado) { productos.push(datos.productos[i]); }
  }
  productos.sort(compararNombre);
  return [{ id: VALOR_TEXTO_LIBRE, nombre: "Otra cosa (escríbela)" }].concat(productos);
}

function pintarFinDeOferta() {
  const contenedor = porId("oferta-fines");
  contenedor.replaceChildren();
  for (let i = 0; i < FINES_DE_OFERTA.length; i++) {
    const fin = FINES_DE_OFERTA[i];
    const ficha = crearFicha("elegirFinDeOferta", fin.id, fin.nombre, ui.oferta.fin === fin.id);
    contenedor.appendChild(ficha);
  }
  porId("oferta-zona-fecha").hidden = ui.oferta.fin !== FIN_OTRA_FECHA;
}

function elegirFinDeOferta(valor) {
  ui.oferta.fin = valor;
  pintarFinDeOferta();
  porId("oferta-fines").querySelector('[data-valor="' + valor + '"]').focus();
}

/* La fecha que corresponde a la ficha elegida, o "" si falta */
function fechaDeFinElegida() {
  if (ui.oferta.fin === FIN_OTRA_FECHA) { return porId("oferta-hasta").value; }
  if (ui.oferta.fin === FIN_DOMINGO) { return finDeSemana(); }
  const fin = buscarPorId(FINES_DE_OFERTA, ui.oferta.fin);
  return fin ? sumarDias(fin.dias) : "";
}

function textoDeImporte(importe) {
  return importe === null ? "" : importe.toFixed(2).replace(".", ",");
}

/* Sin oferta, la hoja sale vacía para apuntar una nueva; una sin id sale rellena pero todavía no existe */
function abrirHojaDeOferta(oferta) {
  ocultarAviso();
  const yaExiste = Boolean(oferta && oferta.id);
  const enlazado = oferta && oferta.productoId && productoPorId(oferta.productoId) ? oferta.productoId : null;
  ui.oferta = {
    id: oferta ? oferta.id : null, desde: oferta ? oferta.desde : null, fin: oferta ? FIN_OTRA_FECHA : null,
    origen: oferta ? origenDeOferta(oferta, null) : {}
  };
  porId("oferta-titulo").textContent = yaExiste ? "Cambiar oferta" : "Apuntar una oferta";
  crearOpciones(porId("oferta-producto"), productosParaOferta(enlazado), enlazado || VALOR_TEXTO_LIBRE);
  porId("oferta-nombre").value = oferta ? oferta.nombre : "";
  porId("oferta-zona-nombre").hidden = enlazado !== null;
  const porDefecto = ui.ofertasTienda === TODOS ? TIENDA_INICIAL : ui.ofertasTienda;
  crearOpciones(porId("oferta-tienda"), opcionesDeTienda(), oferta ? oferta.tienda : porDefecto);
  porId("oferta-precio").value = textoDeImporte(oferta ? oferta.precio : null);
  porId("oferta-antes").value = textoDeImporte(oferta ? oferta.precioAntes : null);
  porId("oferta-condicion").value = oferta && oferta.condicion ? oferta.condicion : "";
  porId("oferta-contenido").value = textoContenido(oferta ? oferta.contenido : null);
  porId("oferta-hasta").value = oferta ? oferta.hasta : "";
  porId("oferta-hasta").min = textoDeFecha(HOY);
  porId("oferta-error").hidden = true;
  porId("oferta-borrar").hidden = !yaExiste;
  pintarFinDeOferta();
  porId("oferta").showModal();
}

function abrirOfertaNueva() {
  abrirHojaDeOferta(null);
}

function editarOferta(valor) {
  const oferta = buscarPorId(datos.ofertas, valor);
  if (!oferta) { return; }
  cerrarDetalle();
  abrirHojaDeOferta(oferta);
}

function alElegirProductoDeOferta() {
  const id = porId("oferta-producto").value;
  porId("oferta-zona-nombre").hidden = id !== VALOR_TEXTO_LIBRE;
  porId("oferta-nombre").value = id === VALOR_TEXTO_LIBRE ? "" : productoPorId(id).nombre;
}

function leerHojaDeOferta() {
  const escrito = porId("oferta-contenido").value.trim();
  return Object.assign({}, ui.oferta.origen, {
    id: ui.oferta.id, desde: ui.oferta.desde, nombre: porId("oferta-nombre").value,
    productoId: porId("oferta-producto").value || null, tienda: porId("oferta-tienda").value,
    precio: leerImporte(porId("oferta-precio").value), precioAntes: leerImporte(porId("oferta-antes").value),
    condicion: porId("oferta-condicion").value, contenido: leerContenido(escrito), contenidoEscrito: escrito,
    hasta: fechaDeFinElegida()
  });
}

function enviarOferta(evento) {
  evento.preventDefault();
  const borrador = leerHojaDeOferta();
  const error = borrador.contenidoEscrito && !borrador.contenido ? ERROR_DE_CONTENIDO : errorDeOferta(borrador);
  porId("oferta-error").hidden = error === null;
  porId("oferta-error").textContent = error || "";
  if (error) { return; }
  cerrarHoja("oferta");
  const copia = iniciarCambio();
  const oferta = guardarOferta(borrador);
  terminarCambio();
  mostrarAviso(borrador.id ? "Oferta cambiada" : "Oferta apuntada",
    [oferta.nombre + " · " + oferta.tienda + " · " + textoFinDeOferta(oferta)], copia);
}

async function pedirBorrarOferta() {
  const id = ui.oferta.id;
  if (!await preguntar("¿Borrar la oferta?", "Dejará de verla toda la familia.", "Sí, borrar")) { return; }
  const oferta = buscarPorId(datos.ofertas, id);
  cerrarHoja("oferta");
  if (!oferta) { return; }
  const copia = iniciarCambio();
  quitarPorId(datos.ofertas, id);
  terminarCambio();
  enfocarEncabezado();
  mostrarAviso("Oferta borrada", [oferta.nombre + " · " + oferta.tienda], copia);
}
