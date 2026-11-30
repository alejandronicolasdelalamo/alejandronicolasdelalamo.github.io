"use strict";
/* Intérprete de demostración (sin DOM) */

/* ---------- Diccionario de demostración ---------- */
function patronPalabras(clave) {
  return new RegExp("(^|\\s)" + clave.split(" ").join("(?:s|es)?\\s+") + "(?:s|es)?(?=\\s|$)");
}

/* Lo que va detrás de una preposición solo acompaña: las galletas "de chocolate" siguen siendo galletas */
const PATRON_COMPLEMENTO = /(^|\s)(de|del|con|sin|para|sabor|al|a la)(\s|$)/;

function nombraLoPrincipal(normal, clave) {
  /* Descarte rápido: se llama para cada producto de un catálogo entero */
  if (!normal.includes(clave.split(" ")[0])) { return false; }
  const coincidencia = patronPalabras(clave).exec(normal);
  return coincidencia !== null && !PATRON_COMPLEMENTO.test(normal.slice(0, coincidencia.index));
}

/* Gana la coincidencia más larga del diccionario */
function buscarEnDiccionario(nombre) {
  const normal = normalizar(nombre);
  let mejor = PRODUCTO_DESCONOCIDO;
  let mejorLongitud = 0;
  for (let i = 0; i < DICCIONARIO.length; i++) {
    const claves = DICCIONARIO[i][2].split(",");
    for (let j = 0; j < claves.length; j++) {
      if (claves[j].length > mejorLongitud && nombraLoPrincipal(normal, claves[j])) {
        mejor = { seccion: DICCIONARIO[i][0], unidades: DICCIONARIO[i][1].split(" ") };
        mejorLongitud = claves[j].length;
      }
    }
  }
  return mejor;
}

/* ---------- Intérprete de demostración ---------- */
/* Divide por comas y por " y ", respetando las expresiones que llevan "y" */
function dividirFrase(texto) {
  const normal = normalizar(texto);
  const protegidos = Array.from(normal.matchAll(PATRON_CON_Y));
  const separadores = Array.from(normal.matchAll(PATRON_SEPARADOR));
  const trozos = [];
  let desde = 0;
  for (let i = 0; i < separadores.length; i++) {
    if (!estaProtegido(protegidos, separadores[i].index)) {
      trozos.push(texto.slice(desde, separadores[i].index));
      desde = separadores[i].index + separadores[i][0].length;
    }
  }
  trozos.push(texto.slice(desde));
  return trozos;
}

function estaProtegido(coincidencias, posicion) {
  for (let i = 0; i < coincidencias.length; i++) {
    const inicio = coincidencias[i].index;
    if (posicion >= inicio && posicion < inicio + coincidencias[i][0].length) { return true; }
  }
  return false;
}

/* Busca el patrón sin tildes y lo elimina del texto original; devuelve la coincidencia */
function extraer(fragmento, patron) {
  const coincidencia = patron.exec(normalizar(fragmento.texto));
  if (coincidencia) {
    const fin = coincidencia.index + coincidencia[0].length;
    fragmento.texto = (fragmento.texto.slice(0, coincidencia.index) + fragmento.texto.slice(fin)).trim();
  }
  return coincidencia;
}

function extraerPrioridad(fragmento) {
  if (extraer(fragmento, PATRON_URGENTE)) { return "urgente"; }
  return extraer(fragmento, PATRON_ESPERA) ? "espera" : null;
}

function extraerTienda(fragmento) {
  const coincidencia = PATRON_TIENDA.exec(normalizar(fragmento.texto));
  if (!coincidencia) { return { nombre: null, alFinal: false }; }
  const alFinal = coincidencia.index + coincidencia[0].length === fragmento.texto.length;
  extraer(fragmento, PATRON_TIENDA);
  return { nombre: nombreTienda(coincidencia[1] || coincidencia[2]), alFinal: alFinal };
}

function nombreTienda(normal) {
  for (let i = 0; i < TIENDAS.length; i++) {
    if (normalizar(TIENDAS[i]) === normal) { return TIENDAS[i]; }
  }
  return null;
}

/* Devuelve la cantidad y la unidad dichas; null cuando no se dicen */
function extraerMedida(fragmento) {
  const numero = extraer(fragmento, PATRON_CANTIDAD) || extraer(fragmento, PATRON_CANTIDAD_FINAL);
  let cantidad = numero ? NUMEROS[numero[1]] || parseFloat(numero[1].replace(",", ".")) : null;
  let unidad = null;
  const palabra = PATRON_UNIDAD.exec(normalizar(fragmento.texto));
  if (palabra && Object.hasOwn(PALABRAS_UNIDAD, palabra[1])) {
    extraer(fragmento, PATRON_UNIDAD);
    unidad = PALABRAS_UNIDAD[palabra[1]];
    if (palabra[2]) { cantidad = (cantidad || 1) + 0.5; }
  }
  if (unidad === "g") {
    unidad = "kg";
    cantidad = cantidad / 1000;
  }
  return { cantidad: cantidad, unidad: unidad };
}

function interpretarTrozo(trozo, quitando) {
  const fragmento = { texto: trozo.replace(/[!¡?¿:]|\.(?!\d)/g, "").trim() };
  const prioridad = extraerPrioridad(fragmento);
  if (extraer(fragmento, PATRON_QUITAR)) {
    quitando = true;
  } else if (extraer(fragmento, PATRON_ANADIR)) {
    quitando = false;
  }
  const tienda = extraerTienda(fragmento);
  extraer(fragmento, PATRON_ARTICULO);
  const medida = extraerMedida(fragmento);
  extraer(fragmento, PATRON_ARTICULO);
  return {
    quitando: quitando,
    nombre: fragmento.texto.charAt(0).toUpperCase() + fragmento.texto.slice(1),
    cantidad: medida.cantidad,
    unidad: medida.unidad,
    tienda: tienda.nombre,
    tiendaAlFinal: tienda.alFinal,
    prioridad: prioridad
  };
}

function interpretarFrase(frase) {
  const trozos = dividirFrase(frase.normalize("NFC"));
  const ordenes = [];
  let quitando = false;
  for (let i = 0; i < trozos.length; i++) {
    const orden = interpretarTrozo(trozos[i], quitando);
    quitando = orden.quitando;
    /* Un "es urgente" suelto se refiere al producto anterior */
    if (!orden.nombre && orden.prioridad && ordenes.length > 0) {
      ordenes[ordenes.length - 1].prioridad = orden.prioridad;
    }
    ordenes.push(orden);
  }
  aplicarTiendaComun(ordenes);
  return ordenes;
}

/* Una única tienda dicha al final vale para toda la frase */
function aplicarTiendaComun(ordenes) {
  const ultima = ordenes[ordenes.length - 1];
  if (!ultima.tiendaAlFinal) { return; }
  for (let i = 0; i < ordenes.length - 1; i++) {
    if (ordenes[i].tienda) { return; }
  }
  for (let i = 0; i < ordenes.length - 1; i++) {
    ordenes[i].tienda = ultima.tienda;
  }
}

function elegirUnidad(orden, permitidas) {
  if (orden.unidad) {
    return permitidas.includes(orden.unidad) ? orden.unidad : permitidas[0];
  }
  /* "4 tomates" son unidades, aunque por defecto vayan al peso */
  const contados = permitidas[0] === "kg" && Number.isInteger(orden.cantidad) && permitidas.includes("ud");
  return contados ? "ud" : permitidas[0];
}
