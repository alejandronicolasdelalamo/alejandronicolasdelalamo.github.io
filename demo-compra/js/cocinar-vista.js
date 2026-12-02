"use strict";
/* Modo cocina: un paso por pantalla con letra grande, temporizadores y, si se puede, la pantalla encendida */

const MILISEGUNDOS_POR_SEGUNDO = 1000;
const VIBRACION_AL_ACABAR = [400, 200, 400];

/* "finales": por paso, cuándo acaba su temporizador. "bloqueo": el que mantiene la pantalla encendida */
const cocinando = { receta: null, paso: 0, finales: {}, avisados: {}, reloj: null, bloqueo: null };

/* Si el navegador no lo permite no se dice nada: la receta se sigue igual */
async function mantenerPantallaEncendida() {
  if (!navigator.wakeLock) { return; }
  try {
    const bloqueo = await navigator.wakeLock.request("screen");
    if (porId("cocinar").open) {
      cocinando.bloqueo = bloqueo;
    } else {
      await bloqueo.release();
    }
  } catch (error) {
    console.warn("No se puede mantener la pantalla encendida:", error.message);
  }
}

function soltarPantalla() {
  if (!cocinando.bloqueo) { return; }
  const bloqueo = cocinando.bloqueo;
  cocinando.bloqueo = null;
  bloqueo.release().catch(ignorarFalloAlSoltar);
}

function ignorarFalloAlSoltar(error) {
  console.warn("No se ha podido soltar la pantalla:", error.message);
}

/* El sistema suelta el bloqueo al ocultar la app: al volver se pide otra vez */
function alVolverCocinando() {
  if (document.visibilityState === "visible" && porId("cocinar").open) { mantenerPantallaEncendida(); }
}

function minutosDelPaso(paso) {
  const temporizadores = cocinando.receta.temporizadores || {};
  return temporizadores[paso] || 0;
}

function segundosQueQuedan(paso) {
  return Math.max(0, Math.ceil((cocinando.finales[paso] - Date.now()) / MILISEGUNDOS_POR_SEGUNDO));
}

function textoDeReloj(segundos) {
  return Math.floor(segundos / 60) + ":" + String(segundos % 60).padStart(2, "0");
}

function textoDeTemporizador(paso) {
  const quedan = segundosQueQuedan(paso);
  return quedan === 0 ? "¡Tiempo!" : textoDeReloj(quedan);
}

function pintarTemporizadorDelPaso() {
  const zona = porId("cocinar-temporizador");
  const paso = cocinando.paso;
  const minutos = minutosDelPaso(paso);
  if (minutos === 0) {
    zona.replaceChildren();
    return;
  }
  if (!Object.hasOwn(cocinando.finales, paso)) {
    zona.replaceChildren(crearBoton("boton boton-borde boton-grande", "ponerTemporizador", undefined,
      "Temporizador de " + minutos + " min"));
    return;
  }
  const cuenta = crear("p", "cocinar-reloj", textoDeTemporizador(paso));
  cuenta.id = "cocinar-reloj";
  zona.replaceChildren(cuenta, crearBoton("boton boton-borde boton-ancho", "pararTemporizador", undefined, "Quitar temporizador"));
}

/* Los que siguen en marcha en otros pasos, para no olvidarlos */
function textoDeOtrosTemporizadores() {
  const pasos = Object.keys(cocinando.finales);
  const textos = [];
  for (let i = 0; i < pasos.length; i++) {
    const paso = Number(pasos[i]);
    if (paso !== cocinando.paso) { textos.push("Paso " + (paso + 1) + ": " + textoDeTemporizador(paso)); }
  }
  return textos.join(" · ");
}

/* "Arroz · 200 g", con la cantidad para esas personas */
function lineasDeIngredientesAlCocinar(receta, personas) {
  const lineas = [];
  for (let i = 0; i < receta.ingredientes.length; i++) {
    const linea = receta.ingredientes[i];
    const cantidad = textoDeCantidadDeReceta({ unidad: linea.u, cantidad: cantidadParaPersonas(receta, linea, personas) });
    const opcional = linea.opcional ? " (opcional)" : "";
    lineas.push(INGREDIENTES_DE_RECETA[linea.i].nombre + opcional + " · " + cantidad);
  }
  return lineas;
}

/* Se pinta al empezar: al cambiar de paso el desplegable sigue como se dejó */
function pintarIngredientesAlCocinar(personas) {
  const lineas = lineasDeIngredientesAlCocinar(cocinando.receta, personas);
  const elementos = [];
  for (let i = 0; i < lineas.length; i++) {
    elementos.push(crear("li", "", lineas[i]));
  }
  porId("cocinar-ingredientes-titulo").textContent = "Ingredientes · para " + personas;
  porId("cocinar-ingredientes-lista").replaceChildren(...elementos);
  porId("cocinar-ingredientes").hidden = lineas.length === 0;
  porId("cocinar-ingredientes").open = true;
}

function pintarCocina() {
  const total = cocinando.receta.pasos.length;
  porId("cocinar-titulo").textContent = cocinando.receta.nombre;
  porId("cocinar-cuenta").textContent = "Paso " + (cocinando.paso + 1) + " de " + total;
  porId("cocinar-paso").textContent = cocinando.receta.pasos[cocinando.paso];
  porId("cocinar-anterior").disabled = cocinando.paso === 0;
  porId("cocinar-siguiente").textContent = cocinando.paso === total - 1 ? "Terminar" : "Siguiente";
  porId("cocinar-otros").textContent = textoDeOtrosTemporizadores();
  pintarTemporizadorDelPaso();
}

/* Se avisa una vez de cada temporizador que llega a cero */
function avisarDeLosAcabados() {
  const pasos = Object.keys(cocinando.finales);
  for (let i = 0; i < pasos.length; i++) {
    const paso = Number(pasos[i]);
    if (segundosQueQuedan(paso) > 0 || cocinando.avisados[paso]) { continue; }
    cocinando.avisados[paso] = true;
    porId("cocinar-anuncio").textContent = "Ha acabado el temporizador del paso " + (paso + 1);
    if (navigator.vibrate) { navigator.vibrate(VIBRACION_AL_ACABAR); }
  }
}

/* Solo cambian las cifras: los botones no se rehacen cada segundo */
function alPasarUnSegundo() {
  avisarDeLosAcabados();
  const cuenta = porId("cocinar-reloj");
  if (cuenta) { cuenta.textContent = textoDeTemporizador(cocinando.paso); }
  porId("cocinar-otros").textContent = textoDeOtrosTemporizadores();
}

function abrirCocina() {
  ocultarAviso();
  cocinando.receta = recetaPorId(vistaDeRecetas.abierta);
  cocinando.paso = 0;
  cocinando.finales = {};
  cocinando.avisados = {};
  porId("cocinar-anuncio").textContent = "";
  pintarIngredientesAlCocinar(vistaDeRecetas.personas);
  pintarCocina();
  porId("cocinar").showModal();
  porId("cocinar-titulo").focus();
  cocinando.reloj = setInterval(alPasarUnSegundo, MILISEGUNDOS_POR_SEGUNDO);
  mantenerPantallaEncendida();
}

function pasoAnteriorDeCocina() {
  cocinando.paso--;
  pintarCocina();
}

function pasoSiguienteDeCocina() {
  if (cocinando.paso === cocinando.receta.pasos.length - 1) {
    cerrarHoja("cocinar");
    preguntarTrasCocinar();
    return;
  }
  cocinando.paso++;
  pintarCocina();
}

function ponerTemporizador() {
  cocinando.finales[cocinando.paso] = Date.now() + minutosDelPaso(cocinando.paso) * 60 * MILISEGUNDOS_POR_SEGUNDO;
  delete cocinando.avisados[cocinando.paso];
  pintarCocina();
}

function pararTemporizador() {
  delete cocinando.finales[cocinando.paso];
  delete cocinando.avisados[cocinando.paso];
  pintarCocina();
}

function alCerrarCocina() {
  clearInterval(cocinando.reloj);
  cocinando.reloj = null;
  soltarPantalla();
}
