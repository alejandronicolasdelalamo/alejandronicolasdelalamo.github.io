"use strict";
/* Copia de las fotos propias, que solo están en este móvil: guardarlas en un archivo y recuperarlas */

const FORMATO_FOTOS = "lista-compra-fotos";
/* La app solo crea fotos JPEG pequeñas (ver crearFotoPropia) */
const PATRON_FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const BYTES_MAXIMOS_FOTO_COPIADA = 200 * 1024;
const BYTES_MAXIMOS_ARCHIVO_FOTOS = 20 * 1024 * 1024;
/* Las copias grandes van en varios archivos, con margen bajo el máximo que se puede recuperar */
const LETRAS_MAXIMAS_DE_PARTE = 15 * 1024 * 1024;
/* Comillas, dos puntos y coma de cada foto */
const LETRAS_DE_SEPARACION = 6;
const SECCIONES_DE_LA_COPIA = ["productos", "recetas", "claves"];
const AVISO_ARCHIVO_NO_VALE = "Ese archivo no es una copia de fotos de esta app.";

const fotosVista = { preparado: null };

function notaDeFotos(texto) {
  ponerTexto(porId("fotos-nota"), texto);
}

/* ---------- Guardar ---------- */
/* { id de producto: foto } de lo que tiene foto propia (sin DOM) */
function fotosDeProductos(productos) {
  const fotos = {};
  for (let i = 0; i < productos.length; i++) {
    if (productos[i].imagen) { fotos[productos[i].id] = productos[i].imagen; }
  }
  return fotos;
}

function ponerArchivosDeFotos(archivos) {
  fotosVista.preparado = archivos;
  porId("fotos-guardar").hidden = archivos === null;
  porId("fotos-preparar").hidden = archivos !== null;
}

/* Todas las de este móvil, también las de recetas que ya no están. Las apps anteriores solo miran "productos" */
function fotosDelMovil() {
  const recetas = {};
  const locales = fotosLocales();
  for (let i = 0; i < locales.length; i++) {
    const recetaId = locales[i].objetivo.recetaId;
    if (recetaId) { recetas[recetaId] = locales[i].dataUrl; }
  }
  return { productos: fotosDeProductos(datos.productos), recetas: recetas };
}

/* Lo de este móvil y, si las hay, las de la familia y las que esperan para subir */
function fotosParaCopia() {
  const base = fotosDelMovil();
  return fotosFamilia.abierto ? completarCopiaDeFotos(base, fotosDeLaFamiliaPorClave()) : Promise.resolve(base);
}

/* Solo lo que se perdería al salir. Todo está en el móvil: no se baja nada */
function fotosSinSubirParaCopia() {
  return completarCopiaDeFotos(fotosDelMovil(), fotosPendientesPorClave());
}

function cuantasFotos(fotos) {
  return Object.keys(fotos.productos).length + Object.keys(fotos.recetas).length +
    Object.keys(fotos.claves || {}).length;
}

function seccionesVaciasDeCopia() {
  return { productos: {}, recetas: {} };
}

/* Cada parte es una copia que se puede recuperar por su cuenta; siempre hay al menos una (sin DOM) */
function partirCopiaDeFotos(fotos, maximo) {
  const partes = [seccionesVaciasDeCopia()];
  let letras = 0;
  for (let i = 0; i < SECCIONES_DE_LA_COPIA.length; i++) {
    const seccion = SECCIONES_DE_LA_COPIA[i];
    const ids = Object.keys(fotos[seccion] || {});
    for (let j = 0; j < ids.length; j++) {
      const ocupa = ids[j].length + fotos[seccion][ids[j]].length + LETRAS_DE_SEPARACION;
      if (letras > 0 && letras + ocupa > maximo) {
        partes.push(seccionesVaciasDeCopia());
        letras = 0;
      }
      const parte = partes[partes.length - 1];
      parte[seccion] = parte[seccion] || {};
      parte[seccion][ids[j]] = fotos[seccion][ids[j]];
      letras += ocupa;
    }
  }
  return partes;
}

function crearArchivosDeFotos(fotos) {
  const partes = partirCopiaDeFotos(fotos, LETRAS_MAXIMAS_DE_PARTE);
  const inicio = FORMATO_FOTOS + "-" + diaParaNombre(Date.now());
  const archivos = [];
  for (let i = 0; i < partes.length; i++) {
    const numero = partes.length === 1 ? "" : "-" + (i + 1) + "-de-" + partes.length;
    const contenido = JSON.stringify(Object.assign({ formato: FORMATO_FOTOS }, partes[i]));
    archivos.push(crearArchivoJson(contenido, inicio + numero + ".json"));
  }
  return archivos;
}

/* En un solo toque, desde donde se avisa de que no caben más. El resultado se escribe en "idDeNota" */
async function exportarCopiaDeFotos(idDeNota) {
  const resultado = await guardarArchivos(crearArchivosDeFotos(await fotosParaCopia()));
  porId(idDeNota).textContent = resultado;
  porId(idDeNota).hidden = false;
}

async function prepararFotos() {
  const fotos = await fotosParaCopia();
  const total = cuantasFotos(fotos);
  if (total === 0) {
    notaDeFotos("No hay fotos propias que guardar.");
    return;
  }
  const archivos = crearArchivosDeFotos(fotos);
  ponerArchivosDeFotos(archivos);
  const enPartes = archivos.length === 1 ? "" :
    " Son " + archivos.length + " archivos: para recuperarlas, elige uno cada vez.";
  notaDeFotos("Fotos preparadas: " + total + "." + enPartes + " Pulsa «Guardar en Archivos».");
  porId("fotos-guardar").focus();
}

async function guardarFotosPreparadas() {
  notaDeFotos(await guardarArchivos(fotosVista.preparado));
}

function olvidarFotosPreparadas() {
  ponerArchivosDeFotos(null);
  notaDeFotos("");
}

/* ---------- Recuperar ---------- */
function fotoCopiadaValida(foto) {
  return typeof foto === "string" && PATRON_FOTO.test(foto) && bytesDeDataUrl(foto) <= BYTES_MAXIMOS_FOTO_COPIADA;
}

/* El archivo entero, o null si no es una copia de fotos; las de antes no traen "recetas" (sin DOM) */
function leerCopiaCompletaDeFotos(texto) {
  try {
    const copia = JSON.parse(texto);
    if (copia.formato !== FORMATO_FOTOS || !esObjeto(copia.productos)) { return null; }
    const leida = { productos: copia.productos, recetas: esObjeto(copia.recetas) ? copia.recetas : {} };
    /* Las compartidas que no son de ningún producto ni receta de quien hizo la copia */
    if (esObjeto(copia.claves)) { leida.claves = copia.claves; }
    return leida;
  } catch (error) {
    return null;
  }
}

/* Devuelve el objeto { id: foto } de los productos del archivo, o null (sin DOM) */
function leerCopiaDeFotos(texto) {
  const copia = leerCopiaCompletaDeFotos(texto);
  return copia ? copia.productos : null;
}

/*
 * Reparte lo del archivo: fotos para productos sin foto, las que cambiarían una que ya hay y las
 * que no valen o son de productos que no están (sin DOM)
 */
function clasificarFotos(fotos) {
  const resultado = { nuevas: [], cambios: [], descartadas: 0 };
  const ids = Object.keys(fotos);
  for (let i = 0; i < ids.length; i++) {
    const producto = productoPorId(ids[i]);
    const foto = fotos[ids[i]];
    if (!producto || !fotoCopiadaValida(foto)) {
      resultado.descartadas++;
    } else if (!producto.imagen) {
      resultado.nuevas.push({ id: ids[i], foto: foto });
    } else if (producto.imagen !== foto) {
      resultado.cambios.push({ id: ids[i], foto: foto });
    }
  }
  return resultado;
}

/* Como las de los productos; las de recetas que esta versión no tiene se descartan */
function clasificarFotosDeRecetas(fotos, resultado) {
  const ids = Object.keys(fotos);
  for (let i = 0; i < ids.length; i++) {
    const foto = fotos[ids[i]];
    const actual = fotoPropiaDeReceta(ids[i]);
    if (!recetaPorId(ids[i]) || !fotoCopiadaValida(foto)) {
      resultado.descartadas++;
    } else if (!actual) {
      resultado.nuevas.push({ id: ids[i], foto: foto, deReceta: true });
    } else if (actual !== foto) {
      resultado.cambios.push({ id: ids[i], foto: foto, deReceta: true });
    }
  }
  return resultado;
}

/* Las del archivo que pasen del tope de cada foto se reducen antes de ponerlas */
async function reducirFotos(elegidas) {
  for (let i = 0; i < elegidas.length; i++) {
    if (bytesDeDataUrl(elegidas[i].foto) > BYTES_MAXIMOS_FOTO_PROPIA) {
      elegidas[i].foto = crearFotoPropia(await cargarImagen(elegidas[i].foto));
    }
  }
  return elegidas;
}

/* Al guardar, las que no caben en el móvil se rechazan */
function cuantasSeHanQuedado(aceptadas) {
  let total = 0;
  for (let i = 0; i < aceptadas.length; i++) {
    if (productoPorId(aceptadas[i].id).imagen === aceptadas[i].foto) { total++; }
  }
  return total;
}

function separarFotos(elegidas) {
  const separadas = { deProductos: [], deRecetas: [] };
  for (let i = 0; i < elegidas.length; i++) {
    (elegidas[i].deReceta ? separadas.deRecetas : separadas.deProductos).push(elegidas[i]);
  }
  return separadas;
}

/* Devuelve { puestas, sinSitio } */
function ponerFotosDeRecetas(elegidas) {
  const resultado = { puestas: 0, sinSitio: 0 };
  for (let i = 0; i < elegidas.length; i++) {
    if (ponerFotoDeReceta(elegidas[i].id, elegidas[i].foto)) {
      resultado.puestas++;
    } else {
      resultado.sinSitio++;
    }
  }
  return resultado;
}

/* Las fotos no viajan a la familia: el cambio solo se guarda aquí. Devuelve { puestas, sinSitio } */
function ponerFotos(elegidas) {
  ocultarAviso();
  confirmarCambios();
  const aceptadas = [];
  let sinSitio = 0;
  for (let i = 0; i < elegidas.length; i++) {
    /* Entre tanto la familia puede haber quitado el producto */
    const producto = productoPorId(elegidas[i].id);
    if (!producto) { continue; }
    if (cabeFotoPropia(elegidas[i].foto, producto.imagen)) {
      producto.imagen = elegidas[i].foto;
      aceptadas.push(elegidas[i]);
    } else {
      sinSitio++;
    }
  }
  confirmarCambios(null);
  renderizar();
  const puestas = cuantasSeHanQuedado(aceptadas);
  return { puestas: puestas, sinSitio: sinSitio + aceptadas.length - puestas };
}

async function elegirFotosQuePoner(clasificadas) {
  if (clasificadas.cambios.length === 0) { return clasificadas.nuevas; }
  const cambiar = await preguntar("¿Cambiar las fotos que ya tienes?",
    "Ya tienen otra foto en este móvil: " + clasificadas.cambios.length + ".",
    "Cambiarlas", "Dejar las que tengo");
  return cambiar ? clasificadas.nuevas.concat(clasificadas.cambios) : clasificadas.nuevas;
}

function textoResultadoDeFotos(resultado, descartadas) {
  if (ui.sinGuardar) { return "No caben las fotos en este móvil: no se han podido guardar."; }
  let texto = "Fotos recuperadas: " + resultado.puestas + ".";
  if (resultado.sinSitio > 0) { texto += " Sin sitio: " + resultado.sinSitio + ". " + AVISO_SIN_SITIO_PARA_FOTOS; }
  return descartadas === 0 ? texto : texto + " Sin usar (no valen o ya no está su producto o receta): " + descartadas + ".";
}

/* A qué clave va cada foto del archivo: [{ clave, foto }]; las que no valen se cuentan aparte */
function fotosParaLaFamilia(copia) {
  const resultado = { elegidas: [], descartadas: 0 };
  function elegir(clave, foto) {
    if (clave && fotoCopiadaValida(foto)) {
      resultado.elegidas.push({ clave: clave, foto: foto });
    } else {
      resultado.descartadas++;
    }
  }
  const productos = Object.keys(copia.productos);
  for (let i = 0; i < productos.length; i++) {
    elegir(claveParaPoner({ productoId: productos[i] }), copia.productos[productos[i]]);
  }
  const recetas = Object.keys(copia.recetas);
  for (let i = 0; i < recetas.length; i++) {
    elegir(recetaPorId(recetas[i]) ? "r:" + recetas[i] : null, copia.recetas[recetas[i]]);
  }
  const sueltas = Object.keys(copia.claves || {});
  for (let i = 0; i < sueltas.length; i++) {
    elegir(sueltas[i].split(SEPARADOR_DE_APARTADA)[0], copia.claves[sueltas[i]]);
  }
  return resultado;
}

/* Van a la cola como nuevas; las que chocan con otra quedan para revisar en Ajustes */
async function recuperarEnLaFamilia(copia) {
  const reparto = fotosParaLaFamilia(copia);
  const total = await importarFotosALaFamilia(await reducirFotos(reparto.elegidas));
  const texto = "Fotos recuperadas: " + total + ". Se subirán a la familia.";
  const sinUsar = reparto.descartadas + reparto.elegidas.length - total;
  return sinUsar === 0 ? texto : texto + " Sin usar: " + sinUsar + ".";
}

async function importarFotos(archivo) {
  if (archivo.size > BYTES_MAXIMOS_ARCHIVO_FOTOS) {
    notaDeFotos("Ese archivo es demasiado grande.");
    return;
  }
  const copia = leerCopiaCompletaDeFotos(await archivo.text());
  if (!copia) {
    notaDeFotos(AVISO_ARCHIVO_NO_VALE);
    return;
  }
  if (fotosCompartidas()) {
    notaDeFotos(await recuperarEnLaFamilia(copia));
    return;
  }
  const clasificadas = clasificarFotosDeRecetas(copia.recetas, clasificarFotos(copia.productos));
  const separadas = separarFotos(await reducirFotos(await elegirFotosQuePoner(clasificadas)));
  const resultado = ponerFotos(separadas.deProductos);
  const deRecetas = ponerFotosDeRecetas(separadas.deRecetas);
  resultado.puestas += deRecetas.puestas;
  resultado.sinSitio += deRecetas.sinSitio;
  renderizar();
  notaDeFotos(textoResultadoDeFotos(resultado, clasificadas.descartadas));
}

function elegirArchivoDeFotos() {
  porId("fotos-archivo").click();
}

async function alElegirArchivoDeFotos() {
  const campo = porId("fotos-archivo");
  const archivo = campo.files[0];
  if (!archivo) { return; }
  try {
    await importarFotos(archivo);
  } catch (error) {
    notaDeFotos("No se ha podido leer ese archivo.");
  }
  /* Así se puede volver a elegir el mismo */
  campo.value = "";
}
