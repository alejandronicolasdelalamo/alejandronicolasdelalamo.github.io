"use strict";
/*
 * Funciones de la app que en la demo se hacen de otra manera. Se carga justo antes de arranque.js.
 * Cada función de aquí sustituye a la de la app con el mismo nombre (generar-demo.js comprueba que
 * existe); las propias de la demo acaban en "DeDemo".
 */

const DURACION_AVISO_DE_DEMO = 8000;
const TEXTO_CODIGO_FUERA_DE_DEMO = "No está en los datos de ejemplo; la app real consulta Open Food Facts.";

/* "Restablecer demo" borra solo lo de la demo, también el servidor falso, y vuelve a empezar */
async function restablecerDemo() {
  globalThis.borrarAlmacenDeDemo();
  /* Las fotos y el catálogo van aparte */
  await olvidarFotosDeFamilia();
  await olvidarCatalogos();
  location.reload();
}

/* El interruptor corta la red del servidor falso: la cola y la franja son las de verdad */
function alCambiarCobertura() {
  const sinRed = porId("sin-cobertura").checked;
  globalThis.servidorDemo.ponerSinRed(sinRed);
  if (sinRed) { alPerderRed(); }
  sincronizar();
}

/* ---------- Avisos: sin service worker ni permisos del navegador ---------- */
function motivoSinAvisos() {
  return "";
}

function admiteAvisos() {
  return false;
}

function suscribir() {
  function clavesDeDemo() { return { keys: { p256dh: "demo", auth: "demo" } }; }
  return Promise.resolve({ endpoint: "demo:aviso", toJSON: clavesDeDemo });
}

async function prepararPush() {
  if (!estaSincronizado()) { return; }
  notaDePush("");
  pintarPush();
  try {
    pushVista.clave = await pedirClaveDeAvisos();
    const estado = leerEstadoDeAvisos(await pedirApi("GET", "/api/avisos"));
    pushVista.activo = estado.activo;
    pushVista.preferencias = estado.preferencias;
  } catch (error) {
    atenderFalloDeSesion(error);
    notaDePush(textoDeFallo(error, AVISO_SIN_RUTA));
  }
  pintarPush();
}

async function activarAvisos() {
  notaDePush("");
  try {
    await guardarAvisos(pushVista.preferencias);
    notaDePush("Avisos activados (simulados: salen dentro de la app).");
  } catch (error) {
    atenderFalloDePush(error, "No se han podido activar los avisos.");
  }
  pintarPush();
}

/* El aviso que en el móvil saldría del sistema */
function mostrarAvisoDeDemo(evento) {
  const zona = porId("demo-notificacion");
  if (!zona) { return; }
  zona.replaceChildren(
    crear("p", "demo-rotulo", "Aviso simulado en la demo"),
    crear("strong", "", evento.titulo),
    crear("p", "", evento.cuerpo)
  );
  zona.hidden = false;
  clearTimeout(zona.temporizadorDeDemo);
  function ocultarloDeDemo() { zona.hidden = true; }
  zona.temporizadorDeDemo = setTimeout(ocultarloDeDemo, DURACION_AVISO_DE_DEMO);
}

globalThis.alAvisarEnDemo = mostrarAvisoDeDemo;

/* ---------- Escáner ---------- */
/* Los de siempre y los que "encuentra" el servidor falso */
function mostrarCodigosDeEjemplo() {
  const contenedor = porId("escaner-codigos");
  contenedor.replaceChildren();
  const codigos = CODIGOS_DEMO.concat(globalThis.servidorDemo.codigosDeEjemplo());
  for (let i = 0; i < codigos.length; i++) {
    const producto = productoPorCodigo(codigos[i]);
    const boton = crearBoton("boton boton-borde", "leerCodigo", codigos[i]);
    boton.append(crear("span", "", producto ? producto.nombre : "Código nuevo"), crear("span", "meta", codigos[i]));
    contenedor.appendChild(boton);
  }
}

/* Un código de ejemplo se trata igual que uno leído con la cámara */
function leerCodigo(codigo) {
  procesarCodigo(codigo);
}

function mostrarDesconocido(codigo, motivo) {
  const texto = motivo === "No está en la base de datos." ? TEXTO_CODIGO_FUERA_DE_DEMO : motivo;
  mostrarMensajeEscaner("No lo conozco", texto + " Código " + codigo + ".", [
    crearBoton("boton boton-primario", "fotoDesdeEscaner", codigo, "Hacer una foto"),
    crearBoton("boton boton-borde", "manualDesdeEscaner", codigo, "Escribirlo a mano")
  ]);
}

/* ---------- Supermercados ---------- */
/* La demo pública no lleva marcas ajenas: todos salen con la insignia propia */
function logoDeTienda() {
  return null;
}

/* ---------- Siri ---------- */
/* La dirección de la demo no atiende a nadie: se enseña una de muestra */
function abrirSiri() {
  ocultarAviso();
  ponerTokenDeSiri("");
  ponerTexto(porId("siri-nota"), "");
  porId("siri-direccion").value = "tu-servidor/api/siri";
  porId("siri").showModal();
}
