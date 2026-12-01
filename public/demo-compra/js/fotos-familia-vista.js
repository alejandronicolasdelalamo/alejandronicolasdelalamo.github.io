"use strict";
/* Las fotos compartidas en pantalla: poner, cambiar y quitar, los choques, Ajustes y el aviso al salir */

/* "pedida": de qué se está eligiendo una foto */
const fotosFamiliaVista = { pedida: null };

function textoDeAutorDeFoto(visible) {
  return visible ? "Foto de " + nombreDe(visible.autor) : "Foto solo de este móvil";
}

/* ---------- El bloque: "Añadir foto" o de quién es, con Cambiar y Quitar ---------- */
function crearBotonDeBloque(clase, accion, objetivo, texto) {
  return crearBoton(clase, accion, JSON.stringify(objetivo), texto);
}

function rellenarBloqueDeFoto(bloque) {
  const objetivo = JSON.parse(bloque.dataset.objetivo);
  const visible = claveVisible(objetivo);
  const hayFoto = Boolean(visible) || fotoLocalDe(objetivo) !== null;
  const texto = hayFoto ? textoDeAutorDeFoto(visible) : "";
  /* Si no cambia no se toca: se perdería el foco */
  if (bloque.dataset.pintado === texto) { return; }
  bloque.dataset.pintado = texto;
  if (!hayFoto) {
    bloque.replaceChildren(crearBotonDeBloque("boton boton-borde boton-ancho foto-hueco", "ponerFotoDeBloque",
      objetivo, "Añadir foto"));
    return;
  }
  const botones = crear("div", "foto-familia-botones");
  botones.append(
    crearBotonDeBloque("boton boton-borde foto-familia-boton", "ponerFotoDeBloque", objetivo, "Cambiar"),
    crearBotonDeBloque("boton boton-borde foto-familia-boton", "quitarFotoDeBloque", objetivo, "Quitar")
  );
  bloque.replaceChildren(crear("p", "foto-familia-autor", texto), botones);
}

function crearBloqueDeFoto(objetivo) {
  const bloque = crear("div", "foto-familia");
  bloque.dataset.objetivo = JSON.stringify(objetivo);
  rellenarBloqueDeFoto(bloque);
  return bloque;
}

function repintarBloquesDeFoto() {
  const bloques = document.querySelectorAll(".foto-familia");
  for (let i = 0; i < bloques.length; i++) {
    rellenarBloqueDeFoto(bloques[i]);
  }
}

/* Lo llaman fotos-familia.js y fotos-envio.js cuando algo cambia */
function alCambiarFotosFamilia() {
  alRecibirCambios();
  if (porId("hoja").open) { pintarFotoHoja(); }
  if (porId("confirmar").open) { pintarFotoConfirmar(); }
  if (porId("detalle-oferta").open) { repintarFotoDeDetalle(); }
  if (porId("fotos-apartadas").open) { pintarFotosApartadas(); }
  repintarBloquesDeFoto();
  pintarEstadoDeFotos();
}

/* El aviso se ve también con una hoja abierta */
function avisarSobreLaHoja(titulo, lineas, extras) {
  mostrarAviso(titulo, lineas, null, extras);
  const hojas = document.querySelectorAll("dialog[open]");
  if (hojas.length === 0) { return; }
  const hoja = hojas[hojas.length - 1];
  llevarAvisoA(hoja);
  hoja.addEventListener("close", devolverAviso, { once: true });
}

/* ---------- Poner ---------- */
function ponerFotoDeBloque(valor) {
  fotosFamiliaVista.pedida = JSON.parse(valor);
  porId("foto-familia-archivo").value = "";
  porId("foto-familia-archivo").click();
}

async function alElegirFotoDeFamilia() {
  const archivo = porId("foto-familia-archivo").files[0];
  const objetivo = fotosFamiliaVista.pedida;
  if (!archivo || !objetivo) { return; }
  try {
    const foto = crearFotoPropia(await abrirImagen(archivo));
    if (await guardarFotoElegida(objetivo, foto)) {
      alCambiarFotosFamilia();
    } else {
      avisarSobreLaHoja("No se ha podido guardar la foto", [AVISO_SIN_SITIO_PARA_FOTOS]);
    }
  } catch (error) {
    avisarSobreLaHoja("No se ha podido poner la foto", [error.message]);
  }
}

/* ---------- Quitar y Deshacer ---------- */
async function quitarFotoDeBloque(valor) {
  if (await quitarFotoFamilia(JSON.parse(valor))) {
    avisarSobreLaHoja("Foto quitada", [],
      [crearBoton("boton boton-acento boton-ancho", "deshacerFotoQuitada", undefined, "Deshacer")]);
  }
}

async function deshacerFotoQuitada() {
  ocultarAviso();
  if (!(await deshacerQuitarFoto())) {
    avisarSobreLaHoja("No se ha podido deshacer", ["Prueba otra vez con conexión."],
      [crearBoton("boton boton-acento boton-ancho", "deshacerFotoQuitada", undefined, "Deshacer")]);
  }
}

/* ---------- Choques ---------- */
/* Solo si no hay otra pregunta delante; si no, o con Escape, queda en Ajustes para revisarla */
async function preguntarPorFotoEnConflicto(id, autor) {
  if (document.visibilityState !== "visible" || porId("pregunta").open) { return; }
  const ponerLaMia = await preguntar(nombreDe(autor) + " ya puso otra foto. ¿Poner la tuya?", "",
    "Poner la mía", "Dejar la suya");
  if (ponerLaMia) {
    await usarLaMia(id);
  } else if (!seCancelo()) {
    await dejarLaSuya(id);
  }
}

function nombreDeClaveDeFoto(clave) {
  for (let i = 0; i < datos.productos.length; i++) {
    if (clavesDeProducto(datos.productos[i]).includes(clave)) { return datos.productos[i].nombre; }
  }
  const receta = clave.startsWith("r:") ? recetaPorId(clave.slice(2)) : null;
  return receta ? receta.nombre : "Foto de un producto";
}

function crearFiguraDeFoto(url, rotulo) {
  const figura = crear("figure", "foto-apartada");
  if (url) {
    const imagen = crear("img");
    imagen.src = url;
    imagen.alt = rotulo;
    figura.appendChild(imagen);
  }
  figura.appendChild(crear("figcaption", "", rotulo));
  return figura;
}

function crearFilaApartada(apartada) {
  const suya = fotoEnIndice(apartada.clave);
  const fotos = crear("div", "fotos-enfrentadas");
  fotos.append(
    crearFiguraDeFoto(urlDeHashDeFoto(apartada.hash, apartada.blob), "La tuya"),
    crearFiguraDeFoto(suya ? urlDeHashDeFoto(suya.hash, null) : null,
      suya ? "La de " + nombreDe(suya.autor) : "Ya no hay otra")
  );
  const botones = crear("div", "botonera");
  botones.append(
    crearBoton("boton boton-primario", "usarMiFotoApartada", apartada.id, "Usar la mía"),
    crearBoton("boton boton-borde", "dejarFotoSuya", apartada.id, "Dejar la suya")
  );
  const fila = crear("li", "sin-foto-fila");
  fila.append(crear("h3", "", nombreDeClaveDeFoto(apartada.clave)), fotos, botones);
  return fila;
}

function pintarFotosApartadas() {
  const apartadas = listaDeApartadas();
  const filas = [];
  for (let i = 0; i < apartadas.length; i++) {
    filas.push(crearFilaApartada(apartadas[i]));
  }
  porId("fotos-apartadas-lista").replaceChildren(...filas);
  if (apartadas.length === 0) { porId("fotos-apartadas").close(); }
}

function abrirFotosApartadas() {
  ocultarAviso();
  porId("fotos-apartadas").showModal();
  pintarFotosApartadas();
  porId("fotos-apartadas-titulo").focus();
}

async function usarMiFotoApartada(id) {
  await usarLaMia(id);
}

async function dejarFotoSuya(id) {
  await dejarLaSuya(id);
}

/* ---------- Ajustes ---------- */
function textoDeFotosApartadas(total) {
  return total === 1 ? "1 foto tuya no se ha subido" : total + " fotos tuyas no se han subido";
}

function textoDeSubidaDeFotos() {
  if (envioDeFotos.sinSitio) { return envioDeFotos.sinSitio; }
  const total = cuantasPorSubir();
  return envioDeFotos.ciclo && total > 0 ? "Subiendo " + total + "…" : "";
}

function pintarEstadoDeFotos() {
  const apartadas = listaDeApartadas().length;
  ponerTexto(porId("fotos-subiendo"), textoDeSubidaDeFotos());
  porId("fotos-apartadas-aviso").hidden = apartadas === 0;
  ponerTexto(porId("fotos-apartadas-texto"), textoDeFotosApartadas(apartadas));
  ponerTexto(porId("fotos-copia-explicacion"), fotosCompartidas() ?
    "Vuestras fotos se comparten con la familia. La copia es por si acaso." :
    "Las fotos que haces no se suben a ningún sitio. Solo están en este móvil. Guárdalas antes de borrar la app.");
}

/* ---------- Al salir de la familia ---------- */
/*
 * Devuelve true solo con "Salir". "Guardar copia" la guarda y vuelve a preguntar; con Escape no se sale.
 * El archivo se prepara antes: el iPhone solo abre la hoja de compartir justo tras el toque
 */
async function confirmarSalidaConFotos(total) {
  const archivos = crearArchivosDeFotos(await fotosSinSubirParaCopia());
  let resultado = "";
  for (;;) {
    const salir = await preguntar(textoDeFotosSinSubir(total), resultado, "Salir", "Guardar copia");
    if (salir) { return true; }
    if (seCancelo()) { return false; }
    resultado = await guardarArchivos(archivos);
  }
}
