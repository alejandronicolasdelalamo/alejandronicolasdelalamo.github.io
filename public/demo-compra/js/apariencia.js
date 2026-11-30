"use strict";
/*
 * Tema, tamaño de letra y efecto cristal de este móvil. Se carga en la cabecera para aplicarlos antes de pintar nada.
 * No son datos de la familia: no se sincronizan ni se borran al restablecer o cambiar de usuario.
 */

/* La primera opción de cada preferencia es la de partida */
const PREFERENCIAS = {
  tema: { clave: "listaCompra.tema", atributo: "data-theme", opciones: ["auto", "light", "dark"] },
  letra: { clave: "listaCompra.letra", atributo: "data-letra", opciones: ["normal", "grande"] },
  cristal: { clave: "listaCompra.cristal", atributo: "data-cristal", opciones: ["si", "no"] }
};
/* El color de la barra del sistema acompaña al fondo de la app (--fondo en estilos.css) */
const COLOR_BARRA = { light: "#E9EAEE", dark: "#0B0D12" };
/* Lo elegido en esta sesión, aunque el móvil no deje guardarlo */
const apariencia = { tema: leerPreferencia("tema"), letra: leerPreferencia("letra"), cristal: leerPreferencia("cristal") };

function leerPreferencia(nombre) {
  const preferencia = PREFERENCIAS[nombre];
  try {
    const guardada = localStorage.getItem(preferencia.clave);
    return preferencia.opciones.includes(guardada) ? guardada : preferencia.opciones[0];
  } catch (error) {
    return preferencia.opciones[0];
  }
}

/* Con el tema automático no hay atributo y cada etiqueta recupera el color de su modo */
function pintarColorBarra() {
  const etiquetas = document.querySelectorAll('meta[name="theme-color"]');
  for (let i = 0; i < etiquetas.length; i++) {
    const modo = etiquetas[i].media.includes("dark") ? "dark" : "light";
    etiquetas[i].content = COLOR_BARRA[apariencia.tema === "auto" ? modo : apariencia.tema];
  }
}

function aplicarPreferencia(nombre) {
  const atributo = PREFERENCIAS[nombre].atributo;
  if (apariencia[nombre] === "auto") {
    document.documentElement.removeAttribute(atributo);
  } else {
    document.documentElement.setAttribute(atributo, apariencia[nombre]);
  }
  if (nombre === "tema") { pintarColorBarra(); }
}

function cambiarPreferencia(nombre, valor) {
  apariencia[nombre] = valor;
  aplicarPreferencia(nombre);
  try {
    localStorage.setItem(PREFERENCIAS[nombre].clave, valor);
  } catch (error) {
    /* Sin almacenamiento vale hasta que se cierre la app */
  }
}

/* Marca en Ajustes la opción en uso */
function marcarPreferencias() {
  const nombres = Object.keys(PREFERENCIAS);
  for (let i = 0; i < nombres.length; i++) {
    document.querySelector('input[name="' + nombres[i] + '"][value="' + apariencia[nombres[i]] + '"]').checked = true;
  }
}

aplicarPreferencia("tema");
aplicarPreferencia("letra");
aplicarPreferencia("cristal");
