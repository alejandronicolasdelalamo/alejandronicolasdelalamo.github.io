"use strict";
/* Productos sin foto: saber cuáles son y pedirlas una detrás de otra. Las fotos se quedan en este móvil */

/* Es de cada móvil: no se sincroniza. Ids de los productos de los que no se quiere que se pida foto */
const CLAVE_NO_PEDIR_FOTO = "listaCompra.fotosNoPedir";
/* "ids": los productos por los que se pregunta (null: todos). "pedido": a cuál se le está haciendo la foto */
const sinFoto = { ids: null, pedido: null, descartados: leerDescartadosDeFoto() };

/* ---------- Cuáles faltan (sin DOM) ---------- */
function leerDescartadosDeFoto() {
  try {
    const ids = JSON.parse(leerGuardado(CLAVE_NO_PEDIR_FOTO));
    return Array.isArray(ids) ? ids : [];
  } catch (error) {
    return [];
  }
}

function guardarDescartadosDeFoto(ids) {
  sinFoto.descartados = ids;
  escribirGuardado(CLAVE_NO_PEDIR_FOTO, JSON.stringify(ids));
}

function noSePideFoto(productoId) {
  return sinFoto.descartados.includes(productoId);
}

/* Vinculado a un producto exacto de Mercadona, que se ve con foto mientras no se sepa que no la tiene */
function tieneFotoDeMercadona(producto) {
  const sku = producto.enlacesExternos && producto.enlacesExternos[CADENA_CON_FOTOS];
  if (!sku || !preferenciaDeFotos.activadas) { return false; }
  const item = itemDeEnlace(CADENA_CON_FOTOS, sku);
  return item === null || urlDeFoto(item) !== null;
}

/* La compartida (aunque aún no se haya bajado), la propia, la de Open Food Facts de su código o la de Mercadona */
function tieneFoto(producto) {
  return claveVisible({ productoId: producto.id }) !== null || fotoDe(producto) !== null ||
    tieneFotoDeMercadona(producto);
}

/* De esos ids (null: de todos), los que siguen en el catálogo, no tienen foto y se pueden pedir */
function productosSinFoto(ids) {
  const resultado = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    const preguntado = ids === null || ids.includes(producto.id);
    if (preguntado && !producto.retirado && !noSePideFoto(producto.id) && !tieneFoto(producto)) { resultado.push(producto); }
  }
  return resultado.sort(compararNombre);
}

/* ---------- Guardar sin tocar el Deshacer abierto ---------- */
/* Deshacer lo que creó un producto ya no puede borrarlo: se llevaría su foto */
function conservarAlDeshacer(cambio, productoId) {
  const inversas = [];
  for (let i = 0; i < cambio.inversas.length; i++) {
    const inversa = cambio.inversas[i];
    const borraElProducto = inversa.op === "borrar" && inversa.tipo === "producto" && inversa.id === productoId;
    if (!borraElProducto) { inversas.push(inversa); }
  }
  cambio.inversas = inversas;
}

/* La foto va aparte: el aviso sigue y su Deshacer no la quita. Devuelve false si no ha cabido */
function guardarFotoSuelta(productoId, foto) {
  confirmarCambios();
  const abierto = ui.cambioAbierto;
  ui.cambioAbierto = null;
  productoPorId(productoId).imagen = foto;
  confirmarCambios(null);
  ui.cambioAbierto = abierto;
  /* Al no caber, el guardado la rechaza y deja el producto como estaba */
  const guardada = !ui.sinGuardar && productoPorId(productoId).imagen === foto;
  if (guardada && abierto) { conservarAlDeshacer(abierto, productoId); }
  return guardada;
}

/* ---------- Pantalla ---------- */
function textoDeFotosQueFaltan(total) {
  if (total === 0) { return "No falta ninguna foto"; }
  return total === 1 ? "Falta 1 foto" : "Faltan " + total + " fotos";
}

function crearBotonSinFoto(clase, accion, producto, texto) {
  const boton = crearBoton(clase, accion, producto.id, texto);
  boton.setAttribute("aria-label", texto + ": " + producto.nombre);
  return boton;
}

function crearFilaSinFoto(producto) {
  const fila = crear("li", "sin-foto-fila");
  const cabecera = crear("p", "sin-foto-nombre");
  cabecera.append(crearMiniatura(producto.seccion, null), crear("strong", "", producto.nombre));
  const botones = crear("div", "botonera");
  botones.append(
    crearBotonSinFoto("boton boton-primario", "hacerFotoPendiente", producto, "Hacer foto"),
    crearBotonSinFoto("boton boton-borde", "elegirFotoPendiente", producto, "Elegir")
  );
  fila.append(cabecera, botones,
    crearBotonSinFoto("boton boton-borde boton-ancho separado", "noPedirFoto", producto, "No pedir foto de este"));
  return fila;
}

function pintarFotosPendientes() {
  const productos = productosSinFoto(sinFoto.ids);
  porId("fotos-pendientes-titulo").textContent = textoDeFotosQueFaltan(productos.length);
  const filas = [];
  for (let i = 0; i < productos.length; i++) {
    filas.push(crearFilaSinFoto(productos[i]));
  }
  porId("fotos-pendientes-lista").replaceChildren(...filas);
  porId("fotos-pendientes-recuperar").hidden = sinFoto.descartados.length === 0;
  porId("fotos-pendientes-cerrar").textContent = productos.length === 0 ? "Cerrar" : "Ahora no";
}

function repintarFotosPendientes() {
  if (porId("fotos-pendientes").open) { pintarFotosPendientes(); }
}

/* Con texto "" se quita; "llena" ofrece además guardar una copia */
function notaDeFotosPendientes(texto, llena) {
  ponerTexto(porId("fotos-pendientes-nota"), texto);
  porId("fotos-pendientes-copia").hidden = !llena;
}

function abrirFotosPendientes(ids) {
  sinFoto.ids = ids;
  notaDeFotosPendientes("", false);
  pintarFotosPendientes();
  porId("fotos-pendientes").showModal();
  porId("fotos-pendientes-titulo").focus();
}

function abrirProductosSinFoto() {
  ocultarAviso();
  abrirFotosPendientes(null);
}

/* El tique ya está guardado: su aviso, con Deshacer, se ve dentro de esta pantalla */
function pedirFotosTrasTique(ids) {
  if (productosSinFoto(ids).length === 0) { return; }
  abrirFotosPendientes(ids);
  llevarAvisoA(porId("fotos-pendientes"));
}

function pintarContadorSinFoto() {
  porId("boton-sin-foto").textContent = "Productos sin foto (" + productosSinFoto(null).length + ")";
}

/* El siguiente queda a mano: la cámara solo se puede abrir con un toque */
function enfocarSiguienteSinFoto() {
  const siguiente = porId("fotos-pendientes-lista").querySelector("button") || porId("fotos-pendientes-cerrar");
  siguiente.focus();
  siguiente.scrollIntoView({ block: "center" });
}

function abrirSelectorDeFoto(productoId, idDelCampo) {
  sinFoto.pedido = productoId;
  porId(idDelCampo).value = "";
  porId(idDelCampo).click();
}

function hacerFotoPendiente(productoId) {
  abrirSelectorDeFoto(productoId, "pendientes-camara");
}

function elegirFotoPendiente(productoId) {
  abrirSelectorDeFoto(productoId, "pendientes-galeria");
}

async function ponerFotoPendiente(productoId, foto) {
  const producto = productoPorId(productoId);
  if (!producto) {
    notaDeFotosPendientes("Ese producto ya no está.", false);
  } else if (!(await guardarFotoElegida({ productoId: productoId }, foto))) {
    notaDeFotosPendientes(AVISO_SIN_SITIO_PARA_FOTOS, true);
    return;
  } else {
    notaDeFotosPendientes("Foto guardada: " + producto.nombre + ".", false);
  }
  renderizar();
  enfocarSiguienteSinFoto();
}

async function alElegirFotoPendiente(evento) {
  const archivo = evento.target.files[0];
  const pedido = sinFoto.pedido;
  if (!archivo) { return; }
  try {
    await ponerFotoPendiente(pedido, crearFotoPropia(await abrirImagen(archivo)));
  } catch (error) {
    notaDeFotosPendientes(error.message, false);
  }
}

function noPedirFoto(productoId) {
  guardarDescartadosDeFoto(sinFoto.descartados.concat(productoId));
  notaDeFotosPendientes("No se volverá a pedir su foto.", false);
  renderizar();
  enfocarSiguienteSinFoto();
}

function volverAPedirFotos() {
  guardarDescartadosDeFoto([]);
  notaDeFotosPendientes("", false);
  renderizar();
  enfocarSiguienteSinFoto();
}
