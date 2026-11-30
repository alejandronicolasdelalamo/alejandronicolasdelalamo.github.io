"use strict";
/* "Precios" de la pestaña Precios en pantalla: elegir súper y mirar su catálogo de precios normales */

const PREFIJO_DE_PAGINAS_DE_CATALOGO = "catalogo-";
const FILAS_DE_CATALOGO_POR_TANDA = 30;
const NOMBRE_DE_LO_SIN_CLASIFICAR = "Otros";
/* Lo que se está mirando. No se guarda. "porMedida": las más baratas por kilo, litro o unidad primero */
const vistaDeCatalogo = { cadena: null, categoria: TODAS_LAS_CATEGORIAS, porMedida: false };

/* La cadena del súper elegido, o null si no tiene catálogo (o no hay ninguno elegido) */
function cadenaDeCatalogo(tienda) {
  const posicion = posicionPor(CADENAS_EXTERNAS, "tienda", tienda);
  const cadena = posicion >= 0 ? CADENAS_EXTERNAS[posicion].id : null;
  return CADENAS_CON_PRECIOS.includes(cadena) ? cadena : null;
}

/* ---------- Elegir súper ---------- */
function crearBotonDeSuperConCatalogo(tienda) {
  const boton = crearBoton("fila-compacta catalogo-elegir", "filtrarOfertas", tienda);
  const cuerpo = crear("span", "fila-compacta-cuerpo");
  cuerpo.append(crearMarcaTienda(tienda, true), crear("span", "fila-compacta-meta", "Ver todos sus precios"));
  boton.appendChild(cuerpo);
  const elemento = crear("li");
  elemento.appendChild(boton);
  return elemento;
}

function piezasParaElegirSuper(tienda) {
  const lista = crear("ul", "filas");
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    lista.appendChild(crearBotonDeSuperConCatalogo(tiendaDeCadena(CADENAS_CON_PRECIOS[i])));
  }
  const sinCatalogo = tienda === TODOS || tienda === "Carrefour" ? "Carrefour" : tienda;
  return [crear("h2", "catalogo-titulo", "¿De qué súper?"), lista,
    crear("p", "nota separado", sinCatalogo + ": no tenemos su catálogo.")];
}

/* ---------- Catálogo ---------- */
function filaDeCatalogo(entrada) {
  const precio = entrada.precio;
  return {
    clave: FILA_EXTERNA + SEPARADOR_DE_TIPO + claveDePrecio(precio), nombre: precio.nombre,
    tienda: tiendaDeCadena(precio.cadena), foto: urlDeFoto(precio),
    fotoDelProducto: urlCompartidaDeCatalogo(precio),
    resumen: {
      importe: formatearPrecio(precio.precio),
      unidad: entrada.porMedida ? textoImportePorMedida(entrada.porMedida) : null,
      dudoso: esAntiguo(precio.fecha), etiqueta: null, comprar: 1, efectivo: false
    }
  };
}

/* Se mira un solo súper: su logo está arriba */
function crearFilaDeCatalogo(entrada) {
  return crearFilaDeOferta(Object.assign(filaDeCatalogo(entrada), { sinMarca: true }));
}

/* Lo que hay que saber antes de mirar los precios, o "" */
function textoDeEstadoDeCatalogo(cadena) {
  const cargado = catalogos.cargados[cadena];
  const fallido = Boolean(catalogos.fallidos[cadena]);
  if (!cargado) { return fallido ? "No se han podido descargar los precios. Hace falta conexión." : "Descargando precios…"; }
  if (!cargado.publicacion) { return "Todavía no hay precios publicados."; }
  const dias = diasDesde(cargado.publicacion.fecha);
  const avisos = [];
  if (fallido) { avisos.push("Sin conexión: precios guardados."); }
  if (dias > DIAS_DE_CATALOGO_VIEJO) { avisos.push("Son de hace " + dias + " días: pueden haber cambiado."); }
  return avisos.join(" ");
}

function textoDePieDeCatalogo(publicacion) {
  const origen = publicacion.fuente === FUENTE_INVENTADA ? "Precios inventados de ejemplo" : "OpenCesta, ODbL";
  return origen + " · precios del " + diaYMesDe(publicacion.fecha) + " (zona " + publicacion.zona + ")";
}

function nombreDeCategoria(categoria) {
  if (categoria === TODAS_LAS_CATEGORIAS) { return "Todo"; }
  return categoria === SIN_CLASIFICAR ? NOMBRE_DE_LO_SIN_CLASIFICAR : nombreDeSeccion(categoria);
}

function pintarCategorias(entradas) {
  const categorias = [TODAS_LAS_CATEGORIAS].concat(categoriasDeCatalogo(entradas));
  const fichas = [];
  for (let i = 0; i < categorias.length; i++) {
    const nombre = nombreDeCategoria(categorias[i]);
    const ficha = crearFicha("elegirCategoriaDeCatalogo", categorias[i], nombre, vistaDeCatalogo.categoria === categorias[i]);
    ficha.dataset.foco = "categoria-" + categorias[i];
    fichas.push(ficha);
  }
  porId("catalogo-categorias").replaceChildren(...fichas);
}

/* Con algo escrito se puede además buscar lo mismo en todos los súper */
function pintarBuscarEnTodos(texto) {
  const boton = porId("catalogo-buscar-en-todos");
  boton.hidden = texto === "";
  boton.textContent = "Buscar «" + texto + "» en todos los súper";
}

/* Solo la lista y su cuenta: el campo de búsqueda no se toca mientras se escribe */
function pintarListaDeCatalogo() {
  const cargado = catalogos.cargados[vistaDeCatalogo.cadena];
  if (!cargado) { return; }
  const escrito = porId("busqueda-texto").value.trim();
  pintarBuscarEnTodos(escrito);
  let entradas = filtrarCatalogo(cargado.entradas, escrito, vistaDeCatalogo.categoria);
  if (vistaDeCatalogo.porMedida) { entradas = ordenadasPorMedida(entradas); }
  ponerTexto(porId("catalogo-cuenta"), entradas.length === 0 ? "Ningún producto coincide." : textoProductos(entradas.length));
  porId("catalogo-lista").replaceChildren(crearListaPaginada(PREFIJO_DE_PAGINAS_DE_CATALOGO + vistaDeCatalogo.cadena,
    "precios", entradas, crearFilaDeCatalogo, FILAS_DE_CATALOGO_POR_TANDA));
}

function pintarCatalogo(cadena) {
  const cargado = catalogos.cargados[cadena];
  const hayPrecios = Boolean(cargado) && cargado.entradas.length > 0;
  ponerTexto(porId("catalogo-estado"), textoDeEstadoDeCatalogo(cadena));
  porId("catalogo-reintentar").hidden = !catalogos.fallidos[cadena];
  porId("catalogo-contenido").hidden = !hayPrecios;
  if (!hayPrecios) { return; }
  pintarCategorias(cargado.entradas);
  porId("catalogo-orden").setAttribute("aria-pressed", String(vistaDeCatalogo.porMedida));
  porId("catalogo-nota-orden").hidden = !vistaDeCatalogo.porMedida;
  porId("catalogo-pie").textContent = textoDePieDeCatalogo(cargado.publicacion);
  pintarListaDeCatalogo();
}

/* Al cambiar de súper se empieza sin categoría */
function cambiarDeCatalogo(cadena) {
  if (vistaDeCatalogo.cadena === cadena) { return; }
  vistaDeCatalogo.cadena = cadena;
  vistaDeCatalogo.categoria = TODAS_LAS_CATEGORIAS;
  porId("catalogo-lista").replaceChildren();
  olvidarPaginas(PREFIJO_DE_PAGINAS_DE_CATALOGO);
}

function renderizarPreciosNormales() {
  const sincronizado = estaSincronizado();
  const cadena = cadenaDeCatalogo(ui.ofertasTienda);
  const mirando = sincronizado && cadena !== null;
  porId("catalogo-super").hidden = !mirando;
  porId("catalogo-elegir").hidden = mirando;
  if (!sincronizado) {
    porId("catalogo-elegir").replaceChildren(crear("p", "vacio", "Los precios se ven al conectar con la familia."));
  } else if (!mirando) {
    porId("catalogo-elegir").replaceChildren(...piezasParaElegirSuper(ui.ofertasTienda));
  } else {
    cambiarDeCatalogo(cadena);
    asegurarCatalogo(cadena);
    pintarCatalogo(cadena);
  }
}

/* Si mientras se escribe en el campo de búsqueda lo que se filtra es el catálogo */
function catalogoALaVista() {
  return !ui.busqueda && vistaDePrecios.elegida === VISTA_PRECIOS && estaSincronizado() &&
    cadenaDeCatalogo(ui.ofertasTienda) !== null;
}

/* ---------- Acciones ---------- */
function alFiltrarCatalogo() {
  olvidarPaginas(PREFIJO_DE_PAGINAS_DE_CATALOGO);
  pintarListaDeCatalogo();
}

function elegirCategoriaDeCatalogo(categoria) {
  vistaDeCatalogo.categoria = categoria;
  olvidarPaginas(PREFIJO_DE_PAGINAS_DE_CATALOGO);
  renderizar();
}

function alternarOrdenDeCatalogo() {
  vistaDeCatalogo.porMedida = !vistaDeCatalogo.porMedida;
  olvidarPaginas(PREFIJO_DE_PAGINAS_DE_CATALOGO);
  renderizar();
}

function reintentarCatalogo() {
  volverAComprobarCatalogos();
  renderizar();
}
