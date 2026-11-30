"use strict";
/*
 * Ofertas y precios de fuera (sin DOM): se piden al servidor, se guardan para verlos sin conexión y se
 * convierten en "items" comparables. No son datos de la familia: solo pasan a serlo si alguien cambia una.
 */

const RUTA_EXTERNO = "/api/externo";
const NO_HA_CAMBIADO = 304;
/* En el orden en que se enseñan */
const CADENAS_EXTERNAS = [
  { id: "ahorramas", tienda: "Ahorramás" }, { id: "carrefour", tienda: "Carrefour" }, { id: "dia", tienda: "Día" },
  { id: "mercadona", tienda: "Mercadona" }
];
/* Las que tienen precios de OpenCesta y se pueden vincular */
const CADENAS_CON_PRECIOS = ["ahorramas", "dia", "mercadona"];
const MAXIMO_PEDIDOS_DE_PRECIOS = 300;
/* El mismo que en servidor/src/validar.js: con un solo sku que no lo cumpla se rechaza todo el pedido */
const PATRON_SKU_EXTERNO = /^[A-Za-z0-9_.-]{1,40}$/;
/* Lo que dura, si no se cambia, la oferta familiar hecha a partir de un precio sin fecha de fin */
const DIAS_DE_UN_PRECIO_COMO_OFERTA = 7;
const MARGEN_DE_REDONDEO = 0.01;

/*
 * "texto" y "guardado": lo último leído del móvil, para no interpretarlo en cada repintado. "otraVez": se
 * ha pedido mientras había una petición en marcha
 */
const externo = { pidiendo: false, otraVez: false, texto: null, guardado: null };

/* ---------- Lo guardado ---------- */
/* { etag, respuesta, consulta, precios } o null. Al cerrar sesión o cambiar de familia se borra del móvil */
function externoGuardado() {
  const texto = leerGuardado(CLAVE_EXTERNO);
  if (texto !== externo.texto) {
    externo.texto = texto;
    externo.guardado = leerObjetoGuardado(CLAVE_EXTERNO);
  }
  return externo.guardado;
}

/* Devuelve true si ha cambiado algo */
function guardarExterno(guardado) {
  const texto = JSON.stringify(guardado);
  if (texto === leerGuardado(CLAVE_EXTERNO)) { return false; }
  escribirGuardado(CLAVE_EXTERNO, texto);
  return true;
}

/* ---------- Pedirlo ---------- */
/* Mientras llegaba se ha podido cerrar la sesión o cambiar de familia */
function sigueLaSesion(token) {
  return estaSincronizado() && sincro.sesion.token === token;
}

function esRespuestaExterna(contenido) {
  return Boolean(contenido) && Array.isArray(contenido.promos) && Array.isArray(contenido.destacados) &&
    typeof contenido.publicacion === "object";
}

async function traerPublicacion(token) {
  const guardado = externoGuardado();
  const opciones = opcionesDePeticion("GET");
  if (guardado && guardado.etag) { opciones.headers["If-None-Match"] = guardado.etag; }
  const respuesta = await fetch(RUTA_EXTERNO, opciones);
  if (respuesta.status === NO_HA_CAMBIADO || !respuesta.ok) { return; }
  const contenido = await respuesta.json();
  if (!sigueLaSesion(token) || !esRespuestaExterna(contenido)) { return; }
  const anterior = externoGuardado() || { consulta: null, precios: [] };
  const nuevo = {
    etag: respuesta.headers.get("ETag"), respuesta: contenido, consulta: anterior.consulta, precios: anterior.precios
  };
  if (guardarExterno(nuevo)) { repintarExterno(); }
}

function esPedidoDeSku(cadena, sku) {
  return CADENAS_CON_PRECIOS.includes(cadena) && typeof sku === "string" && PATRON_SKU_EXTERNO.test(sku);
}

/* Los códigos y enlaces de los productos de la familia: de eso, y de nada más, se piden precios */
function pedidoDePrecios() {
  const eans = new Set();
  const skus = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    const codigos = producto.codigos || [];
    for (let j = 0; j < codigos.length && eans.size < MAXIMO_PEDIDOS_DE_PRECIOS; j++) {
      if (eanDePrecio(codigos[j])) { eans.add(eanDePrecio(codigos[j])); }
    }
    const enlaces = Object.entries(producto.enlacesExternos || {});
    for (let j = 0; j < enlaces.length && skus.length < MAXIMO_PEDIDOS_DE_PRECIOS; j++) {
      if (esPedidoDeSku(enlaces[j][0], enlaces[j][1])) { skus.push(enlaces[j]); }
    }
  }
  return { eans: Array.from(eans), skus: skus };
}

/* Solo se vuelve a preguntar si cambia la publicación o lo que se pide */
async function traerPreciosDeFamilia(token) {
  const guardado = externoGuardado();
  if (!guardado || !guardado.respuesta.publicacion) { return; }
  const pedido = pedidoDePrecios();
  const consulta = JSON.stringify([guardado.respuesta.publicacion.id, pedido]);
  if (consulta === guardado.consulta) { return; }
  let precios = [];
  if (pedido.eans.length + pedido.skus.length > 0) {
    precios = (await pedirApi("POST", RUTA_EXTERNO + "/precios", pedido)).precios;
  }
  if (!sigueLaSesion(token)) { return; }
  if (guardarExterno(Object.assign({}, externoGuardado(), { consulta: consulta, precios: precios }))) { repintarExterno(); }
}

/* Al abrir la app, al volver a ella y al vincular un producto: nunca en cada repintado */
async function cargarExterno() {
  if (!estaSincronizado()) { return; }
  if (externo.pidiendo) {
    externo.otraVez = true;
    return;
  }
  externo.pidiendo = true;
  try {
    do {
      externo.otraVez = false;
      const token = sincro.sesion.token;
      await traerPublicacion(token);
      await traerPreciosDeFamilia(token);
    } while (externo.otraVez && estaSincronizado());
  } catch (error) {
    /* Sin conexión se sigue con lo guardado */
    console.warn("No se han podido pedir las ofertas de fuera:", error.message);
  } finally {
    externo.pidiendo = false;
  }
}

/* ---------- Items ---------- */
function tiendaDeCadena(cadena) {
  return buscarPorId(CADENAS_EXTERNAS, cadena).tienda;
}

function esCadenaConocida(cadena) {
  return posicionPor(CADENAS_EXTERNAS, "id", cadena) >= 0;
}

function itemDePromo(promo) {
  return Object.assign({}, promo, {
    clave: promo.estable, origen: "web", tienda: tiendaDeCadena(promo.cadena), textoPromo: promo.promo,
    calculo: calcularPromo(promo)
  });
}

/*
 * OpenCesta calcula a veces el precio por medida de un pack como si fuera de una sola unidad (pasa en
 * Ahorramás). Si el nombre dice cuántas trae y la cuenta da justo la de una, se hace con el pack entero.
 * Con pesos solo si el número va pegado al tamaño: en "pack 6 natural 750g" los 750 g son el total
 */
function porMedidaDePrecio(precio) {
  const porMedida = precio.porMedida || null;
  const pack = porMedida ? leerContenidoDePack(precio.nombre) : null;
  if (!pack || pack.medida !== porMedida.medida) { return porMedida; }
  const envase = unidadesDelEnvase(precio.nombre);
  if (envase.unidades < 2 || !(envase.juntas || pack.medida === "litro")) { return porMedida; }
  const unaSola = pack.cantidad / envase.unidades;
  const esDeUnaSola = Math.abs(precio.precio / porMedida.importe - unaSola) <= unaSola * MARGEN_DE_REDONDEO;
  return esDeUnaSola ? { importe: precio.precio / pack.cantidad, medida: porMedida.medida } : porMedida;
}

function claveDePrecio(precio) {
  return "oc-" + precio.cadena + "-" + precio.sku;
}

/* Un precio de OpenCesta ya es lo que se paga; si ha bajado, trae el de antes */
function itemDePrecio(precio) {
  const item = {
    clave: claveDePrecio(precio), origen: "opencesta", cadena: precio.cadena,
    tienda: tiendaDeCadena(precio.cadena), sku: precio.sku, ean: precio.ean || null, nombre: precio.nombre,
    marca: precio.marca || null, foto: precio.foto || null, precio: precio.precio, precioAntes: precio.antes || null,
    porMedida: porMedidaDePrecio(precio), tipoPromo: "precio", precioDe: "final",
    textoPromo: precio.antes ? "Ha bajado" : null, capturado: precio.fecha, zona: precio.zona,
    /* Solo los inventados de la demo traen fuente y etiqueta */
    fuente: precio.fuente || null, etiqueta: precio.etiqueta || null
  };
  item.calculo = calcularPromo(item);
  return item;
}

function promoVigente(promo) {
  const hoy = textoDeFecha(HOY);
  return (!promo.desde || promo.desde <= hoy) && hoy <= promo.hasta;
}

function respuestaGuardada() {
  const guardado = estaSincronizado() ? externoGuardado() : null;
  return guardado ? guardado : { respuesta: { publicacion: null, promos: [], destacados: [] }, precios: [] };
}

function itemsDePromos() {
  const promos = respuestaGuardada().respuesta.promos;
  const items = [];
  for (let i = 0; i < promos.length; i++) {
    if (esCadenaConocida(promos[i].cadena) && promoVigente(promos[i])) { items.push(itemDePromo(promos[i])); }
  }
  return items;
}

/* Los precios de lo vinculado y las bajadas destacadas, sin repetir producto: mandan los primeros */
function itemsDePrecios() {
  const guardado = respuestaGuardada();
  const precios = (guardado.precios || []).concat(guardado.respuesta.destacados);
  const vistos = new Set();
  const items = [];
  for (let i = 0; i < precios.length; i++) {
    const clave = precios[i].cadena + " " + precios[i].sku;
    if (vistos.has(clave) || !esCadenaConocida(precios[i].cadena)) { continue; }
    vistos.add(clave);
    items.push(itemDePrecio(precios[i]));
  }
  return items;
}

/* La oferta de la familia que ocupa el sitio de esta: su edición o una igual apuntada a mano */
function ofertaQueSustituye(item) {
  for (let i = 0; i < datos.ofertas.length; i++) {
    const oferta = datos.ofertas[i];
    const igual = oferta.tienda === item.tienda && normalizar(oferta.nombre) === normalizar(item.nombre);
    if (ofertaVigente(oferta) && (oferta.origenExterno === item.clave || igual)) { return oferta; }
  }
  return null;
}

/*
 * Lo que se ofrece en la pestaña: las promos vigentes, las bajadas y el precio de lo vinculado que está en
 * la lista. Lo que ya tiene su oferta familiar no se repite
 */
function itemsDeLaPestana() {
  const items = itemsDePromos();
  const conPromo = new Set();
  for (let i = 0; i < items.length; i++) {
    if (items[i].sku) { conPromo.add(items[i].cadena + " " + items[i].sku); }
  }
  const precios = itemsDePrecios();
  for (let i = 0; i < precios.length; i++) {
    const producto = productoDeItem(precios[i]);
    const seOfrece = precios[i].precioAntes !== null || Boolean(producto && pendienteDeProducto(producto.id));
    if (seOfrece && !conPromo.has(precios[i].cadena + " " + precios[i].sku)) { items.push(precios[i]); }
  }
  const libres = [];
  for (let i = 0; i < items.length; i++) {
    if (!ofertaQueSustituye(items[i])) { libres.push(items[i]); }
  }
  return libres;
}

function itemPorClave(clave) {
  const buscados = ui.busqueda ? itemsDeBusqueda(ui.busqueda.precios) : [];
  const items = itemsDePromos().concat(itemsDePrecios(), buscados, itemsDeTodosLosParecidos());
  return items[posicionPor(items, "clave", clave)] || itemDeCatalogo(clave);
}

/* Todo lo de fuera que es este producto de la familia */
function itemsDeProducto(productoId) {
  const producto = productoPorId(productoId);
  const items = itemsDePromos().concat(itemsDePrecios());
  const suyos = [];
  for (let i = 0; i < items.length; i++) {
    if (esElMismoProducto(producto, items[i])) { suyos.push(items[i]); }
  }
  return suyos;
}

/* Para la comparación general: solo precios de OpenCesta, con la forma de las filas de precios.js */
function filasExternasDeProducto(productoId) {
  const items = itemsDeProducto(productoId);
  const filas = [];
  for (let i = 0; i < items.length; i++) {
    const item = items[i];
    if (item.origen !== "opencesta") { continue; }
    const contenido = item.porMedida ?
      { cantidad: item.precio / item.porMedida.importe, medida: item.porMedida.medida } : null;
    filas.push({
      tienda: item.tienda, unidad: null, contenido: contenido, valor: item.precio, fecha: item.capturado,
      antiguo: esAntiguo(item.capturado), reciente: !esAntiguo(item.capturado), oferta: null, promocion: null,
      formato: null,
      externa: { nombre: item.nombre, zona: item.zona, inventado: item.fuente !== null, foto: urlDeFoto(item) }
    });
  }
  return filas;
}

/*
 * Lo que dirá la oferta familiar. Que solo vale en línea tiene que quedar escrito: el servidor no guarda
 * otra cosa que lo diga, y de ahí salen la etiqueta y que no compita
 */
function condicionDeItem(item) {
  const texto = item.textoPromo || "Precio web";
  const comprar = item.calculo ? item.calculo.comprar : 1;
  const conCantidad = comprar > 1 ? texto + " · comprando " + comprar : texto;
  const condicion = conCantidad.length <= MAXIMO_CONDICION ? conCantidad : texto;
  if (!item.soloOnline || /online/i.test(condicion)) { return condicion; }
  return ("Online · " + condicion).slice(0, MAXIMO_CONDICION);
}

/* La oferta familiar que se propone al cambiar una de fuera, todavía sin guardar */
function borradorDeItem(item, producto) {
  const calculo = item.calculo;
  const efectivo = calculo && calculo.unidad !== null ? redondearCentimos(calculo.unidad) : null;
  const precio = efectivo !== null ? efectivo : (item.precioDe === "final" && item.precio) || null;
  const antes = item.precioAntes || (item.precioDe === "unidad" ? item.precio : null);
  return {
    id: null, desde: null, productoId: producto ? producto.id : null, nombre: item.nombre, tienda: item.tienda,
    precio: precio, precioAntes: precio !== null && antes > precio ? antes : null,
    condicion: condicionDeItem(item),
    contenido: item.contenido || null, hasta: item.hasta || sumarDias(DIAS_DE_UN_PRECIO_COMO_OFERTA),
    origenExterno: item.clave, tipoPromo: item.tipoPromo, lleva: item.lleva, paga: item.paga, pct: item.pct,
    mezclable: item.mezclable, soloClub: item.soloClub, limite: item.limite
  };
}
