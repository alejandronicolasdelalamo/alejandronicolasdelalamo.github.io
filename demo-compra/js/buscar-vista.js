"use strict";
/*
 * El buscador de la pestaña Precios en pantalla: mientras hay una búsqueda, solo se ven sus resultados. Al
 * escribir se busca en lo que hay en el móvil; sin los catálogos, los precios de súper se piden con un botón
 */

const PREFIJO_DE_PAGINAS_DE_BUSQUEDA = "busqueda-";
const RESULTADOS_DE_ENTRADA = 6;
const NOTA_CARGANDO_CATALOGOS = "Cargando los precios de los súper…";
/* Buscar entre todos los precios tarda en un móvil modesto: se espera a una pausa para no trabar el teclado */
const ESPERA_AL_ESCRIBIR_MS = 150;
let busquedaEnEspera = null;
const ERROR_DE_BUSQUEDA = "Escribe qué producto buscas.";
const NOTA_SIN_PRECIOS = {
  "sin-familia": "Sin familia conectada. Faltan precios de súper.",
  "sin-conexion": "Sin conexión. Faltan precios de súper.",
  "no-pedidos": "Escribe el producto o la marca."
};

/* ---------- Avisos y resumen ---------- */
function textosDeAvisoDeBusqueda(busqueda, resultado) {
  const textos = [];
  const entendidas = busqueda.consulta.entendidas;
  for (let i = 0; i < entendidas.length; i++) {
    textos.push("He entendido «" + entendidas[i][0] + "» como «" + entendidas[i][1] + "».");
  }
  if (resultado.quitadas.length > 0) {
    textos.push("He quitado " + textoDeLoBuscado(resultado.quitadas) + ": no había resultados.");
  }
  if (NOTA_SIN_PRECIOS[busqueda.estado]) { textos.push(NOTA_SIN_PRECIOS[busqueda.estado]); }
  if (busqueda.estado !== "completo" && catalogosCargando()) { textos.push(NOTA_CARGANDO_CATALOGOS); }
  if (busqueda.recortadas.length > 0) { textos.push(textoDeRecortadas(busqueda.recortadas)); }
  return textos;
}

/* "Hay más en Día, Carrefour y Mercadona: afina la búsqueda." */
function textoDeRecortadas(cadenas) {
  const tiendas = [];
  for (let i = 0; i < cadenas.length; i++) {
    tiendas.push(tiendaDeCadena(cadenas[i]));
  }
  const ultima = tiendas.pop();
  const lista = tiendas.length > 0 ? tiendas.join(", ") + " y " + ultima : ultima;
  return "Hay más en " + lista + ": afina la búsqueda.";
}

function textoDeLaMasBarata(principio, barata) {
  const comprando = barata.comprar > 1 ? ", comprando " + barata.comprar : "";
  return principio + " por " + NOMBRE_LARGO_DE_MEDIDA[barata.porMedida.medida] + ": " + barata.tienda + ", " +
    textoImportePorMedida(barata.porMedida) + comprando + " («" + barata.nombre + "»).";
}

function crearBotonAncho(accion, valor, texto) {
  return crearBoton("boton boton-borde boton-ancho separado", accion, valor, texto);
}

function piezasDeCabeceraDeBusqueda(busqueda, resultado) {
  const piezas = [];
  const avisos = textosDeAvisoDeBusqueda(busqueda, resultado);
  for (let i = 0; i < avisos.length; i++) {
    piezas.push(crear("p", "busqueda-aviso", avisos[i]));
  }
  const sugerencia = hayResultados(resultado) ? null : sugerenciaDeBusqueda(busqueda.consulta.palabras);
  if (sugerencia) { piezas.push(crearBotonAncho("buscarSugerencia", sugerencia, "¿Quisiste decir «" + sugerencia + "»?")); }
  return piezas;
}

/* ---------- Secciones ---------- */
function filasDeCandidatos(candidatos) {
  const filas = [];
  for (let i = 0; i < candidatos.length; i++) {
    const candidato = candidatos[i];
    const fila = candidato.oferta ? filaDeOfertaFamiliar(candidato.oferta) : filaDeItemExterno(candidato.item);
    filas.push(Object.assign(fila, { porEfectivo: true }));
  }
  return filas;
}

/* Lo visto por la familia: una fila por súper */
function filasDeVistos(vistos) {
  const filas = [];
  for (let i = 0; i < vistos.length; i++) {
    for (let j = 0; j < vistos[i].filas.length; j++) {
      filas.push(filaDePrecioVisto(vistos[i].producto, vistos[i].filas[j]));
    }
  }
  return filas;
}

function crearListaDeResultados(clave, nombre, filas) {
  return crearListaPaginada(PREFIJO_DE_PAGINAS_DE_BUSQUEDA + clave, nombre, filas, crearFilaDeOferta,
    RESULTADOS_DE_ENTRADA);
}

function crearSeccionDeBusqueda(clave, titulo, filas, menciones) {
  const seccion = crear("section", "externo-seccion");
  seccion.appendChild(crear("h2", "", titulo));
  if (filas.length > 0) { seccion.appendChild(crearListaDeResultados(clave, titulo, filas)); }
  if (menciones.length > 0) {
    seccion.append(crear("h3", "externo-cadena", "También en el nombre"),
      crearListaDeResultados(clave + "-menciones", "los que lo llevan en el nombre", menciones));
  }
  return seccion;
}

function crearPreciosNormales(busqueda, resultado) {
  const filas = filasDeCandidatos(resultado.precios.principales).concat(filasDeVistos(resultado.vistos));
  const menciones = filasDeCandidatos(resultado.precios.menciones);
  const seccion = crearSeccionDeBusqueda("precios", "Precio normal", filas, menciones);
  if (filas.length + menciones.length === 0) {
    const completo = busqueda.estado === "completo";
    seccion.appendChild(crear("p", "meta", completo ? "Ningún precio coincide." : "No hay ninguno guardado."));
  }
  return seccion;
}

function crearBotonDePedirPrecios(busqueda) {
  const boton = crearBotonAncho("buscarEnTodos", undefined, "Buscar «" + busqueda.texto + "» en los súper");
  boton.dataset.foco = "buscarEnTodos";
  return boton;
}

function piezasDeResultados(busqueda, resultado) {
  const piezas = piezasDeCabeceraDeBusqueda(busqueda, resultado);
  if (faltanPreciosDeSuper(busqueda)) { piezas.push(crearBotonDePedirPrecios(busqueda)); }
  const ofertas = resultado.ofertas;
  if (ofertas.principales.length + ofertas.menciones.length > 0) {
    piezas.push(crearSeccionDeBusqueda("ofertas", "Ofertas", filasDeCandidatos(ofertas.principales),
      filasDeCandidatos(ofertas.menciones)));
  }
  piezas.push(crearPreciosNormales(busqueda, resultado));
  const comparar = crearBotonAncho("compararBusqueda", undefined, "Comparar «" + busqueda.nombre + "» en los súper");
  comparar.dataset.foco = "compararBusqueda";
  piezas.push(comparar);
  const anadir = crearBotonAncho("anadirBusqueda", undefined, "Añadir «" + busqueda.nombre + "» a la lista");
  anadir.dataset.foco = "anadirBusqueda";
  piezas.push(anadir);
  return piezas;
}

function pintarPiezasDeBusqueda(resumen, soloLectores, piezas) {
  ponerTexto(porId("busqueda-resumen"), resumen);
  porId("busqueda-resumen").classList.toggle("solo-lectores", soloLectores);
  porId("busqueda-piezas").replaceChildren(...piezas);
}

function renderizarBusqueda() {
  const busqueda = ui.busqueda;
  /* Han podido llegar los catálogos después de escribir */
  ponerPreciosDeCatalogos(busqueda);
  const resultado = buscarEnTodo(busqueda.consulta, busqueda.precios);
  /* La hoja de detalle usa lo mismo que está pintado, sin volver a buscar */
  busqueda.resultado = resultado;
  const pidiendo = busqueda.estado === PIDIENDO;
  const resumen = pidiendo ? "Buscando…" : resumenDeOfertas(resultado);
  /* Con ofertas a la vista sobra decirlo; se sigue anunciando a quien no ve la pantalla */
  const sobra = !pidiendo && resultado.ofertas.principales.length > 0;
  pintarPiezasDeBusqueda(resumen, sobra, piezasDeResultados(busqueda, resultado));
}

/* Es el único campo: dentro de un súper filtra su catálogo y lo dice */
function pintarCampoDeBusqueda() {
  const campo = porId("busqueda-texto");
  const filtrando = catalogoALaVista();
  /* El hueco es corto: el súper ya se ve debajo, y al lector se le dice entero */
  campo.setAttribute("placeholder", filtrando ? "Filtrar aquí" : "Buscar");
  campo.setAttribute("aria-label", filtrando ? "Filtrar en " + ui.ofertasTienda : "Buscar precios y ofertas");
  porId("busqueda-borrar").hidden = !ui.busqueda && campo.value === "";
}

function quitarErrorDeBusqueda() {
  marcarError(porId("busqueda-texto"), "busqueda-error", false);
  ponerTexto(porId("busqueda-error"), "");
}

function limpiarCampoDeBusqueda() {
  quitarErrorDeBusqueda();
  if (!ui.busqueda) { porId("busqueda-texto").value = ""; }
}

/* Lo escrito pasa a ser la búsqueda a la vista; ninguna si aún no dice qué buscar */
function ponerBusqueda(texto) {
  const consulta = analizarBusqueda(texto);
  if (!consulta) {
    ui.busqueda = null;
  } else if (ui.busqueda && claveDeBusqueda(ui.busqueda.consulta) === claveDeBusqueda(consulta)) {
    /* Un espacio de más no cambia lo buscado: se conserva lo que haya llegado o esté de camino */
    Object.assign(ui.busqueda, { texto: texto.trim(), consulta: consulta, nombre: nombreDeBusqueda(texto) });
  } else {
    /* Si faltan, se descargan; al llegar se repinta sin tocar el campo */
    if (estaSincronizado()) { asegurarCatalogos(); }
    ui.busqueda = busquedaEnElMovil(texto, consulta);
    olvidarPaginas(PREFIJO_DE_PAGINAS_DE_BUSQUEDA);
  }
}

/* Sin quitar el foco ni mover la pantalla: en el móvil se cerraría el teclado */
function buscarAlEscribir() {
  const buscaba = ui.busqueda !== null;
  ponerBusqueda(porId("busqueda-texto").value);
  if (buscaba !== (ui.busqueda !== null)) {
    renderizarOfertas();
  } else if (buscaba) {
    renderizarBusqueda();
  }
}

/* Dentro de un súper se filtra su catálogo; en lo demás, se busca en todo lo del móvil */
function alEscribirBusqueda() {
  quitarErrorDeBusqueda();
  if (catalogoALaVista()) {
    alFiltrarCatalogo();
  } else {
    clearTimeout(busquedaEnEspera);
    busquedaEnEspera = setTimeout(buscarAlEscribir, ESPERA_AL_ESCRIBIR_MS);
  }
  pintarCampoDeBusqueda();
}

/* El buscador está siempre; el resto de la pestaña, solo sin búsqueda */
function renderizarZonaDeBusqueda() {
  const buscando = ui.busqueda !== null;
  pintarCampoDeBusqueda();
  porId("ofertas-resultados").hidden = !buscando;
  porId("ofertas-normal").hidden = buscando;
  porId("boton-filtros").hidden = buscando;
  if (buscando) { renderizarBusqueda(); }
}

/* ---------- Buscar y borrar ---------- */
/* Con un botón: además de lo del móvil, se piden los precios de súper */
async function lanzarBusqueda(texto) {
  const consulta = analizarBusqueda(texto);
  const campo = porId("busqueda-texto");
  marcarError(campo, "busqueda-error", consulta === null);
  ponerTexto(porId("busqueda-error"), consulta === null ? ERROR_DE_BUSQUEDA : "");
  if (!consulta) { return; }
  const veniaDeLaPestana = ui.busqueda === null;
  ponerBusqueda(texto);
  const pedida = ui.busqueda;
  const hayQuePedir = faltanPreciosDeSuper(pedida);
  if (hayQuePedir) { pedida.estado = PIDIENDO; }
  ocultarAviso();
  /* En el móvil, el teclado taparía los resultados */
  campo.blur();
  renderizar();
  if (veniaDeLaPestana) { porId("contenido").scrollTop = 0; }
  if (!hayQuePedir) { return; }
  const respuesta = await pedirPreciosDeBusqueda(consulta);
  /* Entretanto se ha podido cambiar lo escrito o han llegado los catálogos: la respuesta ya no vale */
  if (ui.busqueda !== pedida || pedida.catalogos) { return; }
  Object.assign(pedida, respuesta);
  repintarExterno();
}

/* La X: si solo se estaba filtrando se sigue escribiendo; si había resultados, se vuelve a la pestaña */
function borrarBusqueda() {
  const buscando = ui.busqueda !== null;
  ui.busqueda = null;
  limpiarCampoDeBusqueda();
  if (!buscando) {
    alEscribirBusqueda();
    porId("busqueda-texto").focus();
    return;
  }
  renderizar();
  porId("contenido").scrollTop = 0;
  enfocarEncabezado();
}

/* Ya se ha ido buscando al escribir: Enter solo quita el teclado */
function enviarBusqueda(evento) {
  evento.preventDefault();
  porId("busqueda-texto").blur();
}

function buscarEnTodos() {
  lanzarBusqueda(porId("busqueda-texto").value);
}

function buscarSugerencia(texto) {
  porId("busqueda-texto").value = texto;
  lanzarBusqueda(texto);
}

/* ---------- Añadir a la lista ---------- */
function anadirBusqueda() {
  const copia = iniciarCambio();
  anadirALaLista(obtenerProducto(ui.busqueda.nombre), null, copia);
}

function anadirResultado(clave) {
  const item = itemPorClave(clave);
  if (!item) { return; }
  cerrarDetalle();
  const copia = iniciarCambio();
  anadirALaLista(productoDeItem(item) || obtenerProducto(item.nombre), item.tienda, copia);
}

function anadirVisto(productoId) {
  const producto = productoPorId(productoId);
  if (!producto) { return; }
  cerrarDetalle();
  const copia = iniciarCambio();
  anadirALaLista(producto, null, copia);
}
