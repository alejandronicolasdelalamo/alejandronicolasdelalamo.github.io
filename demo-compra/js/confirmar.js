"use strict";
/* Hoja "Confirmar producto", común a lo que llega por foto, por código de barras o a mano */

const MAXIMO_NOMBRE = 80;
const MAXIMO_CODIGOS = 20;
const MAXIMA_CUANTIA = 1000;
const PASO_AL_PESO = 0.1;
/* Por debajo de esta confianza se pide revisar el nombre */
const CONFIANZA_MINIMA = 0.6;
const DESTINO_CASA = "casa";
const DESTINO_LISTA = "lista";

/* ---------- Propuestas (sin DOM) ---------- */
function pasoDeUnidad(unidad) {
  return UNIDADES_FRACCIONABLES.includes(unidad) ? PASO_AL_PESO : 1;
}

function textoPreguntaCantidad(unidad) {
  if (unidad === "kg") { return "¿Cuántos kilos?"; }
  return unidad === "litro" ? "¿Cuántos litros?" : "¿Cuántos?";
}

/* La sección puede llegar por su id o por su nombre; si no se reconoce, manda el diccionario */
function seccionSegura(valor, nombre) {
  const buscada = normalizar(textoSeguro(valor, MAXIMO_NOMBRE));
  for (let i = 0; i < SECCIONES.length; i++) {
    const seccion = SECCIONES[i];
    if (seccion.id !== SIN_CLASIFICAR && (seccion.id === buscada || normalizar(seccion.nombre) === buscada)) { return seccion.id; }
  }
  return buscarEnDiccionario(nombre).seccion;
}

function unidadSegura(valor, nombre) {
  return Object.hasOwn(UNIDADES, valor) ? valor : buscarEnDiccionario(nombre).unidades[0];
}

/* Acepta un número de 0 a 1 o las palabras "baja", "media" y "alta" */
function confianzaBaja(valor) {
  if (typeof valor === "number") { return !(valor >= CONFIANZA_MINIMA); }
  return valor !== "alta" && valor !== "media";
}

function fotoFuenteSegura(foto, codigo) {
  const url = typeof foto === "string" ? foto : foto && foto.url;
  return esUrlDeOpenFoodFacts(url) && esCodigoValido(codigo) ? { url: url, ean: codigo } : null;
}

function crearPropuesta(nombre, seccion, unidad, codigo) {
  return { nombre: nombre, seccion: seccion, unidad: unidad, codigo: codigo, fotoPropia: null, fotoFuente: null, dudosa: false };
}

function propuestaVacia(codigo) {
  return crearPropuesta("", SIN_CLASIFICAR, "ud", codigo);
}

function propuestaDeProducto(producto, codigo) {
  return crearPropuesta(producto.nombre, producto.seccion, producto.unidad, codigo);
}

/* Respuesta de /api/ia/producto */
function propuestaDeFoto(respuesta) {
  const nombre = conMayuscula(textoSeguro(respuesta.nombre, MAXIMO_NOMBRE));
  const codigo = esCodigoValido(respuesta.ean) ? respuesta.ean : null;
  const propuesta = crearPropuesta(nombre, seccionSegura(respuesta.seccion, nombre), unidadSegura(respuesta.unidad, nombre), codigo);
  propuesta.dudosa = nombre === "" || confianzaBaja(respuesta.confianza);
  return propuesta;
}

/* Respuesta de /api/ean/:ean. Lo envasado se cuenta por unidades, no al peso */
function propuestaDeEan(respuesta, codigo) {
  const nombre = conMayuscula(textoSeguro(respuesta.nombre, MAXIMO_NOMBRE));
  const habitual = buscarEnDiccionario(nombre).unidades[0];
  const unidad = UNIDADES_FRACCIONABLES.includes(habitual) ? "ud" : habitual;
  const propuesta = crearPropuesta(nombre, seccionSegura(respuesta.seccionSugerida, nombre), unidad, codigo);
  propuesta.fotoFuente = fotoFuenteSegura(respuesta.foto, codigo);
  return propuesta;
}

/* Devuelve la propuesta del código, o null si no está en la base de datos */
async function consultarEan(codigo) {
  try {
    return propuestaDeEan(await pedirApi("GET", "/api/ean/" + encodeURIComponent(codigo)), codigo);
  } catch (error) {
    if (error.estado === 404) { return null; }
    throw error;
  }
}

/* La foto de Open Food Facts de ese código exacto, o null (también si no se puede consultar) */
async function fotoFuenteDeCodigo(codigo) {
  try {
    const propuesta = await consultarEan(codigo);
    return propuesta ? propuesta.fotoFuente : null;
  } catch (error) {
    return null;
  }
}

/* ---------- Guardar (sin DOM) ---------- */
/* El que ya se llama así; si no, uno nuevo */
function productoParaEleccion(eleccion) {
  const conocido = productoPorNombre(eleccion.nombre);
  if (conocido) { return conocido; }
  return crearProducto(eleccion.nombre, eleccion.seccion, eleccion.unidad);
}

/* Un código es de un solo producto */
function asignarCodigo(producto, codigo) {
  const anterior = productoPorCodigo(codigo);
  if (anterior === producto) { return; }
  if (anterior) {
    anterior.codigos = anterior.codigos.slice();
    anterior.codigos.splice(anterior.codigos.indexOf(codigo), 1);
  }
  producto.codigos = producto.codigos.concat(codigo).slice(-MAXIMO_CODIGOS);
}

function ponerDatosElegidos(producto, eleccion) {
  if (producto.seccion !== eleccion.seccion) {
    producto.seccion = eleccion.seccion;
    recordarCorreccion(producto);
  }
  if (eleccion.codigo) { asignarCodigo(producto, eleccion.codigo); }
  if (eleccion.fotoPropia && !fotosCompartidas()) { producto.imagen = eleccion.fotoPropia; }
  if (eleccion.fotoFuente && !producto.fotoFuente) { producto.fotoFuente = eleccion.fotoFuente; }
}

function meterEnCasa(producto, eleccion) {
  const existencia = existenciaDe(producto.id);
  if (existencia && producto.ubicacion !== eleccion.ubicacion) { moverExistencia(producto, eleccion.ubicacion); }
  producto.ubicacion = eleccion.ubicacion;
  producto.seguirEnCasa = true;
  guardarCompradosEnCasa([{ productoId: producto.id, cantidad: eleccion.cantidad, unidad: eleccion.unidad }]);
  if (eleccion.caduca) { ponerCaducidad(existenciaDe(producto.id), eleccion.caduca, false); }
}

function apuntarEleccion(producto, eleccion) {
  return anadirPendiente({
    productoId: producto.id, cantidad: eleccion.cantidad, unidad: eleccion.unidad, tienda: elegirTienda(producto, null)
  });
}

/* Todo en un solo cambio; devuelve lo necesario para el aviso con Deshacer */
function guardarProductoConfirmado(eleccion) {
  const copia = iniciarCambio();
  const producto = productoParaEleccion(eleccion);
  ponerDatosElegidos(producto, eleccion);
  const pendiente = eleccion.destino === DESTINO_LISTA ? apuntarEleccion(producto, eleccion) : null;
  if (!pendiente) { meterEnCasa(producto, eleccion); }
  registrarCambio();
  /* Después del lote: el producto llega al servidor antes que su foto */
  if (eleccion.fotoPropia && fotosCompartidas()) { guardarFotoElegida({ productoId: producto.id }, eleccion.fotoPropia); }
  const titulo = pendiente ? "Añadido a la lista" : "Guardado en Casa";
  return { copia: copia, titulo: titulo, producto: producto, linea: pendiente ? lineaPendiente(pendiente) : lineaGuardado(producto) };
}

/* ---------- Pantalla ---------- */
function opcionesDeUnidad() {
  const unidades = Object.keys(UNIDADES);
  const opciones = [];
  for (let i = 0; i < unidades.length; i++) {
    opciones.push({ id: unidades[i], nombre: UNIDADES[unidades[i]][1] });
  }
  return opciones;
}

function pintarCantidadConfirmar() {
  porId("confirmar-etiqueta-cantidad").textContent = textoPreguntaCantidad(porId("confirmar-unidad").value);
  porId("confirmar-cantidad").textContent = formatearNumero(ui.confirmar.cantidad);
}

function cambiarCantidadConfirmar(sentido) {
  const paso = pasoDeUnidad(porId("confirmar-unidad").value);
  const nueva = redondear(ui.confirmar.cantidad + Number(sentido) * paso);
  if (nueva > 0 && nueva <= MAXIMA_CUANTIA) { ui.confirmar.cantidad = nueva; }
  pintarCantidadConfirmar();
}

/* Al peso se admiten decimales; por unidades, no */
function alElegirUnidadConfirmar() {
  if (pasoDeUnidad(porId("confirmar-unidad").value) === 1) {
    ui.confirmar.cantidad = Math.max(1, Math.round(ui.confirmar.cantidad));
  }
  pintarCantidadConfirmar();
}

function productoDeConfirmar() {
  return productoPorNombre(porId("confirmar-nombre").value.trim());
}

/* De qué se miraría la foto compartida: del producto que ya hay o del código leído */
function objetivoDeConfirmar(conocido) {
  if (conocido) { return { productoId: conocido.id }; }
  return ui.confirmar.codigo ? { codigo: ui.confirmar.codigo } : null;
}

/* Con una compartida a la vista (y sin otra recién hecha) se cambia o se quita desde su bloque */
function pintarFotoConfirmar() {
  const conocido = productoDeConfirmar();
  const objetivo = objetivoDeConfirmar(conocido);
  const compartida = !ui.confirmar.fotoPropia && objetivo !== null && claveVisible(objetivo) !== null;
  const propia = ui.confirmar.fotoPropia || (compartida && urlCompartidaDe(objetivo)) ||
    (conocido && conocido.imagen) || null;
  const fuente = ui.confirmar.fotoFuente || (conocido && conocido.fotoFuente) || null;
  const vista = { imagen: propia, fotoFuente: fuente };
  porId("confirmar-miniatura").replaceChildren(crearMiniatura(porId("confirmar-seccion").value, fotoDe(vista)));
  porId("confirmar-atribucion").hidden = !usaFotoDeFuera(vista);
  porId("confirmar-quitar-foto").hidden = !ui.confirmar.fotoPropia;
  porId("confirmar-foto-familia").replaceChildren(...(compartida ? [crearBloqueDeFoto(objetivo)] : []));
  ponerTexto(porId("confirmar-elegir-foto"), fotosCompartidas() ? "Añadir foto" : "Hacer/elegir foto mía");
  pintarPeticionDeFoto(conocido, compartida || fotoDe(vista));
  if (compartida) { porId("confirmar-elegir-foto").hidden = true; }
}

/* Tras un código, si no se va a ver ninguna foto, se pide */
function pintarPeticionDeFoto(conocido, foto) {
  const sobra = Boolean(conocido) && (tieneFoto(conocido) || noSePideFoto(conocido.id));
  const pedir = Boolean(ui.confirmar.codigo) && !foto && !sobra && !ui.confirmar.fotoAplazada;
  porId("confirmar-pedir-foto").hidden = !pedir;
  porId("confirmar-elegir-foto").hidden = pedir;
}

function aplazarFotoConfirmar() {
  ui.confirmar.fotoAplazada = true;
  pintarFotoConfirmar();
  porId("confirmar-elegir-foto").focus();
}

function pintarDestinoConfirmar() {
  porId("confirmar-zona-casa").hidden = destinoElegido() !== DESTINO_CASA;
}

function destinoElegido() {
  return porId("confirmar-destino").querySelector("input:checked").value;
}

function pintarCoincidencia() {
  const conocido = productoDeConfirmar();
  porId("confirmar-existente").hidden = !conocido;
  porId("confirmar-existente").textContent = conocido ? "Ya tenéis «" + conocido.nombre + "»: se juntará con él." : "";
}

/* Con un código ya conocido se puede apuntar su precio sin guardar nada más */
function pintarPrecioDeConfirmar() {
  porId("confirmar-precio").hidden = !ui.confirmar.codigo || productoPorCodigo(ui.confirmar.codigo) === null;
}

/* Si el nombre ya es de un producto, se proponen sus datos */
function alEscribirNombreConfirmar() {
  const nombre = porId("confirmar-nombre").value.trim();
  const conocido = productoPorNombre(nombre);
  const dato = buscarEnDiccionario(nombre);
  const seccion = conocido ? conocido.seccion : dato.seccion;
  porId("confirmar-seccion").value = seccion;
  porId("confirmar-ubicacion").value = conocido ? ubicacionPrevista(conocido) : buscarSeccion(seccion).ubicacion;
  porId("confirmar-unidad").value = conocido ? conocido.unidad : dato.unidades[0];
  alElegirUnidadConfirmar();
  pintarCoincidencia();
  pintarFotoConfirmar();
}

function alElegirSeccionConfirmar() {
  porId("confirmar-ubicacion").value = buscarSeccion(porId("confirmar-seccion").value).ubicacion;
  pintarFotoConfirmar();
}

function rellenarDestino(destino) {
  const radios = porId("confirmar-destino").querySelectorAll("input");
  for (let i = 0; i < radios.length; i++) {
    radios[i].checked = radios[i].value === destino;
  }
  pintarDestinoConfirmar();
}

function abrirConfirmar(propuesta, destino, nota) {
  ocultarAviso();
  const conocido = productoPorNombre(propuesta.nombre);
  const seccion = conocido ? conocido.seccion : propuesta.seccion;
  ui.confirmar = {
    codigo: propuesta.codigo, fotoPropia: propuesta.fotoPropia, fotoFuente: propuesta.fotoFuente, cantidad: 1
  };
  porId("confirmar-nombre").value = propuesta.nombre;
  porId("confirmar-copia-fotos").hidden = true;
  marcarError(porId("confirmar-nombre"), "confirmar-error", false);
  const notas = [];
  if (propuesta.dudosa) { notas.push("No estoy seguro, revisa el nombre."); }
  if (nota) { notas.push(nota); }
  if (propuesta.codigo) { notas.push("Código " + propuesta.codigo); }
  porId("confirmar-nota").textContent = notas.join(" ");
  crearOpciones(porId("confirmar-seccion"), SECCIONES, seccion);
  crearOpciones(porId("confirmar-unidad"), opcionesDeUnidad(), conocido ? conocido.unidad : propuesta.unidad);
  const ubicacion = conocido ? ubicacionPrevista(conocido) : buscarSeccion(seccion).ubicacion;
  crearOpciones(porId("confirmar-ubicacion"), UBICACIONES, ubicacion);
  porId("confirmar-caduca").value = "";
  rellenarDestino(destino);
  pintarCantidadConfirmar();
  pintarCoincidencia();
  pintarFotoConfirmar();
  pintarPrecioDeConfirmar();
  porId("confirmar").showModal();
}

function leerEleccion() {
  return {
    nombre: conMayuscula(textoSeguro(porId("confirmar-nombre").value, MAXIMO_NOMBRE)),
    seccion: porId("confirmar-seccion").value, unidad: porId("confirmar-unidad").value, cantidad: ui.confirmar.cantidad,
    destino: destinoElegido(), ubicacion: porId("confirmar-ubicacion").value,
    caduca: porId("confirmar-caduca").value || null, codigo: ui.confirmar.codigo,
    fotoPropia: ui.confirmar.fotoPropia, fotoFuente: ui.confirmar.fotoFuente
  };
}

function enviarConfirmacion(evento) {
  evento.preventDefault();
  const eleccion = leerEleccion();
  marcarError(porId("confirmar-nombre"), "confirmar-error", !eleccion.nombre);
  if (!eleccion.nombre) {
    porId("confirmar-nombre").focus();
    return;
  }
  cerrarHoja("confirmar");
  const resultado = guardarProductoConfirmado(eleccion);
  renderizar();
  const extras = eleccion.codigo ?
    [crearBotonPrecioEscaneado("boton boton-borde boton-ancho", resultado.producto.id, eleccion.codigo)] : [];
  mostrarAviso(resultado.titulo, [resultado.linea], resultado.copia, extras);
}

/* ---------- La foto propia dentro de la hoja ---------- */
function elegirFotoConfirmar() {
  porId("confirmar-archivo").click();
}

function hacerFotoConfirmar() {
  porId("confirmar-camara").click();
}

function quitarFotoConfirmar() {
  ui.confirmar.fotoPropia = null;
  pintarFotoConfirmar();
}

async function alElegirFotoConfirmar(evento) {
  const campo = evento.target;
  const archivo = campo.files[0];
  if (!archivo) { return; }
  const borrador = ui.confirmar;
  campo.value = "";
  try {
    const imagen = await abrirImagen(archivo);
    /* Se ignora si entretanto se ha abierto otra hoja */
    if (borrador !== ui.confirmar) { return; }
    const foto = crearFotoPropia(imagen);
    const conocido = productoDeConfirmar();
    if (!cabeFotoNueva(foto, conocido && conocido.imagen)) {
      porId("confirmar-nota").textContent = AVISO_SIN_SITIO_PARA_FOTOS;
      porId("confirmar-copia-fotos").hidden = false;
      return;
    }
    borrador.fotoPropia = foto;
    pintarFotoConfirmar();
  } catch (error) {
    porId("confirmar-nota").textContent = error.message;
  }
}

/* ---------- Añadir con foto ---------- */
function pestanaDeDestino() {
  return ui.pestana === "casa" ? DESTINO_CASA : DESTINO_LISTA;
}

function anadirConFoto() {
  pedirFotoDeProducto(pestanaDeDestino(), null);
}

/* Sin servidor se pasa directamente a escribirlo */
function pedirFotoDeProducto(destino, codigo) {
  if (!puedeLeerFotos()) {
    abrirConfirmar(propuestaVacia(codigo), destino, AVISO_SIN_LECTURA + " Puedes escribirlo a mano.");
    return;
  }
  ocultarAviso();
  ui.fotoPedida = { destino: destino, codigo: codigo };
  porId("producto-archivo").value = "";
  porId("producto-archivo").click();
}

/* Si la foto trae un código válido, manda lo que diga la base de datos de códigos */
async function completarConEan(propuesta) {
  if (!propuesta.codigo) { return propuesta; }
  const conocido = productoPorCodigo(propuesta.codigo);
  if (conocido) { return propuestaDeProducto(conocido, propuesta.codigo); }
  try {
    const delCodigo = await consultarEan(propuesta.codigo);
    /* El código lo ha leído la IA: si dudaba, se sigue avisando */
    if (delCodigo && delCodigo.nombre) { return Object.assign(delCodigo, { dudosa: propuesta.dudosa }); }
  } catch (error) {
    /* Sin la base de códigos vale lo leído en la foto */
  }
  return propuesta;
}

function avisarFotoFallida(mensaje, pedida) {
  const manual = crearBoton("boton boton-borde boton-ancho", "escribirAMano", pedida.destino, "Escribirlo a mano");
  mostrarAviso("No se ha podido leer la foto", [mensaje], null, [manual]);
}

function escribirAMano(destino) {
  abrirConfirmar(propuestaVacia(null), destino);
}

/* Pone en la propuesta la foto recién hecha; si no cabe, devuelve la nota que lo dice */
function ponerFotoSiCabe(propuesta, imagen) {
  if (propuesta.fotoFuente) { return undefined; }
  const foto = crearFotoPropia(imagen);
  if (!cabeFotoNueva(foto, null)) { return AVISO_SIN_SITIO_PARA_FOTOS; }
  propuesta.fotoPropia = foto;
  return undefined;
}

async function alElegirFotoDeProducto() {
  const archivo = porId("producto-archivo").files[0];
  const pedida = ui.fotoPedida;
  if (!archivo || !await pedirConsentimiento()) { return; }
  try {
    const imagen = await abrirImagen(archivo);
    const foto = comprimirParaEnviar(imagen, LADO_PRODUCTO, BYTES_MAXIMOS_PRODUCTO);
    const respuesta = await pedirLectura("/api/ia/producto", foto, "Mirando la foto…");
    if (!respuesta) { return; }
    const leida = propuestaDeFoto(respuesta);
    leida.codigo = leida.codigo || pedida.codigo;
    const propuesta = await completarConEan(leida);
    propuesta.codigo = propuesta.codigo || pedida.codigo;
    abrirConfirmar(propuesta, pedida.destino, ponerFotoSiCabe(propuesta, imagen));
  } catch (error) {
    avisarFotoFallida(error.message, pedida);
  }
}
