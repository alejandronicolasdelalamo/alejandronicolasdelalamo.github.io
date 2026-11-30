"use strict";
/* Guardado en el móvil (localStorage), migración y validación de lo guardado (sin DOM) */

const CLAVE_DATOS = "listaCompra.datos";
/* Copia de lo que no se pudo leer, para no perderlo sin remedio */
const CLAVE_RESPALDO = "listaCompra.ilegible";

/* El almacenamiento puede faltar, estar bloqueado o lleno: nunca debe romper la app */
function leerGuardado(clave) {
  try {
    return localStorage.getItem(clave);
  } catch (error) {
    return null;
  }
}

/* Devuelve true si se ha podido escribir */
function escribirGuardado(clave, texto) {
  try {
    localStorage.setItem(clave, texto);
    return true;
  } catch (error) {
    return false;
  }
}

/* ---------- Cuando el móvil se queda sin sitio ---------- */
const AVISO_SIN_SITIO = "No queda sitio en este móvil: lo último no se ha guardado. Quita alguna foto.";
const AVISO_FOTO_NO_CABE = "No queda sitio: la foto nueva no se ha guardado. Las que había siguen igual.";
const AVISO_CAMBIOS_SIN_GUARDAR =
  "No queda sitio: hay cambios sin enviar que se perderían al cerrar la app. Conéctate para enviarlos.";
/* Hueco apartado para los cambios sin enviar: las fotos nuevas no pueden ocuparlo */
const CLAVE_RESERVA = "listaCompra.reserva";
const TEXTO_DE_RESERVA = " ".repeat(100 * 1024);

/* Con null se quita */
function mostrarAvisoDeEspacio(texto) {
  const aviso = porId("sin-sitio");
  aviso.hidden = texto === null;
  ponerTexto(aviso, texto || "");
}

function estaIgualEn(lista, elemento) {
  for (let i = 0; i < lista.length; i++) {
    if (mismoValor(lista[i], elemento)) { return true; }
  }
  return false;
}

/* Si cada cosa de la copia sigue igual en los datos de ahora, borrarla no pierde nada */
function copiaYaEstaEnLosDatos(copia, actuales) {
  const nombres = Object.keys(copia);
  for (let i = 0; i < nombres.length; i++) {
    const lista = copia[nombres[i]];
    if (!Array.isArray(lista)) { continue; }
    for (let j = 0; j < lista.length; j++) {
      if (!estaIgualEn(actuales[nombres[i]] || [], lista[j])) { return false; }
    }
  }
  return true;
}

/* La copia de antes de unirse no se borra si es la única de algo */
function liberarCopiaRedundante() {
  const copia = leerObjetoGuardado(CLAVE_ANTES_DE_UNIRSE);
  const guardados = leerObjetoGuardado(CLAVE_DATOS);
  /* Tiene que estar en lo que hay en memoria y también en lo ya escrito */
  const sobra = copia && guardados && copiaYaEstaEnLosDatos(copia, datos) && copiaYaEstaEnLosDatos(copia, guardados);
  if (sobra) { borrarGuardado(CLAVE_ANTES_DE_UNIRSE); }
}

/* Si no cabe, se suelta primero lo que no se echa de menos */
function escribirHaciendoSitio(clave, texto) {
  if (escribirGuardado(clave, texto)) { return true; }
  /* Las ofertas de las webs se vuelven a pedir */
  borrarGuardado(CLAVE_EXTERNO);
  if (escribirGuardado(clave, texto)) { return true; }
  liberarCopiaRedundante();
  return escribirGuardado(clave, texto);
}

/* Si falta, la vuelve a apartar. Devuelve false si no cabe */
function asegurarReserva() {
  return leerGuardado(CLAVE_RESERVA) !== null || escribirGuardado(CLAVE_RESERVA, TEXTO_DE_RESERVA);
}

/* Los cambios sin enviar son los únicos que pueden gastar el hueco apartado */
function escribirConPrioridad(clave, texto) {
  if (escribirHaciendoSitio(clave, texto)) { return true; }
  borrarGuardado(CLAVE_RESERVA);
  if (escribirGuardado(clave, texto)) { return true; }
  mostrarAvisoDeEspacio(AVISO_CAMBIOS_SIN_GUARDAR);
  return false;
}

/* La foto de cada producto en un texto guardado antes, por su id */
function fotosDeTextoGuardado(texto) {
  const fotos = new Map();
  try {
    const productos = JSON.parse(texto).productos;
    for (let i = 0; i < productos.length; i++) {
      fotos.set(productos[i].id, productos[i].imagen);
    }
  } catch (error) {
    /* Sin nada guardado que se entienda, todas las fotos son nuevas */
  }
  return fotos;
}

/* Devuelve [{ posicion, anterior }] de las fotos puestas o cambiadas desde ese texto */
function fotosNuevasDesde(texto) {
  const guardadas = fotosDeTextoGuardado(texto);
  const nuevas = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    const anterior = guardadas.get(producto.id) || null;
    if (producto.imagen && producto.imagen !== anterior) { nuevas.push({ posicion: i, anterior: anterior }); }
  }
  return nuevas;
}

/* Los datos de ahora, pero con las fotos nuevas como estaban */
function productosSinFotosNuevas(nuevas) {
  const productos = datos.productos.slice();
  for (let i = 0; i < nuevas.length; i++) {
    const posicion = nuevas[i].posicion;
    productos[posicion] = Object.assign({}, productos[posicion], { imagen: nuevas[i].anterior });
  }
  return productos;
}

/*
 * Si no cabe, o una foto nueva dejaría sin hueco a los cambios sin enviar, se rechazan las fotos nuevas.
 * Lo ya guardado nunca se recorta: si ni así cabe, no se sobrescribe
 */
function guardarDatos() {
  const anterior = leerGuardado(CLAVE_DATOS);
  const entero = escribirHaciendoSitio(CLAVE_DATOS, JSON.stringify(datos));
  if (entero && asegurarReserva()) {
    mostrarAvisoDeEspacio(null);
    return true;
  }
  const nuevas = fotosNuevasDesde(anterior);
  if (nuevas.length > 0) {
    const productos = productosSinFotosNuevas(nuevas);
    const sinNuevas = Object.assign({}, datos, { productos: productos });
    if (escribirHaciendoSitio(CLAVE_DATOS, JSON.stringify(sinNuevas))) {
      datos.productos = productos;
      /* Rechazarlas no es un cambio de la familia */
      fijarBase();
      asegurarReserva();
      mostrarAvisoDeEspacio(AVISO_FOTO_NO_CABE);
      return true;
    }
  }
  mostrarAvisoDeEspacio(entero ? null : AVISO_SIN_SITIO);
  return entero;
}

function borrarGuardado(clave) {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    /* Sin almacenamiento no hay nada que borrar */
  }
}

/* ---------- Migración ---------- */
/* La versión 1 numeraba con un único contador, así que el texto sigue sin repetirse */
function idTexto(id) {
  return "v1-" + id;
}

function migrarLineas(lineas) {
  for (let i = 0; i < lineas.length; i++) {
    lineas[i].id = idTexto(lineas[i].id);
    lineas[i].productoId = idTexto(lineas[i].productoId);
  }
}

/* Devuelve los productos por su id nuevo */
function migrarProductos(estado) {
  const productos = new Map();
  for (let i = 0; i < estado.productos.length; i++) {
    const producto = estado.productos[i];
    producto.id = idTexto(producto.id);
    producto.cuenta = cuentaPorDefecto(producto.nombre, producto.unidad);
    productos.set(producto.id, producto);
  }
  return productos;
}

function migrarExistencias(estado, productos) {
  for (let i = 0; i < estado.existencias.length; i++) {
    const existencia = estado.existencias[i];
    existencia.productoId = idTexto(existencia.productoId);
    const cuenta = productos.get(existencia.productoId).cuenta;
    existencia.cantidad = cuenta ? cantidadSegunEstado(cuenta, existencia.estado) : null;
    existencia.avisoArmado = !cuenta || existencia.cantidad > cuenta.minimo;
    if (cuenta) { existencia.estado = null; }
  }
}

/* Une las líneas repetidas bajo su id determinista; devuelve el id nuevo de cada id viejo */
function migrarPendientes(estado) {
  const nuevos = new Map();
  const unidos = [];
  for (let i = 0; i < estado.pendientes.length; i++) {
    const pendiente = estado.pendientes[i];
    const viejo = idTexto(pendiente.id);
    pendiente.productoId = idTexto(pendiente.productoId);
    if (pendiente.salidaId !== undefined) { pendiente.salidaId = idTexto(pendiente.salidaId); }
    pendiente.id = idPendiente(pendiente);
    nuevos.set(viejo, pendiente.id);
    const repetido = buscarPorId(unidos, pendiente.id);
    if (repetido) {
      sumarAPendiente(repetido, pendiente);
    } else {
      unidos.push(pendiente);
    }
  }
  estado.pendientes = unidos;
  return nuevos;
}

function migrarSalidas(estado, idsPendientes) {
  for (let i = 0; i < estado.salidas.length; i++) {
    const salida = estado.salidas[i];
    salida.id = idTexto(salida.id);
    salida.inicio = new Date(salida.inicio).toISOString();
    const vistos = [];
    for (let j = 0; j < salida.vistos.length; j++) {
      const nuevo = idsPendientes.get(idTexto(salida.vistos[j]));
      if (nuevo) { vistos.push(nuevo); }
    }
    salida.vistos = vistos;
  }
}

function migrarComprasPlantillasYAjustes(estado) {
  for (let i = 0; i < estado.compras.length; i++) {
    const compra = estado.compras[i];
    compra.id = idTexto(compra.id);
    compra.fecha = new Date(compra.fecha).toISOString();
    migrarLineas(compra.lineas);
  }
  for (let i = 0; i < estado.plantillas.length; i++) {
    estado.plantillas[i].id = idTexto(estado.plantillas[i].id);
    migrarLineas(estado.plantillas[i].lineas);
  }
  const corregidos = [];
  for (let i = 0; i < estado.corregidos.length; i++) {
    corregidos.push(crearCorreccion(idTexto(estado.corregidos[i])));
  }
  estado.corregidos = corregidos;
}

/* De ids numéricos, fechas Date y estados a mano a la versión 2 */
function migrarDesdeVersion1(guardado) {
  const estado = structuredClone(guardado);
  migrarExistencias(estado, migrarProductos(estado));
  migrarSalidas(estado, migrarPendientes(estado));
  migrarComprasPlantillasYAjustes(estado);
  estado.version = VERSION_DATOS;
  return estado;
}

/* Lo guardado antes de que hubiera precios y ofertas no trae esas listas */
function completarListasAusentes(estado) {
  /* Una versión anterior ignoraba lo que la familia tuviera de estos tipos: hay que volver a pedirlo todo */
  const faltaAlguna = estado.intereses === undefined || estado.presupuesto === undefined ||
    estado.recetasFavoritas === undefined || estado.platos === undefined || estado.recetasPropias === undefined;
  if (faltaAlguna) { sincro.pendienteEstado = true; }
  const nuevas = [
    "precios", "ofertas", "intereses", "tarjetas", "presupuesto", "recetasFavoritas", "platos", "ajustesRecetas",
    "recetasPropias"
  ];
  for (let i = 0; i < nuevas.length; i++) {
    if (estado[nuevas[i]] === undefined) { estado[nuevas[i]] = []; }
  }
  /* Si las tiendas no sirven, ya lo dirá la validación */
  for (let i = 0; Array.isArray(estado.tiendas) && i < estado.tiendas.length; i++) {
    if (esObjeto(estado.tiendas[i]) && tiendaValida(estado.tiendas[i])) { completarSecciones(estado.tiendas[i]); }
  }
  return estado;
}

/* Devuelve los datos en la versión actual, o null si la versión no se conoce */
function migrar(guardado) {
  if (guardado.version === VERSION_DATOS) { return completarListasAusentes(guardado); }
  const antiguo = guardado.version === undefined || guardado.version === 1;
  return antiguo ? completarListasAusentes(migrarDesdeVersion1(guardado)) : null;
}

/* ---------- Validación ---------- */
function esTexto(valor) {
  return typeof valor === "string" && valor !== "";
}

function esObjeto(valor) {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function todosCumplen(lista, comprobacion, contexto) {
  if (!Array.isArray(lista)) { return false; }
  for (let i = 0; i < lista.length; i++) {
    if (!esObjeto(lista[i]) || !comprobacion(lista[i], contexto)) { return false; }
  }
  return true;
}

function cuentaValida(cuenta) {
  if (cuenta === null) { return true; }
  return esObjeto(cuenta) && Object.hasOwn(UNIDADES, cuenta.unidad) && Number.isFinite(cuenta.porCompra) &&
    Number.isFinite(cuenta.minimo) && (cuenta.reponer === null || Number.isFinite(cuenta.reponer));
}

/* Lo que nunca se ha guardado en Casa todavía no tiene sitio */
function sitioValido(ubicacion) {
  return ubicacion === null || posicionPor(UBICACIONES, "id", ubicacion) >= 0;
}

function productoValido(producto) {
  const fotoPropia = producto.imagen === null || String(producto.imagen).startsWith("data:image/");
  return esTexto(producto.id) && esTexto(producto.nombre) && esTexto(producto.seccion) &&
    Object.hasOwn(UNIDADES, producto.unidad) && Array.isArray(producto.codigos) && esObjeto(producto.precios) &&
    fotoPropia && sitioValido(producto.ubicacion) && cuentaValida(producto.cuenta);
}

function existenciaValida(existencia, productos) {
  const producto = productos.get(existencia.productoId);
  if (!producto) { return false; }
  const fecha = existencia.caduca === null || /^\d{4}-\d{2}-\d{2}$/.test(existencia.caduca);
  const nivel = producto.cuenta ? Number.isFinite(existencia.cantidad) :
    posicionPor(ESTADOS_CASA, "id", existencia.estado) >= 0;
  return fecha && nivel;
}

function lineaValida(linea, productos) {
  return esTexto(linea.id) && productos.has(linea.productoId) && Number.isFinite(linea.cantidad) &&
    Object.hasOwn(UNIDADES, linea.unidad);
}

function pendienteValido(pendiente, productos) {
  return lineaValida(pendiente, productos) && TIENDAS.includes(pendiente.tienda) &&
    posicionPor(PRIORIDADES, "id", pendiente.prioridad) >= 0;
}

function compraValida(compra, productos) {
  return esTexto(compra.id) && TIENDAS.includes(compra.tienda) && !Number.isNaN(Date.parse(compra.fecha)) &&
    (compra.ticket === null || Number.isFinite(compra.ticket)) && todosCumplen(compra.lineas, lineaValida, productos);
}

function salidaValida(salida) {
  return esTexto(salida.id) && TIENDAS.includes(salida.tienda) && esTexto(salida.quien) &&
    esObjeto(salida.respuestas) && Array.isArray(salida.vistos);
}

function plantillaValida(plantilla, productos) {
  return esTexto(plantilla.id) && esTexto(plantilla.nombre) && Array.isArray(plantilla.pasos) &&
    todosCumplen(plantilla.lineas, lineaValida, productos);
}

function tiendaValida(tienda) {
  return Array.isArray(tienda.ordenSecciones);
}

/* Están todos los supermercados, una vez cada uno */
function tiendasCompletas(tiendas) {
  if (!todosCumplen(tiendas, tiendaValida) || tiendas.length !== TIENDAS.length) { return false; }
  for (let i = 0; i < TIENDAS.length; i++) {
    if (posicionPor(tiendas, "nombre", TIENDAS[i]) < 0) { return false; }
  }
  return true;
}

function correccionValida(correccion, productos) {
  return esTexto(correccion.id) && productos.has(correccion.productoId);
}

/* Un día escrito como 2026-11-28 */
function esDia(valor) {
  return typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor);
}

function precioValido(precio, productos) {
  return esTexto(precio.id) && productos.has(precio.productoId) && TIENDAS.includes(precio.tienda) &&
    Number.isFinite(precio.precio) && precio.precio > 0 && Object.hasOwn(UNIDADES, precio.unidad) && esDia(precio.fecha);
}

function ofertaValida(oferta) {
  return esTexto(oferta.id) && esTexto(oferta.nombre) && TIENDAS.includes(oferta.tienda) && esDia(oferta.hasta);
}

function interesValido(interes) {
  return esTexto(interes.id) && esTexto(interes.objetivo) && esTexto(interes.clave) && esTexto(interes.valor);
}

function tarjetasValidas(ajuste) {
  return esTexto(ajuste.id) && Array.isArray(ajuste.valor);
}

function presupuestoValido(ajuste) {
  return esTexto(ajuste.id) && Number.isInteger(ajuste.valor) && ajuste.valor > 0;
}

/* Las recetas favoritas, los platos del menú y sus ajustes */
function listaDeTextosValida(ajuste) {
  if (!esTexto(ajuste.id) || !Array.isArray(ajuste.valor)) { return false; }
  for (let i = 0; i < ajuste.valor.length; i++) {
    if (!esTexto(ajuste.valor[i])) { return false; }
  }
  return true;
}

/* Los ingredientes y los pasos se miran al enseñarlos (ver recetas-propias.js) */
function recetaPropiaValida(receta) {
  return esTexto(receta.id) && receta.id.startsWith(PREFIJO_RECETA_PROPIA) && esTexto(receta.nombre) &&
    TIPOS_DE_RECETA_PROPIA.includes(receta.tipo);
}

function datosValidos(estado) {
  if (!todosCumplen(estado.productos, productoValido)) { return false; }
  const productos = indicePorClave(estado.productos, "id");
  return todosCumplen(estado.existencias, existenciaValida, productos) &&
    todosCumplen(estado.pendientes, pendienteValido, productos) &&
    todosCumplen(estado.compras, compraValida, productos) &&
    todosCumplen(estado.salidas, salidaValida) &&
    todosCumplen(estado.plantillas, plantillaValida, productos) &&
    todosCumplen(estado.corregidos, correccionValida, productos) &&
    todosCumplen(estado.precios, precioValido, productos) &&
    todosCumplen(estado.ofertas, ofertaValida) && todosCumplen(estado.intereses, interesValido) &&
    todosCumplen(estado.tarjetas, tarjetasValidas) && todosCumplen(estado.presupuesto, presupuestoValido) &&
    todosCumplen(estado.recetasFavoritas, listaDeTextosValida) && todosCumplen(estado.platos, listaDeTextosValida) &&
    todosCumplen(estado.ajustesRecetas, listaDeTextosValida) &&
    todosCumplen(estado.recetasPropias, recetaPropiaValida) && tiendasCompletas(estado.tiendas);
}


/* ---------- Carga ---------- */
/* Devuelve los datos listos para usar o null si el texto no sirve */
function interpretarGuardado(texto) {
  try {
    const estado = migrar(JSON.parse(texto));
    return estado && datosValidos(estado) ? estado : null;
  } catch (error) {
    /* Si lo que falla es la propia app (un archivo sin cargar deja funciones sin definir), no son datos
       ilegibles: se detiene aquí y lo guardado queda intacto */
    if (error.name === "ReferenceError") { throw error; }
    return null;
  }
}

/* Devuelve true si había datos guardados y se han recuperado */
function cargarDatos() {
  const texto = leerGuardado(CLAVE_DATOS);
  if (texto === null) { return false; }
  const estado = interpretarGuardado(texto);
  if (!estado) {
    escribirGuardado(CLAVE_RESPALDO, texto);
    return false;
  }
  Object.assign(datos, estado);
  return true;
}

/* Al abrir la app: lo guardado o, la primera vez, los datos de ejemplo (solo en la demostración) */
function iniciarDatos() {
  cargarConexion();
  actualizarHoy();
  const habiaGuardado = leerGuardado(CLAVE_DATOS) !== null;
  let ilegible = false;
  if (cargarDatos()) {
    /* Las marcas "Sin enviar" eran de una cobertura simulada que ya no está activa */
    quitarMarcasSinEnviar();
  } else {
    ilegible = habiaGuardado;
    /* Sin la copia local hay que volver a pedirlo todo */
    sincro.iniciado = false;
    if (esDemo()) {
      cargarEjemplos();
    } else {
      Object.assign(datos, datosVacios());
    }
  }
  fijarBase();
  /* Si había algo que no se ha podido leer, no se pisa nada más abrir */
  if (!ilegible) { anotarGuardado(guardarDatos()); }
}
