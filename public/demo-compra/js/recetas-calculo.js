"use strict";
/*
 * Cuentas de las recetas (sin DOM): qué producto del catálogo vale para cada ingrediente, cuánto cuesta,
 * qué hay ya en casa, lo saludable, los alérgenos, los filtros y el orden (con la temporada y los votos).
 * Los datos están en
 * recetario-ingredientes.js (INGREDIENTES_DE_RECETA) y recetario.js (RECETAS). Los precios van en euros.
 */

/* "Con lo de casa": como mucho faltan estas y, además, en casa está al menos la mitad */
const MAXIMO_FALTAS_CON_LO_DE_CASA = 2;
/* El filtro "Hasta 5 ingredientes" */
const MAXIMO_DE_POCOS_INGREDIENTES = 5;
/* Para ordenar "Más baratas": cada punto de temporada pesa como estos euros menos */
const EUROS_POR_PUNTO_DE_TEMPORADA = 0.3;
/* Un 1 %: el tamaño del envase sale de dividir dos precios redondeados */
const MARGEN_DE_ENVASE = 0.01;
const LETRAS_DEL_INDICE = 2;
/* Se puede llevar un formato más caro por medida si así se paga menos, pero no más de estas veces lo mínimo */
const MAXIMO_SOBREPRECIO_POR_MEDIDA = 2.5;
/* Gramos o mililitros que caben en una medida del catálogo; en unidades, una */
const TAMANO_DE_MEDIDA = { kg: 1000, litro: 1000, ud: 1 };

const ALERGENOS_DE_RECETA = [
  { id: "gluten", nombre: "Gluten" }, { id: "crustaceos", nombre: "Crustáceos" }, { id: "huevo", nombre: "Huevo" },
  { id: "pescado", nombre: "Pescado" }, { id: "cacahuetes", nombre: "Cacahuetes" }, { id: "soja", nombre: "Soja" },
  { id: "leche", nombre: "Leche" }, { id: "frutos_cascara", nombre: "Frutos de cáscara" }, { id: "apio", nombre: "Apio" },
  { id: "mostaza", nombre: "Mostaza" }, { id: "sesamo", nombre: "Sésamo" }, { id: "sulfitos", nombre: "Sulfitos" },
  { id: "altramuces", nombre: "Altramuces" }, { id: "moluscos", nombre: "Moluscos" }
];

/* ---------- Saludable: por ración y orientativo ---------- */
const NIVELES_SALUDABLES = [
  { id: "muy", nombre: "Muy saludable" }, { id: "equilibrada", nombre: "Equilibrada" }, { id: "capricho", nombre: "Capricho" }
];
const TECNICAS_DE_CAPRICHO = ["frito", "rebozado"];
const GRUPOS_VEGETALES = ["verdura", "legumbre", "fruta"];
const CARNE_PICADA = "carne-picada";
/* Todo lo que lleva cerdo. La carne picada suele ser mezcla: se quita sin cerdo y sin ternera */
const INGREDIENTES_DE_CERDO = [
  "lomo-cerdo", "solomillo-cerdo", "costilla-cerdo", "bacon", "chorizo", "jamon-serrano", "jamon-cocido", CARNE_PICADA
];
/* Las usan el menú de la semana y los filtros de "Una receta" */
const DIETAS_DEL_MENU = [
  { id: "sin-carne", nombre: "Sin carne", grupos: ["carne", "carneProcesada"], ingredientes: ["caldo-pollo"] },
  { id: "sin-pescado", nombre: "Sin pescado ni marisco", grupos: ["pescado"], ingredientes: ["caldo-pescado"] },
  { id: "sin-cerdo", nombre: "Sin cerdo", grupos: [], ingredientes: INGREDIENTES_DE_CERDO },
  { id: "sin-ternera", nombre: "Sin ternera", grupos: [], ingredientes: ["ternera-guisar", "filete-ternera", CARNE_PICADA] }
];
/* Las salsas ya hechas no cuentan como verdura: inflarían un plato de pasta */
const SALSAS_QUE_NO_SON_VERDURA = ["tomate-frito"];
/* Carne roja y picada: un plato con ellas nunca es "muy saludable" */
const CARNES_ROJAS = [
  "carne-picada", "ternera-guisar", "filete-ternera", "lomo-cerdo", "solomillo-cerdo", "costilla-cerdo"
];
/* El grupo de los cereales sin integrar: los integrales van aparte */
const GRUPO_DE_CEREAL_REFINADO = "cereal";
/* Masas hechas con mucha grasa: el plato que las lleva es capricho */
const MASAS_GRASAS = ["masa-quebrada", "masa-empanada"];
const PATRON_GRATINADO_O_BECHAMEL = /gratin|bechamel/;
const MINIMO_DE_VEGETALES = 150;
/* A partir de aquí, la pasta, el arroz o el pan blanco piden varias veces su peso en vegetales */
const CEREAL_REFINADO_QUE_PESA = 40;
const VEGETALES_POR_GRAMO_DE_CEREAL = 3;
const MAXIMO_DE_CARNE_PROCESADA = 40;
const MAXIMO_DE_AZUCAR = 10;
/* Nata y queso por ración: por encima del primero no es "muy"; por encima del segundo es capricho */
const MAXIMO_LIGERO_DE_NATA_Y_QUESO = 20;
const MAXIMO_DE_NATA_Y_QUESO = 60;
const MAXIMA_GRASA = 15;
/* Mantequilla y mayonesa por ración, y beicon: por encima, capricho */
const MAXIMO_DE_GRASA_DE_CAPRICHO = 25;
const MAXIMO_DE_BEICON = 25;
/* La leche de coco pesa como la nata. El queso fresco y el requesón no bastan para hacer capricho un plato */
const PATRON_NATA_O_QUESO = /^(nata|queso|mozzarella|leche-coco)(-|$)/;
const QUESOS_LIGEROS = ["queso-fresco", "queso-requeson"];
const PATRON_ACEITE = /^aceite(-|$)/;

/* ---------- Emparejar con el catálogo ---------- */
/* Como explica recetario-ingredientes.js: sin tildes, solo letras, números y "%", con un espacio a cada lado */
function nombreParaEmparejar(nombre) {
  return " " + normalizar(nombre).replace(/[^a-z0-9%]+/g, " ").trim() + " ";
}

/* El tamaño del envase en gramos, mililitros o unidades; null si no consta el precio por medida */
function tamanoDeEnvase(entrada) {
  const porMedida = entrada.porMedida;
  if (!porMedida || !(porMedida.importe > 0) || !TAMANO_DE_MEDIDA[porMedida.medida]) { return null; }
  return entrada.precio.precio / porMedida.importe * TAMANO_DE_MEDIDA[porMedida.medida];
}

/* Los productos por el principio de cada una de sus palabras, para no recorrer el catálogo entero cada vez */
function indiceDeProductos(entradas) {
  const indice = new Map();
  for (let i = 0; i < entradas.length; i++) {
    const envase = tamanoDeEnvase(entradas[i]);
    if (envase === null) { continue; }
    const candidato = { entrada: entradas[i], texto: nombreParaEmparejar(entradas[i].precio.nombre), envase: envase };
    const palabras = candidato.texto.trim().split(" ");
    const apuntadas = new Set();
    for (let j = 0; j < palabras.length; j++) {
      const clave = palabras[j].slice(0, LETRAS_DEL_INDICE);
      if (apuntadas.has(clave)) { continue; }
      apuntadas.add(clave);
      if (!indice.has(clave)) { indice.set(clave, []); }
      indice.get(clave).push(candidato);
    }
  }
  return indice;
}

/* Cada palabra casa con el principio de una palabra del nombre; si acaba en espacio, tiene que ser entera */
function llevaPalabra(texto, palabra) {
  return texto.includes(" " + palabra);
}

function cumpleBusqueda(candidato, buscar) {
  if (candidato.entrada.porMedida.medida !== buscar.medida) { return false; }
  if (candidato.envase < buscar.minimo * (1 - MARGEN_DE_ENVASE)) { return false; }
  if (candidato.envase > buscar.maximo * (1 + MARGEN_DE_ENVASE)) { return false; }
  for (let i = 0; i < buscar.todas.length; i++) {
    if (!llevaPalabra(candidato.texto, buscar.todas[i])) { return false; }
  }
  for (let i = 0; i < buscar.ninguna.length; i++) {
    if (llevaPalabra(candidato.texto, buscar.ninguna[i])) { return false; }
  }
  return true;
}

function esMasBarato(candidato, elegido) {
  const diferencia = candidato.entrada.porMedida.importe - elegido.entrada.porMedida.importe;
  return diferencia < 0 || (diferencia === 0 && candidato.entrada.precio.precio < elegido.entrada.precio.precio);
}

function productoDeCandidato(candidato) {
  return {
    nombre: candidato.entrada.precio.nombre, precio: candidato.entrada.precio.precio,
    porMedida: candidato.entrada.porMedida, envase: candidato.envase
  };
}

function compararPorPrecioDeEnvase(primero, segundo) {
  return primero.precio - segundo.precio || primero.porMedida.importe - segundo.porMedida.importe;
}

/*
 * Los formatos entre los que elegir según la cantidad: sin los muy caros por medida ni los que no cuestan
 * menos que otro que trae más
 */
function formatosRazonables(cumplen, masBarato) {
  const maximo = masBarato.entrada.porMedida.importe * MAXIMO_SOBREPRECIO_POR_MEDIDA;
  const asequibles = [];
  for (let i = 0; i < cumplen.length; i++) {
    if (cumplen[i].entrada.porMedida.importe <= maximo) { asequibles.push(productoDeCandidato(cumplen[i])); }
  }
  asequibles.sort(compararPorPrecioDeEnvase);
  const formatos = [];
  let mayorEnvase = 0;
  for (let i = 0; i < asequibles.length; i++) {
    if (asequibles[i].envase > mayorEnvase) {
      formatos.push(asequibles[i]);
      mayorEnvase = asequibles[i].envase;
    }
  }
  return formatos;
}

/*
 * El más barato por medida de los que cumplen todo, con los formatos entre los que elegir en "formatos";
 * si no hay ninguno, null: las reglas no se relajan
 */
function productoDeCatalogoPara(indice, buscar) {
  const candidatos = indice.get(buscar.todas[0].slice(0, LETRAS_DEL_INDICE)) || [];
  const cumplen = [];
  let elegido = null;
  for (let i = 0; i < candidatos.length; i++) {
    if (!cumpleBusqueda(candidatos[i], buscar)) { continue; }
    cumplen.push(candidatos[i]);
    if (!elegido || esMasBarato(candidatos[i], elegido)) { elegido = candidatos[i]; }
  }
  if (!elegido) { return null; }
  return Object.assign(productoDeCandidato(elegido), { formatos: formatosRazonables(cumplen, elegido) });
}

/* Envases enteros que cubren "necesario", en la unidad del envase; al menos uno */
function envasesPara(producto, necesario) {
  return Math.max(1, Math.ceil(necesario / producto.envase - MARGEN_DE_ENVASE));
}

/* El formato con el que menos se paga en total por esa cantidad; si empatan, el más barato por medida */
function formatoPara(producto, necesario) {
  const formatos = producto.formatos || [producto];
  let mejor = null;
  let menor = 0;
  for (let i = 0; i < formatos.length; i++) {
    const coste = redondearCentimos(envasesPara(formatos[i], necesario) * formatos[i].precio);
    if (mejor === null || coste < menor ||
        (coste === menor && formatos[i].porMedida.importe < mejor.porMedida.importe)) {
      mejor = formatos[i];
      menor = coste;
    }
  }
  return mejor;
}

/* { idIngrediente: producto del catálogo o null } */
function emparejarIngredientes(ingredientes, entradas) {
  const indice = indiceDeProductos(entradas);
  const precios = {};
  const ids = Object.keys(ingredientes);
  for (let i = 0; i < ids.length; i++) {
    const buscar = ingredientes[ids[i]].buscar;
    precios[ids[i]] = buscar && !ingredientes[ids[i]].basico ? productoDeCatalogoPara(indice, buscar) : null;
  }
  return precios;
}

/* Por cadena: { entradas, precios }. Solo se rehace cuando se adopta otro catálogo (otra publicación) */
const emparejadosDeRecetas = {};

/* null si de esa cadena no hay catálogo con precios a mano */
function preciosDeIngredientes(cadena) {
  const cargado = cadena ? catalogos.cargados[cadena] : null;
  if (!cargado || !cargado.publicacion || cargado.entradas.length === 0) { return null; }
  const hecho = emparejadosDeRecetas[cadena];
  if (hecho && hecho.entradas === cargado.entradas) { return hecho.precios; }
  const precios = emparejarIngredientes(INGREDIENTES_DE_RECETA, cargado.entradas);
  emparejadosDeRecetas[cadena] = { entradas: cargado.entradas, precios: precios };
  return precios;
}

/* ---------- Unidades ---------- */
/* Lo que pesa en gramos (o mililitros) una cantidad de receta; 0 si no se sabe o es "al gusto" */
function gramosDeCantidad(ingrediente, cantidad, unidad) {
  if (unidad === "g" || unidad === "ml") { return cantidad; }
  return unidad === "ud" && ingrediente.gPorUd ? cantidad * ingrediente.gPorUd : 0;
}

/*
 * Pasa una cantidad a otra unidad ("g", "ml" o "ud"; también "kg" y "litro" como origen).
 * Devuelve null si no se puede sin inventar
 */
function convertirCantidad(ingrediente, cantidad, de, a) {
  if (de === "kg") { return convertirCantidad(ingrediente, cantidad * 1000, "g", a); }
  if (de === "litro") { return convertirCantidad(ingrediente, cantidad * 1000, "ml", a); }
  if (de === a) { return cantidad; }
  if (de === "ud" && a === "g" && ingrediente.gPorUd) { return cantidad * ingrediente.gPorUd; }
  if (de === "g" && a === "ud" && ingrediente.gPorUd) { return cantidad / ingrediente.gPorUd; }
  return null;
}

/* La unidad en la que el catálogo mide el envase */
function unidadDeEnvase(medida) {
  if (medida === "kg") { return "g"; }
  return medida === "litro" ? "ml" : "ud";
}

/* ---------- Lo que hay en casa ---------- */
function apuntarEnIndiceDeNombres(indice, nombre, producto) {
  const clave = sinPlural(nombre);
  if (!indice.has(clave)) { indice.set(clave, []); }
  indice.get(clave).push(producto);
}

/*
 * Los productos de la familia por cómo se llaman: manda el nombre y después lo aprendido al corregir.
 * Puede haber varios con el mismo (dos móviles a la vez): van todos
 */
function productosPorSuNombre() {
  const indice = new Map();
  const vivos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado) { vivos.push(datos.productos[i]); }
  }
  for (let i = 0; i < vivos.length; i++) {
    apuntarEnIndiceDeNombres(indice, vivos[i].nombre, vivos[i]);
  }
  const porAlias = new Map();
  for (let i = 0; i < vivos.length; i++) {
    const alias = vivos[i].alias || [];
    for (let j = 0; j < alias.length; j++) {
      if (!indice.has(sinPlural(alias[j]))) { apuntarEnIndiceDeNombres(porAlias, alias[j], vivos[i]); }
    }
  }
  return new Map([...indice, ...porAlias]);
}

/* Los productos de la familia que se llaman como alguno de los nombres del ingrediente */
function productosDeIngrediente(ingrediente, porNombre) {
  const nombres = ingrediente.enCasa.concat(ingrediente.nombre);
  const encontrados = [];
  for (let i = 0; i < nombres.length; i++) {
    const homonimos = porNombre.get(sinPlural(nombres[i])) || [];
    for (let j = 0; j < homonimos.length; j++) {
      if (!encontrados.includes(homonimos[j])) { encontrados.push(homonimos[j]); }
    }
  }
  return encontrados;
}

/* Las existencias sin acabar de cada ingrediente, caducadas incluidas: { idIngrediente: [existencia] } */
function existenciasPorIngrediente(ingredientes) {
  const porNombre = productosPorSuNombre();
  const casa = {};
  const ids = Object.keys(ingredientes);
  for (let i = 0; i < ids.length; i++) {
    const productos = productosDeIngrediente(ingredientes[ids[i]], porNombre);
    const existencias = [];
    for (let j = 0; j < productos.length; j++) {
      const existencia = existenciaDe(productos[j].id);
      if (existencia && estadoDe(existencia) !== "acabado") { existencias.push(existencia); }
    }
    casa[ids[i]] = existencias;
  }
  return casa;
}

/* Lo caducado no es tener algo en casa */
function casaSinCaducado(casa) {
  const vigente = {};
  const ids = Object.keys(casa);
  for (let i = 0; i < ids.length; i++) {
    const existencias = [];
    for (let j = 0; j < casa[ids[i]].length; j++) {
      const caduca = casa[ids[i]][j].caduca;
      if (!caduca || diasHasta(caduca) >= 0) { existencias.push(casa[ids[i]][j]); }
    }
    vigente[ids[i]] = existencias;
  }
  return vigente;
}

/* Lo que las recetas dan por "en casa": sin lo acabado ni lo caducado */
function casaPorIngrediente(ingredientes) {
  return casaSinCaducado(existenciasPorIngrediente(ingredientes));
}

/*
 * Cuánto cubre lo de casa de lo que pide la receta: { falta, comprobar }. Sin cantidad apuntada, o en una
 * unidad que no se puede convertir, se da por cubierto (en el segundo caso, avisando de que se mire)
 */
function cubiertoConCasa(ingrediente, existencias, cantidad, unidad) {
  if (existencias.length === 0) { return { falta: cantidad, enCasa: false, comprobar: false }; }
  let hay = 0;
  let comprobar = false;
  for (let i = 0; i < existencias.length; i++) {
    const cuenta = cuentaDe(existencias[i]);
    if (!cuenta || unidad === "al gusto") { return { falta: 0, enCasa: true, comprobar: false }; }
    const convertida = convertirCantidad(ingrediente, existencias[i].cantidad, cuenta.unidad, unidad);
    if (convertida === null) {
      comprobar = true;
    } else {
      hay += convertida;
    }
  }
  if (comprobar || hay >= cantidad) { return { falta: 0, enCasa: true, comprobar: comprobar && hay < cantidad }; }
  return { falta: cantidad - hay, enCasa: false, comprobar: false };
}

/* La fecha de caducidad más cercana de lo que se usaría, o null */
function primeraCaducidad(existencias) {
  let primera = null;
  for (let i = 0; i < existencias.length; i++) {
    const fecha = existencias[i].caduca;
    if (fecha && (primera === null || fecha < primera)) { primera = fecha; }
  }
  return primera;
}

/* ---------- Coste ---------- */
/* La cantidad en la unidad del envase (0 si es "al gusto"), o null si las unidades no se pueden comparar */
function cantidadEnUnidadDeEnvase(ingrediente, producto, cantidad, unidad) {
  if (unidad === "al gusto") { return 0; }
  return convertirCantidad(ingrediente, cantidad, unidad, unidadDeEnvase(producto.porMedida.medida));
}

/* Envases enteros que hay que llevarse, o null */
function envasesNecesarios(ingrediente, producto, cantidad, unidad) {
  const necesario = cantidadEnUnidadDeEnvase(ingrediente, producto, cantidad, unidad);
  return necesario === null ? null : envasesPara(producto, necesario);
}

/* Lo que vale lo que se gasta en la receta, o null */
function costeDeLoUsado(ingrediente, producto, cantidad, unidad) {
  if (unidad === "al gusto") { return 0; }
  const medida = producto.porMedida.medida;
  const usado = convertirCantidad(ingrediente, cantidad, unidad, unidadDeEnvase(medida));
  return usado === null ? null : usado / TAMANO_DE_MEDIDA[medida] * producto.porMedida.importe;
}

/* ---------- Una receta para tantas personas ---------- */
function cantidadParaPersonas(receta, linea, personas) {
  return linea.c * personas / receta.raciones;
}

/*
 * "estado": "basico", "casa" o "falta". "coste" (lo que hay que comprar) y "usa" son null si no se sabe el
 * precio; lo básico y lo que ya está no cuesta comprarlo
 */
function lineaDeReceta(receta, linea, personas, casa, precios) {
  const ingrediente = INGREDIENTES_DE_RECETA[linea.i];
  const cantidad = cantidadParaPersonas(receta, linea, personas);
  const resultado = {
    id: linea.i, ingrediente: ingrediente, cantidad: cantidad, unidad: linea.u, opcional: Boolean(linea.opcional),
    estado: "basico", comprobar: false, falta: 0, producto: null, envases: null, coste: null, usa: null
  };
  if (ingrediente.basico) { return resultado; }
  const cubierto = cubiertoConCasa(ingrediente, casa[linea.i], cantidad, linea.u);
  resultado.estado = cubierto.enCasa ? "casa" : "falta";
  resultado.comprobar = cubierto.comprobar;
  resultado.falta = cubierto.falta;
  let producto = precios ? precios[linea.i] : null;
  if (!producto) { return resultado; }
  if (!cubierto.enCasa) {
    const necesario = cantidadEnUnidadDeEnvase(ingrediente, producto, cubierto.falta, linea.u);
    if (necesario !== null) { producto = formatoPara(producto, necesario); }
  }
  resultado.usa = costeDeLoUsado(ingrediente, producto, cantidad, linea.u);
  if (cubierto.enCasa) { return resultado; }
  resultado.producto = producto;
  resultado.envases = envasesNecesarios(ingrediente, producto, cubierto.falta, linea.u);
  resultado.coste = resultado.envases === null ? null : redondearCentimos(resultado.envases * producto.precio);
  return resultado;
}

/* Lo opcional no cuenta como falta ni suma */
function sumarLineaAlTotal(total, linea) {
  if (linea.estado === "basico" || linea.opcional) { return; }
  if (linea.usa === null) {
    total.usasIncompleto = true;
  } else {
    total.usas += linea.usa;
  }
  if (linea.estado !== "falta") { return; }
  /* "faltan" son todas las que se compran; "faltanQueCuentan", solo lo que hay que tener de verdad */
  total.faltan++;
  if (cuentaEnLaReceta(linea.id, linea.unidad, linea.opcional)) { total.faltanQueCuentan++; }
  if (linea.coste === null) {
    total.sinPrecio++;
  } else {
    total.compras += linea.coste;
  }
}

/* Lo que falta y no es opcional */
function lineasQueSeCompran(lineas) {
  const elegidas = [];
  for (let i = 0; i < lineas.length; i++) {
    if (lineas[i].estado === "falta" && !lineas[i].opcional) { elegidas.push(lineas[i]); }
  }
  return elegidas;
}

/* Solo pasa con las de la familia: entonces no se sabe lo que cuesta, lo que falta ni lo sana que es */
function sinIngredientes(receta) {
  return receta.ingredientes.length === 0;
}

/*
 * Una de la familia a la que le pueden faltar ingredientes (también la que no tiene ninguno): no se dice lo
 * que cuesta, ni su nutrición, ni lo sana que es, ni si es de temporada
 */
function puedeFaltarleAlgo(receta) {
  return Boolean(receta.propia) && !receta.completa;
}

function evaluacionSinDatos(receta) {
  return {
    receta: receta, lineas: [], faltan: null, faltanQueCuentan: null, sinPrecio: 0, compras: null, usas: null, usasIncompleto: false,
    conPrecios: false, caduca: null, reparto: null
  };
}

/* Lo que falta se sigue sabiendo con lo puesto; el dinero no */
function ocultarCoste(total) {
  Object.assign(total, { compras: null, usas: null, usasIncompleto: false, sinPrecio: 0, conPrecios: false, reparto: null });
}

/* "precios": lo de preciosDeIngredientes() o preciosDeComparar(), o null para no contar dinero */
function evaluarReceta(receta, personas, casa, precios) {
  if (sinIngredientes(receta)) { return evaluacionSinDatos(receta); }
  const total = {
    receta: receta, lineas: [], faltan: 0, faltanQueCuentan: 0, sinPrecio: 0, compras: 0, usas: 0, usasIncompleto: false,
    conPrecios: precios !== null, caduca: null, reparto: null
  };
  const usadas = [];
  for (let i = 0; i < receta.ingredientes.length; i++) {
    total.lineas.push(lineaDeReceta(receta, receta.ingredientes[i], personas, casa, precios));
  }
  const porCadena = cadenasDePrecios(precios);
  if (porCadena) { total.reparto = aplicarReparto(porCadena, lineasQueSeCompran(total.lineas)); }
  for (let i = 0; i < total.lineas.length; i++) {
    const linea = total.lineas[i];
    sumarLineaAlTotal(total, linea);
    if (linea.estado === "casa" && !linea.opcional) { usadas.push(...casa[linea.id]); }
  }
  total.compras = redondearCentimos(total.compras);
  total.usas = redondearCentimos(total.usas);
  total.caduca = primeraCaducidad(usadas);
  if (puedeFaltarleAlgo(receta)) { ocultarCoste(total); }
  return total;
}

/* Lo que cuesta lo que se gasta, por persona; null si no hay precios o falta alguno */
function precioPorRacion(evaluacion, personas) {
  return evaluacion.conPrecios && !evaluacion.usasIncompleto ? evaluacion.usas / personas : null;
}

/* ---------- Saludable, alérgenos y dieta ---------- */
function sumarGramos(gramos, id, ingrediente, peso) {
  if (GRUPOS_VEGETALES.includes(ingrediente.grupo) && !SALSAS_QUE_NO_SON_VERDURA.includes(id)) { gramos.vegetales += peso; }
  if (ingrediente.grupo === "carneProcesada") { gramos.carneProcesada += peso; }
  if (ingrediente.grupo === "azucar") { gramos.azucar += peso; }
  if (ingrediente.grupo === "grasa" && !PATRON_ACEITE.test(id)) { gramos.grasa += peso; }
  if (ingrediente.grupo === GRUPO_DE_CEREAL_REFINADO) { gramos.refinado += peso; }
  if (CARNES_ROJAS.includes(id)) { gramos.carneRoja += peso; }
  if (id === "bacon") { gramos.beicon += peso; }
  if (!PATRON_NATA_O_QUESO.test(id)) { return; }
  gramos.nataOQueso += peso;
  if (!QUESOS_LIGEROS.includes(id)) { gramos.nataOQuesoGraso += peso; }
}

/* Sin contar lo opcional */
function gramosPorRacion(receta) {
  const gramos = {
    vegetales: 0, carneProcesada: 0, carneRoja: 0, refinado: 0, nataOQueso: 0, nataOQuesoGraso: 0, grasa: 0, azucar: 0, beicon: 0
  };
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    if (linea.opcional) { continue; }
    const ingrediente = INGREDIENTES_DE_RECETA[linea.i];
    sumarGramos(gramos, linea.i, ingrediente, gramosDeCantidad(ingrediente, linea.c, linea.u) / receta.raciones);
  }
  return gramos;
}

function usaTecnicaDeCapricho(receta) {
  for (let i = 0; i < TECNICAS_DE_CAPRICHO.length; i++) {
    if (receta.tecnica.includes(TECNICAS_DE_CAPRICHO[i])) { return true; }
  }
  return false;
}

function esGratinadoOConBechamel(receta) {
  return PATRON_GRATINADO_O_BECHAMEL.test(normalizar(receta.nombre + " " + receta.pasos.join(" ")));
}

function esCapricho(receta, gramos) {
  return usaTecnicaDeCapricho(receta) || gramos.azucar > MAXIMO_DE_AZUCAR ||
    gramos.carneProcesada > MAXIMO_DE_CARNE_PROCESADA || gramos.nataOQuesoGraso > MAXIMO_DE_NATA_Y_QUESO ||
    gramos.grasa > MAXIMO_DE_GRASA_DE_CAPRICHO || gramos.beicon > MAXIMO_DE_BEICON || llevaAlgunIngrediente(receta, MASAS_GRASAS);
}

/* Bastantes vegetales (también frente al cereal refinado) y nada de lo que pesa */
function esMuySaludable(receta, gramos) {
  const proporcionado = gramos.refinado < CEREAL_REFINADO_QUE_PESA ||
    gramos.vegetales >= gramos.refinado * VEGETALES_POR_GRAMO_DE_CEREAL;
  return gramos.vegetales >= MINIMO_DE_VEGETALES && proporcionado && gramos.carneRoja === 0 &&
    gramos.carneProcesada === 0 && gramos.azucar === 0 && gramos.grasa <= MAXIMA_GRASA &&
    gramos.nataOQueso <= MAXIMO_LIGERO_DE_NATA_Y_QUESO && !esGratinadoOConBechamel(receta);
}

function calcularNivelSaludable(receta) {
  if (puedeFaltarleAlgo(receta)) { return null; }
  const gramos = gramosPorRacion(receta);
  if (esCapricho(receta, gramos)) { return "capricho"; }
  return esMuySaludable(receta, gramos) ? "muy" : "equilibrada";
}

/* Las recetas no cambian y el generador pregunta miles de veces: cada cuenta se hace una sola vez */
const nivelesCalculados = new WeakMap();
const nutricionesCalculadas = new WeakMap();

function calculadoUnaVez(cache, receta, calcular) {
  if (!cache.has(receta)) { cache.set(receta, calcular(receta)); }
  return cache.get(receta);
}

/* "muy", "equilibrada", "capricho" o null si no se sabe */
function nivelSaludable(receta) {
  return calculadoUnaVez(nivelesCalculados, receta, calcularNivelSaludable);
}

/* ---------- Nutrición (lo de recetas-nutricion.js) ---------- */
function calcularNutricion(receta) {
  return puedeFaltarleAlgo(receta) ? null : nutricionPorRacion(receta);
}

/* Puede ser null: faltan datos */
function nutricionDeReceta(receta) {
  return calculadoUnaVez(nutricionesCalculadas, receta, calcularNutricion);
}

function recetaAltaEnProteina(receta) {
  return esAltaEnProteina(nutricionDeReceta(receta));
}

/* ---------- Qué plato es (para su dibujo) ---------- */
const PANES = ["pan", "pan-integral", "pan-hamburguesa", "pan-pita"];
const PASTAS = ["macarron", "macarron-integral", "fideo", "espagueti", "placas-lasana", "canelones", "noqui"];
const ARROCES_Y_GRANOS = ["arroz", "arroz-integral", "cuscus", "quinoa"];
const GRUPOS_DE_POSTRE = ["azucar", "fruta"];
const COMIDAS_PEQUENAS = ["desayuno", "merienda"];
const PROTEINAS_CON_DIBUJO = ["pescado", "ave", "cerdo", "ternera", "legumbre", "huevo"];

function llevaAlgunIngrediente(receta, ids) {
  for (let i = 0; i < receta.ingredientes.length; i++) {
    if (!receta.ingredientes[i].opcional && ids.includes(receta.ingredientes[i].i)) { return true; }
  }
  return false;
}

/*
 * "pizza", "pan", "dulce", la de su proteína ("pescado", "ave", "cerdo", "ternera", "legumbre", "huevo") y,
 * para las de verdura, "pasta", "arroz" o "verdura". "cerdo" pasa a "embutido" si no lleva carne fresca
 */
function categoriaDeReceta(receta) {
  if (llevaAlgunIngrediente(receta, ["masa-pizza"])) { return "pizza"; }
  if (COMIDAS_PEQUENAS.includes(receta.tipo)) {
    if (llevaAlgunIngrediente(receta, PANES)) { return "pan"; }
    if (llevaAlgunGrupo(receta, GRUPOS_DE_POSTRE)) { return "dulce"; }
  }
  if (receta.proteina === "cerdo" && !llevaAlgunGrupo(receta, ["carne"])) { return "embutido"; }
  if (PROTEINAS_CON_DIBUJO.includes(receta.proteina)) { return receta.proteina; }
  if (llevaAlgunIngrediente(receta, PASTAS)) { return "pasta"; }
  return llevaAlgunIngrediente(receta, ARROCES_Y_GRANOS) ? "arroz" : "verdura";
}

function nombreDeNivel(nivel) {
  return buscarPorId(NIVELES_SALUDABLES, nivel).nombre;
}

/* En el orden de la lista de los 14; cuenta también lo opcional y lo básico */
function alergenosDeReceta(receta) {
  const presentes = new Set();
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const alergenos = INGREDIENTES_DE_RECETA[receta.ingredientes[i].i].alergenos;
    for (let j = 0; j < alergenos.length; j++) {
      presentes.add(alergenos[j]);
    }
  }
  const ordenados = [];
  for (let i = 0; i < ALERGENOS_DE_RECETA.length; i++) {
    if (presentes.has(ALERGENOS_DE_RECETA[i].id)) { ordenados.push(ALERGENOS_DE_RECETA[i].id); }
  }
  return ordenados;
}

function llevaAlgunGrupo(receta, grupos) {
  for (let i = 0; i < receta.ingredientes.length; i++) {
    if (grupos.includes(INGREDIENTES_DE_RECETA[receta.ingredientes[i].i].grupo)) { return true; }
  }
  return false;
}

/* ---------- Favoritas: de toda la familia ---------- */
function idsDeRecetasFavoritas() {
  const ajuste = buscarPorId(datos.recetasFavoritas, ID_RECETAS_FAVORITAS);
  return ajuste ? ajuste.valor : [];
}

function esRecetaFavorita(id) {
  return idsDeRecetasFavoritas().includes(id);
}

function cambiarRecetaFavorita(id) {
  const ids = idsDeRecetasFavoritas().slice();
  const posicion = ids.indexOf(id);
  if (posicion >= 0) {
    ids.splice(posicion, 1);
  } else {
    ids.push(id);
  }
  const ajuste = buscarPorId(datos.recetasFavoritas, ID_RECETAS_FAVORITAS);
  if (ajuste) {
    ajuste.valor = ids;
  } else {
    datos.recetasFavoritas.push({ id: ID_RECETAS_FAVORITAS, valor: ids });
  }
}

/* ---------- Filtros y orden ---------- */
/* "presupuesto" en euros y "tiempo" en minutos; null: cualquiera. "personas" no filtra */
function filtrosDeRecetasDePartida() {
  return {
    saludable: null, presupuesto: null, personas: 4, tiempo: null, tipo: null, sinCarne: false, sinPescado: false,
    alergenos: [], favoritas: false, proteina: false, pocos: false
  };
}

/* El presupuesto solo cuenta (y solo se anuncia) donde hay dinero que mirar */
function filtrosActivos(filtros, paraComprar) {
  let activos = filtros.alergenos.length > 0 ? 1 : 0;
  const sueltos = [filtros.saludable, filtros.tiempo, filtros.tipo, filtros.sinCarne, filtros.sinPescado,
    filtros.favoritas, filtros.proteina, filtros.pocos, paraComprar ? filtros.presupuesto : null];
  for (let i = 0; i < sueltos.length; i++) {
    if (sueltos[i]) { activos++; }
  }
  return activos;
}

function llevaAlergenoOculto(receta, ocultos) {
  const alergenos = alergenosDeReceta(receta);
  for (let i = 0; i < ocultos.length; i++) {
    if (alergenos.includes(ocultos[i])) { return true; }
  }
  return false;
}

function llevaIngredienteProhibido(receta, dieta) {
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const id = receta.ingredientes[i].i;
    if (dieta.ingredientes.includes(id) || dieta.grupos.includes(INGREDIENTES_DE_RECETA[id].grupo)) { return true; }
  }
  return false;
}

function cumpleDietas(receta, dietas) {
  for (let i = 0; i < dietas.length; i++) {
    const dieta = buscarPorId(DIETAS_DEL_MENU, dietas[i]);
    if (dieta && llevaIngredienteProhibido(receta, dieta)) { return false; }
  }
  return true;
}

function dietasDeFiltros(filtros) {
  const dietas = [];
  if (filtros.sinCarne) { dietas.push("sin-carne"); }
  if (filtros.sinPescado) { dietas.push("sin-pescado"); }
  return dietas;
}

/* Hay que tenerlo de verdad: ni lo básico, ni lo opcional, ni lo que va "al gusto" */
function cuentaEnLaReceta(id, unidad, opcional) {
  return !INGREDIENTES_DE_RECETA[id].basico && !opcional && unidad !== "al gusto";
}

function ingredientesQueCuentan(receta) {
  let cuantos = 0;
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    if (cuentaEnLaReceta(linea.i, linea.u, linea.opcional)) { cuantos++; }
  }
  return cuantos;
}

/* Estos filtros prometen algo de todos sus ingredientes: si pueden faltar, la receta no sale */
function pideSaberLosIngredientes(filtros) {
  return filtros.pocos || filtros.alergenos.length > 0 || dietasDeFiltros(filtros).length > 0;
}

function pasaFiltros(receta, filtros) {
  if (puedeFaltarleAlgo(receta) && pideSaberLosIngredientes(filtros)) { return false; }
  if (filtros.pocos && ingredientesQueCuentan(receta) > MAXIMO_DE_POCOS_INGREDIENTES) { return false; }
  if (filtros.tipo && receta.tipo !== filtros.tipo) { return false; }
  /* Sin saber lo que se tarda no se puede decir que quepa en ese tiempo */
  if (filtros.tiempo && (receta.minutos === null || receta.minutos > filtros.tiempo)) { return false; }
  if (filtros.favoritas && !esRecetaFavorita(receta.id)) { return false; }
  if (!cumpleDietas(receta, dietasDeFiltros(filtros))) { return false; }
  if (filtros.saludable && nivelSaludable(receta) !== filtros.saludable) { return false; }
  if (filtros.proteina && !recetaAltaEnProteina(receta)) { return false; }
  return !llevaAlergenoOculto(receta, filtros.alergenos);
}

/* Cada evaluada lleva además sus puntos de hoy por temporada y por los votos, para ordenar */
function evaluarLasQuePasan(recetas, filtros, casa, precios) {
  const hoy = sumarDias(0);
  const votos = votosPorReceta();
  const evaluadas = [];
  for (let i = 0; i < recetas.length; i++) {
    if (pasaFiltros(recetas[i], filtros)) {
      const evaluada = evaluarReceta(recetas[i], filtros.personas, casa, precios);
      const sinDatos = puedeFaltarleAlgo(recetas[i]);
      evaluada.temporada = sinDatos ? null : puntosDeTemporada(recetas[i], hoy);
      evaluada.otraEpoca = !sinDatos && esDeOtraEpoca(recetas[i], hoy);
      evaluada.votos = puntosPorVotos(votos, recetas[i].id);
      evaluadas.push(evaluada);
    }
  }
  return evaluadas;
}

/* Primero las que gastan lo que caduca antes (sin fecha, al final) */
function compararLoQueCaduca(primera, segunda) {
  if (primera.caduca === segunda.caduca) { return 0; }
  if (primera.caduca === null) { return 1; }
  if (segunda.caduca === null) { return -1; }
  return primera.caduca < segunda.caduca ? -1 : 1;
}

function compararPorNombreDeReceta(primera, segunda) {
  return compararNombre(primera.receta, segunda.receta);
}

/* Primero lo de temporada; a igualdad, lo más votado y después por nombre */
function compararPorTemporada(primera, segunda) {
  return segunda.temporada - primera.temporada || segunda.votos - primera.votos ||
    compararPorNombreDeReceta(primera, segunda);
}

/* Sin coste ni temporada que comparar, detrás de todas */
function compararSinDatos(primera, segunda) {
  return Number(puedeFaltarleAlgo(primera.receta)) - Number(puedeFaltarleAlgo(segunda.receta));
}

/* Primero las completas, luego las que les falta uno y luego dos */
function compararConLoDeCasa(primera, segunda) {
  return primera.faltanQueCuentan - segunda.faltanQueCuentan || compararLoQueCaduca(primera, segunda) ||
    compararPorTemporada(primera, segunda);
}

/* Algo en casa, al menos la mitad y como mucho dos por comprar. Sin ingredientes que cuenten, nunca */
function saleConLoDeCasa(total, faltan) {
  const enCasa = total - faltan;
  return enCasa > 0 && enCasa >= Math.ceil(total / 2) && faltan <= MAXIMO_FALTAS_CON_LO_DE_CASA;
}

function recetasConLoDeCasa(recetas, filtros, casa, precios) {
  const evaluadas = evaluarLasQuePasan(recetas, filtros, casa, precios);
  const posibles = [];
  for (let i = 0; i < evaluadas.length; i++) {
    if (saleConLoDeCasa(ingredientesQueCuentan(evaluadas[i].receta), evaluadas[i].faltanQueCuentan)) {
      posibles.push(evaluadas[i]);
    }
  }
  return posibles.sort(compararConLoDeCasa);
}

/* Lo que hay que gastar, rebajado o encarecido según la temporada: solo para ordenar */
function costeSegunTemporada(evaluada) {
  return redondearCentimos(evaluada.compras - evaluada.temporada * EUROS_POR_PUNTO_DE_TEMPORADA);
}

/*
 * Lo de otra época va detrás de todo. Dentro de cada grupo, las de coste incompleto van detrás y sin mirar
 * dinero: lo que se sabe de ellas no las hace más baratas
 */
function compararParaComprar(primera, segunda) {
  return compararSinDatos(primera, segunda) || Number(primera.otraEpoca) - Number(segunda.otraEpoca) ||
    compararDentroDeSuEpoca(primera, segunda);
}

function compararDentroDeSuEpoca(primera, segunda) {
  const incompletas = Number(primera.sinPrecio > 0) - Number(segunda.sinPrecio > 0);
  if (incompletas !== 0 || primera.sinPrecio > 0) { return incompletas || compararPorTemporada(primera, segunda); }
  return costeSegunTemporada(primera) - costeSegunTemporada(segunda) || segunda.votos - primera.votos ||
    compararPorNombreDeReceta(primera, segunda);
}

function compararPorEpoca(primera, segunda) {
  return compararSinDatos(primera, segunda) || Number(primera.otraEpoca) - Number(segunda.otraEpoca) || compararPorTemporada(primera, segunda);
}

/* Sin precios no hay presupuesto que mirar */
function recetasParaComprar(recetas, filtros, casa, precios) {
  const evaluadas = evaluarLasQuePasan(recetas, filtros, casa, precios);
  if (precios === null) {
    return evaluadas.sort(compararPorEpoca);
  }
  const asequibles = [];
  for (let i = 0; i < evaluadas.length; i++) {
    if (filtros.presupuesto === null || evaluadas[i].compras <= filtros.presupuesto) { asequibles.push(evaluadas[i]); }
  }
  return asequibles.sort(compararParaComprar);
}

function compararPorVotos(primera, segunda) {
  return segunda.votos - primera.votos || compararPorNombreDeReceta(primera, segunda);
}

/* Las de la familia que pasan los filtros: todas juntas, se sepan o no sus ingredientes */
function recetasDeLaFamilia(recetas, filtros, casa) {
  return evaluarLasQuePasan(filtrarPor(recetas, "propia", true), filtros, casa, null).sort(compararPorVotos);
}

/* ---------- Apuntar en la lista lo necesario ---------- */
/*
 * Un "artículo" es { ingrediente, unidad, falta, envases }: lo que falta, en esa unidad, y los envases
 * del súper que lo cubren (null si no se sabe el precio)
 */
const GRUPOS_QUE_SE_PIDEN_POR_PIEZAS = ["verdura", "fruta", "huevo"];
/* Por debajo de este peso la "unidad" es un diente, un champiñón o una fresa: se pide por envases */
const GRAMOS_DE_UNA_PIEZA_ENTERA = 50;
/* De 100 en 100 gramos o mililitros */
const DECIMAS_POR_KILO = 10;

function sePidePorPiezas(ingrediente) {
  return GRUPOS_QUE_SE_PIDEN_POR_PIEZAS.includes(ingrediente.grupo) && ingrediente.gPorUd >= GRAMOS_DE_UNA_PIEZA_ENTERA;
}

/* La cantidad que hay que pedir en la unidad con la que la familia pide ese producto */
function cantidadDeCompra(articulo, unidad) {
  const envases = articulo.envases || 1;
  if (unidad === "kg" || unidad === "litro") {
    const gramos = convertirCantidad(articulo.ingrediente, articulo.falta, articulo.unidad, unidad === "kg" ? "g" : "ml");
    return gramos > 0 ? Math.ceil(gramos / 1000 * DECIMAS_POR_KILO - MARGEN_DE_ENVASE) / DECIMAS_POR_KILO : envases;
  }
  if (unidad !== "ud" || !sePidePorPiezas(articulo.ingrediente)) { return envases; }
  const piezas = convertirCantidad(articulo.ingrediente, articulo.falta, articulo.unidad, "ud");
  return piezas > 0 ? Math.max(1, Math.ceil(piezas - MARGEN_DE_ENVASE)) : envases;
}

/* ---------- En qué sección de la tienda está cada ingrediente ---------- */
const SECCION_POR_GRUPO = {
  verdura: "fruta", fruta: "fruta", legumbre: "despensa", cereal: "despensa", integral: "despensa", carne: "carne",
  carneProcesada: "carne", pescado: "carne", lacteo: "lacteos", huevo: "lacteos", grasa: "despensa",
  azucar: "despensa", otro: "despensa"
};
/* Los que no van donde su grupo */
const SECCION_PROPIA = {
  "tomate-triturado": "despensa", "tomate-frito": "despensa", piquillo: "despensa", pasas: "despensa", datil: "despensa",
  patata: "fruta", pan: "panaderia", "pan-integral": "panaderia", "pan-hamburguesa": "panaderia", "pan-pita": "panaderia",
  "tortilla-trigo": "panaderia", mantequilla: "lacteos", "atun-lata": "despensa", "caballa-lata": "despensa",
  "vino-blanco": "bebidas", agua: "bebidas"
};

/* Manda la sección que la familia ya tiene puesta en su producto */
function seccionDeArticulo(articulo, porNombre) {
  const productos = productosDeIngrediente(articulo.ingrediente, porNombre);
  for (let i = 0; i < productos.length; i++) {
    if (productos[i].seccion !== SIN_CLASIFICAR) { return productos[i].seccion; }
  }
  return SECCION_PROPIA[articulo.id] || SECCION_POR_GRUPO[articulo.ingrediente.grupo];
}

/* Las líneas de la lista que ya piden ese ingrediente */
function pendientesDeProductos(productos) {
  const pendientes = [];
  for (let i = 0; i < datos.pendientes.length; i++) {
    for (let j = 0; j < productos.length; j++) {
      if (datos.pendientes[i].productoId === productos[j].id) { pendientes.push(datos.pendientes[i]); }
    }
  }
  return pendientes;
}

/* Lo que habría que subir la primera línea para llegar a lo necesario; 0 si ya basta */
function loQueNoLlega(articulo, pendientes) {
  const unidad = pendientes[0].unidad;
  let pedido = 0;
  for (let i = 0; i < pendientes.length; i++) {
    if (pendientes[i].unidad === unidad) { pedido += pendientes[i].cantidad; }
  }
  return Math.max(0, redondear(cantidadDeCompra(articulo, unidad) - pedido));
}

function hayQueApuntar(articulo, porNombre) {
  const pendientes = pendientesDeProductos(productosDeIngrediente(articulo.ingrediente, porNombre));
  return pendientes.length === 0 || loQueNoLlega(articulo, pendientes) > 0;
}

function articulosPorApuntar(articulos) {
  const porNombre = productosPorSuNombre();
  const elegidos = [];
  for (let i = 0; i < articulos.length; i++) {
    if (hayQueApuntar(articulos[i], porNombre)) { elegidos.push(articulos[i]); }
  }
  return elegidos;
}

/* Si ya está en la lista solo se sube hasta lo necesario; si no, se apunta. Devuelve la línea o null */
function apuntarArticulo(articulo, tienda) {
  const productos = productosDeIngrediente(articulo.ingrediente, productosPorSuNombre());
  const pendientes = pendientesDeProductos(productos);
  if (pendientes.length > 0) {
    const sube = loQueNoLlega(articulo, pendientes);
    if (sube === 0) { return null; }
    pendientes[0].cantidad = redondear(pendientes[0].cantidad + sube);
    delete pendientes[0].origen;
    return pendientes[0];
  }
  const pedido = pedidoDe(productos[0] || obtenerProducto(articulo.ingrediente.nombre));
  pedido.cantidad = cantidadDeCompra(articulo, pedido.unidad);
  /* Al comparar, cada cosa trae su súper */
  if (articulo.tienda || tienda) { pedido.tienda = articulo.tienda || tienda; }
  return anadirPendiente(pedido);
}

/*
 * Apunta cada artículo (con el producto que la familia ya tenga, si lo hay) y en "tienda", si se dice.
 * Devuelve los textos para el aviso; el cambio y el Deshacer los pone quien llama
 */
function apuntarArticulos(articulos, tienda) {
  const textos = [];
  for (let i = 0; i < articulos.length; i++) {
    const pendiente = apuntarArticulo(articulos[i], tienda);
    if (pendiente) { textos.push(lineaPendiente(pendiente)); }
  }
  return textos;
}

/* Las líneas de la ficha que faltan y no están (o no llegan) en la lista */
function lineasPorApuntar(evaluacion) {
  return articulosPorApuntar(lineasQueSeCompran(evaluacion.lineas));
}

function apuntarLoQueFalta(evaluacion, tienda) {
  return apuntarArticulos(lineasPorApuntar(evaluacion), tienda);
}
