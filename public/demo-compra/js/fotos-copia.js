"use strict";
/* Copia de las fotos propias, que solo están en este móvil: guardarlas en un archivo y recuperarlas */

const FORMATO_FOTOS = "lista-compra-fotos";
/* La app solo crea fotos JPEG pequeñas (ver crearFotoPropia) */
const PATRON_FOTO = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+={0,2}$/;
const BYTES_MAXIMOS_FOTO_COPIADA = 200 * 1024;
const BYTES_MAXIMOS_ARCHIVO_FOTOS = 20 * 1024 * 1024;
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

function ponerArchivoDeFotos(archivo) {
  fotosVista.preparado = archivo;
  porId("fotos-guardar").hidden = archivo === null;
  porId("fotos-preparar").hidden = archivo !== null;
}

function prepararFotos() {
  const fotos = fotosDeProductos(datos.productos);
  const total = Object.keys(fotos).length;
  if (total === 0) {
    notaDeFotos("No hay fotos propias en este móvil.");
    return;
  }
  const contenido = JSON.stringify({ formato: FORMATO_FOTOS, productos: fotos });
  ponerArchivoDeFotos(crearArchivoJson(contenido, FORMATO_FOTOS + "-" + diaParaNombre(Date.now()) + ".json"));
  notaDeFotos("Fotos preparadas: " + total + ". Pulsa «Guardar en Archivos».");
  porId("fotos-guardar").focus();
}

async function guardarFotosPreparadas() {
  notaDeFotos(await guardarArchivo(fotosVista.preparado));
}

function olvidarFotosPreparadas() {
  ponerArchivoDeFotos(null);
  notaDeFotos("");
}

/* ---------- Recuperar ---------- */
function fotoCopiadaValida(foto) {
  return typeof foto === "string" && PATRON_FOTO.test(foto) && bytesDeDataUrl(foto) <= BYTES_MAXIMOS_FOTO_COPIADA;
}

/* Devuelve el objeto { id: foto } del archivo, o null si no es una copia de fotos (sin DOM) */
function leerCopiaDeFotos(texto) {
  try {
    const copia = JSON.parse(texto);
    return copia.formato === FORMATO_FOTOS && esObjeto(copia.productos) ? copia.productos : null;
  } catch (error) {
    return null;
  }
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

/* Las fotos no viajan a la familia: el cambio solo se guarda aquí. Devuelve cuántas se han puesto */
function ponerFotos(elegidas) {
  ocultarAviso();
  confirmarCambios();
  let puestas = 0;
  for (let i = 0; i < elegidas.length; i++) {
    /* Entre tanto la familia puede haber quitado el producto */
    const producto = productoPorId(elegidas[i].id);
    if (producto) {
      producto.imagen = elegidas[i].foto;
      puestas++;
    }
  }
  confirmarCambios(null);
  renderizar();
  return puestas;
}

async function elegirFotosQuePoner(clasificadas) {
  if (clasificadas.cambios.length === 0) { return clasificadas.nuevas; }
  const cambiar = await preguntar("¿Cambiar las fotos que ya tienes?",
    "Productos que ya tienen otra foto en este móvil: " + clasificadas.cambios.length + ".",
    "Cambiarlas", "Dejar las que tengo");
  return cambiar ? clasificadas.nuevas.concat(clasificadas.cambios) : clasificadas.nuevas;
}

function textoResultadoDeFotos(puestas, descartadas) {
  if (ui.sinGuardar) { return "No caben las fotos en este móvil: no se han podido guardar."; }
  const texto = "Fotos recuperadas: " + puestas + ".";
  return descartadas === 0 ? texto : texto + " Sin usar (no valen o su producto ya no está): " + descartadas + ".";
}

async function importarFotos(archivo) {
  if (archivo.size > BYTES_MAXIMOS_ARCHIVO_FOTOS) {
    notaDeFotos("Ese archivo es demasiado grande.");
    return;
  }
  const fotos = leerCopiaDeFotos(await archivo.text());
  if (!fotos) {
    notaDeFotos(AVISO_ARCHIVO_NO_VALE);
    return;
  }
  const clasificadas = clasificarFotos(fotos);
  const puestas = ponerFotos(await elegirFotosQuePoner(clasificadas));
  notaDeFotos(textoResultadoDeFotos(puestas, clasificadas.descartadas));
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
