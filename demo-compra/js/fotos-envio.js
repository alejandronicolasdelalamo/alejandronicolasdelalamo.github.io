"use strict";
/*
 * El envío de las fotos compartidas (sin DOM): traer el índice, subir la cola y pasar a la familia las
 * fotos que estaban solo en este móvil. Va siempre detrás de una sincronización correcta.
 */

const ESPERA_TRAS_EL_CUPO = 60 * 60 * 1000;
/* Quien acaba de poner la foto sigue ahí: se le puede preguntar */
const TIEMPO_MIRANDO = 60 * 1000;
const INTENTOS_POR_FOTO = 4;
const ESTADOS_DE_FOTO_NO_VALIDA = [400, 413, 415];

/*
 * "hastaDelServidor": el último número de cambio de fotos que ha dicho el servidor. "rechazadas": lo que
 * no admite ni reducido, para no insistir hasta que se vuelva a abrir. "sinSitio": la familia no admite más
 */
const envioDeFotos = {
  ciclo: null, otraVez: false, hastaDelServidor: null, pausaHasta: 0, rechazadas: new Set(), sinSitio: ""
};

function olvidarEnvioDeFotos() {
  Object.assign(envioDeFotos, { otraVez: false, hastaDelServidor: null, pausaHasta: 0, sinSitio: "" });
  envioDeFotos.rechazadas.clear();
}

/* Llega con /api/cambios y /api/estado; un servidor sin fotos no lo manda y todo sigue como antes */
function anotarFotosHasta(hasta) {
  if (!Number.isInteger(hasta)) { return; }
  envioDeFotos.hastaDelServidor = hasta;
  const familia = familiaDeSesion();
  if (indiceDeFotos().familia !== familia) { fotosFamilia.indice = indiceDeFotosVacio(familia); }
  if (!indiceDeFotos().anunciado) {
    indiceDeFotos().anunciado = true;
    guardarIndiceDeFotos();
    alCambiarFotosFamilia();
  }
}

/* Si se ha cambiado de familia o de sesión, o se está cambiando, se deja todo como está */
function exigirMismaFamilia(epoca) {
  if (epoca !== fotosFamilia.epoca || sincro.pausada || !estaSincronizado()) { throw new FalloDeSesionAnterior(); }
}

/* Como pedirApi, pero con cuerpo libre y devolviendo también lo que acompaña a un error: { estado, contenido } */
async function pedirFotos(metodo, ruta, cuerpo, cabeceras) {
  const pedidaCon = tokenDeSesion();
  const opciones = opcionesDePeticion(metodo);
  Object.assign(opciones.headers, cabeceras);
  if (cuerpo !== undefined) { opciones.body = cuerpo; }
  let respuesta = null;
  try {
    respuesta = await fetch(ruta, opciones);
  } catch (error) {
    exigirMismaSesion(pedidaCon);
    throw new FalloDeApi(0, AVISO_SIN_CONEXION);
  }
  let contenido = null;
  try {
    contenido = await respuesta.json();
  } catch (error) {
    /* Sin cuerpo basta con el estado */
  }
  exigirMismaSesion(pedidaCon);
  if (respuesta.status === 401) { throw new FalloDeApi(401, "Acceso no autorizado."); }
  return { estado: respuesta.status, contenido: contenido || {} };
}

/* ---------- Índice ---------- */
async function traerIndiceDeFotos(epoca) {
  if (envioDeFotos.hastaDelServidor === indiceDeFotos().hasta) { return; }
  const nuevo = Object.assign({}, indiceDeFotos(), { fotos: Object.assign({}, indiceDeFotos().fotos) });
  let desdeCero = false;
  let pagina = null;
  do {
    pagina = await pedirApi("GET", "/api/fotos?desde=" + nuevo.hasta);
    exigirMismaFamilia(epoca);
    if (pagina.requiereTodo && !desdeCero) {
      desdeCero = true;
      Object.assign(nuevo, { hasta: 0, fotos: {} });
      pagina = { hayMas: true };
    } else {
      aplicarPaginaDeFotos(nuevo, pagina);
    }
  } while (pagina.hayMas);
  fotosFamilia.indice = nuevo;
  envioDeFotos.hastaDelServidor = nuevo.hasta;
  guardarIndiceDeFotos();
  alCambiarFotosFamilia();
}

function aplicarPaginaDeFotos(indice, pagina) {
  const fotos = pagina.fotos || [];
  for (let i = 0; i < fotos.length; i++) {
    if (fotos[i].borrada) {
      delete indice.fotos[fotos[i].clave];
    } else {
      indice.fotos[fotos[i].clave] = { hash: fotos[i].hash, autor: fotos[i].autor };
    }
  }
  if (Number.isInteger(pagina.hasta)) { indice.hasta = pagina.hasta; }
}

/* ---------- Cola ---------- */
function subirFoto(clave, blob, antes) {
  return pedirFotos("PUT", "/api/fotos?clave=" + encodeURIComponent(clave), blob,
    { "Content-Type": "image/jpeg", "X-Foto-Antes": antes });
}

/* Al quitar hay que decir qué foto: si partía de "ninguna", es la última mía que pudo llegar */
function hashQueSeQuita(cambio) {
  return cambio.antes === SIN_FOTO_ANTES ? cambio.propios[cambio.propios.length - 1] : cambio.antes;
}

function enviarCambioDeFoto(clave, cambio) {
  if (cambio.accion === "poner") { return subirFoto(clave, cambio.blob, cambio.antes); }
  return pedirFotos("DELETE", "/api/fotos?clave=" + encodeURIComponent(clave) + "&antes=" +
    encodeURIComponent(hashQueSeQuita(cambio)));
}

/* Un 409 que dice qué hay es un choque; sin ello, es que no caben más */
function esChoqueDeFoto(respuesta) {
  return respuesta.estado === 409 && Object.hasOwn(respuesta.contenido, "actual");
}

function hashActual(respuesta) {
  const actual = respuesta.contenido.actual;
  return actual && actual.hash ? actual.hash : SIN_FOTO_ANTES;
}

/* El cambio ya está en el servidor. Si entretanto se ha hecho otro, ese parte de lo que acaba de quedar */
async function cerrarCambio(clave, cambio, hashNuevo) {
  const actual = fotosFamilia.cola.get(clave);
  if (!actual) { return; }
  if (actual.id === cambio.id) {
    await quitarDeColaDeFotos(clave);
  } else {
    actual.antes = hashNuevo;
    await ponerEnCola(clave, actual);
  }
}

async function darPorSubida(clave, cambio) {
  /* Sin copia en el almacén, el cambio se queda en la cola: al repetirlo no pasa nada */
  if (!(await guardarBytesDeFoto(cambio.hash, cambio.blob))) { return; }
  ponerEnIndice(clave, { hash: cambio.hash, autor: sincro.sesion.usuario });
  await soltarFotoSustituida(cambio.sustituyeLocal);
  await cerrarCambio(clave, cambio, cambio.hash);
}

/* Otro ha puesto la suya: la mía se aparta y, si sigo delante, se pregunta */
async function atenderChoque(clave, cambio, actual) {
  ponerEnIndice(clave, actual);
  if (cambio.accion === "quitar") {
    /* La que quería quitar ya no es la que hay: la nueva se queda */
    await cerrarCambio(clave, cambio, actual.hash);
    return;
  }
  const id = await apartarFoto(clave, cambio, cambio.sustituyeLocal);
  if (id === null) { return; }
  await cerrarCambio(clave, cambio, actual.hash);
  if (Date.now() - cambio.mirando < TIEMPO_MIRANDO) { preguntarPorFotoEnConflicto(id, actual.autor); }
}

/* Una foto ya hecha puede pasarse de tamaño: se vuelve a hacer con las medidas de ahora */
async function reducirFotoRechazada(blob) {
  const imagen = await cargarImagen(await textoDeBlobDeFoto(blob));
  return prepararFotoParaSubir(crearFotoPropia(imagen));
}

async function atenderCambioNoValido(clave, cambio) {
  if (cambio.accion === "poner" && !cambio.reducida) {
    try {
      Object.assign(cambio, await reducirFotoRechazada(cambio.blob), { reducida: true });
      return await ponerEnCola(clave, cambio);
    } catch (error) {
      console.warn("No se ha podido reducir una foto:", error.message);
    }
  }
  envioDeFotos.rechazadas.add(cambio.id);
  return false;
}

/* El cupo del día o la cuota de la familia: no tiene sentido seguir con las demás */
function atenderFaltaDeSitio(respuesta) {
  if (respuesta.estado === 429) { envioDeFotos.pausaHasta = Date.now() + ESPERA_TRAS_EL_CUPO; }
  if (respuesta.estado === 409) { envioDeFotos.sinSitio = respuesta.contenido.error || ""; }
}

/*
 * El producto o la receta de la familia de esa clave sigue en el móvil o tiene cambios sin enviar. Las demás
 * claves no dependen de ninguno
 */
function puedeLlegarSuEntidad(clave) {
  const esDeProducto = clave.startsWith("p:");
  if (!esDeProducto && !clave.startsWith("r:" + PREFIJO_RECETA_PROPIA)) { return true; }
  const id = clave.slice(2);
  const tipo = esDeProducto ? "producto" : "receta";
  return Boolean(buscarPorId(esDeProducto ? datos.productos : datos.recetasPropias, id)) ||
    entidadesSinEnviar().has(claveDeOperacion({ tipo: tipo, id: id }));
}

/* La foto no se borra: solo se marca */
async function aparcarCambio(clave, cambio) {
  const actual = fotosFamilia.cola.get(clave);
  if (!actual || actual.id !== cambio.id) { return; }
  actual.aparcada = true;
  await ponerEnCola(clave, actual);
}

/*
 * Aparcada: ni se reintenta ni cuenta como sin subir. Deja de estarlo sola si su producto o su receta vuelve
 * al móvil (Deshacer o restaurar)
 */
function estaAparcada(clave, cambio) {
  return cambio.aparcada === true && !puedeLlegarSuEntidad(clave);
}

/* Devuelve "seguir", "repetir" o "parar" */
async function atenderRespuestaDeCola(clave, cambio, respuesta) {
  const estado = respuesta.estado;
  if (estado < 300 || (estado === 404 && cambio.accion === "quitar")) {
    envioDeFotos.sinSitio = "";
    if (cambio.accion === "poner") {
      await darPorSubida(clave, cambio);
    } else {
      ponerEnIndice(clave, null);
      await cerrarCambio(clave, cambio, SIN_FOTO_ANTES);
    }
    return "seguir";
  }
  if (esChoqueDeFoto(respuesta)) { return atenderRespuestaDeChoque(clave, cambio, respuesta); }
  if (ESTADOS_DE_FOTO_NO_VALIDA.includes(estado)) {
    return await atenderCambioNoValido(clave, cambio) ? "repetir" : "seguir";
  }
  if (estado === 404) {
    /* Si su producto o su receta ya no está, se queda aparcada; si no, es que aún no ha llegado al servidor */
    if (!puedeLlegarSuEntidad(clave)) { await aparcarCambio(clave, cambio); }
    return "seguir";
  }
  atenderFaltaDeSitio(respuesta);
  return "parar";
}

async function atenderRespuestaDeChoque(clave, cambio, respuesta) {
  const hash = hashActual(respuesta);
  if (cambio.accion === "poner" && hash === cambio.hash) {
    await darPorSubida(clave, cambio);
    return "seguir";
  }
  /* Lo que hay es algo mío que sí llegó, o nada: se repite partiendo de ahí */
  const esMio = cambio.propios.includes(hash);
  if (esMio || (hash === SIN_FOTO_ANTES && cambio.accion === "poner")) {
    cambio.antes = hash;
    return "repetir";
  }
  if (hash === SIN_FOTO_ANTES) {
    ponerEnIndice(clave, null);
    await cerrarCambio(clave, cambio, SIN_FOTO_ANTES);
  } else {
    await atenderChoque(clave, cambio, respuesta.contenido.actual);
  }
  return "seguir";
}

/* Devuelve false si hay que dejar el resto para otro momento */
async function enviarFotoEnCola(clave, epoca) {
  for (let intento = 0; intento < INTENTOS_POR_FOTO; intento++) {
    const cambio = cambioEnCola(clave);
    if (!cambio || estaAparcada(clave, cambio) || envioDeFotos.rechazadas.has(cambio.id)) { return true; }
    if (!cambio.intentada) {
      /* Queda escrito antes de salir: si no llega la respuesta, el servidor puede tenerlo */
      cambio.intentada = true;
      await ponerEnCola(clave, cambio);
    }
    exigirMismaFamilia(epoca);
    const respuesta = await enviarCambioDeFoto(clave, cambio);
    exigirMismaFamilia(epoca);
    const paso = await atenderRespuestaDeCola(clave, cambio, respuesta);
    if (paso !== "repetir") {
      alCambiarFotosFamilia();
      return paso === "seguir";
    }
  }
  return true;
}

async function enviarColaDeFotos(epoca) {
  const claves = Array.from(fotosFamilia.cola.keys());
  for (let i = 0; i < claves.length; i++) {
    if (!(await enviarFotoEnCola(claves[i], epoca))) { return false; }
  }
  return true;
}

/* ---------- Migración de las fotos que estaban solo en este móvil ---------- */
function hayApartadaDeLocal(hash) {
  const apartadas = listaDeApartadas();
  for (let i = 0; i < apartadas.length; i++) {
    const sustituida = apartadas[i].sustituyeLocal;
    if (sustituida && sustituida.hash === hash) { return true; }
  }
  return false;
}

function hayCambioPendiente(claves) {
  for (let i = 0; i < claves.length; i++) {
    if (fotosFamilia.cola.has(claves[i])) { return true; }
  }
  return false;
}

/* La clave de la familia que ya tiene foto (con ese hash si se pide), o null */
function claveConFoto(claves, hash) {
  for (let i = 0; i < claves.length; i++) {
    const foto = fotoEnIndice(claves[i]);
    if (foto && (!hash || foto.hash === hash)) { return claves[i]; }
  }
  return null;
}

/* La copia de este móvil solo se borra cuando la de la familia está guardada también aquí */
async function darPorMigrada(local, foto) {
  if (await guardarBytesDeFoto(foto.hash, foto.blob)) { soltarFotoLocal(local); }
}

/* Devuelve { respuesta, foto }; si no la admite, la sube reducida una vez */
async function subirFotoLocal(clave, local, original) {
  let respuesta = await subirFoto(clave, original.blob, SIN_FOTO_ANTES);
  if (!ESTADOS_DE_FOTO_NO_VALIDA.includes(respuesta.estado)) { return { respuesta: respuesta, foto: original }; }
  const reducida = await prepararFotoParaSubir(crearFotoPropia(await cargarImagen(local.dataUrl)));
  respuesta = await subirFoto(clave, reducida.blob, SIN_FOTO_ANTES);
  return { respuesta: respuesta, foto: reducida };
}

async function subirYMigrar(local, original, epoca) {
  const clave = claveNueva(local.objetivo);
  if (!clave) { return true; }
  const subida = await subirFotoLocal(clave, local, original);
  exigirMismaFamilia(epoca);
  const respuesta = subida.respuesta;
  const choque = esChoqueDeFoto(respuesta) && hashActual(respuesta) !== SIN_FOTO_ANTES;
  if (respuesta.estado < 300 || (choque && hashActual(respuesta) === subida.foto.hash)) {
    ponerEnIndice(clave, { hash: subida.foto.hash, autor: sincro.sesion.usuario });
    await darPorMigrada(local, subida.foto);
  } else if (choque) {
    ponerEnIndice(clave, respuesta.contenido.actual);
    await apartarFoto(clave, subida.foto, { objetivo: local.objetivo, hash: original.hash });
  } else if (ESTADOS_DE_FOTO_NO_VALIDA.includes(respuesta.estado)) {
    envioDeFotos.rechazadas.add(original.hash);
    return true;
  } else if (respuesta.estado === 404 || esChoqueDeFoto(respuesta)) {
    return true;
  } else {
    atenderFaltaDeSitio(respuesta);
    return false;
  }
  alCambiarFotosFamilia();
  return true;
}

/* Devuelve false si hay que dejar el resto para otro momento. Lo que falle se queda como estaba */
async function migrarFotoLocal(local, epoca) {
  const claves = clavesDeFoto(local.objetivo);
  if (hayCambioPendiente(claves)) { return true; }
  const original = { blob: null, hash: null };
  try {
    Object.assign(original, await prepararFotoParaSubir(local.dataUrl));
  } catch (error) {
    return true;
  }
  exigirMismaFamilia(epoca);
  if (hayApartadaDeLocal(original.hash) || envioDeFotos.rechazadas.has(original.hash)) { return true; }
  if (claveConFoto(claves, original.hash)) {
    await darPorMigrada(local, original);
    return true;
  }
  const ocupada = claveConFoto(claves, null);
  if (ocupada) {
    await apartarFoto(ocupada, original, { objetivo: local.objetivo, hash: original.hash });
    alCambiarFotosFamilia();
    return true;
  }
  return subirYMigrar(local, original, epoca);
}

async function migrarFotos(epoca) {
  const locales = fotosLocales();
  for (let i = 0; i < locales.length; i++) {
    try {
      if (!(await migrarFotoLocal(locales[i], epoca))) { return; }
    } catch (error) {
      if (error instanceof FalloDeApi) { throw error; }
      /* Una foto que no se puede leer no detiene a las demás */
      console.warn("No se ha podido pasar una foto a la familia:", error.message);
    }
  }
}

/* ---------- Ciclo ---------- */
async function hacerCicloDeFotos() {
  const epoca = fotosFamilia.epoca;
  const habiaPorSubir = cuantasPorSubir() > 0;
  /* Para que se vea "Subiendo" mientras dura */
  if (habiaPorSubir) { alCambiarFotosFamilia(); }
  try {
    do {
      envioDeFotos.otraVez = false;
      fotosFamilia.fallidas.clear();
      await traerIndiceDeFotos(epoca);
      if (Date.now() >= envioDeFotos.pausaHasta && await enviarColaDeFotos(epoca)) { await migrarFotos(epoca); }
    } while (envioDeFotos.otraVez);
  } catch (error) {
    /* La sesión que ya no vale la atiende la sincronización */
    if (error.estado === 401) {
      sincronizar();
    } else if (!(error instanceof FalloDeApi)) {
      console.warn("Fallo al enviar fotos:", error.message);
    }
  }
  envioDeFotos.ciclo = null;
  if (habiaPorSubir) { alCambiarFotosFamilia(); }
}

/* Nunca hay dos a la vez: si se pide otro durante uno, se repite al terminar */
function sincronizarFotos() {
  if (!fotosCompartidas() || sincro.pausada || envioDeFotos.hastaDelServidor === null) { return Promise.resolve(); }
  if (envioDeFotos.ciclo) {
    envioDeFotos.otraVez = true;
  } else {
    envioDeFotos.ciclo = hacerCicloDeFotos();
  }
  return envioDeFotos.ciclo;
}

/* ---------- Copia en un archivo ---------- */
async function blobParaCopia(hash, blob) {
  const guardado = blob || fotosFamilia.bytes.get(hash);
  if (guardado) { return guardado; }
  try {
    return await pedirArchivoApi("/api/fotos/" + hash);
  } catch (error) {
    return null;
  }
}

/* Lo que espera en este móvil: [{ clave, hash, blob, mia, sustituida }] */
function fotosPendientesPorClave() {
  const fotos = [];
  const cambios = Array.from(fotosFamilia.cola.entries());
  for (let i = 0; i < cambios.length; i++) {
    if (cambios[i][1].accion === "poner") {
      fotos.push(fotoPendienteParaCopia(cambios[i][0], cambios[i][1]));
    }
  }
  const apartadas = Array.from(fotosFamilia.apartadas.values());
  for (let i = 0; i < apartadas.length; i++) {
    fotos.push(fotoPendienteParaCopia(apartadas[i].clave, apartadas[i]));
  }
  return fotos;
}

function fotoPendienteParaCopia(clave, foto) {
  return { clave: clave, hash: foto.hash, blob: foto.blob, mia: true, sustituida: foto.sustituyeLocal };
}

/* Lo de cada clave, con lo propio delante */
function fotosDeLaFamiliaPorClave() {
  const fotos = fotosPendientesPorClave();
  const claves = estaSincronizado() ? Object.keys(indiceDeFotos().fotos) : [];
  for (let i = 0; i < claves.length; i++) {
    fotos.push({ clave: claves[i], hash: fotoEnIndice(claves[i]).hash, blob: null, mia: false });
  }
  return fotos;
}

/* La de la lista que va en el sitio de ese producto o receta: la propia antes que la de otro */
function posicionParaCopia(fotos, claves, soloMias) {
  for (let i = 0; i < fotos.length; i++) {
    if (!fotos[i].usada && claves.includes(fotos[i].clave) && (fotos[i].mia || !soloMias)) { return i; }
  }
  return -1;
}

/* En el sitio hay una foto de este móvil que no es esa ni la que esa sustituye: no se puede pisar */
async function pisariaOtraPropia(sitio, id, foto) {
  if (!sitio[id]) { return false; }
  const hash = await hashDeFotoLocal(sitio[id]);
  return hash !== foto.hash && !(foto.sustituida && foto.sustituida.hash === hash);
}

async function ponerEnLaCopia(sitio, id, claves, fotos) {
  let posicion = posicionParaCopia(fotos, claves, true);
  /* La de este móvil que aún no se ha subido manda sobre la de otro */
  if (posicion < 0 && !sitio[id]) { posicion = posicionParaCopia(fotos, claves, false); }
  if (posicion < 0 || await pisariaOtraPropia(sitio, id, fotos[posicion])) { return; }
  const blob = await blobParaCopia(fotos[posicion].hash, fotos[posicion].blob);
  if (!blob) { return; }
  fotos[posicion].usada = true;
  sitio[id] = await textoDeBlobDeFoto(blob);
}

/* Las que no son de ningún producto ni receta de aquí, y las propias que no han cabido en su sitio */
async function sobrantesParaCopia(fotos) {
  const sobrantes = {};
  for (let i = 0; i < fotos.length; i++) {
    const blob = fotos[i].usada ? null : await blobParaCopia(fotos[i].hash, fotos[i].blob);
    if (blob) { sobrantes[fotos[i].clave + SEPARADOR_DE_APARTADA + fotos[i].hash] = await textoDeBlobDeFoto(blob); }
  }
  return sobrantes;
}

/*
 * "base": { productos, recetas } con las que solo están en este móvil; "fotos": las demás que van en la copia.
 * Devuelve la base completada, con "claves" si hace falta
 */
async function completarCopiaDeFotos(base, fotos) {
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (!producto.retirado) { await ponerEnLaCopia(base.productos, producto.id, clavesDeProducto(producto), fotos); }
  }
  const recetas = todasLasRecetas();
  for (let i = 0; i < recetas.length; i++) {
    await ponerEnLaCopia(base.recetas, recetas[i].id, ["r:" + recetas[i].id], fotos);
  }
  const sobrantes = await sobrantesParaCopia(fotos);
  if (Object.keys(sobrantes).length > 0) { base.claves = sobrantes; }
  return base;
}

/* A la cola como foto nueva: si allí ya hay otra, el choque la deja apartada. Devuelve true si queda guardada */
async function encolarFotoCopiada(clave, dataUrl) {
  const foto = await prepararFotoParaSubir(dataUrl);
  const actual = fotoEnIndice(clave);
  if (actual && actual.hash === foto.hash) { return true; }
  const pendiente = fotosFamilia.cola.get(clave);
  /* Lo que ya espera para subir no se pisa */
  if (pendiente) { return pendiente.hash === foto.hash || await apartarFoto(clave, foto, null) !== null; }
  const cambio = nuevoCambioDeFoto("poner", clave, null);
  Object.assign(cambio, foto, { antes: SIN_FOTO_ANTES });
  return ponerEnCola(clave, cambio);
}

/* "elegidas": [{ clave, foto }]. Devuelve cuántas han quedado guardadas */
async function importarFotosALaFamilia(elegidas) {
  let total = 0;
  for (let i = 0; i < elegidas.length; i++) {
    if (await encolarFotoCopiada(elegidas[i].clave, elegidas[i].foto)) { total++; }
  }
  alCambiarFotosFamilia();
  sincronizar();
  return total;
}
