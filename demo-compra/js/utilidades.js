"use strict";
/* Creación de elementos, iconos, búsquedas, formatos y fechas */

/* ---------- Utilidades ---------- */
function porId(id) {
  return document.getElementById(id);
}

/* Crea un elemento insertando el texto siempre con textContent */
function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) { elemento.className = clase; }
  if (texto !== undefined) { elemento.textContent = texto; }
  return elemento;
}

/* Solo cambia si es distinto para que las regiones vivas no repitan el anuncio */
function ponerTexto(elemento, texto) {
  if (elemento.textContent !== texto) { elemento.textContent = texto; }
}

/* Muestra u oculta el error de un campo y lo enlaza con él */
function marcarError(campo, errorId, hayError) {
  porId(errorId).hidden = !hayError;
  campo.setAttribute("aria-invalid", String(hayError));
  if (hayError) {
    campo.setAttribute("aria-describedby", errorId);
  } else {
    campo.removeAttribute("aria-describedby");
  }
}

/* Formularios cuyo error es un mensaje aparte, sin ir enlazado a un campo */
const ERRORES_DE_FORMULARIO = { "oferta-formulario": "oferta-error", "precio-formulario": "precio-error" };

/* Un error deja de verse en cuanto se corrige: no espera a que se vuelva a pulsar el botón */
function quitarErrorAlEscribir(evento) {
  const campo = evento.target;
  if (campo.getAttribute("aria-invalid") === "true") {
    const errorId = campo.getAttribute("aria-describedby");
    if (errorId) {
      marcarError(campo, errorId, false);
    } else {
      campo.setAttribute("aria-invalid", "false");
    }
  }
  if (campo.form && Object.hasOwn(ERRORES_DE_FORMULARIO, campo.form.id)) {
    porId(ERRORES_DE_FORMULARIO[campo.form.id]).hidden = true;
  }
}

/* En el modo compra sin pendientes no hay cabecera: el foco va al botón de volver */
function enfocarEncabezado() {
  let destino = porId("titulo");
  if (ui.enCompra) { destino = porId(porId("compra-cabecera").hidden ? "boton-volver-lista" : "compra-tienda"); }
  destino.focus({ preventScroll: true });
}

/* El aviso encoge la zona principal y podría dejar fuera lo que tiene el foco */
function mantenerFocoALaVista() {
  const activo = document.activeElement;
  if (porId("contenido").contains(activo)) { activo.scrollIntoView({ block: "nearest" }); }
}

function crearTarjeta(clase) {
  return crear("section", clase);
}

function crearBoton(clase, accion, valor, texto) {
  const boton = crear("button", clase, texto);
  boton.type = "button";
  boton.dataset.accion = accion;
  if (valor !== undefined) {
    boton.dataset.valor = valor;
    boton.dataset.foco = accion + "-" + valor;
  }
  return boton;
}

function crearIcono(trazo, tamano, clase) {
  const espacio = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(espacio, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", tamano);
  svg.setAttribute("height", tamano);
  svg.setAttribute("aria-hidden", "true");
  if (clase) { svg.setAttribute("class", clase); }
  const camino = document.createElementNS(espacio, "path");
  camino.setAttribute("d", trazo);
  svg.appendChild(camino);
  return svg;
}

function crearEtiqueta(clase, icono, texto) {
  const etiqueta = crear("span", "etiqueta " + clase);
  etiqueta.append(crearIcono(icono, 18), texto);
  return etiqueta;
}

/* Una pantalla sin nada: qué pasa y, si lo hay, qué se puede hacer */
function crearEstadoVacio(icono, titulo, texto, boton) {
  const estado = crear("div", "estado-vacio");
  estado.append(crearIcono(icono, 44), crear("h2", "", titulo), crear("p", "", texto));
  if (boton) { estado.appendChild(boton); }
  return estado;
}

/* Casilla redondeada con la marca, usada en todos los elementos marcables */
function crearCaja() {
  const caja = crear("span", "caja");
  caja.appendChild(crearIcono(ICONO_MARCA, 26));
  return caja;
}

function hacerMarcable(boton, marcado) {
  boton.setAttribute("role", "checkbox");
  boton.setAttribute("aria-checked", String(marcado));
}

function crearCasilla(accion, valor, marcada, etiqueta) {
  const casilla = crearBoton("casilla", accion, valor);
  hacerMarcable(casilla, marcada);
  casilla.setAttribute("aria-label", etiqueta);
  casilla.appendChild(crearCaja());
  return casilla;
}

function posicionPor(lista, campo, valor) {
  for (let i = 0; i < lista.length; i++) {
    if (lista[i][campo] === valor) { return i; }
  }
  return -1;
}

function buscarPorId(lista, id) {
  return lista[posicionPor(lista, "id", id)];
}

function filtrarPor(lista, campo, valor) {
  const resultado = [];
  for (let i = 0; i < lista.length; i++) {
    if (lista[i][campo] === valor) { resultado.push(lista[i]); }
  }
  return resultado;
}

function quitarPorId(lista, id) {
  const posicion = posicionPor(lista, "id", id);
  if (posicion >= 0) { lista.splice(posicion, 1); }
}

function buscarSeccion(id) {
  return buscarPorId(SECCIONES, id) || buscarPorId(SECCIONES, SIN_CLASIFICAR);
}

function buscarTienda(nombre) {
  return datos.tiendas[posicionPor(datos.tiendas, "nombre", nombre)];
}

function redondear(numero) {
  return Math.round(numero * 1000) / 1000;
}

function formatearNumero(numero) {
  return numero.toLocaleString("es-ES", { maximumFractionDigits: 3 });
}

function formatearPrecio(precio) {
  return precio.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

function nombreUnidad(unidad, cantidad) {
  return UNIDADES[unidad][cantidad === 1 ? 0 : 1];
}

function textoCantidad(linea) {
  return formatearNumero(linea.cantidad) + " " + nombreUnidad(linea.unidad, linea.cantidad);
}

function textoProductos(total) {
  return total + (total === 1 ? " producto" : " productos");
}

function minusculaInicial(texto) {
  return texto.charAt(0).toLowerCase() + texto.slice(1);
}

/* Minúsculas y sin tildes; conserva la longitud de un texto en forma NFC */
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/* Recorta las terminaciones de cada palabra para igualar singular y plural */
function sinPlural(texto) {
  return normalizar(texto).replace(/(?:es|s|e)(?=\s|$)/g, "");
}

function contieneTexto(texto, buscado) {
  return normalizar(texto).includes(normalizar(buscado.trim()));
}

/* ---------- Fechas ---------- */
function haceDias(dias) {
  const fecha = new Date(HOY);
  fecha.setDate(fecha.getDate() - dias);
  return fecha;
}

/* ---------- Piezas de interfaz compartidas ---------- */
function crearOpciones(selector, lista, elegido) {
  selector.replaceChildren();
  for (let i = 0; i < lista.length; i++) {
    const opcion = crear("option", "", lista[i].nombre);
    opcion.value = lista[i].id;
    selector.appendChild(opcion);
  }
  selector.value = elegido;
}

function crearFicha(accion, valor, texto, pulsada) {
  const ficha = crearBoton("ficha", accion, valor, texto);
  ficha.setAttribute("aria-pressed", String(pulsada));
  return ficha;
}

/* La dirección llega de fuera: solo valen las imágenes de Open Food Facts */
const PATRON_FOTO_OFF = /^https:\/\/images\.openfoodfacts\.org\/images\/products\/[A-Za-z0-9_./-]+$/;
const MAXIMA_DIRECCION_FOTO = 300;

function esUrlDeOpenFoodFacts(url) {
  return typeof url === "string" && url.length <= MAXIMA_DIRECCION_FOTO && PATRON_FOTO_OFF.test(url) && !url.includes("..");
}

/* Si no hay foto propia y sí una de Open Food Facts que sirva */
function usaFotoDeFuera(producto) {
  return !fotoNuestra(producto) && Boolean(producto.fotoFuente) && esUrlDeOpenFoodFacts(producto.fotoFuente.url);
}

/* La propia manda sobre la de Open Food Facts; null: se pinta el dibujo */
function fotoDe(producto) {
  const nuestra = fotoNuestra(producto);
  if (nuestra) { return nuestra; }
  return usaFotoDeFuera(producto) ? producto.fotoFuente.url : null;
}

/* Si la foto no carga (sin cobertura, por ejemplo), en su sitio va lo que dé "crearSustituto" */
function crearFoto(direccion, clase, crearSustituto) {
  const foto = crear("img", clase);
  function alFallar() { foto.replaceWith(crearSustituto()); }
  foto.addEventListener("error", alFallar);
  /* Antes de la dirección: a quien sirve las fotos de fuera no se le dice desde dónde se piden */
  foto.referrerPolicy = "no-referrer";
  foto.src = direccion;
  foto.alt = "";
  return foto;
}

/* Foto del producto o, si no tiene, el icono de su sección */
function crearMiniatura(seccion, imagen) {
  const miniatura = crear("span", "miniatura s-" + seccion);
  function crearDeSeccion() { return crearIcono(buscarSeccion(seccion).icono, 28); }
  miniatura.appendChild(imagen ? crearFoto(imagen, "", crearDeSeccion) : crearDeSeccion());
  return miniatura;
}

function compararNumeros(primero, segundo) {
  return primero - segundo;
}

function compararNombre(primero, segundo) {
  return primero.nombre.localeCompare(segundo.nombre, "es");
}

/* Días naturales transcurridos desde la fecha */
function diasDesde(fecha) {
  const hoy = new Date(HOY).setHours(0, 0, 0, 0);
  return Math.round((hoy - new Date(fecha).setHours(0, 0, 0, 0)) / MILISEGUNDOS_DIA);
}

function textoFecha(fecha) {
  const dias = diasDesde(fecha);
  if (dias === 0) { return "hoy"; }
  if (dias === 1) { return "ayer"; }
  return new Date(fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function textoFechaLarga(fecha) {
  return fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

function nombreMes(anio, mes) {
  const nombre = new Date(anio, mes, 1).toLocaleDateString("es-ES", { month: "long" });
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

function crearOpcionRadio(grupo, valor, texto, marcada) {
  const etiqueta = crear("label");
  const radio = crear("input");
  radio.type = "radio";
  radio.name = grupo;
  radio.value = valor;
  radio.checked = marcada;
  etiqueta.append(radio, texto);
  return etiqueta;
}
