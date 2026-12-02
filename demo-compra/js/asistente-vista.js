"use strict";
/* El asistente del menú: una pregunta por pantalla, con su barra de progreso, y la breve preparación */

const SUPERS_DEL_ASISTENTE = ["mercadona", "ahorramas", "dia", "carrefour"];
const PRESUPUESTO_AL_PONER_TOPE = 7000;
const TIEMPOS_DEL_MENU = [
  { id: 0, nombre: "Sin límite" }, { id: 30, nombre: "30 min" }, { id: 45, nombre: "45 min" }, { id: 60, nombre: "1 hora" }
];
const COMIDAS_QUE_SE_PLANIFICAN = [
  { id: "comida", nombre: "Comidas", comidas: ["comida"] }, { id: "cena", nombre: "Cenas", comidas: ["cena"] },
  { id: "ambas", nombre: "Las dos", comidas: ["comida", "cena"] }
];
/* Atajos de "No nos gusta"; el resto sale buscando */
const NO_GUSTA_FRECUENTE = [
  "champinon", "cebolla", "pimiento-verde", "tomate", "aceitunas", "berenjena", "calabacin", "coliflor", "brocoli",
  "espinaca", "huevo", "atun-lata", "gambas", "mejillon", "calamar", "tofu"
];
const DIBUJOS_DE_APARATO = {
  fuego: "M4 14h16v6H4zM7 17h.01M11 17h.01M12 3c3 3 3 7 0 7s-3-3 0-7",
  horno: "M4 4h16v16H4zM4 9h16M8 6.5h.01M12 6.5h.01M7 12h10v5H7z",
  microondas: "M3 6h18v12H3zM6 9h9v6H6zM18 10h.01M18 14h.01",
  freidora: "M6 8h12l-1 12H7zM9 8V5h6v3M9 13h6"
};
const ESPERA_MINIMA = 600;
const PAUSA_ENTRE_MIRADAS = 300;
const ESPERA_MAXIMA_DE_PRECIOS = 10000;

/* "prefs": el borrador. No se guarda nada hasta el final */
const asistente = { paso: 0, prefs: null, temporizador: null, desde: 0 };

/* Cada paso: lo que se pregunta, cómo se pinta y cuándo se puede seguir */
const PASOS_DEL_ASISTENTE = [
  { titulo: "¿Dónde hacéis la compra?", nota: "Comparar usa el precio más bajo de cada cosa.", pintar: pintarPasoDeSuper },
  { titulo: "¿Cuánto a la semana?", nota: "Y para cuántas personas cocináis.", pintar: pintarPasoDePresupuesto },
  { titulo: "¿Qué días cocináis?", nota: "Podéis cambiarlo cuando queráis.", pintar: pintarPasoDeDias, listo: hayDiasElegidos },
  { titulo: "¿Qué os importa más?", nota: "Podéis elegir varias o ninguna.", pintar: pintarPasoDePrioridades },
  { titulo: "¿Qué tenéis en la cocina?", nota: "Solo saldrá lo que podáis hacer.", pintar: pintarPasoDeAparatos, listo: hayAparatos },
  { titulo: "¿Cómo coméis?", nota: "Las recetas que no encajen no saldrán.", pintar: pintarPasoDeDieta },
  { titulo: "¿Algo que no os guste?", nota: "No saldrá ninguna receta que lo lleve.", pintar: pintarPasoDeNoGusta }
];

function abrirAsistente() {
  ocultarAviso();
  const guardadas = preferenciasGuardadas();
  asistente.prefs = guardadas || preferenciasDePartida();
  if (!guardadas && superDeRecetas() !== SUPER_COMPARAR) {
    asistente.prefs.cadena = cadenaDeTienda(superDeRecetas());
  }
  asistente.paso = 0;
  porId("asistente-buscar").value = "";
  pintarAsistente();
  porId("asistente").showModal();
  porId("asistente-titulo").focus();
}

function cadenaDeTienda(tienda) {
  const posicion = posicionPor(CADENAS_EXTERNAS, "tienda", tienda);
  return posicion >= 0 ? CADENAS_EXTERNAS[posicion].id : "";
}

function pintarAsistente() {
  const preparando = asistente.paso === PASOS_DEL_ASISTENTE.length;
  porId("asistente-presupuesto").hidden = true;
  porId("asistente-buscador").hidden = true;
  porId("asistente-preparando").hidden = !preparando;
  porId("asistente-atras").hidden = preparando || asistente.paso === 0;
  porId("asistente-pie").hidden = preparando;
  porId("asistente-progreso").max = PASOS_DEL_ASISTENTE.length;
  porId("asistente-progreso").value = Math.min(asistente.paso + 1, PASOS_DEL_ASISTENTE.length);
  porId("asistente-cuerpo").replaceChildren();
  if (preparando) {
    porId("asistente-titulo").textContent = "Preparando vuestro menú";
    porId("asistente-nota").textContent = "";
    return;
  }
  const paso = PASOS_DEL_ASISTENTE[asistente.paso];
  porId("asistente-titulo").textContent = paso.titulo;
  porId("asistente-nota").textContent = paso.nota;
  paso.pintar(porId("asistente-cuerpo"));
  const seguir = porId("asistente-seguir");
  seguir.textContent = asistente.paso === PASOS_DEL_ASISTENTE.length - 1 ? "Crear mi menú" : "Continuar";
  seguir.disabled = Boolean(paso.listo) && !paso.listo();
}

function irAPasoDelAsistente(paso) {
  asistente.paso = paso;
  pintarAsistente();
  porId("asistente-desliza").scrollTop = 0;
  porId("asistente-titulo").focus();
}

function seguirAsistente() {
  if (asistente.paso === PASOS_DEL_ASISTENTE.length - 1) {
    prepararMenuDelAsistente();
  } else {
    irAPasoDelAsistente(asistente.paso + 1);
  }
}

function volverEnAsistente() {
  irAPasoDelAsistente(asistente.paso - 1);
}

/* El foco se queda en lo que se acaba de tocar */
function repintarPasoDelAsistente() {
  const clave = document.activeElement ? document.activeElement.dataset.foco : null;
  pintarAsistente();
  if (!clave) { return; }
  const mismo = porId("asistente").querySelector('[data-foco="' + clave + '"]');
  if (mismo) { mismo.focus({ preventScroll: true }); }
}

function alternarEn(lista, valor) {
  const posicion = lista.indexOf(valor);
  if (posicion >= 0) {
    lista.splice(posicion, 1);
  } else {
    lista.push(valor);
  }
}

function crearGrupoDeFichas(nombre, accion, opciones, pulsada) {
  const grupo = crear("div", "filtro-fichas");
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", nombre);
  for (let i = 0; i < opciones.length; i++) {
    grupo.appendChild(crearFicha(accion, String(opciones[i].id), opciones[i].nombre, pulsada(opciones[i].id)));
  }
  return grupo;
}

/* ---------- 1. Súper ---------- */
function pintarPasoDeSuper(cuerpo) {
  const rejilla = crear("div", "asistente-supers");
  const comparar = crearBoton("asistente-super asistente-comparar", "elegirSuperDelMenu", SUPER_COMPARAR);
  comparar.setAttribute("aria-pressed", String(asistente.prefs.cadena === SUPER_COMPARAR));
  comparar.append(crear("span", "", "Comparar (más barato)"), crear("span", "meta", "Mercadona, Día y Ahorramás"));
  rejilla.appendChild(comparar);
  for (let i = 0; i < SUPERS_DEL_ASISTENTE.length; i++) {
    const cadena = SUPERS_DEL_ASISTENTE[i];
    const boton = crearBoton("asistente-super", "elegirSuperDelMenu", cadena);
    boton.setAttribute("aria-pressed", String(asistente.prefs.cadena === cadena));
    boton.appendChild(crearMarcaTienda(tiendaDeCadena(cadena), false));
    if (!CADENAS_CON_PRECIOS.includes(cadena)) { boton.appendChild(crear("span", "meta", "Sin precios")); }
    rejilla.appendChild(boton);
  }
  cuerpo.appendChild(rejilla);
}

function elegirSuperDelMenu(cadena) {
  asistente.prefs.cadena = cadena;
  repintarPasoDelAsistente();
}

/* ---------- 2. Presupuesto y personas ---------- */
function pintarCifraDePresupuesto() {
  const centimos = asistente.prefs.presupuesto;
  porId("asistente-cifra").textContent = centimos === null ? "Sin tope" : centimos / 100 + " €";
}

function pintarPasoDePresupuesto(cuerpo) {
  porId("asistente-presupuesto").hidden = false;
  const deslizador = porId("asistente-deslizador");
  deslizador.disabled = asistente.prefs.presupuesto === null;
  if (asistente.prefs.presupuesto !== null) { deslizador.value = String(asistente.prefs.presupuesto / 100); }
  pintarCifraDePresupuesto();
  porId("asistente-sin-tope").setAttribute("aria-pressed", String(asistente.prefs.presupuesto === null));
  if (!puedeHaberPrecios(asistente.prefs.cadena)) {
    cuerpo.appendChild(crear("p", "nota", "Sin precios de este súper. No podremos contar el presupuesto."));
  }
  const personas = crear("div", "recetas-personas");
  personas.id = "asistente-personas";
  cuerpo.append(crear("h3", "", "Cocináis para"), personas);
  pintarPersonas("asistente-personas", "cambiarPersonasDelMenu", asistente.prefs.personas);
}

function puedeHaberPrecios(cadena) {
  return cadena === SUPER_COMPARAR || CADENAS_CON_PRECIOS.includes(cadena);
}

function alMoverElPresupuesto() {
  asistente.prefs.presupuesto = Number(porId("asistente-deslizador").value) * 100;
  pintarCifraDePresupuesto();
}

function alternarSinTope() {
  asistente.prefs.presupuesto = asistente.prefs.presupuesto === null ? PRESUPUESTO_AL_PONER_TOPE : null;
  pintarAsistente();
}

function cambiarPersonasDelMenu(paso) {
  asistente.prefs.personas += Number(paso);
  repintarPasoDelAsistente();
}

/* ---------- 3. Días ---------- */
/* Los días con algo planificado y qué comidas son */
function diasElegidos() {
  const dias = [];
  for (let i = 0; i < asistente.prefs.huecos.length; i++) {
    const dia = asistente.prefs.huecos[i].split(".")[0];
    if (!dias.includes(dia)) { dias.push(dia); }
  }
  return dias;
}

function comidasElegidas() {
  const huecos = asistente.prefs.huecos.join(" ");
  const conComida = huecos.includes(".comida");
  if (conComida && huecos.includes(".cena")) { return "ambas"; }
  return conComida ? "comida" : "cena";
}

function ponerHuecos(dias, cuales) {
  const comidas = buscarPorId(COMIDAS_QUE_SE_PLANIFICAN, cuales).comidas;
  const huecos = [];
  for (let i = 0; i < DIAS_DEL_MENU.length; i++) {
    for (let j = 0; j < comidas.length && dias.includes(DIAS_DEL_MENU[i].id); j++) {
      huecos.push(DIAS_DEL_MENU[i].id + "." + comidas[j]);
    }
  }
  asistente.prefs.huecos = huecos;
}

function hayDiasElegidos() {
  return asistente.prefs.huecos.length > 0;
}

function pintarPasoDeDias(cuerpo) {
  const cuales = comidasElegidas();
  const segmentos = crear("div", "segmentado");
  for (let i = 0; i < COMIDAS_QUE_SE_PLANIFICAN.length; i++) {
    const opcion = COMIDAS_QUE_SE_PLANIFICAN[i];
    const segmento = crearBoton("segmento", "elegirComidasDelMenu", opcion.id, opcion.nombre);
    segmento.setAttribute("aria-pressed", String(cuales === opcion.id));
    segmentos.appendChild(segmento);
  }
  const dias = crear("div", "asistente-dias");
  const elegidos = diasElegidos();
  for (let i = 0; i < DIAS_DEL_MENU.length; i++) {
    const ficha = crearFicha("alternarDiaDelMenu", DIAS_DEL_MENU[i].id, DIAS_DEL_MENU[i].corto,
      elegidos.includes(DIAS_DEL_MENU[i].id));
    ficha.setAttribute("aria-label", DIAS_DEL_MENU[i].nombre);
    dias.appendChild(ficha);
  }
  const cuantos = crear("p", "asistente-cuenta", textoDePlatos(asistente.prefs.huecos.length) + " a la semana");
  cuantos.setAttribute("role", "status");
  cuerpo.append(segmentos, dias, cuantos);
}

/* Sin ningún día se perdería la elección de comidas: se recuerda poniendo todos */
function elegirComidasDelMenu(cuales) {
  const dias = diasElegidos();
  ponerHuecos(dias.length > 0 ? dias : ["lun", "mar", "mie", "jue", "vie"], cuales);
  repintarPasoDelAsistente();
}

/* Solo cambia ese día: los demás conservan las comidas que tuvieran */
function alternarDiaDelMenu(dia) {
  const comidas = buscarPorId(COMIDAS_QUE_SE_PLANIFICAN, comidasElegidas()).comidas;
  const huecos = asistente.prefs.huecos;
  const estaba = diasElegidos().includes(dia);
  for (let i = huecos.length - 1; i >= 0; i--) {
    if (huecos[i].startsWith(dia + ".")) { huecos.splice(i, 1); }
  }
  for (let i = 0; i < comidas.length && !estaba; i++) {
    huecos.push(dia + "." + comidas[i]);
  }
  repintarPasoDelAsistente();
}

/* ---------- 4. Prioridades ---------- */
/* "Saludable" es el nivel; las demás, la lista de lo que importa */
function importaAlMenu(id) {
  return id === "sano" ? asistente.prefs.sano === "muy" : asistente.prefs.importa.includes(id);
}

function pintarPasoDePrioridades(cuerpo) {
  const visibles = [];
  for (let i = 0; i < PRIORIDADES_DEL_MENU.length; i++) {
    if (PRIORIDADES_DEL_MENU[i].visible) { visibles.push(PRIORIDADES_DEL_MENU[i]); }
  }
  function tieneEseTiempo(id) { return (asistente.prefs.maximoMinutos || 0) === id; }
  const fichas = crearGrupoDeFichas("Qué os importa", "alternarPrioridad", visibles, importaAlMenu);
  cuerpo.appendChild(fichas);
  if (!puedeHaberPrecios(asistente.prefs.cadena) || !estaSincronizado()) {
    fichas.querySelector('[data-valor="barato"]').disabled = true;
    cuerpo.appendChild(crear("p", "meta", "«Más barato» necesita precios."));
  }
  cuerpo.append(crear("p", "meta", "Lo saludable y la proteína son estimaciones por ración. No es consejo médico."),
    crear("h3", "", "Tiempo máximo para cocinar"),
    crearGrupoDeFichas("Tiempo máximo", "elegirTiempoDelMenu", TIEMPOS_DEL_MENU, tieneEseTiempo));
}

function alternarPrioridad(id) {
  if (id === "sano") {
    asistente.prefs.sano = asistente.prefs.sano === "muy" ? "equilibrada" : "muy";
  } else {
    alternarEn(asistente.prefs.importa, id);
  }
  repintarPasoDelAsistente();
}

function elegirTiempoDelMenu(minutos) {
  asistente.prefs.maximoMinutos = Number(minutos) || null;
  repintarPasoDelAsistente();
}

/* ---------- 5. Aparatos ---------- */
function hayAparatos() {
  return asistente.prefs.aparatos.length > 0;
}

function pintarPasoDeAparatos(cuerpo) {
  const rejilla = crear("div", "asistente-aparatos");
  for (let i = 0; i < APARATOS_DEL_MENU.length; i++) {
    const aparato = APARATOS_DEL_MENU[i];
    const boton = crearBoton("asistente-super", "alternarAparato", aparato.id);
    boton.setAttribute("aria-pressed", String(asistente.prefs.aparatos.includes(aparato.id)));
    boton.append(crearIcono(DIBUJOS_DE_APARATO[aparato.id], 48), crear("span", "", aparato.nombre));
    rejilla.appendChild(boton);
  }
  cuerpo.appendChild(rejilla);
}

function alternarAparato(id) {
  alternarEn(asistente.prefs.aparatos, id);
  repintarPasoDelAsistente();
}

/* ---------- 6. Cómo coméis ---------- */
function pintarPasoDeDieta(cuerpo) {
  function sigueDieta(id) { return asistente.prefs.dietas.includes(id); }
  function seEvita(id) { return asistente.prefs.evitar.includes(id); }
  cuerpo.append(crearGrupoDeFichas("Cómo coméis", "alternarDieta", DIETAS_DEL_MENU, sigueDieta),
    crear("p", "meta", "La carne picada se quita sin cerdo y sin ternera: suele ser mezcla."),
    crear("h3", "", "Ocultar las que llevan…"),
    crearGrupoDeFichas("Ocultar las que llevan", "alternarAlergenoDelMenu", ALERGENOS_QUE_SE_EVITAN, seEvita),
    crear("p", "asistente-advertencia",
      "Es orientativo y no sirve para alergias ni celiaquía: revisad siempre las etiquetas."));
}

function alternarDieta(id) {
  alternarEn(asistente.prefs.dietas, id);
  repintarPasoDelAsistente();
}

function alternarAlergenoDelMenu(id) {
  alternarEn(asistente.prefs.evitar, id);
  repintarPasoDelAsistente();
}

/* ---------- 7. No nos gusta ---------- */
/* Sin buscar: lo elegido y los atajos. Buscando: los ingredientes que casan */
function ingredientesQueSeOfrecen(buscado) {
  let ids = asistente.prefs.noGusta.concat(NO_GUSTA_FRECUENTE);
  if (buscado) {
    ids = [];
    const todos = Object.keys(INGREDIENTES_DE_RECETA);
    for (let i = 0; i < todos.length; i++) {
      const ingrediente = INGREDIENTES_DE_RECETA[todos[i]];
      if (!ingrediente.basico && contieneTexto(ingrediente.nombre, buscado)) { ids.push(todos[i]); }
    }
  }
  const opciones = [];
  for (let i = 0; i < ids.length; i++) {
    if (ids.indexOf(ids[i]) === i && INGREDIENTES_DE_RECETA[ids[i]]) {
      opciones.push({ id: ids[i], nombre: INGREDIENTES_DE_RECETA[ids[i]].nombre });
    }
  }
  return opciones;
}

function pintarPasoDeNoGusta(cuerpo) {
  porId("asistente-buscador").hidden = false;
  function noGusta(id) { return asistente.prefs.noGusta.includes(id); }
  const opciones = ingredientesQueSeOfrecen(porId("asistente-buscar").value.trim());
  cuerpo.appendChild(opciones.length > 0 ?
    crearGrupoDeFichas("Ingredientes", "alternarNoGusta", opciones, noGusta) :
    crear("p", "vacio", "Ninguna receta lleva eso."));
}

function alternarNoGusta(id) {
  if (asistente.prefs.noGusta.length < MAXIMO_DE_NO_GUSTA || asistente.prefs.noGusta.includes(id)) {
    alternarEn(asistente.prefs.noGusta, id);
  }
  repintarPasoDelAsistente();
}

/* ---------- Preparar ---------- */
/* Solo se espera de verdad a que lleguen los precios del súper elegido */
function faltanPorLlegarLosPrecios(cadena) {
  if (!puedeHaberPrecios(cadena) || !estaSincronizado()) { return false; }
  const precios = preciosDeCadena(cadena);
  if (cadena === SUPER_COMPARAR) { return faltaPorLlegarAlgunCatalogo(); }
  return precios === null && !catalogos.fallidos[cadena] && !catalogos.cargados[cadena];
}

function textoDeLaPreparacion() {
  const cadena = asistente.prefs.cadena;
  if (!faltanPorLlegarLosPrecios(cadena)) { return "Ajustándolo a lo que habéis elegido…"; }
  return "Descargando los precios de " + (cadena === SUPER_COMPARAR ? "los súper" : tiendaDeCadena(cadena)) + "…";
}

function prepararMenuDelAsistente() {
  irAPasoDelAsistente(PASOS_DEL_ASISTENTE.length);
  asistente.desde = Date.now();
  porId("asistente-preparando-texto").textContent = textoDeLaPreparacion();
  asistente.temporizador = setTimeout(mirarSiYaSePuedeCrear, ESPERA_MINIMA);
}

function mirarSiYaSePuedeCrear() {
  const tardando = Date.now() - asistente.desde < ESPERA_MAXIMA_DE_PRECIOS;
  if (tardando && faltanPorLlegarLosPrecios(asistente.prefs.cadena)) {
    asistente.temporizador = setTimeout(mirarSiYaSePuedeCrear, PAUSA_ENTRE_MIRADAS);
    return;
  }
  terminarAsistente();
}

/* Las preferencias y el menú nuevo entran en un mismo cambio, con un solo Deshacer */
function terminarAsistente() {
  asistente.temporizador = null;
  const lunes = lunesALaVista();
  vistaDeSemana.lunes = lunes;
  escribirGuardado(CLAVE_SUPER_DE_RECETAS,
    asistente.prefs.cadena === SUPER_COMPARAR ? SUPER_COMPARAR : tiendaDeSuper(asistente.prefs.cadena));
  const copia = iniciarCambio();
  guardarPreferencias(asistente.prefs);
  const menu = ponerMenuNuevo(lunes, semanaGuardada(lunes).regeneraciones);
  cerrarHoja("asistente");
  terminarCambio();
  porId("contenido").scrollTop = 0;
  enfocarEncabezado();
  mostrarAviso("Menú preparado", lineasDeAviso(menu), copia);
}

/* Cerrar a medias no guarda nada */
function alCerrarAsistente() {
  clearTimeout(asistente.temporizador);
  asistente.temporizador = null;
}
