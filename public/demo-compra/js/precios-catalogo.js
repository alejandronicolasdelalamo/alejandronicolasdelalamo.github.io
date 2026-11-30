"use strict";
/*
 * El catálogo de precios normales de un súper (sin DOM). Se descarga solo al abrirlo, se guarda en el móvil
 * (Cache API: es demasiado grande para localStorage; sin ella dura lo que la app abierta) y se reutiliza
 * hasta que cambia la publicación.
 */

const RUTA_CATALOGO = "/api/externo/catalogo?cadena=";
/* No puede empezar por "la-compra-": el service worker borra esas cachés al estrenar versión */
const CACHE_DE_CATALOGOS = "catalogo-precios-v1";
const TODAS_LAS_CATEGORIAS = "todas";
const DIAS_DE_CATALOGO_VIEJO = 4;
/* Es de cada móvil: el día en que se bajaron por última vez los de todos los súper */
const CLAVE_DIA_DE_CATALOGOS = "listaCompra.diaDeCatalogos";
/* Tras abrir la app, para no estorbar al arranque */
const ESPERA_DE_LA_DESCARGA_DIARIA_MS = 10000;

/*
 * Por cadena. "cargados": { publicacion, etag, entradas }. "comprobados": con qué publicación se preguntó por
 * última vez, para no repetirlo en cada repintado. "fallidos": la última petición no llegó
 */
let catalogos = { cargados: {}, comprobados: {}, fallidos: {} };

/* ---------- Entradas ---------- */
function precioDeFilaDeCatalogo(cadena, fila, publicacion) {
  return {
    cadena: cadena, sku: fila[0], nombre: fila[1], marca: fila[2], precio: fila[3],
    porMedida: fila[5] ? { importe: fila[4], medida: fila[5] } : null, ean: fila[6], foto: fila[7] || null,
    zona: publicacion.zona, fecha: publicacion.fecha,
    /* Solo los inventados de la demo traen fuente y etiqueta */
    fuente: publicacion.fuente || null, etiqueta: publicacion.etiqueta || null
  };
}

function entradaDeCatalogo(precio) {
  return {
    precio: precio, porMedida: porMedidaDePrecio(precio), seccion: buscarEnDiccionario(precio.nombre).seccion,
    buscable: normalizar(precio.nombre + " " + (precio.marca || ""))
  };
}

/* En orden alfabético */
function entradasDeCatalogo(cadena, respuesta) {
  const entradas = [];
  for (let i = 0; i < respuesta.productos.length; i++) {
    entradas.push(entradaDeCatalogo(precioDeFilaDeCatalogo(cadena, respuesta.productos[i], respuesta.publicacion)));
  }
  const orden = new Intl.Collator("es", { numeric: true });
  function porNombre(primera, segunda) { return orden.compare(primera.precio.nombre, segunda.precio.nombre); }
  return entradas.sort(porNombre);
}

/* Primero por medida (kg, litro, unidad: no se comparan entre sí) y dentro de menor a mayor */
function ordenadasPorMedida(entradas) {
  return entradas.slice().sort(compararFilasDeHoja);
}

/* Las que tienen todas las palabras escritas y son de la categoría */
function filtrarCatalogo(entradas, texto, categoria) {
  const palabras = normalizar(texto).split(/\s+/);
  const elegidas = [];
  for (let i = 0; i < entradas.length; i++) {
    if (categoria !== TODAS_LAS_CATEGORIAS && entradas[i].seccion !== categoria) { continue; }
    let todas = true;
    for (let j = 0; j < palabras.length && todas; j++) {
      todas = entradas[i].buscable.includes(palabras[j]);
    }
    if (todas) { elegidas.push(entradas[i]); }
  }
  return elegidas;
}

/* Las secciones que hay en el catálogo, en el orden de la app y con lo sin clasificar al final */
function categoriasDeCatalogo(entradas) {
  const presentes = new Set();
  for (let i = 0; i < entradas.length; i++) {
    presentes.add(entradas[i].seccion);
  }
  const categorias = [];
  for (let i = 0; i < SECCIONES.length; i++) {
    if (presentes.has(SECCIONES[i].id)) { categorias.push(SECCIONES[i].id); }
  }
  return categorias;
}

/* El precio normal de una fila abierta en el detalle, o null */
function itemDeCatalogo(clave) {
  const cadenas = Object.keys(catalogos.cargados);
  for (let i = 0; i < cadenas.length; i++) {
    const entradas = catalogos.cargados[cadenas[i]].entradas;
    for (let j = 0; j < entradas.length; j++) {
      if (claveDePrecio(entradas[j].precio) === clave) { return itemDePrecio(entradas[j].precio); }
    }
  }
  return null;
}

/* ---------- Lo guardado en el móvil ---------- */
async function leerCatalogoGuardado(cadena) {
  try {
    const cache = await caches.open(CACHE_DE_CATALOGOS);
    const guardada = await cache.match(RUTA_CATALOGO + cadena);
    return guardada ? { etag: guardada.headers.get("ETag"), respuesta: await guardada.json() } : null;
  } catch (error) {
    return null;
  }
}

async function guardarCatalogo(cadena, etag, texto) {
  try {
    const cache = await caches.open(CACHE_DE_CATALOGOS);
    await cache.put(RUTA_CATALOGO + cadena, new Response(texto, { headers: etag ? { ETag: etag } : {} }));
  } catch (error) {
    console.warn("No se ha podido guardar el catálogo:", error.message);
  }
}

/* Al cerrar sesión o cambiar de familia */
async function olvidarCatalogos() {
  catalogos = { cargados: {}, comprobados: {}, fallidos: {} };
  borrarGuardado(CLAVE_DIA_DE_CATALOGOS);
  try {
    await caches.delete(CACHE_DE_CATALOGOS);
  } catch (error) {
    /* Sin Cache API no hay nada guardado */
  }
}

/* Al volver a la app o al pulsar "Reintentar" se pregunta otra vez */
function volverAComprobarCatalogos() {
  catalogos.comprobados = {};
}

/* ---------- Pedirlo ---------- */
function esRespuestaDeCatalogo(contenido) {
  return Boolean(contenido) && Array.isArray(contenido.productos) && typeof contenido.publicacion === "object";
}

function adoptarCatalogo(cadena, etag, respuesta) {
  catalogos.cargados[cadena] = {
    etag: etag, publicacion: respuesta.publicacion,
    entradas: respuesta.publicacion ? entradasDeCatalogo(cadena, respuesta) : []
  };
}

/* Si no ha cambiado (304) no se descarga nada */
async function traerCatalogo(cadena, actuales, token) {
  const opciones = opcionesDePeticion("GET");
  const cargado = actuales.cargados[cadena];
  if (cargado && cargado.etag) { opciones.headers["If-None-Match"] = cargado.etag; }
  const respuesta = await fetch(RUTA_CATALOGO + cadena, opciones);
  if (respuesta.status === NO_HA_CAMBIADO) { return; }
  if (!respuesta.ok) { throw new Error("El servidor responde " + respuesta.status); }
  const texto = await respuesta.text();
  const contenido = JSON.parse(texto);
  if (!esRespuestaDeCatalogo(contenido)) { throw new Error("Respuesta de catálogo no válida"); }
  if (actuales !== catalogos || !sigueLaSesion(token)) { return; }
  /* Una respuesta vacía momentánea no borra un catálogo bueno que ya se tenía */
  const anterior = actuales.cargados[cadena];
  if (!contenido.publicacion && anterior && anterior.publicacion) { return; }
  const etag = respuesta.headers.get("ETag");
  adoptarCatalogo(cadena, etag, contenido);
  await guardarCatalogo(cadena, etag, texto);
  /* Si se ha cerrado la sesión mientras se guardaba, no debe quedar nada */
  if (actuales !== catalogos) { await olvidarCatalogos(); }
}

/* Primero lo guardado, para verlo ya (y sin conexión); después se pregunta si ha cambiado */
async function cargarCatalogoDePrecios(cadena) {
  const actuales = catalogos;
  const token = sincro.sesion.token;
  if (!actuales.cargados[cadena]) {
    const guardado = await leerCatalogoGuardado(cadena);
    if (actuales !== catalogos) { return; }
    if (guardado && esRespuestaDeCatalogo(guardado.respuesta) && !actuales.cargados[cadena]) {
      adoptarCatalogo(cadena, guardado.etag, guardado.respuesta);
      repintarExterno();
    }
  }
  try {
    await traerCatalogo(cadena, actuales, token);
    delete actuales.fallidos[cadena];
  } catch (error) {
    console.warn("No se ha podido pedir el catálogo:", error.message);
    actuales.fallidos[cadena] = true;
  }
  if (actuales === catalogos) { repintarExterno(); }
}

/* Solo pregunta la primera vez y cuando cambia la publicación que conoce la app */
function asegurarCatalogo(cadena) {
  const publicacion = respuestaGuardada().respuesta.publicacion;
  const version = publicacion ? publicacion.id : "";
  if (catalogos.comprobados[cadena] === version) { return; }
  catalogos.comprobados[cadena] = version;
  cargarCatalogoDePrecios(cadena);
}

/* Comparar necesita los de todos */
function asegurarCatalogos() {
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    asegurarCatalogo(CADENAS_CON_PRECIOS[i]);
  }
}

/* Una vez al día, con la sesión iniciada; si nada ha cambiado, el servidor contesta 304 */
function descargarCatalogosDelDia() {
  const hoy = textoDeFecha(HOY);
  if (!estaSincronizado() || leerGuardado(CLAVE_DIA_DE_CATALOGOS) === hoy) { return; }
  escribirGuardado(CLAVE_DIA_DE_CATALOGOS, hoy);
  asegurarCatalogos();
}

function programarDescargaDeCatalogos() {
  setTimeout(descargarCatalogosDelDia, ESPERA_DE_LA_DESCARGA_DIARIA_MS);
}
