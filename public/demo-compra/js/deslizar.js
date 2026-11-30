"use strict";
/* Gestos: deslizar una fila hacia la izquierda para borrarla y arrastrar una hoja hacia abajo para cerrarla */

/* Lo que asoma el botón "Borrar" con la fila abierta; el mismo valor está en estilos.css */
const ANCHO_DE_BORRAR = 96;
/* Hasta moverse esto no se sabe si es un toque, un desplazamiento de la página o un gesto */
const MARGEN_DE_DUDA = 10;
const ARRASTRE_PARA_ABRIR = 48;
/* Llevar la fila más allá de esta parte de su ancho la borra sin tocar nada más */
const PARTE_PARA_BORRAR = 0.6;
const ARRASTRE_PARA_CERRAR = 90;

/* "actual": el gesto en curso. "anularClic": el clic que sigue a un gesto no debe hacer nada */
const gestos = { actual: null, anularClic: false };

function cerrarFilasAbiertas(excepto) {
  const abiertas = document.querySelectorAll(".deslizable.abierta");
  for (let i = 0; i < abiertas.length; i++) {
    if (abiertas[i] !== excepto) { abiertas[i].classList.remove("abierta"); }
  }
}

function idDeFila(fila) {
  return fila.querySelector(".borrar-deslizando").dataset.valor;
}

/* El frente de una fila o la hoja cuya cabecera se está tocando; si no es ninguno, null */
function gestoPosible(objetivo) {
  const frente = objetivo.closest(".deslizable-frente");
  if (frente) {
    const fila = frente.parentElement;
    const base = fila.classList.contains("abierta") ? -ANCHO_DE_BORRAR : 0;
    return { esFila: true, elemento: frente, fila: fila, id: idDeFila(fila), base: base };
  }
  const cabecera = objetivo.closest(".hoja-cabecera");
  if (cabecera && !objetivo.closest("button")) {
    return { esFila: false, elemento: cabecera.closest("dialog"), base: 0 };
  }
  return null;
}

function empezarGesto(evento) {
  if (!evento.isPrimary || evento.button !== 0) { return; }
  const gesto = gestoPosible(evento.target);
  cerrarFilasAbiertas(gesto && gesto.esFila ? gesto.fila : null);
  if (gesto) {
    gesto.x = evento.clientX;
    gesto.y = evento.clientY;
    gesto.decidido = false;
    gesto.desplazamiento = gesto.base;
  }
  gestos.actual = gesto;
}

/* Un repintado puede quitar la fila (o cerrarse la hoja) con el dedo todavía puesto */
function gestoVigente(gesto) {
  const tocado = gesto.esFila ? gesto.fila : gesto.elemento;
  if (!tocado.isConnected || !(tocado.offsetWidth > 0)) { return false; }
  return gesto.esFila ? idDeFila(gesto.fila) === gesto.id : tocado.open;
}

/* Una fila solo se mueve de lado (lo vertical es de la página) y una hoja solo hacia abajo */
function esElGestoEsperado(gesto, dx, dy) {
  return gesto.esFila ? Math.abs(dx) > Math.abs(dy) * 1.5 : dy > Math.abs(dx);
}

function seguirGesto(evento) {
  const gesto = gestos.actual;
  if (!gesto) { return; }
  if (!gestoVigente(gesto)) {
    cancelarGesto();
    return;
  }
  const dx = evento.clientX - gesto.x;
  const dy = evento.clientY - gesto.y;
  if (!gesto.decidido) {
    if (Math.abs(dx) < MARGEN_DE_DUDA && Math.abs(dy) < MARGEN_DE_DUDA) { return; }
    if (!esElGestoEsperado(gesto, dx, dy)) {
      gestos.actual = null;
      return;
    }
    gesto.decidido = true;
    gesto.elemento.setPointerCapture(evento.pointerId);
    if (gesto.esFila) { gesto.fila.classList.add("arrastrando"); }
  }
  moverElemento(gesto, dx, dy);
}

function moverElemento(gesto, dx, dy) {
  if (gesto.esFila) {
    gesto.desplazamiento = Math.max(-gesto.fila.offsetWidth, Math.min(0, gesto.base + dx));
    gesto.elemento.style.transform = "translateX(" + gesto.desplazamiento + "px)";
  } else {
    gesto.desplazamiento = Math.max(0, dy);
    gesto.elemento.classList.remove("volviendo");
    gesto.elemento.style.transform = "translateY(" + gesto.desplazamiento + "px)";
  }
}

/* Sin ancho o sin haber ido hacia la izquierda no se borra nunca */
function llegaParaBorrar(recorrido, ancho) {
  return ancho > 0 && recorrido > 0 && recorrido >= ancho * PARTE_PARA_BORRAR;
}

function soltarFila(gesto) {
  gesto.fila.classList.remove("arrastrando");
  const recorrido = -gesto.desplazamiento;
  if (llegaParaBorrar(recorrido, gesto.fila.offsetWidth)) {
    quitarDeLista(gesto.id);
    return;
  }
  /* Abierta hace falta devolverla casi entera para que se quede cerrada, y al revés */
  gesto.fila.classList.toggle("abierta", recorrido >= ARRASTRE_PARA_ABRIR);
}

function soltarHoja(gesto) {
  if (gesto.desplazamiento > ARRASTRE_PARA_CERRAR) {
    gesto.elemento.close();
  } else {
    gesto.elemento.classList.add("volviendo");
  }
}

function olvidarClicAnulado() {
  gestos.anularClic = false;
}

function anularElClicSiguiente() {
  gestos.anularClic = true;
  setTimeout(olvidarClicAnulado, 0);
}

/* Un toque sobre una fila abierta solo la cierra (salvo en "Borrar") */
function alTocarFila(gesto, objetivo) {
  if (gesto.esFila && gesto.base < 0 && !objetivo.closest(".borrar-deslizando")) {
    gesto.fila.classList.remove("abierta");
    anularElClicSiguiente();
  }
}

function terminarGesto(evento) {
  const gesto = gestos.actual;
  if (!gesto) { return; }
  if (!gestoVigente(gesto)) {
    if (gesto.decidido) { anularElClicSiguiente(); }
    cancelarGesto();
    return;
  }
  gestos.actual = null;
  if (!gesto.decidido) {
    alTocarFila(gesto, evento.target);
    return;
  }
  anularElClicSiguiente();
  gesto.elemento.style.transform = "";
  if (gesto.esFila) {
    soltarFila(gesto);
  } else {
    soltarHoja(gesto);
  }
}

/* El sistema se queda con el gesto, se repinta la pantalla o ya no está lo que se tocaba: todo vuelve a como estaba */
function cancelarGesto() {
  const gesto = gestos.actual;
  gestos.actual = null;
  if (!gesto || !gesto.decidido) { return; }
  gesto.elemento.style.transform = "";
  if (gesto.esFila) { gesto.fila.classList.remove("arrastrando"); }
}

function anularClic(evento) {
  if (!gestos.anularClic) { return; }
  gestos.anularClic = false;
  evento.preventDefault();
  evento.stopPropagation();
}

/* Sin deslizar: al llegar a "Borrar" con el teclado o el lector, la fila se abre para enseñarlo */
function alEnfocarBorrar(evento) {
  if (evento.target.matches(".borrar-deslizando:focus-visible")) { evento.target.closest(".deslizable").classList.add("abierta"); }
}

function alDesenfocarBorrar(evento) {
  if (evento.target.matches(".borrar-deslizando")) { evento.target.closest(".deslizable").classList.remove("abierta"); }
}

function iniciarGestos() {
  document.addEventListener("pointerdown", empezarGesto);
  document.addEventListener("pointermove", seguirGesto);
  document.addEventListener("pointerup", terminarGesto);
  document.addEventListener("pointercancel", cancelarGesto);
  /* En la fase de captura, para llegar antes que las acciones */
  document.addEventListener("click", anularClic, true);
  document.addEventListener("focusin", alEnfocarBorrar);
  document.addEventListener("focusout", alDesenfocarBorrar);
}
