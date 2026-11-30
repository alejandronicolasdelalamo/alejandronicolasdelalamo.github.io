"use strict";
/* Recetas → Semana en pantalla: el resumen, las tarjetas de cada día, las acciones de un plato y su lista */

const ICONO_ANTERIOR = "M15 6l-6 6 6 6";
const ICONO_SIGUIENTE = "M9 6l6 6-6 6";
const ICONO_PREFERENCIAS = "M4 7h10M18 7h2M16 5v4M4 17h2M10 17h10M8 15v4";
const ICONO_TRES_PUNTOS = "M5 12h.01M12 12h.01M19 12h.01";
const RADIO_DEL_ANILLO = 42;
const MAXIMO_DE_ETIQUETAS = 2;
const ETIQUETA_DE_FIJADO = "Fijado";
const ETIQUETA_DE_SOBRAS = "Sobras";
/* "lunes": la semana que se mira (null: la que toque). "rechazadas": lo ya cambiado de cada hueco */
const vistaDeSemana = { lunes: null, rechazadas: {}, platoAbierto: null };

/* ---------- Qué semana ---------- */
function lunesDeHoy() {
  return lunesDe(sumarDias(0));
}

function tienePlatosPorDelante(lunes) {
  const hoy = sumarDias(0);
  const platos = platosDeLaSemana(lunes);
  for (let i = 0; i < platos.length; i++) {
    if (platos[i].fecha >= hoy) { return true; }
  }
  return false;
}

/* La que tenga platos por delante; sin menú, esta hasta el jueves y la siguiente a partir del viernes */
function semanaQueToca() {
  const esta = lunesDeHoy();
  const siguiente = sumarDias(7, esta);
  if (tienePlatosPorDelante(esta)) { return esta; }
  if (tienePlatosPorDelante(siguiente)) { return siguiente; }
  return diasHasta(sumarDias(4, esta)) > 0 ? esta : siguiente;
}

function lunesALaVista() {
  const esta = lunesDeHoy();
  const elegido = vistaDeSemana.lunes;
  return elegido === esta || elegido === sumarDias(7, esta) ? elegido : semanaQueToca();
}

/* Desde qué día se planifica: los ya pasados no se tocan */
function desdeCuando(lunes) {
  const hoy = sumarDias(0);
  return hoy > lunes ? hoy : lunes;
}

/* ---------- Súper y contexto ---------- */
function preferenciasDeAhora() {
  return preferenciasGuardadas() || preferenciasDePartida();
}

function cadenaDeLaSemana(lunes) {
  return semanaGuardada(lunes).cadena || preferenciasDeAhora().cadena;
}

/* null mientras no haya catálogo con precios de ese súper (o, al comparar, de ninguno) */
function preciosDeCadena(cadena) {
  if (cadena === SUPER_COMPARAR) { return estaSincronizado() ? preciosAlComparar() : null; }
  if (!CADENAS_CON_PRECIOS.includes(cadena) || !estaSincronizado()) { return null; }
  asegurarCatalogo(cadena);
  return preciosDeIngredientes(cadena);
}

function contextoDeLaSemana(lunes, prefs) {
  return contextoDelMenu(prefs, casaPorIngrediente(INGREDIENTES_DE_RECETA), preciosDeCadena(cadenaDeLaSemana(lunes)),
    idsDeRecetasFavoritas());
}

/* Por qué no hay dinero que enseñar, o "" */
function textoSinPrecios(cadena) {
  if (!cadena) { return "Sin súper elegido: no hay precios."; }
  if (cadena === SUPER_COMPARAR) { return textoDeEstadoDeComparar(null); }
  const tienda = tiendaDeCadena(cadena);
  if (!CADENAS_CON_PRECIOS.includes(cadena)) { return "Sin precios de " + tienda + "."; }
  if (!estaSincronizado()) { return "Los precios se ven al conectar con la familia."; }
  if (catalogos.fallidos[cadena]) { return "Sin conexión: sin precios."; }
  return catalogos.cargados[cadena] ? "Todavía no hay precios publicados." : "Descargando precios…";
}

/* La tienda en la que apuntar lo de ese súper; al comparar, cada cosa trae la suya */
function tiendaDeSuper(cadena) {
  return cadena && cadena !== SUPER_COMPARAR ? tiendaDeCadena(cadena) : "";
}

/* ---------- Generar ---------- */
function platosFijados(platos, desde) {
  const fijos = {};
  for (let i = 0; i < platos.length; i++) {
    if (platos[i].fijado && platos[i].fecha >= desde) { fijos[platos[i].id] = platos[i]; }
  }
  return fijos;
}

/* Un fijado movido fuera de los días elegidos también tiene su hueco */
function huecosConLosFijados(huecos, fijos) {
  const todos = huecos.slice();
  const ids = Object.keys(fijos);
  for (let i = 0; i < ids.length; i++) {
    const plato = fijos[ids[i]];
    let esta = false;
    for (let j = 0; j < huecos.length; j++) {
      if (idDePlato(huecos[j].fecha, huecos[j].comida) === plato.id) { esta = true; }
    }
    if (!esta) { todos.push({ fecha: plato.fecha, comida: plato.comida }); }
  }
  return todos;
}

function nombreDeHueco(fecha, comida) {
  return diaDelMenu(fecha).nombre + ", " + buscarPorId(COMIDAS_DEL_MENU, comida).nombre.toLowerCase();
}

function lineasDeAviso(menu) {
  const lineas = [menu.platos.length === 1 ? "1 plato" : menu.platos.length + " platos"];
  for (let i = 0; i < menu.vacios.length; i++) {
    lineas.push("Sin receta que cumpla: " + nombreDeHueco(menu.vacios[i].fecha, menu.vacios[i].comida));
  }
  return lineas;
}

/* Calcula el menú desde hoy y lo guarda (sin abrir ni cerrar el cambio). Devuelve lo de generarMenu */
function ponerMenuNuevo(lunes, regeneraciones) {
  const prefs = preferenciasDeAhora();
  const desde = desdeCuando(lunes);
  const fijos = platosFijados(platosDeLaSemana(lunes), desde);
  const semana = semanaGuardada(lunes);
  semana.regeneraciones = regeneraciones;
  semana.cadena = prefs.cadena;
  guardarSemana(lunes, semana);
  const menu = generarMenu(contextoDeLaSemana(lunes, prefs), {
    recetas: todasLasRecetas(), huecos: huecosConLosFijados(huecosDeLaSemana(prefs, lunes, desde), fijos), fijos: fijos,
    anteriores: recetasDePlatos(platosDeLaSemana(sumarDias(-7, lunes))), semilla: lunes + ":" + regeneraciones,
    alternar: regeneraciones > 0
  });
  guardarMenu(lunes, desde, menu.platos);
  olvidarMenuViejo();
  vistaDeSemana.rechazadas = {};
  return menu;
}

function rehacerSemana() {
  const lunes = lunesALaVista();
  const copia = iniciarCambio();
  const menu = ponerMenuNuevo(lunes, semanaGuardada(lunes).regeneraciones + 1);
  terminarCambio();
  mostrarAviso("Menú rehecho", lineasDeAviso(menu), copia);
}

/* Pone "Más barato" en las preferencias y rehace el menú sin sortear */
function rehacerMasBarato() {
  const lunes = lunesALaVista();
  const prefs = preferenciasDeAhora();
  if (!prefs.importa.includes("barato")) { prefs.importa.push("barato"); }
  const copia = iniciarCambio();
  guardarPreferencias(prefs);
  const menu = ponerMenuNuevo(lunes, 0);
  terminarCambio();
  mostrarAviso("Menú más barato", lineasDeAviso(menu), copia);
}

function crearMenuConLoDeSiempre() {
  const lunes = lunesALaVista();
  const copia = iniciarCambio();
  const menu = ponerMenuNuevo(lunes, semanaGuardada(lunes).regeneraciones);
  terminarCambio();
  mostrarAviso("Menú preparado", lineasDeAviso(menu), copia);
}

function cambiarDeSemana(paso) {
  vistaDeSemana.lunes = sumarDias(Number(paso) * 7, lunesALaVista());
  ocultarAviso();
  renderizar();
}

/* ---------- Textos ---------- */
function textoDeDiaCorto(fecha) {
  return fechaDeTexto(fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function textoDePlatos(total) {
  return total === 1 ? "1 plato" : total + " platos";
}

function textoDePresupuestoSemanal(lista, presupuesto) {
  const total = (lista.sinPrecio > 0 ? "Al menos " : "") + formatearPrecio(lista.total);
  return presupuesto === null ? total + " en caja" : total + " de " + formatearPrecio(presupuesto / 100);
}

/* Las más útiles primero; solo caben MAXIMO_DE_ETIQUETAS. El tiempo ya va en la línea de datos */
function etiquetasDePlato(contexto, plato, receta) {
  const etiquetas = [];
  const marca = marcaDePlato(plato);
  if (marca) { etiquetas.push(marca.estado === COCINADO ? "Hecho" : "No se hizo"); }
  /* Las sobras van siempre fijas y no hay que decir más de ellas */
  if (plato.sobras) { return etiquetas.concat(ETIQUETA_DE_SOBRAS); }
  if (plato.fijado) { etiquetas.push(ETIQUETA_DE_FIJADO); }
  const dias = diasDeLoQueCaduca(contexto, necesidadesDeReceta(receta, plato.personas));
  if (dias !== null && dias <= 7) { etiquetas.push("Gasta lo que caduca"); }
  if (recetaAltaEnProteina(receta)) { etiquetas.push(ETIQUETA_DE_PROTEINA); }
  if (contexto.favoritas.includes(receta.id)) { etiquetas.push("Favorita"); }
  const nivel = nivelSaludable(receta);
  if (nivel !== null && nivel !== "equilibrada") { etiquetas.push(nombreDeNivel(nivel)); }
  return etiquetas.slice(0, MAXIMO_DE_ETIQUETAS);
}

/* ---------- Resumen ---------- */
function crearCirculo(clase, largo) {
  const circulo = document.createElementNS("http://www.w3.org/2000/svg", "circle");
  circulo.setAttribute("cx", "50");
  circulo.setAttribute("cy", "50");
  circulo.setAttribute("r", String(RADIO_DEL_ANILLO));
  circulo.setAttribute("class", clase);
  if (largo !== undefined) {
    const vuelta = 2 * Math.PI * RADIO_DEL_ANILLO;
    circulo.setAttribute("stroke-dasharray", (vuelta * largo) + " " + vuelta);
  }
  return circulo;
}

/* "parte": de 0 a 1 del presupuesto, o más si se pasa; null: sin dato */
function crearAnillo(parte) {
  const anillo = crear("span", "anillo");
  const svg = crearLienzo("anillo-dibujo", "0 0 100 100");
  svg.appendChild(crearCirculo("anillo-fondo"));
  if (parte !== null && parte > 0) {
    svg.appendChild(crearCirculo(parte > 1 ? "anillo-gastado pasado" : "anillo-gastado", Math.min(parte, 1)));
  }
  anillo.append(svg, crear("span", "anillo-texto", parte === null ? "—" : Math.round(parte * 100) + " %"));
  return anillo;
}

function parteDelPresupuesto(contexto, lista, presupuesto) {
  return contexto.precios && presupuesto !== null ? lista.total * 100 / presupuesto : null;
}

function crearDatosDelResumen(contexto, lunes, platos) {
  const datosDelResumen = crear("div", "resumen-datos");
  const presupuesto = contexto.prefs.presupuesto;
  const lista = listaDeLaSemana(contexto, platos, todasLasRecetas(), semanaGuardada(lunes).yaTengo);
  datosDelResumen.appendChild(crear("p", "meta",
    textoDeDiaCorto(lunes) + " – " + textoDeDiaCorto(sumarDias(6, lunes)) + " · " + textoDePlatos(platos.length)));
  const cadena = cadenaDeLaSemana(lunes);
  if (!contexto.precios) {
    datosDelResumen.appendChild(crear("p", "resumen-total", textoSinPrecios(cadena)));
  } else {
    datosDelResumen.appendChild(crear("p", "resumen-total", textoDePresupuestoSemanal(lista, presupuesto)));
    if (presupuesto !== null && lista.total * 100 > presupuesto) {
      datosDelResumen.appendChild(crear("p", "resumen-supera",
        "Supera en " + formatearPrecio(lista.total - presupuesto / 100)));
    }
    if (lista.sinPrecio > 0) {
      datosDelResumen.appendChild(crear("p", "meta", "Sin precio: " + lista.sinPrecio));
    }
  }
  datosDelResumen.appendChild(crearSuperDelResumen(cadena, lista.reparto));
  const tarjeta = crear("div", "resumen-semana");
  tarjeta.append(crearAnillo(parteDelPresupuesto(contexto, lista, presupuesto)), datosDelResumen);
  return tarjeta;
}

/* El logotipo del súper o, al comparar, dónde conviene comprar y lo que se ahorra */
function crearSuperDelResumen(cadena, reparto) {
  const zona = crear("div", "resumen-super");
  if (cadena !== SUPER_COMPARAR) {
    if (cadena) { zona.appendChild(crearMarcaTienda(tiendaDeCadena(cadena), true)); }
    return zona;
  }
  if (!reparto) { return zona; }
  for (let i = 0; i < reparto.cadenas.length; i++) {
    zona.appendChild(crearMarcaTienda(tiendaDeCadena(reparto.cadenas[i]), true));
  }
  if (reparto.ahorro) {
    zona.appendChild(crear("p", "reparto-ahorro", "Ahorráis " + formatearPrecio(reparto.ahorro.importe)));
  }
  return zona;
}

function crearBotonConIcono(accion, valor, trazo, nombre) {
  const boton = crearBoton("boton boton-borde boton-icono", accion, valor);
  boton.setAttribute("aria-label", nombre);
  boton.appendChild(crearIcono(trazo, 24));
  return boton;
}

function crearCabeceraDeSemana(lunes) {
  const esEsta = lunes === lunesDeHoy();
  const cabecera = crear("div", "semana-cabecera");
  const anterior = crearBotonConIcono("cambiarDeSemana", "-1", ICONO_ANTERIOR, "Esta semana");
  const siguiente = crearBotonConIcono("cambiarDeSemana", "1", ICONO_SIGUIENTE, "La semana que viene");
  anterior.disabled = esEsta;
  siguiente.disabled = !esEsta;
  cabecera.append(anterior, crear("h2", "", esEsta ? "Esta semana" : "Próxima semana"), siguiente,
    crearBotonConIcono("abrirAsistente", undefined, ICONO_PREFERENCIAS, "Preferencias del menú"));
  return cabecera;
}

function idDeDia(fecha) {
  return "semana-dia-" + fecha;
}

function crearTiraDeDias(platos) {
  const tira = crear("div", "tira-dias");
  for (let i = 0; i < platos.length; i++) {
    const fecha = platos[i].fecha;
    if (i > 0 && platos[i - 1].fecha === fecha) { continue; }
    const boton = crearBoton("tira-dia", "irAlDia", fecha);
    boton.setAttribute("aria-label", "Ir al " + diaDelMenu(fecha).nombre.toLowerCase() + " " + textoDeDiaCorto(fecha));
    boton.append(crear("span", "tira-letra", diaDelMenu(fecha).corto),
      crear("span", "tira-numero", String(fechaDeTexto(fecha).getDate())));
    tira.appendChild(boton);
  }
  return tira;
}

function irAlDia(fecha) {
  porId(idDeDia(fecha)).scrollIntoView({ block: "start" });
}

/* ---------- Tarjetas ---------- */
function textoDeLoQueGasta(contexto, receta, personas) {
  if (!contexto.precios || puedeFaltarleAlgo(receta)) { return ""; }
  const evaluacion = evaluarReceta(receta, personas, contexto.casa, contexto.precios);
  return " · gasta " + (evaluacion.usasIncompleto ? "desde " : "") + formatearPrecio(evaluacion.usas) +
    textoPorRacion(evaluacion, personas);
}

function crearEtiquetasDePlato(contexto, plato, receta) {
  const etiquetas = etiquetasDePlato(contexto, plato, receta);
  const fila = crear("span", "plato-etiquetas");
  for (let i = 0; i < etiquetas.length; i++) {
    const clase = etiquetas[i] === ETIQUETA_DE_FIJADO ? "plato-etiqueta fijado" : "plato-etiqueta";
    fila.appendChild(crear("span", clase, etiquetas[i]));
  }
  return fila;
}

function crearTarjetaDePlato(contexto, plato) {
  const receta = recetaPorId(plato.receta);
  const abrir = crearBoton("plato-abrir", "abrirPlato", plato.id);
  const textos = crear("span", "plato-textos");
  const tiempo = receta.minutos === null || receta.minutos === undefined ? "" : " · " + receta.minutos + " min";
  textos.append(crear("span", "plato-comida", buscarPorId(COMIDAS_DEL_MENU, plato.comida).nombre),
    crear("span", "plato-nombre", receta.nombre),
    crear("span", "plato-meta", "Para " + plato.personas + tiempo + textoDeLoQueGasta(contexto, receta, plato.personas)),
    crearEtiquetasDePlato(contexto, plato, receta));
  abrir.append(crearImagenDeReceta(receta, true), textos);
  const opciones = crearBotonConIcono("abrirMenuDePlato", plato.id, ICONO_TRES_PUNTOS, "Opciones de " + receta.nombre);
  opciones.classList.add("plato-opciones");
  const tarjeta = crear("li", "plato-tarjeta");
  tarjeta.append(abrir, opciones);
  if (faltaPreguntarPorElPlato(plato)) {
    tarjeta.appendChild(crearBoton("boton boton-borde plato-hecho", "preguntarSiHecho", plato.id, "¿Lo hicisteis?"));
  }
  return tarjeta;
}

function crearDiasDeSemana(contexto, platos) {
  const dias = [];
  let lista = null;
  for (let i = 0; i < platos.length; i++) {
    const fecha = platos[i].fecha;
    if (i === 0 || platos[i - 1].fecha !== fecha) {
      const dia = crear("section", "semana-dia");
      dia.id = idDeDia(fecha);
      lista = crear("ul", "filas");
      dia.append(crear("h3", "recetas-titulo", diaDelMenu(fecha).nombre + " " + fechaDeTexto(fecha).getDate()), lista);
      dias.push(dia);
    }
    lista.appendChild(crearTarjetaDePlato(contexto, platos[i]));
  }
  return dias;
}

function crearSemanaVacia(lunes) {
  const conPreferencias = preferenciasGuardadas() !== null;
  const botones = crear("div", "semana-vacia-botones");
  botones.appendChild(crearBoton("boton boton-primario boton-ancho",
    conPreferencias ? "crearMenuConLoDeSiempre" : "abrirAsistente", undefined, "Preparar el menú"));
  if (conPreferencias) {
    botones.appendChild(crearBoton("boton boton-borde boton-ancho", "abrirAsistente", undefined, "Cambiar preferencias"));
  }
  if (sePuedeRepetir(sumarDias(-7, lunes), lunes)) {
    botones.appendChild(crearBoton("boton boton-borde boton-ancho", "repetirSemanaAnterior", undefined,
      "Repetir la semana anterior"));
  }
  return crearEstadoVacio(ICONO_RECETAS, "Todavía no hay menú", "Unas preguntas y lo preparamos.", botones);
}

function renderizarSemana() {
  const lunes = lunesALaVista();
  const platos = platosDeLaSemana(lunes);
  const piezas = [crearCabeceraDeSemana(lunes)];
  if (platos.length === 0) {
    piezas.push(crearSemanaVacia(lunes));
  } else {
    const contexto = contextoDeLaSemana(lunes, preferenciasDeAhora());
    const botones = crear("div", "semana-botones");
    botones.append(crearBoton("boton boton-primario", "abrirListaDeSemana", undefined, "Lista de la compra"),
      crearBoton("boton boton-borde", "rehacerSemana", undefined, "Rehacer"));
    if (contexto.precios) {
      botones.appendChild(crearBoton("boton boton-borde boton-ancho", "rehacerMasBarato", undefined,
        "Rehacer más barato"));
    }
    piezas.push(crearDatosDelResumen(contexto, lunes, platos), crearTiraDeDias(platos), botones,
      ...crearDiasDeSemana(contexto, platos));
    /* Solo desde esta semana: es la única cuya siguiente se puede mirar */
    if (lunes === lunesDeHoy() && sePuedeRepetir(lunes, sumarDias(7, lunes))) {
      piezas.push(crearBoton("boton-discreto", "repetirEnLaSiguiente", undefined, "Repetir en la semana siguiente"));
    }
    if (sePuedeReintentarSemana(lunes)) {
      piezas.push(crearBoton("boton boton-borde boton-ancho", "reintentarCatalogo", undefined, "Reintentar precios"));
    }
  }
  porId("recetas-semana").replaceChildren(...piezas);
}

function sePuedeReintentarSemana(lunes) {
  const cadena = cadenaDeLaSemana(lunes);
  if (cadena === SUPER_COMPARAR) { return hayCatalogoFallido(); }
  return Boolean(cadena) && Boolean(catalogos.fallidos[cadena]);
}

/* ---------- Repetir una semana ---------- */
function sePuedeRepetir(origen, destino) {
  return planDeCopia(origen, destino).platos.length > 0;
}

/* Se queda a la vista la semana a la que se ha copiado */
function repetirSemana(origen, destino, confirmado) {
  const copia = iniciarCambio();
  const plan = copiarMenu(origen, destino, confirmado);
  vistaDeSemana.lunes = destino;
  vistaDeSemana.rechazadas = {};
  terminarCambio();
  mostrarAviso("Menú repetido", [textoDePlatos(plan.platos.length)], copia);
}

function repetirSemanaAnterior() {
  const lunes = lunesALaVista();
  repetirSemana(sumarDias(-7, lunes), lunes, false);
}

async function repetirEnLaSiguiente() {
  const lunes = lunesALaVista();
  const destino = sumarDias(7, lunes);
  const ocupados = planDeCopia(lunes, destino).enDestino;
  if (ocupados > 0 && !(await preguntar("¿Sustituir el menú siguiente?",
    "La semana que viene ya tiene " + textoDePlatos(ocupados) + ".", "Sustituir"))) {
    return;
  }
  repetirSemana(lunes, destino, ocupados > 0);
}

/* ---------- Un plato y sus acciones ---------- */
/* null si no está o su receta ya no existe */
function platoPorId(id) {
  const ajuste = buscarPorId(datos.platos, id);
  const plato = ajuste ? platoDesdeAjuste(ajuste) : null;
  return plato && recetaPorId(plato.receta) ? plato : null;
}

function abrirPlato(id) {
  const plato = platoPorId(id);
  abrirFichaDeReceta(plato.receta, plato.personas, "abrirPlato-" + id);
}

/* Para mover un plato vale cualquier otro hueco; para sus sobras, solo los de después */
const DESTINOS_PARA_MOVER = {
  id: "plato-mover", rotulo: "Mover a…", ocupado: "cambiar con ",
  vale: function valeParaMover() { return true; }
};
const DESTINOS_PARA_SOBRAS = {
  id: "plato-sobras", rotulo: "Sobras para…", ocupado: "en vez de ",
  vale: function valeParaSobras(hueco, plato) { return compararHuecos(hueco, plato) > 0; }
};

/* Los huecos a los que se puede llevar: de hoy en adelante, ocupados o no; null si no hay ninguno */
function crearDestinosDePlato(plato, destinos) {
  const lunes = lunesDe(plato.fecha);
  const platos = platosDeLaSemana(lunes);
  const selector = crear("select");
  selector.id = destinos.id;
  selector.appendChild(crear("option", "", "Elige día…"));
  selector.firstElementChild.value = "";
  const todos = huecosDeLaSemana({ huecos: todosLosHuecos() }, lunes, desdeCuando(lunes));
  for (let i = 0; i < todos.length; i++) {
    const id = idDePlato(todos[i].fecha, todos[i].comida);
    if (id === plato.id || !destinos.vale(todos[i], plato)) { continue; }
    const ocupante = buscarPorId(platos, id);
    const detalle = ocupante ? " (" + destinos.ocupado + recetaPorId(ocupante.receta).nombre + ")" : "";
    const opcion = crear("option", "", nombreDeHueco(todos[i].fecha, todos[i].comida) + detalle);
    opcion.value = id;
    selector.appendChild(opcion);
  }
  if (selector.children.length === 1) { return null; }
  const etiqueta = crear("label", "buscador", destinos.rotulo);
  etiqueta.appendChild(selector);
  return etiqueta;
}

function todosLosHuecos() {
  const huecos = [];
  for (let i = 0; i < DIAS_DEL_MENU.length; i++) {
    for (let j = 0; j < COMIDAS_DEL_MENU.length; j++) {
      huecos.push(DIAS_DEL_MENU[i].id + "." + COMIDAS_DEL_MENU[j].id);
    }
  }
  return huecos;
}

function pintarMenuDePlato() {
  const plato = platoPorId(vistaDeSemana.platoAbierto);
  /* Otro móvil ha podido quitarlo */
  if (!plato) {
    cerrarHoja("plato-menu");
    return;
  }
  porId("plato-menu-titulo").textContent = recetaPorId(plato.receta).nombre;
  const personas = crear("div", "recetas-personas");
  personas.id = "plato-personas";
  porId("plato-menu-cuerpo").replaceChildren(...piezasDeMenuDePlato(plato, personas));
  pintarPersonas("plato-personas", "cambiarPersonasDePlato", plato.personas);
}

/* Las sobras no se cambian ni se dejan de fijar, y de ellas no salen más sobras */
function piezasDeMenuDePlato(plato, personas) {
  const piezas = [crear("p", "nota", nombreDeHueco(plato.fecha, plato.comida))];
  if (!plato.sobras) {
    piezas.push(crearBoton("boton boton-borde boton-ancho", "cambiarPlato", plato.id, "Cambiar receta"),
      crearBoton("boton boton-borde boton-ancho", "alternarFijado", plato.id,
        plato.fijado ? "Dejar de fijar" : "Fijar"));
  }
  const selectores = [crearDestinosDePlato(plato, DESTINOS_PARA_MOVER),
    plato.sobras ? null : crearDestinosDePlato(plato, DESTINOS_PARA_SOBRAS)];
  piezas.push(personas);
  for (let i = 0; i < selectores.length; i++) {
    if (selectores[i]) { piezas.push(selectores[i]); }
  }
  piezas.push(crearBoton("boton boton-borde boton-ancho", "quitarPlatoDelMenu", plato.id, "Quitar"));
  return piezas;
}

function abrirMenuDePlato(id) {
  ocultarAviso();
  vistaDeSemana.platoAbierto = id;
  pintarMenuDePlato();
  porId("plato-menu").showModal();
  porId("plato-menu-titulo").focus();
}

/* Todas las acciones de un plato se pueden deshacer */
function hacerEnElMenu(titulo, linea, accion) {
  const copia = iniciarCambio();
  accion();
  terminarCambio();
  mostrarAviso(titulo, [linea], copia);
}

function cambiarPlato(id) {
  const plato = platoPorId(id);
  const lunes = lunesDe(plato.fecha);
  const rechazadas = vistaDeSemana.rechazadas[id] || [];
  const nuevo = cambiarUnPlato(contextoDeLaSemana(lunes, preferenciasDeAhora()), todasLasRecetas(), platosDeLaSemana(lunes), id,
    rechazadas, lunes + ":" + semanaGuardada(lunes).regeneraciones, recetasDePlatos(platosDeLaSemana(sumarDias(-7, lunes))));
  cerrarHoja("plato-menu");
  if (!nuevo) {
    delete vistaDeSemana.rechazadas[id];
    mostrarAviso("No quedan más recetas", ["Ninguna otra cumple vuestras preferencias."], null);
    return;
  }
  vistaDeSemana.rechazadas[id] = rechazadas.concat(plato.receta);
  hacerEnElMenu("Plato cambiado", recetaPorId(nuevo.receta).nombre, function poner() {
    guardarPlato(Object.assign(nuevo, { fijado: plato.fijado }));
  });
}

function alternarFijado(id) {
  const plato = platoPorId(id);
  cerrarHoja("plato-menu");
  plato.fijado = !plato.fijado;
  hacerEnElMenu(plato.fijado ? "Fijado" : "Ya no está fijado", recetaPorId(plato.receta).nombre, function poner() {
    guardarPlato(plato);
  });
}

function cambiarPersonasDePlato(paso) {
  const plato = platoPorId(vistaDeSemana.platoAbierto);
  plato.personas += Number(paso);
  iniciarCambio();
  guardarPlato(plato);
  terminarCambio();
}

function quitarPlatoDelMenu(id) {
  const nombre = recetaPorId(platoPorId(id).receta).nombre;
  cerrarHoja("plato-menu");
  hacerEnElMenu("Quitado del menú", nombre, function quitar() { quitarPlato(id); });
}

function alElegirDestinoDePlato(evento) {
  if (evento.target.id !== "plato-mover" || !evento.target.value) { return; }
  const id = vistaDeSemana.platoAbierto;
  const partes = evento.target.value.split(":");
  cerrarHoja("plato-menu");
  hacerEnElMenu("Plato movido", nombreDeHueco(partes[1], partes[2]), function mover() {
    moverPlato(id, partes[1], partes[2]);
  });
}

/* Un hueco ocupado solo se sustituye si se confirma */
async function alElegirHuecoDeSobras(evento) {
  if (evento.target.id !== "plato-sobras" || !evento.target.value) { return; }
  const id = vistaDeSemana.platoAbierto;
  const destino = evento.target.value;
  const partes = destino.split(":");
  cerrarHoja("plato-menu");
  const ocupante = platoPorId(destino);
  if (ocupante && !(await preguntar("¿Sustituir ese plato?",
    "En su lugar irán las sobras. Ahora: " + recetaPorId(ocupante.receta).nombre + ".", "Sustituir"))) {
    return;
  }
  hacerEnElMenu("Sobras apuntadas", nombreDeHueco(partes[1], partes[2]), function apuntarSobras() {
    crearSobras(id, partes[1], partes[2], ocupante !== null);
  });
}

/* ---------- La lista de la semana ---------- */
function listaALaVista() {
  const lunes = lunesALaVista();
  return listaDeLaSemana(contextoDeLaSemana(lunes, preferenciasDeAhora()), platosDeLaSemana(lunes), todasLasRecetas(),
    semanaGuardada(lunes).yaTengo);
}

/* "600 g", "1,2 kg", "4 ud" */
function textoDeCantidadBase(cantidad, unidad) {
  if (unidad === "ud") { return formatearNumero(Math.ceil(cantidad - MARGEN_DE_ENVASE)) + " ud"; }
  if (cantidad < 1000) { return Math.round(cantidad) + " " + unidad; }
  return formatearNumero(redondear(cantidad / 1000)) + (unidad === "g" ? " kg" : " l");
}

function textoDeArticulo(articulo, conPrecios) {
  if (articulo.enCasa) { return articulo.comprobar ? "En casa: comprueba cantidad" : "En casa"; }
  const partes = [articulo.falta > 0 ? textoDeCantidadBase(articulo.falta, articulo.unidad) : "al gusto"];
  if (conPrecios && articulo.coste === null) { partes.push("sin precio"); }
  if (articulo.coste !== null) {
    partes.push(articulo.envases === 1 ? "1 envase" : articulo.envases + " envases", formatearPrecio(articulo.coste));
  }
  return partes.join(" · ");
}

function crearFilaDeArticulo(articulo, conPrecios) {
  const fila = crear("li", "articulo-semana");
  const textos = crear("span", "articulo-textos");
  textos.append(crear("span", "fila-compacta-nombre", articulo.ingrediente.nombre),
    crear("span", "fila-compacta-meta", textoDeArticulo(articulo, conPrecios)));
  if (articulo.tienda && seCompra(articulo)) { textos.appendChild(crearMarcaTienda(articulo.tienda, true)); }
  fila.appendChild(textos);
  if (!articulo.enCasa) {
    const ficha = crearFicha("alternarYaTengoDeSemana", articulo.id, "Ya tengo", articulo.yaTengo);
    ficha.setAttribute("aria-label", "Ya tengo: " + articulo.ingrediente.nombre);
    fila.appendChild(ficha);
  }
  fila.classList.toggle("descartado", articulo.yaTengo || articulo.enCasa);
  return fila;
}

/* Los artículos agrupados por sección, en el orden de las secciones */
function crearSeccionesDeLista(articulos, conPrecios) {
  const piezas = [];
  const porNombre = productosPorSuNombre();
  const ordenados = articulos.slice().sort(compararArticulosPorNombre);
  for (let i = 0; i < SECCIONES.length; i++) {
    const filas = [];
    for (let j = 0; j < ordenados.length; j++) {
      if (seccionDeArticulo(ordenados[j], porNombre) === SECCIONES[i].id) {
        filas.push(crearFilaDeArticulo(ordenados[j], conPrecios));
      }
    }
    if (filas.length === 0) { continue; }
    const lista = crear("ul", "articulos-semana");
    lista.append(...filas);
    piezas.push(crear("h3", "", SECCIONES[i].nombre), lista);
  }
  return piezas;
}

function compararArticulosPorNombre(primero, segundo) {
  return compararNombre(primero.ingrediente, segundo.ingrediente);
}

function crearTotalDeLista(lista, cadena, conPrecios) {
  const caja = crear("div", "receta-coste");
  if (!conPrecios) {
    caja.appendChild(crear("p", "nota", textoSinPrecios(cadena)));
    return caja;
  }
  if (lista.reparto) {
    caja.append(...crearBloqueDeReparto(lista.reparto));
    return caja;
  }
  const alMenos = lista.sinPrecio > 0 ? "al menos " : "";
  caja.append(crear("p", "receta-coste-total", "En caja " + alMenos + formatearPrecio(lista.total)),
    crear("p", "meta", "Envases enteros en " + tiendaDeCadena(cadena) + ". De eso gastaréis " + alMenos +
      formatearPrecio(lista.consumido) + "." + (lista.sinPrecio > 0 ? " Sin precio: " + lista.sinPrecio + "." : "")));
  return caja;
}

function articulosDeSemanaPorApuntar(lista) {
  const comprados = [];
  for (let i = 0; i < lista.articulos.length; i++) {
    if (seCompra(lista.articulos[i])) { comprados.push(lista.articulos[i]); }
  }
  return articulosPorApuntar(comprados);
}

function pintarListaDeSemana() {
  const lunes = lunesALaVista();
  const cadena = cadenaDeLaSemana(lunes);
  const conPrecios = preciosDeCadena(cadena) !== null;
  const lista = listaALaVista();
  porId("lista-semana-cuerpo").replaceChildren(crearTotalDeLista(lista, cadena, conPrecios),
    ...crearSeccionesDeLista(lista.articulos, conPrecios));
  const total = articulosDeSemanaPorApuntar(lista).length;
  const boton = porId("lista-semana-anadir");
  boton.disabled = total === 0;
  boton.textContent = total > 0 ? "Añadir a la Lista (" + total + ")" : "No hay nada que añadir";
}

function abrirListaDeSemana() {
  ocultarAviso();
  pintarListaDeSemana();
  porId("lista-semana").showModal();
  llevarAvisoA(porId("lista-semana").firstElementChild);
  porId("lista-semana").scrollTop = 0;
  porId("lista-semana-titulo").focus();
}

function alternarYaTengoDeSemana(ingrediente) {
  iniciarCambio();
  alternarYaTengo(lunesALaVista(), ingrediente);
  terminarCambio();
}

/* Un solo Deshacer para todo lo apuntado, en el súper de la semana */
function anadirListaDeSemana() {
  const cadena = cadenaDeLaSemana(lunesALaVista());
  const lista = listaALaVista();
  const copia = iniciarCambio();
  const lineas = apuntarArticulos(articulosDeSemanaPorApuntar(lista), tiendaDeSuper(cadena));
  terminarCambio();
  mostrarAviso("Añadido a la lista", lineas, copia);
  porId("lista-semana-titulo").focus();
}

function renderizarHojasDeSemana() {
  if (porId("plato-menu").open) { pintarMenuDePlato(); }
  if (porId("lista-semana").open) { pintarListaDeSemana(); }
}
