"use strict";
/* Pestaña Recetas en pantalla: Sorpréndeme, el súper, la hoja de filtros y la ficha de una receta */

/* Clave nueva: así todos empiezan comparando, también quien ya tenía un súper puesto */
const CLAVE_SUPER_DE_RECETAS = "listaCompra.superParaComprar";
const RECETAS_POR_TANDA = 20;
const ORDEN_RECOMENDADAS = "recomendadas";
const ORDEN_MAS_BARATAS = "baratas";
const ORDENES_DE_RECETA = [
  { id: ORDEN_RECOMENDADAS, nombre: "Recomendadas" }, { id: ORDEN_MAS_BARATAS, nombre: "Más baratas" }
];
const SIN_PLATOS_CON_LO_DE_CASA = "Con lo que hay en casa no sale ningún plato";
const UNA_RECETA = "una";
const MENU_SEMANAL = "semana";
const MAXIMO_DE_PERSONAS = 12;
/* Los desayunos y las meriendas tienen su apartado */
const TIPOS_DE_PLATO = [{ id: "comida", nombre: "Comida" }, { id: "cena", nombre: "Cena" }];
/* 0: cualquiera */
const TIEMPOS_DE_RECETA = [{ id: 0, nombre: "Cualquiera" }, { id: 20, nombre: "Hasta 20 min" }, { id: 45, nombre: "Hasta 45 min" }];
const CASILLAS_DE_RECETA = [
  { id: "sinCarne", nombre: "Sin carne" }, { id: "sinPescado", nombre: "Sin pescado" },
  { id: "favoritas", nombre: "Solo favoritas" }, { id: "proteina", nombre: "Alto en proteína (estimado)" },
  { id: "pocos", nombre: "Hasta 5 ingredientes" }
];
const ETIQUETA_DE_PROTEINA = "Alto en proteína (estimado)";
const PATRON_DE_PRESUPUESTO = /^\d{1,4}([.,]\d{1,2})?$/;

/* Lo que se está mirando. No se guarda (el súper sí). "personas": las de la ficha abierta */
const vistaDeRecetas = {
  modo: UNA_RECETA, orden: ORDEN_RECOMENDADAS, busqueda: "", filtros: filtrosDeRecetasDePartida(),
  visibles: RECETAS_POR_TANDA, abierta: null, personas: 0, foco: "", sorpresas: 0
};

function ordenandoPorBaratas() {
  return vistaDeRecetas.orden === ORDEN_MAS_BARATAS;
}

/* ---------- Súper y precios ---------- */
/* El elegido en este móvil: el nombre de una tienda o, si no se ha elegido ninguna, comparar */
function superDeRecetas() {
  const guardado = leerGuardado(CLAVE_SUPER_DE_RECETAS);
  return posicionPor(CADENAS_EXTERNAS, "tienda", guardado) >= 0 ? guardado : SUPER_COMPARAR;
}

/* El de la ficha: en la semana manda el de la semana. Puede ser "" */
function superDeLaFicha() {
  if (vistaDeRecetas.modo !== MENU_SEMANAL) { return superDeRecetas(); }
  const cadena = cadenaDeLaSemana(lunesALaVista());
  return cadena === SUPER_COMPARAR ? cadena : tiendaDeSuper(cadena);
}

/* "elegido": el nombre de una tienda, comparar o "" */
function preciosDeSuper(elegido) {
  return preciosDeCadena(elegido === SUPER_COMPARAR ? elegido : cadenaDeCatalogo(elegido));
}

function preciosDelSuper() {
  return preciosDeSuper(superDeRecetas());
}

/* Lo que hay que saber de los precios antes de mirarlos, o "" */
function textoDeEstadoDePrecios(tienda, precios) {
  if (!tienda) { return "Sin súper elegido. No hay precios."; }
  if (tienda === SUPER_COMPARAR) { return textoDeEstadoDeComparar(precios); }
  const cadena = cadenaDeCatalogo(tienda);
  if (!cadena) { return "Sin precios de este súper."; }
  if (!estaSincronizado()) { return "Los precios se ven al conectar con la familia."; }
  if (precios !== null) { return textoDeEstadoDeCatalogo(cadena); }
  if (catalogos.fallidos[cadena]) { return "Sin conexión. Sin precios."; }
  return catalogos.cargados[cadena] ? "Todavía no hay precios publicados." : "Descargando precios…";
}

function sePuedeReintentar() {
  if (superDeRecetas() === SUPER_COMPARAR) { return hayCatalogoFallido(); }
  const cadena = cadenaDeCatalogo(superDeRecetas());
  return cadena !== null && Boolean(catalogos.fallidos[cadena]);
}

/* ---------- Textos ---------- */
/* "25 min · Equilibrada", solo con lo que se sabe */
function textoDeReceta(receta) {
  const partes = [];
  if (receta.minutos !== null && receta.minutos !== undefined) { partes.push(receta.minutos + " min"); }
  const nivel = nivelSaludable(receta);
  if (nivel !== null) { partes.push(nombreDeNivel(nivel)); }
  return partes.join(" · ");
}

/* " · 1,60 €/ración", o "" si no se sabe lo que cuesta todo */
function textoPorRacion(evaluacion, personas) {
  const precio = precioPorRacion(evaluacion, personas);
  return precio === null ? "" : " · " + formatearPrecio(precio) + "/ración";
}

/* ---------- La pestaña ---------- */
function crearEstrellaDeReceta(receta) {
  const estrella = crearBoton("boton boton-borde boton-icono estrella", "alternarRecetaFavorita", receta.id);
  estrella.setAttribute("aria-pressed", String(esRecetaFavorita(receta.id)));
  estrella.setAttribute("aria-label", "Favorita: " + receta.nombre);
  estrella.appendChild(crearIcono(ICONO_ESTRELLA, 24));
  return estrella;
}

function renderizarRecetas() {
  const semana = vistaDeRecetas.modo === MENU_SEMANAL;
  const modos = porId("recetas-modos").querySelectorAll("button");
  for (let i = 0; i < modos.length; i++) {
    modos[i].setAttribute("aria-pressed", String(modos[i].dataset.valor === vistaDeRecetas.modo));
  }
  porId("recetas-una").hidden = semana;
  porId("recetas-semana").hidden = !semana;
  if (semana) {
    renderizarSemana();
  } else {
    renderizarUnaReceta();
  }
}

/* La primera vez que se entra en Semana se abre el asistente */
function elegirModoDeRecetas(modo) {
  vistaDeRecetas.modo = modo;
  ocultarAviso();
  renderizar();
  porId("contenido").scrollTop = 0;
  if (modo === MENU_SEMANAL && !preferenciasGuardadas() && datos.platos.length === 0) { abrirAsistente(); }
}

/*
 * Solo puede salir lo que sale con lo de casa y, dentro de un apartado, solo lo suyo. En la entrada, sin un
 * tipo elegido, comidas y cenas
 */
function recetasParaSorprender(casa) {
  const conCasa = recetasConLoDeCasa(todasLasRecetas(), vistaDeRecetas.filtros, casa, null);
  const ruta = rutaActual("recetas");
  const delSitio = ruta.length > 0 ? evaluadasDeRuta(ruta, conCasa) : conCasa;
  const posibles = [];
  for (let i = 0; i < delSitio.length; i++) {
    const receta = delSitio[i].receta;
    const plato = receta.tipo === "comida" || receta.tipo === "cena";
    if (ruta.length > 0 || vistaDeRecetas.filtros.tipo || plato) { posibles.push(receta); }
  }
  return posibles;
}

/* La mejor de esas, con la misma puntuación que el menú semanal */
function sorprenderme() {
  const casa = casaPorIngrediente(INGREDIENTES_DE_RECETA);
  const posibles = recetasParaSorprender(casa);
  if (posibles.length === 0) {
    mostrarAviso(SIN_PLATOS_CON_LO_DE_CASA, [], null);
    return;
  }
  const prefs = Object.assign(preferenciasDeAhora(), { personas: vistaDeRecetas.filtros.personas });
  const contexto = contextoDelMenu(prefs, casa, preciosDelSuper(), idsDeRecetasFavoritas());
  vistaDeRecetas.sorpresas++;
  const receta = recetaSorpresa(contexto, posibles, sumarDias(0) + ":" + vistaDeRecetas.sorpresas);
  if (!receta) {
    mostrarAviso("No sale ninguna receta", ["Probad con otras preferencias."], null);
    return;
  }
  abrirFichaDeReceta(receta.id, prefs.personas, "sorprenderme");
}

function alElegirSuperDeRecetas() {
  escribirGuardado(CLAVE_SUPER_DE_RECETAS, porId("recetas-super").value);
  vistaDeRecetas.visibles = RECETAS_POR_TANDA;
  renderizar();
}

function verMasRecetas() {
  vistaDeRecetas.visibles += RECETAS_POR_TANDA;
  renderizar();
}

/* El aviso dice dónde ha ido a parar */
function alternarRecetaFavorita(id) {
  const copia = iniciarCambio();
  cambiarRecetaFavorita(id);
  terminarCambio();
  mostrarAviso(esRecetaFavorita(id) ? "Guardada en Favoritas" : "Quitada de Favoritas", [recetaPorId(id).nombre], copia);
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

function abrirRecetaGuardada(id) {
  ocultarAviso();
  ui.plantillaAbierta = id;
  ui.marcas = {};
  mostrarHojaDeHabituales();
}

/* ---------- Filtros ---------- */
function crearFichaDeFiltro(campo, opcion, pulsada) {
  return crearFicha("elegirFiltroDeReceta", campo + ":" + opcion.id, opcion.nombre, pulsada);
}

/* "pulsada" dice si cada opción está elegida */
function pintarFichasDeFiltro(id, campo, opciones, pulsada) {
  const fichas = [];
  for (let i = 0; i < opciones.length; i++) {
    fichas.push(crearFichaDeFiltro(campo, opciones[i], pulsada(opciones[i].id)));
  }
  porId(id).replaceChildren(...fichas);
}

function pintarCasillasDeFiltro() {
  const fichas = [];
  for (let i = 0; i < CASILLAS_DE_RECETA.length; i++) {
    const casilla = CASILLAS_DE_RECETA[i];
    fichas.push(crearFichaDeFiltro("casilla", casilla, vistaDeRecetas.filtros[casilla.id]));
  }
  porId("filtro-casillas").replaceChildren(...fichas);
}

function pintarPersonas(id, accion, personas) {
  const menos = crearBoton("boton boton-borde boton-icono", accion, "-1", "−");
  menos.setAttribute("aria-label", "Una persona menos");
  menos.disabled = personas <= 1;
  const mas = crearBoton("boton boton-borde boton-icono", accion, "1", "+");
  mas.setAttribute("aria-label", "Una persona más");
  mas.disabled = personas >= MAXIMO_DE_PERSONAS;
  const cuantas = crear("span", "recetas-personas-cuantas", personas + (personas === 1 ? " persona" : " personas"));
  cuantas.setAttribute("role", "status");
  porId(id).replaceChildren(menos, cuantas, mas);
}

/* Lo que se verá al cerrar la hoja */
function pintarResultadoDeFiltros() {
  const total = totalDeRecetasALaVista();
  porId("filtros-recetas-ver").textContent = total === 1 ? "Ver 1 receta" : "Ver " + total + " recetas";
}

function pintarFiltrosDeRecetas() {
  const filtros = vistaDeRecetas.filtros;
  function esSaludable(id) { return filtros.saludable === id; }
  function esTiempo(id) { return (filtros.tiempo || 0) === id; }
  function esTipo(id) { return filtros.tipo === id; }
  function estaOculto(id) { return filtros.alergenos.includes(id); }
  function esOrden(id) { return vistaDeRecetas.orden === id; }
  pintarFichasDeFiltro("filtro-orden", "orden", ORDENES_DE_RECETA, esOrden);
  porId("filtro-zona-presupuesto").hidden = !ordenandoPorBaratas();
  porId("recetas-super").value = superDeRecetas();
  pintarFichasDeFiltro("filtro-saludable", "saludable", NIVELES_SALUDABLES, esSaludable);
  pintarPersonas("filtro-personas", "cambiarPersonasDeFiltro", filtros.personas);
  pintarFichasDeFiltro("filtro-tiempo", "tiempo", TIEMPOS_DE_RECETA, esTiempo);
  pintarFichasDeFiltro("filtro-tipo", "tipo", TIPOS_DE_PLATO, esTipo);
  pintarCasillasDeFiltro();
  pintarFichasDeFiltro("filtro-alergenos", "alergeno", ALERGENOS_DE_RECETA, estaOculto);
  pintarResultadoDeFiltros();
}

function abrirFiltrosDeRecetas() {
  ocultarAviso();
  porId("filtro-presupuesto").value = vistaDeRecetas.filtros.presupuesto === null ?
    "" : formatearNumero(vistaDeRecetas.filtros.presupuesto);
  pintarFiltrosDeRecetas();
  abrirMenu("filtros-recetas", "boton-filtros-recetas");
}

function alternarAlergenoOculto(id) {
  const ocultos = vistaDeRecetas.filtros.alergenos;
  const posicion = ocultos.indexOf(id);
  if (posicion >= 0) {
    ocultos.splice(posicion, 1);
  } else {
    ocultos.push(id);
  }
}

function aplicarFiltrosDeRecetas() {
  vistaDeRecetas.visibles = RECETAS_POR_TANDA;
  renderizar();
}

/* "valor": "campo:opción". Volver a tocar lo elegido en salud o tipo lo quita */
function elegirFiltroDeReceta(valor) {
  const partes = valor.split(":");
  const campo = partes[0];
  const opcion = partes[1];
  const filtros = vistaDeRecetas.filtros;
  if (campo === "orden") {
    vistaDeRecetas.orden = opcion;
  } else if (campo === "casilla") {
    filtros[opcion] = !filtros[opcion];
  } else if (campo === "alergeno") {
    alternarAlergenoOculto(opcion);
  } else if (campo === "tiempo") {
    filtros.tiempo = Number(opcion) || null;
  } else {
    filtros[campo] = filtros[campo] === opcion ? null : opcion;
  }
  aplicarFiltrosDeRecetas();
}

/* Vacío o a medio escribir: sin tope */
function alEscribirPresupuestoDeRecetas() {
  const escrito = porId("filtro-presupuesto").value.trim();
  vistaDeRecetas.filtros.presupuesto = PATRON_DE_PRESUPUESTO.test(escrito) ? Number(escrito.replace(",", ".")) : null;
  aplicarFiltrosDeRecetas();
}

function enviarPresupuestoDeRecetas(evento) {
  evento.preventDefault();
  porId("filtro-presupuesto").blur();
}

function cambiarPersonasDeFiltro(paso) {
  vistaDeRecetas.filtros.personas += Number(paso);
  aplicarFiltrosDeRecetas();
}

function quitarFiltrosDeRecetas() {
  const personas = vistaDeRecetas.filtros.personas;
  vistaDeRecetas.filtros = filtrosDeRecetasDePartida();
  vistaDeRecetas.filtros.personas = personas;
  porId("filtro-presupuesto").value = "";
  aplicarFiltrosDeRecetas();
}

/* ---------- Ficha ---------- */
function textoDeCantidadDeReceta(linea) {
  if (linea.unidad === "al gusto") { return "al gusto"; }
  const cantidad = linea.unidad === "ud" ? Math.round(linea.cantidad * 10) / 10 : Math.round(linea.cantidad);
  return formatearNumero(cantidad) + " " + linea.unidad;
}

/* { texto, clase } de cómo está cada ingrediente; "porApuntar" dice si todavía no está en la lista */
function estadoDeIngrediente(linea, porApuntar, conPrecios) {
  if (linea.estado === "basico") { return { texto: "Básico", clase: "basico" }; }
  if (linea.estado === "casa") {
    return { texto: linea.comprobar ? "En casa: comprueba cantidad" : "En casa", clase: "casa" };
  }
  if (linea.opcional) { return { texto: "Si quieres", clase: "basico" }; }
  let texto = porApuntar ? "Falta" : "En la lista";
  if (conPrecios) { texto += linea.coste === null ? " · sin precio" : " · " + formatearPrecio(linea.coste); }
  return { texto: texto, clase: "falta" };
}

function crearFilaDeIngrediente(linea, porApuntar, conPrecios, conTienda) {
  const estado = estadoDeIngrediente(linea, porApuntar, conPrecios);
  const fila = crear("li", "receta-ingrediente");
  const opcional = linea.opcional ? " (opcional)" : "";
  fila.append(crear("span", "", linea.ingrediente.nombre + opcional + " · " + textoDeCantidadDeReceta(linea)),
    crear("span", "receta-estado " + estado.clase, estado.texto));
  if (linea.tienda && conTienda) { fila.appendChild(crearMarcaTienda(linea.tienda, true)); }
  return fila;
}

/* Con un solo súper la tienda se dice una vez, arriba; con varios, en cada línea */
function hayVariosSupers(evaluacion) {
  let primera = "";
  for (let i = 0; i < evaluacion.lineas.length; i++) {
    const tienda = evaluacion.lineas[i].tienda;
    if (!tienda) { continue; }
    if (primera === "") { primera = tienda; } else if (tienda !== primera) { return true; }
  }
  return false;
}

function crearIngredientesDeFicha(evaluacion, porApuntar) {
  const lista = crear("ul", "receta-ingredientes");
  const conTienda = hayVariosSupers(evaluacion);
  for (let i = 0; i < evaluacion.lineas.length; i++) {
    const linea = evaluacion.lineas[i];
    lista.appendChild(crearFilaDeIngrediente(linea, porApuntar.includes(linea.id), evaluacion.conPrecios, conTienda));
  }
  return lista;
}

/* "Compras X € · Usas Y €" en el súper elegido, o por qué no hay dinero */
function crearCosteDeFicha(evaluacion) {
  const elegido = superDeLaFicha();
  if (!evaluacion.conPrecios) { return crear("p", "nota", textoDeEstadoDePrecios(elegido, null)); }
  const compras = evaluacion.sinPrecio > 0 ? "Compras desde " : "Compras ";
  const usas = evaluacion.usasIncompleto ? " · Usas desde " : " · Usas ";
  const caja = crear("div", "receta-coste");
  caja.appendChild(crear("p", "receta-coste-total",
    compras + formatearPrecio(evaluacion.compras) + usas + formatearPrecio(evaluacion.usas) +
      textoPorRacion(evaluacion, vistaDeRecetas.personas)));
  if (elegido === SUPER_COMPARAR) {
    caja.append(...crearBloqueDeReparto(evaluacion.reparto, false));
    return caja;
  }
  const sinPrecio = evaluacion.sinPrecio > 0 ? " · sin precio: " + evaluacion.sinPrecio : "";
  const estado = textoDeEstadoDeCatalogo(cadenaDeCatalogo(elegido));
  caja.appendChild(crear("p", "meta", ("En " + elegido + sinPrecio + ". " + estado).trim()));
  return caja;
}

/* kcal y proteína por ración y sus etiquetas; nada si no se pueden estimar */
function crearNutricionDeFicha(receta) {
  const nutricion = nutricionDeReceta(receta);
  if (nutricion === null) { return []; }
  const caja = crear("div", "receta-nutricion");
  caja.appendChild(crear("p", "", "Por ración (estimado): " + Math.round(nutricion.kcal / 10) * 10 + " kcal · " +
    Math.round(nutricion.proteina) + " g de proteína"));
  if (esAltaEnProteina(nutricion)) { caja.appendChild(crear("span", "plato-etiqueta", "Alto en proteína")); }
  if (tieneMasFibra(nutricion)) { caja.appendChild(crear("span", "plato-etiqueta", "Más fibra")); }
  return [caja];
}

function crearPasosDeFicha(receta) {
  const pasos = crear("ol", "pasos");
  for (let i = 0; i < receta.pasos.length; i++) {
    pasos.appendChild(crear("li", "", receta.pasos[i]));
  }
  return pasos;
}

function textoDeAlergenos(receta) {
  if (sinIngredientes(receta)) { return "No sabemos qué alérgenos lleva. Revisa las etiquetas."; }
  const ids = alergenosDeReceta(receta);
  const nombres = [];
  for (let i = 0; i < ids.length; i++) {
    nombres.push(buscarPorId(ALERGENOS_DE_RECETA, ids[i]).nombre.toLowerCase());
  }
  let lleva = nombres.length > 0 ? "Lleva: " + nombres.join(", ") + "." : "No vemos alérgenos en sus ingredientes.";
  if (puedeFaltarleAlgo(receta)) { lleva += " Puede faltar algún ingrediente."; }
  return lleva + " Revisa las etiquetas.";
}

/* Sin súper elegido no hay dinero del que hablar */
function evaluacionDeFicha() {
  return evaluarReceta(recetaPorId(vistaDeRecetas.abierta), vistaDeRecetas.personas,
    casaPorIngrediente(INGREDIENTES_DE_RECETA), preciosDeSuper(superDeLaFicha()));
}

function pintarBotonDeFicha(evaluacion, total) {
  const boton = porId("receta-anadir");
  boton.hidden = sinIngredientes(evaluacion.receta);
  boton.disabled = total === 0;
  if (total > 0) {
    boton.textContent = "Añadir lo que falta (" + total + ")";
  } else {
    boton.textContent = evaluacion.faltan === 0 ? "Lo tienes todo" : "Ya está en la lista";
  }
}

/* Cocinar sin pasos no tiene sentido; sin ningún botón, sobra el pie */
function pintarPieDeFicha(evaluacion, total) {
  pintarBotonDeFicha(evaluacion, total);
  porId("receta-cocinar").hidden = evaluacion.receta.pasos.length === 0;
  porId("receta-pie").hidden = porId("receta-cocinar").hidden && porId("receta-anadir").hidden;
}

/* Las personas, el coste y los ingredientes: nada si no se sabe lo que lleva */
function crearCantidadesDeFicha(evaluacion, porApuntar) {
  if (sinIngredientes(evaluacion.receta)) { return []; }
  const personas = crear("div", "recetas-personas");
  personas.id = "receta-personas";
  const conCoste = superDeLaFicha() && !puedeFaltarleAlgo(evaluacion.receta);
  const coste = conCoste ? [crearCosteDeFicha(evaluacion)] : [];
  return [personas, ...coste, crearIngredientesDeFicha(evaluacion, porApuntar)];
}

function crearZonaDePasos(receta) {
  return receta.pasos.length > 0 ? [crear("h3", "receta-subtitulo", "Pasos"), crearPasosDeFicha(receta)] : [];
}

function crearResumenDeFicha(receta) {
  const texto = textoDeReceta(receta);
  return texto ? [crear("p", "nota", texto)] : [];
}

function pintarFichaDeReceta() {
  const evaluacion = evaluacionDeFicha();
  const receta = evaluacion.receta;
  const lineas = lineasPorApuntar(evaluacion);
  const porApuntar = [];
  for (let i = 0; i < lineas.length; i++) {
    porApuntar.push(lineas[i].id);
  }
  porId("receta-titulo").textContent = receta.nombre;
  porId("receta-favorita").replaceChildren(crearEstrellaDeReceta(receta));
  const portada = crearImagenDeReceta(receta, false);
  portada.classList.add("receta-portada");
  porId("receta-cuerpo").replaceChildren(portada, ...crearResumenDeFicha(receta), ...crearOpinionDeFicha(receta),
    ...crearNutricionDeFicha(receta), ...crearCantidadesDeFicha(evaluacion, porApuntar), ...crearZonaDePasos(receta),
    crear("p", "receta-alergenos", textoDeAlergenos(receta)), crearBotonesDeFotoDeReceta(receta),
    ...crearZonaDeRecetaPropia(receta), ...crearCreditoDeFicha(receta));
  if (porId("receta-personas")) { pintarPersonas("receta-personas", "cambiarPersonasDeReceta", vistaDeRecetas.personas); }
  pintarPieDeFicha(evaluacion, lineas.length);
}

/* "foco": lo que lo tendrá al cerrarla */
function abrirFichaDeReceta(id, personas, foco) {
  ocultarAviso();
  vistaDeRecetas.abierta = id;
  vistaDeRecetas.personas = personas;
  vistaDeRecetas.foco = foco;
  pintarFichaDeReceta();
  porId("receta").showModal();
  llevarAvisoA(porId("receta"));
  porId("receta-desliza").scrollTop = 0;
  porId("receta-titulo").focus();
}

function abrirReceta(id) {
  abrirFichaDeReceta(id, vistaDeRecetas.filtros.personas, "abrirReceta-" + id);
}

function cambiarPersonasDeReceta(paso) {
  vistaDeRecetas.personas += Number(paso);
  renderizar();
}

/* El súper en el que se apunta: el de la semana o, con "Más baratas", el mirado. Al comparar, cada cosa trae el suyo */
function tiendaDeLaFicha() {
  if (vistaDeRecetas.modo !== MENU_SEMANAL && !ordenandoPorBaratas()) { return ""; }
  return superDeLaFicha() === SUPER_COMPARAR ? "" : superDeLaFicha();
}

/* Un solo Deshacer para todo lo apuntado */
function anadirLoQueFaltaDeReceta() {
  const evaluacion = evaluacionDeFicha();
  const copia = iniciarCambio();
  const lineas = apuntarLoQueFalta(evaluacion, tiendaDeLaFicha());
  terminarCambio();
  mostrarAviso("Añadido a la lista", lineas, copia);
  porId("receta-titulo").focus();
}

function alCerrarFichaDeReceta() {
  devolverAviso();
  const tarjeta = porId("vista-recetas").querySelector('[data-foco="' + vistaDeRecetas.foco + '"]');
  vistaDeRecetas.abierta = null;
  if (tarjeta && !document.querySelector("dialog[open]")) { tarjeta.focus({ preventScroll: true }); }
}

/* Otro móvil ha podido borrar la que se está viendo */
function cerrarHojasDeRecetaBorrada() {
  if (!vistaDeRecetas.abierta || recetaPorId(vistaDeRecetas.abierta)) { return; }
  const hojas = ["cocinar", "hecho", "colecciones", "receta"];
  for (let i = 0; i < hojas.length; i++) {
    if (porId(hojas[i]).open) { cerrarHoja(hojas[i]); }
  }
}

/* Las hojas abiertas se ponen al día con cada repintado (un Deshacer, un precio que llega…) */
function renderizarHojasDeRecetas() {
  cerrarHojasDeRecetaBorrada();
  const abierta = Boolean(vistaDeRecetas.abierta && recetaPorId(vistaDeRecetas.abierta));
  if (abierta && porId("receta").open) { pintarFichaDeReceta(); }
  if (abierta && porId("colecciones").open) { pintarColecciones(); }
  if (porId("filtros-recetas").open) { pintarFiltrosDeRecetas(); }
  renderizarHojasDeSemana();
}
