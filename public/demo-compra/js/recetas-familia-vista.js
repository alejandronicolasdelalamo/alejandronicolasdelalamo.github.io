"use strict";
/* Colecciones y votos en pantalla: lo de la ficha y la hoja "Guardar en…" */

const ICONO_ME_GUSTA = "M7 11v9H4v-9zM7 11l4-7c1.700 0 2.600 1.300 2.300 3L12.700 10H18a2 2 0 0 1 2 2.400l-1.300 6A2 2 0 0 1 16.700 20H7";
const ICONO_NO_ME_GUSTA = "M7 13V4H4v9zM7 13l4 7c1.700 0 2.600-1.300 2.300-3L12.700 14H18a2 2 0 0 0 2-2.400l-1.300-6A2 2 0 0 0 16.700 4H7";
const BOTONES_DE_VOTO = [
  { voto: VOTO_SI, nombre: "Me gusta", icono: ICONO_ME_GUSTA },
  { voto: VOTO_NO, nombre: "No me gusta", icono: ICONO_NO_ME_GUSTA }
];
const NOTA_SIN_MAS_COLECCIONES = "Ya hay " + MAXIMO_DE_COLECCIONES + " colecciones.";
/* Delante de "i" o "hi", la conjunción es "e"; delante de "hie" no */
const PATRON_DE_SONIDO_I = /^h?i(?!e)/i;

/* ---------- Votos ---------- */
/* "Ana", "Ana y Luis", "Ana, Eva e Hijo" */
function unirNombres(usuarios) {
  const nombres = nombresVisibles(usuarios).slice();
  if (nombres.length < 2) { return nombres.join(""); }
  const ultimo = nombres.pop();
  return nombres.join(", ") + (PATRON_DE_SONIDO_I.test(ultimo) ? " e " : " y ") + ultimo;
}

/* "Gusta a Mamá e Hijo · No a Papá", o "" sin votos */
function textoDeVotos(resumen) {
  const partes = [];
  if (resumen.si.length > 0) { partes.push("Gusta a " + unirNombres(resumen.si)); }
  if (resumen.no.length > 0) {
    partes.push((resumen.si.length > 0 ? "No a " : "No gusta a ") + unirNombres(resumen.no));
  }
  return partes.join(" · ");
}

function crearBotonDeVoto(recetaId, opcion) {
  const boton = crearBoton("boton boton-borde boton-icono voto", "alternarVoto", opcion.voto);
  boton.setAttribute("aria-pressed", String(votoDe(recetaId, ui.usuario) === opcion.voto));
  boton.setAttribute("aria-label", opcion.nombre);
  boton.dataset.foco = "voto-" + opcion.voto;
  boton.appendChild(crearIcono(opcion.icono, 24));
  return boton;
}

/* Los dos votos y "Guardar en…"; debajo, quién ha votado qué */
function crearOpinionDeFicha(receta) {
  const fila = crear("div", "receta-opinion");
  for (let i = 0; i < BOTONES_DE_VOTO.length; i++) {
    fila.appendChild(crearBotonDeVoto(receta.id, BOTONES_DE_VOTO[i]));
  }
  const guardar = crearBoton("boton boton-borde receta-guardar-en", "abrirColecciones", undefined, "Guardar en…");
  guardar.dataset.foco = "abrirColecciones";
  fila.appendChild(guardar);
  const texto = textoDeVotos(resumenDeVotos(receta.id));
  return texto ? [fila, crear("p", "meta receta-votos", texto)] : [fila];
}

/* Tocar el voto puesto lo quita */
function alternarVoto(voto) {
  const recetaId = vistaDeRecetas.abierta;
  iniciarCambio();
  if (votoDe(recetaId, ui.usuario) === voto) {
    quitarVoto(recetaId);
  } else {
    votar(recetaId, voto);
  }
  terminarCambio();
}

/* ---------- La hoja "Guardar en…" ---------- */
function crearCasillaDeColeccion(coleccion, recetaId) {
  const casilla = crearCasilla("alternarEnColeccion", coleccion.id, coleccion.recetas.includes(recetaId),
    coleccion.nombre);
  casilla.classList.add("casilla-texto");
  casilla.dataset.foco = "coleccion-" + coleccion.id;
  casilla.appendChild(crear("span", "", coleccion.nombre));
  const fila = crear("li");
  fila.appendChild(casilla);
  return fila;
}

function pintarColecciones() {
  const colecciones = leerColecciones();
  const filas = [];
  for (let i = 0; i < colecciones.length; i++) {
    filas.push(crearCasillaDeColeccion(colecciones[i], vistaDeRecetas.abierta));
  }
  porId("colecciones-lista").replaceChildren(...filas);
  porId("coleccion-formulario").hidden = colecciones.length >= MAXIMO_DE_COLECCIONES;
}

function notaDeColecciones(texto) {
  ponerTexto(porId("colecciones-nota"), texto);
}

function abrirColecciones() {
  ocultarAviso();
  porId("coleccion-nombre").value = "";
  pintarColecciones();
  notaDeColecciones(leerColecciones().length >= MAXIMO_DE_COLECCIONES ? NOTA_SIN_MAS_COLECCIONES : "");
  porId("colecciones").showModal();
  porId("colecciones-titulo").focus();
}

/* El aviso con Deshacer vuelve a la ficha */
function alCerrarColecciones() {
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

/* Si era la última receta, la colección desaparece: se puede deshacer */
function alternarEnColeccion(slug) {
  const recetaId = vistaDeRecetas.abierta;
  const coleccion = leerColeccion(slug);
  if (!coleccion) {
    renderizar();
    return;
  }
  const estaba = coleccion.recetas.includes(recetaId);
  let cabe = true;
  const copia = iniciarCambio();
  if (estaba) {
    quitarDeColeccion(slug, recetaId);
  } else {
    cabe = meterEnColeccion(slug, recetaId);
  }
  terminarCambio();
  notaDeColecciones(cabe ? "" : "Esa colección está llena.");
  if (estaba && !leerColeccion(slug)) {
    mostrarAviso("Colección borrada", [coleccion.nombre], copia);
    llevarAvisoA(porId("colecciones").firstElementChild);
  }
}

function enviarColeccionNueva(evento) {
  evento.preventDefault();
  const campo = porId("coleccion-nombre");
  if (!nombreDeColeccionLimpio(campo.value)) {
    notaDeColecciones("Escribe un nombre.");
    campo.focus();
    return;
  }
  iniciarCambio();
  const slug = crearColeccion(campo.value, vistaDeRecetas.abierta);
  terminarCambio();
  if (!slug) {
    notaDeColecciones("No caben más.");
    return;
  }
  campo.value = "";
  campo.blur();
  notaDeColecciones("Guardada en " + leerColeccion(slug).nombre + ".");
}

/* ---------- Borrar una colección ---------- */
function crearBotonDeBorrarColeccion(coleccion) {
  const boton = crearBoton("boton-discreto", "borrarColeccionElegida", coleccion.id,
    "Borrar la colección «" + coleccion.nombre + "»");
  boton.dataset.foco = "borrarColeccionElegida";
  return boton;
}

/* Solo se borra el grupo, no las recetas; con Deshacer */
function borrarColeccionElegida(slug) {
  const coleccion = leerColeccion(slug);
  if (coleccion) {
    const copia = iniciarCambio();
    borrarColeccion(slug);
    terminarCambio();
    mostrarAviso("Colección borrada", [coleccion.nombre], copia);
  }
  volverDeNivel();
}
