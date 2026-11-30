"use strict";
/* Hoja para enlazar un producto de la familia con el mismo en las tiendas en línea, y así ver sus precios */

const NOTA_SIN_FAMILIA = "Hace falta estar conectado con la familia.";

/* ---------- Enlaces (sin DOM) ---------- */
function ponerEnlace(producto, cadena, sku) {
  const enlaces = Object.assign({}, producto.enlacesExternos);
  if (sku === null) {
    delete enlaces[cadena];
  } else {
    enlaces[cadena] = sku;
  }
  producto.enlacesExternos = Object.keys(enlaces).length > 0 ? enlaces : null;
}

/* Lo que ha llegado de ese producto de la tienda (primero su precio, que es el que trae foto), o null */
function itemDeEnlace(cadena, sku) {
  const items = itemsDePrecios().concat(itemsDePromos());
  for (let i = 0; i < items.length; i++) {
    if (items[i].cadena === cadena && items[i].sku === sku) { return items[i]; }
  }
  return null;
}

/* El nombre en la tienda, si ya ha llegado */
function textoDeEnlace(cadena, sku) {
  const item = itemDeEnlace(cadena, sku);
  if (!item) { return tiendaDeCadena(cadena) + ": producto " + sku; }
  const precio = item.precio ? " · " + formatearPrecio(item.precio) : "";
  return tiendaDeCadena(cadena) + ": " + item.nombre + precio;
}

function notaDeFalloAlBuscar(estado) {
  /* El servidor admite aquí menos palabras que el buscador de la pestaña Precios */
  if (estado === 400) { return "Busca con cuatro palabras cortas como mucho."; }
  return estado === 0 ? "Sin conexión: no se puede buscar ahora." : "No se ha podido buscar ahora.";
}

/* ---------- Pantalla ---------- */
function pintarEnlaces() {
  const producto = productoPorId(ui.vinculando.productoId);
  const enlaces = Object.entries(producto.enlacesExternos || {});
  const filas = [];
  for (let i = 0; i < enlaces.length; i++) {
    const cadena = enlaces[i][0];
    if (!esCadenaConocida(cadena)) { continue; }
    const fila = crear("li", "oculta");
    const boton = crearBoton("boton boton-borde", "quitarEnlace", cadena, "Quitar");
    boton.setAttribute("aria-label", "Quitar el enlace de " + tiendaDeCadena(cadena));
    fila.append(crear("p", "", textoDeEnlace(cadena, enlaces[i][1])), boton);
    const item = itemDeEnlace(cadena, enlaces[i][1]);
    anadirFotoAFilaDeHoja(fila, item ? urlDeFoto(item) : null);
    filas.push(fila);
  }
  if (filas.length === 0) { filas.push(crear("li", "nota", "Todavía no está vinculado.")); }
  porId("vincular-enlaces").replaceChildren(...filas);
}

function abrirVincular() {
  const producto = productoPorId(ui.hoja.productoId);
  ocultarAviso();
  ui.vinculando = { productoId: producto.id, resultados: [] };
  porId("vincular-producto").textContent = producto.nombre;
  const foto = fotoDe(producto);
  porId("vincular-foto").hidden = !foto;
  porId("vincular-foto").replaceChildren(...(foto ? [crearMiniatura(producto.seccion, foto)] : []));
  const opciones = [];
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    opciones.push({ id: CADENAS_CON_PRECIOS[i], nombre: tiendaDeCadena(CADENAS_CON_PRECIOS[i]) });
  }
  crearOpciones(porId("vincular-cadena"), opciones, opciones[0].id);
  porId("vincular-texto").value = producto.nombre.slice(0, 40);
  porId("vincular-resultados").replaceChildren();
  ponerTexto(porId("vincular-nota"), estaSincronizado() ? "" : NOTA_SIN_FAMILIA);
  pintarEnlaces();
  porId("vincular").showModal();
}

function crearResultadoDeEnlace(encontrado, posicion) {
  const fila = crear("li", "oculta");
  let detalle = formatearPrecio(encontrado.precio);
  if (encontrado.porMedida) { detalle += " · " + textoImportePorMedida(encontrado.porMedida); }
  const boton = crearBoton("boton boton-borde", "elegirEnlace", String(posicion), "Elegir");
  boton.setAttribute("aria-label", "Elegir " + encontrado.nombre + ", " + detalle);
  fila.append(crear("strong", "", encontrado.nombre), crear("p", "meta", detalle), boton);
  anadirFotoAFilaDeHoja(fila, urlDeFoto(encontrado));
  return fila;
}

function pintarResultadosDeEnlace() {
  const filas = [];
  for (let i = 0; i < ui.vinculando.resultados.length; i++) {
    filas.push(crearResultadoDeEnlace(ui.vinculando.resultados[i], i));
  }
  porId("vincular-resultados").replaceChildren(...filas);
}

async function enviarBusquedaDeEnlace(evento) {
  evento.preventDefault();
  const cadena = porId("vincular-cadena").value;
  const texto = porId("vincular-texto").value.trim();
  if (!estaSincronizado() || texto.length < 2) {
    ponerTexto(porId("vincular-nota"), estaSincronizado() ? "Escribe al menos dos letras." : NOTA_SIN_FAMILIA);
    return;
  }
  const pedida = ui.vinculando;
  const peticion = {};
  pedida.peticion = peticion;
  ponerTexto(porId("vincular-nota"), "Buscando…");
  let resultados = [];
  let nota = "";
  try {
    const consulta = new URLSearchParams({ cadena: cadena, q: texto });
    resultados = (await pedirApi("GET", RUTA_EXTERNO + "/buscar?" + consulta.toString())).productos;
    if (resultados.length === 0) { nota = "No hay ninguno con ese nombre. Prueba con menos palabras."; }
  } catch (error) {
    nota = notaDeFalloAlBuscar(error.estado);
  }
  /* Entretanto se ha podido cerrar la hoja, cambiar lo escrito o buscar otra vez */
  if (ui.vinculando !== pedida || pedida.peticion !== peticion) { return; }
  pedida.resultados = resultados;
  ponerTexto(porId("vincular-nota"), nota);
  pintarResultadosDeEnlace();
}

/* Al cambiar el texto o el súper, lo encontrado (o lo que esté por llegar) ya no corresponde */
function alCambiarBusquedaDeEnlace() {
  if (!ui.vinculando.peticion) { return; }
  ui.vinculando.peticion = null;
  ui.vinculando.resultados = [];
  pintarResultadosDeEnlace();
  ponerTexto(porId("vincular-nota"), "Pulsa Buscar para actualizar.");
}

/* Vale desde la hoja de vincular y desde los parecidos de Comparar */
function cambiarEnlace(productoId, cadena, sku, titulo) {
  const producto = productoPorId(productoId);
  if (!producto) { return; }
  const copia = iniciarCambio();
  ponerEnlace(producto, cadena, sku);
  terminarCambio();
  mostrarAviso(titulo, [producto.nombre + " · " + tiendaDeCadena(cadena)], copia);
  cargarExterno().then(repintarEnlacesAbiertos);
}

/* El cambio hecho desde la hoja, que sigue abierta */
function cambiarEnlaceDeLaHoja(cadena, sku, titulo) {
  cambiarEnlace(ui.vinculando.productoId, cadena, sku, titulo);
  pintarEnlaces();
  ponerTexto(porId("vincular-nota"), titulo);
  porId("vincular-texto").focus();
}

function repintarEnlacesAbiertos() {
  if (porId("vincular").open) { pintarEnlaces(); }
}

function elegirEnlace(posicion) {
  const elegido = ui.vinculando.resultados[Number(posicion)];
  ui.vinculando.resultados = [];
  pintarResultadosDeEnlace();
  cambiarEnlaceDeLaHoja(elegido.cadena, elegido.sku, "Vinculado");
}

function quitarEnlace(cadena) {
  cambiarEnlaceDeLaHoja(cadena, null, "Enlace quitado");
}
