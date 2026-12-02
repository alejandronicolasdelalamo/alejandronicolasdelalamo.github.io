"use strict";
/*
 * Cambios que no salen (sin DOM): los que el servidor rechaza una y otra vez con un 5xx se trocean
 * o se apartan, y los que quedaron sin enviar al perder el acceso se guardan para su usuario.
 */

const CLAVE_APARTADOS = "listaCompra.apartados";
/* Un objeto { usuario: lotes } */
const CLAVE_SIN_ACCESO = "listaCompra.colaSinAcceso";
const FALLOS_PARA_TROCEAR = 2;
const FALLOS_PARA_APARTAR = 5;
const MINIMO_OPERACIONES_PARA_TROCEAR = 20;
/* Entidades a las que apuntan otras por su id, y el campo que delata que se están creando */
const TIPOS_REFERIDOS = { producto: "nombre", salida: "quien" };

function guardarApartados() {
  return escribirGuardado(CLAVE_APARTADOS, JSON.stringify(sincro.apartados));
}

function lotesRetenidos() {
  return sincro.apartados.concat(sincro.cola);
}

function claveDeOperacion(operacion) {
  return operacion.tipo + " " + operacion.id;
}

/* Una operación por cada entidad con algo sin enviar */
function entidadesSinEnviar() {
  const entidades = new Map();
  const lotes = lotesRetenidos();
  for (let i = 0; i < lotes.length; i++) {
    for (let j = 0; j < lotes[i].operaciones.length; j++) {
      entidades.set(claveDeOperacion(lotes[i].operaciones[j]), lotes[i].operaciones[j]);
    }
  }
  return entidades;
}

/* ---------- Dependencias entre lotes ---------- */
function ponerTextos(valor, textos) {
  if (typeof valor === "string") {
    textos.push(valor);
  } else if (valor && typeof valor === "object") {
    const nombres = Object.keys(valor);
    for (let i = 0; i < nombres.length; i++) {
      ponerTextos(valor[nombres[i]], textos);
    }
  }
}

/* Ids y claves de unos lotes, y lo que crean y otros pueden nombrar */
function huellaDe(lotes) {
  const huella = { lotes: new Set(), claves: new Set(), creados: new Set() };
  for (let i = 0; i < lotes.length; i++) {
    huella.lotes.add(lotes[i].loteId);
    for (let j = 0; j < lotes[i].operaciones.length; j++) {
      const operacion = lotes[i].operaciones[j];
      huella.claves.add(claveDeOperacion(operacion));
      const campoDeAlta = TIPOS_REFERIDOS[operacion.tipo];
      if (campoDeAlta && operacion.campos && campoDeAlta in operacion.campos) { huella.creados.add(operacion.id); }
    }
  }
  return huella;
}

function operacionDepende(operacion, huella) {
  if (huella.claves.has(claveDeOperacion(operacion))) { return true; }
  const textos = [];
  ponerTextos(operacion.campos, textos);
  for (let i = 0; i < textos.length; i++) {
    if (huella.creados.has(textos[i])) { return true; }
  }
  return false;
}

/* Un lote que depende de otro anterior no puede adelantarlo */
function dependeDeLotes(lote, anteriores) {
  if (anteriores.length === 0) { return false; }
  const huella = huellaDe(anteriores);
  const deshechos = lote.deshace || [];
  for (let i = 0; i < deshechos.length; i++) {
    if (huella.lotes.has(deshechos[i])) { return true; }
  }
  for (let i = 0; i < lote.operaciones.length; i++) {
    if (operacionDepende(lote.operaciones[i], huella)) { return true; }
  }
  return false;
}

/* ---------- Trocear ---------- */
/* Las operaciones de cada entidad, juntas y en orden de aparición */
function agruparPorEntidad(operaciones) {
  const grupos = new Map();
  for (let i = 0; i < operaciones.length; i++) {
    const clave = claveDeOperacion(operaciones[i]);
    if (!grupos.has(clave)) { grupos.set(clave, []); }
    grupos.get(clave).push(operaciones[i]);
  }
  return Array.from(grupos.values());
}

function tieneSuma(grupo) {
  for (let i = 0; i < grupo.length; i++) {
    if (grupo[i].op === "sumar") { return true; }
  }
  return false;
}

function algunoTieneSuma(grupos) {
  for (let i = 0; i < grupos.length; i++) {
    if (tieneSuma(grupos[i])) { return true; }
  }
  return false;
}

/*
 * Dos partes, o null si no se puede. La primera conserva el id del lote: por si el servidor ya lo
 * había aplicado, todas las sumas (y los productos, a los que apuntan) van en ella y así no se
 * repiten. La segunda solo lleva "poner" y "borrar", que se pueden repetir sin doblar nada.
 */
function partirOperaciones(operaciones) {
  const grupos = agruparPorEntidad(operaciones);
  const conSumas = algunoTieneSuma(grupos);
  const partes = [[], []];
  for (let i = 0; i < grupos.length; i++) {
    const vaPrimero = conSumas ? tieneSuma(grupos[i]) || grupos[i][0].tipo === "producto" : i < grupos.length / 2;
    partes[vaPrimero ? 0 : 1].push(...grupos[i]);
  }
  return partes[0].length > 0 && partes[1].length > 0 ? partes : null;
}

function anadirTrozoA(ids, original, trozo) {
  if (ids && ids.includes(original)) { ids.push(trozo); }
}

/* Quien vaya a deshacer el lote original tiene que deshacer también su trozo */
function enlazarTrozo(original, trozo) {
  const lotes = lotesRetenidos();
  for (let i = 0; i < lotes.length; i++) {
    if (!lotes[i].deshace) { continue; }
    anadirTrozoA(lotes[i].deshace, original, trozo);
    lotes[i].deshace = lotes[i].deshace.slice(-MAXIMO_DESHECHOS);
  }
  if (ui.deshacer) { anadirTrozoA(ui.deshacer.lotes, original, trozo); }
  if (ui.cambioAbierto && ui.cambioAbierto !== ui.deshacer) { anadirTrozoA(ui.cambioAbierto.lotes, original, trozo); }
}

function trocearEnCola(lote) {
  if (lote.operaciones.length < MINIMO_OPERACIONES_PARA_TROCEAR) { return false; }
  const partes = partirOperaciones(lote.operaciones);
  if (!partes) { return false; }
  const resto = { loteId: nuevoId(), operaciones: partes[1] };
  if (lote.deshace) { resto.deshace = lote.deshace.slice(); }
  lote.operaciones = partes[0];
  enlazarTrozo(lote.loteId, resto.loteId);
  sincro.cola.splice(sincro.cola.indexOf(lote) + 1, 0, resto);
  anotarGuardado(guardarCola());
  return true;
}

/* ---------- Apartar y reintentar ---------- */
function quitarDeCola(lote) {
  const posicion = sincro.cola.indexOf(lote);
  if (posicion >= 0) { sincro.cola.splice(posicion, 1); }
}

/* Primero se guarda en la lista de apartados: si algo falla, mejor repetido que perdido */
function apartar(lote) {
  sincro.apartados.push(lote);
  anotarGuardado(guardarApartados());
  quitarDeCola(lote);
  guardarCola();
}

/* Cuenta un 5xx del lote; los reintentos demasiado seguidos (al usar la app) no suman */
function contarFalloDeServidor(lote) {
  if (!sincro.atasco || sincro.atasco.loteId !== lote.loteId) {
    sincro.atasco = { loteId: lote.loteId, fallos: 0, contarDesde: 0 };
  }
  if (Date.now() < sincro.atasco.contarDesde) { return false; }
  sincro.atasco.fallos++;
  sincro.atasco.contarDesde = Date.now() + esperaTrasFallos(sincro.atasco.fallos) / 2;
  guardarMarcas();
  return true;
}

/* Devuelve true si la cola ha cambiado y merece la pena seguir enviando ya */
function tratarAtasco(lote, error) {
  if (!(error.estado >= 500) || !contarFalloDeServidor(lote)) { return false; }
  const fallos = sincro.atasco.fallos;
  if (fallos < FALLOS_PARA_TROCEAR || !trocearEnCola(lote)) {
    if (fallos < FALLOS_PARA_APARTAR) { return false; }
    apartar(lote);
    avisarDeSincronizacion("Un cambio no se ha podido enviar a la familia", ["Sigue guardado en este móvil."]);
  }
  sincro.atasco = null;
  guardarMarcas();
  return true;
}

/* Los apartados son anteriores a lo que queda en la cola: vuelven delante, en su orden */
function reintentarApartados() {
  if (sincro.apartados.length === 0) { return; }
  sincro.cola = sincro.apartados.concat(sincro.cola);
  sincro.apartados = [];
  sincro.atasco = null;
  anotarGuardado(guardarCola());
  guardarApartados();
  guardarMarcas();
  actualizarFranja();
  return sincronizar();
}

/* ---------- Sin enviar al perder el acceso ---------- */
function leerColasSinAcceso() {
  return leerObjetoGuardado(CLAVE_SIN_ACCESO) || {};
}

function guardarColasSinAcceso(colas) {
  return escribirGuardado(CLAVE_SIN_ACCESO, JSON.stringify(colas));
}

/* Devuelve cuántos cambios quedan guardados para ese usuario */
function conservarSinEnviar(usuario) {
  const lotes = lotesRetenidos();
  if (lotes.length === 0) { return 0; }
  const colas = leerColasSinAcceso();
  colas[usuario] = (colas[usuario] || []).concat(lotes);
  /* Se libera su sitio antes de escribir la copia */
  borrarGuardado(CLAVE_COLA);
  borrarGuardado(CLAVE_APARTADOS);
  anotarGuardado(guardarColasSinAcceso(colas));
  return colas[usuario].length;
}

/* Solo se ofrecen al mismo usuario y con la lista ya descargada */
function lotesRecuperables() {
  if (!estaSincronizado() || !sincro.iniciado) { return []; }
  return leerColasSinAcceso()[sincro.sesion.usuario] || [];
}

function olvidarRecuperables(usuario) {
  const colas = leerColasSinAcceso();
  delete colas[usuario];
  guardarColasSinAcceso(colas);
}

function enviarRecuperados() {
  const lotes = lotesRecuperables();
  if (lotes.length === 0) { return; }
  sincro.cola = lotes.concat(sincro.cola);
  /* La copia guardada no se suelta hasta que la cola esté a salvo */
  if (!guardarCola()) {
    sincro.cola.splice(0, lotes.length);
    anotarGuardado(false);
    actualizarFranja();
    return;
  }
  olvidarRecuperables(sincro.sesion.usuario);
  /* Estos cambios no están en la copia local: al terminar se pide todo */
  sincro.pendienteEstado = true;
  guardarMarcas();
  actualizarFranja();
  return sincronizar();
}
