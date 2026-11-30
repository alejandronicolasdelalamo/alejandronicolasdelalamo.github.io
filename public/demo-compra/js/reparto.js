"use strict";
/*
 * Comparar súper (sin DOM): los precios de todos juntos, para calcular con el más barato de cada cosa, y el
 * reparto de una compra entre uno, dos o tres súper
 */

/* El valor de "súper" que significa comparar todos */
const SUPER_COMPARAR = "comparar";
/* Lo que "cuesta" tener que ir a un súper más: solo para decidir, nunca se suma al total */
const PENALIZACION_POR_SUPER = 3;

/* De cada juego de precios combinado, los de cada cadena de los que salió */
const cadenasDeCombinados = new WeakMap();
let ultimoCombinado = null;

/* { cadena: precios } de las que ya tienen catálogo, o null */
function preciosDeCadenasCargadas() {
  const porCadena = {};
  let hay = false;
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    const precios = preciosDeIngredientes(CADENAS_CON_PRECIOS[i]);
    if (precios) {
      porCadena[CADENAS_CON_PRECIOS[i]] = precios;
      hay = true;
    }
  }
  return hay ? porCadena : null;
}

function sonLosMismosPrecios(primero, segundo) {
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    if (primero[CADENAS_CON_PRECIOS[i]] !== segundo[CADENAS_CON_PRECIOS[i]]) { return false; }
  }
  return true;
}

function conCadena(producto, cadena) {
  return {
    nombre: producto.nombre, precio: producto.precio, porMedida: producto.porMedida, envase: producto.envase,
    cadena: cadena
  };
}

/* El más barato por medida de todas las cadenas, con los formatos de todas entre los que elegir */
function productoCombinado(porCadena, id) {
  const cadenas = Object.keys(porCadena);
  let base = null;
  const formatos = [];
  for (let i = 0; i < cadenas.length; i++) {
    const producto = porCadena[cadenas[i]][id];
    if (!producto) { continue; }
    if (base === null || producto.porMedida.importe < base.porMedida.importe) { base = conCadena(producto, cadenas[i]); }
    const suyos = producto.formatos || [producto];
    for (let j = 0; j < suyos.length; j++) {
      formatos.push(conCadena(suyos[j], cadenas[i]));
    }
  }
  if (base !== null) { base.formatos = formatos; }
  return base;
}

/* Solo se rehace cuando cambia el catálogo de alguna cadena */
function combinarPrecios(porCadena) {
  if (ultimoCombinado && sonLosMismosPrecios(cadenasDeCombinados.get(ultimoCombinado), porCadena)) {
    return ultimoCombinado;
  }
  const ids = Object.keys(INGREDIENTES_DE_RECETA);
  const combinados = {};
  for (let i = 0; i < ids.length; i++) {
    combinados[ids[i]] = productoCombinado(porCadena, ids[i]);
  }
  cadenasDeCombinados.set(combinados, porCadena);
  ultimoCombinado = combinados;
  return combinados;
}

/* Como preciosDeIngredientes(), con todas las cadenas cargadas; null si no hay ninguna */
function preciosDeComparar() {
  const porCadena = preciosDeCadenasCargadas();
  return porCadena ? combinarPrecios(porCadena) : null;
}

/* { cadena: precios } si "precios" es de comparar; si es de un solo súper, null */
function cadenasDePrecios(precios) {
  return (precios && cadenasDeCombinados.get(precios)) || null;
}

/* ---------- Reparto ---------- */
/*
 * Un "pedido" es { id, ingrediente, falta, unidad }. Lo que cuesta en una cadena: { cadena, producto,
 * envases, coste }, o null si no tiene precio allí
 */
function opcionDeCompra(precios, cadena, pedido) {
  const producto = precios[pedido.id];
  if (!producto) { return null; }
  const necesario = cantidadEnUnidadDeEnvase(pedido.ingrediente, producto, pedido.falta, pedido.unidad);
  if (necesario === null) { return null; }
  const formato = formatoPara(producto, necesario);
  const envases = envasesPara(formato, necesario);
  return { cadena: cadena, producto: formato, envases: envases, coste: redondearCentimos(envases * formato.precio) };
}

/* Por cadena, la opción de cada pedido en el mismo orden */
function opcionesPorCadena(porCadena, pedidos) {
  const cadenas = Object.keys(porCadena);
  const opciones = {};
  for (let i = 0; i < cadenas.length; i++) {
    const suyas = [];
    for (let j = 0; j < pedidos.length; j++) {
      suyas.push(opcionDeCompra(porCadena[cadenas[i]], cadenas[i], pedidos[j]));
    }
    opciones[cadenas[i]] = suyas;
  }
  return opciones;
}

function masBarataDelGrupo(opciones, grupo, indice) {
  let elegida = null;
  for (let i = 0; i < grupo.length; i++) {
    const opcion = opciones[grupo[i]][indice];
    if (opcion && (elegida === null || opcion.coste < elegida.coste)) { elegida = opcion; }
  }
  return elegida;
}

/* Cada cosa en el súper más barato del grupo: { total, sinPrecio, asignadas, cadenas (las que se usan) } */
function comprarEnGrupo(opciones, grupo, cuantos) {
  const compra = { total: 0, sinPrecio: 0, asignadas: [], cadenas: [] };
  for (let i = 0; i < cuantos; i++) {
    const elegida = masBarataDelGrupo(opciones, grupo, i);
    compra.asignadas.push(elegida);
    if (elegida === null) {
      compra.sinPrecio++;
      continue;
    }
    compra.total += elegida.coste;
    if (!compra.cadenas.includes(elegida.cadena)) { compra.cadenas.push(elegida.cadena); }
  }
  compra.total = redondearCentimos(compra.total);
  return compra;
}

/* Todos los grupos de una o más cadenas */
function gruposDeCadenas(cadenas) {
  const grupos = [];
  for (let mascara = 1; mascara < 1 << cadenas.length; mascara++) {
    const grupo = [];
    for (let i = 0; i < cadenas.length; i++) {
      if (mascara & (1 << i)) { grupo.push(cadenas[i]); }
    }
    grupos.push(grupo);
  }
  return grupos;
}

function valorDeReparto(compra) {
  return compra.total + PENALIZACION_POR_SUPER * Math.max(0, compra.cadenas.length - 1);
}

/* Primero lo que menos cosas deja sin precio; a igualdad, lo que menos cuesta contando los viajes */
function esMejorReparto(compra, mejor) {
  if (mejor === null) { return true; }
  if (compra.sinPrecio !== mejor.sinPrecio) { return compra.sinPrecio < mejor.sinPrecio; }
  const diferencia = redondearCentimos(valorDeReparto(compra) - valorDeReparto(mejor));
  return diferencia < 0 || (diferencia === 0 && compra.cadenas.length < mejor.cadenas.length);
}

/*
 * Lo que ahorra el reparto frente a lo mejor que sale yendo a un solo súper que tenga tantas cosas como él (a
 * los que les faltan más no se les compara): { cadena, importe } o null si no hay ahorro o ninguno las tiene
 */
function ahorroDelReparto(porSuper, mejor) {
  let referencia = null;
  for (let i = 0; i < porSuper.length; i++) {
    const solo = porSuper[i];
    if (solo.sinPrecio === mejor.sinPrecio && (referencia === null || solo.total < referencia.total)) {
      referencia = solo;
    }
  }
  const importe = referencia ? redondearCentimos(referencia.total - mejor.total) : 0;
  return importe > 0 ? { cadena: referencia.cadena, importe: importe } : null;
}

/*
 * { total, sinPrecio, asignadas, cadenas, porSuper: [{ cadena, total, sinPrecio, ... }], ahorro } para esos
 * pedidos con los precios de cada cadena
 */
function repartirCompra(porCadena, pedidos) {
  const opciones = opcionesPorCadena(porCadena, pedidos);
  const grupos = gruposDeCadenas(Object.keys(porCadena));
  const porSuper = [];
  let mejor = null;
  for (let i = 0; i < grupos.length; i++) {
    const compra = comprarEnGrupo(opciones, grupos[i], pedidos.length);
    if (grupos[i].length === 1) { porSuper.push(Object.assign({ cadena: grupos[i][0] }, compra)); }
    if (esMejorReparto(compra, mejor)) { mejor = compra; }
  }
  return Object.assign({ porSuper: porSuper, ahorro: ahorroDelReparto(porSuper, mejor) }, mejor);
}

/*
 * Reparte y deja en cada cosa a comprar (artículo de la semana o línea de receta) su producto, sus envases,
 * su coste y la tienda. Devuelve el reparto
 */
function aplicarReparto(porCadena, pedidos) {
  const reparto = repartirCompra(porCadena, pedidos);
  for (let i = 0; i < pedidos.length; i++) {
    const asignada = reparto.asignadas[i];
    pedidos[i].producto = asignada ? asignada.producto : null;
    pedidos[i].envases = asignada ? asignada.envases : null;
    pedidos[i].coste = asignada ? asignada.coste : null;
    pedidos[i].tienda = asignada ? tiendaDeCadena(asignada.cadena) : "";
  }
  return reparto;
}
