"use strict";
/*
 * El menú de la semana (sin DOM): preferencias, platos, el generador y la lista de la compra que sale de él.
 * Con los mismos datos y la misma semilla sale siempre el mismo menú. El dinero va en euros, salvo el
 * presupuesto, que se guarda en céntimos. Un precio que falta nunca cuenta como 0 en un total.
 */

const DIAS_DEL_MENU = [
  { id: "lun", nombre: "Lunes", corto: "L" }, { id: "mar", nombre: "Martes", corto: "M" },
  { id: "mie", nombre: "Miércoles", corto: "X" }, { id: "jue", nombre: "Jueves", corto: "J" },
  { id: "vie", nombre: "Viernes", corto: "V" }, { id: "sab", nombre: "Sábado", corto: "S" },
  { id: "dom", nombre: "Domingo", corto: "D" }
];
/* En el orden del día */
const COMIDAS_DEL_MENU = [{ id: "comida", nombre: "Comida" }, { id: "cena", nombre: "Cena" }];
const PRIORIDADES_DEL_MENU = [
  { id: "sano", nombre: "Saludable", visible: true }, { id: "rapido", nombre: "Rápido", visible: true },
  { id: "verdura", nombre: "Más verdura", visible: true }, { id: "favoritos", nombre: "Nuestras favoritas", visible: true },
  { id: "proteina", nombre: "Alto en proteína", visible: true }, { id: "barato", nombre: "Más barato", visible: true }
];
const APARATOS_DEL_MENU = [
  { id: "fuego", nombre: "Fogones" }, { id: "horno", nombre: "Horno" }, { id: "microondas", nombre: "Microondas" },
  { id: "freidora", nombre: "Freidora" }
];
const ALERGENOS_QUE_SE_EVITAN = [{ id: "gluten", nombre: "Gluten" }, { id: "leche", nombre: "Lácteos" }];
const MAXIMO_DE_NO_GUSTA = 100;
const PRESUPUESTO_DE_PARTIDA = 7000;

const DIAS_DE_HISTORIAL_DE_MENU = 21;
const HUECOS_PARA_NO_REPETIR = 2;
const MEJORES_ENTRE_LOS_QUE_ELEGIR = 3;
const MARGEN_SOBRE_LO_QUE_TOCA = 1.3;
/* Para ordenar (nunca para sumar): lo que se supone que cuesta un ingrediente sin precio */
const COSTE_SUPUESTO_SIN_PRECIO = 1.5;
const PUNTOS_POR_EURO = 0.5;
/* Con "Más barato" manda el dinero y no se sortea; "Rehacer" solo alterna entre las que cuestan casi lo mismo */
const PUNTOS_POR_EURO_SI_BARATO = 3;
const EUROS_DE_MARGEN_AL_ALTERNAR = 0.75;
const SOBRA_QUE_SE_APROVECHA = 0.3;
const MINUTOS_DE_PLATO_RAPIDO = 30;
const VERDURA_DE_SOBRA = 200;
const OBJETIVOS_DE_LA_SEMANA = [{ proteina: "legumbre", veces: 2 }, { proteina: "pescado", veces: 2 },
  { proteina: "verdura", veces: 2 }];
const MAXIMO_DE_TERNERA = 2;
const CAPRICHOS_SI_MUY_SANO = 1;
const CAPRICHOS_DE_NORMA = 2;
const DECIMAS_DE_KILO = 100;

/* ---------- Preferencias: en el ajuste "recetas:prefs", una lista de "clave:valor" ---------- */
/* "presupuesto": céntimos a la semana o null (sin tope); "huecos": "lun.cena"; "cadena": id del súper o "comparar" */
function preferenciasDePartida() {
  return {
    presupuesto: PRESUPUESTO_DE_PARTIDA, personas: 4, huecos: ["lun.cena", "mar.cena", "mie.cena", "jue.cena", "vie.cena"],
    sano: "equilibrada", importa: [], maximoMinutos: null, aparatos: ["fuego", "horno", "microondas"],
    dietas: [], evitar: [], noGusta: [], cadena: SUPER_COMPARAR
  };
}

/* El campo de las preferencias que recoge cada clave repetida */
const LISTAS_DE_PREFERENCIAS = {
  plan: "huecos", importa: "importa", aparato: "aparatos", dieta: "dietas", evita: "evitar", nogusta: "noGusta"
};

function textoDePreferencias(prefs) {
  const valor = [
    "pres:" + (prefs.presupuesto || 0), "pers:" + prefs.personas, "sano:" + prefs.sano, "min:" + (prefs.maximoMinutos || 0)
  ];
  if (prefs.cadena) { valor.push(textoDeSuper(prefs.cadena)); }
  const claves = Object.keys(LISTAS_DE_PREFERENCIAS);
  for (let i = 0; i < claves.length; i++) {
    const elegidos = prefs[LISTAS_DE_PREFERENCIAS[claves[i]]];
    for (let j = 0; j < elegidos.length; j++) {
      valor.push(claves[i] + ":" + elegidos[j]);
    }
  }
  return valor;
}

/*
 * "comparar" va con otra clave: las versiones anteriores buscan en su lista de súper lo que venga en "s:" y
 * fallarían; una clave que no conocen se la saltan
 */
function textoDeSuper(cadena) {
  return (cadena === SUPER_COMPARAR ? "super:" : "s:") + cadena;
}

/* { clave, dato } de "clave:dato" */
function partirDato(texto) {
  const corte = texto.indexOf(":");
  return { clave: texto.slice(0, corte), dato: texto.slice(corte + 1) };
}

function ponerPreferencia(prefs, clave, dato) {
  if (clave === "pres") {
    prefs.presupuesto = Number(dato) || null;
  } else if (clave === "pers") {
    prefs.personas = Number(dato) || prefs.personas;
  } else if (clave === "sano") {
    prefs.sano = dato;
  } else if (clave === "min") {
    prefs.maximoMinutos = Number(dato) || null;
  } else if (clave === "s" || clave === "super") {
    prefs.cadena = dato;
  } else if (Object.hasOwn(LISTAS_DE_PREFERENCIAS, clave)) {
    prefs[LISTAS_DE_PREFERENCIAS[clave]].push(dato);
  }
}

/* Lo que no se entiende (de una versión posterior) se salta */
function preferenciasDesdeTexto(valor) {
  const prefs = preferenciasDePartida();
  const claves = Object.keys(LISTAS_DE_PREFERENCIAS);
  for (let i = 0; i < claves.length; i++) {
    prefs[LISTAS_DE_PREFERENCIAS[claves[i]]] = [];
  }
  for (let i = 0; i < valor.length; i++) {
    const parte = partirDato(valor[i]);
    ponerPreferencia(prefs, parte.clave, parte.dato);
  }
  return prefs;
}

/* ---------- Fechas y platos ---------- */
/* El lunes de la semana de esa fecha */
function lunesDe(fecha) {
  return sumarDias(-((fechaDeTexto(fecha).getDay() + 6) % 7), fecha);
}

function diaDelMenu(fecha) {
  return DIAS_DEL_MENU[(fechaDeTexto(fecha).getDay() + 6) % 7];
}

/* Los huecos de las preferencias en la semana de ese lunes, desde "desde" y en orden */
function huecosDeLaSemana(prefs, lunes, desde) {
  const huecos = [];
  for (let i = 0; i < DIAS_DEL_MENU.length; i++) {
    const fecha = sumarDias(i, lunes);
    for (let j = 0; j < COMIDAS_DEL_MENU.length; j++) {
      const comida = COMIDAS_DEL_MENU[j].id;
      if (fecha >= desde && prefs.huecos.includes(DIAS_DEL_MENU[i].id + "." + comida)) {
        huecos.push({ fecha: fecha, comida: comida });
      }
    }
  }
  return huecos;
}

function idDePlato(fecha, comida) {
  return PREFIJO_PLATO + fecha + ":" + comida;
}

/*
 * El ajuste es [receta, "p4", "fijo", "sobras"]. Un plato de sobras va siempre como fijo: las versiones
 * anteriores no conocen "sobras" y así lo respetan igual
 */
function platoDesdeAjuste(ajuste) {
  const partes = ajuste.id.split(":");
  return {
    id: ajuste.id, fecha: partes[1], comida: partes[2], receta: ajuste.valor[0],
    personas: Number(String(ajuste.valor[1] || "").slice(1)) || 1, fijado: ajuste.valor.includes("fijo"),
    sobras: ajuste.valor.includes("sobras")
  };
}

function valorDePlato(plato) {
  const valor = [plato.receta, "p" + plato.personas];
  if (plato.fijado || plato.sobras) { valor.push("fijo"); }
  if (plato.sobras) { valor.push("sobras"); }
  return valor;
}

/* Primero por fecha y, el mismo día, la comida antes que la cena */
function compararHuecos(primero, segundo) {
  if (primero.fecha !== segundo.fecha) { return primero.fecha < segundo.fecha ? -1 : 1; }
  return posicionPor(COMIDAS_DEL_MENU, "id", primero.comida) - posicionPor(COMIDAS_DEL_MENU, "id", segundo.comida);
}

/* ---------- Qué recetas valen ---------- */
function llevaAlgoQueNoGusta(receta, noGusta) {
  for (let i = 0; i < receta.ingredientes.length; i++) {
    if (noGusta.includes(receta.ingredientes[i].i)) { return true; }
  }
  return false;
}

/* Las reglas obligatorias que dependen solo de la receta y de las preferencias. Las de la familia solo se ponen a mano */
function valeParaLasPreferencias(receta, prefs) {
  return !receta.propia && prefs.aparatos.includes(receta.aparato) && (!prefs.maximoMinutos || receta.minutos <= prefs.maximoMinutos) &&
    cumpleDietas(receta, prefs.dietas) && !llevaAlergenoOculto(receta, prefs.evitar) &&
    !llevaAlgoQueNoGusta(receta, prefs.noGusta);
}

/* ---------- Cantidades de varios platos ---------- */
/* La unidad en la que se suman: la de la medida con la que se compra */
function unidadBaseDe(ingrediente) {
  if (ingrediente.buscar) { return unidadDeEnvase(ingrediente.buscar.medida); }
  return ingrediente.gPorUd ? "g" : "ud";
}

/* Lo que pide un plato, sin lo básico ni lo opcional: [{ id, cantidad }] ("al gusto" suma 0) */
function necesidadesDeReceta(receta, personas) {
  const necesidades = [];
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    const ingrediente = INGREDIENTES_DE_RECETA[linea.i];
    if (ingrediente.basico || linea.opcional) { continue; }
    const pedida = cantidadParaPersonas(receta, linea, personas);
    const convertida = linea.u === "al gusto" ? 0 : convertirCantidad(ingrediente, pedida, linea.u, unidadBaseDe(ingrediente));
    necesidades.push({ id: linea.i, cantidad: convertida === null ? 0 : convertida });
  }
  return necesidades;
}

/*
 * Con lo de casa restado una sola vez sobre el total: { falta, enCasa, comprobar, envases, coste }.
 * "envases" y "coste" son null si hay que comprar y no se sabe el precio
 */
function compraDe(contexto, id, cantidad) {
  const ingrediente = INGREDIENTES_DE_RECETA[id];
  const cubierto = cubiertoConCasa(ingrediente, contexto.casa[id] || [], cantidad, unidadBaseDe(ingrediente));
  let producto = contexto.precios ? contexto.precios[id] || null : null;
  if (producto && !cubierto.enCasa) { producto = formatoPara(producto, cubierto.falta); }
  const compra = { falta: cubierto.falta, enCasa: cubierto.enCasa, comprobar: cubierto.comprobar, producto: producto };
  if (cubierto.enCasa) {
    compra.envases = 0;
    compra.coste = 0;
  } else {
    compra.envases = producto ? envasesPara(producto, cubierto.falta) : null;
    compra.coste = producto ? redondearCentimos(compra.envases * producto.precio) : null;
  }
  return compra;
}

/* "usado": lo que ya piden los platos elegidos, por ingrediente */
function sumarNecesidades(usado, necesidades) {
  for (let i = 0; i < necesidades.length; i++) {
    const necesidad = necesidades[i];
    usado.set(necesidad.id, (usado.get(necesidad.id) || 0) + necesidad.cantidad);
  }
}

/* Lo que sube la compra al añadir un plato: los envases nuevos, y cuántos ingredientes quedan sin precio */
function costeMarginal(contexto, usado, necesidades) {
  const marginal = { coste: 0, sinPrecio: 0 };
  for (let i = 0; i < necesidades.length; i++) {
    const id = necesidades[i].id;
    const antes = usado.has(id) ? compraDe(contexto, id, usado.get(id)) : null;
    const despues = compraDe(contexto, id, (usado.get(id) || 0) + necesidades[i].cantidad);
    if (despues.enCasa) { continue; }
    if (despues.coste === null) {
      marginal.sinPrecio += antes && !antes.enCasa ? 0 : 1;
    } else {
      marginal.coste += despues.coste - (antes && antes.coste ? antes.coste : 0);
    }
  }
  marginal.coste = redondearCentimos(marginal.coste);
  return marginal;
}

/* Si usa un envase ya abierto en el plan al que le queda bastante */
function aprovechaUnEnvaseAbierto(contexto, usado, necesidades) {
  for (let i = 0; i < necesidades.length; i++) {
    const id = necesidades[i].id;
    if (!usado.has(id) || necesidades[i].cantidad === 0) { continue; }
    const compra = compraDe(contexto, id, usado.get(id));
    if (compra.enCasa || !compra.producto) { continue; }
    const sobra = compra.envases * compra.producto.envase - compra.falta;
    if (sobra >= compra.producto.envase * SOBRA_QUE_SE_APROVECHA) { return true; }
  }
  return false;
}

/* Los días que faltan para que caduque lo primero de casa que gastaría la receta, o null */
function diasDeLoQueCaduca(contexto, necesidades) {
  let menos = null;
  for (let i = 0; i < necesidades.length; i++) {
    const fecha = primeraCaducidad(contexto.casa[necesidades[i].id] || []);
    if (!fecha) { continue; }
    const dias = diasHasta(fecha);
    if (dias >= 0 && (menos === null || dias < menos)) { menos = dias; }
  }
  return menos;
}

/* ---------- Puntuación ---------- */
/* "casa": lo de casaPorIngrediente(); "precios": lo de preciosDeIngredientes() o null */
function contextoDelMenu(prefs, casa, precios, favoritas) {
  return { prefs: prefs, casa: casa, precios: precios, favoritas: favoritas, votos: votosPorReceta() };
}

function puntosPorCaducidad(contexto, necesidades) {
  const dias = diasDeLoQueCaduca(contexto, necesidades);
  if (dias === null) { return 0; }
  if (dias <= 3) { return 5; }
  return dias <= 7 ? 2 : 0;
}

function puntosPorGustos(contexto, receta) {
  const prefs = contexto.prefs;
  const favorita = contexto.favoritas.includes(receta.id);
  const nivel = nivelSaludable(receta);
  let puntos = (favorita ? 2 : 0) + puntosPorVotos(contexto.votos, receta.id);
  if (prefs.sano === "muy" ? nivel === "muy" : nivel !== "capricho") { puntos += 2; }
  if (prefs.importa.includes("favoritos") && favorita) { puntos += 2; }
  if (prefs.importa.includes("rapido") && receta.minutos <= MINUTOS_DE_PLATO_RAPIDO) { puntos += 3; }
  if (prefs.importa.includes("verdura") && gramosPorRacion(receta).vegetales >= VERDURA_DE_SOBRA) { puntos += 3; }
  if (prefs.importa.includes("proteina") && recetaAltaEnProteina(receta)) { puntos += 3; }
  return puntos;
}

function vecesElegida(estado, proteina) {
  let veces = 0;
  for (let i = 0; i < estado.asignadas.length; i++) {
    if (estado.asignadas[i] && estado.asignadas[i].proteina === proteina) { veces++; }
  }
  return veces;
}

function puntosPorVariedad(estado, receta) {
  let puntos = 0;
  for (let i = 0; i < OBJETIVOS_DE_LA_SEMANA.length; i++) {
    const objetivo = OBJETIVOS_DE_LA_SEMANA[i];
    if (receta.proteina === objetivo.proteina && vecesElegida(estado, objetivo.proteina) < objetivo.veces) { puntos += 2; }
  }
  if (receta.proteina === "ternera" && vecesElegida(estado, "ternera") >= MAXIMO_DE_TERNERA) { puntos -= 4; }
  return puntos;
}

/* Sin precios no hay forma de saber qué es más barato */
function buscaLoMasBarato(contexto) {
  return contexto.precios !== null && contexto.prefs.importa.includes("barato");
}

/* "fecha": el día en el que se comería, para la temporada */
function candidataDe(contexto, usado, receta, personas, fecha) {
  const necesidades = necesidadesDeReceta(receta, personas);
  return { receta: receta, fecha: fecha, necesidades: necesidades, marginal: costeMarginal(contexto, usado, necesidades) };
}

function puntuarCandidata(contexto, estado, candidata) {
  const supuesto = candidata.marginal.coste + candidata.marginal.sinPrecio * COSTE_SUPUESTO_SIN_PRECIO;
  let puntos = puntosPorCaducidad(contexto, candidata.necesidades) + puntosPorGustos(contexto, candidata.receta) +
    puntosPorVariedad(estado, candidata.receta) + puntosDeTemporada(candidata.receta, candidata.fecha) -
    supuesto * (buscaLoMasBarato(contexto) ? PUNTOS_POR_EURO_SI_BARATO : PUNTOS_POR_EURO);
  if (aprovechaUnEnvaseAbierto(contexto, estado.usado, candidata.necesidades)) { puntos += 3; }
  return puntos;
}

/* ---------- Elegir ---------- */
/* Un número entre 0 y 1 que depende solo del texto (FNV-1a y una vuelta de mezcla) */
function azarDeTexto(texto) {
  let valor = 2166136261;
  for (let i = 0; i < texto.length; i++) {
    valor = Math.imul(valor ^ texto.charCodeAt(i), 16777619);
  }
  valor = Math.imul(valor ^ (valor >>> 15), 2246822507);
  valor = Math.imul(valor ^ (valor >>> 13), 3266489909);
  return ((valor ^ (valor >>> 16)) >>> 0) / 4294967296;
}

/* Las que cumplen la condición; si no queda ninguna, todas: esa regla se relaja */
function preferirLasQue(recetas, condicion) {
  const elegidas = [];
  for (let i = 0; i < recetas.length; i++) {
    if (condicion(recetas[i])) { elegidas.push(recetas[i]); }
  }
  return elegidas.length > 0 ? elegidas : recetas;
}

/* Las que pueden ir en ese hueco: tipo, sin repetir y sin las ya rechazadas */
function posiblesEnElHueco(estado, indice) {
  const comida = estado.huecos[indice].comida;
  const posibles = [];
  for (let i = 0; i < estado.validas.length; i++) {
    const receta = estado.validas[i];
    if (receta.tipo === comida && !estado.repetidas.has(receta.id) && !estado.rechazadas.includes(receta.id)) {
      posibles.push(receta);
    }
  }
  return posibles;
}

function candidatasDelHueco(contexto, estado, indice) {
  const antes = estado.asignadas[indice - 1];
  const despues = estado.asignadas[indice + 1];
  function noEsDeLaSemanaPasada(receta) { return !estado.anteriores.includes(receta.id); }
  function cambiaDeProteina(receta) {
    return (!antes || antes.proteina !== receta.proteina) && (!despues || despues.proteina !== receta.proteina);
  }
  const limite = contexto.prefs.sano === "muy" ? CAPRICHOS_SI_MUY_SANO : CAPRICHOS_DE_NORMA;
  const sinMasCaprichos = estado.caprichos >= limite;
  function cabeElCapricho(receta) { return !sinMasCaprichos || nivelSaludable(receta) !== "capricho"; }
  let recetas = posiblesEnElHueco(estado, indice);
  if (estado.evitarAnteriores[estado.huecos[indice].comida]) { recetas = preferirLasQue(recetas, noEsDeLaSemanaPasada); }
  recetas = preferirLasQue(preferirLasQue(recetas, cambiaDeProteina), cabeElCapricho);
  const candidatas = [];
  for (let i = 0; i < recetas.length; i++) {
    candidatas.push(candidataDe(contexto, estado.usado, recetas[i], estado.personas[indice], estado.huecos[indice].fecha));
  }
  return candidatas;
}

function compararPorPuntos(primera, segunda) {
  return segunda.puntos - primera.puntos || (primera.receta.id < segunda.receta.id ? -1 : 1);
}

function compararPorCoste(primera, segunda) {
  return primera.marginal.coste - segunda.marginal.coste || primera.marginal.sinPrecio - segunda.marginal.sinPrecio ||
    (primera.receta.id < segunda.receta.id ? -1 : 1);
}

/* Entre las tres mejores, según la semilla */
function sortearEntreLasMejores(candidatas, semilla) {
  candidatas.sort(compararPorPuntos);
  const cuantas = Math.min(MEJORES_ENTRE_LOS_QUE_ELEGIR, candidatas.length);
  return candidatas[Math.floor(azarDeTexto(semilla) * cuantas)];
}

/* La de más puntos. Al alternar, una de las mejores que no cuesten mucho más que ella */
function elegirLaMasBarata(candidatas, alternar, semilla) {
  candidatas.sort(compararPorPuntos);
  const mejor = candidatas[0];
  if (!alternar) { return mejor; }
  const parecidas = [];
  for (let i = 0; i < candidatas.length; i++) {
    const marginal = candidatas[i].marginal;
    if (marginal.sinPrecio <= mejor.marginal.sinPrecio &&
        marginal.coste <= mejor.marginal.coste + EUROS_DE_MARGEN_AL_ALTERNAR) {
      parecidas.push(candidatas[i]);
    }
  }
  return sortearEntreLasMejores(parecidas, semilla);
}

/*
 * Con presupuesto solo entran las que caben en lo que queda, y pasarse de lo que toca por hueco resta.
 * Si no cabe ninguna, la más barata
 */
function elegirCandidata(contexto, estado, candidatas, semilla) {
  const prefs = contexto.prefs;
  const restante = prefs.presupuesto === null || !contexto.precios ? null : prefs.presupuesto / 100 - estado.gastado;
  const caben = [];
  for (let i = 0; i < candidatas.length; i++) {
    const candidata = candidatas[i];
    if (restante !== null && candidata.marginal.coste > restante) { continue; }
    candidata.puntos = puntuarCandidata(contexto, estado, candidata);
    const tope = restante === null ? null : restante / estado.pendientes * MARGEN_SOBRE_LO_QUE_TOCA;
    if (tope !== null && candidata.marginal.coste > tope) { candidata.puntos -= 8; }
    caben.push(candidata);
  }
  if (caben.length === 0) { return candidatas.sort(compararPorCoste)[0]; }
  if (buscaLoMasBarato(contexto)) { return elegirLaMasBarata(caben, estado.alternar, semilla); }
  return sortearEntreLasMejores(caben, semilla);
}

function asignarAlHueco(contexto, estado, indice, receta) {
  const necesidades = necesidadesDeReceta(receta, estado.personas[indice]);
  estado.gastado += costeMarginal(contexto, estado.usado, necesidades).coste;
  sumarNecesidades(estado.usado, necesidades);
  estado.asignadas[indice] = receta;
  estado.repetidas.add(receta.id);
  if (nivelSaludable(receta) === "capricho") { estado.caprichos++; }
}

/* Si no hay el doble de candidatas que huecos de ese tipo, se pueden repetir las de la semana pasada */
function tiposQueEvitanAnteriores(validas, huecos, anteriores) {
  const evitar = {};
  for (let i = 0; i < COMIDAS_DEL_MENU.length; i++) {
    const comida = COMIDAS_DEL_MENU[i].id;
    let candidatas = 0;
    for (let j = 0; j < validas.length; j++) {
      if (validas[j].tipo === comida && !anteriores.includes(validas[j].id)) { candidatas++; }
    }
    evitar[comida] = candidatas >= filtrarPor(huecos, "comida", comida).length * HUECOS_PARA_NO_REPETIR;
  }
  return evitar;
}

function estadoDeGeneracion(contexto, peticion, huecos) {
  const validas = [];
  for (let i = 0; i < peticion.recetas.length; i++) {
    if (valeParaLasPreferencias(peticion.recetas[i], contexto.prefs)) { validas.push(peticion.recetas[i]); }
  }
  const anteriores = peticion.anteriores || [];
  return {
    huecos: huecos, validas: validas, anteriores: anteriores, rechazadas: peticion.rechazadas || [],
    evitarAnteriores: tiposQueEvitanAnteriores(validas, huecos, anteriores),
    alternar: Boolean(peticion.alternar), asignadas: [], personas: [], usado: new Map(), repetidas: new Set(), caprichos: 0, gastado: 0, pendientes: 0
  };
}

/* Los fijados entran primero: cuentan para el dinero, la variedad y para no repetirlos */
function asignarLosFijos(contexto, peticion, estado) {
  const porRellenar = [];
  for (let i = 0; i < estado.huecos.length; i++) {
    const hueco = estado.huecos[i];
    const fijo = peticion.fijos ? peticion.fijos[idDePlato(hueco.fecha, hueco.comida)] : null;
    const receta = fijo ? buscarPorId(peticion.recetas, fijo.receta) : null;
    estado.personas[i] = fijo ? fijo.personas : contexto.prefs.personas;
    if (receta) {
      asignarAlHueco(contexto, estado, i, receta);
    } else {
      porRellenar.push(i);
    }
  }
  return porRellenar;
}

/*
 * peticion: { recetas, huecos: [{ fecha, comida }], semilla, fijos: { idDePlato: plato }, anteriores: [ids],
 * rechazadas: [ids], alternar }. Devuelve { platos, vacios: [huecos sin receta posible] }
 */
function generarMenu(contexto, peticion) {
  const huecos = peticion.huecos.slice().sort(compararHuecos);
  const estado = estadoDeGeneracion(contexto, peticion, huecos);
  const porRellenar = asignarLosFijos(contexto, peticion, estado);
  const resultado = { platos: [], vacios: [] };
  for (let i = 0; i < porRellenar.length; i++) {
    const indice = porRellenar[i];
    estado.pendientes = porRellenar.length - i;
    const candidatas = candidatasDelHueco(contexto, estado, indice);
    if (candidatas.length > 0) {
      const semilla = peticion.semilla + ":" + huecos[indice].fecha + huecos[indice].comida;
      asignarAlHueco(contexto, estado, indice, elegirCandidata(contexto, estado, candidatas, semilla).receta);
    }
  }
  for (let i = 0; i < huecos.length; i++) {
    const hueco = huecos[i];
    if (!estado.asignadas[i]) {
      resultado.vacios.push(hueco);
      continue;
    }
    const id = idDePlato(hueco.fecha, hueco.comida);
    const fijo = peticion.fijos ? peticion.fijos[id] : null;
    resultado.platos.push({
      id: id, fecha: hueco.fecha, comida: hueco.comida, receta: estado.asignadas[i].id, personas: estado.personas[i],
      fijado: Boolean(fijo && fijo.fijado), sobras: Boolean(fijo && fijo.sobras)
    });
  }
  return resultado;
}

/* La mejor receta suelta con la misma puntuación ("Sorpréndeme"), o null */
function recetaSorpresa(contexto, recetas, semilla) {
  const estado = estadoDeGeneracion(contexto, { recetas: recetas }, []);
  const candidatas = [];
  for (let i = 0; i < estado.validas.length; i++) {
    const candidata = candidataDe(contexto, estado.usado, estado.validas[i], contexto.prefs.personas, sumarDias(0));
    candidata.puntos = puntuarCandidata(contexto, estado, candidata);
    candidatas.push(candidata);
  }
  return candidatas.length > 0 ? sortearEntreLasMejores(candidatas, semilla).receta : null;
}

/*
 * Otra receta para un solo hueco, sin tocar los demás ni volver a las rechazadas. "platos": los de la
 * semana. Devuelve el plato nuevo, o null si no queda ninguna o es de sobras
 */
function cambiarUnPlato(contexto, recetas, platos, id, rechazadas, semilla, anteriores) {
  const fijos = {};
  const huecos = [];
  let actual = null;
  for (let i = 0; i < platos.length; i++) {
    huecos.push({ fecha: platos[i].fecha, comida: platos[i].comida });
    if (platos[i].id === id) {
      actual = platos[i];
    } else {
      fijos[platos[i].id] = platos[i];
    }
  }
  if (actual.sobras) { return null; }
  const excluidas = rechazadas.concat(actual.receta);
  const prefs = Object.assign({}, contexto.prefs, { personas: actual.personas });
  const menu = generarMenu(contextoDelMenu(prefs, contexto.casa, contexto.precios, contexto.favoritas), {
    recetas: recetas, huecos: huecos, fijos: fijos, rechazadas: excluidas, anteriores: anteriores,
    semilla: semilla + ":" + excluidas.length
  });
  const nuevo = buscarPorId(menu.platos, id);
  return nuevo || null;
}

/* ---------- La lista de la semana ---------- */
/* Lo que piden todos los platos, sumado por ingrediente */
function necesidadesDePlatos(platos, recetas) {
  const usado = new Map();
  for (let i = 0; i < platos.length; i++) {
    const receta = buscarPorId(recetas, platos[i].receta);
    if (receta) { sumarNecesidades(usado, necesidadesDeReceta(receta, platos[i].personas)); }
  }
  return usado;
}

function articuloDeLaSemana(contexto, id, cantidad, yaTengo) {
  const ingrediente = INGREDIENTES_DE_RECETA[id];
  const articulo = Object.assign({
    id: id, ingrediente: ingrediente, unidad: unidadBaseDe(ingrediente), necesario: cantidad,
    yaTengo: yaTengo.includes(id)
  }, compraDe(contexto, id, cantidad));
  articulo.consumido = valorDeLoConsumido(articulo);
  return articulo;
}

function valorDeLoConsumido(articulo) {
  return articulo.producto ?
    articulo.falta / TAMANO_DE_MEDIDA[articulo.producto.porMedida.medida] * articulo.producto.porMedida.importe : null;
}

/* Al comparar, lo que hay que comprar se reparte entre los súper */
function repartirLaSemana(porCadena, articulos) {
  const comprados = [];
  for (let i = 0; i < articulos.length; i++) {
    if (seCompra(articulos[i])) { comprados.push(articulos[i]); }
  }
  const reparto = aplicarReparto(porCadena, comprados);
  for (let i = 0; i < comprados.length; i++) {
    comprados[i].consumido = valorDeLoConsumido(comprados[i]);
  }
  return reparto;
}

function seCompra(articulo) {
  return !articulo.enCasa && !articulo.yaTengo;
}

/*
 * { articulos, total (envases enteros), consumido (lo que se gasta), porComprar, sinPrecio, reparto }.
 * "yaTengo": ids que la familia ha marcado
 */
function listaDeLaSemana(contexto, platos, recetas, yaTengo) {
  const usado = necesidadesDePlatos(platos, recetas);
  const lista = { articulos: [], total: 0, consumido: 0, porComprar: 0, sinPrecio: 0, reparto: null };
  const ids = Array.from(usado.keys());
  for (let i = 0; i < ids.length; i++) {
    lista.articulos.push(articuloDeLaSemana(contexto, ids[i], usado.get(ids[i]), yaTengo));
  }
  const porCadena = cadenasDePrecios(contexto.precios);
  if (porCadena) { lista.reparto = repartirLaSemana(porCadena, lista.articulos); }
  for (let i = 0; i < lista.articulos.length; i++) {
    const articulo = lista.articulos[i];
    if (!seCompra(articulo)) { continue; }
    lista.porComprar++;
    if (articulo.coste === null) {
      lista.sinPrecio++;
    } else {
      lista.total += articulo.coste;
      lista.consumido += articulo.consumido;
    }
  }
  lista.total = redondearCentimos(lista.total);
  lista.consumido = redondearCentimos(lista.consumido);
  return lista;
}

/* ---------- Lo guardado: un ajuste por hueco, otro por semana y las preferencias ---------- */
function valorDeAjusteDeRecetas(id) {
  const ajuste = buscarPorId(datos.ajustesRecetas, id);
  return ajuste ? ajuste.valor : null;
}

function ponerValorEn(lista, id, valor) {
  const ajuste = buscarPorId(lista, id);
  if (ajuste) {
    ajuste.valor = valor;
  } else {
    lista.push({ id: id, valor: valor });
  }
}

/* null si la familia todavía no las ha elegido */
function preferenciasGuardadas() {
  const valor = valorDeAjusteDeRecetas(ID_PREFERENCIAS_DE_RECETAS);
  return valor ? preferenciasDesdeTexto(valor) : null;
}

function guardarPreferencias(prefs) {
  ponerValorEn(datos.ajustesRecetas, ID_PREFERENCIAS_DE_RECETAS, textoDePreferencias(prefs));
}

/* "regeneraciones" es la parte de la semilla que cambia con "Rehacer" */
function semanaGuardada(lunes) {
  const valor = valorDeAjusteDeRecetas(PREFIJO_SEMANA + lunes) || [];
  const semana = { cadena: "", regeneraciones: 0, yaTengo: [] };
  for (let i = 0; i < valor.length; i++) {
    const parte = partirDato(valor[i]);
    if (parte.clave === "s" || parte.clave === "super") { semana.cadena = parte.dato; }
    if (parte.clave === "g") { semana.regeneraciones = Number(parte.dato) || 0; }
    if (parte.clave === "yatengo") { semana.yaTengo.push(parte.dato); }
  }
  return semana;
}

function guardarSemana(lunes, semana) {
  const valor = ["g:" + semana.regeneraciones];
  if (semana.cadena) { valor.push(textoDeSuper(semana.cadena)); }
  for (let i = 0; i < semana.yaTengo.length; i++) {
    valor.push("yatengo:" + semana.yaTengo[i]);
  }
  ponerValorEn(datos.ajustesRecetas, PREFIJO_SEMANA + lunes, valor);
}

function alternarYaTengo(lunes, ingrediente) {
  const semana = semanaGuardada(lunes);
  const posicion = semana.yaTengo.indexOf(ingrediente);
  if (posicion >= 0) {
    semana.yaTengo.splice(posicion, 1);
  } else {
    semana.yaTengo.push(ingrediente);
  }
  guardarSemana(lunes, semana);
}

/* Los platos de esa semana, en orden. Los de una receta que esta versión no tiene no se enseñan */
function platosDeLaSemana(lunes) {
  const ultimo = sumarDias(6, lunes);
  const platos = [];
  for (let i = 0; i < datos.platos.length; i++) {
    const plato = platoDesdeAjuste(datos.platos[i]);
    if (plato.fecha >= lunes && plato.fecha <= ultimo && recetaPorId(plato.receta)) { platos.push(plato); }
  }
  return platos.sort(compararHuecos);
}

function recetasDePlatos(platos) {
  const ids = [];
  for (let i = 0; i < platos.length; i++) {
    ids.push(platos[i].receta);
  }
  return ids;
}

function guardarPlato(plato) {
  ponerValorEn(datos.platos, idDePlato(plato.fecha, plato.comida), valorDePlato(plato));
}

function quitarPlato(id) {
  quitarPorId(datos.platos, id);
}

/* Sustituye lo de esa semana desde ese día por el menú nuevo; lo anterior no se toca */
function guardarMenu(lunes, desde, platos) {
  const anteriores = platosDeLaSemana(lunes);
  for (let i = 0; i < anteriores.length; i++) {
    if (anteriores[i].fecha >= desde && !buscarPorId(platos, anteriores[i].id)) { quitarPlato(anteriores[i].id); }
  }
  for (let i = 0; i < platos.length; i++) {
    guardarPlato(platos[i]);
  }
}

/* Lleva el plato a otro hueco; si allí había otro, se intercambian */
function moverPlato(id, fecha, comida) {
  const origen = platoDesdeAjuste(buscarPorId(datos.platos, id));
  const ajusteDestino = buscarPorId(datos.platos, idDePlato(fecha, comida));
  if (ajusteDestino) {
    const destino = platoDesdeAjuste(ajusteDestino);
    guardarPlato(Object.assign({}, destino, { fecha: origen.fecha, comida: origen.comida }));
  } else {
    quitarPlato(id);
  }
  guardarPlato(Object.assign({}, origen, { fecha: fecha, comida: comida }));
}

/* ---------- Sobras ---------- */
/*
 * Deja en un hueco posterior las sobras de un plato. En la lista de la semana cuenta como un plato más:
 * hay que cocinar para las dos comidas. Devuelve el plato nuevo, o null si no está el de origen, el hueco
 * no es posterior o está ocupado y no se pide reemplazar
 */
function crearSobras(idOrigen, fecha, comida, reemplazar) {
  const ajuste = buscarPorId(datos.platos, idOrigen);
  const id = idDePlato(fecha, comida);
  if (!ajuste || (!reemplazar && buscarPorId(datos.platos, id))) { return null; }
  const origen = platoDesdeAjuste(ajuste);
  const plato = {
    id: id, fecha: fecha, comida: comida, receta: origen.receta, personas: origen.personas, fijado: true, sobras: true
  };
  if (compararHuecos(plato, origen) <= 0) { return null; }
  guardarPlato(plato);
  return plato;
}

/* Lo que ya se cocinó otro día: de ese hueco no se pregunta el gasto */
function esHuecoDeSobras(id) {
  const ajuste = buscarPorId(datos.platos, id);
  return Boolean(ajuste) && platoDesdeAjuste(ajuste).sobras;
}

/* ---------- Copiar el menú de una semana en otra ---------- */
/*
 * Lo que se copiaría, sin cambiar nada: { platos (ya con su fecha nueva), enDestino (platos del destino
 * que se sustituirían), pasados y desconocidas (platos que no se copian) }
 */
function planDeCopia(lunesOrigen, lunesDestino) {
  const hoy = sumarDias(0);
  const desfase = Math.round((fechaDeTexto(lunesDestino) - fechaDeTexto(lunesOrigen)) / MILISEGUNDOS_DIA);
  const ultimo = sumarDias(6, lunesOrigen);
  const plan = { platos: [], enDestino: 0, pasados: 0, desconocidas: 0 };
  for (let i = 0; i < datos.platos.length; i++) {
    const plato = platoDesdeAjuste(datos.platos[i]);
    if (plato.fecha < lunesOrigen || plato.fecha > ultimo) { continue; }
    const fecha = sumarDias(desfase, plato.fecha);
    if (!recetaPorId(plato.receta)) {
      plan.desconocidas++;
    } else if (fecha < hoy) {
      plan.pasados++;
    } else {
      plan.platos.push(Object.assign(plato, { id: idDePlato(fecha, plato.comida), fecha: fecha }));
    }
  }
  plan.platos.sort(compararHuecos);
  const deDestino = platosDeLaSemana(lunesDestino);
  for (let i = 0; i < deDestino.length; i++) {
    if (deDestino[i].fecha >= hoy) { plan.enDestino++; }
  }
  return plan;
}

function copiarSuperDeLaSemana(lunesOrigen, lunesDestino) {
  const cadena = semanaGuardada(lunesOrigen).cadena;
  if (!cadena) { return; }
  const semana = semanaGuardada(lunesDestino);
  semana.cadena = cadena;
  guardarSemana(lunesDestino, semana);
}

/*
 * Devuelve el plan con "copiado". No cambia nada si no hay qué copiar, o si el destino tiene platos y no
 * se ha confirmado. Lo "ya tengo" y las marcas de cocinado no se copian
 */
function copiarMenu(lunesOrigen, lunesDestino, confirmado) {
  const plan = planDeCopia(lunesOrigen, lunesDestino);
  plan.copiado = plan.platos.length > 0 && (plan.enDestino === 0 || Boolean(confirmado));
  if (!plan.copiado) { return plan; }
  const hoy = sumarDias(0);
  guardarMenu(lunesDestino, hoy > lunesDestino ? hoy : lunesDestino, plan.platos);
  copiarSuperDeLaSemana(lunesOrigen, lunesDestino);
  return plan;
}

/* La fecha de un ajuste "semana:<lunes>" o "hecho:<fecha>:…", o null si no lleva */
function fechaDeAjusteDeRecetas(id) {
  if (id.startsWith(PREFIJO_SEMANA)) { return id.slice(PREFIJO_SEMANA.length); }
  return id.startsWith(PREFIJO_HECHO) ? id.split(":")[1] : null;
}

/* El historial mínimo: los platos, las semanas y las marcas de cocinado de hace más de tres semanas se borran */
function olvidarMenuViejo() {
  const limite = sumarDias(-DIAS_DE_HISTORIAL_DE_MENU);
  for (let i = datos.platos.length - 1; i >= 0; i--) {
    if (platoDesdeAjuste(datos.platos[i]).fecha < limite) { datos.platos.splice(i, 1); }
  }
  for (let i = datos.ajustesRecetas.length - 1; i >= 0; i--) {
    const fecha = fechaDeAjusteDeRecetas(datos.ajustesRecetas[i].id);
    if (fecha !== null && fecha < limite) { datos.ajustesRecetas.splice(i, 1); }
  }
}
