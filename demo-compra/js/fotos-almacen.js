"use strict";
/*
 * El almacén de las fotos compartidas en este móvil (IndexedDB, sin DOM). Una escritura solo se da por
 * hecha cuando la transacción ha terminado. Sin IndexedDB todo devuelve null o false y la app sigue como antes.
 */

/* La demo comparte origen con otras páginas: usa su propia base */
const BASE_DE_FOTOS_DEL_MOVIL = "listaCompra-fotos";
const SUFIJO_DE_LA_DEMO = "-demo";
/* bytes: hash → foto. cola: clave → cambio por subir. apartadas: id → foto propia que espera una decisión */
const CAJAS_DE_FOTOS = ["bytes", "cola", "apartadas"];

/* "turno": las escrituras van de una en una, en el orden en que se piden */
const almacenDeFotos = { base: null, turno: Promise.resolve() };
/* En esta cada valor es la foto; en las demás, la foto va en "blob" */
const CAJA_DE_FOTOS_SUELTAS = "bytes";

/* true si se ha podido abrir */
function abrirAlmacenDeFotos() {
  function intentar(resolver) {
    function sinAlmacen() { resolver(false); }
    try {
      const nombre = BASE_DE_FOTOS_DEL_MOVIL + (hayServidorDeDemo() ? SUFIJO_DE_LA_DEMO : "");
      const peticion = indexedDB.open(nombre, 1);
      peticion.onupgradeneeded = function crearCajas() {
        for (let i = 0; i < CAJAS_DE_FOTOS.length; i++) {
          peticion.result.createObjectStore(CAJAS_DE_FOTOS[i]);
        }
      };
      peticion.onsuccess = function abierto() {
        almacenDeFotos.base = peticion.result;
        resolver(true);
      };
      peticion.onerror = sinAlmacen;
      peticion.onblocked = sinAlmacen;
    } catch (error) {
      sinAlmacen();
    }
  }
  return new Promise(intentar);
}

/* "tarea" recibe la transacción y devuelve qué leer al terminar. Devuelve null si falla */
function transaccionDeFotos(cajas, modo, tarea) {
  function intentar(resolver) {
    function fallar() { resolver(null); }
    try {
      const transaccion = almacenDeFotos.base.transaction(cajas, modo);
      const resultado = tarea(transaccion);
      transaccion.oncomplete = function terminada() { resolver({ valor: resultado() }); };
      transaccion.onerror = fallar;
      transaccion.onabort = fallar;
    } catch (error) {
      fallar();
    }
  }
  return new Promise(intentar);
}

/* "tarea" no puede fallar: devuelve null o false */
function enTurno(tarea) {
  const hecha = almacenDeFotos.turno.then(tarea);
  almacenDeFotos.turno = hecha;
  return hecha;
}

/*
 * Como se escribe en la caja: los Blob van como sus bytes, porque WebKit falla a veces al guardarlos en
 * IndexedDB. null si no se pueden leer
 */
async function valorParaGuardar(caja, valor) {
  try {
    if (caja === CAJA_DE_FOTOS_SUELTAS) { return await valor.arrayBuffer(); }
    if (!valor.blob) { return valor; }
    const guardable = Object.assign({}, valor, { bytes: await valor.blob.arrayBuffer() });
    delete guardable.blob;
    return guardable;
  } catch (error) {
    return null;
  }
}

function blobDeBytesGuardados(bytes) {
  return new Blob([bytes], { type: "image/jpeg" });
}

/* Lo que se guardó antes con el Blob se devuelve tal cual */
function valorLeido(valor) {
  if (Object.prototype.toString.call(valor) === "[object ArrayBuffer]") { return blobDeBytesGuardados(valor); }
  /* Un Blob puede tener un método "bytes": se descarta antes de mirar el campo */
  if (!valor || valor instanceof Blob || !valor.bytes) { return valor; }
  const leido = Object.assign({}, valor, { blob: blobDeBytesGuardados(valor.bytes) });
  delete leido.bytes;
  return leido;
}

/* "tarea" recibe la transacción. Devuelve true si ha terminado bien */
async function cambiarAlmacenDeFotos(cajas, tarea) {
  const hecho = await transaccionDeFotos(cajas, "readwrite", function cambiar(transaccion) {
    tarea(transaccion);
    return function nada() { return true; };
  });
  return hecho !== null;
}

function escribirEnAlmacenDeFotos(caja, clave, valor) {
  return enTurno(async function escribirAhora() {
    const guardable = await valorParaGuardar(caja, valor);
    if (guardable === null) { return false; }
    return cambiarAlmacenDeFotos([caja], function escribir(transaccion) {
      transaccion.objectStore(caja).put(guardable, clave);
    });
  });
}

function borrarDeAlmacenDeFotos(caja, clave) {
  return enTurno(function borrarAhora() {
    return cambiarAlmacenDeFotos([caja], function borrar(transaccion) {
      transaccion.objectStore(caja).delete(clave);
    });
  });
}

/* [{ clave, valor }] de toda una caja, o null si no se puede leer */
async function leerCajaDeFotos(caja) {
  const hecho = await transaccionDeFotos([caja], "readonly", function leer(transaccion) {
    const claves = transaccion.objectStore(caja).getAllKeys();
    const valores = transaccion.objectStore(caja).getAll();
    return function emparejar() {
      const filas = [];
      for (let i = 0; i < claves.result.length; i++) {
        filas.push({ clave: claves.result[i], valor: valorLeido(valores.result[i]) });
      }
      return filas;
    };
  });
  return hecho === null ? null : hecho.valor;
}

function vaciarAlmacenDeFotos() {
  return enTurno(function vaciarAhora() {
    return cambiarAlmacenDeFotos(CAJAS_DE_FOTOS, function vaciar(transaccion) {
      for (let i = 0; i < CAJAS_DE_FOTOS.length; i++) {
        transaccion.objectStore(CAJAS_DE_FOTOS[i]).clear();
      }
    });
  });
}
