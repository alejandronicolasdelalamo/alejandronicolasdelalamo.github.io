"use strict";
/*
 * Las fotos que comparte la familia (sin DOM; el envío está en fotos-envio.js). Cada foto tiene una clave:
 * "p:<producto>", "c:<cadena>.<sku>", "e:<ean>" o "r:<receta>". La regla que no se puede romper: una foto
 * hecha en un móvil no se borra de él hasta que el servidor la tiene o su dueño decide dejarla.
 */

const CLAVE_INDICE_DE_FOTOS = "listaCompra.fotosFamilia";
const SIN_FOTO_ANTES = "ninguna";
const SEPARADOR_DE_APARTADA = "|";
const DESCARGAS_DE_FOTOS_A_LA_VEZ = 2;

/*
 * "abierto": el almacén del móvil funciona. "bytes": hash → Blob. "cola": clave → cambio por subir.
 * "apartadas": id → foto propia que chocó con otra. "urls": hash → dirección blob:.
 * "quitada": lo último quitado, para Deshacer. "epoca": cambia al olvidar la familia.
 */
const fotosFamilia = {
  abierto: false, abriendo: null, indice: null, bytes: new Map(), cola: new Map(), apartadas: new Map(),
  urls: new Map(), porBajar: [], pidiendo: new Set(), fallidas: new Set(), bajando: 0, hayBajadas: false,
  quitada: null, epoca: 0
};

/* ---------- Índice: qué foto tiene la familia en cada clave ---------- */
function indiceDeFotosVacio(familia) {
  return { familia: familia, anunciado: false, hasta: 0, fotos: {} };
}

function indiceDeFotos() {
  if (fotosFamilia.indice === null) {
    const guardado = leerObjetoGuardado(CLAVE_INDICE_DE_FOTOS);
    fotosFamilia.indice = esObjeto(guardado) && esObjeto(guardado.fotos) ? guardado : indiceDeFotosVacio(null);
  }
  return fotosFamilia.indice;
}

function guardarIndiceDeFotos() {
  escribirGuardado(CLAVE_INDICE_DE_FOTOS, JSON.stringify(indiceDeFotos()));
}

function fotoEnIndice(clave) {
  const fotos = indiceDeFotos().fotos;
  return Object.hasOwn(fotos, clave) ? fotos[clave] : null;
}

/* "foto": { hash, autor }, o null si ya no tiene */
function ponerEnIndice(clave, foto) {
  if (foto && foto.hash && foto.hash !== SIN_FOTO_ANTES) {
    indiceDeFotos().fotos[clave] = { hash: foto.hash, autor: foto.autor };
  } else {
    delete indiceDeFotos().fotos[clave];
  }
  guardarIndiceDeFotos();
}

function quitarHashDelIndice(hash) {
  const claves = Object.keys(indiceDeFotos().fotos);
  for (let i = 0; i < claves.length; i++) {
    if (fotoEnIndice(claves[i]).hash === hash) { ponerEnIndice(claves[i], null); }
  }
}

/* Se comparten cuando el almacén funciona y el servidor ya ha dicho que admite fotos */
function fotosCompartidas() {
  const indice = indiceDeFotos();
  return fotosFamilia.abierto && estaSincronizado() && indice.anunciado && indice.familia === familiaDeSesion();
}

/* ---------- Claves ---------- */
function claveDeCatalogo(cadena, sku) {
  const valida = posicionPor(CADENAS_EXTERNAS, "id", cadena) >= 0 && typeof sku === "string" &&
    PATRON_SKU_EXTERNO.test(sku);
  return valida ? "c:" + cadena + "." + sku : null;
}

function claveDeCodigo(codigo) {
  if (typeof codigo !== "string") { return null; }
  const normal = codigoNormalizado(codigo);
  return esCodigoValido(normal) ? "e:" + normal : null;
}

function anadirClave(claves, clave) {
  if (clave && !claves.includes(clave)) { claves.push(clave); }
}

function clavesDeEnlaces(producto) {
  const claves = [];
  const enlaces = producto.enlacesExternos || {};
  const cadenas = Object.keys(enlaces);
  for (let i = 0; i < cadenas.length; i++) {
    anadirClave(claves, claveDeCatalogo(cadenas[i], enlaces[cadenas[i]]));
  }
  return claves;
}

function clavesDeCodigos(producto) {
  const claves = [];
  const codigos = producto.codigos || [];
  for (let i = 0; i < codigos.length; i++) {
    anadirClave(claves, claveDeCodigo(codigos[i]));
  }
  return claves;
}

function clavesDeProducto(producto) {
  if (!producto || !producto.id) { return []; }
  return ["p:" + producto.id].concat(clavesDeEnlaces(producto), clavesDeCodigos(producto));
}

function productoVinculadoA(cadena, sku) {
  for (let i = 0; i < datos.productos.length; i++) {
    const enlaces = datos.productos[i].enlacesExternos;
    if (!datos.productos[i].retirado && sku && enlaces && enlaces[cadena] === sku) { return datos.productos[i]; }
  }
  return null;
}

/*
 * Dónde se busca la foto de algo, por orden. "objetivo": { productoId }, { catalogo: { cadena, sku, ean } },
 * { codigo } (escáner) o { recetaId }
 */
function clavesDeFoto(objetivo) {
  if (objetivo.recetaId) { return ["r:" + objetivo.recetaId]; }
  if (objetivo.productoId) { return clavesDeProducto(productoPorId(objetivo.productoId)); }
  const claves = [];
  let producto = null;
  if (objetivo.catalogo) {
    anadirClave(claves, claveDeCatalogo(objetivo.catalogo.cadena, objetivo.catalogo.sku));
    anadirClave(claves, claveDeCodigo(objetivo.catalogo.ean));
    producto = productoVinculadoA(objetivo.catalogo.cadena, objetivo.catalogo.sku);
  } else {
    anadirClave(claves, claveDeCodigo(objetivo.codigo));
    producto = productoPorCodigo(objetivo.codigo);
  }
  const suyas = clavesDeProducto(producto);
  for (let i = 0; i < suyas.length; i++) {
    anadirClave(claves, suyas[i]);
  }
  return claves;
}

/* La de una foto que se pone donde no había: con código vale en todas las cadenas */
function claveNuevaDeProducto(producto) {
  if (!producto) { return null; }
  return clavesDeCodigos(producto)[0] || clavesDeEnlaces(producto)[0] || "p:" + producto.id;
}

function claveNueva(objetivo) {
  if (objetivo.recetaId) { return "r:" + objetivo.recetaId; }
  if (objetivo.productoId) { return claveNuevaDeProducto(productoPorId(objetivo.productoId)); }
  if (objetivo.codigo) { return claveDeCodigo(objetivo.codigo); }
  const catalogo = objetivo.catalogo;
  const producto = productoVinculadoA(catalogo.cadena, catalogo.sku);
  const conCodigo = producto ? clavesDeCodigos(producto)[0] : null;
  return conCodigo || claveDeCatalogo(catalogo.cadena, catalogo.sku) || claveDeCodigo(catalogo.ean);
}

/* ---------- Qué se ve ---------- */
function cambioEnCola(clave) {
  const cambio = fotosFamilia.cola.get(clave);
  return cambio && estaSincronizado() && cambio.familia === familiaDeSesion() ? cambio : null;
}

/* { clave, hash, autor, pendiente } de la foto compartida que se ve, o null */
function claveVisible(objetivo) {
  if (!fotosCompartidas()) { return null; }
  const claves = clavesDeFoto(objetivo);
  for (let i = 0; i < claves.length; i++) {
    const cambio = cambioEnCola(claves[i]);
    if (cambio && cambio.accion === "poner") {
      return { clave: claves[i], hash: cambio.hash, autor: sincro.sesion.usuario, pendiente: true, blob: cambio.blob };
    }
    const foto = cambio ? null : fotoEnIndice(claves[i]);
    if (foto) { return { clave: claves[i], hash: foto.hash, autor: foto.autor, pendiente: false, blob: null }; }
  }
  return null;
}

/* Donde se escribe: en la clave que se está viendo y, si no hay ninguna, en la que toca */
function claveParaPoner(objetivo) {
  const visible = claveVisible(objetivo);
  return visible ? visible.clave : claveNueva(objetivo);
}

function urlDeBlobDeFoto(hash, blob) {
  if (!fotosFamilia.urls.has(hash)) { fotosFamilia.urls.set(hash, URL.createObjectURL(blob)); }
  return fotosFamilia.urls.get(hash);
}

/* La dirección blob: de esa foto; si aún no está en el móvil, la pide y devuelve null */
function urlDeHashDeFoto(hash, blob) {
  const guardado = blob || fotosFamilia.bytes.get(hash);
  if (guardado) { return urlDeBlobDeFoto(hash, guardado); }
  pedirBytesDeFoto(hash);
  return null;
}

function urlCompartidaDe(objetivo) {
  const visible = claveVisible(objetivo);
  return visible ? urlDeHashDeFoto(visible.hash, visible.blob) : null;
}

/* La de un precio o una oferta de un súper */
function urlCompartidaDeCatalogo(item) {
  return urlCompartidaDe({ catalogo: { cadena: item.cadena, sku: item.sku, ean: item.ean } });
}

/* Manda la compartida; después, la que este móvil aún no ha subido */
function fotoNuestra(producto) {
  const compartida = producto.id ? urlCompartidaDe({ productoId: producto.id }) : null;
  return compartida || producto.imagen || null;
}

/* La foto de antes, que sigue solo en este móvil, o null */
function fotoLocalDe(objetivo) {
  if (objetivo.recetaId) { return fotoPropiaDeReceta(objetivo.recetaId); }
  const producto = objetivo.productoId ? productoPorId(objetivo.productoId) : null;
  return producto ? producto.imagen || null : null;
}

/* ---------- Descargas, de dos en dos ---------- */
async function guardarBytesDeFoto(hash, blob) {
  const guardada = await escribirEnAlmacenDeFotos("bytes", hash, blob);
  if (guardada) { fotosFamilia.bytes.set(hash, blob); }
  return guardada;
}

function pedirBytesDeFoto(hash) {
  if (!estaSincronizado() || fotosFamilia.pidiendo.has(hash) || fotosFamilia.fallidas.has(hash)) { return; }
  fotosFamilia.pidiendo.add(hash);
  fotosFamilia.porBajar.push(hash);
  seguirBajandoFotos();
}

function seguirBajandoFotos() {
  while (fotosFamilia.bajando < DESCARGAS_DE_FOTOS_A_LA_VEZ && fotosFamilia.porBajar.length > 0) {
    fotosFamilia.bajando++;
    bajarFoto(fotosFamilia.porBajar.shift());
  }
}

async function bajarFoto(hash) {
  const epoca = fotosFamilia.epoca;
  try {
    const blob = await pedirArchivoApi("/api/fotos/" + hash);
    if (epoca === fotosFamilia.epoca) {
      /* Aunque el móvil no la guarde, se ve mientras la app siga abierta */
      fotosFamilia.bytes.set(hash, blob);
      await escribirEnAlmacenDeFotos("bytes", hash, blob);
      fotosFamilia.hayBajadas = true;
    }
  } catch (error) {
    /* El servidor ya no la tiene (la limpieza de huérfanas no avisa): sale del índice */
    if (error.estado === 404 && epoca === fotosFamilia.epoca) { quitarHashDelIndice(hash); }
    /* Se vuelve a intentar tras la próxima sincronización */
    fotosFamilia.fallidas.add(hash);
  }
  fotosFamilia.pidiendo.delete(hash);
  fotosFamilia.bajando--;
  seguirBajandoFotos();
  if (fotosFamilia.bajando === 0 && fotosFamilia.hayBajadas) {
    fotosFamilia.hayBajadas = false;
    alCambiarFotosFamilia();
  }
}

/* ---------- Bytes ---------- */
function bytesDeTextoDeFoto(dataUrl) {
  const binario = atob(dataUrl.slice(dataUrl.indexOf(",") + 1));
  const bytes = new Uint8Array(binario.length);
  for (let i = 0; i < binario.length; i++) {
    bytes[i] = binario.charCodeAt(i);
  }
  return bytes;
}

async function textoDeBlobDeFoto(blob) {
  const bytes = new Uint8Array(await blob.arrayBuffer());
  let binario = "";
  for (let i = 0; i < bytes.length; i++) {
    binario += String.fromCharCode(bytes[i]);
  }
  return "data:image/jpeg;base64," + btoa(binario);
}

/* El servidor rechaza los datos Exif: se quitan los bloques APP1 de un JPEG */
function sinBloquesExif(bytes) {
  if (bytes[0] !== 0xff || bytes[1] !== 0xd8) { return bytes; }
  const limpios = [0xff, 0xd8];
  let posicion = 2;
  while (posicion + 4 <= bytes.length && bytes[posicion] === 0xff && bytes[posicion + 1] !== 0xda) {
    /* Antes de una marca puede haber bytes FF de relleno: no hacen falta */
    if (bytes[posicion + 1] === 0xff) {
      posicion++;
      continue;
    }
    const fin = posicion + 2 + bytes[posicion + 2] * 256 + bytes[posicion + 3];
    if (bytes[posicion + 1] !== 0xe1) {
      for (let i = posicion; i < fin && i < bytes.length; i++) {
        limpios.push(bytes[i]);
      }
    }
    posicion = fin;
  }
  for (let i = posicion; i < bytes.length; i++) {
    limpios.push(bytes[i]);
  }
  return new Uint8Array(limpios);
}

/* El SHA-256 en base64url, como lo calcula el servidor */
async function hashDeBytesDeFoto(bytes) {
  const resumen = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
  let binario = "";
  for (let i = 0; i < resumen.length; i++) {
    binario += String.fromCharCode(resumen[i]);
  }
  return btoa(binario).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}

/* De una dirección data: a lo que se sube: { blob, hash } */
async function prepararFotoParaSubir(dataUrl) {
  const bytes = sinBloquesExif(bytesDeTextoDeFoto(dataUrl));
  return { blob: new Blob([bytes], { type: "image/jpeg" }), hash: await hashDeBytesDeFoto(bytes) };
}

/* ---------- Las fotos de antes, que están solo en este móvil ---------- */
/* [{ objetivo, dataUrl }] de productos y recetas */
function fotosLocales() {
  const locales = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.imagen) { locales.push({ objetivo: { productoId: producto.id }, dataUrl: producto.imagen }); }
  }
  const recetas = Object.keys(leerFotosDeRecetas());
  for (let i = 0; i < recetas.length; i++) {
    const foto = fotoPropiaDeReceta(recetas[i]);
    if (foto) { locales.push({ objetivo: { recetaId: recetas[i] }, dataUrl: foto }); }
  }
  return locales;
}

/* Solo si sigue siendo esa. No es un cambio de la familia ni se puede deshacer */
function soltarFotoLocal(local) {
  if (fotoLocalDe(local.objetivo) !== local.dataUrl) { return; }
  if (local.objetivo.recetaId) {
    quitarFotoDeReceta(local.objetivo.recetaId);
    return;
  }
  productoPorId(local.objetivo.productoId).imagen = null;
  const enLaBase = buscarPorId(datosBase.productos, local.objetivo.productoId);
  if (enLaBase) { enLaBase.imagen = null; }
  anotarGuardado(guardarDatos());
}

async function hashDeFotoLocal(dataUrl) {
  try {
    return (await prepararFotoParaSubir(dataUrl)).hash;
  } catch (error) {
    /* Lo que no se entiende no se toca */
    return null;
  }
}

/*
 * "sustituida": { objetivo, hash } de la foto de este móvil a la que otra toma el relevo. Solo se suelta la de
 * ese producto o receta: otro con la misma foto sin pasar a la familia la conserva
 */
async function soltarFotoSustituida(sustituida) {
  if (!sustituida || !sustituida.objetivo) { return; }
  const dataUrl = fotoLocalDe(sustituida.objetivo);
  if (dataUrl && await hashDeFotoLocal(dataUrl) === sustituida.hash) {
    soltarFotoLocal({ objetivo: sustituida.objetivo, dataUrl: dataUrl });
  }
}

function restaurarFotoLocal(objetivo, dataUrl) {
  if (objetivo.recetaId) {
    ponerFotoDeReceta(objetivo.recetaId, dataUrl);
  } else if (productoPorId(objetivo.productoId)) {
    guardarFotoSuelta(objetivo.productoId, dataUrl);
  }
}

/* ---------- Cola de cambios por subir ---------- */
/* Hereda de "anterior" (el cambio aún pendiente de esa clave) lo que el servidor puede tener */
function nuevoCambioDeFoto(accion, clave, anterior) {
  const foto = fotoEnIndice(clave);
  let propios = [];
  if (anterior) { propios = anterior.hash ? anterior.propios.concat(anterior.hash) : anterior.propios; }
  return {
    id: nuevoId(), accion: accion, blob: null, hash: null,
    antes: anterior ? anterior.antes : foto ? foto.hash : SIN_FOTO_ANTES,
    propios: propios, familia: familiaDeSesion(), intentada: false, reducida: false, rechazada: false,
    sustituyeLocal: null, mirando: 0
  };
}

/* Primero al almacén: si no lo guarda, no ha pasado nada */
async function ponerEnCola(clave, cambio) {
  const guardado = await escribirEnAlmacenDeFotos("cola", clave, cambio);
  if (guardado) { fotosFamilia.cola.set(clave, cambio); }
  return guardado;
}

async function quitarDeColaDeFotos(clave) {
  fotosFamilia.cola.delete(clave);
  await borrarDeAlmacenDeFotos("cola", clave);
}

/* ---------- Poner y quitar ---------- */
/* "dataUrl": la foto ya reducida. Devuelve false si no se ha podido guardar: quien llama decide qué hacer */
async function ponerFotoFamilia(objetivo, dataUrl) {
  if (!fotosCompartidas()) { return false; }
  const clave = claveParaPoner(objetivo);
  if (!clave) { return false; }
  const foto = await prepararFotoParaSubir(dataUrl);
  const local = fotoLocalDe(objetivo);
  const sustituye = local ? { objetivo: objetivo, hash: await hashDeFotoLocal(local) } : null;
  const cambio = nuevoCambioDeFoto("poner", clave, cambioEnCola(clave));
  Object.assign(cambio, { blob: foto.blob, hash: foto.hash, sustituyeLocal: sustituye, mirando: Date.now() });
  if (!(await ponerEnCola(clave, cambio))) { return false; }
  alCambiarFotosFamilia();
  /* Primero salen los cambios de la lista (el producto tiene que existir) y después la foto */
  sincronizar();
  return true;
}

/*
 * Una foto recién hecha. Compartida si se puede; si el almacén de las compartidas falla, se queda en este
 * móvil como siempre (y se subirá más adelante). Devuelve false si no ha podido quedarse en ningún sitio
 */
async function guardarFotoElegida(objetivo, foto) {
  if (await ponerFotoFamilia(objetivo, foto)) { return true; }
  if (!cabeFotoPropia(foto, fotoLocalDe(objetivo))) { return false; }
  if (objetivo.recetaId) { return ponerFotoDeReceta(objetivo.recetaId, foto); }
  return Boolean(objetivo.productoId && productoPorId(objetivo.productoId)) &&
    guardarFotoSuelta(objetivo.productoId, foto);
}

/* Las compartidas no ocupan el sitio de las de este móvil */
function cabeFotoNueva(foto, anterior) {
  return fotosCompartidas() || cabeFotoPropia(foto, anterior);
}

/* Quita la que se está viendo, compartida o de este móvil. Devuelve true si había algo que quitar */
async function quitarFotoFamilia(objetivo) {
  const visible = claveVisible(objetivo);
  if (visible) { return quitarCompartida(visible); }
  const local = fotoLocalDe(objetivo);
  if (!local) { return false; }
  soltarFotoLocal({ objetivo: objetivo, dataUrl: local });
  fotosFamilia.quitada = { objetivo: objetivo, local: local };
  alCambiarFotosFamilia();
  return true;
}

async function quitarCompartida(visible) {
  const anterior = cambioEnCola(visible.clave);
  const quitada = {
    local: null, clave: visible.clave, hash: visible.hash, autor: visible.autor, anterior: anterior, id: null,
    blob: visible.blob || fotosFamilia.bytes.get(visible.hash) || null
  };
  /* Lo que nunca ha salido de aquí se retira de la cola y ya está */
  if (anterior && !anterior.intentada && anterior.antes === SIN_FOTO_ANTES) {
    await quitarDeColaDeFotos(visible.clave);
  } else {
    const cambio = nuevoCambioDeFoto("quitar", visible.clave, anterior);
    if (!(await ponerEnCola(visible.clave, cambio))) { return false; }
    quitada.id = cambio.id;
  }
  fotosFamilia.quitada = quitada;
  alCambiarFotosFamilia();
  sincronizar();
  return true;
}

/* El intercambio con la última retirada: conserva quién la hizo */
async function recuperarEnServidor(quitada) {
  try {
    const respuesta = await pedirFotos("POST", "/api/fotos/recuperar",
      JSON.stringify({ clave: quitada.clave, actual: SIN_FOTO_ANTES }), { "Content-Type": "application/json" });
    if (respuesta.estado >= 300) { return false; }
    ponerEnIndice(quitada.clave, respuesta.contenido);
  } catch (error) {
    return false;
  }
  return true;
}

/* Devuelve false si ahora no se puede (se puede volver a intentar) */
async function deshacerQuitarFoto() {
  const quitada = fotosFamilia.quitada;
  if (!quitada) { return true; }
  if (quitada.local) {
    restaurarFotoLocal(quitada.objetivo, quitada.local);
  } else if (!(await deshacerQuitarCompartida(quitada))) {
    return false;
  }
  fotosFamilia.quitada = null;
  alCambiarFotosFamilia();
  sincronizar();
  return true;
}

async function deshacerQuitarCompartida(quitada) {
  const actual = cambioEnCola(quitada.clave);
  /* Después se ha hecho otra cosa con esa foto: no se pisa */
  if (actual && actual.id !== quitada.id) { return true; }
  const enviado = quitada.id !== null && (!actual || actual.intentada);
  if (!enviado) {
    if (quitada.anterior) { return ponerEnCola(quitada.clave, quitada.anterior); }
    await quitarDeColaDeFotos(quitada.clave);
    return true;
  }
  if (!quitada.anterior && await recuperarEnServidor(quitada)) { return true; }
  if (!quitada.blob) { return false; }
  const cambio = nuevoCambioDeFoto("poner", quitada.clave, actual);
  Object.assign(cambio, { blob: quitada.blob, hash: quitada.hash, propios: [quitada.hash] });
  if (!actual) { cambio.antes = SIN_FOTO_ANTES; }
  return ponerEnCola(quitada.clave, cambio);
}

/* ---------- Apartadas: mi foto y la de otro en el mismo sitio ---------- */
/* Primero se guarda aparte y solo entonces sale de donde estaba. Devuelve su id, o null */
async function apartarFoto(clave, foto, sustituida) {
  const apartada = {
    id: clave + SEPARADOR_DE_APARTADA + foto.hash, clave: clave, blob: foto.blob, hash: foto.hash,
    sustituyeLocal: sustituida, familia: familiaDeSesion()
  };
  if (!(await escribirEnAlmacenDeFotos("apartadas", apartada.id, apartada))) { return null; }
  fotosFamilia.apartadas.set(apartada.id, apartada);
  return apartada.id;
}

function listaDeApartadas() {
  const lista = [];
  const todas = Array.from(fotosFamilia.apartadas.values());
  for (let i = 0; i < todas.length; i++) {
    if (estaSincronizado() && todas[i].familia === familiaDeSesion()) { lista.push(todas[i]); }
  }
  return lista;
}

async function olvidarApartada(id) {
  fotosFamilia.apartadas.delete(id);
  await borrarDeAlmacenDeFotos("apartadas", id);
}

async function usarLaMia(id) {
  const apartada = fotosFamilia.apartadas.get(id);
  if (!apartada) { return false; }
  const cambio = nuevoCambioDeFoto("poner", apartada.clave, null);
  Object.assign(cambio, { blob: apartada.blob, hash: apartada.hash, sustituyeLocal: apartada.sustituyeLocal });
  if (!(await ponerEnCola(apartada.clave, cambio))) { return false; }
  await olvidarApartada(id);
  alCambiarFotosFamilia();
  sincronizar();
  return true;
}

/* Su dueño la descarta: también la copia de antes, si la había */
async function dejarLaSuya(id) {
  const apartada = fotosFamilia.apartadas.get(id);
  if (!apartada) { return; }
  await soltarFotoSustituida(apartada.sustituyeLocal);
  await olvidarApartada(id);
  alCambiarFotosFamilia();
}

/* ---------- Lo que falta por subir ---------- */
function cuantasPorSubir() {
  const claves = Array.from(fotosFamilia.cola.keys());
  let total = 0;
  for (let i = 0; i < claves.length; i++) {
    if (esperaParaSubir(claves[i])) { total++; }
  }
  return total;
}

function esperaParaSubir(clave) {
  const cambio = fotosFamilia.cola.get(clave);
  return Boolean(cambio) && cambio.accion === "poner" && !estaAparcada(clave, cambio);
}

/* Ya contada: hay una foto por subir o apartada en alguna de esas claves */
function tieneFotoEsperando(claves) {
  const apartadas = Array.from(fotosFamilia.apartadas.values());
  for (let i = 0; i < apartadas.length; i++) {
    if (claves.includes(apartadas[i].clave)) { return true; }
  }
  for (let i = 0; i < claves.length; i++) {
    if (esperaParaSubir(claves[i])) { return true; }
  }
  return false;
}

/*
 * Lo que se perdería al olvidar la familia: lo de la cola, lo apartado y lo que aún no se ha migrado. Las de
 * este móvil cuentan siempre, aunque no haya almacén o el servidor no admita fotos: también se borran
 */
function fotosSinSubir() {
  let total = cuantasPorSubir() + fotosFamilia.apartadas.size;
  const locales = fotosLocales();
  for (let i = 0; i < locales.length; i++) {
    if (!tieneFotoEsperando(clavesDeFoto(locales[i].objetivo))) { total++; }
  }
  return total;
}

/* ---------- Arranque y olvido ---------- */
async function cargarCajaDeFotos(caja, mapa) {
  const filas = await leerCajaDeFotos(caja);
  if (filas === null) { return false; }
  for (let i = 0; i < filas.length; i++) {
    mapa.set(filas[i].clave, filas[i].valor);
  }
  return true;
}

/* Lo que ya no está en el índice sobra: el servidor es quien lo tiene */
async function recortarBytesDeFotos() {
  const fotos = Object.values(indiceDeFotos().fotos);
  const enUso = new Set();
  for (let i = 0; i < fotos.length; i++) {
    enUso.add(fotos[i].hash);
  }
  const guardados = Array.from(fotosFamilia.bytes.keys());
  for (let i = 0; i < guardados.length; i++) {
    if (!enUso.has(guardados[i])) {
      fotosFamilia.bytes.delete(guardados[i]);
      await borrarDeAlmacenDeFotos("bytes", guardados[i]);
    }
  }
}

/* iOS puede vaciar lo de una web que no se usa: se pide que no lo haga */
function pedirQueNoSeBorre() {
  function sinPermiso() {
    /* Todo funciona igual; el navegador decide */
  }
  if (typeof navigator !== "undefined" && navigator.storage && navigator.storage.persist) {
    navigator.storage.persist().catch(sinPermiso);
  }
}

async function abrirFotosFamilia() {
  /* Sin crypto.subtle (fuera de https) no se puede calcular el hash */
  if (!crypto.subtle || !(await abrirAlmacenDeFotos())) { return; }
  const leidas = await cargarCajaDeFotos("bytes", fotosFamilia.bytes) &&
    await cargarCajaDeFotos("cola", fotosFamilia.cola) &&
    await cargarCajaDeFotos("apartadas", fotosFamilia.apartadas);
  if (!leidas) { return; }
  fotosFamilia.abierto = true;
  await recortarBytesDeFotos();
  pedirQueNoSeBorre();
}

function iniciarFotosFamilia() {
  fotosFamilia.abriendo = abrirFotosFamilia().then(function listo() {
    alCambiarFotosFamilia();
    sincronizarFotos();
  });
  return fotosFamilia.abriendo;
}

function liberarUrlsDeFotos() {
  const urls = Array.from(fotosFamilia.urls.values());
  for (let i = 0; i < urls.length; i++) {
    URL.revokeObjectURL(urls[i]);
  }
  fotosFamilia.urls.clear();
}

/* Al pasar a otra familia no queda nada de la anterior */
async function olvidarFotosDeFamilia() {
  fotosFamilia.epoca++;
  await fotosFamilia.abriendo;
  liberarUrlsDeFotos();
  fotosFamilia.bytes.clear();
  fotosFamilia.cola.clear();
  fotosFamilia.apartadas.clear();
  fotosFamilia.fallidas.clear();
  fotosFamilia.porBajar = [];
  fotosFamilia.pidiendo.clear();
  fotosFamilia.quitada = null;
  fotosFamilia.indice = indiceDeFotosVacio(null);
  olvidarEnvioDeFotos();
  borrarGuardado(CLAVE_INDICE_DE_FOTOS);
  if (fotosFamilia.abierto) { await vaciarAlmacenDeFotos(); }
}
