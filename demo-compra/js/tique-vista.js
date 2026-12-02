"use strict";
/* Pantallas de "Apuntar tique": entrada (foto o texto pegado) y revisión antes de guardar */

const VALOR_NUEVO = "";

/* ---------- Entrada ---------- */
function abrirTique() {
  ocultarAviso();
  const conFoto = puedeLeerFotos();
  porId("tique-foto").hidden = !conFoto;
  porId("tique-sin-foto").hidden = conFoto;
  porId("tique-sin-foto").textContent = AVISO_SIN_LECTURA + " Mientras, puedes pegar el texto del tique.";
  porId("tique-texto").value = "";
  porId("tique-texto-error").hidden = true;
  porId("tique-inicio").showModal();
}

function elegirFotoDeTique() {
  porId("tique-archivo").value = "";
  porId("tique-archivo").click();
}

async function alElegirFotoDeTique() {
  const archivo = porId("tique-archivo").files[0];
  if (!archivo) { return; }
  cerrarHoja("tique-inicio");
  if (!await pedirConsentimiento()) { return; }
  try {
    const imagen = await abrirImagen(archivo);
    const foto = comprimirParaEnviar(imagen, LADO_TIQUE, BYTES_MAXIMOS_TIQUE);
    const respuesta = await pedirLectura("/api/ia/tique", foto, "Leyendo el tique…");
    if (respuesta) { revisarTique(crearRevision(respuesta)); }
  } catch (error) {
    mostrarAviso("No se ha podido leer el tique", [error.message], null);
  }
}

function revisarTextoPegado() {
  const revision = crearRevision(interpretarTextoDeTique(porId("tique-texto").value));
  porId("tique-texto-error").hidden = revision.lineas.length > 0;
  if (revision.lineas.length === 0) { return; }
  cerrarHoja("tique-inicio");
  revisarTique(revision);
}

/* ---------- Revisión ---------- */
function textoDecimal(numero) {
  return numero === null ? "" : String(numero).replace(".", ",");
}

/* Al salir de un importe escrito a mano, "7,2" queda como "7,20" */
function completarDecimales(evento) {
  const campo = evento.target;
  if (campo.id !== "tique-total" && campo.dataset.campo !== "importe") { return; }
  const importe = leerImporte(campo.value);
  if (importe !== null && !Number.isNaN(importe)) { campo.value = textoDeImporte(importe); }
}

/* Devuelve NaN si no es un número positivo */
function leerCantidadEscrita(texto) {
  const limpio = texto.trim().replace(",", ".");
  const numero = /^\d+(\.\d{1,3})?$/.test(limpio) ? Number(limpio) : NaN;
  return numeroSeguro(numero, MAXIMA_CUANTIA) || NaN;
}

function productosParaElegir() {
  const productos = [];
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado) { productos.push(datos.productos[i]); }
  }
  productos.sort(compararNombre);
  return [{ id: VALOR_NUEVO, nombre: "Nuevo…" }].concat(productos);
}

function marcarCampoDeLinea(control, indice, campo, etiqueta) {
  control.dataset.linea = indice;
  control.dataset.campo = campo;
  const zona = crear("label", "grupo", etiqueta);
  zona.appendChild(control);
  return zona;
}

function crearCampoTexto(valor, tecladoDecimal) {
  const campo = crear("input", "campo");
  campo.type = "text";
  campo.autocomplete = "off";
  if (tecladoDecimal) { campo.inputMode = "decimal"; }
  campo.value = valor;
  return campo;
}

function crearInterruptorDeLinea(indice, campo, etiqueta, marcado) {
  const control = crear("input");
  control.type = "checkbox";
  control.setAttribute("role", "switch");
  control.checked = marcado;
  const zona = marcarCampoDeLinea(control, indice, campo, etiqueta);
  zona.className = "grupo interruptor";
  return zona;
}

function crearSelectorDeUnidad(linea) {
  const unidades = UNIDADES_DE_TIQUE.slice();
  if (!unidades.includes(linea.unidad)) { unidades.push(linea.unidad); }
  const opciones = [];
  for (let i = 0; i < unidades.length; i++) {
    opciones.push({ id: unidades[i], nombre: UNIDADES[unidades[i]][1] });
  }
  const selector = crear("select");
  crearOpciones(selector, opciones, linea.unidad);
  return selector;
}

/* Cuánto trae cada unidad: no hace falta en lo que se vende por kilos o litros */
function crearCampoContenido(indice) {
  const campo = crearCampoTexto("", false);
  campo.placeholder = "6x1 l, 500 g, 12 ud";
  return marcarCampoDeLinea(campo, indice, "contenido", "Contenido de cada una (opcional)");
}

function textoPrecioDeLinea(linea, producto) {
  const precio = precioDeLineaDeTique(linea);
  if (precio === null) { return "Sin precio"; }
  const contenido = contenidoDePrecio(linea.unidad, contenidoDeLineaDeTique(linea, producto, ui.tique.tienda));
  const partes = [textoPrecioDeVenta(precio, linea.unidad)];
  if (contenido && !vendidoPorMedida(linea.unidad)) { partes.push(textoPorMedida(precio, contenido)); }
  if (linea.descuento > 0) { partes.push("con " + formatearPrecio(linea.descuento) + " de descuento"); }
  return partes.join(" · ");
}

/* El precio y el contenido propuesto cambian con la cantidad, el producto o el súper */
function pintarPreciosDeLineas() {
  for (let i = 0; i < ui.tique.lineas.length; i++) {
    const linea = ui.tique.lineas[i];
    const producto = productoDeLinea(linea) || null;
    porId("tique-precio-" + i).textContent = textoPrecioDeLinea(linea, producto);
    const campo = controlDeLinea(i, "contenido");
    campo.closest("label").hidden = vendidoPorMedida(linea.unidad);
    if (linea.contenidoEscrito === null) {
      campo.value = textoContenido(contenidoDeLineaDeTique(linea, producto, ui.tique.tienda));
    }
  }
}

function pintarPreciosPorGuardar() {
  const total = totalDePreciosDeTique(ui.tique);
  const inicio = total === 1 ? "Se guardará 1 precio" : "Se guardarán " + total + " precios";
  porId("tique-precios").textContent = inicio + " de " + ui.tique.tienda + " del " + diaYMesDe(ui.tique.fecha) + ".";
  if (ui.tique.localidad === null) { porId("tique-localidad").value = ultimaLocalidad(ui.tique.tienda); }
  porId("tique-marca").replaceChildren(crearLineaConMarca("div", ui.tique.tienda, false));
}

function crearFilaDeTique(linea, indice, productos) {
  const fila = crear("li", "linea-tique");
  const cabecera = crear("p", "linea-tique-texto", linea.original);
  if (linea.dudosa) { cabecera.append(" ", crear("span", "etiqueta p-urgente", "¿Qué es?")); }
  const selector = crear("select");
  crearOpciones(selector, productos, linea.productoId || VALOR_NUEVO);
  const nombre = marcarCampoDeLinea(crearCampoTexto(linea.nombre, false), indice, "nombre", "Nombre del producto nuevo");
  nombre.hidden = linea.productoId !== null;
  const medida = crear("div", "linea-tique-medida");
  medida.append(
    marcarCampoDeLinea(crearCampoTexto(textoDecimal(linea.cantidad), true), indice, "cantidad", "Cantidad"),
    marcarCampoDeLinea(crearSelectorDeUnidad(linea), indice, "unidad", "Unidad"),
    marcarCampoDeLinea(crearCampoTexto(textoDeImporte(linea.importe), true), indice, "importe", "Importe €")
  );
  const precio = crear("p", "meta separado");
  precio.id = "tique-precio-" + indice;
  fila.append(
    cabecera, crearInterruptorDeLinea(indice, "incluir", "Incluir", linea.incluir),
    marcarCampoDeLinea(selector, indice, "producto", "Producto"), nombre, medida, precio,
    crearCampoContenido(indice),
    crearInterruptorDeLinea(indice, "guardarPrecio", "Guardar precio", linea.guardarPrecio),
    crearInterruptorDeLinea(indice, "aCasa", "A casa", linea.aCasa)
  );
  return fila;
}

function pintarLineasDeTique() {
  const lista = porId("tique-lineas");
  const productos = productosParaElegir();
  lista.replaceChildren();
  for (let i = 0; i < ui.tique.lineas.length; i++) {
    lista.appendChild(crearFilaDeTique(ui.tique.lineas[i], i, productos));
  }
}

function crearCasillaQuitar(pendiente) {
  const etiqueta = crear("label", "interruptor", "Quitar: " + lineaPendiente(pendiente));
  const control = crear("input");
  control.type = "checkbox";
  control.setAttribute("role", "switch");
  control.checked = !ui.tique.noQuitar[pendiente.id];
  control.dataset.pendiente = pendiente.id;
  etiqueta.appendChild(control);
  const fila = crear("li");
  fila.appendChild(etiqueta);
  return fila;
}

function pintarDeTuLista() {
  const pendientes = pendientesDeRevision(ui.tique);
  const lista = porId("tique-pendientes");
  lista.replaceChildren();
  for (let i = 0; i < pendientes.length; i++) {
    lista.appendChild(crearCasillaQuitar(pendientes[i]));
  }
  porId("tique-de-lista").hidden = pendientes.length === 0;
}

function pintarTotalesDeTique() {
  const suma = "Suma de las líneas: " + formatearPrecio(sumaDeRevision(ui.tique));
  const leido = ui.tique.total === null ? "Sin total leído. " :
    "Total del tique: " + formatearPrecio(ui.tique.total) + ". ";
  porId("tique-cuadre").textContent = leido + suma + (totalCuadra(ui.tique) ? "" : ". No cuadra: revisa las líneas.");
  porId("tique-cuadre").className = totalCuadra(ui.tique) ? "meta separado" : "nota-memoria";
  const repetido = esTiqueRepetido(ui.tique);
  porId("tique-repetido").hidden = !repetido;
  porId("tique-guardar").textContent = repetido ? "Guardar igualmente" : "Guardar compra";
  const sinContestar = pintarMismaCompra();
  porId("tique-guardar").disabled = lineasParaGuardar(ui.tique).length === 0 || sinContestar;
}

function textoDeGastoDeReceta(gasto) {
  const receta = recetaPorId(gasto.marca.receta);
  return (receta ? receta.nombre : "Una receta") + " (" + formatearPrecio(gasto.compra.ticket || 0) + ")";
}

/*
 * Si ese día y en ese súper ya hay un gasto apuntado al cocinar, hay que decir si es esta compra. Devuelve
 * true mientras no se conteste
 */
function pintarMismaCompra() {
  const gastos = gastosDeRecetaDe(ui.tique.fecha, ui.tique.tienda);
  porId("tique-misma").hidden = gastos.length === 0;
  if (gastos.length === 0) { return false; }
  const textos = [];
  for (let i = 0; i < gastos.length; i++) {
    textos.push(textoDeGastoDeReceta(gastos[i]));
  }
  porId("tique-misma-texto").textContent = "Al cocinar ya apuntasteis " + textos.join(" y ") +
    ". ¿Es esta misma compra?";
  const botones = porId("tique-misma").querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === ui.tique.mismaCompra));
  }
  return !ui.tique.mismaCompra;
}

function responderMismaCompra(respuesta) {
  ui.tique.mismaCompra = respuesta;
  pintarTotalesDeTique();
}

function pintarResumenTique() {
  pintarPreciosDeLineas();
  pintarPreciosPorGuardar();
  pintarTotalesDeTique();
  pintarDeTuLista();
}

function revisarTique(revision) {
  ocultarAviso();
  ui.tique = revision;
  const tiendas = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    tiendas.push({ id: TIENDAS[i], nombre: TIENDAS[i] });
  }
  crearOpciones(porId("tique-tienda"), tiendas, revision.tienda);
  porId("tique-fecha").value = revision.fecha;
  porId("tique-total").value = textoDeImporte(revision.total);
  porId("tique-error").hidden = true;
  porId("tique-incompleto").hidden = !revision.incompleto;
  pintarLineasDeTique();
  pintarResumenTique();
  porId("tique").showModal();
}

function alCambiarCabeceraDeTique(evento) {
  if (evento.target.id === "tique-localidad") {
    ui.tique.localidad = evento.target.value;
    return;
  }
  ui.tique.tienda = porId("tique-tienda").value;
  ui.tique.fecha = porId("tique-fecha").value || textoDeFecha(HOY);
  const total = leerImporte(porId("tique-total").value);
  porId("tique-total").setAttribute("aria-invalid", String(Number.isNaN(total)));
  ui.tique.total = Number.isNaN(total) ? null : total;
  pintarResumenTique();
}

function controlDeLinea(indice, campo) {
  return porId("tique-lineas").querySelector('[data-linea="' + indice + '"][data-campo="' + campo + '"]');
}

/* Decir qué es una línea es quererla guardar */
function incluirLinea(linea, indice) {
  linea.incluir = true;
  controlDeLinea(indice, "incluir").checked = true;
}

function alElegirProductoDeLinea(linea, indice, id) {
  asignarProducto(linea, id === VALOR_NUEVO ? null : productoPorId(id));
  const unidad = controlDeLinea(indice, "unidad");
  unidad.replaceChildren(...crearSelectorDeUnidad(linea).children);
  unidad.value = linea.unidad;
  controlDeLinea(indice, "nombre").closest("label").hidden = id !== VALOR_NUEVO;
  if (id === VALOR_NUEVO) { return; }
  incluirLinea(linea, indice);
  linea.guardarPrecio = linea.importe > 0;
  controlDeLinea(indice, "guardarPrecio").checked = linea.guardarPrecio;
}

/* Vacío es "no se sabe"; lo que no se entiende se marca */
function ponerContenidoDeLinea(linea, control) {
  linea.contenidoEscrito = control.value;
  const mal = control.value.trim() !== "" && !leerContenido(control.value);
  control.setAttribute("aria-invalid", String(mal));
}

function ponerCampoDeLinea(linea, indice, control) {
  const campo = control.dataset.campo;
  if (campo === "producto") {
    alElegirProductoDeLinea(linea, indice, control.value);
  } else if (campo === "nombre") {
    linea.nombre = control.value.slice(0, MAXIMO_NOMBRE);
    incluirLinea(linea, indice);
  } else if (campo === "incluir" || campo === "aCasa" || campo === "guardarPrecio") {
    linea[campo] = control.checked;
  } else if (campo === "contenido") {
    ponerContenidoDeLinea(linea, control);
  } else if (campo === "unidad") {
    linea.unidad = control.value;
  } else {
    const valor = campo === "cantidad" ? leerCantidadEscrita(control.value) : leerImporte(control.value);
    linea[campo] = valor;
    control.setAttribute("aria-invalid", String(Number.isNaN(valor)));
  }
}

function alCambiarLineaDeTique(evento) {
  const control = evento.target;
  if (control.dataset.linea === undefined) { return; }
  const indice = Number(control.dataset.linea);
  ponerCampoDeLinea(ui.tique.lineas[indice], indice, control);
  pintarResumenTique();
}

function alCambiarQuitarDeTique(evento) {
  const id = evento.target.dataset.pendiente;
  if (id) { ui.tique.noQuitar[id] = !evento.target.checked; }
}

/* El primer campo mal escrito de una línea que se va a guardar, o null */
function campoErroneoDeTique() {
  const malos = porId("tique").querySelectorAll('[aria-invalid="true"]');
  for (let i = 0; i < malos.length; i++) {
    const indice = malos[i].dataset.linea;
    if (indice === undefined || ui.tique.lineas[Number(indice)].incluir) { return malos[i]; }
  }
  return null;
}

function avisarTiqueGuardado(resultado) {
  const lineas = [textoProductos(resultado.apuntados) + " · " + resultado.enCasa + " a Casa"];
  if (resultado.quitados > 0) { lineas.push("Quitados de la lista: " + resultado.quitados); }
  const extras = [];
  if (resultado.enCasa > 0) {
    extras.push(crearBoton("boton boton-borde boton-ancho", "abrirMover", undefined, "Cambiar dónde se guardan"));
  }
  mostrarAviso("Tique guardado", lineas, resultado.copia, extras);
}

function enviarTique(evento) {
  evento.preventDefault();
  const erroneo = campoErroneoDeTique();
  porId("tique-error").hidden = erroneo === null;
  if (erroneo) {
    erroneo.focus();
    return;
  }
  const resultado = guardarTique(ui.tique);
  if (!resultado) { return; }
  cerrarHoja("tique");
  ui.guardadosEnCasa = resultado.guardados;
  renderizar();
  avisarTiqueGuardado(resultado);
  pedirFotosTrasTique(resultado.productos);
}
