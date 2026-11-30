"use strict";
/* Cambios entre dos estados de los datos: comparar, invertir y aplicar (sin DOM) */

/* Cada tipo de entidad vive en una lista de datos y se identifica por un campo */
const TIPOS_ENTIDAD = [
  { tipo: "producto", lista: "productos", clave: "id" },
  { tipo: "existencia", lista: "existencias", clave: "productoId" },
  { tipo: "pendiente", lista: "pendientes", clave: "id" },
  { tipo: "compra", lista: "compras", clave: "id" },
  { tipo: "salida", lista: "salidas", clave: "id" },
  { tipo: "plantilla", lista: "plantillas", clave: "id" },
  { tipo: "tienda", lista: "tiendas", clave: "nombre" },
  { tipo: "precio", lista: "precios", clave: "id" },
  { tipo: "oferta", lista: "ofertas", clave: "id" },
  { tipo: "ajuste", lista: "corregidos", clave: "id" },
  { tipo: "interes", lista: "intereses", clave: "id" },
  /* Las recetas que escribe la familia (ver recetas-propias.js) */
  { tipo: "receta", lista: "recetasPropias", clave: "id" },
  /* En el servidor son ajustes con ese mismo id (los traduce protocolo.js) */
  { tipo: "tarjetas", lista: "tarjetas", clave: "id" },
  { tipo: "presupuesto", lista: "presupuesto", clave: "id" },
  { tipo: "recetas:favoritas", lista: "recetasFavoritas", clave: "id" },
  /* El menú de la semana: un plato por hueco, y lo de cada semana y las preferencias */
  { tipo: "plato", lista: "platos", clave: "id" },
  { tipo: "ajusteReceta", lista: "ajustesRecetas", clave: "id" }
];
/* Los contadores viajan como sumas para que dos cambios a la vez no se pisen */
const CAMPOS_CONTADOR = { existencia: "cantidad", pendiente: "cantidad" };
/* Un null en estos campos significa que el campo desaparece; en los demás, null es un valor */
const CAMPOS_OPCIONALES = ["salidaId", "autorPrevio", "origen", "tirado"];
/* Marcas de la pantalla que no forman parte de ningún cambio */
const CAMPOS_LOCALES = ["sinEnviar"];

function definicionDeTipo(tipo) {
  return TIPOS_ENTIDAD[posicionPor(TIPOS_ENTIDAD, "tipo", tipo)];
}

function mismoValor(primero, segundo) {
  return JSON.stringify(primero) === JSON.stringify(segundo);
}

function copiaDeValor(valor) {
  return valor === undefined ? null : structuredClone(valor);
}

function camposDe(entidad, clave) {
  const campos = {};
  const nombres = Object.keys(entidad);
  for (let i = 0; i < nombres.length; i++) {
    if (nombres[i] !== clave && !CAMPOS_LOCALES.includes(nombres[i])) { campos[nombres[i]] = copiaDeValor(entidad[nombres[i]]); }
  }
  return campos;
}

function operacionSumar(tipo, id, campo, delta) {
  return { op: "sumar", tipo: tipo, id: id, campo: campo, delta: redondear(delta) };
}

/*
 * Crear una entidad son una suma (si tiene contador) y un "poner" con el resto.
 * La posición solo sirve en este dispositivo para devolverla a su sitio.
 */
function operacionesDeAlta(definicion, entidad, posicion) {
  const tipo = definicion.tipo;
  const id = entidad[definicion.clave];
  const campos = camposDe(entidad, definicion.clave);
  const contador = CAMPOS_CONTADOR[tipo];
  const operaciones = [];
  if (contador && typeof campos[contador] === "number") {
    operaciones.push(operacionSumar(tipo, id, contador, campos[contador]));
    delete campos[contador];
  }
  operaciones.push({ op: "poner", tipo: tipo, id: id, campos: campos });
  operaciones[0].posicion = posicion;
  return operaciones;
}

function operacionesDeModificacion(definicion, antes, despues) {
  const tipo = definicion.tipo;
  const id = despues[definicion.clave];
  const nombres = Object.keys(Object.assign(camposDe(antes, definicion.clave), camposDe(despues, definicion.clave)));
  const operaciones = [];
  const campos = {};
  for (let i = 0; i < nombres.length; i++) {
    const nombre = nombres[i];
    if (mismoValor(antes[nombre], despues[nombre])) { continue; }
    if (nombre === CAMPOS_CONTADOR[tipo] && typeof antes[nombre] === "number" && typeof despues[nombre] === "number") {
      operaciones.push(operacionSumar(tipo, id, nombre, despues[nombre] - antes[nombre]));
    } else {
      campos[nombre] = copiaDeValor(despues[nombre]);
    }
  }
  if (Object.keys(campos).length > 0) { operaciones.push({ op: "poner", tipo: tipo, id: id, campos: campos }); }
  return operaciones;
}

function indicePorClave(lista, clave) {
  const indice = new Map();
  for (let i = 0; i < lista.length; i++) {
    indice.set(lista[i][clave], lista[i]);
  }
  return indice;
}

/* Primero los borrados y luego las altas y modificaciones, en el orden de la lista nueva */
function compararListas(definicion, antes, despues, operaciones) {
  const anteriores = indicePorClave(antes, definicion.clave);
  const actuales = indicePorClave(despues, definicion.clave);
  for (let i = 0; i < antes.length; i++) {
    const id = antes[i][definicion.clave];
    if (!actuales.has(id)) { operaciones.push({ op: "borrar", tipo: definicion.tipo, id: id }); }
  }
  for (let i = 0; i < despues.length; i++) {
    const anterior = anteriores.get(despues[i][definicion.clave]);
    const nuevas = anterior ? operacionesDeModificacion(definicion, anterior, despues[i]) :
      operacionesDeAlta(definicion, despues[i], i);
    operaciones.push(...nuevas);
  }
}

/* Operaciones que convierten "antes" en "despues" */
function comparar(antes, despues) {
  const operaciones = [];
  for (let i = 0; i < TIPOS_ENTIDAD.length; i++) {
    const lista = TIPOS_ENTIDAD[i].lista;
    compararListas(TIPOS_ENTIDAD[i], antes[lista], despues[lista], operaciones);
  }
  return operaciones;
}

function inversaDeModificacion(operacion, anterior) {
  if (operacion.op === "sumar") {
    return operacionSumar(operacion.tipo, operacion.id, operacion.campo, -operacion.delta);
  }
  const campos = {};
  const nombres = Object.keys(operacion.campos);
  for (let i = 0; i < nombres.length; i++) {
    campos[nombres[i]] = copiaDeValor(anterior[nombres[i]]);
  }
  return { op: "poner", tipo: operacion.tipo, id: operacion.id, campos: campos };
}

/*
 * Operaciones que deshacen otras, sabiendo cómo estaban los datos "antes" de ellas.
 * Primero se quita lo creado para que lo recuperado vuelva a su posición exacta.
 */
function invertir(operaciones, antes) {
  const quitarCreado = [];
  const recuperar = [];
  const creados = new Set();
  for (let i = 0; i < operaciones.length; i++) {
    const operacion = operaciones[i];
    const definicion = definicionDeTipo(operacion.tipo);
    const posicion = posicionPor(antes[definicion.lista], definicion.clave, operacion.id);
    const anterior = antes[definicion.lista][posicion];
    if (!anterior) {
      const marca = operacion.tipo + " " + operacion.id;
      if (!creados.has(marca)) { quitarCreado.push({ op: "borrar", tipo: operacion.tipo, id: operacion.id }); }
      creados.add(marca);
    } else if (operacion.op === "borrar") {
      recuperar.push(...operacionesDeAlta(definicion, anterior, posicion));
    } else {
      recuperar.push(inversaDeModificacion(operacion, anterior));
    }
  }
  return quitarCreado.concat(recuperar);
}

function ponerCampos(entidad, campos) {
  const nombres = Object.keys(campos);
  for (let i = 0; i < nombres.length; i++) {
    if (campos[nombres[i]] === null && CAMPOS_OPCIONALES.includes(nombres[i])) {
      delete entidad[nombres[i]];
    } else {
      entidad[nombres[i]] = copiaDeValor(campos[nombres[i]]);
    }
  }
}

/* Devuelve la entidad a la que afecta la operación y la crea si no existe */
function entidadParaOperacion(lista, clave, operacion) {
  const posicion = posicionPor(lista, clave, operacion.id);
  if (posicion >= 0) { return lista[posicion]; }
  const nueva = {};
  nueva[clave] = operacion.id;
  const destino = operacion.posicion === undefined ? lista.length : operacion.posicion;
  lista.splice(destino, 0, nueva);
  return nueva;
}

function aplicarOperacion(estado, operacion) {
  const definicion = definicionDeTipo(operacion.tipo);
  if (!definicion) { return; }
  const lista = estado[definicion.lista];
  if (operacion.op === "borrar") {
    const posicion = posicionPor(lista, definicion.clave, operacion.id);
    if (posicion >= 0) { lista.splice(posicion, 1); }
    return;
  }
  const entidad = entidadParaOperacion(lista, definicion.clave, operacion);
  if (operacion.op === "sumar") {
    entidad[operacion.campo] = redondear((entidad[operacion.campo] || 0) + operacion.delta);
  } else if (operacion.op === "poner") {
    ponerCampos(entidad, operacion.campos);
  }
}

function aplicar(estado, operaciones) {
  for (let i = 0; i < operaciones.length; i++) {
    aplicarOperacion(estado, operaciones[i]);
  }
}

function entidadEn(estado, definicion, id) {
  const lista = estado[definicion.lista];
  const posicion = posicionPor(lista, definicion.clave, id);
  return posicion >= 0 ? copiaDeValor(lista[posicion]) : null;
}

/* Las entidades a las que afectan unas operaciones, una vez cada una, con su estado antes y después (o null) */
function entidadesTocadas(operaciones, antes, despues) {
  const vistas = new Set();
  const tocadas = [];
  for (let i = 0; i < operaciones.length; i++) {
    const operacion = operaciones[i];
    const marca = operacion.tipo + " " + operacion.id;
    if (vistas.has(marca)) { continue; }
    vistas.add(marca);
    const definicion = definicionDeTipo(operacion.tipo);
    tocadas.push({
      tipo: operacion.tipo, id: operacion.id,
      antes: entidadEn(antes, definicion, operacion.id), despues: entidadEn(despues, definicion, operacion.id)
    });
  }
  return tocadas;
}
