"use strict";
/* Diálogos: mover, producto nuevo, ficha, fotos y dictado */

/* ---------- Panel para mover lo guardado ---------- */
/* Los cambios de sitio entran en el mismo Deshacer de la compra */
function abrirMover() {
  pausarAviso();
  const contenedor = porId("mover-lista");
  contenedor.replaceChildren();
  for (let i = 0; i < ui.guardadosEnCasa.length; i++) {
    const producto = productoPorId(ui.guardadosEnCasa[i]);
    const etiqueta = crear("label", "grupo", producto.nombre);
    const selector = crear("select");
    selector.dataset.producto = producto.id;
    crearOpciones(selector, UBICACIONES, producto.ubicacion);
    etiqueta.appendChild(selector);
    contenedor.appendChild(etiqueta);
  }
  porId("mover").showModal();
}

function alMover(evento) {
  const producto = productoPorId(evento.target.dataset.producto);
  moverExistencia(producto, evento.target.value);
  terminarCambio();
}

function cerrarHoja(id) {
  porId(id).close();
}

/* ---------- Menús de la pantalla Lista ---------- */
function abrirMenu(id, disparador) {
  porId(id).showModal();
  porId(disparador).setAttribute("aria-expanded", "true");
  porId(id).querySelector("h2").focus();
}

function abrirMenuSuper() {
  abrirMenu("menu-super", "boton-super");
}

function abrirMenuCompra() {
  abrirMenu("menu-compra", "boton-menu-compra");
}

/* Una acción pulsada dentro de un menú lo cierra antes de ejecutarse, salvo en los que siguen abiertos */
function cerrarMenuDe(elemento) {
  const menu = elemento.closest("dialog.menu[open]");
  if (menu && !menu.hasAttribute("data-sigue-abierto")) { menu.close(); }
}

/*
 * "close" llega más tarde: si la acción ha abierto otra hoja o ha cambiado de pantalla,
 * el foco no se le quita.
 */
function alCerrarMenu(evento) {
  const disparador = document.querySelector('[aria-controls="' + evento.target.id + '"]');
  /* Las que se abren desde una tarjeta no tienen un botón fijo: el foco lo devuelve el propio diálogo */
  if (!disparador) { return; }
  disparador.setAttribute("aria-expanded", "false");
  if (!document.querySelector("dialog[open]") && estaDisponible(disparador)) {
    disparador.focus({ preventScroll: true });
  }
}

/* El contenido tapa todo el menú: si el clic cae en el propio diálogo, es en el fondo */
function alPulsarFondoMenu(evento) {
  if (evento.target === evento.currentTarget) { evento.currentTarget.close(); }
}

/* ---------- El aviso dentro de una hoja ---------- */
/* Una hoja modal tapa lo de fuera: mientras está abierta, el aviso con su Deshacer vive dentro */
function llevarAvisoA(contenedor) {
  contenedor.appendChild(porId("zona-aviso"));
}

/* "close" llega tarde: si otra hoja abierta ya se lo ha llevado, no se le quita */
function devolverAviso() {
  const hoja = porId("zona-aviso").closest("dialog");
  if (hoja && !hoja.open) { document.querySelector(".inferior").prepend(porId("zona-aviso")); }
}

/* ---------- Producto escrito a mano ---------- */
/* Sin código se guarda en Casa; con código desconocido se añade a la lista */
function abrirNuevo(codigo) {
  ocultarAviso();
  ui.nuevo = { codigo: codigo };
  porId("nuevo-titulo").textContent = codigo ? "Producto nuevo" : "Añadir producto a Casa";
  porId("nuevo-nota").textContent = codigo ? "Código " + codigo + " desconocido. Escribe qué es y lo recordaremos." : "";
  porId("nuevo-nota").hidden = !codigo;
  porId("nuevo-zona-ubicacion").hidden = Boolean(codigo);
  porId("nuevo-guardar").textContent = codigo ? "Guardar y añadir a la lista" : "Guardar en Casa";
  porId("nuevo-nombre").value = "";
  marcarError(porId("nuevo-nombre"), "nuevo-error", false);
  crearOpciones(porId("nuevo-seccion"), SECCIONES, SIN_CLASIFICAR);
  crearOpciones(porId("nuevo-ubicacion"), UBICACIONES, buscarSeccion(SIN_CLASIFICAR).ubicacion);
  porId("nuevo").showModal();
}

function abrirNuevoCasa() {
  abrirNuevo(null);
}

/* Propone sección y sitio según el nombre escrito */
function alEscribirNombre() {
  const nombre = porId("nuevo-nombre").value.trim();
  const conocido = productoPorNombre(nombre);
  const seccion = conocido ? conocido.seccion : buscarEnDiccionario(nombre).seccion;
  porId("nuevo-seccion").value = seccion;
  porId("nuevo-ubicacion").value = conocido ? ubicacionPrevista(conocido) : buscarSeccion(seccion).ubicacion;
}

function alElegirSeccionNueva() {
  porId("nuevo-ubicacion").value = buscarSeccion(porId("nuevo-seccion").value).ubicacion;
}

function guardarNuevo(evento) {
  evento.preventDefault();
  const escrito = porId("nuevo-nombre").value.trim();
  marcarError(porId("nuevo-nombre"), "nuevo-error", !escrito);
  if (!escrito) {
    porId("nuevo-nombre").focus();
    return;
  }
  const copia = iniciarCambio();
  const producto = obtenerProducto(escrito.charAt(0).toUpperCase() + escrito.slice(1));
  producto.seccion = porId("nuevo-seccion").value;
  cerrarHoja("nuevo");
  if (ui.nuevo.codigo) {
    asignarCodigo(producto, ui.nuevo.codigo);
    const linea = lineaPendiente(anadirPendiente(pedidoDe(producto)));
    terminarCambio();
    mostrarAviso("Añadido a la lista", [linea], copia);
    return;
  }
  guardarEnCasa(producto, porId("nuevo-ubicacion").value);
  terminarCambio();
  mostrarAviso("Guardado en Casa", [lineaGuardado(producto)], copia);
}

function lineaGuardado(producto) {
  const linea = producto.nombre + " · " + buscarPorId(UBICACIONES, producto.ubicacion).nombre;
  return producto.cuenta ? linea + " · " + textoQuedan(existenciaDe(producto.id)) : linea;
}

/* ---------- Ficha de producto ---------- */
/* Primero las habituales del producto y después las demás, para poder corregir cualquier error */
function rellenarUnidades(producto, elegida) {
  const unidades = unidadesPermitidas(producto.nombre);
  const todas = Object.keys(UNIDADES);
  for (let i = 0; i < todas.length; i++) {
    if (!unidades.includes(todas[i])) { unidades.push(todas[i]); }
  }
  const opciones = [];
  for (let i = 0; i < unidades.length; i++) {
    opciones.push({ id: unidades[i], nombre: UNIDADES[unidades[i]][1] });
  }
  crearOpciones(porId("hoja-unidad"), opciones, elegida);
}

function rellenarPrioridades(elegida) {
  const grupo = porId("hoja-prioridad");
  grupo.replaceChildren();
  for (let i = 0; i < PRIORIDADES.length; i++) {
    const prioridad = PRIORIDADES[i];
    const opcion = crearOpcionRadio("prioridad", prioridad.id, prioridad.nombre, prioridad.id === elegida);
    opcion.insertBefore(crearIcono(prioridad.icono, 20), opcion.lastChild);
    grupo.appendChild(opcion);
  }
}

/* Quién lo ha puesto en la lista y por qué: en la fila no cabe */
function textoOrigen(pendiente) {
  if (pendiente.origen === "auto") { return "Apuntada sola porque quedaba poco"; }
  return (pendiente.salidaId ? "Encargo de " : "Añadido por ") + nombreDe(pendiente.autor);
}

function rellenarDatosPendiente(producto, pendiente) {
  porId("hoja-origen").textContent = textoOrigen(pendiente);
  porId("hoja-cantidad").textContent = formatearNumero(pendiente.cantidad);
  rellenarPrioridades(pendiente.prioridad);
  const tiendas = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    tiendas.push({ id: TIENDAS[i], nombre: TIENDAS[i] });
  }
  crearOpciones(porId("hoja-tienda"), tiendas, pendiente.tienda);
}

/* Compartidas: manda la del producto y se cambia al momento. Si no, la del borrador, hasta Guardar */
function fotoVistaEnHoja(producto, compartidas) {
  if (!compartidas) { return { imagen: ui.hoja.imagen, fotoFuente: ui.hoja.fotoFuente }; }
  return { imagen: fotoNuestra(producto), fotoFuente: ui.hoja.fotoFuente };
}

function pintarFotoHoja() {
  const producto = productoPorId(ui.hoja.productoId);
  if (!producto) { return; }
  const compartidas = fotosCompartidas();
  const vista = fotoVistaEnHoja(producto, compartidas);
  const foto = fotoDe(vista);
  porId("hoja-miniatura").replaceChildren(crearMiniatura(porId("hoja-seccion").value, foto));
  porId("hoja-miniatura").setAttribute("role", "img");
  porId("hoja-miniatura").setAttribute("aria-label", (foto ? "Foto de " : "Icono de la sección de ") + producto.nombre);
  /* Sin foto, el hueco es el botón de añadirla */
  porId("hoja-miniatura").hidden = compartidas && !foto;
  porId("hoja-elegir-foto").hidden = compartidas;
  porId("hoja-quitar-foto").hidden = compartidas ? !usaFotoDeFuera(vista) : !foto;
  porId("hoja-atribucion").hidden = !usaFotoDeFuera(vista);
  pintarBloqueDeFotoEnHoja(compartidas);
}

/* El mismo bloque mientras sea el mismo producto, para no perder el foco */
function pintarBloqueDeFotoEnHoja(compartidas) {
  const zona = porId("hoja-foto-familia");
  const objetivo = { productoId: ui.hoja.productoId };
  const bloque = zona.firstElementChild;
  if (!compartidas) {
    zona.replaceChildren();
  } else if (!bloque || bloque.dataset.objetivo !== JSON.stringify(objetivo)) {
    zona.replaceChildren(crearBloqueDeFoto(objetivo));
  } else {
    rellenarBloqueDeFoto(bloque);
  }
}

/* La ficha trabaja sobre un borrador: nada cambia hasta pulsar Guardar */
function abrirHoja(producto, pendiente) {
  ocultarAviso();
  const existencia = existenciaDe(producto.id);
  ui.hoja = {
    /* Lo acabado no tiene fecha que editar */
    enCasa: Boolean(existencia) && estadoDe(existencia) !== "acabado",
    caduca: existencia ? existencia.caduca : null,
    estimada: Boolean(existencia) && existencia.estimada,
    caducidadCambiada: false,
    otraFecha: false,
    productoId: producto.id, imagen: producto.imagen, imagenInicial: producto.imagen, fotoFuente: producto.fotoFuente || null, fotoQuitada: false,
    pendienteId: pendiente ? pendiente.id : null,
    cantidad: pendiente ? pendiente.cantidad : null,
    tiendaInicial: pendiente ? pendiente.tienda : null,
    seccionInicial: producto.seccion,
    seguirInicial: producto.seguirEnCasa,
    ubicacionInicial: ubicacionPrevista(producto),
    contarInicial: Boolean(producto.cuenta),
    ajustesIniciales: ajustesDeCuenta(producto),
    unidadInicial: pendiente ? pendiente.unidad : producto.unidad
  };
  ui.hoja.minimo = ui.hoja.ajustesIniciales.minimo;
  porId("hoja-nombre").textContent = producto.nombre;
  porId("hoja-campo-nombre").value = producto.nombre;
  marcarError(porId("hoja-campo-nombre"), "hoja-error-nombre", false);
  rellenarUnidades(producto, ui.hoja.unidadInicial);
  porId("hoja-quitar-lista").hidden = !pendiente;
  porId("hoja-eliminar-casa").hidden = !existencia;
  porId("hoja-pendiente").hidden = !pendiente;
  if (pendiente) { rellenarDatosPendiente(producto, pendiente); }
  crearOpciones(porId("hoja-seccion"), SECCIONES, producto.seccion);
  /* Las opciones las pone pintarCaducidadHoja, porque dependen de la fecha */
  porId("hoja-ubicacion").value = "";
  porId("hoja-seguir").checked = producto.seguirEnCasa;
  porId("hoja-zona-ubicacion").hidden = !producto.seguirEnCasa;
  rellenarCuentaHoja();
  porId("hoja-favorito").checked = producto.favorito;
  porId("hoja-vigilado").checked = producto.vigilado;
  pintarPreciosDeHoja();
  ponerTexto(porId("hoja-nota"), "");
  porId("hoja-error-foto").hidden = true;
  porId("hoja-copia-fotos").hidden = true;
  porId("hoja-archivo").value = "";
  pintarFotoHoja();
  pintarCaducidadHoja();
  porId("hoja").showModal();
}

function abrirDetalle(valor) {
  const pendiente = buscarPorId(datos.pendientes, valor);
  if (pendiente) { abrirHoja(productoPorId(pendiente.productoId), pendiente); }
}

function abrirFicha(valor) {
  abrirHoja(productoPorId(valor), null);
}

function cambiarCantidad(sentido) {
  const paso = UNIDADES_FRACCIONABLES.includes(porId("hoja-unidad").value) ? 0.5 : 1;
  const nueva = redondear(ui.hoja.cantidad + Number(sentido) * paso);
  if (nueva > 0) { ui.hoja.cantidad = nueva; }
  porId("hoja-cantidad").textContent = formatearNumero(ui.hoja.cantidad);
}

/* True si se ha corregido la sección o el supermercado */
function hayCorreccion() {
  const otraTienda = ui.hoja.pendienteId !== null && porId("hoja-tienda").value !== ui.hoja.tiendaInicial;
  return otraTienda || porId("hoja-seccion").value !== ui.hoja.seccionInicial;
}

function alCambiarMemoria() {
  ponerTexto(porId("hoja-nota"), hayCorreccion() ? "La app lo recordará" : "");
  pintarFotoHoja();
}

function alCambiarSeguir() {
  porId("hoja-zona-ubicacion").hidden = !porId("hoja-seguir").checked;
  pintarZonaCuenta();
  pintarCaducidadHoja();
}

/* ---------- Cuántos hay: parte de la ficha ---------- */
function ajustesDeCuenta(producto) {
  const cuenta = producto.cuenta || cuentaPorDefecto(producto.nombre, producto.unidad) || cuentaBasica(producto.unidad);
  return { minimo: cuenta.minimo, auto: cuenta.auto };
}

function pintarMinimoHoja() {
  porId("hoja-minimo").textContent = formatearNumero(ui.hoja.minimo);
}

function rellenarCuentaHoja() {
  porId("hoja-contar").checked = ui.hoja.contarInicial;
  porId("hoja-auto").checked = ui.hoja.ajustesIniciales.auto;
  pintarMinimoHoja();
  pintarZonaCuenta();
}

function pintarZonaCuenta() {
  porId("hoja-zona-cuenta").hidden = !porId("hoja-seguir").checked;
  porId("hoja-cuenta-opciones").hidden = !porId("hoja-contar").checked;
}

function cambiarMinimo(sentido) {
  ui.hoja.minimo = Math.min(MAXIMO_MINIMO, Math.max(0, ui.hoja.minimo + Number(sentido)));
  pintarMinimoHoja();
}

/* Solo se toca la cuenta si el usuario ha cambiado algo; devuelve lo que la lista haya cambiado sola */
function guardarCuenta(producto) {
  const contar = porId("hoja-contar").checked;
  const ajustes = { minimo: ui.hoja.minimo, auto: porId("hoja-auto").checked };
  const sinCambios = contar === ui.hoja.contarInicial && (!contar || mismoValor(ajustes, ui.hoja.ajustesIniciales));
  return sinCambios ? null : configurarCuenta(producto, contar ? ajustes : null);
}

function recordarCorreccion(producto) {
  if (posicionPor(datos.corregidos, "productoId", producto.id) < 0) { datos.corregidos.push(crearCorreccion(producto.id)); }
}

/* Al cambiar unidad o supermercado cambia el id; si ya había una línea igual, se juntan */
function recolocarPendiente(pendiente) {
  const id = idPendiente(pendiente);
  if (id === pendiente.id) { return; }
  const igual = buscarPorId(datos.pendientes, id);
  if (igual) {
    quitarPorId(datos.pendientes, pendiente.id);
    sumarAPendiente(igual, pendiente);
  } else {
    pendiente.id = id;
  }
}

function guardarDatosPendiente(producto) {
  const pendiente = buscarPorId(datos.pendientes, ui.hoja.pendienteId);
  if (!pendiente) { return; }
  const antes = JSON.stringify(pendiente);
  pendiente.cantidad = ui.hoja.cantidad;
  pendiente.unidad = porId("hoja-unidad").value;
  pendiente.prioridad = porId("hoja-prioridad").querySelector("input:checked").value;
  pendiente.tienda = porId("hoja-tienda").value;
  if (pendiente.tienda !== ui.hoja.tiendaInicial) {
    /* El encargo era para la otra tienda */
    dejarDeSerEncargo(pendiente);
    producto.tiendaHabitual = pendiente.tienda;
    recordarCorreccion(producto);
  }
  /* Una línea retocada a mano ya no se quita sola */
  if (JSON.stringify(pendiente) !== antes) { delete pendiente.origen; }
  recolocarPendiente(pendiente);
}

/* Devuelve lo que la lista haya cambiado sola al guardar */
function guardarDatosCasa(producto) {
  const seguir = porId("hoja-seguir").checked;
  if (!seguir) {
    dejarDeSeguir(producto);
    return null;
  }
  producto.seguirEnCasa = true;
  const ubicacion = porId("hoja-ubicacion").value;
  if (ubicacion !== ui.hoja.ubicacionInicial) {
    const mover = ui.hoja.caducidadCambiada ? moverEnCasa : moverExistencia;
    mover(producto, ubicacion);
  }
  /* Mientras la ficha estaba abierta, la familia ha podido quitarlo de Casa */
  const existencia = existenciaDe(producto.id);
  if (ui.hoja.caducidadCambiada && existencia) { ponerCaducidad(existencia, ui.hoja.caduca, false); }
  return guardarCuenta(producto);
}

/* Texto del aviso tras guardar la ficha; null si no hace falta avisar */
function avisoDeFicha(producto) {
  if (ui.hoja.seguirInicial && !producto.seguirEnCasa) { return "Ya no se sigue en Casa"; }
  return hayCorreccion() ? "La app lo recordará" : null;
}

function nombreEscrito() {
  const escrito = porId("hoja-campo-nombre").value.trim();
  return escrito.charAt(0).toUpperCase() + escrito.slice(1);
}

/* Aplica el nombre escrito; devuelve el aviso (y la frase del historial) o null si no ha cambiado */
function guardarNombre(producto, nombre) {
  const anterior = producto.nombre;
  if (nombre === anterior) { return null; }
  const final = renombrarProducto(producto, nombre);
  if (final === producto) { return { titulo: "Nombre cambiado", lineas: [anterior + " → " + nombre] }; }
  return {
    titulo: "Juntado con " + final.nombre, lineas: [anterior + " → " + final.nombre],
    frase: "cambió «" + anterior + "» por «" + final.nombre + "»"
  };
}

function avisarDeQueYaNoEsta() {
  renderizar();
  mostrarAviso("Ya no está", ["La familia lo ha quitado mientras tanto."], null);
}

function guardarFicha() {
  const nombre = nombreEscrito();
  marcarError(porId("hoja-campo-nombre"), "hoja-error-nombre", !nombre);
  if (!nombre) {
    porId("hoja-campo-nombre").focus();
    return;
  }
  if (!productoPorId(ui.hoja.productoId)) {
    cerrarHoja("hoja");
    avisarDeQueYaNoEsta();
    return;
  }
  const copia = iniciarCambio();
  const producto = productoPorId(ui.hoja.productoId);
  cerrarHoja("hoja");
  /* Sin tocarla no se escribe: mientras tanto puede haber pasado a la familia */
  if (ui.hoja.imagen !== ui.hoja.imagenInicial) { producto.imagen = ui.hoja.imagen; }
  /* Solo se toca al quitarla: los productos que no la tienen se quedan sin el campo */
  if (ui.hoja.fotoQuitada && producto.fotoFuente) { producto.fotoFuente = null; }
  producto.seccion = porId("hoja-seccion").value;
  if (producto.seccion !== ui.hoja.seccionInicial) { recordarCorreccion(producto); }
  producto.favorito = porId("hoja-favorito").checked;
  producto.vigilado = porId("hoja-vigilado").checked;
  if (ui.hoja.pendienteId !== null) { guardarDatosPendiente(producto); }
  const reposicion = guardarDatosCasa(producto);
  const unidad = porId("hoja-unidad").value;
  if (unidad !== ui.hoja.unidadInicial) { cambiarUnidadDeProducto(producto, unidad); }
  const titulo = reposicion ? textoReposicion(reposicion) : avisoDeFicha(producto);
  /* Va lo último: si el nombre es el de otro producto, este se retira */
  const renombrado = guardarNombre(producto, nombre);
  registrarCambio(renombrado ? renombrado.frase : undefined);
  renderizar();
  if (renombrado) {
    mostrarAviso(renombrado.titulo, renombrado.lineas, copia);
  } else if (titulo) {
    mostrarAviso(titulo, [producto.nombre], copia);
  }
}

/* ---------- Fotos (solo en memoria) ---------- */
function elegirFoto() {
  porId("hoja-archivo").click();
}

/* Primero se quita la propia; si no la hay (o las propias se comparten y van aparte), la de Open Food Facts */
function quitarFoto() {
  if (ui.hoja.imagen && !fotosCompartidas()) {
    ui.hoja.imagen = null;
  } else {
    ui.hoja.fotoFuente = null;
    ui.hoja.fotoQuitada = true;
  }
  pintarFotoHoja();
}

async function alElegirArchivo() {
  const archivo = porId("hoja-archivo").files[0];
  if (!archivo) { return; }
  const borrador = ui.hoja;
  try {
    const imagen = await abrirImagen(archivo);
    /* Se ignora si entretanto se ha abierto otra ficha */
    if (borrador !== ui.hoja) { return; }
    const foto = crearFotoPropia(imagen);
    if (!cabeFotoPropia(foto, productoPorId(borrador.productoId).imagen)) {
      mostrarErrorDeFoto(AVISO_SIN_SITIO_PARA_FOTOS);
      porId("hoja-copia-fotos").hidden = false;
      return;
    }
    borrador.imagen = foto;
    porId("hoja-error-foto").hidden = true;
    porId("hoja-copia-fotos").hidden = true;
    pintarFotoHoja();
  } catch (error) {
    mostrarErrorDeFoto(error.message);
  }
}

function mostrarErrorDeFoto(texto) {
  porId("hoja-error-foto").textContent = texto;
  porId("hoja-error-foto").hidden = false;
}

/* ---------- Dictado simulado ---------- */
function abrirEscucha() {
  ocultarAviso();
  ui.dictado.trozo = 0;
  porId("dictado").textContent = "";
  porId("escucha").showModal();
  ui.dictado.temporizador = setTimeout(avanzarDictado, PAUSA_DICTADO);
}

/* Escribe el siguiente trozo; al terminar la frase se detiene solo */
function avanzarDictado() {
  const frase = FRASES_DEMO[ui.dictado.frase];
  if (ui.dictado.trozo === frase.length) {
    pararEscucha();
    return;
  }
  porId("dictado").textContent += frase[ui.dictado.trozo];
  ui.dictado.trozo++;
  ui.dictado.temporizador = setTimeout(avanzarDictado, PAUSA_DICTADO);
}

function pararEscucha() {
  const oido = porId("dictado").textContent.trim();
  cancelarEscucha();
  if (!oido) {
    mostrarAviso("No he oído nada", ["Toca Dictar para probar otra vez."], null);
    return;
  }
  ui.dictado.frase = (ui.dictado.frase + 1) % FRASES_DEMO.length;
  ejecutarFrase(oido);
}

function cancelarEscucha() {
  clearTimeout(ui.dictado.temporizador);
  porId("escucha").close();
}
