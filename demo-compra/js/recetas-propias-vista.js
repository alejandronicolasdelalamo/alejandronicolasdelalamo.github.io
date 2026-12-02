"use strict";
/* "Nuestras recetas" en pantalla: la hoja para crearlas y editarlas y, en su ficha, el menú, Editar y Borrar */

const MAXIMO_DE_INGREDIENTES_ENCONTRADOS = 6;
const SEMANAS_DEL_MENU_A_LA_VISTA = ["Esta semana", "Próxima semana"];

/*
 * Lo que se está escribiendo (ver camposDeBorrador), o null. "id": la que se edita, o null si es nueva.
 * "foto": la elegida para una nueva, que se guarda junto con ella
 */
let borradorDeReceta = null;

function borradorNuevo() {
  return {
    id: null, nombre: "", tipo: TIPOS_DE_RECETA_PROPIA[0], raciones: RACIONES_DE_PARTIDA, lineas: [], desconocidos: [],
    pasos: [], completa: false, foto: null
  };
}

/* Sin puntos de millar: tiene que poder volver a leerse */
function textoDeCantidadGuardada(linea) {
  return linea.u === "al gusto" ? "" : String(linea.c).replace(".", ",");
}

function borradorDeEntidad(entidad) {
  const ingredientes = separarIngredientes(entidad);
  const lineas = [];
  for (let i = 0; i < ingredientes.conocidos.length; i++) {
    const linea = ingredientes.conocidos[i];
    lineas.push({ i: linea.i, cantidad: textoDeCantidadGuardada(linea), u: linea.u, opcional: linea.opcional === true });
  }
  return Object.assign(borradorNuevo(), {
    id: entidad.id, nombre: entidad.nombre, tipo: entidad.tipo, raciones: entidad.raciones || RACIONES_DE_PARTIDA,
    lineas: lineas, desconocidos: ingredientes.desconocidos, pasos: pasosDeEntidad(entidad),
    completa: entidad.completa === true
  });
}

/* ---------- La hoja ---------- */
function pintarTipoDeRecetaPropia() {
  const botones = porId("receta-propia-tipo").querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === borradorDeReceta.tipo));
  }
}

function pintarFotoDeRecetaPropia() {
  const vista = porId("receta-propia-vista");
  const hayFoto = borradorDeReceta.foto !== null;
  vista.hidden = !hayFoto;
  if (hayFoto) {
    vista.src = borradorDeReceta.foto;
  } else {
    vista.removeAttribute("src");
  }
  porId("receta-propia-foto").textContent = hayFoto ? "Cambiar foto" : "Añadir foto";
}

function crearCampoDeBorrador(etiqueta, clase, campo, posicion, nombre) {
  const control = crear(etiqueta, clase);
  control.dataset.campo = campo;
  control.dataset.posicion = String(posicion);
  control.setAttribute("aria-label", nombre);
  return control;
}

function crearCampoDeCantidadPropia(linea, posicion, nombre) {
  const cantidad = crearCampoDeBorrador("input", "campo", "cantidad", posicion, "Cantidad de " + nombre);
  cantidad.type = "text";
  cantidad.inputMode = "decimal";
  cantidad.autocomplete = "off";
  cantidad.placeholder = "Cantidad";
  cantidad.value = linea.cantidad;
  return cantidad;
}

function crearSelectorDeUnidadPropia(linea, posicion, nombre) {
  const unidad = crearCampoDeBorrador("select", "", "u", posicion, "Unidad de " + nombre);
  for (let i = 0; i < UNIDADES_DE_RECETA_PROPIA.length; i++) {
    const opcion = crear("option", "", UNIDADES_DE_RECETA_PROPIA[i]);
    opcion.value = UNIDADES_DE_RECETA_PROPIA[i];
    unidad.appendChild(opcion);
  }
  unidad.value = linea.u;
  return unidad;
}

function crearFilaDeIngredientePropio(linea, posicion) {
  const nombre = INGREDIENTES_DE_RECETA[linea.i].nombre;
  const quitar = crearBoton("boton boton-borde", "quitarIngredienteDeRecetaPropia", String(posicion), "Quitar");
  quitar.setAttribute("aria-label", "Quitar " + nombre);
  const controles = crear("div", "ingrediente-propio-controles");
  controles.append(crearCampoDeCantidadPropia(linea, posicion, nombre),
    crearSelectorDeUnidadPropia(linea, posicion, nombre), quitar);
  const fila = crear("li", "ingrediente-propio");
  fila.append(crear("span", "", nombre), controles);
  return fila;
}

function ingredientesEnElBorrador() {
  return borradorDeReceta.lineas.length + borradorDeReceta.desconocidos.length;
}

function pintarIngredientesDeRecetaPropia() {
  const filas = [];
  for (let i = 0; i < borradorDeReceta.lineas.length; i++) {
    filas.push(crearFilaDeIngredientePropio(borradorDeReceta.lineas[i], i));
  }
  porId("receta-propia-ingredientes").replaceChildren(...filas);
  porId("receta-propia-zona-completa").hidden = ingredientesEnElBorrador() === 0;
  porId("receta-propia-completa").checked = borradorDeReceta.completa;
}

/* El nombre más corto primero: al buscar "sal", la sal antes que el salmón */
function compararPorLargoDeIngrediente(primero, segundo) {
  return INGREDIENTES_DE_RECETA[primero].nombre.length - INGREDIENTES_DE_RECETA[segundo].nombre.length;
}

/* Los del vocabulario que casan con lo buscado y todavía no están */
function ingredientesQueSePuedenAnadir(buscado) {
  const encontrados = [];
  if (!buscado || ingredientesEnElBorrador() >= MAXIMO_DE_INGREDIENTES_PROPIOS) { return encontrados; }
  const ids = Object.keys(INGREDIENTES_DE_RECETA);
  for (let i = 0; i < ids.length; i++) {
    if (posicionPor(borradorDeReceta.lineas, "i", ids[i]) < 0 &&
        contieneTexto(INGREDIENTES_DE_RECETA[ids[i]].nombre, buscado)) {
      encontrados.push(ids[i]);
    }
  }
  encontrados.sort(compararPorLargoDeIngrediente);
  return encontrados.slice(0, MAXIMO_DE_INGREDIENTES_ENCONTRADOS);
}

function pintarResultadosDeIngredientes() {
  const buscado = porId("receta-propia-buscar").value.trim();
  const ids = ingredientesQueSePuedenAnadir(buscado);
  const fichas = [];
  for (let i = 0; i < ids.length; i++) {
    fichas.push(crearBoton("ficha", "anadirIngredienteDeRecetaPropia", ids[i], INGREDIENTES_DE_RECETA[ids[i]].nombre));
  }
  if (buscado && ids.length === 0) { fichas.push(crear("p", "vacio", "No está en la lista de ingredientes.")); }
  porId("receta-propia-resultados").replaceChildren(...fichas);
}

function crearCampoDePaso(texto, posicion) {
  const nombre = "Paso " + (posicion + 1);
  const campo = crearCampoDeBorrador("textarea", "campo", "paso", posicion, nombre);
  campo.rows = 2;
  campo.maxLength = MAXIMO_DE_LETRAS_DE_PASO;
  campo.placeholder = nombre;
  campo.value = texto;
  return campo;
}

function pintarPasosDeRecetaPropia() {
  const campos = [];
  for (let i = 0; i < borradorDeReceta.pasos.length; i++) {
    campos.push(crearCampoDePaso(borradorDeReceta.pasos[i], i));
  }
  porId("receta-propia-pasos").replaceChildren(...campos);
  porId("receta-propia-otro-paso").hidden = borradorDeReceta.pasos.length >= MAXIMO_DE_PASOS_PROPIOS;
}

function pintarRacionesDeRecetaPropia() {
  pintarPersonas("receta-propia-raciones", "cambiarRacionesDeRecetaPropia", borradorDeReceta.raciones);
}

function mostrarErrorDeRecetaPropia(texto) {
  const error = porId("receta-propia-error");
  error.textContent = texto;
  error.hidden = !texto;
}

function abrirHojaDeRecetaPropia(borrador) {
  ocultarAviso();
  borradorDeReceta = borrador;
  porId("receta-propia-titulo").textContent = borrador.id ? "Editar receta" : "Nuestra receta";
  porId("receta-propia-nombre").value = borrador.nombre;
  porId("receta-propia-buscar").value = "";
  porId("receta-propia-mas").open = false;
  /* La foto de una que ya existe se cambia en su ficha */
  porId("receta-propia-zona-foto").hidden = borrador.id !== null;
  mostrarErrorDeRecetaPropia("");
  pintarTipoDeRecetaPropia();
  pintarFotoDeRecetaPropia();
  pintarRacionesDeRecetaPropia();
  pintarIngredientesDeRecetaPropia();
  pintarResultadosDeIngredientes();
  pintarPasosDeRecetaPropia();
  porId("receta-propia").showModal();
  porId("receta-propia").scrollTop = 0;
}

/* El foco va al nombre dentro del mismo toque: así sale el teclado */
function abrirRecetaPropiaNueva() {
  abrirHojaDeRecetaPropia(borradorNuevo());
  porId("receta-propia-nombre").focus();
}

function abrirEdicionDeReceta(id) {
  const entidad = buscarPorId(datos.recetasPropias, id);
  if (!entidad) { return; }
  abrirHojaDeRecetaPropia(borradorDeEntidad(entidad));
  porId("receta-propia-titulo").focus();
}

function elegirTipoDeRecetaPropia(tipo) {
  borradorDeReceta.tipo = tipo;
  pintarTipoDeRecetaPropia();
}

function cambiarRacionesDeRecetaPropia(paso) {
  borradorDeReceta.raciones += Number(paso);
  pintarRacionesDeRecetaPropia();
}

/* La unidad con la que se suele medir */
function unidadDePartidaDe(ingrediente) {
  return ingrediente.basico ? "al gusto" : unidadBaseDe(ingrediente);
}

function anadirIngredienteDeRecetaPropia(id) {
  borradorDeReceta.lineas.push({ i: id, cantidad: "", u: unidadDePartidaDe(INGREDIENTES_DE_RECETA[id]), opcional: false });
  porId("receta-propia-buscar").value = "";
  pintarIngredientesDeRecetaPropia();
  pintarResultadosDeIngredientes();
  porId("receta-propia-ingredientes").lastElementChild.querySelector("input").focus();
}

function quitarIngredienteDeRecetaPropia(posicion) {
  borradorDeReceta.lineas.splice(Number(posicion), 1);
  pintarIngredientesDeRecetaPropia();
  pintarResultadosDeIngredientes();
}

function anadirPasoDeRecetaPropia() {
  borradorDeReceta.pasos.push("");
  pintarPasosDeRecetaPropia();
  porId("receta-propia-pasos").lastElementChild.focus();
}

/* Lo escrito se apunta al momento: al repintar una parte no se pierde */
function alEscribirEnRecetaPropia(evento) {
  const campo = evento.target;
  if (!borradorDeReceta) { return; }
  if (campo.id === "receta-propia-nombre") {
    borradorDeReceta.nombre = campo.value;
  } else if (campo.id === "receta-propia-buscar") {
    pintarResultadosDeIngredientes();
  } else if (campo.id === "receta-propia-completa") {
    borradorDeReceta.completa = campo.checked;
  } else if (campo.dataset.campo === "paso") {
    borradorDeReceta.pasos[Number(campo.dataset.posicion)] = campo.value;
  } else if (campo.dataset.campo) {
    borradorDeReceta.lineas[Number(campo.dataset.posicion)][campo.dataset.campo] = campo.value;
  }
}

/* Intro solo guarda desde el nombre; en los demás campos de una línea cierra el teclado */
function alTeclaEnRecetaPropia(evento) {
  if (evento.key !== "Enter" || evento.target.tagName !== "INPUT" || evento.target.id === "receta-propia-nombre") {
    return;
  }
  evento.preventDefault();
  evento.target.blur();
}

/* ---------- La foto de una receta nueva ---------- */
function elegirFotoDeRecetaPropia() {
  porId("receta-propia-archivo").value = "";
  porId("receta-propia-archivo").click();
}

async function alElegirArchivoDeRecetaPropia() {
  const archivo = porId("receta-propia-archivo").files[0];
  const borrador = borradorDeReceta;
  if (!archivo || !borrador) { return; }
  try {
    const foto = crearFotoPropia(await abrirImagen(archivo));
    /* Mientras se leía se ha podido abrir otra hoja */
    if (borrador !== borradorDeReceta) { return; }
    borrador.foto = foto;
    mostrarErrorDeRecetaPropia("");
    pintarFotoDeRecetaPropia();
  } catch (error) {
    mostrarErrorDeRecetaPropia(error.message);
  }
}

/* ---------- Guardar ---------- */
/* Qué impide guardar, o "" */
function falloDeBorrador(borrador) {
  if (!enUnaLinea(borrador.nombre, MAXIMO_DE_NOMBRE_DE_RECETA)) { return "Escribe el nombre."; }
  for (let i = 0; i < borrador.lineas.length; i++) {
    const linea = borrador.lineas[i];
    if (linea.u !== "al gusto" && cantidadDeIngredienteEscrita(linea.cantidad) === null) {
      return "Revisa la cantidad de " + INGREDIENTES_DE_RECETA[linea.i].nombre.toLowerCase() + ".";
    }
  }
  return "";
}

/* La receta va antes que su foto: el servidor no admite la foto de una receta que no tiene */
async function guardarRecetaNueva(campos, foto) {
  const id = idDeRecetaNueva();
  const copia = iniciarCambio();
  ponerRecetaPropia(id, campos);
  terminarCambio();
  const sinFoto = foto !== null && !(await guardarFotoElegida({ recetaId: id }, foto));
  renderizar();
  abrirFichaDeReceta(id, vistaDeRecetas.filtros.personas, "nuevaReceta");
  if (sinFoto) {
    avisarSobreLaHoja("Receta guardada sin la foto", [AVISO_SIN_SITIO_PARA_FOTOS]);
  } else {
    mostrarAviso("Receta guardada", [campos.nombre], copia);
    llevarAvisoA(porId("receta"));
  }
}

function guardarRecetaEditada(id, campos) {
  if (!buscarPorId(datos.recetasPropias, id)) {
    mostrarAviso("Esa receta ya no está", [], null);
    return;
  }
  const copia = iniciarCambio();
  ponerRecetaPropia(id, campos);
  terminarCambio();
  mostrarAviso("Receta cambiada", [campos.nombre], copia);
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

async function enviarRecetaPropia(evento) {
  evento.preventDefault();
  const borrador = borradorDeReceta;
  if (!borrador) { return; }
  const fallo = falloDeBorrador(borrador);
  mostrarErrorDeRecetaPropia(fallo);
  if (fallo) { return; }
  /* Así un segundo toque no la guarda otra vez */
  borradorDeReceta = null;
  cerrarHoja("receta-propia");
  if (borrador.id) {
    guardarRecetaEditada(borrador.id, camposDeBorrador(borrador));
  } else {
    await guardarRecetaNueva(camposDeBorrador(borrador), borrador.foto);
  }
}

/* ---------- En su ficha ---------- */
function crearOpcionDeHueco(hueco, platos) {
  const id = idDePlato(hueco.fecha, hueco.comida);
  const ocupante = buscarPorId(platos, id);
  const detalle = ocupante ? " (en vez de " + recetaPorId(ocupante.receta).nombre + ")" : "";
  const opcion = crear("option", "", nombreDeHueco(hueco.fecha, hueco.comida) + detalle);
  opcion.value = id;
  return opcion;
}

/* Los huecos de hoy en adelante de las dos semanas que se pueden mirar */
function crearSelectorDeHueco() {
  const selector = crear("select");
  selector.id = "receta-al-menu";
  const ninguno = crear("option", "", "Elige día…");
  ninguno.value = "";
  selector.appendChild(ninguno);
  for (let i = 0; i < SEMANAS_DEL_MENU_A_LA_VISTA.length; i++) {
    const lunes = sumarDias(7 * i, lunesDeHoy());
    const platos = platosDeLaSemana(lunes);
    const huecos = huecosDeLaSemana({ huecos: todosLosHuecos() }, lunes, desdeCuando(lunes));
    const grupo = crear("optgroup");
    grupo.label = SEMANAS_DEL_MENU_A_LA_VISTA[i];
    for (let j = 0; j < huecos.length; j++) {
      grupo.appendChild(crearOpcionDeHueco(huecos[j], platos));
    }
    selector.appendChild(grupo);
  }
  const etiqueta = crear("label", "buscador separado", "Poner en el menú");
  etiqueta.appendChild(selector);
  return etiqueta;
}

/* Nada si es del recetario */
function crearZonaDeRecetaPropia(receta) {
  if (!receta.propia) { return []; }
  const editar = crearBoton("boton boton-borde", "abrirEdicionDeReceta", receta.id, "Editar receta");
  editar.dataset.foco = "abrirEdicionDeReceta";
  const botones = crear("div", "botonera");
  botones.append(editar, crearBoton("boton boton-borde", "pedirBorrarReceta", receta.id, "Borrar receta"));
  return [crearSelectorDeHueco(), botones];
}

/* Va como fijado: así "Rehacer" no lo quita. Un hueco ocupado solo se sustituye si se confirma */
async function alElegirHuecoDeReceta(evento) {
  if (evento.target.id !== "receta-al-menu" || !evento.target.value) { return; }
  const id = vistaDeRecetas.abierta;
  const personas = vistaDeRecetas.personas;
  const destino = evento.target.value;
  const partes = destino.split(":");
  evento.target.value = "";
  const ocupante = platoPorId(destino);
  if (ocupante && !(await preguntar("¿Sustituir ese plato?", "Ahora: " + recetaPorId(ocupante.receta).nombre + ".",
    "Sustituir"))) {
    return;
  }
  if (!recetaPorId(id)) { return; }
  hacerEnElMenu("Puesto en el menú", nombreDeHueco(partes[1], partes[2]), function ponerEnElMenu() {
    guardarPlato({ fecha: partes[1], comida: partes[2], receta: id, personas: personas, fijado: true, sobras: false });
  });
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

async function pedirBorrarReceta(id) {
  const receta = recetaPorId(id);
  const texto = estaSincronizado() ? "Se borra para toda la familia." : "";
  if (!(await preguntar("¿Borrar «" + receta.nombre + "»?", texto, "Borrar")) || !recetaPorId(id)) { return; }
  cerrarHoja("receta");
  const copia = iniciarCambio();
  borrarRecetaPropia(id);
  terminarCambio();
  mostrarAviso("Receta borrada", [receta.nombre], copia);
}
