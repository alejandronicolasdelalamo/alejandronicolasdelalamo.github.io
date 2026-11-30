"use strict";
/*
 * Las fotos de los productos de Mercadona. No se copian: se enlazan en su servicio de imágenes y no pasan por
 * el service worker. De los datos solo llega el identificador de cada una; la dirección se monta aquí. Cada
 * foto es la de ese producto (nunca se busca por el nombre) y, sin ella, se pinta un icono neutro.
 */

const CADENA_CON_FOTOS = "mercadona";
const PATRON_DE_FOTO = /^[0-9a-f]{32}(\.jpeg|\.png)?$/;
const BASE_DE_FOTOS = "https://prod-mercadona.imgix.net/images/";
const PARAMETROS_DE_FOTO = "?fit=crop&h=300&w=300";
/* Es de cada móvil: no se sincroniza ni se borra al cambiar de usuario. De partida se ven */
const CLAVE_FOTOS = "listaCompra.fotosMercadona";
const SIN_FOTOS = "no";
const ICONO_SIN_FOTO = "M5 8h14l-1 12H6zM9 8V6a3 3 0 0 1 6 0v2";
const LADO_DE_FOTO_EN_FILA = 68;
const LADO_DE_FOTO_EN_COMPARACION = 64;
const LADO_DE_FOTO_EN_DETALLE = 200;
const LADO_DE_RESERVA_EN_DETALLE = 96;
/* Lo elegido en esta sesión, aunque el móvil no deje guardarlo */
const preferenciaDeFotos = { activadas: leerGuardado(CLAVE_FOTOS) !== SIN_FOTOS };

/* ---------- Dirección (sin DOM) ---------- */
/* "precio": { cadena, foto } tal como llega del servidor. Devuelve la dirección, o null si no tiene foto */
function urlDeFoto(precio) {
  const valida = precio.cadena === CADENA_CON_FOTOS && typeof precio.foto === "string" && PATRON_DE_FOTO.test(precio.foto);
  if (!valida) { return null; }
  const extension = precio.foto.includes(".") ? "" : ".jpg";
  return BASE_DE_FOTOS + precio.foto + extension + PARAMETROS_DE_FOTO;
}

/* La del producto de Mercadona al que está vinculado, de entre los precios que han llegado; null si no hay */
function urlDeFotoVinculada(producto) {
  const sku = producto.enlacesExternos && producto.enlacesExternos[CADENA_CON_FOTOS];
  if (!sku || !preferenciaDeFotos.activadas) { return null; }
  const guardado = respuestaGuardada();
  const precios = (guardado.precios || []).concat(guardado.respuesta.destacados);
  for (let i = 0; i < precios.length; i++) {
    if (precios[i].cadena === CADENA_CON_FOTOS && precios[i].sku === sku) { return urlDeFoto(precios[i]); }
  }
  return null;
}

/* En la Lista y en Casa: la propia, después la de Mercadona y, si no, la de siempre */
function fotoEnListaYCasa(producto) {
  return fotoNuestra(producto) || urlDeFotoVinculada(producto) || fotoDe(producto);
}

function cambiarFotos(activadas) {
  preferenciaDeFotos.activadas = activadas;
  escribirGuardado(CLAVE_FOTOS, activadas ? "si" : SIN_FOTOS);
}

/* ---------- Pantalla ---------- */
/* El hueco mide siempre lo mismo: con foto, sin ella y mientras llega */
function crearReservaDeFoto(lado) {
  const reserva = crear("span", "foto-producto foto-reserva");
  reserva.style.width = lado + "px";
  reserva.style.height = lado + "px";
  reserva.appendChild(crearIcono(ICONO_SIN_FOTO, Math.round(lado / 2)));
  return reserva;
}

/* Sin conexión o si la foto ya no está */
function alFallarFoto(evento) {
  const imagen = evento.target;
  imagen.replaceWith(crearReservaDeFoto(imagen.width));
}

/* "nombre": el texto alternativo; "" si el nombre ya está escrito al lado */
function crearImagenDeProducto(url, nombre, lado) {
  const imagen = crear("img", "foto-producto");
  imagen.width = lado;
  imagen.height = lado;
  imagen.alt = nombre;
  /* Todo esto antes de la dirección, que es lo que lanza la petición */
  imagen.loading = "lazy";
  imagen.decoding = "async";
  imagen.referrerPolicy = "no-referrer";
  imagen.addEventListener("error", alFallarFoto);
  imagen.src = url;
  return imagen;
}

/* La foto o el icono neutro; null si en este móvil están quitadas */
function crearFotoDeProducto(url, lado, nombre) {
  if (!preferenciaDeFotos.activadas) { return null; }
  return url ? crearImagenDeProducto(url, nombre || "", lado) : crearReservaDeFoto(lado);
}

/* La del producto de la familia manda y se ve aunque las de Mercadona estén quitadas */
function crearFotoPreferida(delProducto, url, lado, nombre) {
  if (delProducto) { return crearImagenDeProducto(delProducto, nombre || "", lado); }
  return crearFotoDeProducto(url, lado, nombre);
}

/* Pone la foto delante de lo que ya tiene la fila de una hoja */
function anadirFotoAFilaDeHoja(elemento, url, delProducto) {
  const foto = crearFotoPreferida(delProducto, url, LADO_DE_FOTO_EN_COMPARACION);
  if (!foto) { return; }
  elemento.classList.add("con-foto");
  elemento.prepend(foto);
}

/* En el detalle va grande y, al tocarla, a todo el ancho */
function crearFotoDeDetalle(url, nombre, delProducto) {
  const hayFoto = Boolean(delProducto || url);
  const lado = hayFoto ? LADO_DE_FOTO_EN_DETALLE : LADO_DE_RESERVA_EN_DETALLE;
  const foto = crearFotoPreferida(delProducto, url, lado, nombre);
  if (!foto) { return null; }
  if (!hayFoto) {
    const zona = crear("div", "foto-detalle");
    zona.appendChild(foto);
    return zona;
  }
  const boton = crearBoton("foto-detalle", "ampliarFoto");
  boton.setAttribute("aria-pressed", "false");
  boton.setAttribute("aria-label", "Ampliar la foto de " + nombre);
  boton.appendChild(foto);
  return boton;
}

function ampliarFoto() {
  const boton = document.querySelector("#detalle-oferta .foto-detalle");
  boton.setAttribute("aria-pressed", String(boton.getAttribute("aria-pressed") !== "true"));
}

/* ---------- Ajustes ---------- */
function marcarInterruptorDeFotos() {
  porId("fotos-mercadona").checked = preferenciaDeFotos.activadas;
}
