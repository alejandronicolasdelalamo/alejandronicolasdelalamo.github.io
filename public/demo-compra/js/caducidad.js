"use strict";
/* Caducidades: fechas, "Caduca antes" y chips de fecha */

/* ---------- Modelo (sin DOM) ---------- */
/* Las fechas se guardan como "AAAA-MM-DD" y se comparan siempre a las 00:00 locales */
function fechaDeTexto(texto) {
  const partes = texto.split("-");
  return new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

function textoDeFecha(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return fecha.getFullYear() + "-" + mes + "-" + dia;
}

/* Fecha que cae tantos días después (o antes, si son negativos) de la dada; por defecto, de hoy */
function sumarDias(dias, desde) {
  const fecha = desde ? fechaDeTexto(desde) : new Date(HOY);
  fecha.setDate(fecha.getDate() + dias);
  return textoDeFecha(fecha);
}

/* Se redondea porque un día con cambio de hora no dura 24 horas */
function diasHasta(texto) {
  const hoy = new Date(HOY).setHours(0, 0, 0, 0);
  return Math.round((fechaDeTexto(texto).getTime() - hoy) / MILISEGUNDOS_DIA);
}

function nivelCaducidad(dias) {
  if (dias < 0) { return "caducado"; }
  if (dias <= 1) { return "gastar"; }
  return dias <= DIAS_AVISO_CADUCIDAD ? "pronto" : "lejos";
}

function textoPlazo(caduca) {
  const dias = diasHasta(caduca);
  if (dias < 0) { return "Caducó hace " + -dias + (dias === -1 ? " día" : " días"); }
  if (dias === 0) { return "Gastar hoy"; }
  if (dias === 1) { return "Gastar mañana"; }
  const fecha = fechaDeTexto(caduca);
  if (dias <= DIAS_AVISO_CADUCIDAD) {
    return "Pronto: el " + fecha.toLocaleDateString("es-ES", { weekday: "long" }) + " " + fecha.getDate();
  }
  return "Caduca el " + fecha.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function textoCaducidad(caduca, estimada) {
  return textoPlazo(caduca) + (estimada ? " (aprox.)" : "");
}

/* Versión corta para las etiquetas de las baldas; la completa la lee el lector de pantalla */
function textoPlazoCorto(caduca) {
  const dias = diasHasta(caduca);
  if (dias < 0) { return "Caducado"; }
  if (dias === 0) { return "Hoy"; }
  if (dias === 1) { return "Mañana"; }
  return fechaDeTexto(caduca).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

/* Días que aguanta fresco en la nevera; null si no se sabe o se guarda en otro sitio */
function diasFresco(producto, ubicacion) {
  if (ubicacion !== "nevera") { return null; }
  const nombre = normalizar(producto.nombre);
  let mejor = null;
  let mejorLongitud = 0;
  for (let i = 0; i < DIAS_FRESCO_PRODUCTO.length; i++) {
    const clave = DIAS_FRESCO_PRODUCTO[i][0];
    if (clave.length > mejorLongitud && patronPalabras(clave).test(nombre)) {
      mejor = DIAS_FRESCO_PRODUCTO[i][1];
      mejorLongitud = clave.length;
    }
  }
  return mejor !== null ? mejor : DIAS_FRESCO_SECCION[producto.seccion] || null;
}

function ponerCaducidad(existencia, caduca, estimada) {
  existencia.caduca = caduca;
  existencia.estimada = caduca !== null && estimada;
}

/* Al comprar se estima la fecha; si quedaba género sin caducar con una fecha más próxima, manda esa */
function ponerCaducidadDeCompra(producto, anterior) {
  const existencia = existenciaDe(producto.id);
  const dias = diasFresco(producto, producto.ubicacion);
  const nueva = dias === null ? null : sumarDias(dias);
  const vigente = Boolean(anterior) && diasHasta(anterior.caduca) >= 0;
  if (vigente && (nueva === null || anterior.caduca <= nueva)) {
    ponerCaducidad(existencia, anterior.caduca, anterior.estimada);
  } else {
    ponerCaducidad(existencia, nueva, true);
  }
}

function contieneAlguno(texto, trozos) {
  for (let i = 0; i < trozos.length; i++) {
    if (texto.includes(trozos[i])) { return true; }
  }
  return false;
}

function esCongelable(producto) {
  const normal = normalizar(producto.nombre);
  if (contieneAlguno(normal, YA_PREPARADO)) { return true; }
  for (let i = 0; i < NO_CONGELABLE.length; i++) {
    const coincidencia = patronPalabras(NO_CONGELABLE[i][0]).exec(normal);
    if (coincidencia && coincidencia.index === 0) { return contieneAlguno(normal, NO_CONGELABLE[i][1]); }
  }
  return true;
}

/* "sinfecha" cuando no la tiene */
function nivelDeExistencia(existencia) {
  return existencia.caduca ? nivelCaducidad(diasHasta(existencia.caduca)) : "sinfecha";
}

/*
 * Lo que se puede hacer con un producto según lo cerca que esté de caducar, en el orden de los botones.
 * Lo caducado nunca se congela; sin urgencia solo cabe congelar
 */
function accionesDeCaducidad(producto, nivel) {
  if (nivel === "caducado") { return ["tirar", "gastado", "mas"]; }
  const congelar = producto.ubicacion === "nevera" && esCongelable(producto) ? ["congelar"] : [];
  if (nivel === "gastar" || nivel === "pronto") { return ["gastado"].concat(congelar, "mas"); }
  return congelar;
}

function sePuedeCongelar(existencia) {
  return accionesDeCaducidad(productoPorId(existencia.productoId), nivelDeExistencia(existencia)).includes("congelar");
}

/* Deja el producto sin nada; en lo contado devuelve lo que la lista haya cambiado sola */
function marcarAcabado(existencia) {
  if (cuentaDe(existencia)) { return ponerCantidad(existencia, 0); }
  ponerEstado(existencia, "acabado");
  ponerCaducidad(existencia, null, false);
  return null;
}

/* Tirar deja el producto como acabado y anota el día. Devuelve lo que la lista haya cambiado sola */
function tirarExistencia(existencia) {
  const reposicion = marcarAcabado(existencia);
  existencia.tirado = sumarDias(0);
  return reposicion;
}

/* La fecha estimada depende del sitio y se recalcula; la puesta a mano se conserva */
function moverExistencia(producto, ubicacion) {
  moverEnCasa(producto, ubicacion);
  const existencia = existenciaDe(producto.id);
  if (!existencia || !existencia.caduca || !existencia.estimada) { return; }
  const dias = ubicacion === "congelador" ? DIAS_CONGELADO : diasFresco(producto, ubicacion);
  ponerCaducidad(existencia, dias === null ? null : sumarDias(dias), true);
}

/* Al congelar desde una tarjeta, la fecha cambia aunque se hubiera puesto a mano */
function congelarExistencia(existencia) {
  moverEnCasa(productoPorId(existencia.productoId), "congelador");
  ponerCaducidad(existencia, sumarDias(DIAS_CONGELADO), true);
}

/* La prórroga cuenta desde hoy, o desde la fecha si todavía no ha llegado */
function prorrogar(existencia) {
  const base = diasHasta(existencia.caduca) > 0 ? existencia.caduca : sumarDias(0);
  ponerCaducidad(existencia, sumarDias(DIAS_PRORROGA, base), true);
}

function compararCaducidad(primera, segunda) {
  return primera.caduca.localeCompare(segunda.caduca);
}

/* Todas las existencias con fecha, la que antes caduca primero */
function porCaducidad() {
  const resultado = [];
  for (let i = 0; i < datos.existencias.length; i++) {
    if (datos.existencias[i].caduca) { resultado.push(datos.existencias[i]); }
  }
  return resultado.sort(compararCaducidad);
}

/* Existencias que caducan en pocos días o ya han caducado, la más urgente primero */
function porGastarPrimero() {
  const conFecha = porCaducidad();
  const resultado = [];
  for (let i = 0; i < conFecha.length; i++) {
    if (diasHasta(conFecha[i].caduca) <= DIAS_AVISO_CADUCIDAD) { resultado.push(conFecha[i]); }
  }
  return resultado;
}

function chipDeFecha(caduca) {
  if (caduca === null) { return "sin"; }
  const dias = diasHasta(caduca);
  for (let i = 0; i < CHIPS_CADUCIDAD.length; i++) {
    if (CHIPS_CADUCIDAD[i].dias === dias) { return CHIPS_CADUCIDAD[i].id; }
  }
  return "otra";
}

function fechaDeChip(id) {
  return id === "sin" ? null : sumarDias(buscarPorId(CHIPS_CADUCIDAD, id).dias);
}

/* ---------- Piezas de interfaz ---------- */
function crearPlazo(caduca, estimada) {
  const nivel = nivelCaducidad(diasHasta(caduca));
  if (nivel === "lejos") { return crear("span", "meta", textoCaducidad(caduca, estimada)); }
  return crearEtiqueta("cad-" + nivel, ICONOS_CADUCIDAD[nivel], textoCaducidad(caduca, estimada));
}

function crearPlazoCorto(caduca) {
  const nivel = nivelCaducidad(diasHasta(caduca));
  const icono = ICONOS_CADUCIDAD[nivel === "lejos" ? "pronto" : nivel];
  return crearEtiqueta("cad-" + nivel, icono, textoPlazoCorto(caduca));
}

/* Chips de fecha; el valor de cada botón es el prefijo seguido del chip */
function crearChipsCaducidad(accion, prefijo, activo) {
  const grupo = crear("div", "chips");
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", "Fecha de caducidad");
  for (let i = 0; i < CHIPS_CADUCIDAD.length; i++) {
    const chip = CHIPS_CADUCIDAD[i];
    const boton = crearFicha(accion, prefijo + chip.id, chip.nombre, chip.id === activo);
    boton.prepend(crearIcono(ICONO_MARCA, 18));
    grupo.appendChild(boton);
  }
  return grupo;
}

function crearCampoFecha(id, caduca) {
  const etiqueta = crear("label", "buscador campo-fecha", "Otra fecha");
  const campo = crear("input", "campo");
  campo.type = "date";
  campo.id = id;
  campo.value = caduca || "";
  etiqueta.appendChild(campo);
  return etiqueta;
}

/* ---------- Pintado: Caduca antes ---------- */
function renderizarGastarPrimero() {
  const contenedor = porId("gastar-primero");
  const conFecha = porCaducidad();
  contenedor.replaceChildren();
  contenedor.hidden = conFecha.length === 0;
  if (contenedor.hidden) { return; }
  const tarjetas = crear("div");
  tarjetas.id = "gastar-tarjetas";
  tarjetas.hidden = !ui.gastarAbierto;
  pintarTarjetasGastar(tarjetas, conFecha);
  const titulo = crear("h3");
  titulo.appendChild(crearBarraGastar(porGastarPrimero().length));
  contenedor.append(titulo, tarjetas);
}

/* Una sola línea que despliega las tarjetas; el número son las urgentes */
function crearBarraGastar(urgentes) {
  const boton = crearBoton("barra-gastar", "alternarGastar");
  boton.dataset.foco = "alternarGastar";
  boton.setAttribute("aria-expanded", String(ui.gastarAbierto));
  boton.setAttribute("aria-controls", "gastar-tarjetas");
  boton.append(crearIcono(ICONOS_CADUCIDAD.gastar, 22), crear("span", "barra-gastar-texto", "Caduca antes"));
  if (urgentes) {
    boton.appendChild(crear("span", "barra-gastar-total", String(urgentes)));
    boton.setAttribute("aria-label", "Caduca antes. " + urgentes + (urgentes === 1 ? " urgente" : " urgentes"));
  }
  boton.appendChild(crearIcono(ICONO_DESPLEGAR, 22, "flecha"));
  return boton;
}

function pintarTarjetasGastar(contenedor, existencias) {
  const visibles = ui.verTodasGastar ? existencias.length : Math.min(existencias.length, MAXIMO_TARJETAS);
  for (let i = 0; i < visibles; i++) {
    contenedor.appendChild(crearTarjetaGastar(existencias[i]));
  }
  if (existencias.length > MAXIMO_TARJETAS) {
    const texto = ui.verTodasGastar ? "Ver menos" : "Ver todas";
    const boton = crearBoton("boton boton-borde boton-ancho", "alternarTodasGastar", undefined, texto);
    boton.dataset.foco = "alternarTodasGastar";
    boton.setAttribute("aria-expanded", String(ui.verTodasGastar));
    contenedor.appendChild(boton);
  }
}

function crearBotonTarjeta(accion, producto, texto) {
  const boton = crearBoton("boton boton-borde", accion, producto.id, texto);
  boton.setAttribute("aria-label", texto + ": " + producto.nombre);
  return boton;
}

const TEXTOS_DE_CADUCIDAD = { tirar: "Tirar", gastado: "Gastado", congelar: "Congelar" };

function crearBotonDeCaducidad(accion, producto, abierta) {
  if (accion !== "mas") { return crearBotonTarjeta(accion, producto, TEXTOS_DE_CADUCIDAD[accion]); }
  const mas = crearBotonTarjeta("alternarMas", producto, abierta ? "Menos" : "Más");
  mas.setAttribute("aria-expanded", String(abierta));
  return mas;
}

function crearTarjetaGastar(existencia) {
  const producto = productoPorId(existencia.productoId);
  const nivel = nivelDeExistencia(existencia);
  const tarjeta = crear("article", "tarjeta-gastar borde-" + nivel);
  const abierta = ui.tarjetaAbierta === producto.id;
  const acciones = crear("div", "tarjeta-acciones");
  const posibles = accionesDeCaducidad(producto, nivel);
  for (let i = 0; i < posibles.length; i++) {
    acciones.appendChild(crearBotonDeCaducidad(posibles[i], producto, abierta));
  }
  tarjeta.append(crear("strong", "nombre", producto.nombre), crearPlazo(existencia.caduca, existencia.estimada), acciones);
  if (abierta) { tarjeta.appendChild(crearAccionesExtra(producto, existencia)); }
  return tarjeta;
}

function crearAccionesExtra(producto, existencia) {
  const zona = crear("div");
  const acciones = crear("div", "tarjeta-acciones");
  const cambiar = crearBotonTarjeta("alternarFechaTarjeta", producto, "Cambiar fecha");
  cambiar.setAttribute("aria-expanded", String(ui.fechaAbierta));
  acciones.append(
    crearBotonTarjeta("aunEstaBien", producto, "Aún está bien"), cambiar,
    crearBotonTarjeta("yaNoEsta", producto, "Ya no está")
  );
  zona.appendChild(acciones);
  if (!ui.fechaAbierta) { return zona; }
  const activo = ui.otraFecha ? "otra" : chipDeFecha(existencia.caduca);
  zona.appendChild(crearChipsCaducidad("elegirCaducidad", producto.id + ":", activo));
  if (activo === "otra") {
    zona.append(
      crearCampoFecha("tarjeta-fecha", existencia.caduca),
      crearBotonTarjeta("ponerOtraFecha", producto, "Poner fecha")
    );
  }
  return zona;
}

/* ---------- Acciones de las tarjetas ---------- */
function alternarGastar() {
  ui.gastarAbierto = !ui.gastarAbierto;
  renderizar();
}

function alternarTodasGastar() {
  ui.verTodasGastar = !ui.verTodasGastar;
  renderizar();
}

function alternarMas(valor) {
  ui.tarjetaAbierta = ui.tarjetaAbierta === valor ? null : valor;
  ui.fechaAbierta = false;
  ui.otraFecha = false;
  renderizar();
}

function alternarFechaTarjeta() {
  ui.fechaAbierta = !ui.fechaAbierta;
  ui.otraFecha = false;
  renderizar();
}

/* Aplica un cambio sobre una existencia y cierra las opciones de la tarjeta: { copia, reposicion } */
function aplicarEnExistencia(valor, cambio) {
  const copia = iniciarCambio();
  const reposicion = cambio(existenciaDe(valor));
  ui.tarjetaAbierta = null;
  ui.fechaAbierta = false;
  ui.otraFecha = false;
  terminarCambio();
  return { copia: copia, reposicion: reposicion };
}

/* El aviso siempre ofrece Deshacer. Con "ofrecerApuntar", también apuntar lo que no esté ya en la lista */
function avisarDeExistencia(valor, hecho, titulo, lineas, ofrecerApuntar) {
  if (hecho.reposicion) { lineas.push(textoReposicion(hecho.reposicion)); }
  const extras = [];
  if (ofrecerApuntar && !pendienteDeProducto(valor)) {
    extras.push(crearBoton("boton boton-borde boton-ancho", "apuntarGastado", valor, "Apuntar en la lista"));
  }
  mostrarAviso(titulo, lineas, hecho.copia, extras);
}

function cambiarExistencia(valor, cambio, titulo, ofrecerApuntar) {
  const hecho = aplicarEnExistencia(valor, cambio);
  avisarDeExistencia(valor, hecho, titulo, [productoPorId(valor).nombre], ofrecerApuntar);
}

/*
 * A diferencia del botón "Se acabó", en lo que no se cuenta "Gastado" no apunta el producto:
 * gastar algo que iba a caducar no implica querer reponerlo, así que se ofrece en el aviso.
 */
function gastado(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  cambiarExistencia(valor, marcarAcabado, "Gastado", true);
}

/* "Tirados: Yogures (2)": con varias unidades se tiran todas */
function textoDeTirado(producto, existencia) {
  const cuantos = producto.cuenta && existencia.cantidad > 1 ? " (" + formatearNumero(existencia.cantidad) + ")" : "";
  return "Tirados: " + producto.nombre + cuantos;
}

/* No es un gasto ni apunta nada por su cuenta, salvo la reposición de siempre */
function tirar(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  const titulo = textoDeTirado(productoPorId(valor), existenciaDe(valor));
  avisarDeExistencia(valor, aplicarEnExistencia(valor, tirarExistencia), titulo, [], true);
}

function apuntarGastado(valor) {
  anadirVarios("Apuntado en la lista", [pedidoDe(productoPorId(valor))]);
}

/* La pantalla puede ser vieja: lo que ya no se puede congelar se deja como está */
function congelar(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  if (!sePuedeCongelar(existenciaDe(valor))) {
    renderizar();
    return;
  }
  cambiarExistencia(valor, congelarExistencia, "Guardado en el congelador");
}

function aunEstaBien(valor) {
  cambiarExistencia(valor, prorrogar, "Fecha ampliada");
}

function yaNoEsta(valor) {
  cambiarExistencia(valor, marcarAcabado, "Marcado como «Se acabó»");
}

function fijarFechaManual(valor, caduca) {
  function aplicar(existencia) {
    ponerCaducidad(existencia, caduca, false);
  }
  cambiarExistencia(valor, aplicar, "Fecha cambiada");
}

function elegirCaducidad(valor) {
  const partes = valor.split(":");
  if (partes[1] === "otra") {
    ui.otraFecha = true;
    renderizar();
    return;
  }
  fijarFechaManual(partes[0], fechaDeChip(partes[1]));
}

function ponerOtraFecha(valor) {
  const escrita = porId("tarjeta-fecha").value;
  if (escrita) { fijarFechaManual(valor, escrita); }
}

/* ---------- Caducidad dentro de la ficha (borrador hasta Guardar) ---------- */
function pintarCaducidadHoja() {
  const borrador = ui.hoja;
  porId("hoja-zona-caducidad").hidden = !borrador.enCasa || !porId("hoja-seguir").checked;
  const activo = borrador.otraFecha ? "otra" : chipDeFecha(borrador.caduca);
  pintarTextoCaducidadHoja();
  porId("hoja-chips").replaceChildren(crearChipsCaducidad("elegirCaducidadHoja", "", activo));
  if (activo === "otra") { porId("hoja-chips").appendChild(crearCampoFecha("hoja-fecha", borrador.caduca)); }
  pintarUbicacionesHoja();
}

/* A lo caducado no se le ofrece el congelador, salvo que ya esté en él */
function ubicacionesDeHoja() {
  const borrador = ui.hoja;
  const caducado = borrador.enCasa && Boolean(borrador.caduca) && diasHasta(borrador.caduca) < 0;
  const posibles = [];
  for (let i = 0; i < UBICACIONES.length; i++) {
    const id = UBICACIONES[i].id;
    if (!caducado || id !== "congelador" || borrador.ubicacionInicial === id) { posibles.push(UBICACIONES[i]); }
  }
  return posibles;
}

/* Se conserva lo elegido mientras siga siendo posible */
function pintarUbicacionesHoja() {
  const selector = porId("hoja-ubicacion");
  const posibles = ubicacionesDeHoja();
  const elegida = posicionPor(posibles, "id", selector.value) >= 0 ? selector.value : ui.hoja.ubicacionInicial;
  crearOpciones(selector, posibles, elegida);
}

function pintarTextoCaducidadHoja() {
  const borrador = ui.hoja;
  porId("hoja-caducidad-texto").textContent = borrador.caduca ? textoCaducidad(borrador.caduca, borrador.estimada) : "Sin fecha";
}

function ponerCaducidadBorrador(caduca) {
  ui.hoja.caduca = caduca;
  ui.hoja.estimada = false;
  ui.hoja.caducidadCambiada = true;
}

function elegirCaducidadHoja(chip) {
  ui.hoja.otraFecha = chip === "otra";
  if (!ui.hoja.otraFecha) { ponerCaducidadBorrador(fechaDeChip(chip)); }
  pintarCaducidadHoja();
  porId("hoja-chips").querySelector('[data-valor="' + chip + '"]').focus();
}

/* No repinta el campo para no interrumpir mientras se escribe la fecha */
function alCambiarFechaHoja(evento) {
  if (evento.target.id !== "hoja-fecha" || !evento.target.value) { return; }
  ui.hoja.otraFecha = true;
  ponerCaducidadBorrador(evento.target.value);
  pintarTextoCaducidadHoja();
  pintarUbicacionesHoja();
}
