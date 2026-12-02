"use strict";
/* Precios y ofertas que ha visto la familia: contenido, comparación y vigencia (sin DOM) */

/* ---------- Contenido de cada unidad de venta ---------- */
const MEDIDAS = ["kg", "litro", "ud"];
const NOMBRE_DE_MEDIDA = { kg: "kg", litro: "l", ud: "ud" };
/* Cómo se escribe cada unidad: [medida, por cuánto se divide] */
const UNIDADES_DE_CONTENIDO = {
  ml: ["litro", 1000], cl: ["litro", 100], l: ["litro", 1], lt: ["litro", 1], litro: ["litro", 1], litros: ["litro", 1],
  g: ["kg", 1000], gr: ["kg", 1000], grs: ["kg", 1000], gramos: ["kg", 1000], kg: ["kg", 1], kgs: ["kg", 1],
  kilo: ["kg", 1], kilos: ["kg", 1], ud: ["ud", 1], uds: ["ud", 1], unidad: ["ud", 1], unidades: ["ud", 1]
};
/*
 * "500 g", "6x1L" o "12 latas de 33 cl": [veces, cantidad, unidad]. Sin veces, delante del número no puede
 * haber otro número (no se usa "mirar atrás": los iPhone antiguos no lo entienden)
 */
const PATRON_CONTENIDO = new RegExp(
  "(?:(\\d{1,3})\\s*(?:x|×|(?:latas|bricks|briks|botellas|botellines|tarrinas|sobres)(?:\\s+de)?)\\s*|^|[^\\d.,])" +
  "(\\d+(?:[.,]\\d+)?)\\s*(ml|cl|litros|litro|lt|l|kgs|kg|kilos|kilo|gramos|grs|gr|g|unidades|unidad|uds|ud)(?![a-z])");
/* "PACK 6": cuántos trae, si ese número no es a su vez un tamaño ("PACK 6 UD", "PACK 2x1L") */
const PATRON_PACK = /\bpack\s*(?:de\s*)?(\d{1,3})(?![\d.,]|\s*(?:(?:ml|cl|l|lt|litros?|g|gr|grs|kg|kgs|ud|uds|unidad|unidades)(?![a-z])|x|×))/;
const MAXIMO_CONTENIDO = 100000;
const MILLONESIMAS = 1000000;

/* ---------- Precios ---------- */
const PRECIO_MINIMO = 0.01;
const PRECIO_MAXIMO = 9999;
const ORIGEN_TIQUE = "tique";
const ORIGEN_MANO = "mano";
const ORIGEN_ESCANER = "escaner";
const MARCA_EJEMPLO = "Ejemplo";
const MAXIMO_NOMBRE_OFERTA = 80;
const MAXIMO_CONDICION = 40;
const MAXIMO_FORMATO = 60;
const MAXIMO_LOCALIDAD = 40;
/* Pasado este plazo, un precio se enseña en gris y ya no compite */
const DIAS_PRECIO_ANTIGUO = 90;
/* Por debajo de un céntimo por kilo, litro o unidad, dos precios son iguales */
const DIFERENCIA_DE_EMPATE = 0.01;
/* Las ofertas se borran solas pasado este plazo, de pocas en pocas */
const DIAS_OFERTA_BORRABLE = 30;
const MAXIMO_OFERTAS_BORRADAS = 50;
const DIAS_SEMANA_CORTOS = ["dom.", "lun.", "mar.", "mié.", "jue.", "vie.", "sáb."];

/* Devuelve {cantidad, medida} o null si el texto no dice cuánto trae */
function leerContenido(texto) {
  const partes = PATRON_CONTENIDO.exec(String(texto || "").toLowerCase());
  if (!partes) { return null; }
  const unidad = UNIDADES_DE_CONTENIDO[partes[3]];
  const veces = partes[1] ? Number(partes[1]) : 1;
  const cantidad = Math.round(veces * Number(partes[2].replace(",", ".")) / unidad[1] * MILLONESIMAS) / MILLONESIMAS;
  return cantidad > 0 && cantidad <= MAXIMO_CONTENIDO ? { cantidad: cantidad, medida: unidad[0] } : null;
}

/* El contenido de un pack entero; null si no se sabe con seguridad cuántos trae */
function leerContenidoDePack(texto) {
  const escrito = String(texto || "").toLowerCase();
  const contenido = leerContenido(escrito);
  if (!contenido) { return null; }
  /* Con "6x33 cl" ya viene multiplicado */
  if (PATRON_CONTENIDO.exec(escrito)[1]) { return contenido; }
  const pack = PATRON_PACK.exec(escrito);
  if (!pack || contenido.medida === "ud") { return null; }
  const cantidad = Math.round(contenido.cantidad * Number(pack[1]) * MILLONESIMAS) / MILLONESIMAS;
  return cantidad > 0 && cantidad <= MAXIMO_CONTENIDO ? { cantidad: cantidad, medida: contenido.medida } : null;
}

/*
 * { unidades, juntas }: cuántas dice el nombre que trae el envase (1 si no lo dice) y si el número va
 * pegado al tamaño ("6x1L", "12 latas de 33 cl"), que entonces es seguro el de cada una
 */
function unidadesDelEnvase(texto) {
  const escrito = String(texto || "").toLowerCase();
  const partes = PATRON_CONTENIDO.exec(escrito);
  if (partes && partes[1]) { return { unidades: Number(partes[1]), juntas: true }; }
  const pack = PATRON_PACK.exec(escrito);
  return { unidades: pack ? Number(pack[1]) : 1, juntas: false };
}

/* Como se escribe en el campo: leerContenido lo vuelve a entender */
function textoContenido(contenido) {
  if (!contenido) { return ""; }
  const cantidad = String(contenido.cantidad).replace(".", ",");
  return cantidad + " " + NOMBRE_DE_MEDIDA[contenido.medida];
}

/* Lo que se vende por kilos o litros ya dice cuánto trae */
function vendidoPorMedida(unidad) {
  return UNIDADES_FRACCIONABLES.includes(unidad);
}

function contenidoDePrecio(unidad, contenido) {
  return vendidoPorMedida(unidad) ? { cantidad: 1, medida: unidad } : contenido || null;
}

function precioPorMedida(valor, contenido) {
  return valor / contenido.cantidad;
}

function textoPorMedida(valor, contenido) {
  return formatearPrecio(precioPorMedida(valor, contenido)) + "/" + NOMBRE_DE_MEDIDA[contenido.medida];
}

function redondearCentimos(valor) {
  return Math.round(valor * 100) / 100;
}

function precioEnRango(valor) {
  return Number.isFinite(valor) && valor >= PRECIO_MINIMO && valor <= PRECIO_MAXIMO;
}

/* En una sola línea y sin pasar del máximo; null si queda vacío */
function textoOpcional(texto, maximo) {
  const limpio = String(texto || "").replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, maximo).trim();
  return limpio || null;
}

/* El servidor solo admite EAN-8 y EAN-13; un UPC-A es un EAN-13 que empieza por cero */
function eanDePrecio(codigo) {
  const ean = codigo && codigo.length === 12 ? "0" + codigo : codigo;
  return ean && /^(\d{8}|\d{13})$/.test(ean) && esCodigoValido(ean) ? ean : null;
}

/* ---------- Anotar un precio ---------- */
function mismaPresentacion(anterior, visto) {
  return anterior.unidad === visto.unidad && mismoValor(anterior.contenido, visto.contenido || null);
}

/* Si lo último visto es una promoción, se conserva el último precio sin ella */
function precioNormalQueSeConserva(anterior, visto) {
  if (!visto.promocion || !anterior || !mismaPresentacion(anterior, visto)) {
    return { precioNormal: null, fechaNormal: null };
  }
  if (!anterior.promocion) { return { precioNormal: anterior.precio, fechaNormal: anterior.fecha }; }
  return { precioNormal: anterior.precioNormal, fechaNormal: anterior.fechaNormal };
}

/* Nadie ha visto todavía un precio de un día que no ha llegado */
function sePuedeAnotar(precio, fecha) {
  return precioEnRango(redondearCentimos(precio)) && fecha <= textoDeFecha(HOY);
}

/*
 * Guarda el último precio de un producto en un súper. "visto" lleva productoId, tienda, precio, unidad, fecha y
 * origen, y puede llevar localidad, cantidad, formato, contenido, ean y promocion. No pisa uno más reciente.
 */
function anotarPrecio(visto) {
  if (!sePuedeAnotar(visto.precio, visto.fecha)) { return false; }
  const id = idPrecio(visto.productoId, visto.tienda);
  const posicion = posicionPor(datos.precios, "id", id);
  const anterior = datos.precios[posicion] || null;
  if (anterior && visto.fecha < anterior.fecha) { return false; }
  const nuevo = Object.assign({
    id: id, productoId: visto.productoId, tienda: visto.tienda, precio: redondearCentimos(visto.precio),
    unidad: visto.unidad, fecha: visto.fecha, origen: visto.origen,
    localidad: textoOpcional(visto.localidad, MAXIMO_LOCALIDAD), cantidad: visto.cantidad || null,
    formato: textoOpcional(visto.formato, MAXIMO_FORMATO),
    contenido: vendidoPorMedida(visto.unidad) ? null : visto.contenido || null,
    ean: eanDePrecio(visto.ean), promocion: visto.promocion === true, autor: ui.usuario
  }, precioNormalQueSeConserva(anterior, visto));
  if (anterior) {
    datos.precios[posicion] = nuevo;
  } else {
    datos.precios.push(nuevo);
  }
  return true;
}

function preciosDeProducto(productoId) {
  return filtrarPor(datos.precios, "productoId", productoId);
}

/* La última localidad escrita en ese súper, o "" */
function ultimaLocalidad(tienda) {
  let elegido = null;
  for (let i = 0; i < datos.precios.length; i++) {
    const precio = datos.precios[i];
    if (precio.tienda === tienda && precio.localidad && (!elegido || precio.fecha >= elegido.fecha)) { elegido = precio; }
  }
  return elegido ? elegido.localidad : "";
}

/* Al juntar dos productos manda, en cada súper, el precio más reciente */
function pasarPrecios(origen, destino) {
  const precios = preciosDeProducto(origen.id);
  for (let i = 0; i < precios.length; i++) {
    quitarPorId(datos.precios, precios[i].id);
    const id = idPrecio(destino.id, precios[i].tienda);
    const posicion = posicionPor(datos.precios, "id", id);
    const movido = Object.assign({}, precios[i], { id: id, productoId: destino.id });
    if (posicion < 0) {
      datos.precios.push(movido);
    } else if (datos.precios[posicion].fecha < movido.fecha) {
      datos.precios[posicion] = movido;
    }
  }
  pasarOfertas(origen, destino);
}

function pasarOfertas(origen, destino) {
  const ofertas = filtrarPor(datos.ofertas, "productoId", origen.id);
  for (let i = 0; i < ofertas.length; i++) {
    ofertas[i].productoId = destino.id;
  }
}

/* ---------- Fechas ---------- */
/* "12/11" */
function diaYMesDe(fecha) {
  const dia = fechaDeTexto(fecha);
  return dia.getDate() + "/" + (dia.getMonth() + 1);
}

function esAntiguo(fecha) {
  return diasHasta(fecha) < -DIAS_PRECIO_ANTIGUO;
}

/* ---------- Ofertas ---------- */
function ofertaVigente(oferta) {
  const hoy = textoDeFecha(HOY);
  return (!oferta.desde || oferta.desde <= hoy) && hoy <= oferta.hasta;
}

function acabaYa(oferta) {
  return diasHasta(oferta.hasta) <= 1;
}

function textoFinDeOferta(oferta) {
  const dias = diasHasta(oferta.hasta);
  if (dias === 0) { return "acaba hoy"; }
  if (dias === 1) { return "acaba mañana"; }
  return "hasta el " + DIAS_SEMANA_CORTOS[fechaDeTexto(oferta.hasta).getDay()] + " " + diaYMesDe(oferta.hasta);
}

function esDeVigilado(oferta) {
  const producto = oferta.productoId ? productoPorId(oferta.productoId) : null;
  return Boolean(producto) && producto.vigilado;
}

/* Primero lo vigilado y, dentro de cada grupo, lo que antes acaba */
function compararOfertas(primera, segunda) {
  return Number(esDeVigilado(segunda)) - Number(esDeVigilado(primera)) ||
    primera.hasta.localeCompare(segunda.hasta) || compararNombre(primera, segunda);
}

function ofertasVigentes(tienda) {
  const vigentes = [];
  for (let i = 0; i < datos.ofertas.length; i++) {
    const oferta = datos.ofertas[i];
    if (ofertaVigente(oferta) && (tienda === TODOS || oferta.tienda === tienda)) { vigentes.push(oferta); }
  }
  return vigentes.sort(compararOfertas);
}

/* El domingo que viene; si hoy es domingo, hoy */
function finDeSemana() {
  return sumarDias((7 - HOY.getDay()) % 7);
}

/* Por qué no se puede guardar el borrador de una oferta, o null si vale */
function errorDeOferta(borrador) {
  if (!textoOpcional(borrador.nombre, MAXIMO_NOMBRE_OFERTA)) { return "Escribe qué está de oferta."; }
  if (borrador.precio !== null && !precioEnRango(borrador.precio)) { return "El precio no es correcto."; }
  if (borrador.precioAntes !== null &&
    !(precioEnRango(borrador.precioAntes) && borrador.precio !== null && borrador.precioAntes > borrador.precio)) {
    return "El precio de antes tiene que ser mayor que el de ahora.";
  }
  if (!borrador.hasta) { return "Di cuándo acaba la oferta."; }
  if (borrador.hasta < textoDeFecha(HOY)) { return "Esa fecha ya ha pasado."; }
  return borrador.desde && borrador.hasta < borrador.desde ? "La oferta no puede acabar antes de empezar." : null;
}

/* Lo que recuerda de qué promo de la web sale una oferta y cómo es */
const CAMPOS_DE_ORIGEN = ["origenExterno", "tipoPromo", "lleva", "paga", "pct", "mezclable", "soloClub", "limite"];

/* El id de la edición de una promo sale de ella: dos móviles que la cambian no la duplican */
function idDeOfertaNueva(borrador) {
  return borrador.origenExterno ? "web:" + borrador.origenExterno : nuevoId();
}

/* Las ofertas apuntadas a mano no llevan estos campos */
function origenDeOferta(borrador, anterior) {
  const origen = {};
  for (let i = 0; i < CAMPOS_DE_ORIGEN.length; i++) {
    const campo = CAMPOS_DE_ORIGEN[i];
    const valor = borrador[campo] === undefined && anterior ? anterior[campo] : borrador[campo];
    if (valor !== undefined && valor !== null) { origen[campo] = valor; }
  }
  return origen;
}

/* Crea la oferta o cambia la que tenga el id del borrador */
function guardarOferta(borrador) {
  const id = borrador.id || idDeOfertaNueva(borrador);
  const posicion = posicionPor(datos.ofertas, "id", id);
  const anterior = datos.ofertas[posicion] || null;
  const oferta = {
    id: id,
    nombre: textoOpcional(borrador.nombre, MAXIMO_NOMBRE_OFERTA), tienda: borrador.tienda, hasta: borrador.hasta,
    productoId: borrador.productoId, precio: borrador.precio, precioAntes: borrador.precioAntes,
    condicion: textoOpcional(borrador.condicion, MAXIMO_CONDICION), contenido: borrador.contenido,
    desde: borrador.desde, autor: anterior ? anterior.autor : ui.usuario,
    creada: anterior ? anterior.creada : new Date(HOY).toISOString()
  };
  Object.assign(oferta, origenDeOferta(borrador, anterior));
  if (anterior) {
    datos.ofertas[posicion] = oferta;
  } else {
    datos.ofertas.push(oferta);
  }
  return oferta;
}

/* Solo las que llevan tiempo caducadas tanto para este móvil como para el servidor: su reloj puede ir mal */
function ofertasPorLimpiar() {
  if (sincro.horaServidor === null) { return []; }
  const delMovil = sumarDias(-DIAS_OFERTA_BORRABLE);
  const delServidor = sumarDias(-DIAS_OFERTA_BORRABLE, textoDeFecha(new Date(sincro.horaServidor)));
  const limite = delMovil < delServidor ? delMovil : delServidor;
  const viejas = [];
  for (let i = 0; i < datos.ofertas.length && viejas.length < MAXIMO_OFERTAS_BORRADAS; i++) {
    if (datos.ofertas[i].hasta < limite) { viejas.push(datos.ofertas[i].id); }
  }
  return viejas;
}

/*
 * Borra las ofertas caducadas hace tiempo en un cambio propio: sin frase en el historial y sin entrar
 * en el Deshacer que haya a la vista
 */
function limpiarOfertasViejas() {
  actualizarHoy();
  const viejas = ofertasPorLimpiar();
  if (viejas.length === 0) { return; }
  confirmarCambios();
  const abierto = ui.cambioAbierto;
  ui.cambioAbierto = null;
  for (let i = 0; i < viejas.length; i++) {
    quitarPorId(datos.ofertas, viejas[i]);
  }
  confirmarCambios(null);
  ui.cambioAbierto = abierto;
}

/* ---------- Comparar ---------- */
/* El precio normal de ese súper: el último sin promoción. La promoción va aparte */
function filaDePrecio(precio) {
  const enPromocion = precio.promocion === true;
  const valor = enPromocion ? precio.precioNormal : precio.precio;
  const fecha = enPromocion && valor !== null ? precio.fechaNormal : precio.fecha;
  return {
    tienda: precio.tienda, unidad: precio.unidad, contenido: contenidoDePrecio(precio.unidad, precio.contenido),
    valor: valor, fecha: fecha, antiguo: esAntiguo(fecha), reciente: !esAntiguo(precio.fecha), oferta: null,
    promocion: enPromocion ? { precio: precio.precio, fecha: precio.fecha } : null, formato: precio.formato
  };
}

function filaDeOferta(oferta) {
  return {
    tienda: oferta.tienda, unidad: null, contenido: oferta.contenido, valor: oferta.precio, fecha: null,
    antiguo: false, reciente: true, oferta: oferta, promocion: null, formato: null
  };
}

function filasDeProducto(productoId) {
  const filas = [];
  const precios = preciosDeProducto(productoId);
  for (let i = 0; i < precios.length; i++) {
    filas.push(filaDePrecio(precios[i]));
  }
  for (let i = 0; i < datos.ofertas.length; i++) {
    const oferta = datos.ofertas[i];
    if (oferta.productoId === productoId && oferta.precio !== null && ofertaVigente(oferta)) {
      filas.push(filaDeOferta(oferta));
    }
  }
  return filas;
}

/* Una oferta con condiciones que la familia no cumple no puede ser lo más barato */
function compite(fila) {
  return fila.valor !== null && !fila.antiguo && fila.contenido !== null &&
    (fila.oferta === null || ofertaAlAlcance(fila.oferta));
}

function tiendasDeFilas(filas) {
  const tiendas = [];
  for (let i = 0; i < filas.length; i++) {
    if (!tiendas.includes(filas[i].tienda)) { tiendas.push(filas[i].tienda); }
  }
  return tiendas;
}

function filasQueCompiten(filas, medida) {
  const resultado = [];
  for (let i = 0; i < filas.length; i++) {
    if (compite(filas[i]) && filas[i].contenido.medida === medida) { resultado.push(filas[i]); }
  }
  return resultado;
}

/* Las medidas que dicen las filas, también las de las que no compiten */
function medidasDeFilas(filas) {
  const medidas = [];
  for (let i = 0; i < filas.length; i++) {
    if (filas[i].contenido) { medidas.push(filas[i].contenido.medida); }
  }
  return medidas;
}

/* Por unidades solo se compara si ninguna de las que se miran dice lo que pesa o lo que cabe */
function seComparaEnMedida(medida, medidas) {
  return medida !== "ud" || (!medidas.includes("kg") && !medidas.includes("litro"));
}

/* La medida en la que más súper se pueden comparar (las distintas no se mezclan), o null si no llegan a dos */
function medidaDeComparacion(filas) {
  const medidas = medidasDeFilas(filas);
  let elegida = null;
  let maximo = 1;
  for (let i = 0; i < MEDIDAS.length; i++) {
    if (!seComparaEnMedida(MEDIDAS[i], medidas)) { continue; }
    const total = tiendasDeFilas(filasQueCompiten(filas, MEDIDAS[i])).length;
    if (total > maximo) {
      elegida = MEDIDAS[i];
      maximo = total;
    }
  }
  return elegida;
}

function compararPorMedida(primera, segunda) {
  return precioPorMedida(primera.valor, primera.contenido) - precioPorMedida(segunda.valor, segunda.contenido);
}

/*
 * { medida, baratas, resto }: en "baratas" van la más barata y las que empatan con ella (ninguna si no hay
 * dos súper que comparar); en "resto", las demás, primero las comparables de menor a mayor
 */
function compararFilas(filas) {
  const medida = medidaDeComparacion(filas);
  const comparables = medida === null ? [] : filasQueCompiten(filas, medida).sort(compararPorMedida);
  const baratas = [];
  for (let i = 0; i < comparables.length; i++) {
    if (compararPorMedida(comparables[i], comparables[0]) < DIFERENCIA_DE_EMPATE - 1e-9) { baratas.push(comparables[i]); }
  }
  const resto = comparables.slice(baratas.length);
  for (let i = 0; i < filas.length; i++) {
    if (!comparables.includes(filas[i])) { resto.push(filas[i]); }
  }
  return { medida: medida, baratas: baratas, resto: resto };
}

function esEmpate(comparacion) {
  return tiendasDeFilas(comparacion.baratas).length > 1;
}

function filasRecientes(filas) {
  const recientes = [];
  for (let i = 0; i < filas.length; i++) {
    if (filas[i].reciente) { recientes.push(filas[i]); }
  }
  return recientes;
}

/* Lo de la lista, primero; después lo vigilado */
function puestoDeComparacion(producto) {
  if (pendienteDeProducto(producto.id)) { return 0; }
  return producto.vigilado ? 1 : 2;
}

function compararParaComparar(primero, segundo) {
  return puestoDeComparacion(primero) - puestoDeComparacion(segundo) || compararNombre(primero, segundo);
}

/* Productos con precio reciente en dos súper o más; con filtro, los que lo tienen en ese */
function productosComparables(tienda, filasDe = filasDeProducto) {
  const productos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    const tiendas = tiendasDeFilas(filasRecientes(filasDe(producto.id)));
    if (tiendas.length > 1 && (tienda === TODOS || tiendas.includes(tienda))) { productos.push(producto); }
  }
  return productos.sort(compararParaComparar);
}
