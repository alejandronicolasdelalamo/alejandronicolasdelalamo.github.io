"use strict";
/* Salidas ("Voy yo") y encargos */

const HORAS_PARA_DAR_POR_ABANDONADA = 3;
const HORAS_PARA_CERRAR_SOLA = 12;

/* ---------- Modelo (sin DOM) ---------- */
/* Sin una hora de inicio legible no se da por vieja */
function llevaMasDe(salida, horas) {
  return HOY.getTime() - new Date(salida.inicio).getTime() > horas * 3600000;
}

/* El mismo orden en todos los móviles: la más antigua y, si empatan, la de id menor */
function esAnterior(salida, otra) {
  const diferencia = new Date(salida.inicio).getTime() - new Date(otra.inicio).getTime();
  return diferencia === 0 || Number.isNaN(diferencia) ? salida.id < otra.id : diferencia < 0;
}

/* Si dos móviles sin cobertura han apuntado una a la misma tienda, manda la más antigua */
function salidaDe(tienda) {
  let elegida = null;
  for (let i = 0; i < datos.salidas.length; i++) {
    const salida = datos.salidas[i];
    if (salida.tienda === tienda && (!elegida || esAnterior(salida, elegida))) { elegida = salida; }
  }
  return elegida;
}

/* La propia se cierra cuando se quiera; la de otra persona, cuando parece olvidada */
function puedeTerminar(salida) {
  return salida.quien === ui.usuario || llevaMasDe(salida, HORAS_PARA_DAR_POR_ABANDONADA);
}

/* Salida a esa tienda a la que el usuario actual puede pedir encargos (va otra persona) */
function salidaParaEncargo(tienda) {
  const salida = salidaDe(tienda);
  return salida && salida.quien !== ui.usuario ? salida : null;
}

function marcarSinEnviar(elemento) {
  if (ui.sinCobertura) { elemento.sinEnviar = true; }
}

function quitarMarcasSinEnviar() {
  const listas = [datos.salidas, datos.pendientes];
  for (let i = 0; i < listas.length; i++) {
    for (let j = 0; j < listas[i].length; j++) {
      delete listas[i][j].sinEnviar;
    }
  }
}

/* Solo puede haber una salida activa por tienda; devuelve null si ya la hay */
function iniciarSalida(tienda) {
  if (salidaDe(tienda)) { return null; }
  const salida = {
    id: nuevoId(), tienda: tienda, quien: ui.usuario, inicio: new Date(HOY).toISOString(), respuestas: {}, vistos: []
  };
  marcarSinEnviar(salida);
  datos.salidas.push(salida);
  return salida;
}

function encargosDe(salida) {
  return filtrarPor(datos.pendientes, "salidaId", salida.id);
}

/* El id de una línea puede volver a usarse: como encargo nuevo no se ha visto */
function olvidarVisto(salida, pendienteId) {
  const posicion = salida.vistos.indexOf(pendienteId);
  if (posicion >= 0) { salida.vistos.splice(posicion, 1); }
}

/*
 * Un pendiente que ya era encargo conserva a quien lo pidió primero.
 * Si ya estaba en la lista, se guarda su autor para devolvérselo al dejar de ser encargo.
 */
function marcarEncargo(pendiente, salida, yaEstaba) {
  if (pendiente.salidaId !== salida.id) {
    if (yaEstaba) { pendiente.autorPrevio = pendiente.autor; }
    olvidarVisto(salida, pendiente.id);
    delete pendiente.origen;
    pendiente.salidaId = salida.id;
    pendiente.autor = ui.usuario;
  }
  marcarSinEnviar(pendiente);
}

function dejarDeSerEncargo(pendiente) {
  if (pendiente.autorPrevio) {
    pendiente.autor = pendiente.autorPrevio;
    delete pendiente.autorPrevio;
  }
  delete pendiente.salidaId;
  delete pendiente.sinEnviar;
}

/* Los encargos que queden siguen en la lista como pendientes normales; devuelve cómo estaban como encargo */
function cerrarSalida(salida) {
  const encargos = encargosDe(salida);
  const restantes = [];
  for (let i = 0; i < encargos.length; i++) {
    restantes.push(Object.assign({}, encargos[i]));
    dejarDeSerEncargo(encargos[i]);
  }
  quitarPorId(datos.salidas, salida.id);
  return restantes;
}

/* Lo pedido en la salida sobrante pasa a la que queda; quien va en ella no se encarga nada a sí mismo */
function fundirSalida(sobrante, queda) {
  const encargos = encargosDe(sobrante);
  for (let i = 0; i < encargos.length; i++) {
    if (encargos[i].autor === queda.quien) {
      dejarDeSerEncargo(encargos[i]);
    } else {
      encargos[i].salidaId = queda.id;
    }
  }
  queda.respuestas = Object.assign({}, sobrante.respuestas, queda.respuestas);
  delete queda.respuestas[queda.quien];
  quitarPorId(datos.salidas, sobrante.id);
}

/* Devuelve las que quedan en lugar de una de este usuario que sobraba */
function fundirDuplicadas() {
  const sustituyen = [];
  const copia = datos.salidas.slice();
  for (let i = 0; i < copia.length; i++) {
    const queda = salidaDe(copia[i].tienda);
    if (queda === copia[i]) { continue; }
    if (copia[i].quien === ui.usuario && queda.quien !== ui.usuario) { sustituyen.push(queda); }
    fundirSalida(copia[i], queda);
  }
  return sustituyen;
}

function cerrarCaducadas() {
  const copia = datos.salidas.slice();
  for (let i = 0; i < copia.length; i++) {
    if (llevaMasDe(copia[i], HORAS_PARA_CERRAR_SOLA)) { cerrarSalida(copia[i]); }
  }
}

/*
 * Funde las duplicadas y cierra las olvidadas. Todos los móviles llegan al mismo resultado, así que no
 * importa que lo hagan varios. No entra en el historial ni en el Deshacer que haya abierto
 */
function ponerSalidasAlDia() {
  actualizarHoy();
  confirmarCambios();
  const abierto = ui.cambioAbierto;
  ui.cambioAbierto = null;
  const sustituyen = fundirDuplicadas();
  cerrarCaducadas();
  const hayCambios = confirmarCambios(null) !== null;
  ui.cambioAbierto = abierto;
  if (!hayCambios) { return; }
  alRecibirCambios();
  if (sustituyen.length > 0) { mostrarAviso(textoYaVa(sustituyen[0]), ["Queda su salida."], null); }
}

function textoYaVa(salida) {
  return salida.quien === ui.usuario ? "Ya vas tú a " + salida.tienda : nombreDe(salida.quien) + " ya va a " + salida.tienda;
}

function sinResponder(usuario) {
  const resultado = [];
  for (let i = 0; i < datos.salidas.length; i++) {
    const salida = datos.salidas[i];
    if (salida.quien !== usuario && !salida.respuestas[usuario]) { resultado.push(salida); }
  }
  return resultado;
}

function textoRespuesta(salida, usuario) {
  const total = filtrarPor(encargosDe(salida), "autor", usuario).length;
  if (total > 0) { return total + (total === 1 ? " encargo" : " encargos"); }
  if (salida.respuestas[usuario] === "nada") { return "nada"; }
  /* Pidió algo que se ha sumado al encargo de otra persona o que ya no está */
  return salida.respuestas[usuario] === "encargos" ? "ha pedido" : "sin responder";
}

function otrosUsuarios(quien) {
  const ids = usuariosActivos();
  const otros = [];
  for (let i = 0; i < ids.length; i++) {
    if (ids[i] !== quien) { otros.push(ids[i]); }
  }
  return otros;
}

function resumenRespuestas(salida) {
  const otros = otrosUsuarios(salida.quien);
  const partes = [];
  for (let i = 0; i < otros.length; i++) {
    partes.push(nombreDe(otros[i]) + ": " + textoRespuesta(salida, otros[i]));
  }
  return partes.join(" · ");
}

function textoEncargosNuevos(salida) {
  const encargos = encargosDe(salida);
  let nuevos = 0;
  for (let i = 0; i < encargos.length; i++) {
    if (!salida.vistos.includes(encargos[i].id)) { nuevos++; }
  }
  if (nuevos > 0) { return nuevos + (nuevos === 1 ? " nuevo" : " nuevos"); }
  return encargos.length === 0 ? "ninguno" : String(encargos.length);
}

function idsDe(lista) {
  const ids = [];
  for (let i = 0; i < lista.length; i++) {
    ids.push(lista[i].id);
  }
  return ids;
}

/* Se llama al dejar de mirar la lista: lo que había a la vista deja de ser nuevo */
function marcarEncargosVistos() {
  for (let i = 0; i < datos.salidas.length; i++) {
    const salida = datos.salidas[i];
    if (salida.quien === ui.usuario && (ui.filtro === TODOS || ui.filtro === salida.tienda)) {
      salida.vistos = idsDe(encargosDe(salida));
    }
  }
  confirmarCambios();
}

/* "Mamá, Hijo e Hija" */
function textoDestinatarios(quien) {
  return enumerarNombres(nombresVisibles(otrosUsuarios(quien))) || "nadie más";
}

/* Lo que en Casa queda poco o se ha acabado y no está apuntado */
function productosQueFaltan() {
  const resultado = [];
  for (let i = 0; i < datos.existencias.length; i++) {
    const existencia = datos.existencias[i];
    if (estadoDe(existencia) !== "hay" && !pendienteDeProducto(existencia.productoId)) {
      resultado.push(productoPorId(existencia.productoId));
    }
  }
  return resultado.sort(compararNombre);
}

/* ---------- Acciones ---------- */
function tituloDeSalida() {
  if (estaSincronizado()) { return "Los demás lo verán en su móvil"; }
  if (!esDemo()) { return "Salida apuntada"; }
  return ui.sinCobertura ? "Los demás lo verán al recuperar cobertura" :
    "Avisado a " + textoDestinatarios(ui.usuario) + " (simulado)";
}

function voyYo(tienda) {
  ponerSalidasAlDia();
  const copia = iniciarCambio();
  if (!iniciarSalida(tienda)) {
    /* Alguien se ha apuntado mientras se miraba la lista */
    renderizar();
    mostrarAviso(textoYaVa(salidaDe(tienda)), [], null);
    return;
  }
  terminarCambio();
  mostrarAviso(tituloDeSalida(), [], copia);
}

/* "Cancelar" solo lo tiene quien va; terminarla, también los demás si parece olvidada */
function acabarSalida(tienda, titulo) {
  const salida = salidaDe(tienda);
  if (!salida || !puedeTerminar(salida)) { return; }
  const copia = iniciarCambio();
  const restantes = cerrarSalida(salida);
  terminarCambio();
  mostrarAviso(restantes.length > 0 ? "Los encargos siguen en la lista" : titulo, [], copia);
}

function cancelarSalida(tienda) {
  acabarSalida(tienda, "Salida cancelada");
}

function terminarSalida(tienda) {
  acabarSalida(tienda, "Salida terminada");
}

function noNecesitoNada(tienda) {
  const salida = salidaParaEncargo(tienda);
  if (!salida) { return; }
  ocultarAviso();
  salida.respuestas[ui.usuario] = "nada";
  terminarCambio();
}

/* ---------- Hoja de encargo ---------- */
function abrirEncargo(tienda) {
  const salida = salidaParaEncargo(tienda);
  if (!salida) { return; }
  ocultarAviso();
  ui.encargoTienda = tienda;
  porId("encargo-titulo").textContent = "Encargo para " + nombreDe(salida.quien) + " · " + tienda;
  porId("encargo-texto").value = "";
  marcarError(porId("encargo-texto"), "encargo-error", false);
  pintarChipsEncargo();
  porId("encargo").showModal();
}

function pintarChipsEncargo() {
  const productos = productosQueFaltan();
  const contenedor = porId("encargo-chips");
  contenedor.replaceChildren();
  for (let i = 0; i < productos.length; i++) {
    contenedor.appendChild(crearBoton("ficha", "rellenarEncargo", productos[i].nombre, productos[i].nombre));
  }
  porId("encargo-zona-chips").hidden = productos.length === 0;
}

/* Atajo: añade el nombre al campo sin repetirlo */
function rellenarEncargo(nombre) {
  const campo = porId("encargo-texto");
  const actual = campo.value.trim();
  if (!actual) {
    campo.value = nombre;
  } else if (!actual.split(", ").includes(nombre)) {
    campo.value = actual + ", " + nombre;
  }
}

function enviarEncargo(evento) {
  evento.preventDefault();
  const frase = porId("encargo-texto").value.trim();
  marcarError(porId("encargo-texto"), "encargo-error", !frase);
  if (!frase) {
    porId("encargo-texto").focus();
    return;
  }
  cerrarHoja("encargo");
  ejecutarFrase(frase, ui.encargoTienda);
}

/* ---------- Pintado ---------- */
function textoDePregunta(salida) {
  return nombreDe(salida.quien) + " va a " + salida.tienda + ". ¿Necesitas algo?";
}

function crearPregunta(salida) {
  const tarjeta = crearTarjeta("pregunta");
  const botones = crear("div", "par");
  botones.append(
    crearBoton("boton boton-primario", "abrirEncargo", salida.tienda, "Añadir encargo"),
    crearBoton("boton boton-borde", "noNecesitoNada", salida.tienda, "No necesito nada")
  );
  tarjeta.append(crear("p", "", textoDePregunta(salida)), botones);
  return tarjeta;
}

function renderizarPreguntas() {
  const salidas = sinResponder(ui.usuario);
  const contenedor = porId("preguntas");
  contenedor.replaceChildren();
  for (let i = 0; i < salidas.length; i++) {
    contenedor.appendChild(crearPregunta(salidas[i]));
  }
}

function textoQuienVa(salida) {
  return salida.quien === ui.usuario ? "Vas tú" : "Va " + nombreDe(salida.quien);
}

function textoSalida(salida) {
  if (salida.quien !== ui.usuario) { return nombreDe(salida.quien) + " va a " + salida.tienda; }
  return "Vas tú a " + salida.tienda + " · Encargos: " + textoEncargosNuevos(salida);
}

/* Una salida activa se ve aunque su tienda no tenga nada pendiente */
function tieneSalidaVisible(tienda) {
  return salidaDe(tienda) !== null && (ui.filtro === TODOS || ui.filtro === tienda);
}

/* Resumen de una línea en la pantalla principal; al tocarlo se abre el menú con todo lo demás */
function crearAvisoSalida(salida) {
  const aviso = crearBoton("boton aviso-salida", "abrirMenuCompra");
  aviso.dataset.foco = "salida-" + salida.tienda;
  aviso.setAttribute("aria-haspopup", "dialog");
  aviso.appendChild(crear("span", "", textoSalida(salida)));
  if (salida.sinEnviar) { aviso.appendChild(crearEtiquetaSinEnviar()); }
  return aviso;
}

/* Las que aún tienen su pregunta a la vista no se repiten */
function renderizarSalidasActivas() {
  const preguntadas = sinResponder(ui.usuario);
  const contenedor = porId("salidas-activas");
  contenedor.replaceChildren();
  for (let i = 0; i < datos.salidas.length; i++) {
    const salida = datos.salidas[i];
    if (tieneSalidaVisible(salida.tienda) && !preguntadas.includes(salida)) {
      contenedor.appendChild(crearAvisoSalida(salida));
    }
  }
}

/* El supermercado filtrado o, con todos, los que tienen algo pendiente o a alguien yendo */
function tiendasParaVoyYo() {
  if (ui.filtro !== TODOS) { return [ui.filtro]; }
  const tiendas = [];
  for (let i = 0; i < datos.tiendas.length; i++) {
    const nombre = datos.tiendas[i].nombre;
    if (pendientesDeTienda(nombre).length > 0 || tieneSalidaVisible(nombre)) { tiendas.push(nombre); }
  }
  return tiendas;
}

/* Las salidas en marcha se ven siempre; con "Todos", los súper libres van en un desplegable */
function renderizarVoyYo() {
  const tiendas = tiendasParaVoyYo();
  const contenedor = porId("menu-voy");
  const anterior = contenedor.querySelector("details");
  const desplegable = crear("details", "voy-desplegable");
  desplegable.open = anterior !== null && anterior.open;
  const resumen = crear("summary", "fila-accion");
  resumen.append(crearIconoDeFila(ICONO_CARRO), "Voy yo a la compra", crearIcono(ICONO_FLECHA, 22, "flecha al-final"));
  desplegable.appendChild(resumen);
  contenedor.replaceChildren();
  let libres = 0;
  for (let i = 0; i < tiendas.length; i++) {
    if (ui.filtro === TODOS && !salidaDe(tiendas[i])) {
      desplegable.appendChild(crearZonaSalida(tiendas[i]));
      libres++;
    } else {
      contenedor.appendChild(crearZonaSalida(tiendas[i]));
    }
  }
  if (libres > 0) { contenedor.appendChild(desplegable); }
}

function crearIconoDeFila(trazo) {
  const icono = crear("span", "fila-accion-icono");
  icono.appendChild(crearIcono(trazo, 22));
  return icono;
}

function crearFilaVoyYo(tienda) {
  const boton = crearBoton("fila-accion", "voyYo", tienda);
  boton.append(crearIconoDeFila(ICONO_CARRO), "Voy yo a " + tienda);
  return boton;
}

/* Según quién vaya: la fila para apuntarse, mi salida o la de otra persona */
function crearZonaSalida(tienda) {
  const salida = salidaDe(tienda);
  if (!salida) { return crearFilaVoyYo(tienda); }
  return salida.quien === ui.usuario ? crearSalidaPropia(salida) : crearSalidaAjena(salida);
}

function crearSalidaPropia(salida) {
  const panel = crear("div", "salida-activa");
  panel.append(
    crear("p", "", textoSalida(salida)),
    crear("p", "salida-respuestas", resumenRespuestas(salida))
  );
  if (salida.sinEnviar) {
    panel.append(crearEtiquetaSinEnviar(), crear("p", "", "Los demás lo verán al recuperar cobertura"));
  }
  const botones = crear("div", "par");
  const cancelar = crearBoton("boton boton-borde", "cancelarSalida", salida.tienda, "Cancelar");
  cancelar.setAttribute("aria-label", "Cancelar la salida a " + salida.tienda);
  botones.append(cancelar, crearBoton("boton boton-borde", "terminarSalida", salida.tienda, "Ya he terminado"));
  panel.appendChild(botones);
  return panel;
}

/* Quien ya ha contestado conserva un acceso para pedir algo más */
function crearSalidaAjena(salida) {
  const panel = crear("div", "salida-activa");
  panel.appendChild(crear("p", "", textoSalida(salida)));
  if (salida.sinEnviar) { panel.appendChild(crearEtiquetaSinEnviar()); }
  if (salida.respuestas[ui.usuario]) {
    panel.appendChild(crearBoton("enlace", "abrirEncargo", salida.tienda, "Añadir algo igualmente"));
  }
  if (puedeTerminar(salida)) {
    const terminar = crearBoton("boton boton-borde boton-ancho", "terminarSalida", salida.tienda, "Dar por terminada");
    terminar.setAttribute("aria-label", "Dar por terminada la salida de " + nombreDe(salida.quien) + " a " + salida.tienda);
    panel.appendChild(terminar);
  }
  return panel;
}

function crearEtiquetaSinEnviar() {
  return crearEtiqueta("etiqueta-sin-enviar", ICONO_SIN_ENVIAR, "Sin enviar");
}

/* Punto en Lista si hay una pregunta sin contestar e insignia en Casa con lo que corre prisa */
function renderizarInsignias() {
  porId("punto-lista").hidden = ui.pestana === "lista" || sinResponder(ui.usuario).length === 0;
  const urgentes = porGastarPrimero().length;
  porId("insignia-casa").hidden = urgentes === 0;
  porId("insignia-casa-numero").textContent = String(urgentes);
}

function notificarPreguntas() {
  const salidas = sinResponder(ui.usuario);
  if (salidas.length === 0) { return; }
  const lineas = [];
  for (let i = 0; i < salidas.length; i++) {
    lineas.push(textoDePregunta(salidas[i]));
  }
  mostrarAviso("Notificación simulada:", lineas, null);
}
