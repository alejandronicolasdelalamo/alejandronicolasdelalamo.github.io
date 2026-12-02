"use strict";
/*
 * El teclado en pantalla. En el iPhone la página no encoge al abrirlo: solo encoge la parte visible
 * (visualViewport), que además puede quedar desplazada. Con él a la vista, la app y las hojas se ajustan a
 * ese hueco, se oculta la barra de pestañas y el campo que se escribe queda a la vista con su botón
 */

/* Menos que esto es una barra del navegador que aparece o se va, no un teclado */
const ALTO_MINIMO_DE_TECLADO = 120;
const CAMPOS_SIN_TECLADO = ["button", "checkbox", "radio", "file", "submit", "range", "date"];

/* "altoMayor": con navegadores que sí encogen la página, la altura que tenía sin teclado */
const teclado = { altoMayor: 0, ancho: 0, abierto: false, ajustadoA: null, alto: 0 };

function pideTeclado(elemento) {
  if (!elemento) { return false; }
  if (elemento.tagName === "TEXTAREA") { return true; }
  return elemento.tagName === "INPUT" && !elemento.readOnly && !CAMPOS_SIN_TECLADO.includes(elemento.type);
}

function altoSinTeclado() {
  /* Al girar el móvil se empieza de cero */
  if (window.innerWidth !== teclado.ancho) {
    teclado.ancho = window.innerWidth;
    teclado.altoMayor = 0;
  }
  teclado.altoMayor = Math.max(teclado.altoMayor, document.documentElement.clientHeight);
  return teclado.altoMayor;
}

function ponerMedidasDeTeclado(vista) {
  const raiz = document.documentElement;
  /* Lo que queda tapado por debajo: las hojas se apoyan encima */
  const hueco = Math.max(0, raiz.clientHeight - vista.offsetTop - vista.height);
  raiz.style.setProperty("--vista-alto", vista.height + "px");
  raiz.style.setProperty("--vista-arriba", vista.offsetTop + "px");
  raiz.style.setProperty("--teclado-hueco", hueco + "px");
}

/* Lo que se pulsa al acabar de escribir: el envío del formulario o el botón del plegable */
function botonDelCampo(campo) {
  if (campo.form) { return campo.form.querySelector('[type="submit"]'); }
  const plegable = campo.closest("details");
  return plegable ? plegable.querySelector(".boton") : null;
}

/* El botón del formulario primero y el campo después: si no caben los dos, manda el campo */
function dejarCampoALaVista(campo) {
  /* La barra de añadir ya va pegada al teclado */
  if (campo.closest(".barra")) { return; }
  const boton = botonDelCampo(campo);
  if (boton && !boton.closest(".botonera")) { boton.scrollIntoView({ block: "nearest" }); }
  /* En los buscadores, el campo sube arriba para que debajo se vean los resultados */
  if (campo.type === "search" && !campo.closest("dialog")) {
    campo.scrollIntoView({ block: "start" });
    return;
  }
  /* Primero con su etiqueta y después el campo, por lo mismo que con el botón */
  const etiqueta = campo.closest("label");
  if (etiqueta) { etiqueta.scrollIntoView({ block: "nearest" }); }
  campo.scrollIntoView({ block: "nearest" });
}

function ajustarAlTeclado() {
  const vista = window.visualViewport;
  if (!vista) { return; }
  const campo = document.activeElement;
  const abierto = pideTeclado(campo) && altoSinTeclado() - vista.height > ALTO_MINIMO_DE_TECLADO;
  document.documentElement.classList.toggle("con-teclado", abierto);
  if (!abierto) {
    /* El iPhone puede dejar la página desplazada al cerrar el teclado */
    if (teclado.abierto) { window.scrollTo(0, 0); }
    teclado.abierto = false;
    teclado.ajustadoA = null;
    return;
  }
  teclado.abierto = true;
  ponerMedidasDeTeclado(vista);
  /* Solo al cambiar de campo o de altura: si no, se pelearía con quien se está desplazando */
  if (teclado.ajustadoA !== campo || teclado.alto !== vista.height) {
    teclado.ajustadoA = campo;
    teclado.alto = vista.height;
    dejarCampoALaVista(campo);
  }
}

/* Al pasar de un campo a otro, por un instante no hay ninguno enfocado */
function ajustarAlSalirDelCampo() {
  setTimeout(ajustarAlTeclado, 0);
}

/* Tocar "Añadir" o una sugerencia no cierra el teclado (ni mueve el botón antes de que llegue el toque) */
function conservarTeclado(evento) {
  const boton = evento.target.closest("button");
  if (boton && !boton.classList.contains("barra-escaner") && document.activeElement === porId("texto-nuevo")) {
    evento.preventDefault();
  }
}

/*
 * Al tocar la lupa o la X el campo no pierde el foco: si lo perdiera, "Filtros" se desplegaría y la X se
 * movería antes de que llegase el toque
 */
function conservarFocoDelBuscador(evento) {
  if (evento.target.closest("button") && document.activeElement === porId("busqueda-texto")) {
    evento.preventDefault();
  }
}

function iniciarTeclado() {
  porId("barra").addEventListener("mousedown", conservarTeclado);
  porId("busqueda-formulario").addEventListener("mousedown", conservarFocoDelBuscador);
  if (!window.visualViewport) { return; }
  window.visualViewport.addEventListener("resize", ajustarAlTeclado);
  window.visualViewport.addEventListener("scroll", ajustarAlTeclado);
  document.addEventListener("focusin", ajustarAlTeclado);
  document.addEventListener("focusout", ajustarAlSalirDelCampo);
}
