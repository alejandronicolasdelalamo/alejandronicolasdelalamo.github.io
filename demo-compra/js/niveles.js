"use strict";
/*
 * Navegación por niveles dentro de una pestaña (Recetas, Casa). Cada pestaña tiene su pila: el nivel 0 es la
 * entrada, con ruta vacía, y cada nivel guarda su ruta (p. ej. ["carne", "ave"]), su nombre y su scroll.
 * Entrar añade una entrada al historial, así el botón atrás del móvil sube un nivel. Cambiar de pestaña no
 * añade ninguna: al volver se sigue en el mismo nivel.
 */

/* Distingue nuestras entradas del historial de la de partida */
const MARCA_DE_NIVEL = "nivel";

const pilasDeNiveles = {};

/* Por si el atrás pedido no llega nunca: pasados estos milisegundos el botón vuelve a responder */
const ESPERA_MAXIMA_DE_VUELTA = 1000;
/* Ya arriba, el "‹" nuevo queda bajo el dedo: un doble toque no debe subir otro nivel */
const PAUSA_TRAS_VOLVER = 450;
let esperaDeVuelta = null;

function pilaDeNiveles(pestana) {
  if (!Object.hasOwn(pilasDeNiveles, pestana)) {
    pilasDeNiveles[pestana] = [{ ruta: [], nombre: "", scroll: 0 }];
  }
  return pilasDeNiveles[pestana];
}

function nivelActual(pestana) {
  const pila = pilaDeNiveles(pestana);
  return pila[pila.length - 1];
}

function rutaActual(pestana) {
  return nivelActual(pestana).ruta;
}

/* El nombre para el botón de volver; "raiz": cómo se llama la entrada de la pestaña */
function nombreDelNivelAnterior(pestana, raiz) {
  const pila = pilaDeNiveles(pestana);
  return pila.length > 2 ? pila[pila.length - 2].nombre : raiz;
}

/* Las pestañas sin niveles empiezan siempre arriba, como antes */
function guardarScrollDeNivel(pestana) {
  if (Object.hasOwn(pilasDeNiveles, pestana)) { nivelActual(pestana).scroll = porId("contenido").scrollTop; }
}

function restaurarScrollDeNivel(pestana) {
  if (Object.hasOwn(pilasDeNiveles, pestana)) { porId("contenido").scrollTop = nivelActual(pestana).scroll; }
}

function estadoDeHistorialDeNivel() {
  return { marca: MARCA_DE_NIVEL };
}

function esEntradaDeNivel(estado) {
  return Boolean(estado) && estado.marca === MARCA_DE_NIVEL;
}

function entrarEnNivel(pestana, ruta, nombre) {
  guardarScrollDeNivel(pestana);
  pilaDeNiveles(pestana).push({ ruta: ruta.slice(), nombre: nombre, scroll: 0 });
  history.pushState(estadoDeHistorialDeNivel(), "");
  renderizar();
  porId("contenido").scrollTop = 0;
}

/* false si ya se estaba en la entrada */
function sacarNivel(pestana) {
  const pila = pilaDeNiveles(pestana);
  if (pila.length === 1) { return false; }
  pila.pop();
  renderizar();
  restaurarScrollDeNivel(pestana);
  return true;
}

/* La pila solo manda si lo que se está mirando de la pestaña son sus niveles */
function seVenLosNiveles(pestana) {
  if (pestana === "recetas") { return vistaDeRecetas.modo !== MENU_SEMANAL; }
  return pestana !== "casa" || ui.casaVista === "lista";
}

function terminarDeVolver() {
  clearTimeout(esperaDeVuelta);
  esperaDeVuelta = null;
}

/*
 * El botón "‹ Anterior". Si el historial ya no tiene la entrada (la gastó otra pestaña), se sube sin él
 */
function volverDeNivel() {
  /* Un segundo toque seguido no sube dos niveles, haya llegado ya el atrás o no */
  if (esperaDeVuelta !== null) { return; }
  if (esEntradaDeNivel(history.state)) {
    esperaDeVuelta = setTimeout(terminarDeVolver, ESPERA_MAXIMA_DE_VUELTA);
    history.back();
  } else {
    sacarNivel(ui.pestana);
    esperaDeVuelta = setTimeout(terminarDeVolver, PAUSA_TRAS_VOLVER);
  }
}

/* El texto va con la flecha; el lector de pantalla dice "Volver a…" */
function crearBotonDeVolver(nombreAnterior) {
  const boton = crearBoton("boton boton-borde boton-nivel", "volverDeNivel", undefined, "‹ " + nombreAnterior);
  boton.setAttribute("aria-label", "Volver a " + nombreAnterior);
  boton.dataset.foco = "volverDeNivel";
  return boton;
}

/* La hoja modal que está encima: la que tiene el foco o, si ninguna, la última */
function hojaDeArriba() {
  const conFoco = document.activeElement ? document.activeElement.closest("dialog[open]") : null;
  if (conFoco) { return conFoco; }
  const abiertas = document.querySelectorAll("dialog[open]");
  return abiertas.length > 0 ? abiertas[abiertas.length - 1] : null;
}

/* Igual que la tecla Escape: las hojas que no se pueden cerrar así tampoco se cierran con atrás */
function cerrarComoConEscape(hoja) {
  if (hoja.dispatchEvent(new Event("cancel", { cancelable: true })) && hoja.open) { hoja.close(); }
}

function alCambiarElHistorial(evento) {
  /* Si lo ha pedido el botón, sigue sin responder un momento más */
  if (esperaDeVuelta !== null) {
    terminarDeVolver();
    esperaDeVuelta = setTimeout(terminarDeVolver, PAUSA_TRAS_VOLVER);
  }
  const hoja = hojaDeArriba();
  if (hoja) {
    cerrarComoConEscape(hoja);
    /* Cerrar la hoja no sube de nivel: se repone la entrada gastada */
    history.pushState(estadoDeHistorialDeNivel(), "");
    return;
  }
  /* Sin niveles a la vista que subir, se salta la entrada y la pila no se toca */
  const subido = seVenLosNiveles(ui.pestana) && sacarNivel(ui.pestana);
  if (!subido && esEntradaDeNivel(evento.state)) { history.back(); }
}

/* Al cambiar de pestaña abajo no se apila nada */
function anotarPestanaEnElHistorial(pestana) {
  history.replaceState(Object.assign({}, history.state, { pestana: pestana }), "");
}
