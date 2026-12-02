"use strict";
/*
 * La hoja de Comparar: sin vincular nada, lo que cada súper tiene igual o parecido a lo que se está mirando,
 * y debajo lo que ha visto la familia y sus ofertas
 */

/* En el orden en que se enseñan */
const CADENAS_DE_COMPARAR = ["mercadona", "dia", "ahorramas"];
const NOTA_SIN_CATALOGOS = "No se han podido descargar los precios de los súper.";
const NOTA_PREPARANDO = "Preparando precios…";
const LADO_DE_FOTO_EN_FILA_COMPACTA = 44;

/*
 * Lo que se está comparando: { titulo, productoId, item, nombre }. Con "item" se parte de esa oferta o precio;
 * sin él, del producto o, si tampoco lo hay, del nombre
 */
let comparando = null;

/* ---------- Abrir ---------- */
function abrirHojaDeEquivalentes(peticion) {
  comparando = peticion;
  ocultarAviso();
  asegurarCatalogos();
  porId("comparar-oferta-titulo").textContent = peticion.titulo;
  pintarEquivalentes();
  porId("comparar-oferta").showModal();
  porId("comparar-oferta").scrollTop = 0;
}

function compararProducto(productoId) {
  const producto = productoPorId(productoId);
  if (!producto) { return; }
  abrirHojaDeEquivalentes({ titulo: producto.nombre, productoId: productoId, item: null, nombre: producto.nombre });
}

/* Desde una oferta, una fila de catálogo, un resultado del buscador o un parecido */
function abrirComparar(clave) {
  const item = itemPorClave(clave);
  if (!item) { return; }
  const producto = productoDeItem(item);
  abrirHojaDeEquivalentes({
    titulo: producto ? producto.nombre : item.nombre, productoId: producto ? producto.id : null, item: item,
    nombre: item.nombre
  });
}

/* Una oferta apuntada por la familia que no es de ningún producto suyo */
function compararOferta(id) {
  const oferta = buscarPorId(datos.ofertas, id);
  if (!oferta) { return; }
  const porMedida = oferta.precio !== null && oferta.contenido ?
    { importe: precioPorMedida(oferta.precio, oferta.contenido), medida: oferta.contenido.medida } : null;
  const item = {
    clave: "o-" + id, cadena: cadenaDeCatalogo(oferta.tienda) || "oferta", sku: "o-" + id.replace(/[^A-Za-z0-9_.-]/g, "-").slice(0, 38),
    nombre: oferta.nombre, marca: null, precio: oferta.precio, porMedida: porMedida, ean: null
  };
  abrirHojaDeEquivalentes({ titulo: oferta.nombre, productoId: null, item: item, nombre: oferta.nombre });
}

/* Lo escrito en el buscador, sin elegir ningún producto */
function compararBusqueda() {
  if (!ui.busqueda) { return; }
  const nombre = nombreDeBusqueda(ui.busqueda.consulta.escrito);
  abrirHojaDeEquivalentes({ titulo: nombre, productoId: null, item: null, nombre: nombre });
}

/* La ficha está abierta debajo: la comparación va encima */
function compararDesdeFicha() {
  compararProducto(ui.hoja.productoId);
}

/* ---------- Qué se enseña (sin DOM) ---------- */
function origenDeLoComparado(indice) {
  const item = comparando.item;
  if (item) {
    return origenDeSuelto(indice, {
      cadena: item.cadena, sku: item.sku || item.clave, nombre: item.nombre, marca: item.marca || "",
      precio: item.precio, porMedida: item.porMedida || null, ean: item.ean || ""
    });
  }
  const producto = comparando.productoId ? productoPorId(comparando.productoId) : null;
  return producto ? origenDeProducto(indice, producto) : fichaPorNombre(indice, comparando.nombre);
}

/* Lo que la familia ya ha vinculado va con "Mismo producto", aunque la app no lo habría juntado */
function ponerVinculados(grupos, indice, origen, producto) {
  const vinculadas = producto ? fichasVinculadas(indice, producto) : {};
  const cadenas = Object.keys(vinculadas);
  for (let i = 0; i < cadenas.length; i++) {
    const ficha = vinculadas[cadenas[i]];
    if (idDeFicha(ficha) === idDeFicha(origen)) { continue; }
    const grupo = grupos[cadenas[i]];
    grupo.mismos = [ficha].concat(sinFicha(grupo.mismos, ficha));
    grupo.parecidos = sinFicha(grupo.parecidos, ficha);
  }
}

function sinFicha(fichas, quitada) {
  const quedan = [];
  for (let i = 0; i < fichas.length; i++) {
    if (fichas[i].sku !== quitada.sku) { quedan.push(fichas[i]); }
  }
  return quedan;
}

/* La que se mira (si es un producto concreto) y todas las que salen */
function fichasALaVista(origen, grupos) {
  let fichas = origen.porNombre ? [] : [origen];
  for (let i = 0; i < CADENAS_DE_COMPARAR.length; i++) {
    const grupo = grupos[CADENAS_DE_COMPARAR[i]];
    fichas = fichas.concat(grupo.mismos, grupo.parecidos);
  }
  return fichas;
}

function textoDeTamano(ficha) {
  if (!ficha.medida) { return "Tamaño sin dato"; }
  if (ficha.medida === MEDIDA_LAVADO) { return formatearNumero(Math.round(ficha.cantidad)) + " lavados"; }
  if (ficha.medida === "ud") { return formatearNumero(Math.round(ficha.cantidad)) + " ud"; }
  const enPequeno = ficha.cantidad < 1;
  const cantidad = Math.round((enPequeno ? ficha.cantidad * 1000 : ficha.cantidad * 100)) / (enPequeno ? 1 : 100);
  const unidades = ficha.medida === "kg" ? ["g", "kg"] : ["ml", "L"];
  return formatearNumero(cantidad) + " " + unidades[enPequeno ? 0 : 1];
}

const MEDIDA_EN_PRECIO = { kg: "kg", litro: "L", ud: "ud", lavado: "lavado" };

function textoDePrecioPorMedida(ficha) {
  return ficha.medida ? formatearPrecio(ficha.importe) + "/" + MEDIDA_EN_PRECIO[ficha.medida] : "";
}

/* ---------- Pantalla ---------- */
function estaVinculada(ficha, producto) {
  return Boolean(producto && producto.enlacesExternos && producto.enlacesExternos[ficha.cadena] === ficha.sku);
}

/* "2,15 € · 500 g · 4,30 €/kg" */
function crearPreciosDeEquivalente(ficha) {
  const precios = crear("span", "equivalente-precios");
  precios.appendChild(crear("span", "precio", formatearPrecio(ficha.precio.precio)));
  precios.appendChild(crear("span", "", textoDeTamano(ficha)));
  if (ficha.medida) { precios.appendChild(crear("span", "precio", textoDePrecioPorMedida(ficha))); }
  return precios;
}

/* Una fila compacta: foto, nombre y precios */
function crearEquivalente(ficha, esBarata) {
  const elemento = crear("li", esBarata ? "equivalente-fila mas-barato" : "equivalente-fila");
  const textos = crear("div", "equivalente-textos");
  textos.append(crear("span", "equivalente-nombre", ficha.precio.nombre), crearPreciosDeEquivalente(ficha));
  if (esBarata) { textos.appendChild(crear("span", "rotulo-barato", textoDeMasBarato(ficha.medida))); }
  const foto = crearFotoPreferida(urlCompartidaDeCatalogo(ficha.precio), urlDeFoto(ficha.precio),
    LADO_DE_FOTO_EN_FILA_COMPACTA);
  const hueco = crear("span", "equivalente-foto");
  if (foto) { hueco.appendChild(foto); }
  elemento.append(hueco, textos);
  return elemento;
}

/* Las correcciones van detrás de un solo botón; lo ya vinculado no se corrige desde aquí */
function crearOpcionesDeEquivalente(ficha, producto) {
  if (estaVinculada(ficha, producto)) { return crear("span", "meta", "Vinculado"); }
  const boton = crearBotonConIcono("abrirOpcionesDeEquivalente", idDeFicha(ficha), ICONO_TRES_PUNTOS,
    "Opciones: " + ficha.precio.nombre);
  boton.setAttribute("aria-haspopup", "dialog");
  return boton;
}

function crearListaDeEquivalentes(titulo, fichas, baratas, producto) {
  const piezas = [crear("h4", "equivalentes-grupo", titulo)];
  const lista = crear("ul", "simple");
  for (let i = 0; i < fichas.length; i++) {
    const fila = crearEquivalente(fichas[i], baratas.has(idDeFicha(fichas[i])));
    fila.appendChild(crearOpcionesDeEquivalente(fichas[i], producto));
    lista.appendChild(fila);
  }
  piezas.push(lista);
  return piezas;
}

/* "Es el mismo" vincula el producto de la familia; solo tiene sentido si lo hay */
function abrirOpcionesDeEquivalente(id) {
  const producto = comparando.productoId ? productoPorId(comparando.productoId) : null;
  const corte = id.indexOf(".");
  const botones = [];
  if (producto && esPedidoDeSku(id.slice(0, corte), id.slice(corte + 1))) {
    botones.push(crearBoton("boton boton-primario boton-ancho", "esElMismo", id, "Es el mismo"));
  }
  botones.push(crearBoton("boton boton-borde boton-ancho", "noEsLoMismo", id, "No es lo mismo"));
  porId("equivalente-menu-cuerpo").replaceChildren(...botones);
  const origen = document.querySelector('#comparar-oferta [data-valor="' + id + '"]');
  porId("equivalente-menu-titulo").textContent = origen ?
    origen.closest("li").querySelector(".equivalente-nombre").textContent : comparando.titulo;
  porId("equivalente-menu").showModal();
  porId("equivalente-menu-titulo").focus();
}

/* Arriba del todo, lo que sale más barato por medida de lo que hay a la vista */
function crearResumenDeBaratas(fichas, baratas) {
  for (let i = 0; i < fichas.length; i++) {
    if (!baratas.has(idDeFicha(fichas[i]))) { continue; }
    const resumen = crear("div", "equivalentes-resumen");
    resumen.appendChild(crear("p", "reparto-titulo",
      textoDeMasBarato(fichas[i].medida) + ": " + textoDePrecioPorMedida(fichas[i])));
    const donde = esCadenaConocida(fichas[i].cadena) ? tiendaDeCadena(fichas[i].cadena) + " · " : "";
    resumen.appendChild(crear("p", "meta", donde + fichas[i].precio.nombre));
    return [resumen];
  }
  return [];
}

function crearSeccionDeCadena(cadena, grupo, baratas, producto) {
  const seccion = crear("section", "equivalentes-super");
  const tienda = tiendaDeCadena(cadena);
  const titulo = crear("h3");
  titulo.appendChild(crearMarcaTienda(tienda, false));
  seccion.appendChild(titulo);
  if (!catalogos.cargados[cadena]) {
    seccion.appendChild(crear("p", "meta", "No se ha podido descargar " + tienda + "."));
  } else if (grupo.mismos.length + grupo.parecidos.length === 0) {
    seccion.appendChild(crear("p", "meta", "Sin equivalentes en " + tienda + "."));
  }
  if (grupo.mismos.length > 0) {
    seccion.append(...crearListaDeEquivalentes("Mismo producto", grupo.mismos, baratas, producto));
  }
  if (grupo.parecidos.length > 0) {
    seccion.append(...crearListaDeEquivalentes("Parecidos", grupo.parecidos, baratas, producto));
  }
  return seccion;
}

function crearOrigen(origen, baratas) {
  if (origen.porNombre) { return [crear("p", "meta", "Parecidos a «" + comparando.nombre + "» en cada súper.")]; }
  const lista = crear("ul", "simple");
  const fila = crearEquivalente(origen, baratas.has(idDeFicha(origen)));
  /* Lo que no es de un súper con catálogo (una oferta suelta) no lleva logotipo */
  if (esCadenaConocida(origen.cadena)) { fila.appendChild(crearMarcaTienda(tiendaDeCadena(origen.cadena), true)); }
  lista.appendChild(fila);
  return [crear("h3", "equivalentes-titulo", "Estás mirando"), lista];
}

function piezasDeEquivalentes(indice, producto) {
  const origen = origenDeLoComparado(indice);
  if (!origen) { return [crear("p", "", "Sin equivalentes en ningún súper.")]; }
  comparando.idDeOrigen = idDeFicha(origen);
  const grupos = equivalentesDe(indice, origen, CADENAS_DE_COMPARAR);
  ponerVinculados(grupos, indice, origen, producto);
  const aLaVista = fichasALaVista(origen, grupos);
  const baratas = idsMasBaratos(origen, aLaVista);
  const piezas = crearResumenDeBaratas(aLaVista, baratas).concat(crearOrigen(origen, baratas));
  for (let i = 0; i < CADENAS_DE_COMPARAR.length; i++) {
    piezas.push(crearSeccionDeCadena(CADENAS_DE_COMPARAR[i], grupos[CADENAS_DE_COMPARAR[i]], baratas, producto));
  }
  piezas.push(crear("p", "meta equivalentes-sin-catalogo", "Carrefour: sin catálogo."));
  return piezas;
}

/* Lo visto y las ofertas de la familia. Sin catálogos es lo único que hay y dice cuál es más barato */
function piezasDeLaFamilia(producto, conCatalogos) {
  let filas = [];
  if (producto) {
    filas = marcarMasBaratas(filasParaLaHoja(comparando.item, producto));
  } else if (!conCatalogos && comparando.item && comparando.item.tienda) {
    filas = marcarMasBaratas([filaComparableDeItem(comparando.item)]);
  }
  if (filas.length === 0) { return []; }
  const lista = crear("ul", "simple");
  for (let i = 0; i < filas.length; i++) {
    filas[i].barata = filas[i].barata && !conCatalogos;
    lista.appendChild(crearFilaDeHoja(filas[i]));
  }
  return [crear("h3", "equivalentes-titulo", "Visto y ofertas"), lista];
}

function notaDeEquivalentes(estado) {
  if (estado !== "listo") { return "Precios vistos por la familia; pueden haber cambiado."; }
  const publicacion = catalogosConPrecios()[0].publicacion;
  return textoDePieDeCatalogo(publicacion) + ". «Más barato» solo entre precios de la misma medida.";
}

/* Sin catálogos queda la búsqueda de parecidos en el servidor */
function piezasSinCatalogos(producto) {
  const piezas = [crear("p", "busqueda-aviso", estaSincronizado() ? NOTA_SIN_CATALOGOS : NOTA_SIN_FAMILIA)];
  const zona = producto && estaSincronizado() ? crearZonaDeParecidos(producto) : null;
  if (zona) { piezas.push(zona); }
  return piezas;
}

function pintarEquivalentes() {
  const producto = comparando.productoId ? productoPorId(comparando.productoId) : null;
  const resultado = indiceDeComparar(repintarEquivalentesAbiertos);
  let piezas;
  if (resultado.estado === "listo") {
    piezas = piezasDeEquivalentes(resultado.indice, producto);
  } else if (resultado.estado === "sin") {
    piezas = piezasSinCatalogos(producto);
  } else {
    piezas = [crear("p", "busqueda-aviso", NOTA_PREPARANDO)];
  }
  piezas = piezas.concat(piezasDeLaFamilia(producto, resultado.estado === "listo"));
  const elemento = crear("li");
  elemento.append(...piezas);
  porId("comparar-oferta-filas").replaceChildren(elemento);
  porId("comparar-oferta-nota").textContent = notaDeEquivalentes(resultado.estado);
}

/* Al llegar un catálogo, al acabar el índice o al corregir algo: sin perder el sitio */
function repintarEquivalentesAbiertos() {
  const hoja = porId("comparar-oferta");
  if (!hoja.open || !comparando) { return; }
  const posicion = hoja.scrollTop;
  pintarEquivalentes();
  hoja.scrollTop = posicion;
}

/* ---------- Correcciones ---------- */
function noEsLoMismo(id) {
  const copia = iniciarCambio();
  marcarNoEquivalente(comparando.idDeOrigen, id);
  terminarCambio();
  mostrarAviso("Ya no saldrá aquí", [comparando.titulo], copia);
  llevarAvisoA(porId("comparar-oferta"));
  repintarEquivalentesAbiertos();
  porId("comparar-oferta-titulo").focus();
}

/* Se vincula igual que desde la ficha */
function esElMismo(id) {
  const corte = id.indexOf(".");
  cambiarEnlace(comparando.productoId, id.slice(0, corte), id.slice(corte + 1), "Vinculado");
  llevarAvisoA(porId("comparar-oferta"));
  repintarEquivalentesAbiertos();
  porId("comparar-oferta-titulo").focus();
}
