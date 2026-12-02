"use strict";
/*
 * Los apartados de Recetas (sin DOM): cada receta va en una sola hoja, la del primer apartado de la lista que
 * le corresponde. Una hoja es un apartado sin subapartados o un subapartado. Las propias sin ingredientes no
 * van en ninguno: solo se ven en "Nuestras recetas".
 */

/* Un subapartado con menos se junta con su hermano más pequeño */
const MINIMO_DE_RECETAS_POR_SUBAPARTADO = 4;
const PROTEINAS_DE_CARNE = ["ave", "cerdo", "ternera"];
const GRUPOS_DE_CARNE = ["carne", "carneProcesada"];
const PATRON_DE_AVE = /pollo|pavo/;
const PASTA_ARROZ_Y_PIZZA = PASTAS.concat(ARROCES_Y_GRANOS, "masa-pizza");
const APARTADO_DE_CUCHARA = "cuchara";
const APARTADO_DE_FRIOS = "frios";

/*
 * En orden de prioridad. "subs": los subapartados; "sub" dice en cuál cae una receta. "minimoDeUnSub": si
 * ese subapartado no llega al mínimo, el apartado va sin subapartados
 */
const APARTADOS_DE_RECETA = [
  { id: "desayunos", nombre: "Desayunos", subs: [] },
  { id: "meriendas", nombre: "Meriendas y postres", sub: subDeMerienda,
    subs: [{ id: "dulces", nombre: "Dulces" }, { id: "saladas", nombre: "Saladas" }] },
  { id: APARTADO_DE_CUCHARA, nombre: "De cuchara", sub: subDeCuchara, subs: [
    { id: "legumbres", nombre: "Legumbres" }, { id: "ave", nombre: "Pollo y pavo" },
    { id: "carne", nombre: "Cerdo y ternera" }, { id: "pescado", nombre: "Pescado" },
    { id: "verdura", nombre: "Sopas, cremas y verdura" }
  ] },
  { id: APARTADO_DE_FRIOS, nombre: "Fríos y frescos", sub: subDeFrios, minimoDeUnSub: { id: "gazpachos", total: 12 },
    subs: [{ id: "ensaladas", nombre: "Ensaladas" }, { id: "gazpachos", nombre: "Gazpachos y fríos" }] },
  { id: "carne", nombre: "Carne", sub: proteinaDeApartado, subs: [
    { id: "ave", nombre: "Pollo y pavo" }, { id: "cerdo", nombre: "Cerdo y embutido" },
    { id: "ternera", nombre: "Ternera y picada" }
  ] },
  { id: "pescado", nombre: "Pescado", sub: subDePescado, subs: [
    { id: "horno", nombre: "Al horno" }, { id: "plancha", nombre: "Plancha y vapor" }, { id: "sarten", nombre: "Sartén" }
  ] },
  { id: "resto", nombre: "Huevos, verdura y pasta", sub: subDelResto, subs: [
    { id: "huevos", nombre: "Huevos" }, { id: "verdura", nombre: "Verdura" }, { id: "pasta", nombre: "Pasta, arroz y pizza" }
  ] }
];

function proteinaDeCarne(id) {
  if (PATRON_DE_AVE.test(id)) { return "ave"; }
  /* La carne picada cuenta como ternera */
  return INGREDIENTES_DE_CERDO.includes(id) && id !== CARNE_PICADA ? "cerdo" : "ternera";
}

/* Las propias no dicen su proteína: se mira lo que llevan */
function proteinaDeApartado(receta) {
  if (receta.proteina) { return receta.proteina; }
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const id = receta.ingredientes[i].i;
    const grupo = INGREDIENTES_DE_RECETA[id].grupo;
    if (grupo === "pescado") { return "pescado"; }
    if (GRUPOS_DE_CARNE.includes(grupo)) { return proteinaDeCarne(id); }
  }
  if (llevaAlgunGrupo(receta, ["huevo"])) { return "huevo"; }
  return llevaAlgunGrupo(receta, ["legumbre"]) ? "legumbre" : "verdura";
}

/* Dulce: lleva algo de azúcar o es de fruta sin verdura */
function subDeMerienda(receta) {
  const dulce = llevaAlgunGrupo(receta, ["azucar"]) ||
    (llevaAlgunGrupo(receta, ["fruta"]) && !llevaAlgunGrupo(receta, ["verdura"]));
  return dulce ? "dulces" : "saladas";
}

function subDeCuchara(receta) {
  const proteina = proteinaDeApartado(receta);
  if (proteina === "legumbre") { return "legumbres"; }
  if (proteina === "ave" || proteina === "pescado") { return proteina; }
  return PROTEINAS_DE_CARNE.includes(proteina) ? "carne" : "verdura";
}

function subDeFrios(receta) {
  return /^ensalada\b/.test(normalizar(receta.nombre)) ? "ensaladas" : "gazpachos";
}

function subDePescado(receta) {
  if (receta.tecnica.includes("horno")) { return "horno"; }
  return receta.tecnica.includes("plancha") || receta.tecnica.includes("vapor") ? "plancha" : "sarten";
}

function subDelResto(receta) {
  if (llevaAlgunIngrediente(receta, PASTA_ARROZ_Y_PIZZA)) { return "pasta"; }
  return proteinaDeApartado(receta) === "huevo" ? "huevos" : "verdura";
}

/* El id de su apartado, o null si no va en ninguno */
function apartadoDeReceta(receta) {
  if (sinIngredientes(receta)) { return null; }
  if (receta.tipo === "desayuno") { return "desayunos"; }
  if (receta.tipo === "merienda") { return "meriendas"; }
  const clima = climaDeReceta(receta);
  if (clima === PLATO_CALIENTE) { return APARTADO_DE_CUCHARA; }
  if (clima === PLATO_FRESCO) { return APARTADO_DE_FRIOS; }
  const proteina = proteinaDeApartado(receta);
  if (PROTEINAS_DE_CARNE.includes(proteina)) { return "carne"; }
  return proteina === "pescado" ? "pescado" : "resto";
}

/* ---------- El árbol ---------- */
/* El subapartado con menos recetas de los que no son ese */
function hermanoMasPequeno(hojas, hoja) {
  let menor = null;
  for (let i = 0; i < hojas.length; i++) {
    if (hojas[i] !== hoja && (menor === null || hojas[i].ids.length < menor.ids.length)) { menor = hojas[i]; }
  }
  return menor;
}

function primeraHojaEscasa(hojas) {
  for (let i = 0; i < hojas.length; i++) {
    if (hojas[i].ids.length < MINIMO_DE_RECETAS_POR_SUBAPARTADO) { return hojas[i]; }
  }
  return null;
}

/* Sin las vacías y sin ninguna escasa. Si solo queda una, no hace falta subdividir */
function juntarHojasEscasas(hojas) {
  const llenas = [];
  for (let i = 0; i < hojas.length; i++) {
    if (hojas[i].ids.length > 0) { llenas.push(hojas[i]); }
  }
  let escasa = primeraHojaEscasa(llenas);
  while (escasa && llenas.length > 1) {
    const hermana = hermanoMasPequeno(llenas, escasa);
    hermana.nombre += " y " + minusculaInicial(escasa.nombre);
    hermana.ids = hermana.ids.concat(escasa.ids);
    llenas.splice(llenas.indexOf(escasa), 1);
    escasa = primeraHojaEscasa(llenas);
  }
  return llenas.length > 1 ? llenas : [];
}

function hojasDeApartado(apartado, recetas) {
  const hojas = [];
  for (let i = 0; i < apartado.subs.length; i++) {
    const sub = apartado.subs[i];
    const ids = [];
    for (let j = 0; j < recetas.length; j++) {
      if (apartado.sub(recetas[j]) === sub.id) { ids.push(recetas[j].id); }
    }
    hojas.push({ id: sub.id, nombre: sub.nombre, ids: ids });
  }
  const minimo = apartado.minimoDeUnSub;
  if (minimo && buscarPorId(hojas, minimo.id).ids.length < minimo.total) { return []; }
  return juntarHojasEscasas(hojas);
}

/* [{ id, nombre, ids, hojas: [{ id, nombre, ids }] }], en orden de prioridad; "hojas" vacío: sin subapartados */
function arbolDeApartados(recetas) {
  const arbol = [];
  for (let i = 0; i < APARTADOS_DE_RECETA.length; i++) {
    const apartado = APARTADOS_DE_RECETA[i];
    const suyas = [];
    const ids = [];
    for (let j = 0; j < recetas.length; j++) {
      if (apartadoDeReceta(recetas[j]) === apartado.id) {
        suyas.push(recetas[j]);
        ids.push(recetas[j].id);
      }
    }
    arbol.push({ id: apartado.id, nombre: apartado.nombre, ids: ids, hojas: hojasDeApartado(apartado, suyas) });
  }
  return arbol;
}

/* El apartado o el subapartado de esa ruta, o undefined */
function nodoDeRuta(arbol, ruta) {
  const apartado = buscarPorId(arbol, ruta[0]);
  if (!apartado || ruta.length === 1) { return apartado; }
  return buscarPorId(apartado.hojas, ruta[1]);
}

/*
 * En frío "De cuchara" sale el primero y en calor "Fríos y frescos"; el de la otra época va el último,
 * pero sigue a la vista
 */
function apartadosSegunTemporada(arbol, fecha) {
  const clima = CLIMA_POR_MES[mesDeFecha(fecha) - 1];
  if (clima.caliente === 0) { return arbol.slice(); }
  const primero = buscarPorId(arbol, clima.caliente > 0 ? APARTADO_DE_CUCHARA : APARTADO_DE_FRIOS);
  const ultimo = buscarPorId(arbol, clima.caliente > 0 ? APARTADO_DE_FRIOS : APARTADO_DE_CUCHARA);
  const ordenados = [primero];
  for (let i = 0; i < arbol.length; i++) {
    if (arbol[i] !== primero && arbol[i] !== ultimo) { ordenados.push(arbol[i]); }
  }
  ordenados.push(ultimo);
  return ordenados;
}

/* Las evaluadas cuya receta está entre esos ids, en el orden que traían */
function evaluadasDeEsosIds(evaluadas, ids) {
  const buscados = new Set(ids);
  const elegidas = [];
  for (let i = 0; i < evaluadas.length; i++) {
    if (buscados.has(evaluadas[i].receta.id)) { elegidas.push(evaluadas[i]); }
  }
  return elegidas;
}

/* ---------- Buscar ---------- */
function textoBuscableDeReceta(receta) {
  const partes = [receta.nombre];
  for (let i = 0; i < receta.ingredientes.length; i++) {
    partes.push(INGREDIENTES_DE_RECETA[receta.ingredientes[i].i].nombre);
  }
  return partes.join(" ");
}

/* Las que llevan en el nombre o en los ingredientes todas las palabras escritas */
function recetasQueDicen(recetas, escrito) {
  const palabras = normalizar(escrito).split(/\s+/);
  const encontradas = [];
  for (let i = 0; i < recetas.length; i++) {
    const texto = textoBuscableDeReceta(recetas[i]);
    let todas = true;
    for (let j = 0; j < palabras.length; j++) {
      todas = todas && contieneTexto(texto, palabras[j]);
    }
    if (todas) { encontradas.push(recetas[i]); }
  }
  return encontradas;
}
