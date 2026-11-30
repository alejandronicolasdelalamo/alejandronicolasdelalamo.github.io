"use strict";
/* Fotos: reducirlas, pedir permiso para enviarlas y leerlas con la IA del servidor */

const LADO_TIQUE = 1600;
const LADO_PRODUCTO = 768;
/* En base64 son unos 590 KB: cabe en los 600 KB que admite el servidor */
const BYTES_MAXIMOS_TIQUE = 440 * 1024;
const BYTES_MAXIMOS_PRODUCTO = 280 * 1024;
const CALIDADES_ENVIO = [0.75, 0.65, 0.55];
/* Si ni con la calidad baja cabe, se encoge el lado */
const FACTOR_ENCOGER = 0.875;
const LADO_MINIMO = 320;
/* Las fotos propias van al almacén del móvil, que es pequeño: cada una y todas juntas tienen tope */
const CALIDADES_FOTO_PROPIA = [0.78, 0.68, 0.58];
/* A este tamaño se hacen las nuevas; las de una copia solo se reducen si pasan del máximo */
const BYTES_OBJETIVO_FOTO_PROPIA = 18 * 1024;
const BYTES_MAXIMOS_FOTO_PROPIA = 60 * 1024;
const LADO_MINIMO_FOTO_PROPIA = 220;
const LETRAS_MAXIMAS_DE_FOTOS = 1536 * 1024;
const AVISO_SIN_SITIO_PARA_FOTOS = "No caben más fotos propias en este móvil. Guarda una copia y, para poner otra, " +
  "quita alguna desde su ficha.";
const ESPERA_MAXIMA_LECTURA = 60000;
const CLAVE_CONSENTIMIENTO = "listaCompra.consentimientoFoto";
const AVISO_SIN_LECTURA = "La lectura con foto necesita la app publicada y conectada con la familia.";

/* La lectura en curso y quien espera la respuesta sobre el permiso */
const lectura = { actual: null, responderPermiso: null };

/* ---------- Datos de fuera: la IA y Open Food Facts no son fiables ---------- */
function textoSeguro(valor, maximo) {
  if (typeof valor !== "string") { return ""; }
  return valor.replace(/[\u0000-\u001f\u007f\s]+/g, " ").trim().slice(0, maximo).trim();
}

/* Un número positivo y razonable, o null */
function numeroSeguro(valor, maximo) {
  return Number.isFinite(valor) && valor > 0 && valor <= maximo ? redondear(valor) : null;
}

function conMayuscula(texto) {
  return texto.charAt(0).toUpperCase() + texto.slice(1);
}

/* ---------- Reducir ---------- */
/* Tamaño en bytes de lo que lleva dentro una dirección data: en base64 */
function bytesDeDataUrl(direccion) {
  return Math.floor((direccion.length - direccion.indexOf(",") - 1) * 3 / 4);
}

/* Al volver a dibujarla se pierden los metadatos (EXIF, ubicación) */
function dibujarReducida(imagen, ladoMaximo, calidad) {
  const escala = Math.min(1, ladoMaximo / Math.max(imagen.naturalWidth, imagen.naturalHeight));
  const lienzo = crear("canvas");
  lienzo.width = Math.max(1, Math.round(imagen.naturalWidth * escala));
  lienzo.height = Math.max(1, Math.round(imagen.naturalHeight * escala));
  lienzo.getContext("2d").drawImage(imagen, 0, 0, lienzo.width, lienzo.height);
  return lienzo.toDataURL("image/jpeg", calidad);
}

/* Baja la calidad y, si no basta, el lado, hasta no pasar de "bytesMaximos" */
function comprimir(imagen, ladoMaximo, bytesMaximos, calidades, ladoMinimo) {
  let lado = ladoMaximo;
  let resultado = "";
  while (lado >= ladoMinimo) {
    for (let i = 0; i < calidades.length; i++) {
      resultado = dibujarReducida(imagen, lado, calidades[i]);
      if (bytesDeDataUrl(resultado) <= bytesMaximos) { return resultado; }
    }
    lado = Math.round(lado * FACTOR_ENCOGER);
  }
  return resultado;
}

function comprimirParaEnviar(imagen, ladoMaximo, bytesMaximos) {
  return comprimir(imagen, ladoMaximo, bytesMaximos, CALIDADES_ENVIO, LADO_MINIMO);
}

/* La foto pequeña que se queda en este móvil */
function crearFotoPropia(imagen) {
  return comprimir(imagen, LADO_FOTO, BYTES_OBJETIVO_FOTO_PROPIA, CALIDADES_FOTO_PROPIA, LADO_MINIMO_FOTO_PROPIA);
}

/* Si cabe en el tope de todas, contando que sustituye a "anterior". Una que no ocupa más siempre cabe (sin DOM) */
function cabeFotoPropia(foto, anterior) {
  const ocupaba = anterior ? anterior.length : 0;
  if (foto.length <= ocupaba) { return true; }
  let total = foto.length - ocupaba + letrasDeFotosDeRecetas();
  for (let i = 0; i < datos.productos.length; i++) {
    total += datos.productos[i].imagen ? datos.productos[i].imagen.length : 0;
  }
  return total <= LETRAS_MAXIMAS_DE_FOTOS;
}

function abrirImagen(archivo) {
  return cargarImagen(URL.createObjectURL(archivo));
}

/* "direccion" puede ser la de un archivo (blob:) o una data: */
function cargarImagen(direccion) {
  function leer(resolver, rechazar) {
    const imagen = new Image();
    function alCargar() {
      URL.revokeObjectURL(imagen.src);
      resolver(imagen);
    }
    function alFallar() {
      URL.revokeObjectURL(imagen.src);
      rechazar(new Error("No se ha podido leer esa foto."));
    }
    imagen.onload = alCargar;
    imagen.onerror = alFallar;
    imagen.src = direccion;
  }
  return new Promise(leer);
}

/* ---------- Permiso ---------- */
/* Antes del primer envío hay que aceptar; el sí se recuerda */
function pedirConsentimiento() {
  if (leerGuardado(CLAVE_CONSENTIMIENTO) !== null) { return Promise.resolve(true); }
  function esperar(resolver) {
    lectura.responderPermiso = resolver;
    porId("consentimiento").returnValue = "";
    porId("consentimiento").showModal();
  }
  return new Promise(esperar);
}

function aceptarEnvioDeFotos() {
  porId("consentimiento").close("si");
}

function alCerrarConsentimiento() {
  const acepta = porId("consentimiento").returnValue === "si";
  if (acepta) { escribirGuardado(CLAVE_CONSENTIMIENTO, "1"); }
  if (lectura.responderPermiso) { lectura.responderPermiso(acepta); }
  lectura.responderPermiso = null;
}

/* ---------- Lectura con IA ---------- */
/* Sin sesión no hay servidor al que preguntar */
function puedeLeerFotos() {
  return estaSincronizado();
}

function terminarLectura() {
  clearTimeout(lectura.actual.temporizador);
  lectura.actual = null;
  if (porId("leyendo").open) { porId("leyendo").close(); }
}

function cancelarLectura() {
  if (!lectura.actual) { return; }
  lectura.actual.control.abort();
  terminarLectura();
}

/* Envía la foto ya reducida. Devuelve la respuesta, o null si se cancela */
async function pedirLectura(ruta, foto, titulo) {
  cancelarLectura();
  const control = new AbortController();
  function agotar() { control.abort(); }
  const mia = { control: control, temporizador: setTimeout(agotar, ESPERA_MAXIMA_LECTURA) };
  lectura.actual = mia;
  porId("leyendo-titulo").textContent = titulo;
  porId("leyendo").showModal();
  try {
    const respuesta = await pedirApi("POST", ruta, { imagen: foto }, control.signal);
    return lectura.actual === mia ? respuesta : null;
  } catch (error) {
    if (lectura.actual !== mia) { return null; }
    /* La sesión ya no vale: lo atiende la sincronización */
    if (error.estado === 401) { sincronizar(); }
    throw error;
  } finally {
    if (lectura.actual === mia) { terminarLectura(); }
  }
}
