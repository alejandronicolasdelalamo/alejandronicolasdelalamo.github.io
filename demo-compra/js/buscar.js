"use strict";
/*
 * El buscador de la pestaña Precios (sin DOM): entiende lo escrito o dictado, busca en las ofertas de la
 * familia, las de las webs, los precios de súper (los de los catálogos descargados) y lo visto por la familia,
 * y dice cuál es la más barata.
 * No se guarda lo buscado, ni en el móvil ni en el servidor.
 */

/* Los mismos topes que en servidor/src/externo.js */
const MAXIMO_PALABRAS_BUSCADAS = 6;
const MAXIMO_LETRAS_BUSCADAS = 40;
const MINIMO_LETRAS_BUSCADAS = 2;
const LETRAS_PARA_PREFIJO = 3;
const LETRAS_PARA_CORREGIR = 4;
/* Hasta cinco letras se perdona una equivocación; en las más largas, dos */
const LETRAS_DE_PALABRA_CORTA = 5;
const MINIMO_TIENDAS_RIVALES = 2;
const NO_PEDIDOS = "no-pedidos";
/*
 * Con los catálogos descargados, los precios de súper se buscan en el móvil. Sin ellos se piden, y solo con un
 * botón: cada petición hace leer al servidor las tres cadenas (unas 14.500 filas de los 5 millones al día de
 * D1 gratis: unas 340 búsquedas entre todos)
 */
const SIN_PEDIR = "sin-pedir";
const PIDIENDO = "pidiendo";
const MINIMO_LETRAS_PARA_PEDIR = 3;
const MAXIMO_RESPUESTAS_RECORDADAS = 20;
/* El mismo tope que en el servidor, para que ninguna cadena acapare */
const MAXIMO_RESULTADOS_POR_CADENA = 60;
/* Las que no dicen qué se busca. "sin" no está: cambia el producto */
const PALABRAS_QUE_NO_BUSCAN = [
  "a", "al", "con", "de", "del", "e", "el", "en", "la", "las", "lo", "los", "me", "o", "para", "por", "que", "u", "un",
  "una", "unas", "unos", "y", "hay", "oferta", "ofertas", "precio", "precios", "busca", "buscar", "buscame"
];
/* Lo único que se puede quitar para no quedarse sin resultados: nunca una marca ni un tipo de producto */
const PALABRAS_PRESCINDIBLES = [
  "verde", "verdes", "roja", "rojo", "rojas", "rojos", "azul", "azules", "amarilla", "amarillo", "negra", "negro",
  "blanca", "blanco", "dorada", "dorado", "normal", "normales", "original", "siempre", "toda", "vida", "buena",
  "bueno", "rica", "rico", "barata", "barato"
];
/* Marcas como suele escribirlas el dictado */
const ALIAS_DE_MARCAS = {
  mao: "mahou", maho: "mahou", mau: "mahou", maou: "mahou", majou: "mahou", mahu: "mahou", mahow: "mahou",
  colacao: "cola cao", cocacola: "coca cola", nesquick: "nesquik", hacendao: "hacendado", danon: "danone",
  puleba: "puleva", cruscampo: "cruzcampo", estrellagalicia: "estrella galicia", calbe: "calve",
  scotex: "scottex", nescafee: "nescafe"
};
/* Para proponer "¿Quisiste decir…?" aunque no haya nada cargado */
const MARCAS_HABITUALES = [
  "mahou", "cruzcampo", "alhambra", "heineken", "amstel", "voll", "damm", "coca", "pepsi", "fanta", "aquarius",
  "danone", "puleva", "pascual", "asturiana", "kaiku", "nestle", "nescafe", "nesquik", "carbonell", "hojiblanca",
  "coosur", "koipe", "hacendado", "gallo", "calve", "heinz", "orlando", "scottex", "colhogar", "ariel", "fairy",
  "campofrio", "elpozo", "pescanova", "bimbo", "fontaneda", "cuetara", "milka", "valor", "activia"
];
/* Cómo se dice cada medida al agrupar y al resumir */
const NOMBRE_LARGO_DE_MEDIDA = { kg: "kilo", litro: "litro", ud: "unidad" };

/* ---------- Entender lo escrito ---------- */
function trozosDeTexto(texto) {
  const trozos = normalizar(String(texto)).split(/[^a-z0-9]+/);
  const llenos = [];
  for (let i = 0; i < trozos.length; i++) {
    if (trozos[i]) { llenos.push(trozos[i]); }
  }
  return llenos;
}

function aliasDe(palabra) {
  return Object.hasOwn(ALIAS_DE_MARCAS, palabra) ? ALIAS_DE_MARCAS[palabra] : null;
}

/* { escrito, palabras, entendidas: [[escrita, marca]] } o null si no queda nada que buscar */
function analizarBusqueda(texto) {
  const trozos = trozosDeTexto(texto);
  const palabras = [];
  const entendidas = [];
  for (let i = 0; i < trozos.length; i++) {
    const marca = aliasDe(trozos[i]);
    if (marca) { entendidas.push([trozos[i], marca]); }
    const nuevas = (marca || trozos[i]).split(" ");
    for (let j = 0; j < nuevas.length; j++) {
      const palabra = nuevas[j].slice(0, MAXIMO_LETRAS_BUSCADAS);
      const sirve = !PALABRAS_QUE_NO_BUSCAN.includes(palabra) && !palabras.includes(palabra);
      if (sirve && palabras.length < MAXIMO_PALABRAS_BUSCADAS) { palabras.push(palabra); }
    }
  }
  if (palabras.join("").length < MINIMO_LETRAS_BUSCADAS) { return null; }
  return { escrito: texto.trim(), palabras: palabras, entendidas: entendidas };
}

/* Las que pueden faltar. Si no queda ninguna otra, no se quita nada */
function palabrasPrescindibles(palabras) {
  const prescindibles = [];
  for (let i = 0; i < palabras.length; i++) {
    if (PALABRAS_PRESCINDIBLES.includes(palabras[i])) { prescindibles.push(palabras[i]); }
  }
  return prescindibles.length < palabras.length ? prescindibles : [];
}

/* Lo que se escribiría al añadirlo a la lista: lo dicho, con las marcas bien puestas y sin el "busca ofertas de" */
function nombreDeBusqueda(texto) {
  const escritas = texto.trim().split(/\s+/);
  const nombre = [];
  for (let i = 0; i < escritas.length; i++) {
    const palabra = trozosDeTexto(escritas[i]).join("");
    if (nombre.length === 0 && PALABRAS_QUE_NO_BUSCAN.includes(palabra)) { continue; }
    const marca = aliasDe(palabra);
    nombre.push(marca ? conMayuscula(marca) : escritas[i]);
  }
  return conMayuscula(nombre.join(" ")).slice(0, MAXIMO_NOMBRE_OFERTA);
}

/* ---------- Coincidir ---------- */
/* La palabra y su posible singular. El mismo criterio que en servidor/src/externo.js */
function formasDeBusqueda(palabra) {
  const formas = [palabra];
  if (palabra.length > 3 && palabra.endsWith("s")) { formas.push(palabra.slice(0, -1)); }
  if (palabra.length > 4 && palabra.endsWith("es")) { formas.push(palabra.slice(0, -2)); }
  return formas;
}

/* Entera (o en singular o plural) y, si no es corta ni un número, como principio de otra */
function trozoCoincide(trozo, palabra) {
  if (palabra.length >= LETRAS_PARA_PREFIJO && !/^\d+$/.test(palabra) && trozo.startsWith(palabra)) { return true; }
  const delTrozo = formasDeBusqueda(trozo);
  const buscadas = formasDeBusqueda(palabra);
  for (let i = 0; i < buscadas.length; i++) {
    if (delTrozo.includes(buscadas[i])) { return true; }
  }
  return false;
}

function algunoCoincide(trozos, palabra) {
  for (let i = 0; i < trozos.length; i++) {
    if (trozoCoincide(trozos[i], palabra)) { return true; }
  }
  return false;
}

/* Todas las palabras, en cualquier orden */
function coincideTexto(texto, palabras) {
  const trozos = trozosDeTexto(texto);
  for (let i = 0; i < palabras.length; i++) {
    if (!algunoCoincide(trozos, palabras[i])) { return false; }
  }
  return true;
}

function filtrarCandidatos(candidatos, palabras) {
  const elegidos = [];
  for (let i = 0; i < candidatos.length; i++) {
    if (coincideTexto(candidatos[i].texto, palabras)) { elegidos.push(candidatos[i]); }
  }
  return elegidos;
}

function hayCandidato(candidatos, palabras) {
  const grupos = Object.values(candidatos);
  for (let i = 0; i < grupos.length; i++) {
    if (filtrarCandidatos(grupos[i], palabras).length > 0) { return true; }
  }
  return false;
}

function sinPalabras(palabras, quitadas) {
  const quedan = [];
  for (let i = 0; i < palabras.length; i++) {
    if (!quitadas.includes(palabras[i])) { quedan.push(palabras[i]); }
  }
  return quedan;
}

/* Si con todas no hay nada, se prueba sin una prescindible (las últimas primero) y sin todas ellas */
function relajarBusqueda(palabras, candidatos) {
  const tal = { palabras: palabras, quitadas: [] };
  if (hayCandidato(candidatos, palabras)) { return tal; }
  const prescindibles = palabrasPrescindibles(palabras);
  const pruebas = [];
  for (let i = prescindibles.length - 1; i >= 0; i--) {
    pruebas.push([prescindibles[i]]);
  }
  if (prescindibles.length > 1) { pruebas.push(prescindibles); }
  for (let i = 0; i < pruebas.length; i++) {
    const quedan = sinPalabras(palabras, pruebas[i]);
    if (hayCandidato(candidatos, quedan)) { return { palabras: quedan, quitadas: pruebas[i] }; }
  }
  return tal;
}

/* ---------- Dónde se busca ---------- */
function compitePorMedida(porMedida, condiciones, tienda) {
  return Boolean(porMedida) && cumpleCondiciones(condiciones, tienda);
}

/* Una oferta apuntada a mano puede decir en su texto que es del club o de la web */
function condicionEscritaSeCumple(oferta) {
  const condicion = normalizar(oferta.condicion || "");
  if (condicion.includes("online")) { return false; }
  return !condicion.includes("club") || cumpleCondiciones({ soloClub: true }, oferta.tienda);
}

function ofertaAlAlcance(oferta) {
  return cumpleCondiciones(oferta, oferta.tienda) && condicionEscritaSeCumple(oferta);
}

/* { texto, nombre, tienda, oferta, porMedida, comprar, compite } */
function candidatoDeOfertaFamiliar(oferta) {
  const producto = oferta.productoId ? productoPorId(oferta.productoId) : null;
  const porMedida = oferta.precio !== null && oferta.contenido ?
    { importe: precioPorMedida(oferta.precio, oferta.contenido), medida: oferta.contenido.medida } : null;
  return {
    texto: oferta.nombre + " " + (producto ? producto.nombre : ""), nombre: oferta.nombre, tienda: oferta.tienda,
    oferta: oferta, porMedida: porMedida, comprar: oferta.lleva || 1,
    compite: Boolean(porMedida) && ofertaAlAlcance(oferta)
  };
}

/* { texto, nombre, tienda, item, porMedida, comprar, compite } */
function candidatoDeItem(item) {
  const porMedida = item.calculo ? item.calculo.porMedida : null;
  return {
    texto: item.nombre + " " + (item.marca || ""), nombre: item.nombre, tienda: item.tienda, item: item,
    porMedida: porMedida, comprar: item.calculo ? item.calculo.comprar : 1,
    compite: compitePorMedida(porMedida, item, item.tienda) && !esAntiguo(item.capturado)
  };
}

function candidatosDeOfertas() {
  const candidatos = [];
  const familiares = ofertasVigentes(TODOS);
  for (let i = 0; i < familiares.length; i++) {
    candidatos.push(candidatoDeOfertaFamiliar(familiares[i]));
  }
  const promos = itemsDePromos();
  for (let i = 0; i < promos.length; i++) {
    if (!ofertaQueSustituye(promos[i])) { candidatos.push(candidatoDeItem(promos[i])); }
  }
  return candidatos;
}

function itemsDeBusqueda(precios) {
  const items = [];
  for (let i = 0; i < precios.length; i++) {
    if (esCadenaConocida(precios[i].cadena)) { items.push(itemDePrecio(precios[i])); }
  }
  return items;
}

/* Los recién buscados y, detrás, los que ya estaban en el móvil, sin repetir */
function candidatosDePrecios(precios) {
  const items = itemsDeBusqueda(precios).concat(itemsDePrecios());
  const vistos = new Set();
  const candidatos = [];
  for (let i = 0; i < items.length; i++) {
    if (vistos.has(items[i].clave)) { continue; }
    vistos.add(items[i].clave);
    candidatos.push(candidatoDeItem(items[i]));
  }
  return candidatos;
}

/* Los precios de tique o apuntados a mano; las ofertas ya salen arriba */
function filasVistas(productoId) {
  const filas = filasDeProducto(productoId);
  const vistas = [];
  for (let i = 0; i < filas.length; i++) {
    if (!filas[i].oferta && filas[i].valor !== null) { vistas.push(filas[i]); }
  }
  return vistas;
}

function candidatosVistos() {
  const candidatos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    const filas = filasVistas(producto.id);
    if (filas.length > 0) {
      candidatos.push({ texto: producto.nombre, nombre: producto.nombre, producto: producto, filas: filas });
    }
  }
  return candidatos;
}

/* ---------- Ordenar y repartir ---------- */
function cuantosDeCadaMedida(candidatos) {
  const cuantos = {};
  for (let i = 0; i < MEDIDAS.length; i++) {
    cuantos[MEDIDAS[i]] = 0;
  }
  for (let i = 0; i < candidatos.length; i++) {
    if (candidatos[i].porMedida) { cuantos[candidatos[i].porMedida.medida]++; }
  }
  return cuantos;
}

/* Primero la medida más habitual en lo encontrado y, dentro, de menor a mayor; sin medida, al final */
function ordenarPorMedida(candidatos) {
  const cuantos = cuantosDeCadaMedida(candidatos);
  function comparar(primero, segundo) {
    if (!primero.porMedida || !segundo.porMedida) {
      return Number(!primero.porMedida) - Number(!segundo.porMedida) || compararNombre(primero, segundo);
    }
    const una = primero.porMedida.medida;
    const otra = segundo.porMedida.medida;
    return cuantos[otra] - cuantos[una] || MEDIDAS.indexOf(una) - MEDIDAS.indexOf(otra) ||
      primero.porMedida.importe - segundo.porMedida.importe || compararNombre(primero, segundo);
  }
  return candidatos.slice().sort(comparar);
}

/* La palabra que dice qué es lo buscado ("leche", "aceite"), si la primera es un tipo de producto */
function tipoBuscado(palabras) {
  return buscarEnDiccionario(palabras[0]).seccion === SIN_CLASIFICAR ? null : palabras[0];
}

function empiezaPorTipo(candidato, tipo) {
  const trozos = trozosDeTexto(candidato.nombre);
  return trozos.length > 0 && trozoCoincide(trozos[0], tipo);
}

/*
 * Si hay productos cuyo nombre empieza por el tipo buscado, los que solo lo mencionan ("chocolate con
 * leche") van aparte y no compiten
 */
function repartirPorTipo(grupos, palabras) {
  const tipo = tipoBuscado(palabras);
  const todos = Object.values(grupos);
  let hayDelTipo = false;
  for (let i = 0; i < todos.length && tipo; i++) {
    for (let j = 0; j < todos[i].length; j++) {
      hayDelTipo = hayDelTipo || empiezaPorTipo(todos[i][j], tipo);
    }
  }
  const nombres = Object.keys(grupos);
  const repartidos = {};
  for (let i = 0; i < nombres.length; i++) {
    const principales = [];
    const menciones = [];
    const suyos = grupos[nombres[i]];
    for (let j = 0; j < suyos.length; j++) {
      (!hayDelTipo || empiezaPorTipo(suyos[j], tipo) ? principales : menciones).push(suyos[j]);
    }
    repartidos[nombres[i]] = { principales: principales, menciones: menciones };
  }
  return repartidos;
}

/* { palabras, quitadas, ofertas, precios, vistos }; los dos primeros grupos, con principales y menciones */
function buscarEnTodo(consulta, preciosDeSuper) {
  const candidatos = {
    ofertas: candidatosDeOfertas(), precios: candidatosDePrecios(preciosDeSuper), vistos: candidatosVistos()
  };
  const relajada = relajarBusqueda(consulta.palabras, candidatos);
  const repartidos = repartirPorTipo({
    ofertas: ordenarPorMedida(filtrarCandidatos(candidatos.ofertas, relajada.palabras)),
    precios: ordenarPorMedida(filtrarCandidatos(candidatos.precios, relajada.palabras))
  }, relajada.palabras);
  return {
    palabras: relajada.palabras, quitadas: relajada.quitadas, ofertas: repartidos.ofertas,
    precios: repartidos.precios, vistos: filtrarCandidatos(candidatos.vistos, relajada.palabras).sort(compararNombre)
  };
}

function hayResultados(resultado) {
  return resultado.ofertas.principales.length + resultado.ofertas.menciones.length +
    resultado.precios.principales.length + resultado.precios.menciones.length + resultado.vistos.length > 0;
}

/* ---------- La más barata ---------- */
function rivalesDeMedida(candidatos, medida) {
  const rivales = [];
  for (let i = 0; i < candidatos.length; i++) {
    if (candidatos[i].compite && candidatos[i].porMedida.medida === medida) { rivales.push(candidatos[i]); }
  }
  return rivales;
}

function medidasDeCandidatos(candidatos) {
  const medidas = [];
  for (let i = 0; i < candidatos.length; i++) {
    if (candidatos[i].porMedida) { medidas.push(candidatos[i].porMedida.medida); }
  }
  return medidas;
}

/* Los rivales de la medida con más, entre las que tienen dos tiendas o más; ninguno si no hay ninguna */
function mayorGrupoDeRivales(candidatos) {
  const medidas = medidasDeCandidatos(candidatos);
  let mayor = [];
  for (let i = 0; i < MEDIDAS.length; i++) {
    const rivales = rivalesDeMedida(candidatos, MEDIDAS[i]);
    const sirve = seComparaEnMedida(MEDIDAS[i], medidas) && tiendasDeFilas(rivales).length >= MINIMO_TIENDAS_RIVALES;
    if (sirve && rivales.length > mayor.length) { mayor = rivales; }
  }
  return mayor;
}

/*
 * La más barata en la medida con más rivales, o null si no hay dos tiendas que se puedan comparar. Solo entran
 * las de la misma medida, con precio calculado y condiciones que la familia cumple
 */
function laMasBarata(candidatos) {
  const rivales = mayorGrupoDeRivales(candidatos);
  if (rivales.length === 0) { return null; }
  let barata = rivales[0];
  for (let i = 1; i < rivales.length; i++) {
    if (rivales[i].porMedida.importe < barata.porMedida.importe) { barata = rivales[i]; }
  }
  /* Si otras tiendas empatan con ella, se nombran todas (en una copia, sin tocar el candidato) */
  const tiendas = [barata.tienda];
  for (let i = 0; i < rivales.length; i++) {
    const empata = rivales[i].porMedida.importe - barata.porMedida.importe < DIFERENCIA_DE_EMPATE - 1e-9;
    if (empata && tiendas.indexOf(rivales[i].tienda) === -1) { tiendas.push(rivales[i].tienda); }
  }
  if (tiendas.length === 1) { return barata; }
  return Object.assign({}, barata, { tienda: "empatan " + tiendas.join(" y ") });
}

function textoDeLoBuscado(palabras) {
  return "«" + palabras.join(" ") + "»";
}

/* La frase de cabecera, siempre con lo que de verdad se ha buscado */
function resumenDeOfertas(resultado) {
  const total = resultado.ofertas.principales.length;
  const buscado = textoDeLoBuscado(resultado.palabras);
  if (total === 0) { return "Sin ofertas vistas; puede haberlas."; }
  return "Hay " + total + (total === 1 ? " oferta de " : " ofertas de ") + buscado + ".";
}

/* ---------- "¿Quisiste decir…?" ---------- */
/* Letras cambiadas, de más, de menos o dos seguidas del revés */
function distanciaEntre(una, otra) {
  const filas = [];
  for (let i = 0; i <= una.length; i++) {
    filas.push([i]);
    for (let j = 1; j <= otra.length; j++) {
      if (i === 0) {
        filas[i].push(j);
        continue;
      }
      const cambio = una[i - 1] === otra[j - 1] ? 0 : 1;
      let menor = Math.min(filas[i - 1][j] + 1, filas[i][j - 1] + 1, filas[i - 1][j - 1] + cambio);
      if (i > 1 && j > 1 && una[i - 1] === otra[j - 2] && una[i - 2] === otra[j - 1]) {
        menor = Math.min(menor, filas[i - 2][j - 2] + 1);
      }
      filas[i].push(menor);
    }
  }
  return filas[una.length][otra.length];
}

/* Las palabras que se conocen: marcas, el diccionario y los nombres que hay en el móvil */
function palabrasConocidas() {
  const textos = MARCAS_HABITUALES.slice();
  for (let i = 0; i < DICCIONARIO.length; i++) {
    textos.push(DICCIONARIO[i][2]);
  }
  const grupos = [datos.productos, datos.ofertas, itemsDePromos(), itemsDePrecios()];
  for (let i = 0; i < grupos.length; i++) {
    for (let j = 0; j < grupos[i].length; j++) {
      textos.push(grupos[i][j].nombre);
    }
  }
  return new Set(trozosDeTexto(textos.join(" ")));
}

function palabraParecida(palabra, conocidas) {
  if (palabra.length < LETRAS_PARA_CORREGIR || conocidas.has(palabra)) { return palabra; }
  let elegida = palabra;
  let mejor = (palabra.length > LETRAS_DE_PALABRA_CORTA ? 2 : 1) + 1;
  for (const conocida of conocidas) {
    if (conocida.length < LETRAS_PARA_CORREGIR) { continue; }
    const distancia = distanciaEntre(palabra, conocida);
    if (distancia < mejor) {
      elegida = conocida;
      mejor = distancia;
    }
  }
  return elegida;
}

/* El texto corregido, o null si no hay nada mejor que proponer */
function sugerenciaDeBusqueda(palabras) {
  const conocidas = palabrasConocidas();
  const corregidas = [];
  let cambiada = false;
  for (let i = 0; i < palabras.length; i++) {
    const parecida = palabraParecida(palabras[i], conocidas);
    cambiada = cambiada || parecida !== palabras[i];
    corregidas.push(parecida);
  }
  return cambiada ? corregidas.join(" ") : null;
}

/* ---------- En los catálogos descargados ---------- */
/* Los de todos los súper, o null si falta alguno */
function catalogosParaBuscar() {
  const hay = catalogosConPrecios();
  return hay.length === CADENAS_CON_PRECIOS.length ? hay : null;
}

function catalogosCargando() {
  return estaSincronizado() && faltaAlgunCatalogo();
}

/* La forma más corta de cada palabra: si no está en el texto no puede coincidir, y verlo es mucho más rápido */
function raicesDe(palabras) {
  const raices = [];
  for (let i = 0; i < palabras.length; i++) {
    const formas = formasDeBusqueda(palabras[i]);
    raices.push(formas[formas.length - 1]);
  }
  return raices;
}

function contieneTodas(texto, raices) {
  for (let i = 0; i < raices.length; i++) {
    if (!texto.includes(raices[i])) { return false; }
  }
  return true;
}

/* Los trozos de cada entrada se sacan una sola vez, la primera que hacen falta */
function trozosDeEntrada(entrada) {
  if (!entrada.trozos) { entrada.trozos = trozosDeTexto(entrada.buscable); }
  return entrada.trozos;
}

function cuantasCoinciden(trozos, palabras) {
  let cuantas = 0;
  for (let i = 0; i < palabras.length; i++) {
    if (algunoCoincide(trozos, palabras[i])) { cuantas++; }
  }
  return cuantas;
}

/* El orden del servidor: opcionales que cumple, si empieza por lo buscado, lo más barato por medida y el sku */
function compararHallazgos(primero, segundo) {
  const una = primero.entrada;
  const otra = segundo.entrada;
  return segundo.opcionales - primero.opcionales || Number(segundo.empieza) - Number(primero.empieza) ||
    Number(!una.porMedida) - Number(!otra.porMedida) ||
    (una.porMedida && otra.porMedida ? una.porMedida.importe - otra.porMedida.importe : 0) ||
    String(una.precio.sku).localeCompare(String(otra.precio.sku));
}

/* Las entradas de un catálogo con todas las obligatorias, en orden */
function hallazgosDeCatalogo(entradas, obligatorias, opcionales) {
  const raices = raicesDe(obligatorias);
  const formas = formasDeBusqueda(obligatorias[0]);
  const principio = formas[formas.length > 1 ? 1 : 0];
  const hallazgos = [];
  for (let i = 0; i < entradas.length; i++) {
    const entrada = entradas[i];
    if (!contieneTodas(entrada.buscable, raices)) { continue; }
    const trozos = trozosDeEntrada(entrada);
    if (cuantasCoinciden(trozos, obligatorias) < obligatorias.length) { continue; }
    hallazgos.push({
      entrada: entrada, opcionales: cuantasCoinciden(trozos, opcionales),
      empieza: entrada.buscable.startsWith(principio)
    });
  }
  return hallazgos.sort(compararHallazgos);
}

/* { precios, recortadas }, como la respuesta del servidor */
function preciosEnCatalogos(cargados, consulta) {
  const opcionales = palabrasPrescindibles(consulta.palabras);
  const obligatorias = sinPalabras(consulta.palabras, opcionales);
  const precios = [];
  const recortadas = [];
  for (let i = 0; i < cargados.length; i++) {
    const hallazgos = hallazgosDeCatalogo(cargados[i].entradas, obligatorias, opcionales);
    if (hallazgos.length > MAXIMO_RESULTADOS_POR_CADENA) { recortadas.push(cargados[i].entradas[0].precio.cadena); }
    for (let j = 0; j < hallazgos.length && j < MAXIMO_RESULTADOS_POR_CADENA; j++) {
      precios.push(hallazgos[j].entrada.precio);
    }
  }
  return { precios: precios, recortadas: recortadas };
}

/* Si están todos, mandan ellos; solo se vuelve a buscar cuando llegan otros */
function ponerPreciosDeCatalogos(busqueda) {
  const cargados = catalogosParaBuscar();
  if (!cargados || (busqueda.catalogos && mismosElementos(cargados, busqueda.catalogos))) { return; }
  Object.assign(busqueda, preciosEnCatalogos(cargados, busqueda.consulta),
    { estado: "completo", catalogos: cargados });
}

/* ---------- Lo ya pedido ---------- */
/* Solo dura lo que la app abierta y la sesión. "ultimos": los precios de la última respuesta, para filtrarlos */
let memoriaDeBusquedas = { token: null, respuestas: new Map(), ultimos: [] };

function memoriaDeLaSesion() {
  const token = estaSincronizado() ? sincro.sesion.token : null;
  if (memoriaDeBusquedas.token !== token) {
    memoriaDeBusquedas = { token: token, respuestas: new Map(), ultimos: [] };
  }
  return memoriaDeBusquedas;
}

/* Las palabras ya vienen sin tildes, sin mayúsculas y sin lo que no busca */
function claveDeBusqueda(consulta) {
  return consulta.palabras.join(" ");
}

function respuestaRecordada(consulta) {
  return memoriaDeLaSesion().respuestas.get(claveDeBusqueda(consulta)) || null;
}

/* Se olvida primero la más antigua */
function recordarRespuesta(consulta, respuesta) {
  const memoria = memoriaDeLaSesion();
  memoria.respuestas.set(claveDeBusqueda(consulta), respuesta);
  if (memoria.respuestas.size > MAXIMO_RESPUESTAS_RECORDADAS) {
    memoria.respuestas.delete(memoria.respuestas.keys().next().value);
  }
  memoria.ultimos = respuesta.precios;
}

function hayConexion() {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

function sePuedePedir(consulta) {
  return consulta.palabras.join("").length >= MINIMO_LETRAS_PARA_PEDIR && estaSincronizado() && hayConexion();
}

function estadoSinPedir() {
  if (!estaSincronizado()) { return "sin-familia"; }
  return hayConexion() ? SIN_PEDIR : "sin-conexion";
}

/* La búsqueda con lo que hay en el móvil, sin pedir nada: los catálogos o, sin ellos, lo ya pedido */
function busquedaEnElMovil(texto, consulta) {
  const busqueda = {
    texto: texto.trim(), consulta: consulta, nombre: nombreDeBusqueda(texto), estado: estadoSinPedir(),
    precios: memoriaDeLaSesion().ultimos, recortadas: []
  };
  Object.assign(busqueda, respuestaRecordada(consulta));
  ponerPreciosDeCatalogos(busqueda);
  return busqueda;
}

function faltanPreciosDeSuper(busqueda) {
  return busqueda.estado !== "completo" && busqueda.estado !== PIDIENDO && busqueda.estado !== NO_PEDIDOS &&
    sePuedePedir(busqueda.consulta);
}

/* ---------- Pedir los precios de súper ---------- */
/* { estado: "completo" | "sin-familia" | "sin-conexion" | "no-pedidos", precios, recortadas } */
async function pedirPreciosDeBusqueda(consulta) {
  const sinPrecios = { estado: "sin-familia", precios: [], recortadas: [] };
  if (!estaSincronizado()) { return sinPrecios; }
  const recordada = respuestaRecordada(consulta);
  if (recordada) { return recordada; }
  if (!hayConexion()) { return Object.assign(sinPrecios, { estado: "sin-conexion" }); }
  const peticion = new URLSearchParams({ q: claveDeBusqueda(consulta) });
  const prescindibles = palabrasPrescindibles(consulta.palabras);
  if (prescindibles.length > 0) { peticion.set("opc", prescindibles.join(" ")); }
  const token = sincro.sesion.token;
  try {
    const respuesta = await pedirApi("GET", RUTA_EXTERNO + "/buscar?" + peticion.toString());
    if (!sigueLaSesion(token)) { return sinPrecios; }
    const completa = { estado: "completo", precios: respuesta.productos, recortadas: respuesta.recortadas || [] };
    recordarRespuesta(consulta, completa);
    return completa;
  } catch (error) {
    console.warn("No se han podido buscar los precios de súper:", error.message);
    return Object.assign(sinPrecios, { estado: error.estado === 400 ? NO_PEDIDOS : "sin-conexion" });
  }
}
