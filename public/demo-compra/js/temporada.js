"use strict";
/*
 * La temporada en España (sin DOM): qué apetece y qué está en su momento según la fecha. Solo recomienda:
 * puntúa para ordenar y nunca oculta nada. Las fechas son "AAAA-MM-DD" y los meses van del 1 al 12.
 */

/* Solo lo que de verdad tiene temporada: lo que hay igual todo el año no suma ni resta */
const TEMPORADA_DE_INGREDIENTE = {
  tomate: [6, 7, 8, 9],
  pepino: [5, 6, 7, 8, 9],
  "pimiento-verde": [5, 6, 7, 8, 9, 10, 11],
  "pimiento-rojo": [7, 8, 9, 10, 11],
  calabacin: [5, 6, 7, 8, 9],
  berenjena: [6, 7, 8, 9, 10],
  "judia-verde": [5, 6, 7, 8, 9, 10],
  "esparrago-verde": [3, 4, 5, 6],
  calabaza: [9, 10, 11, 12, 1, 2],
  puerro: [10, 11, 12, 1, 2, 3],
  repollo: [10, 11, 12, 1, 2, 3],
  brocoli: [10, 11, 12, 1, 2, 3, 4],
  coliflor: [10, 11, 12, 1, 2, 3, 4],
  espinaca: [10, 11, 12, 1, 2, 3, 4],
  alcachofa: [11, 12, 1, 2, 3, 4],
  naranja: [11, 12, 1, 2, 3, 4, 5],
  manzana: [9, 10, 11, 12, 1, 2],
  pera: [8, 9, 10, 11, 12, 1],
  kiwi: [11, 12, 1, 2, 3, 4],
  fresa: [3, 4, 5, 6],
  mejillon: [5, 6, 7, 8, 9, 10, 11, 12],
  emperador: [6, 7, 8, 9, 10]
};

/* Para sugerir en la lista: el producto de la familia tiene que llamarse empezando por una de las palabras */
const PRODUCTOS_DE_TEMPORADA = [
  { palabras: ["mandarina", "clementina"], meses: [10, 11, 12, 1, 2] },
  { palabras: ["naranja"], meses: [11, 12, 1, 2, 3, 4] },
  { palabras: ["caqui"], meses: [10, 11, 12] },
  { palabras: ["granada"], meses: [10, 11, 12] },
  { palabras: ["chirimoya"], meses: [10, 11, 12, 1] },
  { palabras: ["castaña"], meses: [10, 11, 12] },
  { palabras: ["uva"], meses: [8, 9, 10, 11] },
  { palabras: ["kiwi"], meses: [11, 12, 1, 2, 3] },
  { palabras: ["calabaza"], meses: [10, 11, 12, 1] },
  { palabras: ["boniato"], meses: [10, 11, 12, 1] },
  { palabras: ["alcachofa"], meses: [11, 12, 1, 2, 3, 4] },
  { palabras: ["fresa", "fresón"], meses: [3, 4, 5] },
  { palabras: ["níspero"], meses: [4, 5] },
  { palabras: ["espárrago"], meses: [4, 5, 6] },
  { palabras: ["cereza", "picota"], meses: [5, 6, 7] },
  { palabras: ["albaricoque"], meses: [5, 6, 7] },
  { palabras: ["melocotón", "nectarina", "paraguaya"], meses: [6, 7, 8, 9] },
  { palabras: ["ciruela"], meses: [6, 7, 8, 9] },
  { palabras: ["sandía"], meses: [6, 7, 8] },
  { palabras: ["melón"], meses: [7, 8, 9] },
  { palabras: ["higo", "breva"], meses: [8, 9] }
];

/* Un producto comprado hace menos que esto no se sugiere */
const DIAS_SIN_COMPRAR_LO_DE_TEMPORADA = 14;

/* ---------- El clima de cada receta ---------- */
const PLATO_CALIENTE = "caliente";
const PLATO_FRESCO = "fresco";
const NOMBRE_DE_PLATO_FRESCO = /^(gazpacho|salmorejo|ajoblanco|ensalada|pipirrana)\b/;
const NOMBRE_DE_CUCHARA_HERVIDO = /\b(sopa|crema|caldo|cocido|potaje)\b/;
const COMIDAS_CON_CLIMA = ["comida", "cena"];
/* Lo que las reglas de arriba no aciertan; null: vale para cualquier tiempo */
const CLIMA_DE_EXCEPCION = {
  "ensalada-lentejas": null,
  "ensaladilla-rusa": null,
  "pasta-salmon-espinacas": null,
  "compota-pera-manzana": null,
  "arroz-con-leche": null,
  "natillas-caseras": null
};

/* Puntos según el mes (de enero a diciembre) */
const FRIO = { caliente: 2, fresco: -3 };
const ENTRETIEMPO = { caliente: 1, fresco: -1 };
const TEMPLADO = { caliente: 0, fresco: 0 };
const CALOR = { caliente: -2, fresco: 2 };
const CLIMA_POR_MES = [
  FRIO, FRIO, ENTRETIEMPO, ENTRETIEMPO, TEMPLADO, CALOR, CALOR, CALOR, CALOR, ENTRETIEMPO, FRIO, FRIO
];
const MAXIMO_DE_PUNTOS_POR_INGREDIENTES = 2;

function mesDeFecha(fecha) {
  return fechaDeTexto(fecha).getMonth() + 1;
}

function esSoloEnCrudo(receta) {
  return COMIDAS_CON_CLIMA.includes(receta.tipo) && receta.tecnica.length === 1 && receta.tecnica[0] === "crudo";
}

/* "caliente", "fresco" o null */
function climaDeReceta(receta) {
  if (Object.hasOwn(CLIMA_DE_EXCEPCION, receta.id)) { return CLIMA_DE_EXCEPCION[receta.id]; }
  const nombre = normalizar(receta.nombre);
  if (NOMBRE_DE_PLATO_FRESCO.test(nombre) || esSoloEnCrudo(receta)) { return PLATO_FRESCO; }
  const hervidoDeCuchara = receta.tecnica.includes("hervido") && NOMBRE_DE_CUCHARA_HERVIDO.test(nombre);
  return receta.tecnica.includes("guiso") || hervidoDeCuchara ? PLATO_CALIENTE : null;
}

function puntosPorClima(receta, mes) {
  const clima = climaDeReceta(receta);
  return clima === null ? 0 : CLIMA_POR_MES[mes - 1][clima];
}

/* +1 por cada ingrediente en su temporada y -1 por cada uno fuera de ella, con tope; lo opcional no cuenta */
function puntosPorIngredientesDeTemporada(receta, mes) {
  let dentro = 0;
  let fuera = 0;
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    if (linea.opcional || !Object.hasOwn(TEMPORADA_DE_INGREDIENTE, linea.i)) { continue; }
    if (TEMPORADA_DE_INGREDIENTE[linea.i].includes(mes)) {
      dentro++;
    } else {
      fuera++;
    }
  }
  return Math.min(dentro, MAXIMO_DE_PUNTOS_POR_INGREDIENTES) - Math.min(fuera, MAXIMO_DE_PUNTOS_POR_INGREDIENTES);
}

/* El clima que en cada mes (de enero a diciembre) apetece tan poco que va al final de las listas; o null */
const CLIMA_AL_FINAL_POR_MES = [
  PLATO_FRESCO, PLATO_FRESCO, null, null, null, PLATO_CALIENTE, PLATO_CALIENTE, PLATO_CALIENTE, null, null,
  PLATO_FRESCO, PLATO_FRESCO
];

/* Sigue a la vista, pero detrás de las demás: los fríos en invierno y los de cuchara en verano */
function esDeOtraEpoca(receta, fecha) {
  const alFinal = CLIMA_AL_FINAL_POR_MES[mesDeFecha(fecha) - 1];
  return alFinal !== null && climaDeReceta(receta) === alFinal;
}

/* Cuanto más alto, más apetece esa receta en esa fecha */
function puntosDeTemporada(receta, fecha) {
  const mes = mesDeFecha(fecha);
  return puntosPorIngredientesDeTemporada(receta, mes) + puntosPorClima(receta, mes);
}
