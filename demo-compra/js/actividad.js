"use strict";
/*
 * "Quién cambió qué": una frase en pasado para cada cambio, sacada de comparar el antes y el después
 * (sin DOM; la comparte el servidor). El nombre de quien lo hizo se pone delante al mostrarla.
 */

const MAXIMO_NOMBRES_FRASE = 2;

/* ---------- Nombres con artículo ---------- */
function palabraPrincipal(nombre) {
  return normalizar(nombre).split(" ")[0];
}

function esPlural(nombre) {
  return palabraPrincipal(nombre).endsWith("s");
}

function esFemenino(nombre) {
  const palabra = palabraPrincipal(nombre);
  const singular = palabra.replace(/s$/, "");
  if (NOMBRES_MASCULINOS.includes(singular)) { return false; }
  return singular.endsWith("a") || NOMBRES_FEMENINOS.includes(singular) || NOMBRES_FEMENINOS.includes(palabra);
}

/* "la leche", "los huevos", "el café" */
function conArticulo(nombre) {
  const femenino = esFemenino(nombre) && palabraPrincipal(nombre) !== "agua";
  const articulos = femenino ? ["la", "las"] : ["el", "los"];
  return articulos[esPlural(nombre) ? 1 : 0] + " " + minusculaInicial(nombre);
}

/* "acabada", "acabados": concuerda con el nombre */
function concordar(raiz, nombre) {
  return raiz + (esFemenino(nombre) ? "a" : "o") + (esPlural(nombre) ? "s" : "");
}

function enumerar(nombres) {
  if (nombres.length === 1) { return conArticulo(nombres[0]); }
  const visibles = [];
  for (let i = 0; i < Math.min(nombres.length, MAXIMO_NOMBRES_FRASE); i++) {
    visibles.push(conArticulo(nombres[i]));
  }
  const resto = nombres.length - visibles.length;
  if (resto > 0) { return visibles.join(", ") + " y " + resto + " más"; }
  return visibles.join(" y ");
}

function nombreDeProducto(estado, productoId) {
  const producto = buscarPorId(estado.productos, productoId);
  return producto ? producto.nombre : "un producto";
}

/* ---------- Qué ha pasado ---------- */
function nivelEn(estado, existencia) {
  const producto = buscarPorId(estado.productos, existencia.productoId);
  const cuenta = producto && producto.cuenta;
  if (!cuenta) { return existencia.estado; }
  if (existencia.cantidad <= 0) { return "acabado"; }
  return existencia.cantidad <= cuenta.minimo ? "poco" : "hay";
}

/* Los cambios de un tipo que cumplen una condición */
function cambiosQue(tocadas, tipo, condicion, contexto) {
  const resultado = [];
  for (let i = 0; i < tocadas.length; i++) {
    if (tocadas[i].tipo === tipo && condicion(tocadas[i], contexto)) { resultado.push(tocadas[i]); }
  }
  return resultado;
}

function esAlta(tocada) {
  return !tocada.antes && Boolean(tocada.despues);
}

function esBaja(tocada) {
  return Boolean(tocada.antes) && !tocada.despues;
}

function esModificacion(tocada) {
  return Boolean(tocada.antes) && Boolean(tocada.despues);
}

function nombresDe(cambios, estado) {
  const nombres = [];
  for (let i = 0; i < cambios.length; i++) {
    const entidad = cambios[i].despues || cambios[i].antes;
    const nombre = nombreDeProducto(estado, entidad.productoId);
    if (!nombres.includes(nombre)) { nombres.push(nombre); }
  }
  return nombres;
}

function frasePara(inicio, cambios, estado) {
  return cambios.length === 0 ? null : inicio + " " + enumerar(nombresDe(cambios, estado));
}

/* Sin artículo, para "gastó leche" o "marcó que hay huevos"; con un solo cambio dice cuántos quedan */
function fraseDeCantidad(inicio, cambios, estado) {
  if (cambios.length === 0) { return null; }
  const nombres = nombresDe(cambios, estado);
  const sueltos = [];
  for (let i = 0; i < nombres.length; i++) {
    sueltos.push(minusculaInicial(nombres[i]));
  }
  const cantidad = cambios.length === 1 ? cambios[0].despues.cantidad : null;
  const final = cantidad > 0 ? " (" + (cantidad === 1 ? "queda " : "quedan ") + formatearNumero(cantidad) + ")" : "";
  return inicio + " " + sueltos.join(", ") + final;
}

function fraseDeCompra(tocadas, estado) {
  const nuevas = cambiosQue(tocadas, "compra", esAlta);
  if (nuevas.length === 1) {
    const compra = nuevas[0].despues;
    /* Sin líneas es un gasto apuntado desde una receta */
    if (compra.lineas.length === 0) { return "apuntó un gasto en " + compra.tienda; }
    const nombres = nombresDe(lineasComoCambios(compra.lineas), estado);
    return "compró " + enumerar(nombres) + " en " + compra.tienda;
  }
  if (nuevas.length > 1) { return "hizo la compra en " + nuevas.length + " supermercados"; }
  const cambiadas = cambiosQue(tocadas, "compra", esModificacion);
  return cambiadas.length > 0 ? "anotó el ticket de " + cambiadas[0].despues.tienda : null;
}

function lineasComoCambios(lineas) {
  const cambios = [];
  for (let i = 0; i < lineas.length; i++) {
    cambios.push({ despues: lineas[i] });
  }
  return cambios;
}

function saleSinNecesitarNada(tocada) {
  if (!esModificacion(tocada)) { return false; }
  const claves = Object.keys(tocada.despues.respuestas);
  for (let i = 0; i < claves.length; i++) {
    if (tocada.despues.respuestas[claves[i]] === "nada" && tocada.antes.respuestas[claves[i]] !== "nada") { return true; }
  }
  return false;
}

function fraseDeSalida(tocadas) {
  const nuevas = cambiosQue(tocadas, "salida", esAlta);
  if (nuevas.length > 0) { return "va a " + nuevas[0].despues.tienda; }
  const cerradas = cambiosQue(tocadas, "salida", esBaja);
  if (cerradas.length > 0) { return "ya no va a " + cerradas[0].antes.tienda; }
  const sinNada = cambiosQue(tocadas, "salida", saleSinNecesitarNada);
  return sinNada.length > 0 ? "no necesita nada de " + sinNada[0].despues.tienda : null;
}

function pasaA(nivel) {
  return function pasaAlNivel(tocada, estado) {
    return Boolean(tocada.despues) && nivelEn(estado, tocada.despues) === nivel &&
      (!tocada.antes || nivelEn(estado, tocada.antes) !== nivel);
  };
}

function constaComoTirado(tocada) {
  const despues = tocada.despues;
  return Boolean(despues) && Boolean(despues.tirado) && (!tocada.antes || tocada.antes.tirado !== despues.tirado);
}

function fraseDeTirado(tocadas, estado) {
  return frasePara("tiró", cambiosQue(tocadas, "existencia", constaComoTirado), estado);
}

function fraseDeAcabado(tocadas, estado) {
  const acabadas = cambiosQue(tocadas, "existencia", pasaA("acabado"), estado);
  if (acabadas.length === 0) { return null; }
  const nombres = nombresDe(acabadas, estado);
  const acordado = nombres.length === 1 ? concordar("acabad", nombres[0]) : "acabados";
  return "marcó " + enumerar(nombres) + " como " + acordado;
}

/* Lo que alguien ha pedido: líneas nuevas o con más cantidad, sin las que se apuntan solas */
function esPeticion(tocada) {
  if (!tocada.despues || tocada.despues.origen === "auto") { return false; }
  return !tocada.antes || tocada.despues.cantidad > tocada.antes.cantidad;
}

function fraseDePeticion(tocadas, estado) {
  const pedidas = cambiosQue(tocadas, "pendiente", esPeticion);
  if (pedidas.length === 0) { return null; }
  const inicio = pedidas[0].despues.salidaId ? "pidió por encargo" : "apuntó";
  return frasePara(inicio, pedidas, estado);
}

function bajaCantidad(tocada) {
  return esModificacion(tocada) && tocada.despues.cantidad !== null && tocada.despues.cantidad < tocada.antes.cantidad;
}

function subeCantidad(tocada) {
  return esModificacion(tocada) && tocada.antes.cantidad !== null && tocada.despues.cantidad > tocada.antes.cantidad;
}

function fraseDeGasto(tocadas, estado) {
  return fraseDeCantidad("gastó", cambiosQue(tocadas, "existencia", bajaCantidad), estado);
}

function fraseDePocos(tocadas, estado) {
  return fraseDeCantidad("marcó que queda poco de", cambiosQue(tocadas, "existencia", pasaA("poco"), estado), estado);
}

function cambiaLaLinea(tocada) {
  if (!esModificacion(tocada)) { return false; }
  return tocada.antes.cantidad !== tocada.despues.cantidad || tocada.antes.prioridad !== tocada.despues.prioridad;
}

function fraseDeLista(tocadas, estado) {
  return frasePara("quitó de la lista", cambiosQue(tocadas, "pendiente", esBaja), estado) ||
    frasePara("cambió en la lista", cambiosQue(tocadas, "pendiente", cambiaLaLinea), estado);
}

/* Va antes que la lista: al eliminar de casa puede salir también la línea apuntada sola */
function fraseDeEliminadoDeCasa(tocadas, estado) {
  return frasePara("eliminó de Casa", cambiosQue(tocadas, "existencia", esBaja), estado);
}

function cambiaLaFecha(tocada) {
  return esModificacion(tocada) && tocada.antes.caduca !== tocada.despues.caduca;
}

function fraseDeCasa(tocadas, estado) {
  return fraseDeCantidad("repuso", cambiosQue(tocadas, "existencia", subeCantidad), estado) ||
    frasePara("guardó en Casa", cambiosQue(tocadas, "existencia", esAlta), estado) ||
    fraseDeCantidad("marcó que hay", cambiosQue(tocadas, "existencia", pasaA("hay"), estado), estado) ||
    frasePara("cambió la fecha de", cambiosQue(tocadas, "existencia", cambiaLaFecha), estado);
}

function fraseDeCatalogo(tocadas, estado) {
  const tiendas = cambiosQue(tocadas, "tienda", esModificacion);
  if (tiendas.length > 0) { return "cambió el orden de las secciones de " + tiendas[0].despues.nombre; }
  const productos = cambiosQue(tocadas, "producto", esModificacion);
  if (productos.length === 0) { return null; }
  const producto = productos[0].despues;
  const inicio = producto.ubicacion !== productos[0].antes.ubicacion ? "cambió de sitio " : "cambió la ficha de ";
  return inicio + conArticulo(nombreDeProducto(estado, producto.id));
}

function seBorraDelTodo(tocada) {
  return esModificacion(tocada) && !tocada.antes.retirado && tocada.despues.retirado === true;
}

function fraseDeBorrado(tocadas) {
  const borrados = cambiosQue(tocadas, "producto", seBorraDelTodo);
  return borrados.length > 0 ? "borró del todo " + conArticulo(borrados[0].antes.nombre) : null;
}

function cambiaDeNombre(tocada) {
  return esModificacion(tocada) && tocada.antes.nombre !== tocada.despues.nombre;
}

function fraseDeNombre(tocadas) {
  const cambiados = cambiosQue(tocadas, "producto", cambiaDeNombre);
  if (cambiados.length === 0) { return null; }
  return "cambió el nombre de «" + cambiados[0].antes.nombre + "» a «" + cambiados[0].despues.nombre + "»";
}

function fraseDeOferta(tocadas) {
  const cambios = cambiosQue(tocadas, "oferta", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  const oferta = cambios[0].despues || cambios[0].antes;
  let inicio = cambios[0].antes ? "cambió" : "apuntó";
  if (!cambios[0].despues) { inicio = "quitó"; }
  return inicio + " la oferta de " + minusculaInicial(oferta.nombre) + " en " + oferta.tienda;
}

function esPrecioApuntado(tocada) {
  return Boolean(tocada.despues);
}

function fraseDePrecios(tocadas, estado) {
  const apuntados = cambiosQue(tocadas, "precio", esPrecioApuntado);
  if (apuntados.length === 0) { return null; }
  const tienda = apuntados[0].despues.tienda;
  if (apuntados.length > 1) { return "apuntó " + apuntados.length + " precios en " + tienda; }
  return "apuntó el precio de " + enumerar(nombresDe(apuntados, estado)) + " en " + tienda;
}

function fraseDePresupuesto(tocadas) {
  const cambios = cambiosQue(tocadas, "presupuesto", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  let inicio = cambios[0].antes ? "cambió" : "puso";
  if (!cambios[0].despues) { inicio = "quitó"; }
  return inicio + " el presupuesto del mes";
}

function fraseDeMenu(tocadas) {
  const cambios = cambiosQue(tocadas, "plato", function esCualquiera() { return true; });
  return cambios.length > 0 ? "cambió el menú de la semana" : null;
}

function fraseDeReceta(tocadas) {
  const cambios = cambiosQue(tocadas, "receta", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  let inicio = cambios[0].antes ? "cambió" : "añadió";
  if (!cambios[0].despues) { inicio = "borró"; }
  return inicio + " la receta «" + (cambios[0].despues || cambios[0].antes).nombre + "»";
}

/* De lo más importante a lo menos: de cada acción solo se cuenta una frase */
const FRASES_DE_ACTIVIDAD = [
  fraseDeBorrado, fraseDeNombre, fraseDeCompra, fraseDeSalida, fraseDeTirado, fraseDeAcabado, fraseDePeticion, fraseDeGasto, fraseDePocos, fraseDeEliminadoDeCasa, fraseDeLista,
  fraseDeCasa, fraseDeOferta, fraseDePrecios, fraseDeCatalogo, fraseDePresupuesto,
  fraseDeMenu, fraseDeReceta
];

/* Devuelve la frase del cambio o null si no merece quedar en el historial (el carro, lo ya visto…) */
function describirCambios(tocadas, estado) {
  for (let i = 0; i < FRASES_DE_ACTIVIDAD.length; i++) {
    const frase = FRASES_DE_ACTIVIDAD[i](tocadas, estado);
    if (frase) { return frase.slice(0, MAXIMO_TEXTO_SERVIDOR); }
  }
  return null;
}
