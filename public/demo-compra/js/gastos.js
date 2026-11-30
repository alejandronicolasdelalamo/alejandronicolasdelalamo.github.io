"use strict";
/* Pestaña Gastos */

/* ---------- Gastos ---------- */
function estimarCompra(compra) {
  let suma = 0;
  for (let i = 0; i < compra.lineas.length; i++) {
    suma += precioLinea(compra.lineas[i], compra.tienda) || 0;
  }
  return suma;
}

/* El ticket manda; si no lo hay se usa la estimación */
function importeCompra(compra) {
  return compra.ticket === null ? estimarCompra(compra) : compra.ticket;
}

/* Lo que no sale de un tique se marca como estimado */
function textoImporte(compra) {
  if (compra.ticket !== null) { return formatearPrecio(compra.ticket); }
  const estimacion = estimarCompra(compra);
  return estimacion === 0 ? "sin precio" : textoDeImporteTotal(estimacion, true) + " estimado";
}

function textoDeImporteTotal(importe, estimado) {
  return (estimado ? "≈ " : "") + formatearPrecio(importe);
}

function comprasDelMes(anio, mes) {
  const resultado = [];
  for (let i = 0; i < datos.compras.length; i++) {
    const fecha = new Date(datos.compras[i].fecha);
    if (fecha.getFullYear() === anio && fecha.getMonth() === mes) { resultado.push(datos.compras[i]); }
  }
  return resultado;
}

function sumarImportes(compras) {
  let suma = 0;
  for (let i = 0; i < compras.length; i++) {
    suma += importeCompra(compras[i]);
  }
  return suma;
}

/* Gráfico de barras: el texto lleva el dato y la barra es solo decorativa */
function crearBarraDeFondo(parte) {
  const valor = crear("span", "barra-valor");
  valor.style.width = Math.min(100, 100 * parte) + "%";
  const fondo = crear("div", "barra-fondo");
  fondo.setAttribute("aria-hidden", "true");
  fondo.appendChild(valor);
  return fondo;
}

function crearGrafico(barras, maximo) {
  const lista = crear("ul", "barras");
  for (let i = 0; i < barras.length; i++) {
    const textos = crear("div", "barra-datos");
    const nombre = barras[i].tienda ? crearMarcaTienda(barras[i].tienda, true) : crear("span", "", barras[i].nombre);
    textos.append(nombre, crear("span", "barra-importe", barras[i].texto));
    if (barras[i].detalle) { textos.appendChild(crear("span", "solo-lectores", ", " + barras[i].detalle)); }
    const fila = crear("li");
    fila.append(textos, crearBarraDeFondo(maximo > 0 ? barras[i].valor / maximo : 0));
    lista.appendChild(fila);
  }
  return lista;
}

function contarEstimadas(compras) {
  let estimadas = 0;
  for (let i = 0; i < compras.length; i++) {
    if (compras[i].ticket === null) { estimadas++; }
  }
  return estimadas;
}

/* ---------- Comparación con el mes anterior: solo el mismo tramo de días ---------- */
function comprasHastaElDia(anio, mes, ultimoDia) {
  const delMes = comprasDelMes(anio, mes);
  const resultado = [];
  for (let i = 0; i < delMes.length; i++) {
    if (new Date(delMes[i].fecha).getDate() <= ultimoDia) { resultado.push(delMes[i]); }
  }
  return resultado;
}

/* Sin compras, o con alguna sin tique ni precios conocidos, no se sabe cuánto se gastó */
function seConocenLosImportes(compras) {
  for (let i = 0; i < compras.length; i++) {
    if (compras[i].ticket === null && estimarCompra(compras[i]) === 0) { return false; }
  }
  return compras.length > 0;
}

/* Del día 1 a hoy frente a los mismos días del mes anterior; null si no hay datos para compararlo */
function compararConMesAnterior() {
  const inicio = new Date(HOY.getFullYear(), HOY.getMonth() - 1, 1);
  const diasDeAquel = new Date(HOY.getFullYear(), HOY.getMonth(), 0).getDate();
  const dia = Math.min(HOY.getDate(), diasDeAquel);
  const antes = comprasHastaElDia(inicio.getFullYear(), inicio.getMonth(), dia);
  const ahora = comprasHastaElDia(HOY.getFullYear(), HOY.getMonth(), HOY.getDate());
  if (!seConocenLosImportes(antes) || !seConocenLosImportes(ahora)) { return null; }
  return {
    anio: inicio.getFullYear(), mes: inicio.getMonth(), dia: dia,
    antes: sumarImportes(antes), ahora: sumarImportes(ahora),
    estimado: contarEstimadas(antes) + contarEstimadas(ahora) > 0
  };
}

function textoComparacion(comparacion) {
  const mes = nombreMes(comparacion.anio, comparacion.mes).toLowerCase();
  const tramo = comparacion.dia === 1 ? "el 1 de " + mes : "del 1 al " + comparacion.dia + " de " + mes;
  const diferencia = Math.round(100 * (comparacion.ahora - comparacion.antes)) / 100;
  if (diferencia === 0) { return (comparacion.estimado ? "≈ Lo mismo que " : "Lo mismo que ") + tramo; }
  const sentido = diferencia < 0 ? " menos que " : " más que ";
  return textoDeImporteTotal(Math.abs(diferencia), comparacion.estimado) + sentido + tramo;
}

function textoDeTramo(anio, mes, dia) {
  return nombreMes(anio, mes) + (dia === 1 ? ", día 1" : ", 1 al " + dia);
}

function crearBarrasDeComparacion(comparacion) {
  const barras = [
    { nombre: textoDeTramo(comparacion.anio, comparacion.mes, comparacion.dia), valor: comparacion.antes },
    { nombre: textoDeTramo(HOY.getFullYear(), HOY.getMonth(), HOY.getDate()), valor: comparacion.ahora }
  ];
  for (let i = 0; i < barras.length; i++) {
    barras[i].texto = textoDeImporteTotal(barras[i].valor, comparacion.estimado);
  }
  const grafico = crearGrafico(barras, Math.max(comparacion.antes, comparacion.ahora));
  grafico.classList.add("barras-comparacion");
  return grafico;
}

function textoDeEstimadas(estimadas) {
  if (estimadas === 0) { return "Todo según tiques."; }
  const motivo = esDemo() ? " (sin tique, precios de ejemplo)." : " (sin tique).";
  return "≈ Incluye " + estimadas + (estimadas === 1 ? " compra estimada" : " compras estimadas") + motivo;
}

function crearCifraDelMes(compras) {
  const total = sumarImportes(compras);
  if (compras.length === 0) { return crear("p", "gasto-mes sin-cifra", "Sin compras todavía"); }
  if (total === 0) { return crear("p", "gasto-mes sin-cifra", "Sin precio"); }
  return crear("p", "gasto-mes", textoDeImporteTotal(total, contarEstimadas(compras) > 0));
}

function textoBajoLaCifra(compras) {
  if (compras.length === 0) { return "Salen solas al marcar «Ya está comprado» o al apuntar un tique."; }
  if (sumarImportes(compras) === 0) { return "Pon el importe de cada compra en la lista de abajo."; }
  return textoDeEstimadas(contarEstimadas(compras));
}

function crearResumenMes(compras) {
  const apartado = crearTarjeta("apartado");
  const heroe = crear("div", "gasto-heroe");
  heroe.append(
    crear("h2", "gasto-titulo", "Gasto de " + nombreMes(HOY.getFullYear(), HOY.getMonth()).toLowerCase()),
    crearCifraDelMes(compras)
  );
  const comparacion = compararConMesAnterior();
  if (comparacion) { heroe.appendChild(crear("p", "gasto-comparacion", textoComparacion(comparacion))); }
  heroe.appendChild(crear("p", "gasto-detalle", textoBajoLaCifra(compras)));
  apartado.appendChild(heroe);
  if (comparacion) { apartado.appendChild(crearBarrasDeComparacion(comparacion)); }
  return apartado;
}

/* ---------- Presupuesto del mes: uno para toda la familia, en céntimos ---------- */
function presupuestoDeFamilia() {
  const ajuste = buscarPorId(datos.presupuesto, ID_PRESUPUESTO);
  return ajuste ? ajuste.valor : null;
}

/* Con null se quita */
function ponerPresupuesto(centimos) {
  if (centimos === null) {
    quitarPorId(datos.presupuesto, ID_PRESUPUESTO);
    return;
  }
  const ajuste = buscarPorId(datos.presupuesto, ID_PRESUPUESTO);
  if (ajuste) {
    ajuste.valor = centimos;
  } else {
    datos.presupuesto.push({ id: ID_PRESUPUESTO, valor: centimos });
  }
}

/* Céntimos, o null si el texto no es un importe que sirva */
function leerPresupuesto(texto) {
  const importe = leerImporte(texto);
  if (importe === null || Number.isNaN(importe)) { return null; }
  const centimos = Math.round(importe * 100);
  return centimos > 0 && centimos <= MAXIMO_PRESUPUESTO ? centimos : null;
}

function textoDeLoQueQueda(centimos, gastado, estimado) {
  const queda = (centimos - Math.round(100 * gastado)) / 100;
  if (queda < 0) { return "Os habéis pasado " + textoDeImporteTotal(-queda, estimado); }
  return "Quedan " + textoDeImporteTotal(queda, estimado);
}

function crearBotonPresupuesto(texto) {
  const boton = crearBoton("boton boton-borde", "abrirPresupuesto", undefined, texto);
  boton.setAttribute("aria-label", texto + " presupuesto");
  boton.dataset.foco = "abrirPresupuesto";
  return boton;
}

function crearPresupuesto(compras) {
  const centimos = presupuestoDeFamilia();
  const apartado = crearTarjeta("apartado presupuesto");
  const texto = crear("div", "presupuesto-texto");
  texto.appendChild(crear("h2", "", "Presupuesto"));
  if (centimos === null) {
    apartado.classList.add("sin-poner");
    texto.appendChild(crear("p", "meta", "Opcional, para toda la familia"));
    apartado.append(texto, crearBotonPresupuesto("Añadir"));
    return apartado;
  }
  const gastado = sumarImportes(compras);
  texto.appendChild(crear("p", "meta", formatearPrecio(centimos / 100) + " al mes para toda la familia"));
  apartado.append(texto, crearBotonPresupuesto("Cambiar"), crearBarraDeFondo(100 * gastado / centimos),
    crear("p", "presupuesto-queda", textoDeLoQueQueda(centimos, gastado, contarEstimadas(compras) > 0)));
  return apartado;
}

function abrirPresupuesto() {
  ocultarAviso();
  const centimos = presupuestoDeFamilia();
  const campo = porId("presupuesto-valor");
  campo.value = centimos === null ? "" : (centimos / 100).toFixed(2).replace(".", ",");
  marcarError(campo, "presupuesto-error", false);
  porId("presupuesto-quitar").hidden = centimos === null;
  porId("presupuesto-hoja").showModal();
}

function guardarPresupuesto(centimos, titulo) {
  cerrarHoja("presupuesto-hoja");
  const copia = iniciarCambio();
  ponerPresupuesto(centimos);
  terminarCambio();
  mostrarAviso(titulo, [], copia);
}

function enviarPresupuesto(evento) {
  evento.preventDefault();
  const campo = porId("presupuesto-valor");
  const centimos = leerPresupuesto(campo.value);
  marcarError(campo, "presupuesto-error", centimos === null);
  if (centimos === null) {
    campo.focus();
    return;
  }
  guardarPresupuesto(centimos, "Presupuesto guardado");
}

function quitarPresupuesto() {
  guardarPresupuesto(null, "Presupuesto quitado");
}

/* Los cuatro últimos meses; en la demostración llevan además un gasto de ejemplo */
function mesesDeEvolucion() {
  if (esDemo()) { return GASTO_BASE_MESES; }
  const meses = [];
  for (let i = 3; i >= 0; i--) {
    const fecha = new Date(HOY.getFullYear(), HOY.getMonth() - i, 1);
    meses.push({ anio: fecha.getFullYear(), mes: fecha.getMonth(), importe: 0 });
  }
  return meses;
}

function crearEvolucion() {
  const barras = [];
  let maximo = 0;
  const meses = mesesDeEvolucion();
  for (let i = 0; i < meses.length; i++) {
    const base = meses[i];
    const valor = base.importe + sumarImportes(comprasDelMes(base.anio, base.mes));
    maximo = Math.max(maximo, valor);
    barras.push({ nombre: nombreMes(base.anio, base.mes), valor: valor, texto: formatearPrecio(valor) });
  }
  if (maximo === 0) { return null; }
  const apartado = crearTarjeta("apartado");
  apartado.appendChild(crear("h2", "", "Últimos 4 meses"));
  if (esDemo()) { apartado.appendChild(crear("p", "nota", "Datos de ejemplo.")); }
  apartado.appendChild(crearGrafico(barras, maximo));
  return apartado;
}

function crearReparto(compras) {
  const total = sumarImportes(compras);
  const barras = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    const valor = sumarImportes(filtrarPor(compras, "tienda", TIENDAS[i]));
    if (valor > 0) {
      const porcentaje = Math.round(100 * valor / total) + " %";
      barras.push({ tienda: TIENDAS[i], valor: valor, texto: formatearPrecio(valor), detalle: porcentaje });
    }
  }
  if (barras.length === 0) { return null; }
  const apartado = crearTarjeta("apartado");
  const grafico = crearGrafico(barras, total);
  grafico.classList.add("reparto");
  apartado.append(crear("h2", "", "Este mes por supermercado"), grafico);
  return apartado;
}

function renderizarResumenGastos() {
  const compras = comprasDelMes(HOY.getFullYear(), HOY.getMonth());
  const piezas = [crearResumenMes(compras), crearPresupuesto(compras)];
  const opcionales = [crearReparto(compras), crearEvolucion()];
  /* Un gráfico sin datos sería una caja en blanco */
  for (let i = 0; i < opcionales.length; i++) {
    if (opcionales[i]) { piezas.push(opcionales[i]); }
  }
  porId("gasto-resumen").replaceChildren(...piezas);
}

function renderizarGastos() {
  renderizarResumenGastos();
  renderizarHistorial();
}

function crearCampoTicket(compra, texto) {
  const etiqueta = crear("label", "grupo", texto);
  const campo = crear("input", "campo");
  campo.type = "text";
  campo.inputMode = "decimal";
  campo.autocomplete = "off";
  campo.dataset.ticket = compra.id;
  campo.value = compra.ticket === null ? "" : compra.ticket.toFixed(2).replace(".", ",");
  etiqueta.appendChild(campo);
  /* La misma compra puede tener campo en el aviso y en el historial: el id no puede repetirse */
  const error = crear("p", "nota-memoria", "Escribe un importe como 23,45");
  error.id = "ticket-error-" + nuevoId();
  error.setAttribute("role", "alert");
  error.hidden = true;
  campo.dataset.error = error.id;
  const zona = crear("div");
  zona.append(etiqueta, error);
  return zona;
}

/* Devuelve null si está vacío y NaN si no es un importe válido */
function leerImporte(texto) {
  const limpio = texto.replace("€", "").trim().replace(",", ".");
  if (!limpio) { return null; }
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN;
}

/* No repinta el historial para no interrumpir la pulsación que ha quitado el foco */
function alCambiarTicket(evento) {
  const campo = evento.target;
  if (!campo.dataset.ticket) { return; }
  const compra = buscarPorId(datos.compras, campo.dataset.ticket);
  if (!compra) { return; }
  const importe = leerImporte(campo.value);
  const erroneo = Number.isNaN(importe);
  /* No se mueve el foco: el cambio llega al salir del campo y quedaría atrapado */
  marcarError(campo, campo.dataset.error, erroneo);
  if (erroneo) { return; }
  /* Fuera del aviso es otra acción: un Deshacer anterior pisaría este importe */
  if (!porId("zona-aviso").contains(campo)) { ocultarAviso(); }
  compra.ticket = importe;
  registrarCambio();
  actualizarFranja();
  renderizarResumenGastos();
  const texto = document.querySelector('[data-importe="' + compra.id + '"]');
  if (texto) { texto.textContent = textoImporte(compra); }
}

function crearLineaComprada(compra, linea) {
  const producto = productoPorId(linea.productoId);
  const info = crear("div", "info");
  info.append(crear("span", "nombre", producto.nombre), crear("span", "meta", textoCantidad(linea)));
  const fila = crear("li");
  fila.appendChild(info);
  if (!producto.retirado) {
    const boton = crearBoton("boton boton-borde", "volverAAnadir", compra.id + ":" + linea.id, "Volver a añadir");
    boton.setAttribute("aria-label", "Volver a añadir " + producto.nombre);
    fila.appendChild(boton);
  }
  return fila;
}

function crearTarjetaCompra(compra) {
  const abierta = Boolean(ui.comprasAbiertas[compra.id]);
  const resumen = crearBoton("compra-resumen", "alternarCompra", compra.id);
  resumen.setAttribute("aria-expanded", String(abierta));
  const importe = crear("span", "meta", textoImporte(compra));
  importe.dataset.importe = compra.id;
  importe.className = "compra-importe";
  resumen.append(
    crearLineaConMarca("span", compra.tienda, true, null, textoFecha(compra.fecha)),
    importe, crearIcono(ICONO_FLECHA, 22, "flecha")
  );
  const cuerpo = crear("div", "compra-cuerpo");
  cuerpo.hidden = !abierta;
  const lista = crear("ul", "simple");
  for (let i = 0; i < compra.lineas.length; i++) {
    lista.appendChild(crearLineaComprada(compra, compra.lineas[i]));
  }
  const desdeReceta = compra.lineas.length === 0 ? recetaDeGasto(compra.id) : "";
  if (desdeReceta) { cuerpo.appendChild(crear("p", "meta", "Apuntado al cocinar: " + desdeReceta)); }
  cuerpo.append(crear("p", "meta", "Comprado por " + nombreDe(compra.quien)), crearCampoTicket(compra, "Importe del tique en €"), lista);
  const tarjeta = crear("article", "compra-tarjeta");
  tarjeta.append(resumen, cuerpo);
  return tarjeta;
}

function crearHistorial(titulo, nota, compras, vacio) {
  const apartado = crearTarjeta("apartado historial-compras");
  apartado.appendChild(crear("h2", "", titulo));
  if (nota) { apartado.appendChild(crear("p", "nota", nota)); }
  for (let i = 0; i < compras.length; i++) {
    apartado.appendChild(crearTarjetaCompra(compras[i]));
  }
  if (compras.length === 0) { apartado.appendChild(crear("p", "vacio", vacio)); }
  return apartado;
}

/* Las compras anteriores crecen sin fin: se enseñan por tandas */
const COMPRAS_ANTERIORES_POR_TANDA = 10;
const historialVista = { anteriores: COMPRAS_ANTERIORES_POR_TANDA };

function crearHistorialDeAnteriores(compras) {
  const visibles = Math.min(compras.length, historialVista.anteriores);
  const apartado = crearHistorial("Compras anteriores", null, compras.slice(0, visibles), "");
  if (visibles < compras.length) {
    const quedan = compras.length - visibles;
    const mas = crearBoton("boton boton-borde boton-ancho separado", "verMasCompras", undefined, "Ver más (" + quedan + ")");
    mas.setAttribute("aria-label", "Ver más compras anteriores (quedan " + quedan + ")");
    mas.dataset.foco = "verMasCompras";
    apartado.appendChild(mas);
  }
  return apartado;
}

function verMasCompras() {
  historialVista.anteriores += COMPRAS_ANTERIORES_POR_TANDA;
  renderizar();
}

function renderizarHistorial() {
  const recientes = [];
  const anteriores = [];
  for (let i = 0; i < datos.compras.length; i++) {
    const compra = datos.compras[i];
    (diasDesde(compra.fecha) < DIAS_RECIENTES ? recientes : anteriores).push(compra);
  }
  const apartados = [];
  /* Sin ninguna compra ya lo dice el resumen de arriba */
  if (datos.compras.length > 0) {
    apartados.push(crearHistorial("Compras recientes", "Últimos 7 días. Toca una para ver lo comprado.", recientes,
      "No hay compras en los últimos 7 días."));
  }
  if (anteriores.length > 0) { apartados.push(crearHistorialDeAnteriores(anteriores)); }
  porId("gasto-historial").replaceChildren(...apartados);
}

function alternarCompra(valor) {
  ui.comprasAbiertas[valor] = !ui.comprasAbiertas[valor];
  renderizar();
}

function volverAAnadir(valor) {
  const partes = valor.split(":");
  const compra = buscarPorId(datos.compras, partes[0]);
  const linea = compra && buscarPorId(compra.lineas, partes[1]);
  const producto = linea && productoPorId(linea.productoId);
  if (!producto) {
    avisarDeQueYaNoEsta();
    return;
  }
  const pedido = { productoId: producto.id, cantidad: linea.cantidad, unidad: linea.unidad, tienda: compra.tienda };
  anadirVarios("Vuelve a la lista", [pedido]);
}
