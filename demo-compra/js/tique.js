"use strict";
/* Tique de compra: limpiar lo leído, emparejarlo con los productos y guardarlo (sin DOM) */

const MAXIMO_LINEAS_TIQUE = 200;
const MAXIMO_TEXTO_LINEA = 80;
const MAXIMO_IMPORTE = 100000;
const MAXIMO_FORMATO_LEIDO = 20;
const UNIDAD_PACK = "pack";
/* La respuesta a "¿es la misma compra que apuntasteis desde la receta?" */
const MISMA_COMPRA = "si";
/* Diferencia admitida entre el total leído y la suma de las líneas */
const TOLERANCIA_TIQUE = 0.02;
/* Con menos letras, un principio de palabra podría ser cualquier cosa */
const MINIMO_LETRAS_PREFIJO = 4;
const UNIDADES_DE_TIQUE = ["ud", "kg", "litro"];
/* Totales e impuestos: ni son productos ni suman */
const PATRON_RESUMEN = /^(sub)?total\b|^importe\b|^iva\b|\biva\s*\d|^base imponible|^cuota\b|^entregado\b|^cambio\b|^a devolver|^tarjeta\b|^efectivo\b/;
const PATRON_DESCUENTO = /\bdto\b|\bdcto\b|\bdescuento|\bcupon/;
/* Un descuento de toda la compra no es de ningún artículo */
const PATRON_DESCUENTO_GENERAL = /cliente|\bclub|\bcupon|\btotal|\bvales?\b/;
/* La bolsa de la caja se paga pero no se guarda; las de basura sí son un producto */
const PATRON_BOLSA = /^(\d+\s+)?bolsas?\b(?!.*basura)/;
/* Se pagan pero no van a Casa */
const PATRON_NO_VA_A_CASA = /parking|aparcamiento|\benvio\b|reparto|domicilio|recarga|\benvase|deposito/;
const ABREVIATURAS = {
  lch: "leche", lech: "leche", semi: "semidesnatada", semid: "semidesnatada", semidesn: "semidesnatada", desn: "desnatada",
  desnat: "desnatada", ent: "entera", yog: "yogur", yogh: "yogur", tom: "tomate", tomat: "tomate", frit: "frito",
  choc: "chocolate", gall: "galletas", galle: "galletas", deterg: "detergente", det: "detergente", suaviz: "suavizante",
  hig: "higienico", pap: "papel", zanah: "zanahoria", zanahor: "zanahoria", mant: "mantequilla", aceit: "aceite",
  ac: "aceite", ol: "oliva", cerv: "cerveza", jam: "jamon", pech: "pechuga", congel: "congelado", cong: "congelado",
  ref: "refresco", dent: "dientes", serv: "servilletas", huev: "huevos", mac: "macarrones", mer: "merluza",
  tern: "ternera", lav: "lavavajillas", freg: "fregasuelos", plat: "platano", manz: "manzana"
};
/* Marcas y medidas que no dicen qué es el producto */
const PALABRAS_SOBRANTES = [
  "hacendado", "deliplus", "alipende", "carrefour", "auchan", "eroski", "bosque", "verde", "marca", "pack", "pqt", "paq",
  "ud", "uds", "un", "unid", "kg", "kgs", "g", "gr", "grs", "l", "lt", "ml", "cl", "x"
];
const PALABRAS_DE_ENLACE = ["de", "del", "con", "el", "la", "los", "las", "y", "al", "a"];

/* ---------- Palabras de una línea ---------- */
function esPalabraUtil(palabra) {
  return palabra !== "" && !/\d/.test(palabra) && !PALABRAS_SOBRANTES.includes(palabra);
}

/* Sin tildes, sin cantidades ni marcas y con las abreviaturas desplegadas */
function palabrasDeTique(texto) {
  const trozos = normalizar(texto).split(/[^a-z0-9ñ]+/);
  const palabras = [];
  for (let i = 0; i < trozos.length; i++) {
    if (!esPalabraUtil(trozos[i])) { continue; }
    palabras.push(Object.hasOwn(ABREVIATURAS, trozos[i]) ? ABREVIATURAS[trozos[i]] : trozos[i]);
  }
  return palabras;
}

function nombreLegible(texto) {
  const palabras = palabrasDeTique(texto);
  if (palabras.length === 0) { return conMayuscula(normalizar(texto)); }
  return conMayuscula(corregirNombre(palabras.join(" ")));
}

function palabrasConSentido(palabras) {
  const resultado = [];
  for (let i = 0; i < palabras.length; i++) {
    if (!PALABRAS_DE_ENLACE.includes(palabras[i])) { resultado.push(palabras[i]); }
  }
  return resultado;
}

/* Iguales salvo el plural, o la del tique es el principio de la otra */
function coincidePalabra(delTique, delProducto) {
  if (sinPlural(delTique) === sinPlural(delProducto)) { return true; }
  return delTique.length >= MINIMO_LETRAS_PREFIJO && delProducto.startsWith(delTique);
}

function estaCubierta(palabra, otras, esDelTique) {
  for (let i = 0; i < otras.length; i++) {
    if (esDelTique ? coincidePalabra(palabra, otras[i]) : coincidePalabra(otras[i], palabra)) { return true; }
  }
  return false;
}

function estanTodas(palabras, otras, sonDelTique) {
  for (let i = 0; i < palabras.length; i++) {
    if (!estaCubierta(palabras[i], otras, sonDelTique)) { return false; }
  }
  return palabras.length > 0;
}

/* ---------- Emparejar ---------- */
/* El tomate frito no es un tomate: si el diccionario los pone en secciones distintas, no casan */
function seccionesChocan(nombre, producto) {
  const seccion = buscarEnDiccionario(nombre).seccion;
  const delProducto = buscarEnDiccionario(producto.nombre).seccion;
  return seccion !== SIN_CLASIFICAR && delProducto !== SIN_CLASIFICAR && seccion !== delProducto;
}

/*
 * El mejor producto, solo si no hay empate. Con "enElTique" se exige que todo su nombre esté en la línea;
 * sin él, que toda la línea esté en su nombre.
 */
function mejorPorPalabras(palabras, nombre, enElTique) {
  let mejor = null;
  let puntos = 0;
  let empate = false;
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado || seccionesChocan(nombre, producto)) { continue; }
    const suyas = palabrasConSentido(normalizar(producto.nombre).split(" "));
    const casa = enElTique ? estanTodas(suyas, palabras, false) : estanTodas(palabras, suyas, true);
    if (!casa) { continue; }
    if (suyas.length > puntos) {
      mejor = producto;
      puntos = suyas.length;
      empate = false;
    } else if (suyas.length === puntos) {
      empate = true;
    }
  }
  return empate ? null : mejor;
}

/* Primero lo aprendido, luego las abreviaturas y por último las palabras sueltas */
function emparejarTexto(texto) {
  const legible = nombreLegible(texto);
  const directo = productoPorNombre(texto) || productoPorNombre(legible);
  if (directo) { return directo; }
  const palabras = palabrasConSentido(normalizar(legible).split(" "));
  return mejorPorPalabras(palabras, legible, true) || mejorPorPalabras(palabras, legible, false);
}

/* Cada caja de lo que se cuenta suelto (huevos, yogures) trae varias unidades */
function unidadDeLinea(producto, leida) {
  if (leida !== "ud" || !producto) { return leida; }
  if (producto.cuenta && producto.cuenta.porCompra > 1) {
    return producto.unidad === producto.cuenta.unidad ? "pack" : producto.unidad;
  }
  return UNIDADES_FRACCIONABLES.includes(producto.unidad) ? "ud" : producto.unidad;
}

/* ---------- De lo leído a la revisión ---------- */
/* "resumen": se ignora; "ajuste": solo cuenta en la suma; "producto": se revisa */
function tipoDeLinea(texto, importe) {
  const normal = normalizar(texto);
  if (PATRON_RESUMEN.test(normal)) { return "resumen"; }
  const resta = PATRON_DESCUENTO.test(normal) || importe < 0;
  return resta || PATRON_BOLSA.test(normal) ? "ajuste" : "producto";
}

function importeDeAjuste(texto, importe) {
  return PATRON_DESCUENTO.test(normalizar(texto)) ? -Math.abs(importe) : importe;
}

function crearLineaDeRevision(texto, leida) {
  const producto = emparejarTexto(texto);
  const unidad = UNIDADES_DE_TIQUE.includes(leida.unidad) ? leida.unidad : "ud";
  return {
    original: texto,
    productoId: producto ? producto.id : null,
    nombre: producto ? producto.nombre : nombreLegible(texto),
    cantidad: numeroSeguro(leida.cantidad, MAXIMA_CUANTIA) || 1,
    unidadLeida: unidad,
    unidad: unidadDeLinea(producto, unidad),
    importe: numeroSeguro(leida.importe, MAXIMO_IMPORTE),
    precioUnidad: numeroSeguro(leida.precioUnidad, MAXIMO_IMPORTE),
    formato: textoSeguro(leida.formato, MAXIMO_FORMATO_LEIDO) || null,
    promocion: leida.oferta === true,
    descuento: 0,
    /* null: se propone solo; si no, lo escrito en la revisión */
    contenidoEscrito: null,
    guardarPrecio: producto !== null && leida.importe > 0,
    dudosa: producto === null,
    incluir: producto !== null,
    aCasa: !PATRON_NO_VA_A_CASA.test(normalizar(texto))
  };
}

function tiendaDeTique(texto) {
  const normal = normalizar(textoSeguro(texto, MAXIMO_TEXTO_LINEA));
  for (let i = 0; i < TIENDAS.length; i++) {
    const tienda = normalizar(TIENDAS[i]);
    if (new RegExp("(^|[^a-z])" + tienda + "($|[^a-z])").test(normal)) { return TIENDAS[i]; }
  }
  return "Otros";
}

/* Admite 2026-11-27, 27/11/2026 y 27/11/26; si no es una fecha que exista, devuelve null */
function fechaDeTique(texto) {
  const limpio = textoSeguro(texto, MAXIMO_TEXTO_LINEA);
  const iso = /(\d{4})-(\d{2})-(\d{2})/.exec(limpio);
  const local = /(?:^|\D)(\d{1,2})([\/.-])(\d{1,2})\2(\d{4}|\d{2})(?!\d)/.exec(limpio);
  if (!iso && !local) { return null; }
  const anio = local && local[4].length === 2 ? "20" + local[4] : local && local[4];
  const partes = iso ? [iso[1], iso[2], iso[3]] : [anio, local[3], local[1]];
  const fecha = partes[0] + "-" + partes[1].padStart(2, "0") + "-" + partes[2].padStart(2, "0");
  return textoDeFecha(fechaDeTexto(fecha)) === fecha ? fecha : null;
}

/* Un descuento que sigue a un artículo es suyo: lo deja en promoción y con su precio rebajado */
function aplicarDescuento(linea, resta) {
  if (!linea || linea.importe === null || !(resta > 0) || resta >= linea.importe - linea.descuento) { return; }
  linea.descuento = redondear(linea.descuento + resta);
  linea.promocion = true;
}

/* Respuesta de /api/ia/tique (o del texto pegado) convertida en algo que se puede revisar */
function crearRevision(respuesta) {
  const leidas = Array.isArray(respuesta.lineas) ? respuesta.lineas.slice(0, MAXIMO_LINEAS_TIQUE) : [];
  const revision = {
    tienda: tiendaDeTique(respuesta.tienda),
    fecha: fechaDeTique(respuesta.fecha) || textoDeFecha(HOY),
    total: numeroSeguro(respuesta.total, MAXIMO_IMPORTE),
    ajustes: 0, lineas: [], noQuitar: {}, incompleto: respuesta.incompleto === true,
    /* null: la última escrita en ese súper */
    localidad: null
  };
  /* El artículo al que se aplicaría un descuento: el de justo antes */
  let anterior = null;
  for (let i = 0; i < leidas.length; i++) {
    const leida = leidas[i] || {};
    const texto = textoSeguro(leida.texto, MAXIMO_TEXTO_LINEA);
    if (!texto) { continue; }
    const importe = Number.isFinite(leida.importe) ? leida.importe : 0;
    const tipo = tipoDeLinea(texto, importe);
    if (tipo === "producto") {
      anterior = crearLineaDeRevision(texto, leida);
      revision.lineas.push(anterior);
      continue;
    }
    const ajuste = tipo === "ajuste" ? importeDeAjuste(texto, importe) : 0;
    revision.ajustes = redondear(revision.ajustes + ajuste);
    if (ajuste < 0 && !PATRON_DESCUENTO_GENERAL.test(normalizar(texto))) {
      aplicarDescuento(anterior, -ajuste);
    } else {
      anterior = null;
    }
  }
  return revision;
}

/* ---------- Texto pegado, sin IA ---------- */
function importeEscrito(texto) {
  return Number(texto.replace(",", "."));
}

/* "0,850 kg x 1,99 €/kg 1,69": el peso de la línea de arriba */
function leerPeso(texto, anterior) {
  const peso = /^(\d+[.,]\d+)\s*kg\b.*?(\d+[.,]\d{2})\s*€?$/i.exec(texto);
  if (!peso || !anterior) { return null; }
  return { texto: anterior, cantidad: importeEscrito(peso[1]), unidad: "kg", importe: importeEscrito(peso[2]) };
}

/* "2 YOGUR NATURAL 0,60 1,20": cantidad, nombre y, al final, el importe */
function leerLineaConPrecio(texto) {
  const partes = /^(.*?[^\d\s€,.-].*?)((?:\s+-?\d+[.,]\d{2}\s*€?)+)$/.exec(texto);
  if (!partes) { return null; }
  const importes = partes[2].match(/-?\d+[.,]\d{2}/g);
  const cantidad = /^(\d{1,2})\s+(.+)$/.exec(partes[1]);
  return {
    texto: cantidad ? cantidad[2] : partes[1], cantidad: cantidad ? Number(cantidad[1]) : 1, unidad: "ud",
    importe: importeEscrito(importes[importes.length - 1])
  };
}

function interpretarTextoDeTique(texto) {
  const respuesta = { tienda: "", fecha: "", total: null, lineas: [] };
  const renglones = texto.split("\n");
  /* Un renglón sin precio solo sirve si el siguiente dice cuánto pesa */
  let sinPrecio = "";
  for (let i = 0; i < renglones.length; i++) {
    const renglon = renglones[i].trim();
    const linea = leerPeso(renglon, sinPrecio) || leerLineaConPrecio(renglon);
    sinPrecio = "";
    if (linea) {
      const esTotal = /^total\b/.test(normalizar(linea.texto));
      if (esTotal && respuesta.total === null) { respuesta.total = linea.importe; }
      respuesta.lineas.push(linea);
    } else if (fechaDeTique(renglon)) {
      respuesta.fecha = respuesta.fecha || fechaDeTique(renglon);
    } else if (tiendaDeTique(renglon) !== "Otros") {
      respuesta.tienda = respuesta.tienda || renglon;
    } else {
      sinPrecio = renglon;
    }
  }
  return respuesta;
}

/* ---------- Totales y repetidos ---------- */
function sumaDeRevision(revision) {
  let suma = revision.ajustes;
  for (let i = 0; i < revision.lineas.length; i++) {
    suma += revision.lineas[i].importe || 0;
  }
  return redondear(suma);
}

function totalCuadra(revision) {
  return revision.total === null || Math.abs(revision.total - sumaDeRevision(revision)) <= TOLERANCIA_TIQUE + 1e-9;
}

/* El importe que se guarda: el leído o, si falta, la suma */
function ticketDeRevision(revision) {
  return revision.total === null ? Math.max(0, sumaDeRevision(revision)) : revision.total;
}

/* Misma tienda, mismo día y mismo total */
function esTiqueRepetido(revision) {
  const total = ticketDeRevision(revision);
  for (let i = 0; i < datos.compras.length; i++) {
    const compra = datos.compras[i];
    if (compra.tienda === revision.tienda && compra.ticket !== null && Math.abs(compra.ticket - total) < 0.005 &&
      textoDeFecha(new Date(compra.fecha)) === revision.fecha) { return true; }
  }
  return false;
}

/* ---------- Líneas elegidas ---------- */
function asignarProducto(linea, producto) {
  linea.productoId = producto ? producto.id : null;
  if (producto) { linea.nombre = producto.nombre; }
  linea.unidad = unidadDeLinea(producto, linea.unidadLeida);
}

/* El producto al que irá la línea si ya existe; si va a crearse, undefined o null */
function productoDeLinea(linea) {
  return linea.productoId ? productoPorId(linea.productoId) : productoPorNombre(linea.nombre.trim());
}

function sePuedeGuardar(linea) {
  return linea.incluir && linea.cantidad > 0 && (linea.productoId !== null || linea.nombre.trim() !== "");
}

function lineasParaGuardar(revision) {
  const resultado = [];
  for (let i = 0; i < revision.lineas.length; i++) {
    if (sePuedeGuardar(revision.lineas[i])) { resultado.push(revision.lineas[i]); }
  }
  return resultado;
}

/* Lo apuntado en la lista que aparece en el tique */
function pendientesDeRevision(revision) {
  const ids = new Set();
  const lineas = lineasParaGuardar(revision);
  for (let i = 0; i < lineas.length; i++) {
    const producto = productoDeLinea(lineas[i]);
    if (producto) { ids.add(producto.id); }
  }
  const resultado = [];
  for (let i = 0; i < datos.pendientes.length; i++) {
    if (ids.has(datos.pendientes[i].productoId)) { resultado.push(datos.pendientes[i]); }
  }
  return resultado;
}

/* ---------- Guardar ---------- */
function olvidarAliasEnOtros(producto, texto) {
  for (let i = 0; i < datos.productos.length; i++) {
    if (datos.productos[i] !== producto) { olvidarAlias(datos.productos[i], texto); }
  }
}

/* La próxima vez, esa línea del tique ya se sabe qué es */
function aprenderAliasDeTique(producto, texto) {
  olvidarAliasEnOtros(producto, texto);
  const anteriores = producto.alias || [];
  if (sinPlural(producto.nombre) === sinPlural(texto) || posicionDeAlias(anteriores, texto) >= 0) { return; }
  producto.alias = anteriores.concat(texto).slice(-MAXIMO_ALIAS);
}

/* ---------- Precios del tique ---------- */
/*
 * Precio de una unidad de venta: lo pagado entre la cantidad. El impreso (€/kg, €/l o €/ud) solo vale si
 * habla de la misma unidad, es decir, si multiplicado por la cantidad da lo pagado: el €/l de un pack no vale.
 */
function precioDeLineaDeTique(linea) {
  const pagado = linea.importe - linea.descuento;
  if (!(pagado > 0) || !(linea.cantidad > 0)) { return null; }
  const valeElImpreso = linea.precioUnidad !== null && linea.unidad === linea.unidadLeida &&
    Math.abs(linea.precioUnidad * linea.cantidad - pagado) <= TOLERANCIA_TIQUE + 1e-9;
  return redondearCentimos(valeElImpreso ? linea.precioUnidad : pagado / linea.cantidad);
}

/* Lo escrito en la revisión; si no, lo que diga el tique y, si calla, lo que se sabía de ese súper */
function contenidoDeLineaDeTique(linea, producto, tienda) {
  if (vendidoPorMedida(linea.unidad)) { return null; }
  if (linea.contenidoEscrito !== null) { return leerContenido(linea.contenidoEscrito); }
  /* De un pack solo vale lo que diga cuántos trae: el tamaño suelto no es el del pack */
  if (linea.unidad === UNIDAD_PACK) {
    return leerContenidoDePack(linea.formato) || leerContenidoDePack(linea.original);
  }
  const leido = leerContenido(linea.formato) || leerContenido(linea.original);
  if (leido || !producto) { return leido; }
  const sabido = buscarPorId(datos.precios, idPrecio(producto.id, tienda));
  return sabido && sabido.unidad === linea.unidad ? sabido.contenido : null;
}

function localidadDeRevision(revision) {
  return revision.localidad === null ? ultimaLocalidad(revision.tienda) : revision.localidad;
}

/* Si al guardar esta línea quedará anotado su precio */
function daPrecio(linea, producto, revision) {
  const precio = precioDeLineaDeTique(linea);
  if (!sePuedeGuardar(linea) || !linea.guardarPrecio || precio === null || !sePuedeAnotar(precio, revision.fecha)) {
    return false;
  }
  const sabido = producto ? buscarPorId(datos.precios, idPrecio(producto.id, revision.tienda)) : null;
  return !sabido || sabido.fecha <= revision.fecha;
}

/* Cuántos precios se guardarán: uno por producto, aunque salga en varias líneas */
function totalDePreciosDeTique(revision) {
  const productos = new Set();
  for (let i = 0; i < revision.lineas.length; i++) {
    const producto = productoDeLinea(revision.lineas[i]) || null;
    if (daPrecio(revision.lineas[i], producto, revision)) {
      productos.add(producto ? producto.id : sinPlural(revision.lineas[i].nombre.trim()));
    }
  }
  return productos.size;
}

function recordarPrecio(producto, linea, revision, localidad) {
  if (!linea.guardarPrecio || precioDeLineaDeTique(linea) === null) { return; }
  anotarPrecio({
    productoId: producto.id, tienda: revision.tienda, precio: precioDeLineaDeTique(linea), unidad: linea.unidad,
    fecha: revision.fecha, origen: ORIGEN_TIQUE, localidad: localidad, cantidad: linea.cantidad,
    formato: linea.formato, contenido: contenidoDeLineaDeTique(linea, producto, revision.tienda),
    promocion: linea.promocion
  });
}

function crearLineaDeCompra(producto, linea) {
  const comprada = { id: nuevoId(), productoId: producto.id, cantidad: linea.cantidad, unidad: linea.unidad };
  if (linea.importe !== null) { comprada.precio = linea.importe; }
  return comprada;
}

/* Prepara cada producto y devuelve las líneas de la compra y las que van a Casa */
function anotarProductosDeTique(revision) {
  const lineas = lineasParaGuardar(revision);
  const compradas = [];
  const paraCasa = [];
  const localidad = localidadDeRevision(revision);
  for (let i = 0; i < lineas.length; i++) {
    const linea = lineas[i];
    const producto = productoDeLinea(linea) || obtenerProducto(conMayuscula(linea.nombre.trim()), linea.unidad);
    aprenderAliasDeTique(producto, linea.original);
    /* "Otros" es no saber dónde: no cambia dónde se suele comprar */
    if (revision.tienda !== "Otros") { producto.tiendaHabitual = revision.tienda; }
    recordarPrecio(producto, linea, revision, localidad);
    const comprada = crearLineaDeCompra(producto, linea);
    compradas.push(comprada);
    if (linea.aCasa) {
      producto.seguirEnCasa = true;
      paraCasa.push(comprada);
    }
  }
  return { compradas: compradas, paraCasa: paraCasa };
}

/* Guarda en Casa sin que desaparezca nada de la lista que no se haya marcado */
function guardarEnCasaSinTocarLista(articulos) {
  const antes = datos.pendientes.slice();
  const guardados = guardarCompradosEnCasa(articulos);
  for (let i = 0; i < antes.length; i++) {
    if (!datos.pendientes.includes(antes[i])) { datos.pendientes.splice(i, 0, antes[i]); }
  }
  return guardados;
}

/* Las compras van de la más nueva a la más antigua */
function insertarCompra(compra) {
  let posicion = 0;
  while (posicion < datos.compras.length && compararCompras(datos.compras[posicion], compra) < 0) {
    posicion++;
  }
  datos.compras.splice(posicion, 0, compra);
}

function fechaDeCompra(fecha) {
  const dia = fechaDeTexto(fecha);
  dia.setHours(12);
  return dia.toISOString();
}

function idsDeProductos(lineas) {
  const ids = [];
  for (let i = 0; i < lineas.length; i++) {
    ids.push(lineas[i].productoId);
  }
  return ids;
}

/* Todo en un solo cambio. Devuelve null si no hay nada que guardar */
function guardarTique(revision) {
  if (lineasParaGuardar(revision).length === 0) { return null; }
  const marcados = pendientesDeRevision(revision);
  const copia = iniciarCambio();
  const anotados = anotarProductosDeTique(revision);
  const compra = {
    id: nuevoId(), fecha: fechaDeCompra(revision.fecha), tienda: revision.tienda, quien: ui.usuario,
    ticket: ticketDeRevision(revision), lineas: anotados.compradas
  };
  if (revision.mismaCompra === MISMA_COMPRA) {
    sustituirGastosDeReceta(gastosDeRecetaDe(revision.fecha, revision.tienda), compra.id);
  }
  insertarCompra(compra);
  let quitados = 0;
  for (let i = 0; i < marcados.length; i++) {
    if (revision.noQuitar[marcados[i].id]) { continue; }
    quitarPorId(datos.pendientes, marcados[i].id);
    quitados++;
  }
  const guardados = guardarEnCasaSinTocarLista(anotados.paraCasa);
  registrarCambio();
  return {
    copia: copia, apuntados: anotados.compradas.length, enCasa: guardados.length, quitados: quitados, guardados: guardados,
    productos: idsDeProductos(anotados.compradas)
  };
}
