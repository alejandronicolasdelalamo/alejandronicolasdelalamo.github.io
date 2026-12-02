"use strict";
/*
 * Guardar archivos del móvil en dos toques: primero se prepara y después se guarda. El segundo toque
 * abre la hoja de compartir sin esperas previas, como exige el iPhone.
 */
const ESPERA_LIBERAR_DESCARGA = 60000;

function crearArchivoJson(contenido, nombre) {
  return new File([contenido], nombre, { type: "application/json" });
}

function fechaCorta(instante) {
  return new Date(instante).toLocaleDateString("es-ES", { day: "2-digit", month: "2-digit", year: "numeric" });
}

/* AAAA-MM-DD en la hora del móvil, para los nombres de archivo */
function diaParaNombre(instante) {
  return textoDeFecha(new Date(instante));
}

/* Descarga clásica, para donde no se puede compartir */
function descargarArchivo(archivo) {
  const direccion = URL.createObjectURL(archivo);
  const enlace = crear("a");
  enlace.href = direccion;
  enlace.download = archivo.name;
  document.body.appendChild(enlace);
  enlace.click();
  enlace.remove();
  function liberar() { URL.revokeObjectURL(direccion); }
  setTimeout(liberar, ESPERA_LIBERAR_DESCARGA);
}

/* Devuelve el texto que explica lo que ha pasado ("" si se ha cancelado) */
async function guardarArchivos(archivos) {
  if (navigator.canShare && navigator.canShare({ files: archivos })) {
    try {
      await navigator.share({ files: archivos });
      return "Hecho.";
    } catch (error) {
      if (error.name === "AbortError") { return ""; }
    }
  }
  for (let i = 0; i < archivos.length; i++) {
    descargarArchivo(archivos[i]);
  }
  return archivos.length === 1 ? "Descargado como " + archivos[0].name + "." :
    "Descargados " + archivos.length + " archivos.";
}

function guardarArchivo(archivo) {
  return guardarArchivos([archivo]);
}
