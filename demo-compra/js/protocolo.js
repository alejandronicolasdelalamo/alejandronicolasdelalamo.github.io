"use strict";
/*
 * Traducción entre los datos de la app y la API de sincronización (sin DOM; la comparte el servidor).
 * En el servidor un campo nulo no existe, y cada operación va a una entidad por su id.
 */

const MAXIMO_OPERACIONES_LOTE = 200;
/* El servidor admite 64 KB; se deja margen para el resto del lote */
const MAXIMO_BYTES_LOTE = 60 * 1024;
const MAXIMO_TEXTO_SERVIDOR = 140;
const MAXIMO_ALIAS_SERVIDOR = 20;
const PREFIJO_CORREGIDO = "corregido:";
/* El ajuste con las tarjetas de los súper que tiene la familia */
const ID_TARJETAS = "tarjetas";
/* El ajuste con el presupuesto del mes de la familia, en céntimos */
const ID_PRESUPUESTO = "presupuesto";
/* El ajuste con los ids de las recetas favoritas de la familia */
const ID_RECETAS_FAVORITAS = "recetas:favoritas";
/* Las recetas que escribe la familia: su id es "fam-" y diez letras o cifras */
const PREFIJO_RECETA_PROPIA = "fam-";
const TIPOS_DE_RECETA_PROPIA = ["comida", "cena"];
/* El menú de la semana: "plato:<día>:<comida|cena>", "semana:<lunes>" y las preferencias de la familia */
const PREFIJO_PLATO = "plato:";
const PREFIJO_SEMANA = "semana:";
const ID_PREFERENCIAS_DE_RECETAS = "recetas:prefs";
/* "equiv:<cadena>.<sku>": lo que la familia ha dicho que no es lo mismo que ese producto */
const PREFIJO_EQUIVALENCIAS = "equiv:";
/* "hecho:<fecha>:<comida|receta>": si se cocinó y el gasto que se apuntó */
const PREFIJO_HECHO = "hecho:";
/* "coleccion:<slug>": una colección de recetas de la familia; "voto:<usuario>": lo que le gusta a cada uno */
const PREFIJO_COLECCION = "coleccion:";
const PREFIJO_VOTO = "voto:";
/* Los ajustes de recetas que se reconocen por cómo empieza su id */
const PREFIJOS_DE_AJUSTE_DE_RECETAS = [
  PREFIJO_SEMANA, PREFIJO_EQUIVALENCIAS, PREFIJO_HECHO, PREFIJO_COLECCION, PREFIJO_VOTO
];
/* En la app van en su propia lista y en el servidor son un ajuste con ese id */
const AJUSTES_PROPIOS = [ID_TARJETAS, ID_PRESUPUESTO, ID_RECETAS_FAVORITAS];
const TIPOS_QUE_SON_AJUSTES = AJUSTES_PROPIOS.concat("plato", "ajusteReceta");
/* La clave de estas entidades también es un campo obligatorio en el servidor */
const CLAVE_COMO_CAMPO = { existencia: "productoId", tienda: "nombre" };
/* Las fotos propias no caben en el servidor: se quedan en el móvil que las hizo */
const CAMPOS_SOLO_MOVIL = { producto: ["imagen"] };

/* ---------- De la app al servidor ---------- */
/* Se quedan los más recientes, cada uno recortado como el nombre */
function aliasDeServidor(alias) {
  const recortados = [];
  for (let i = Math.max(0, alias.length - MAXIMO_ALIAS_SERVIDOR); i < alias.length; i++) {
    recortados.push(alias[i].slice(0, MAXIMO_TEXTO_SERVIDOR));
  }
  return recortados;
}

function camposDeServidor(tipo, entidad) {
  /* Una corrección es en el servidor un ajuste cuyo valor es el producto */
  if (tipo === "ajuste") { return { valor: entidad.productoId }; }
  const clave = definicionDeTipo(tipo).clave;
  const campos = camposDe(entidad, clave);
  const soloMovil = CAMPOS_SOLO_MOVIL[tipo] || [];
  for (let i = 0; i < soloMovil.length; i++) {
    delete campos[soloMovil[i]];
  }
  if (CLAVE_COMO_CAMPO[tipo]) { campos[CLAVE_COMO_CAMPO[tipo]] = entidad[clave]; }
  if (tipo === "producto") {
    campos.nombre = campos.nombre.slice(0, MAXIMO_TEXTO_SERVIDOR);
    if (campos.alias) { campos.alias = aliasDeServidor(campos.alias); }
  }
  return campos;
}

function operacionPoner(tipo, id, campos) {
  return { op: "poner", tipo: tipo, id: id, campos: campos };
}

/*
 * Primero el "poner" (sobre una lápida empieza de cero y así el contador no arrastra lo viejo)
 * y después la suma, para que dos altas a la vez se sumen.
 */
function grupoDeAlta(tipo, id, entidad) {
  const campos = camposDeServidor(tipo, entidad);
  const contador = CAMPOS_CONTADOR[tipo];
  /* Lo que se apunta solo lo pueden apuntar dos móviles a la vez: la cantidad va fija para que no se sume */
  const apuntadoSolo = tipo === "pendiente" && entidad.origen === "auto";
  if (apuntadoSolo || !contador || !(campos[contador] > 0)) { return [operacionPoner(tipo, id, campos)]; }
  const suma = operacionSumar(tipo, id, contador, campos[contador]);
  delete campos[contador];
  return [operacionPoner(tipo, id, campos), suma];
}

/* "respuestas" se combina en el servidor: solo viaja lo que cambia, y lo quitado va a null */
function diferenciaDeMapa(antes, despues) {
  const claves = Object.keys(Object.assign({}, antes, despues));
  const diferencia = {};
  for (let i = 0; i < claves.length; i++) {
    const nuevo = copiaDeValor(despues[claves[i]]);
    if (!mismoValor(copiaDeValor(antes[claves[i]]), nuevo)) { diferencia[claves[i]] = nuevo; }
  }
  return diferencia;
}

function grupoDeModificacion(tipo, id, antes, despues) {
  const anteriores = camposDeServidor(tipo, antes);
  const nuevos = camposDeServidor(tipo, despues);
  const nombres = Object.keys(Object.assign({}, anteriores, nuevos));
  const contador = CAMPOS_CONTADOR[tipo];
  const operaciones = [];
  const campos = {};
  for (let i = 0; i < nombres.length; i++) {
    const nombre = nombres[i];
    const viejo = copiaDeValor(anteriores[nombre]);
    const nuevo = copiaDeValor(nuevos[nombre]);
    if (mismoValor(viejo, nuevo)) { continue; }
    if (nombre === contador && typeof viejo === "number" && typeof nuevo === "number") {
      operaciones.push(operacionSumar(tipo, id, nombre, nuevo - viejo));
    } else if (tipo === "salida" && nombre === "respuestas") {
      campos[nombre] = diferenciaDeMapa(viejo, nuevo);
    } else {
      campos[nombre] = nuevo;
    }
  }
  if (Object.keys(campos).length > 0) { operaciones.push(operacionPoner(tipo, id, campos)); }
  return operaciones;
}

function grupoDeEntidad(tocada, deshaciendo) {
  const tipo = tocada.tipo;
  if (tocada.antes && tocada.despues) { return grupoDeModificacion(tipo, tocada.id, tocada.antes, tocada.despues); }
  if (tocada.antes) { return [{ op: "borrar", tipo: tipo, id: tocada.id }]; }
  if (!tocada.despues) { return []; }
  /* Al deshacer, lo borrado se recupera con un solo "poner" completo, como exige el servidor */
  if (deshaciendo) { return [operacionPoner(tipo, tocada.id, camposDeServidor(tipo, tocada.despues))]; }
  return grupoDeAlta(tipo, tocada.id, tocada.despues);
}

/* Las tarjetas, el presupuesto y lo de las recetas son para el servidor un ajuste más */
function conTipoDeServidor(operaciones) {
  for (let i = 0; i < operaciones.length; i++) {
    if (TIPOS_QUE_SON_AJUSTES.includes(operaciones[i].tipo)) { operaciones[i].tipo = "ajuste"; }
  }
  return operaciones;
}

/* Las operaciones de cada entidad tocada, juntas: un grupo nunca se parte entre dos lotes */
function gruposDeEnvio(tocadas, deshaciendo) {
  const grupos = [];
  for (let i = 0; i < tocadas.length; i++) {
    const grupo = conTipoDeServidor(grupoDeEntidad(tocadas[i], deshaciendo));
    if (grupo.length > 0) { grupos.push(grupo); }
  }
  return grupos;
}

function bytesDe(valor) {
  return new TextEncoder().encode(JSON.stringify(valor)).length;
}

/* Reparte los grupos, en orden, en listas de operaciones que el servidor admita */
function trocearOperaciones(grupos) {
  const trozos = [];
  let actual = [];
  let bytes = 0;
  for (let i = 0; i < grupos.length; i++) {
    const tamano = bytesDe(grupos[i]);
    const lleno = actual.length + grupos[i].length > MAXIMO_OPERACIONES_LOTE || bytes + tamano > MAXIMO_BYTES_LOTE;
    if (lleno && actual.length > 0) {
      trozos.push(actual);
      actual = [];
      bytes = 0;
    }
    actual.push(...grupos[i]);
    bytes += tamano;
  }
  if (actual.length > 0) { trozos.push(actual); }
  return trozos;
}

/* ---------- Del servidor a la app ---------- */
/* Lo que falta en el servidor vale null (o su valor de partida) en la app */
function camposDePartida(tipo) {
  const partida = {
    producto: {
      seccion: SIN_CLASIFICAR, unidad: "ud", ubicacion: null, imagen: null, codigos: [], favorito: false,
      vigilado: false, seguirEnCasa: true, precios: {}, tiendaHabitual: null, cuenta: null
    },
    existencia: { estado: null, cantidad: null, avisoArmado: true, caduca: null, estimada: false },
    pendiente: { prioridad: "normal", autor: USUARIOS[0], enCarro: false },
    compra: { ticket: null },
    salida: { inicio: new Date(0).toISOString(), respuestas: {}, vistos: [] },
    plantilla: { pasos: [] },
    tienda: { ordenSecciones: tiendasPorDefecto()[0].ordenSecciones },
    precio: {
      localidad: null, cantidad: null, formato: null, contenido: null, ean: null, promocion: false,
      precioNormal: null, fechaNormal: null, autor: null
    },
    oferta: {
      productoId: null, precio: null, precioAntes: null, condicion: null, contenido: null, desde: null,
      autor: null, creada: null
    },
    receta: { raciones: null, ingredientes: [], pasos: [], completa: false, autor: null, creada: null }
  };
  return partida[tipo] || {};
}

function entidadDesdeServidor(definicion, id, campos, anterior) {
  if (definicion.tipo === "ajuste") { return crearCorreccion(campos.valor); }
  const entidad = Object.assign(camposDePartida(definicion.tipo), structuredClone(campos));
  entidad[definicion.clave] = id;
  if (definicion.tipo === "producto") {
    if (entidad.cuenta) { entidad.cuenta = Object.assign({ reponer: null }, entidad.cuenta); }
    if (anterior) { entidad.imagen = anterior.imagen; }
  }
  return entidad;
}

function esAjusteDeRecetas(id) {
  for (let i = 0; i < PREFIJOS_DE_AJUSTE_DE_RECETAS.length; i++) {
    if (id.startsWith(PREFIJOS_DE_AJUSTE_DE_RECETAS[i])) { return true; }
  }
  return id === ID_PREFERENCIAS_DE_RECETAS;
}

/* A qué lista de la app va un ajuste, según su id; null si esta versión no lo conoce */
function tipoDeAjuste(id) {
  if (AJUSTES_PROPIOS.includes(id)) { return id; }
  if (id.startsWith(PREFIJO_PLATO)) { return "plato"; }
  if (esAjusteDeRecetas(id)) { return "ajusteReceta"; }
  return id.startsWith(PREFIJO_CORREGIDO) ? "ajuste" : null;
}

/* De los ajustes, la app solo usa las correcciones y los suyos propios; lo que no conoce se ignora */
function definicionDeRecibida(recibida) {
  if (recibida.tipo !== "ajuste") { return definicionDeTipo(recibida.tipo); }
  const tipo = tipoDeAjuste(recibida.id);
  return tipo === null ? undefined : definicionDeTipo(tipo);
}

/* Sustituye o quita en "estado" cada entidad recibida del servidor */
function ponerEntidades(estado, entidades) {
  for (let i = 0; i < entidades.length; i++) {
    const recibida = entidades[i];
    const definicion = definicionDeRecibida(recibida);
    if (!definicion) { continue; }
    const lista = estado[definicion.lista];
    const posicion = posicionPor(lista, definicion.clave, recibida.id);
    if (recibida.borrado) {
      if (posicion >= 0) { lista.splice(posicion, 1); }
      continue;
    }
    const entidad = entidadDesdeServidor(definicion, recibida.id, recibida.datos, lista[posicion]);
    if (posicion >= 0) {
      lista[posicion] = entidad;
    } else {
      lista.push(entidad);
    }
  }
}

function quedarseCon(lista, comprobacion, contexto) {
  const validos = [];
  for (let i = 0; i < lista.length; i++) {
    if (comprobacion(lista[i], contexto)) { validos.push(lista[i]); }
  }
  return validos;
}

/* Una existencia que otro móvil dejó a medias se completa según se cuente o no */
function completarExistencias(estado, productos) {
  for (let i = 0; i < estado.existencias.length; i++) {
    const existencia = estado.existencias[i];
    const producto = productos.get(existencia.productoId);
    if (!producto) { continue; }
    if (producto.cuenta) {
      if (!Number.isFinite(existencia.cantidad)) { existencia.cantidad = 0; }
    } else if (posicionPor(ESTADOS_CASA, "id", existencia.estado) < 0) {
      existencia.estado = "hay";
    }
  }
}

/* La app espera los supermercados de siempre, en su orden */
function ordenarTiendas(tiendas) {
  const completas = tiendasPorDefecto();
  for (let i = 0; i < completas.length; i++) {
    const posicion = posicionPor(tiendas, "nombre", completas[i].nombre);
    if (posicion >= 0 && tiendaValida(tiendas[posicion])) {
      completas[i] = tiendas[posicion];
      completarSecciones(completas[i]);
    }
  }
  return completas;
}

function pendienteCompleto(pendiente, productos) {
  return pendienteValido(pendiente, productos) && pendiente.cantidad > 0;
}

/* De la compra más nueva a la más antigua */
function compararCompras(primera, segunda) {
  return Date.parse(segunda.fecha) - Date.parse(primera.fecha);
}

/*
 * Un producto borrado del todo que aún está en la lista o en casa (lo ha usado otro móvil) se
 * recupera para que no quede invisible. Devuelve los ids recuperados
 */
function recuperarRetiradosEnUso(estado) {
  const productos = indicePorClave(estado.productos, "id");
  const usos = estado.pendientes.concat(estado.existencias);
  const recuperados = [];
  for (let i = 0; i < usos.length; i++) {
    const producto = productos.get(usos[i].productoId);
    if (producto && producto.retirado) {
      recuperarSiRetirado(producto);
      recuperados.push(producto.id);
    }
  }
  return recuperados;
}

/* Para que la familia quite también la marca */
function gruposDeRecuperacion(ids) {
  const grupos = [];
  for (let i = 0; i < ids.length; i++) {
    grupos.push([operacionPoner("producto", ids[i], { retirado: null })]);
  }
  return grupos;
}

/* Quita lo que ha quedado incompleto o apunta a un producto que no está */
function depurar(estado) {
  estado.productos = quedarseCon(estado.productos, productoValido);
  const productos = indicePorClave(estado.productos, "id");
  completarExistencias(estado, productos);
  estado.existencias = quedarseCon(estado.existencias, existenciaValida, productos);
  estado.pendientes = quedarseCon(estado.pendientes, pendienteCompleto, productos);
  estado.compras = quedarseCon(estado.compras, compraValida, productos).sort(compararCompras);
  estado.salidas = quedarseCon(estado.salidas, salidaValida);
  estado.plantillas = quedarseCon(estado.plantillas, plantillaValida, productos);
  estado.corregidos = quedarseCon(estado.corregidos, correccionValida, productos);
  estado.precios = quedarseCon(estado.precios, precioValido, productos);
  estado.ofertas = quedarseCon(estado.ofertas, ofertaValida);
  estado.intereses = quedarseCon(estado.intereses, interesValido);
  estado.tarjetas = quedarseCon(estado.tarjetas, tarjetasValidas);
  estado.presupuesto = quedarseCon(estado.presupuesto, presupuestoValido);
  estado.recetasFavoritas = quedarseCon(estado.recetasFavoritas, listaDeTextosValida);
  estado.platos = quedarseCon(estado.platos, listaDeTextosValida);
  estado.ajustesRecetas = quedarseCon(estado.ajustesRecetas, listaDeTextosValida);
  estado.recetasPropias = quedarseCon(estado.recetasPropias, recetaPropiaValida);
  estado.tiendas = ordenarTiendas(estado.tiendas);
}
