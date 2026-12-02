"use strict";
/*
 * Primer guion de la demo pública, antes que cualquiera de la app: marca el servidor falso, aísla lo que
 * se guarda (el origen se comparte con otras páginas), anula el service worker y desvía /api/.
 */
(function prepararDemo() {
  const PREFIJO = "demoCompra.";
  const CLAVE_SEMBRADA = "listaCompra.demoSembrada";
  const RUTA_API = "/api/";
  const SESION_INICIAL = { token: "demo", usuario: "Mamá", dispositivoId: "demo-mama", primero: true };

  globalThis.LISTA_SERVIDOR_DEMO = true;

  /* ---------- Almacenamiento: la página solo ve sus claves ---------- */
  const prototipo = globalThis.Storage.prototype;
  const original = {
    getItem: prototipo.getItem, setItem: prototipo.setItem, removeItem: prototipo.removeItem, key: prototipo.key,
    longitud: Object.getOwnPropertyDescriptor(prototipo, "length").get
  };
  /* Al reiniciar no se deja escribir nada más antes de recargar */
  let bloqueado = false;

  /* Las claves de la demo, ya sin el prefijo */
  function clavesPropias(almacen) {
    const claves = [];
    const total = original.longitud.call(almacen);
    for (let i = 0; i < total; i++) {
      const clave = original.key.call(almacen, i);
      if (clave.startsWith(PREFIJO)) { claves.push(clave.slice(PREFIJO.length)); }
    }
    return claves;
  }

  prototipo.getItem = function leerPropia(clave) {
    return original.getItem.call(this, PREFIJO + clave);
  };
  prototipo.setItem = function escribirPropia(clave, valor) {
    if (!bloqueado) { original.setItem.call(this, PREFIJO + clave, valor); }
  };
  prototipo.removeItem = function borrarPropia(clave) {
    original.removeItem.call(this, PREFIJO + clave);
  };
  prototipo.key = function clavePropia(posicion) {
    const claves = clavesPropias(this);
    return posicion < claves.length ? claves[posicion] : null;
  };
  prototipo.clear = function vaciarPropias() {
    const claves = clavesPropias(this);
    for (let i = 0; i < claves.length; i++) {
      original.removeItem.call(this, PREFIJO + claves[i]);
    }
  };
  Object.defineProperty(prototipo, "length", {
    configurable: true,
    get: function contarPropias() { return clavesPropias(this).length; }
  });

  globalThis.borrarAlmacenDeDemo = function borrarTodoLoDeLaDemo() {
    try {
      localStorage.clear();
    } catch (error) {
      console.warn("No se ha podido borrar lo guardado:", error.message);
    }
    bloqueado = true;
  };

  /* La primera vez (o tras reiniciar) este móvil ya es el de Mamá y sube los datos de ejemplo */
  function sembrarSesion() {
    try {
      if (localStorage.getItem(CLAVE_SEMBRADA) !== null) { return; }
      localStorage.setItem("listaCompra.sesion", JSON.stringify(SESION_INICIAL));
      localStorage.setItem(CLAVE_SEMBRADA, "1");
    } catch (error) {
      console.warn("El navegador no deja guardar:", error.message);
    }
  }

  /* ---------- Sin service worker ---------- */
  function anularServiceWorker() {
    const contenedor = navigator.serviceWorker;
    if (!contenedor) { return; }
    Object.defineProperty(contenedor, "register", {
      configurable: true,
      value: function rechazarRegistro() { return Promise.reject(new Error("La demo no usa service worker.")); }
    });
  }

  /* ---------- Red ---------- */
  const fetchReal = globalThis.fetch.bind(globalThis);

  /* La ruta con su consulta si es de la API de esta página; si no, null */
  function rutaDeApi(recurso) {
    const direccion = new URL(typeof recurso === "string" ? recurso : recurso.url || String(recurso), location.href);
    const esApi = direccion.origin === location.origin && direccion.pathname.startsWith(RUTA_API);
    return esApi ? direccion.pathname + direccion.search : null;
  }

  /* /api/ nunca sale del navegador; lo demás (los archivos de la propia demo) sigue su camino */
  globalThis.fetch = function fetchDeDemo(recurso, opciones) {
    const ruta = rutaDeApi(recurso);
    if (ruta === null) { return fetchReal(recurso, opciones); }
    return globalThis.servidorDemo.atender(ruta, opciones || {});
  };

  sembrarSesion();
  anularServiceWorker();
})();
