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

function textoImporte(compra) {
  if (compra.ticket !== null) { return formatearPrecio(compra.ticket) + " (ticket)"; }
  return formatearPrecio(estimarCompra(compra)) + " estimado (sin ticket)";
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
function crearGrafico(barras, maximo) {
  const lista = crear("ul", "barras");
  for (let i = 0; i < barras.length; i++) {
    const textos = crear("div", "barra-datos");
    textos.append(crear("span", "", barras[i].nombre), crear("span", "", barras[i].texto));
    const valor = crear("span", "barra-valor");
    valor.style.width = (maximo > 0 ? 100 * barras[i].valor / maximo : 0) + "%";
    const fondo = crear("div", "barra-fondo");
    fondo.setAttribute("aria-hidden", "true");
    fondo.appendChild(valor);
    const fila = crear("li");
    fila.append(textos, fondo);
    lista.appendChild(fila);
  }
  return lista;
}

function crearResumenMes(compras) {
  let estimadas = 0;
  for (let i = 0; i < compras.length; i++) {
    if (compras[i].ticket === null) { estimadas++; }
  }
  const apartado = crearTarjeta("apartado");
  const motivo = esDemo() ? " (sin ticket, precios de ejemplo)." : " (sin ticket).";
  const detalle = estimadas === 0 ? "Todo según tickets." :
    "Incluye " + estimadas + (estimadas === 1 ? " compra estimada" : " compras estimadas") + motivo;
  apartado.append(
    crear("h2", "", "Gasto de " + nombreMes(HOY.getFullYear(), HOY.getMonth()).toLowerCase()),
    crear("p", "gasto-mes", formatearPrecio(sumarImportes(compras))),
    crear("p", "nota", detalle)
  );
  return apartado;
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
      barras.push({ nombre: TIENDAS[i], valor: valor, texto: formatearPrecio(valor) + " · " + porcentaje });
    }
  }
  const apartado = crearTarjeta("apartado");
  apartado.append(crear("h2", "", "Este mes por supermercado"), crearGrafico(barras, total));
  return apartado;
}

function renderizarResumenGastos() {
  const compras = comprasDelMes(HOY.getFullYear(), HOY.getMonth());
  porId("gasto-resumen").replaceChildren(crearResumenMes(compras), crearEvolucion(), crearReparto(compras));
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
  const texto = crear("span", "texto");
  texto.append(
    crear("span", "nombre", compra.tienda + " · " + textoFecha(compra.fecha)),
    crear("span", "meta", "Comprado por " + compra.quien),
    importe
  );
  resumen.append(texto, crearIcono(ICONO_FLECHA, 22, "flecha"));
  const cuerpo = crear("div", "compra-cuerpo");
  cuerpo.hidden = !abierta;
  const lista = crear("ul", "simple");
  for (let i = 0; i < compra.lineas.length; i++) {
    lista.appendChild(crearLineaComprada(compra, compra.lineas[i]));
  }
  cuerpo.append(crearCampoTicket(compra, "Importe del ticket en €"), lista);
  const tarjeta = crear("article", "compra-tarjeta");
  tarjeta.append(resumen, cuerpo);
  return tarjeta;
}

function crearHistorial(titulo, nota, compras, vacio) {
  const apartado = crearTarjeta("apartado");
  apartado.append(crear("h2", "", titulo), crear("p", "nota", nota));
  for (let i = 0; i < compras.length; i++) {
    apartado.appendChild(crearTarjetaCompra(compras[i]));
  }
  if (compras.length === 0) { apartado.appendChild(crear("p", "vacio", vacio)); }
  return apartado;
}

function renderizarHistorial() {
  const recientes = [];
  const anteriores = [];
  for (let i = 0; i < datos.compras.length; i++) {
    const compra = datos.compras[i];
    (diasDesde(compra.fecha) < DIAS_RECIENTES ? recientes : anteriores).push(compra);
  }
  porId("gasto-historial").replaceChildren(
    crearHistorial("Compras recientes", "Últimos 7 días. Toca una para ver lo comprado.", recientes, "No hay compras en los últimos 7 días."),
    crearHistorial("Compras anteriores", "Historial", anteriores, "Todavía no hay compras anteriores.")
  );
}

function alternarCompra(valor) {
  ui.comprasAbiertas[valor] = !ui.comprasAbiertas[valor];
  renderizar();
}

function volverAAnadir(valor) {
  const partes = valor.split(":");
  const compra = buscarPorId(datos.compras, partes[0]);
  const linea = buscarPorId(compra.lineas, partes[1]);
  const producto = productoPorId(linea.productoId);
  const pedido = { productoId: producto.id, cantidad: linea.cantidad, unidad: linea.unidad, tienda: compra.tienda };
  anadirVarios("Vuelve a la lista", [pedido]);
}
