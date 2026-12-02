"use strict";
/*
 * Estimación de la nutrición de las recetas (lógica pura, sin DOM). Usa recetario-ingredientes.js y
 * recetario-nutricion.js. Todo es orientativo y por ración.
 *
 * Supuestos:
 *   - Sal, agua, especias y levadura no cuentan. Los ingredientes opcionales tampoco.
 *   - Aceite de freír: en las recetas fritas o rebozadas no se come todo el aceite de la sartén. Se cuenta
 *     como mucho lo de MAXIMO_ML_DE_ACEITE_AL_FREIR por ración.
 *   - No se descuenta ni se suma nada por la cocción (agua, grasa que suelta, alcohol que se evapora).
 *   - El líquido de cocer o los caldos se cuentan enteros.
 * Si falta el dato de un ingrediente que pesa (más del 10 % de lo que se come) o que es la fuente principal
 * de proteína, no se da ninguna cifra ni etiqueta. La fibra, igual pero por separado.
 */
const SIN_VALOR_NUTRICIONAL = ["sal", "agua", "pimienta", "pimenton", "laurel", "curry", "comino", "oregano", "canela", "levadura"];
const TECNICAS_CON_ACEITE_DE_FREIR = ["frito", "rebozado"];
const MAXIMO_ML_DE_ACEITE_AL_FREIR = 15;
const GRUPOS_CON_PROTEINA = ["legumbre", "carne", "carneProcesada", "pescado", "lacteo", "huevo"];
const MAXIMA_PARTE_SIN_DATOS = 0.1;
const KCAL_POR_GRAMO_DE_PROTEINA = 4;
const MINIMA_ENERGIA_DE_PROTEINA = 0.2;
const MINIMA_PROTEINA_POR_RACION = 15;
const MINIMA_FIBRA_POR_100_KCAL = 3;

function llevaAceiteDeFreir(receta) {
  for (let i = 0; i < TECNICAS_CON_ACEITE_DE_FREIR.length; i++) {
    if (receta.tecnica.includes(TECNICAS_CON_ACEITE_DE_FREIR[i])) { return true; }
  }
  return false;
}

/* La cantidad de la línea que de verdad se come (solo cambia con el aceite de freír) */
function cantidadQueSeCome(receta, linea) {
  if (linea.i !== "aceite" || !llevaAceiteDeFreir(receta)) { return linea.c; }
  return Math.min(linea.c, MAXIMO_ML_DE_ACEITE_AL_FREIR * receta.raciones);
}

/*
 * Gramos comestibles de una línea en toda la receta. Sin dato nutricional no se sabe qué se tira ni lo que
 * pesa un mililitro, así que se toma todo, a 1 g por ml. Devuelve null si no se puede pasar a gramos
 */
function gramosComestibles(receta, linea, dato) {
  const cantidad = cantidadQueSeCome(receta, linea);
  const parte = dato ? dato.parteComestible : 1;
  if (linea.u === "g") { return cantidad * parte; }
  if (linea.u === "ml") { return cantidad * (dato && dato.gPorMl ? dato.gPorMl : 1) * parte; }
  const gPorUd = INGREDIENTES_DE_RECETA[linea.i].gPorUd;
  return linea.u === "ud" && gPorUd ? cantidad * gPorUd * parte : null;
}

/* Las líneas que cuentan, con su dato (o null) y sus gramos (o null) */
function porcionesQueCuentan(receta) {
  const porciones = [];
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    if (linea.opcional || SIN_VALOR_NUTRICIONAL.includes(linea.i)) { continue; }
    const dato = NUTRICION_DE_INGREDIENTES[linea.i] || null;
    porciones.push({
      dato: dato, gramos: gramosComestibles(receta, linea, dato), grupo: INGREDIENTES_DE_RECETA[linea.i].grupo
    });
  }
  return porciones;
}

/* De lo que suele dar proteína, lo que más pesa; null si no lleva nada de eso */
function fuentePrincipalDeProteina(porciones) {
  let principal = null;
  for (let i = 0; i < porciones.length; i++) {
    const porcion = porciones[i];
    if (!GRUPOS_CON_PROTEINA.includes(porcion.grupo)) { continue; }
    if (principal === null || porcion.gramos > principal.gramos) { principal = porcion; }
  }
  return principal;
}

function pesoTotal(porciones) {
  let total = 0;
  for (let i = 0; i < porciones.length; i++) {
    total += porciones[i].gramos;
  }
  return total;
}

/* true si lo que no tiene ese valor es demasiado importante como para dar la cifra */
function faltaDemasiado(porciones, campo) {
  const principal = fuentePrincipalDeProteina(porciones);
  let sinDato = 0;
  for (let i = 0; i < porciones.length; i++) {
    const porcion = porciones[i];
    if (porcion.gramos === null) { return true; }
    if (porcion.dato && porcion.dato[campo] !== null) { continue; }
    if (porcion === principal && campo !== "fibra") { return true; }
    sinDato += porcion.gramos;
  }
  return sinDato > pesoTotal(porciones) * MAXIMA_PARTE_SIN_DATOS;
}

function sumaPorRacion(porciones, campo, raciones) {
  let total = 0;
  for (let i = 0; i < porciones.length; i++) {
    const porcion = porciones[i];
    if (porcion.dato) { total += porcion.gramos * (porcion.dato[campo] || 0) / 100; }
  }
  return total / raciones;
}

function llevaDatoAproximado(porciones) {
  for (let i = 0; i < porciones.length; i++) {
    if (porciones[i].dato && porciones[i].dato.aproximado) { return true; }
  }
  return false;
}

/*
 * Cifras sin redondear de una ración: { kcal, proteina, hidratos, fibra, aproximado }. "fibra" es null si
 * no se puede saber. Devuelve null si no se puede estimar la receta
 */
function nutricionPorRacion(receta) {
  const porciones = porcionesQueCuentan(receta);
  if (porciones.length === 0 || faltaDemasiado(porciones, "kcal")) { return null; }
  return {
    kcal: sumaPorRacion(porciones, "kcal", receta.raciones),
    proteina: sumaPorRacion(porciones, "proteina", receta.raciones),
    hidratos: sumaPorRacion(porciones, "hidratos", receta.raciones),
    fibra: faltaDemasiado(porciones, "fibra") ? null : sumaPorRacion(porciones, "fibra", receta.raciones),
    aproximado: llevaDatoAproximado(porciones)
  };
}

/* Recibe lo de nutricionPorRacion(), que puede ser null */
function esAltaEnProteina(nutricion) {
  return nutricion !== null && nutricion.proteina >= MINIMA_PROTEINA_POR_RACION &&
    nutricion.proteina * KCAL_POR_GRAMO_DE_PROTEINA >= nutricion.kcal * MINIMA_ENERGIA_DE_PROTEINA;
}

/* Etiqueta opcional "Más fibra" */
function tieneMasFibra(nutricion) {
  return nutricion !== null && nutricion.fibra !== null && nutricion.kcal > 0 &&
    nutricion.fibra * 100 >= nutricion.kcal * MINIMA_FIBRA_POR_100_KCAL;
}
