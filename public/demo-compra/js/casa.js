"use strict";
/* Pestaña Casa */

const ICONO_CASA = "M3 11l9-8 9 8M5 10v11h14V10M10 21v-6h4v6";
const NOMBRE_DE_CASA = "Casa";
const SEPARADOR_DE_ZONA = "/";
/* Con más cosas que estas, la zona se parte por secciones */
const MAXIMO_SIN_SECCIONES = 12;

/* ---------- Casa ---------- */
function productosEnUbicacion(ubicacion, buscado) {
  const resultado = [];
  for (let i = 0; i < datos.existencias.length; i++) {
    const producto = productoPorId(datos.existencias[i].productoId);
    if (producto.ubicacion === ubicacion && contieneTexto(producto.nombre, buscado)) { resultado.push(producto); }
  }
  return resultado.sort(compararNombre);
}

/* Todo lo seguido en la zona, también lo acabado: la misma cuenta en todas partes */
function contarZona(id) {
  return productosEnUbicacion(id, "").length;
}

/* "Nevera · 5" */
function tituloDeZona(id) {
  return NOMBRES_ZONA[id] + " · " + contarZona(id);
}

function renderizarCasa() {
  /* Pedir la ruta crea la pila: sin ella no se restaura el scroll al volver a la pestaña */
  const ruta = rutaActual("casa");
  const buscado = porId("buscar-casa").value;
  const enLista = ui.casaVista === "lista";
  const dentro = enLista && ruta.length > 0;
  renderizarGastarPrimero();
  if (dentro || (enLista && buscado.trim())) { porId("gastar-primero").hidden = true; }
  pintarSelectorVista();
  pintarBarraDeInventario(dentro ? ruta : []);
  porId("vistas-casa").hidden = dentro;
  porId("casa-buscar").hidden = dentro;
  porId("casa").hidden = !enLista;
  porId("cocina").hidden = enLista;
  if (enLista) {
    renderizarInventario(ruta, buscado);
  } else {
    actualizarCocina(buscado);
  }
  if (porId("casa-producto").open) { pintarPanelCasa(); }
}

function pintarSelectorVista() {
  const botones = porId("vistas-casa").querySelectorAll("button[data-valor]");
  for (let i = 0; i < botones.length; i++) {
    botones[i].setAttribute("aria-pressed", String(botones[i].dataset.valor === ui.casaVista));
  }
}

function alBuscarEnCasa() {
  renderizarCasa();
  if (porId("buscar-casa").value.trim()) { dejarResultadosALaVista(); }
}

/* Si lo encontrado queda por debajo de la pantalla, el buscador sube arriba del todo */
function dejarResultadosALaVista() {
  const zona = porId(ui.casaVista === "lista" ? "casa" : "casa-buscar");
  if (zona.getBoundingClientRect().bottom > porId("contenido").getBoundingClientRect().bottom) {
    porId("casa-buscar").scrollIntoView({ block: "start" });
  }
}

/* ---------- Inventario: qué hay en cada ruta ---------- */
/* "ruta": [zona] o [zona, sección]. Delante lo que antes caduca y al final lo acabado */
function productosDeRuta(ruta) {
  const enZona = productosEnUbicacion(ruta[0], "");
  const productos = [];
  for (let i = 0; i < enZona.length; i++) {
    if (ruta.length === 1 || buscarSeccion(enZona[i].seccion).id === ruta[1]) { productos.push(enZona[i]); }
  }
  return productos.sort(compararEnBalda);
}

/* Las secciones de la zona que tienen algo, en el orden de siempre; ninguna si la zona cabe en una lista */
function seccionesDeZona(zona) {
  const secciones = [];
  if (contarZona(zona) <= MAXIMO_SIN_SECCIONES) { return secciones; }
  for (let i = 0; i < SECCIONES.length; i++) {
    const productos = productosDeRuta([zona, SECCIONES[i].id]);
    if (productos.length > 0) { secciones.push({ id: SECCIONES[i].id, productos: productos }); }
  }
  return secciones;
}

function nombreDeRutaDeCasa(ruta) {
  return ruta.length === 1 ? NOMBRES_ZONA[ruta[0]] : buscarSeccion(ruta[1]).nombre;
}

function productosBuscados(buscado) {
  let encontrados = [];
  for (let i = 0; i < UBICACIONES.length; i++) {
    encontrados = encontrados.concat(productosEnUbicacion(UBICACIONES[i].id, buscado));
  }
  return encontrados;
}

/* ---------- Inventario: pintado ---------- */
/* Mosaico como los de Recetas, con el aviso más urgente de lo que lleva dentro */
function crearMosaicoDeCasa(ruta, total, productos) {
  const valor = ruta.join(SEPARADOR_DE_ZONA);
  const boton = crearBoton("mosaico", "abrirNivelDeCasa", valor);
  boton.append(crear("span", "mosaico-nombre", nombreDeRutaDeCasa(ruta)), crear("span", "mosaico-total", String(total)));
  const avisos = avisosDe(productos);
  if (avisos.length > 0) { boton.appendChild(crearEtiqueta(avisos[0].clase, avisos[0].icono, avisos[0].corto)); }
  const elemento = crear("li");
  elemento.appendChild(boton);
  return elemento;
}

function crearMosaicosDeZonas() {
  const mosaicos = crear("ul", "mosaicos");
  for (let i = 0; i < UBICACIONES.length; i++) {
    const zona = UBICACIONES[i].id;
    mosaicos.appendChild(crearMosaicoDeCasa([zona], contarZona(zona), productosEnUbicacion(zona, "")));
  }
  return mosaicos;
}

function crearMosaicosDeSecciones(zona, secciones) {
  const mosaicos = crear("ul", "mosaicos");
  for (let i = 0; i < secciones.length; i++) {
    const seccion = secciones[i];
    mosaicos.appendChild(crearMosaicoDeCasa([zona, seccion.id], seccion.productos.length, seccion.productos));
  }
  return mosaicos;
}

/* "3 paquetes · Caduca 1 dic", con lo urgente señalado */
function crearResumenDeFila(producto, existencia) {
  const resumen = crear("span", "fila-compacta-meta");
  let queda = nombreEstado(estadoDe(existencia));
  if (producto.cuenta) {
    queda = existencia.cantidad > 0 ?
      textoCantidad({ cantidad: existencia.cantidad, unidad: producto.cuenta.unidad }) : "No queda nada";
  }
  resumen.appendChild(crear("span", "", queda));
  if (existencia.caduca) {
    const urgente = diasHasta(existencia.caduca) <= 1;
    resumen.appendChild(crear("span", urgente ? "inventario-urgente" : "", "· " + textoDeCaducidadDeFila(existencia.caduca)));
  }
  if (pendienteDeProducto(producto.id)) { resumen.appendChild(crear("span", "", "· En la lista")); }
  return resumen;
}

function textoDeCaducidadDeFila(caduca) {
  const plazo = textoPlazoCorto(caduca);
  return diasHasta(caduca) < 0 ? plazo : "Caduca " + minusculaInicial(plazo);
}

/* Una sola acción por fila: lo contado resta uno; lo demás se da por acabado */
function crearAccionDeFila(producto, existencia) {
  if (producto.cuenta) {
    const menos = crearBoton("boton boton-borde inventario-accion", "quedaUnoMenos", producto.id, "−1");
    menos.setAttribute("aria-label", "Queda uno menos de " + producto.nombre);
    menos.disabled = existencia.cantidad <= 0;
    return menos;
  }
  const acabo = crearBoton("boton boton-borde inventario-accion", "marcarEstado", producto.id + ":acabado", "Se acabó");
  acabo.setAttribute("aria-label", "Se acabó: " + producto.nombre);
  acabo.disabled = existencia.estado === "acabado" && Boolean(pendienteDeProducto(producto.id));
  return acabo;
}

/* Tocar la fila abre el producto: +1, eliminar, congelar y, desde "Ver ficha", la fecha y el sitio */
function crearFilaDeInventario(producto) {
  const existencia = existenciaDe(producto.id);
  const abrir = crearBoton("inventario-ficha", "abrirProductoCasa", producto.id);
  const textos = crear("span", "fila-compacta-cuerpo");
  textos.append(crear("span", "fila-compacta-nombre", producto.nombre), crearResumenDeFila(producto, existencia));
  abrir.append(crearMiniatura(producto.seccion, fotoEnListaYCasa(producto)), textos);
  const fila = crear("li", "fila-compacta inventario-fila");
  fila.append(abrir, crearAccionDeFila(producto, existencia));
  return fila;
}

function crearFilasDeInventario(productos) {
  const filas = crear("ul", "filas");
  for (let i = 0; i < productos.length; i++) {
    filas.appendChild(crearFilaDeInventario(productos[i]));
  }
  return filas;
}

function crearContenidoDeRuta(ruta) {
  if (ruta.length === 0) { return crearMosaicosDeZonas(); }
  const secciones = ruta.length === 1 ? seccionesDeZona(ruta[0]) : [];
  if (secciones.length > 0) { return crearMosaicosDeSecciones(ruta[0], secciones); }
  const productos = productosDeRuta(ruta);
  return productos.length > 0 ? crearFilasDeInventario(productos) : crear("p", "vacio", "Nada aquí todavía.");
}

/* Dentro de una zona, el sitio del buscador es para volver */
function pintarBarraDeInventario(ruta) {
  const zona = porId("casa-nivel");
  zona.hidden = ruta.length === 0;
  porId("casa-volver").replaceChildren();
  if (zona.hidden) { return; }
  porId("casa-volver").appendChild(crearBotonDeVolver(nombreDelNivelAnterior("casa", NOMBRE_DE_CASA)));
  const total = ruta.length === 1 ? contarZona(ruta[0]) : productosDeRuta(ruta).length;
  ponerTexto(porId("casa-nivel-titulo"), nombreDeRutaDeCasa(ruta) + " · " + total);
}

/* Con algo escrito en la entrada, una sola lista con lo de todas las zonas */
function renderizarInventario(ruta, buscado) {
  const contenedor = porId("casa");
  contenedor.replaceChildren();
  porId("casa-resultados").hidden = true;
  if (datos.existencias.length === 0) {
    contenedor.appendChild(crearEstadoVacio(ICONO_CASA, "Casa está vacía",
      "Apunta un tique o añade el primer producto.", null));
    ponerTexto(porId("casa-vacio"), "");
    return;
  }
  const buscando = ruta.length === 0 && buscado.trim() !== "";
  const encontrados = buscando ? productosBuscados(buscado) : [];
  contenedor.appendChild(buscando ? crearFilasDeInventario(encontrados) : crearContenidoDeRuta(ruta));
  ponerTexto(porId("casa-vacio"), textoDeCasaSinResultados(buscado, encontrados.length));
}

function textoDeCasaSinResultados(buscado, encontrados) {
  return buscado.trim() && encontrados === 0 ? "No hay nada en casa con ese nombre." : "";
}

function abrirNivelDeCasa(valor) {
  const ruta = valor.split(SEPARADOR_DE_ZONA);
  ocultarAviso();
  entrarEnNivel("casa", ruta, nombreDeRutaDeCasa(ruta));
  porId("casa-nivel-titulo").focus({ preventScroll: true });
}

function abrirAnadirACasa() {
  abrirMenu("menu-anadir-casa", "boton-anadir-casa");
}

function crearBotonFicha(producto, descripcion) {
  const boton = crearBoton("detalle", "abrirFicha", producto.id);
  const texto = crear("span", "texto");
  texto.append(crear("span", "nombre", producto.nombre), crear("span", "meta", descripcion));
  boton.append(crearMiniatura(producto.seccion, fotoEnListaYCasa(producto)), texto);
  return boton;
}

/* ---------- Gastar y reponer de uno en uno ---------- */
function cambiarCantidadEnCasa(productoId, paso) {
  const producto = productoPorId(productoId);
  const existencia = existenciaDe(productoId);
  const copia = iniciarCambio();
  const reposicion = ponerCantidad(existencia, existencia.cantidad + paso);
  terminarCambio();
  const titulo = reposicion ? textoReposicion(reposicion) : textoQuedanDe(producto, existencia);
  const apuntado = Boolean(reposicion) && reposicion.tipo === "apuntado";
  /* El panel tapa el aviso: al apuntarse algo se cierra para que se vea */
  if (apuntado && porId("casa-producto").open) { cerrarPanelCasa(); }
  mostrarAviso(titulo, apuntado ? [lineaPendiente(reposicion.pendiente)] : [], copia);
}

function quedaUnoMenos(productoId) {
  cambiarCantidadEnCasa(productoId, -1);
}

function quedaUnoMas(productoId) {
  cambiarCantidadEnCasa(productoId, 1);
}

/* "Se acabó" apunta el producto en la lista sin duplicarlo */
function marcarEstado(valor) {
  const partes = valor.split(":");
  const producto = productoPorId(partes[0]);
  const existencia = existenciaDe(producto.id);
  const nuevo = partes[1];
  const faltaApuntar = nuevo === "acabado" && !pendienteDeProducto(producto.id);
  if (existencia.estado === nuevo && !faltaApuntar) { return; }
  const copia = iniciarCambio();
  if (nuevo === "acabado") {
    marcarAcabado(existencia);
  } else {
    ponerEstado(existencia, nuevo);
  }
  const linea = faltaApuntar ? lineaPendiente(anadirPendiente(pedidoDe(producto))) : null;
  terminarCambio();
  if (nuevo !== "acabado") { return; }
  if (linea) {
    mostrarAviso("Apuntado en la lista", [linea], copia);
  } else {
    mostrarAviso("Ya estaba en la lista", [producto.nombre], copia);
  }
}
