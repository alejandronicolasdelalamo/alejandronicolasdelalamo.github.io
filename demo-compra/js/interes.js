"use strict";
/*
 * Cuánto le interesa a la familia cada oferta de fuera, lo que oculta o prefiere y las tarjetas que tiene
 * (sin DOM). La puntuación se hace en el móvil con lo que ya hay en él.
 */

const PUNTOS_EN_LA_LISTA = 100;
const PUNTOS_VIGILADO = 60;
const PUNTOS_FAVORITO = 40;
const PUNTOS_COMPRA_FRECUENTE = 30;
const PUNTOS_MARCA_O_SECCION_PREFERIDA = 20;
const PUNTOS_SUPER_PREFERIDO = 10;
const PUNTOS_GRAN_AHORRO = 10;
const VECES_PARA_FRECUENTE = 3;
const DIAS_DE_COMPRA_FRECUENTE = 90;
const AHORRO_GRANDE = 25;
/* Desde cuántos puntos entra una oferta en cada sección */
const MINIMO_PARA_TU_LISTA = 100;
const MINIMO_INTERESANTE = 30;
const MAXIMO_ID = 120;
const MAXIMO_CLAVE = 80;
const VALOR_OCULTAR = "ocultar";
const VALOR_PREFERIR = "preferir";
/* No cuentan al comparar nombres. "sin" sí cuenta: cambia el producto */
const PALABRAS_VACIAS = ["a", "al", "con", "de", "del", "e", "el", "en", "la", "las", "los", "para", "y"];
const TARJETAS_DE_SUPER = { "Día": "Club Dia", "Carrefour": "Club Carrefour", "Ahorramás": "Club Ahorramás" };

/* ---------- Lo que se oculta o se prefiere ---------- */
function claveDeMarca(marca) {
  return normalizar(marca).trim().slice(0, MAXIMO_CLAVE);
}

/* El id sale de lo señalado: dos móviles que ocultan lo mismo no lo apuntan dos veces */
function idDeInteres(objetivo, clave) {
  return ("int:" + objetivo + ":" + normalizar(clave).replace(/[^\p{L}\p{N}:_ .-]/gu, "_")).slice(0, MAXIMO_ID);
}

function interesDe(objetivo, clave) {
  return buscarPorId(datos.intereses, idDeInteres(objetivo, clave));
}

function tieneInteres(objetivo, clave, valor) {
  const interes = interesDe(objetivo, clave);
  return Boolean(interes) && interes.valor === valor;
}

/* "nombre" es el que se enseña en "Ocultadas" */
function ponerInteres(objetivo, clave, valor, nombre) {
  const id = idDeInteres(objetivo, clave);
  quitarPorId(datos.intereses, id);
  datos.intereses.push({
    id: id, objetivo: objetivo, clave: clave, valor: valor, autor: ui.usuario,
    nombre: textoOpcional(nombre, MAXIMO_CLAVE)
  });
}

function interesesOcultos() {
  return filtrarPor(datos.intereses, "valor", VALOR_OCULTAR);
}

/* ---------- Tarjetas ---------- */
function tarjetasDeFamilia() {
  const ajuste = buscarPorId(datos.tarjetas, ID_TARJETAS);
  return ajuste ? ajuste.valor : [];
}

function ponerTarjeta(nombre, activa) {
  const elegidas = [];
  const todas = Object.values(TARJETAS_DE_SUPER);
  for (let i = 0; i < todas.length; i++) {
    const estaba = todas[i] === nombre ? activa : tarjetasDeFamilia().includes(todas[i]);
    if (estaba) { elegidas.push(todas[i]); }
  }
  const ajuste = buscarPorId(datos.tarjetas, ID_TARJETAS);
  if (ajuste) {
    ajuste.valor = elegidas;
  } else {
    datos.tarjetas.push({ id: ID_TARJETAS, valor: elegidas });
  }
}

/* Una oferta solo en línea no es un precio de tienda; la del club exige tener la tarjeta */
function cumpleCondiciones(oferta, tienda) {
  if (oferta.soloOnline) { return false; }
  return !oferta.soloClub || tarjetasDeFamilia().includes(TARJETAS_DE_SUPER[tienda]);
}

/* ---------- Emparejar con los productos de la familia ---------- */
/* Solo por el enlace puesto a mano o por el código de barras: nunca por parecido del nombre */
function esElMismoProducto(producto, item) {
  const enlaces = producto.enlacesExternos;
  if (item.sku && enlaces && enlaces[item.cadena] === item.sku) { return true; }
  if (!item.ean) { return false; }
  const codigos = producto.codigos || [];
  for (let i = 0; i < codigos.length; i++) {
    if (eanDePrecio(codigos[i]) === item.ean) { return true; }
  }
  return false;
}

/* Si hay varios, manda el que está en la lista */
function productoDeItem(item) {
  let elegido = null;
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado || !esElMismoProducto(producto, item)) { continue; }
    if (pendienteDeProducto(producto.id)) { return producto; }
    elegido = elegido || producto;
  }
  return elegido;
}

/* ---------- Parecido por nombre: solo para ordenar las promos, nunca para comparar, guardar ni vincular ---------- */
/* Las palabras de un nombre, sin tildes ni mayúsculas y con el singular y el plural igualados */
function palabrasDeNombre(nombre) {
  const trozos = normalizar(nombre).split(/[^a-z0-9]+/);
  const palabras = [];
  for (let i = 0; i < trozos.length; i++) {
    if (trozos[i] && !PALABRAS_VACIAS.includes(trozos[i])) { palabras.push(sinPlural(trozos[i])); }
  }
  return palabras;
}

/*
 * Prudente: la promo empieza como el producto, lleva todas sus palabras enteras y el diccionario no la
 * pone en otra sección ("Tomate frito" no son tomates)
 */
function coincidePorNombre(producto, nombrePromo) {
  const buscadas = palabrasDeNombre(producto.nombre);
  const palabras = palabrasDeNombre(nombrePromo);
  if (buscadas.length === 0 || buscadas[0] !== palabras[0]) { return false; }
  for (let i = 1; i < buscadas.length; i++) {
    if (!palabras.includes(buscadas[i])) { return false; }
  }
  const seccion = buscarEnDiccionario(nombrePromo).seccion;
  return seccion === SIN_CLASIFICAR || producto.seccion === SIN_CLASIFICAR || seccion === producto.seccion;
}

/* Entre los que interesan manda el de más puntos y, a igualdad, el de nombre más concreto */
function productoPorNombreDeItem(item, recientes) {
  if (item.origen !== "web") { return null; }
  let elegido = null;
  let mejores = 0;
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado || !coincidePorNombre(producto, item.nombre)) { continue; }
    const puntos = puntosDeProducto(producto, recientes);
    const masConcreto = elegido !== null && puntos === mejores &&
      palabrasDeNombre(producto.nombre).length > palabrasDeNombre(elegido.nombre).length;
    if (puntos > mejores || masConcreto) {
      elegido = producto;
      mejores = puntos;
    }
  }
  return elegido;
}

function seccionDeItem(item, producto) {
  return producto ? producto.seccion : buscarEnDiccionario(item.nombre).seccion;
}

/* Todo lo que se puede señalar de una oferta: [objetivo, clave] */
function objetivosDeItem(item, producto) {
  const objetivos = [["promo", item.clave], ["tienda", item.tienda]];
  if (producto) { objetivos.push(["producto", producto.id]); }
  if (item.marca) { objetivos.push(["marca", claveDeMarca(item.marca)]); }
  const seccion = seccionDeItem(item, producto);
  if (seccion !== SIN_CLASIFICAR) { objetivos.push(["seccion", seccion]); }
  return objetivos;
}

function estaOculta(item, producto) {
  const objetivos = objetivosDeItem(item, producto);
  for (let i = 0; i < objetivos.length; i++) {
    if (tieneInteres(objetivos[i][0], objetivos[i][1], VALOR_OCULTAR)) { return true; }
  }
  return false;
}

/* ---------- Puntuación ---------- */
/* En cuántas compras recientes sale cada producto */
function contarComprasRecientes() {
  const veces = new Map();
  for (let i = 0; i < datos.compras.length; i++) {
    const compra = datos.compras[i];
    if (diasDesde(compra.fecha) > DIAS_DE_COMPRA_FRECUENTE) { continue; }
    const vistos = new Set();
    for (let j = 0; j < compra.lineas.length; j++) {
      vistos.add(compra.lineas[j].productoId);
    }
    for (const id of vistos) {
      veces.set(id, (veces.get(id) || 0) + 1);
    }
  }
  return veces;
}

/* "recientes": lo de contarComprasRecientes(), para no recorrer las compras por cada producto */
function puntosDeProducto(producto, recientes = contarComprasRecientes()) {
  let puntos = pendienteDeProducto(producto.id) ? PUNTOS_EN_LA_LISTA : 0;
  if (producto.vigilado) { puntos += PUNTOS_VIGILADO; }
  if (producto.favorito) { puntos += PUNTOS_FAVORITO; }
  if (recientes.get(producto.id) >= VECES_PARA_FRECUENTE) { puntos += PUNTOS_COMPRA_FRECUENTE; }
  return puntos;
}

function puntosDeItem(item, producto, recientes) {
  let puntos = producto ? puntosDeProducto(producto, recientes) : 0;
  const marcaPreferida = Boolean(item.marca) && tieneInteres("marca", claveDeMarca(item.marca), VALOR_PREFERIR);
  if (marcaPreferida || tieneInteres("seccion", seccionDeItem(item, producto), VALOR_PREFERIR)) {
    puntos += PUNTOS_MARCA_O_SECCION_PREFERIDA;
  }
  if (tieneInteres("tienda", item.tienda, VALOR_PREFERIR)) { puntos += PUNTOS_SUPER_PREFERIDO; }
  if (item.calculo && item.calculo.ahorro >= AHORRO_GRANDE) { puntos += PUNTOS_GRAN_AHORRO; }
  return puntos;
}

function ahorroDeEntrada(entrada) {
  return (entrada.item.calculo && entrada.item.calculo.ahorro) || 0;
}

/* Primero los puntos y después el ahorro */
function compararEntradas(primera, segunda) {
  return segunda.puntos - primera.puntos || ahorroDeEntrada(segunda) - ahorroDeEntrada(primera) ||
    compararNombre(primera.item, segunda.item);
}

/*
 * { lista, interesan, resto }, cada una con entradas { item, producto, porNombre, puntos } ya ordenadas y sin
 * lo oculto. "producto" es el emparejado de verdad; "porNombre", el que solo se parece
 */
function clasificarItems(items) {
  const secciones = { lista: [], interesan: [], resto: [] };
  const recientes = contarComprasRecientes();
  for (let i = 0; i < items.length; i++) {
    const producto = productoDeItem(items[i]);
    const porNombre = producto ? null : productoPorNombreDeItem(items[i], recientes);
    const referencia = producto || porNombre;
    if (estaOculta(items[i], referencia)) { continue; }
    const entrada = {
      item: items[i], producto: producto, porNombre: porNombre, puntos: puntosDeItem(items[i], referencia, recientes)
    };
    if (entrada.puntos >= MINIMO_PARA_TU_LISTA) {
      secciones.lista.push(entrada);
    } else if (entrada.puntos >= MINIMO_INTERESANTE) {
      secciones.interesan.push(entrada);
    } else {
      secciones.resto.push(entrada);
    }
  }
  secciones.lista.sort(compararEntradas);
  secciones.interesan.sort(compararEntradas);
  secciones.resto.sort(compararEntradas);
  return secciones;
}
