"use strict";
/* Códigos de barras: validación, detector, cámara y modo "gastar". En la demostración la cámara es simulada */

/* Librería de terceros (ver su LEEME). Solo se pide al abrir el escáner y si el navegador no sabe leer */
const CARPETA_LECTOR = "vendor/barcode/";
const RUTA_LIBRERIA = CARPETA_LECTOR + "ponyfill.js";
const FORMATOS_CODIGO = ["ean_13", "ean_8", "upc_a", "upc_e"];
const FORMATO_UPC_E = "upc_e";
const LARGO_UPC_E = 8;
/* EAN-8, UPC-A y EAN-13 */
const LARGO_UPC = 12;
const LARGOS_CODIGO = [8, LARGO_UPC, 13];
const PAUSA_LECTURA = 300;
const MODO_ANADIR = "anadir";
const MODO_GASTAR = "gastar";
const PEDIR_NUMERO = "Prueba con Foto, o toca A mano y escribe el número.";
const FORMA_CAMARA = "camara";
const FORMA_FOTO = "foto";
const FORMA_MANO = "mano";
const FORMAS_ESCANER = [FORMA_CAMARA, FORMA_FOTO, FORMA_MANO];
/* En una foto el código puede salir pequeño: se prueba entera y ampliando el centro */
const AMPLIACIONES_FOTO = [1, 1.5, 2, 3];
const LADO_MAXIMO_FOTO = 2000;
const NIVELES_ZOOM = [1, 2, 3];
/* De cerca el móvil no enfoca: con 2× se puede leer desde más lejos */
const ZOOM_INICIAL = 2;
/* Con más resolución, las barras se distinguen aunque se amplíe */
const VIDEO_PEDIDO = { facingMode: { ideal: "environment" }, width: { ideal: 1920 }, height: { ideal: 1080 } };

/* "turno" cambia cada vez que se para: lo que llegue de un turno anterior se descarta */
/* "zoom" es el elegido (se recuerda mientras la app siga abierta); "recorte", la parte que hay que ampliar a mano */
const camara = { flujo: null, temporizador: 0, turno: 0, encendiendo: false, zoom: ZOOM_INICIAL, recorte: 1, lienzo: null };
/* La carga de la librería se reparte entre todas las aperturas; si falla, se vuelve a intentar */
const lector = { carga: null };

/* ---------- Validación (sin DOM) ---------- */
/* El último dígito comprueba los demás: contando desde él, pesan 3 y 1 alternos */
function digitoDeControl(sinControl) {
  let suma = 0;
  for (let i = 0; i < sinControl.length; i++) {
    const peso = (sinControl.length - i) % 2 === 1 ? 3 : 1;
    suma += Number(sinControl[i]) * peso;
  }
  return (10 - suma % 10) % 10;
}

function esCodigoValido(codigo) {
  if (typeof codigo !== "string" || !/^\d+$/.test(codigo) || !LARGOS_CODIGO.includes(codigo.length)) { return false; }
  return digitoDeControl(codigo.slice(0, -1)) === Number(codigo.slice(-1));
}

/* Un UPC-A es un EAN-13 con un cero delante, que es como lo entiende el servidor */
function codigoNormalizado(codigo) {
  return codigo.length === LARGO_UPC ? "0" + codigo : codigo;
}

/* Un UPC-E es un UPC-A sin ceros: el sexto dígito dice dónde van. Su control es el del UPC-A */
function upcAdesdeUpcE(codigo) {
  const cifras = codigo.slice(1, 7);
  const ultima = Number(cifras[5]);
  let cuerpo;
  if (ultima <= 2) {
    cuerpo = cifras.slice(0, 2) + cifras[5] + "0000" + cifras.slice(2, 5);
  } else if (ultima === 3) {
    cuerpo = cifras.slice(0, 3) + "00000" + cifras.slice(3, 5);
  } else if (ultima === 4) {
    cuerpo = cifras.slice(0, 4) + "00000" + cifras[4];
  } else {
    cuerpo = cifras.slice(0, 5) + "0000" + cifras[5];
  }
  return codigo[0] + cuerpo + codigo[7];
}

/* ---------- Detector ---------- */
function cargarGuion(ruta) {
  function cargar(resolver, rechazar) {
    const guion = document.createElement("script");
    function fallar() {
      guion.remove();
      rechazar(new Error("No se ha podido cargar " + ruta));
    }
    guion.src = ruta;
    guion.onload = resolver;
    guion.onerror = fallar;
    document.head.appendChild(guion);
  }
  return new Promise(cargar);
}

/* Sin esto la librería pediría su .wasm a un CDN */
function rutaDelLector(archivo) {
  return CARPETA_LECTOR + archivo;
}

/* El .wasm se carga ya, para saber antes de pedir la cámara si se va a poder leer */
async function cargarLibreria() {
  if (!globalThis.BarcodeDetectionAPI) { await cargarGuion(RUTA_LIBRERIA); }
  const libreria = globalThis.BarcodeDetectionAPI;
  try {
    await libreria.prepareZXingModule({ overrides: { locateFile: rutaDelLector }, fireImmediately: true });
  } catch (error) {
    libreria.purgeZXingModule();
    throw error;
  }
  return libreria.BarcodeDetector;
}

async function detectorDeLaLibreria() {
  if (!lector.carga) { lector.carga = cargarLibreria(); }
  try {
    return await lector.carga;
  } catch (error) {
    lector.carga = null;
    throw error;
  }
}

/* El del navegador solo vale si lee todos los formatos; si no, null */
async function detectorNativo() {
  const Nativo = globalThis.BarcodeDetector;
  if (!Nativo) { return null; }
  try {
    const admitidos = await Nativo.getSupportedFormats();
    for (let i = 0; i < FORMATOS_CODIGO.length; i++) {
      if (!admitidos.includes(FORMATOS_CODIGO[i])) { return null; }
    }
    return Nativo;
  } catch (error) {
    return null;
  }
}

/* El nativo si sirve; si no, el de la librería; si tampoco se puede, null y se escribe el número */
async function crearDetector() {
  try {
    const Detector = await detectorNativo() || await detectorDeLaLibreria();
    return new Detector({ formats: FORMATOS_CODIGO });
  } catch (error) {
    return null;
  }
}

/* ---------- Zoom y enfoque ---------- */
function pistaDeVideo() {
  return camara.flujo ? camara.flujo.getVideoTracks()[0] || null : null;
}

function capacidadesDe(pista) {
  return pista && pista.getCapabilities ? pista.getCapabilities() : {};
}

/* Solo se pide si la cámara dice que sabe; si falla, se queda como estaba */
async function ajustarCamara(pista, ajuste) {
  try {
    await pista.applyConstraints({ advanced: [ajuste] });
    return true;
  } catch (error) {
    return false;
  }
}

async function enfocarSeguido(pista) {
  const modos = capacidadesDe(pista).focusMode;
  if (modos && modos.includes("continuous")) { await ajustarCamara(pista, { focusMode: "continuous" }); }
}

/* La parte central del fotograma que queda al ampliar "factor" veces */
function zonaCentral(ancho, alto, factor) {
  const anchoZona = Math.round(ancho / factor);
  const altoZona = Math.round(alto / factor);
  return { x: Math.round((ancho - anchoZona) / 2), y: Math.round((alto - altoZona) / 2), ancho: anchoZona, alto: altoZona };
}

function marcarZoom() {
  const botones = porId("escaner-zoom").querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(Number(botones[i].dataset.valor) === camara.zoom));
  }
}

function ampliarImagen(factor) {
  camara.recorte = factor;
  porId("escaner-video").style.transform = factor === 1 ? "" : "scale(" + factor + ")";
}

/* Primero el zoom de la propia cámara; si no llega o no lo tiene, se amplía la imagen */
async function aplicarZoom() {
  const turno = camara.turno;
  const pista = pistaDeVideo();
  const margen = capacidadesDe(pista).zoom;
  const deCamara = Boolean(margen) && camara.zoom >= margen.min && camara.zoom <= margen.max &&
    await ajustarCamara(pista, { zoom: camara.zoom });
  if (turno !== camara.turno) { return; }
  ampliarImagen(deCamara ? 1 : camara.zoom);
}

async function ponerZoom(valor) {
  const nivel = Number(valor);
  if (!NIVELES_ZOOM.includes(nivel)) { return; }
  camara.zoom = nivel;
  marcarZoom();
  await aplicarZoom();
}

/* Lo que se le da a leer al detector: el vídeo entero o solo la parte ampliada que se ve */
function imagenParaLeer() {
  const video = porId("escaner-video");
  if (camara.recorte === 1 || !video.videoWidth) { return video; }
  const zona = zonaCentral(video.videoWidth, video.videoHeight, camara.recorte);
  if (!camara.lienzo) { camara.lienzo = document.createElement("canvas"); }
  camara.lienzo.width = zona.ancho;
  camara.lienzo.height = zona.alto;
  camara.lienzo.getContext("2d").drawImage(video, zona.x, zona.y, zona.ancho, zona.alto, 0, 0, zona.ancho, zona.alto);
  return camara.lienzo;
}

/* ---------- Cámara ---------- */
function pararPistas(flujo) {
  const pistas = flujo.getTracks();
  for (let i = 0; i < pistas.length; i++) {
    pistas[i].stop();
  }
}

function pararCamara() {
  camara.turno++;
  camara.encendiendo = false;
  clearTimeout(camara.temporizador);
  if (camara.flujo) { pararPistas(camara.flujo); }
  camara.flujo = null;
  porId("escaner-video").srcObject = null;
  ampliarImagen(1);
  porId("escaner-zona-video").hidden = true;
}

function ponerNotaEscaner(texto) {
  ponerTexto(porId("escaner-nota"), texto);
}

function hayCamara() {
  return Boolean(navigator.mediaDevices && navigator.mediaDevices.getUserMedia);
}

function mensajeDeFalloDeCamara(error) {
  const motivo = error && error.name === "NotAllowedError"
    ? "No hay permiso para usar la cámara. Puedes darlo en los ajustes del móvil o del navegador."
    : "No se puede usar la cámara.";
  return motivo + " " + PEDIR_NUMERO;
}

async function encenderCamara() {
  pararCamara();
  const turno = camara.turno;
  if (!hayCamara()) {
    ponerNotaEscaner("No se puede usar la cámara. " + PEDIR_NUMERO);
    return;
  }
  camara.encendiendo = true;
  ponerNotaEscaner("Preparando el lector…");
  const detector = await crearDetector();
  if (turno !== camara.turno) { return; }
  if (!detector) {
    camara.encendiendo = false;
    ponerNotaEscaner("No se ha podido cargar el lector (la primera vez hace falta conexión). " + PEDIR_NUMERO);
    return;
  }
  await verConLaCamara(detector, turno);
}

async function verConLaCamara(detector, turno) {
  try {
    ponerNotaEscaner("Abriendo la cámara…");
    const flujo = await navigator.mediaDevices.getUserMedia({ video: VIDEO_PEDIDO, audio: false });
    if (turno !== camara.turno) {
      pararPistas(flujo);
      return;
    }
    camara.flujo = flujo;
    camara.encendiendo = false;
    porId("escaner-video").srcObject = flujo;
    porId("escaner-zona-video").hidden = false;
    await porId("escaner-video").play();
    if (turno !== camara.turno) { return; }
    marcarZoom();
    await enfocarSeguido(pistaDeVideo());
    await aplicarZoom();
    if (turno !== camara.turno) { return; }
    ponerNotaEscaner("Aleja el móvil un palmo y enfoca las barras. Prueba 1×, 2× o 3×.");
    programarLectura(detector, turno);
  } catch (error) {
    if (turno !== camara.turno) { return; }
    pararCamara();
    ponerNotaEscaner(mensajeDeFalloDeCamara(error));
  }
}

function programarLectura(detector, turno) {
  function leer() { leerFotograma(detector, turno); }
  camara.temporizador = setTimeout(leer, PAUSA_LECTURA);
}

/* El número de una lectura, con los UPC-E alargados para poder comprobar su control */
function codigoDeLectura(deteccion) {
  const leido = deteccion.rawValue;
  return deteccion.format === FORMATO_UPC_E && leido.length === LARGO_UPC_E ? upcAdesdeUpcE(leido) : leido;
}

function primerCodigoValido(detectados) {
  for (let i = 0; i < detectados.length; i++) {
    const codigo = codigoDeLectura(detectados[i]);
    if (esCodigoValido(codigo)) { return codigo; }
  }
  return null;
}

async function leerFotograma(detector, turno) {
  let codigo = null;
  try {
    codigo = primerCodigoValido(await detector.detect(imagenParaLeer()));
  } catch (error) {
    /* Un fotograma que no se puede leer no detiene la cámara */
  }
  if (turno !== camara.turno) { return; }
  if (codigo) {
    procesarCodigo(codigo);
  } else {
    programarLectura(detector, turno);
  }
}

/* ---------- Diálogo ---------- */
function abrirEscanerEnModo(modo) {
  ocultarAviso();
  ui.escaner = { modo: modo, destino: pestanaDeDestino() };
  porId("escaner-titulo").textContent = modo === MODO_GASTAR ? "Gastar con código" : "Escanear código";
  porId("escaner").showModal();
  mostrarCamara();
}

function abrirEscaner() {
  abrirEscanerEnModo(MODO_ANADIR);
}

function abrirEscanerGastar() {
  abrirEscanerEnModo(MODO_GASTAR);
}

function mostrarCodigosDeEjemplo() {
  const contenedor = porId("escaner-codigos");
  contenedor.replaceChildren();
  for (let i = 0; i < CODIGOS_DEMO.length; i++) {
    const producto = productoPorCodigo(CODIGOS_DEMO[i]);
    const boton = crearBoton("boton boton-borde", "leerCodigo", CODIGOS_DEMO[i]);
    boton.append(crear("span", "", producto ? producto.nombre : "Código desconocido"), crear("span", "meta", CODIGOS_DEMO[i]));
    contenedor.appendChild(boton);
  }
}

function marcarForma(forma) {
  const botones = porId("escaner-formas").querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === forma));
  }
}

/* Solo se ve lo de la forma elegida y la cámara solo se enciende en la suya */
function elegirFormaEscaner(forma) {
  if (!FORMAS_ESCANER.includes(forma)) { return; }
  pararCamara();
  ui.escaner.forma = forma;
  marcarForma(forma);
  porId("escaner-camara").hidden = !(forma === FORMA_CAMARA && esDemo());
  porId("escaner-zona-foto").hidden = forma !== FORMA_FOTO;
  porId("escaner-formulario").hidden = forma !== FORMA_MANO;
  ponerNotaEscaner("");
  if (forma === FORMA_MANO) {
    porId("escaner-numero").focus();
  } else if (forma === FORMA_CAMARA && esDemo()) {
    mostrarCodigosDeEjemplo();
  } else if (forma === FORMA_CAMARA) {
    encenderCamara();
  }
}

/* También lo usa "Escanear otro", que vuelve a la forma que se estaba usando */
function mostrarCamara() {
  porId("escaner-resultado").hidden = true;
  porId("escaner-lectura").hidden = false;
  porId("escaner-numero").value = "";
  marcarError(porId("escaner-numero"), "escaner-error", false);
  elegirFormaEscaner(ui.escaner.forma || FORMA_CAMARA);
}

/* ---------- Foto de un código ---------- */
function elegirFotoDeCodigo() {
  porId("escaner-archivo").click();
}

/* El centro de la foto, ampliado "factor" veces y sin pasar del tamaño máximo */
function recorteDeFoto(foto, factor) {
  const zona = zonaCentral(foto.width, foto.height, factor);
  const escala = Math.min(1, LADO_MAXIMO_FOTO / Math.max(zona.ancho, zona.alto));
  const lienzo = document.createElement("canvas");
  lienzo.width = Math.round(zona.ancho * escala);
  lienzo.height = Math.round(zona.alto * escala);
  lienzo.getContext("2d").drawImage(foto, zona.x, zona.y, zona.ancho, zona.alto, 0, 0, lienzo.width, lienzo.height);
  return lienzo;
}

async function codigoDeFoto(detector, foto) {
  for (let i = 0; i < AMPLIACIONES_FOTO.length; i++) {
    const codigo = primerCodigoValido(await detector.detect(recorteDeFoto(foto, AMPLIACIONES_FOTO[i])));
    if (codigo) { return codigo; }
  }
  return null;
}

async function leerFotoDeCodigo(archivo) {
  /* Cambiar de turno descarta cualquier lectura anterior */
  pararCamara();
  const turno = camara.turno;
  ponerNotaEscaner("Leyendo la foto…");
  const detector = await crearDetector();
  if (turno !== camara.turno) { return; }
  if (!detector) {
    ponerNotaEscaner("No se ha podido cargar el lector (la primera vez hace falta conexión). Toca A mano y escribe el número.");
    return;
  }
  let codigo = null;
  try {
    const foto = await createImageBitmap(archivo);
    try {
      codigo = await codigoDeFoto(detector, foto);
    } finally {
      foto.close();
    }
  } catch (error) {
    if (turno === camara.turno) { ponerNotaEscaner("No se ha podido abrir esa foto. Prueba con otra."); }
    return;
  }
  if (turno !== camara.turno) { return; }
  if (codigo) {
    procesarCodigo(codigo);
  } else {
    ponerNotaEscaner("No veo ningún código en esa foto. Hazla de frente, con buena luz y con las barras enteras, o toca A mano.");
  }
}

function alElegirFotoDeCodigo(evento) {
  const archivo = evento.target.files[0];
  /* Así se puede volver a elegir la misma foto */
  evento.target.value = "";
  if (archivo) { leerFotoDeCodigo(archivo); }
}

function pintarResultadoEscaner(piezas) {
  const resultado = porId("escaner-resultado");
  resultado.replaceChildren(...piezas);
  porId("escaner-lectura").hidden = true;
  resultado.hidden = false;
  const boton = resultado.querySelector("button");
  if (boton) { boton.focus(); }
}

function crearBotonOtro() {
  return crearBoton("boton boton-borde", "mostrarCamara", undefined, "Escanear otro");
}

function mostrarMensajeEscaner(titulo, texto, botones) {
  const zona = crear("div", "botonera");
  zona.append(...botones, crearBotonOtro());
  pintarResultadoEscaner([crear("h3", "", titulo), crear("p", "meta", texto), zona]);
}

function mostrarDesconocido(codigo, motivo) {
  mostrarMensajeEscaner("No lo conozco", motivo + " Código " + codigo + ".", [
    crearBoton("boton boton-primario", "fotoDesdeEscaner", codigo, "Hacer una foto"),
    crearBoton("boton boton-borde", "manualDesdeEscaner", codigo, "Escribirlo a mano")
  ]);
}

function fotoDesdeEscaner(codigo) {
  cerrarHoja("escaner");
  pedirFotoDeProducto(ui.escaner.destino, codigo);
}

function manualDesdeEscaner(codigo) {
  cerrarHoja("escaner");
  abrirConfirmar(propuestaVacia(codigo), ui.escaner.destino);
}

function confirmarDesdeEscaner(propuesta) {
  cerrarHoja("escaner");
  abrirConfirmar(propuesta, ui.escaner.destino);
}

async function buscarCodigoFuera(codigo) {
  if (!estaSincronizado()) {
    mostrarDesconocido(codigo, "No está en vuestros productos.");
    return;
  }
  pintarResultadoEscaner([crear("p", "meta", "Buscando el código…")]);
  const turno = camara.turno;
  try {
    const propuesta = await consultarEan(codigo);
    /* Se ha cerrado o se está escaneando otro */
    if (turno !== camara.turno) { return; }
    if (propuesta) {
      confirmarDesdeEscaner(propuesta);
    } else {
      mostrarDesconocido(codigo, "No está en la base de datos.");
    }
  } catch (error) {
    if (turno === camara.turno) { mostrarDesconocido(codigo, error.message); }
  }
}

/* Si lo conocido no tiene foto, se mira si Open Food Facts tiene la de ese código */
async function conocidoDesdeEscaner(producto, codigo) {
  const propuesta = propuestaDeProducto(producto, codigo);
  if (!tieneFoto(producto) && estaSincronizado()) {
    pintarResultadoEscaner([crear("p", "meta", "Buscando la foto…")]);
    const turno = camara.turno;
    propuesta.fotoFuente = await fotoFuenteDeCodigo(codigo);
    /* Se ha cerrado o se está escaneando otro */
    if (turno !== camara.turno) { return; }
  }
  confirmarDesdeEscaner(propuesta);
}

function procesarCodigo(leido) {
  pararCamara();
  const codigo = codigoNormalizado(leido);
  const producto = productoPorCodigo(codigo);
  if (ui.escaner.modo === MODO_GASTAR) {
    gastarConCodigo(codigo, producto);
  } else if (producto) {
    conocidoDesdeEscaner(producto, codigo);
  } else {
    buscarCodigoFuera(codigo);
  }
}

function enviarNumero(evento) {
  evento.preventDefault();
  const codigo = porId("escaner-numero").value.replace(/\s/g, "");
  const valido = esCodigoValido(codigo) || productoPorCodigo(codigo) !== null;
  marcarError(porId("escaner-numero"), "escaner-error", !valido);
  if (valido) { procesarCodigo(codigo); }
}

/* ---------- Gastar ---------- */
/* Por qué no se puede gastar, o null si se puede */
function motivoParaNoGastar(producto) {
  if (!producto) { return "No conozco ese código."; }
  const existencia = existenciaDe(producto.id);
  if (!existencia) { return producto.nombre + " no está en Casa."; }
  return estadoDe(existencia) === "acabado" ? "Ya no queda " + minusculaInicial(producto.nombre) + "." : null;
}

/* Lo que no se cuenta baja un escalón: de "Hay" a "Queda poco" y de ahí a "Se acabó" */
function gastarUno(productoId) {
  const existencia = existenciaDe(productoId);
  if (cuentaDe(existencia)) {
    quedaUnoMenos(productoId);
    return;
  }
  if (existencia.estado === "poco") {
    marcarEstado(productoId + ":acabado");
    return;
  }
  const copia = iniciarCambio();
  ponerEstado(existencia, "poco");
  terminarCambio();
  mostrarAviso("Queda poco", [productoPorId(productoId).nombre], copia);
}

function gastarConCodigo(codigo, producto) {
  const motivo = motivoParaNoGastar(producto);
  if (motivo) {
    mostrarMensajeEscaner("No se ha gastado nada", motivo + " Código " + codigo + ".", []);
    return;
  }
  /* El aviso con Deshacer se ve al cerrar */
  cerrarHoja("escaner");
  gastarUno(producto.id);
}

/* ---------- Códigos de ejemplo (demostración) ---------- */
function leerCodigo(codigo) {
  const producto = productoPorCodigo(codigo);
  if (ui.escaner.modo === MODO_GASTAR) {
    gastarConCodigo(codigo, producto);
    return;
  }
  if (!producto) {
    cerrarHoja("escaner");
    abrirNuevo(codigo);
    return;
  }
  const pedido = pedidoDe(producto);
  const botones = crear("div", "botonera");
  botones.append(
    crearBoton("boton boton-primario", "confirmarCodigo", codigo, "Añadir a la lista"),
    crearBotonPrecioEscaneado("boton boton-borde", producto.id, codigo),
    crearBotonOtro()
  );
  pintarResultadoEscaner([
    crearMiniatura(producto.seccion, fotoDe(producto)),
    crear("h3", "", "Encontrado: " + producto.nombre),
    crear("p", "meta", textoCantidad(pedido) + " · " + pedido.tienda),
    crear("p", "meta", pendienteDeProducto(producto.id) ? "Ya está en la lista: se sumará la cantidad." : "Código " + codigo),
    botones
  ]);
}

function confirmarCodigo(codigo) {
  cerrarHoja("escaner");
  const producto = productoPorCodigo(codigo);
  if (!producto) {
    avisarDeQueYaNoEsta();
    return;
  }
  anadirVarios("Añadido a la lista", [pedidoDe(producto)]);
}

/* La cámara no se queda encendida si la app pasa a segundo plano */
function alOcultarConEscaner() {
  if (document.visibilityState !== "visible" && (camara.flujo || camara.encendiendo)) {
    pararCamara();
    ponerNotaEscaner("La cámara se ha parado. Toca Cámara para volver a encenderla.");
  }
}
