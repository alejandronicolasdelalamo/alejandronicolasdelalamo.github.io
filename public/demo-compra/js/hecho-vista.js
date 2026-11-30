"use strict";
/* La hoja "¿Lo habéis hecho?": se abre al terminar de cocinar o desde un plato pasado, nunca sola */

/* La pregunta abierta: { propuesta, restar, apuntar, conGasto, importe (lo escrito), acabados: [ids] } o null */
let preguntaDeHecho = null;

/* ---------- Abrir ---------- */
function abrirHojaDeHecho(cocinado, elegido) {
  ocultarAviso();
  const propuesta = proponerHecho(cocinado, preciosDeSuper(elegido), elegido);
  preguntaDeHecho = {
    propuesta: propuesta, restar: propuesta.plan.length > 0, apuntar: true, conGasto: false,
    importe: propuesta.importe === null ? "" : propuesta.importe.toFixed(2).replace(".", ","), acabados: []
  };
  pintarHojaDeHecho();
  porId("hecho").showModal();
  porId("hecho-titulo").focus();
}

function preguntarSiHecho(platoId) {
  const plato = platoPorId(platoId);
  const cadena = cadenaDeLaSemana(lunesDe(plato.fecha));
  abrirHojaDeHecho(cocinadoDePlato(plato), cadena === SUPER_COMPARAR ? cadena : tiendaDeSuper(cadena));
}

/* El plato desde cuya tarjeta se abrió la ficha, si sigue siendo esa receta y no es de un día que no ha llegado */
function platoDeLaFichaAbierta() {
  const origen = "abrirPlato-";
  if (!vistaDeRecetas.foco.startsWith(origen)) { return null; }
  const plato = platoPorId(vistaDeRecetas.foco.slice(origen.length));
  return plato && plato.receta === vistaDeRecetas.abierta && plato.fecha <= sumarDias(0) ? plato : null;
}

/* Al terminar el modo cocina; si ya consta o el plato es de sobras, no se pregunta */
function preguntarTrasCocinar() {
  const plato = platoDeLaFichaAbierta();
  if (plato && plato.sobras) { return; }
  const cocinado = plato ? Object.assign(cocinadoDePlato(plato), { personas: vistaDeRecetas.personas }) :
    cocinadoDeReceta(vistaDeRecetas.abierta, vistaDeRecetas.personas);
  if (!yaConstaCocinado(cocinado)) { abrirHojaDeHecho(cocinado, superDeLaFicha()); }
}

/* ---------- Pintar ---------- */
function crearCasillaDeHecho(campo, texto, marcada, desactivada, nota) {
  const etiqueta = crear("label", "grupo interruptor hecho-casilla", texto);
  const control = crear("input");
  control.type = "checkbox";
  control.setAttribute("role", "switch");
  control.checked = marcada;
  control.disabled = desactivada;
  control.dataset.hecho = campo;
  etiqueta.appendChild(control);
  const zona = crear("div");
  zona.appendChild(etiqueta);
  if (nota) { zona.appendChild(crear("p", "meta", nota)); }
  return zona;
}

function textoDeLoQueQuedara(paso) {
  if (paso.acaba) { return "se acaba"; }
  const textos = [];
  for (let i = 0; i < paso.restas.length; i++) {
    const existencia = existenciaDe(paso.restas[i].productoId);
    if (existencia && paso.restas[i].queda > 0) {
      textos.push(formatearNumero(paso.restas[i].queda) + " " +
        nombreUnidad(cuentaDe(existencia).unidad, paso.restas[i].queda));
    }
  }
  return textos.length > 0 ? "quedarán " + textos.join(" y ") : "se resta";
}

function crearPasoDeCasa(paso) {
  const fila = crear("li", "hecho-paso");
  const nombre = paso.linea.ingrediente.nombre;
  if (!paso.preguntar) {
    fila.appendChild(crear("span", "", nombre + ": " + textoDeLoQueQuedara(paso)));
    return fila;
  }
  const ficha = crearFicha("alternarAcabadoDeHecho", paso.linea.id, "Se ha acabado",
    preguntaDeHecho.acabados.includes(paso.linea.id));
  ficha.setAttribute("aria-label", "Se ha acabado: " + nombre);
  fila.append(crear("span", "", nombre), ficha);
  return fila;
}

function crearZonaDeCasa() {
  const plan = preguntaDeHecho.propuesta.plan;
  const casilla = crearCasillaDeHecho("restar", "Restar de Casa", preguntaDeHecho.restar, plan.length === 0,
    plan.length === 0 ? "No hay nada de esta receta apuntado en Casa." : "");
  if (preguntaDeHecho.restar) {
    const lista = crear("ul", "hecho-pasos");
    for (let i = 0; i < plan.length; i++) {
      lista.appendChild(crearPasoDeCasa(plan[i]));
    }
    casilla.appendChild(lista);
  }
  return casilla;
}

function textoDeLoQueSeApuntara() {
  const articulos = articulosPorApuntar(articulosQueSeAcaban(preguntaDeHecho.propuesta, {
    restar: preguntaDeHecho.restar, acabados: preguntaDeHecho.acabados
  }));
  const nombres = [];
  for (let i = 0; i < articulos.length; i++) {
    nombres.push(articulos[i].ingrediente.nombre);
  }
  return nombres.length > 0 ? nombres.join(", ") + "." : "Nada que apuntar.";
}

function textoDeCompraQueCubre(compra) {
  return "Ya está en Gastos (compra de " + textoFecha(compra.fecha) + ").";
}

function crearCampoDeImporte() {
  const etiqueta = crear("label", "grupo", "Importe en € · " + preguntaDeHecho.propuesta.tienda);
  const campo = crear("input", "campo");
  campo.id = "hecho-importe";
  campo.type = "text";
  campo.inputMode = "decimal";
  campo.autocomplete = "off";
  campo.value = preguntaDeHecho.importe;
  campo.dataset.hecho = "importe";
  etiqueta.appendChild(campo);
  const error = crear("p", "nota-memoria", "Escribe un importe como 8,50");
  error.id = "hecho-error";
  error.setAttribute("role", "alert");
  error.hidden = true;
  return [etiqueta, error];
}

function crearZonaDeGasto() {
  const cubierta = preguntaDeHecho.propuesta.cubierta;
  const casilla = crearCasillaDeHecho("conGasto", "Apuntar gasto", preguntaDeHecho.conGasto, cubierta !== null,
    cubierta ? textoDeCompraQueCubre(cubierta) : "");
  if (preguntaDeHecho.conGasto) { casilla.append(...crearCampoDeImporte()); }
  return casilla;
}

function pintarHojaDeHecho() {
  const cocinado = preguntaDeHecho.propuesta.cocinado;
  const activo = document.activeElement ? document.activeElement.dataset.hecho || document.activeElement.dataset.foco : "";
  porId("hecho-cuerpo").replaceChildren(
    crear("p", "nota", recetaPorId(cocinado.receta).nombre + " · para " + cocinado.personas),
    crearZonaDeCasa(),
    crearCasillaDeHecho("apuntar", "Apuntar en la Lista lo que se acaba", preguntaDeHecho.apuntar, false,
      preguntaDeHecho.apuntar ? textoDeLoQueSeApuntara() : ""),
    crearZonaDeGasto());
  if (!activo) { return; }
  const mismo = porId("hecho").querySelector('[data-hecho="' + activo + '"], [data-foco="' + activo + '"]');
  if (mismo) { mismo.focus({ preventScroll: true }); }
}

/* ---------- Responder ---------- */
function alCambiarHecho(evento) {
  const campo = evento.target.dataset.hecho;
  if (!campo || campo === "importe") { return; }
  preguntaDeHecho[campo] = evento.target.checked;
  pintarHojaDeHecho();
}

function alEscribirImporteDeHecho(evento) {
  if (evento.target.dataset.hecho === "importe") { preguntaDeHecho.importe = evento.target.value; }
}

function alternarAcabadoDeHecho(id) {
  alternarEn(preguntaDeHecho.acabados, id);
  pintarHojaDeHecho();
}

/* El importe que apuntar: null sin gasto y NaN si está mal escrito */
function importeElegido() {
  if (!preguntaDeHecho.conGasto || preguntaDeHecho.propuesta.cubierta) { return null; }
  const importe = leerImporte(preguntaDeHecho.importe);
  return importe > 0 ? importe : NaN;
}

function cerrarHechoConAviso(titulo, lineas, copia) {
  cerrarHoja("hecho");
  preguntaDeHecho = null;
  terminarCambio();
  mostrarAviso(titulo, lineas, copia);
  if (porId("receta").open) { llevarAvisoA(porId("receta")); }
}

/* Mientras estaba abierta, el otro móvil ha podido contestar: no se repite nada */
function responderQueYaConsta() {
  cerrarHoja("hecho");
  preguntaDeHecho = null;
  mostrarAviso("Ya estaba apuntado", [], null);
}

function guardarRespuestaDeHecho() {
  if (yaConstaCocinado(preguntaDeHecho.propuesta.cocinado)) {
    responderQueYaConsta();
    return;
  }
  const importe = importeElegido();
  if (Number.isNaN(importe)) {
    marcarError(porId("hecho-importe"), "hecho-error", true);
    porId("hecho-importe").focus();
    return;
  }
  const copia = iniciarCambio();
  const lineas = guardarHecho(preguntaDeHecho.propuesta, {
    restar: preguntaDeHecho.restar, apuntar: preguntaDeHecho.apuntar, importe: importe,
    acabados: preguntaDeHecho.acabados
  });
  cerrarHechoConAviso("Hecho", lineas, copia);
}

function responderQueNoSeHizo() {
  if (yaConstaCocinado(preguntaDeHecho.propuesta.cocinado)) {
    responderQueYaConsta();
    return;
  }
  const copia = iniciarCambio();
  marcarSinCocinar(preguntaDeHecho.propuesta.cocinado);
  cerrarHechoConAviso("Apuntado: no se hizo", [], copia);
}
