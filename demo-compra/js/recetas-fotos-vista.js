"use strict";
/* Las fotos de las recetas en pantalla: el hueco de las tarjetas y la ficha, y sus créditos */

/* Las que son del mismo plato no llevan marca */
const MARCAS_DE_FOTO = { parecida: "Imagen orientativa", IA: "Imagen creada con IA" };
const MODELO_DE_IMAGENES = "modelo FLUX.1 schnell, Cloudflare Workers AI";
const PATRON_DE_EXTENSION = /\.\w+$/;

const FOTO_PROPIA = "propia";

function fotoDelRecetario(receta) {
  return Object.hasOwn(FOTOS_DE_RECETA, receta.id) ? FOTOS_DE_RECETA[receta.id] : null;
}

/* La de la familia en este móvil manda: va sin marca y sin crédito */
function fotoDeReceta(receta) {
  const propia = urlCompartidaDe({ recetaId: receta.id }) || fotoPropiaDeReceta(receta.id);
  return propia ? { archivo: propia, tipo: FOTO_PROPIA } : fotoDelRecetario(receta);
}

/* El dibujo de su categoría, suave. Va oculto al lector: el nombre ya está al lado */
function crearBloqueSinFoto(receta) {
  const bloque = crear("span", "receta-sin-foto");
  bloque.setAttribute("aria-hidden", "true");
  bloque.appendChild(crearDibujoCon(DIBUJOS_DE_CATEGORIA[categoriaDeReceta(receta)]));
  return bloque;
}

/*
 * El hueco mide siempre lo mismo: con foto, sin ella y mientras llega. Sin foto, o si no carga, va el
 * dibujo. Todo son "span" porque las tarjetas lo meten dentro de un botón.
 * "perezosa": no se pide hasta que está cerca de verse.
 */
function crearImagenDeReceta(receta, perezosa) {
  const caja = crear("span", "receta-imagen");
  const foto = fotoDeReceta(receta);
  if (!foto) {
    caja.appendChild(crearBloqueSinFoto(receta));
    return caja;
  }
  const marca = Object.hasOwn(MARCAS_DE_FOTO, foto.tipo) ? crear("span", "receta-marca", MARCAS_DE_FOTO[foto.tipo]) : null;
  /* La marca habla de la foto: sin ella sobra */
  function crearReserva() {
    if (marca) { marca.remove(); }
    return crearBloqueSinFoto(receta);
  }
  const imagen = crearFoto(foto.archivo, "receta-foto", crearReserva);
  if (perezosa) { imagen.loading = "lazy"; }
  imagen.decoding = "async";
  caja.appendChild(imagen);
  if (marca) { caja.appendChild(marca); }
  return caja;
}

/* ---------- La foto propia ---------- */
function crearBotonesDeFotoDeReceta(receta) {
  if (fotosCompartidas()) { return crearBloqueDeFoto({ recetaId: receta.id }); }
  const hayPropia = fotoPropiaDeReceta(receta.id) !== null;
  const zona = crear("div", "receta-foto-propia");
  const poner = crearBoton("boton boton-borde", "elegirFotoDeReceta", undefined,
    hayPropia ? "Cambiar foto" : "Poner foto");
  poner.dataset.foco = "elegirFotoDeReceta";
  zona.appendChild(poner);
  if (hayPropia) {
    const quitar = crearBoton("boton boton-borde", "pedirQuitarFotoDeReceta", undefined, "Quitar");
    quitar.setAttribute("aria-label", "Quitar vuestra foto");
    quitar.dataset.foco = "pedirQuitarFotoDeReceta";
    zona.appendChild(quitar);
  }
  return zona;
}

function elegirFotoDeReceta() {
  ocultarAviso();
  porId("receta-archivo").click();
}

function avisarDeFotoDeReceta(texto) {
  mostrarAviso("No se ha podido poner la foto", [texto], null);
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

async function alElegirFotoDeReceta() {
  const campo = porId("receta-archivo");
  const archivo = campo.files[0];
  const recetaId = vistaDeRecetas.abierta;
  /* Así se puede volver a elegir la misma */
  campo.value = "";
  if (!archivo) { return; }
  try {
    const foto = crearFotoPropia(await abrirImagen(archivo));
    if (ponerFotoDeReceta(recetaId, foto)) {
      renderizar();
    } else {
      avisarDeFotoDeReceta(AVISO_SIN_SITIO_PARA_FOTOS);
    }
  } catch (error) {
    avisarDeFotoDeReceta(error.message);
  }
}

/* No hay Deshacer: se pregunta antes */
async function pedirQuitarFotoDeReceta() {
  const recetaId = vistaDeRecetas.abierta;
  if (await preguntar("¿Quitar vuestra foto?", "Solo está en este móvil.", "Quitar")) {
    quitarFotoDeReceta(recetaId);
    renderizar();
  }
}

/* ---------- Créditos ---------- */
/* Las de fuera de Wikimedia Commons traen su título; el de Commons sale de la dirección de su página */
function tituloDeFoto(foto) {
  if (foto.titulo) { return foto.titulo; }
  const nombre = foto.urlPagina.slice(foto.urlPagina.indexOf("File:") + "File:".length);
  return decodeURIComponent(nombre).replace(/_/g, " ").replace(PATRON_DE_EXTENSION, "");
}

function crearEnlaceDeCredito(texto, direccion) {
  const enlace = crear("a", "enlace credito-enlace", texto);
  enlace.href = direccion;
  enlace.target = "_blank";
  enlace.rel = "noopener noreferrer";
  return enlace;
}

/* Lo que piden las licencias: autor, licencia y su enlace, la página de origen y qué se ha cambiado */
function crearCreditoDeFoto(foto, textoDelOriginal) {
  const caja = crear("div", "foto-credito");
  if (foto.tipo === "IA") {
    caja.appendChild(crear("p", "meta", MARCAS_DE_FOTO.IA + " · " + MODELO_DE_IMAGENES));
    return caja;
  }
  caja.appendChild(crear("p", "meta", "Foto: " + foto.autor + " · " + foto.licencia + " · recortada y redimensionada"));
  caja.appendChild(crearEnlaceDeCredito(textoDelOriginal, foto.urlPagina));
  /* Las de dominio público no tienen texto de licencia que enlazar */
  if (foto.urlLicencia) { caja.appendChild(crearEnlaceDeCredito("Licencia " + foto.licencia, foto.urlLicencia)); }
  return caja;
}

/* Para la ficha: nada si la receta no tiene foto o es propia */
function crearCreditoDeFicha(receta) {
  const foto = fotoDeReceta(receta);
  return foto && foto.tipo !== FOTO_PROPIA ? [crearCreditoDeFoto(foto, "Ver la foto original")] : [];
}

function pintarCreditosDeFotos() {
  const filas = [];
  for (let i = 0; i < RECETAS.length; i++) {
    const foto = fotoDelRecetario(RECETAS[i]);
    if (!foto) { continue; }
    const fila = crear("li", "credito-fila");
    const original = foto.tipo === "IA" ? "" : "«" + tituloDeFoto(foto) + "»";
    fila.append(crear("h3", "credito-receta", RECETAS[i].nombre), crearCreditoDeFoto(foto, original));
    filas.push(fila);
  }
  porId("creditos-fotos-lista").replaceChildren(...filas);
}

function abrirCreditosDeFotos() {
  ocultarAviso();
  pintarCreditosDeFotos();
  porId("creditos-fotos").showModal();
  porId("creditos-fotos").scrollTop = 0;
  porId("creditos-fotos-titulo").focus();
}
