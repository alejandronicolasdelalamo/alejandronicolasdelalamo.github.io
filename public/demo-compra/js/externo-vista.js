"use strict";
/* Pantalla de las ofertas de fuera: sus textos, las listas por tandas, ocultar, lo oculto y sus ajustes */

const OFERTAS_POR_TANDA = 20;
const DIAS_PUBLICACION_VIEJA = 10;
/* Las de la demo pública son inventadas y tienen que decirlo */
const FUENTE_INVENTADA = "ejemplo";
/* El litro con mayúscula, para que no parezca un uno */
const MEDIDA_A_LA_VISTA = { kg: "kg", litro: "L", ud: "ud" };

/* ---------- Textos de una oferta ---------- */
function textoImportePorMedida(porMedida) {
  return formatearPrecio(porMedida.importe) + "/" + MEDIDA_A_LA_VISTA[porMedida.medida];
}

/* La línea de debajo: lo que cuesta cada pack o unidad y, si consta, lo de antes */
function textoDetalleDePrecio(item) {
  const partes = [];
  const calculo = item.calculo;
  if (calculo && calculo.comprar > 1) {
    /* Lo que sale comprando varias se dice aparte */
  } else if (calculo && calculo.porUnidadDelPack !== null) {
    partes.push("Pack " + formatearPrecio(calculo.unidad), formatearPrecio(calculo.porUnidadDelPack) + "/ud");
  } else if (calculo && calculo.unidad !== null && calculo.porMedida) {
    partes.push(formatearPrecio(calculo.unidad) + " el envase");
  } else if (!calculo && item.precio) {
    partes.push("Precio en la web: " + formatearPrecio(item.precio));
  }
  if (item.precioAntes) { partes.push("antes " + formatearPrecio(item.precioAntes)); }
  return partes.join(" · ");
}

/* De dónde sale y de cuándo es */
function textoFuente(item) {
  if (item.fuente === FUENTE_INVENTADA) { return "Ejemplo inventado · del " + diaYMesDe(item.capturado); }
  if (item.origen === "opencesta") {
    return "OpenCesta, ODbL · " + item.tienda + " (zona " + item.zona + ") · " + diaYMesDe(item.capturado);
  }
  const visto = "Web " + item.tienda + " · vista el " + diaYMesDe(item.capturado);
  return item.hastaReal ? visto : visto + " · puede haber cambiado";
}

function condicionesDeItem(item) {
  const condiciones = [];
  if (item.soloClub) { condiciones.push("Solo " + TARJETAS_DE_SUPER[item.tienda]); }
  if (item.soloOnline) { condiciones.push("Solo online"); }
  if (item.limite) { condiciones.push("máx. " + item.limite); }
  /* La etiqueta de la web, si no dice ya lo mismo */
  const repetida = item.etiqueta && ((item.soloClub && /club/i.test(item.etiqueta)) ||
    (item.soloOnline && /online/i.test(item.etiqueta)));
  if (item.etiqueta && !repetida) { condiciones.push(item.etiqueta); }
  return condiciones;
}

/* ---------- Listas ---------- */
/* Las primeras y un botón para ver más: nada queda plegado */
function crearListaPaginada(clave, nombre, entradas, crearElemento, deEntrada) {
  const trozo = crear("div");
  const lista = crear("ul", "filas");
  const visibles = Math.min(entradas.length, ui.verOfertas[clave] || deEntrada);
  for (let i = 0; i < visibles; i++) {
    lista.appendChild(crearElemento(entradas[i]));
  }
  trozo.appendChild(lista);
  if (entradas.length > visibles) {
    const quedan = entradas.length - visibles;
    const mas = crearBoton("boton boton-borde boton-ancho separado", "verMasExternas", clave, "Ver más (" + quedan + ")");
    mas.setAttribute("aria-label", "Ver más de " + nombre + " (quedan " + quedan + ")");
    trozo.appendChild(mas);
  }
  return trozo;
}

/* En Para ti y Todas, de fuera solo lo que es oferta: el precio normal de lo vinculado no sale */
function ofertasDeFueraDelFiltro() {
  const items = itemsDeLaPestana();
  const ofertas = [];
  for (let i = 0; i < items.length; i++) {
    const delFiltro = ui.ofertasTienda === TODOS || items[i].tienda === ui.ofertasTienda;
    if (delFiltro && !esPrecioNormal(items[i])) { ofertas.push(items[i]); }
  }
  return ofertas;
}

/* Si las webs llevan días sin revisarse, una línea que lo dice; si no, null */
function textoDePublicacionVieja() {
  const publicacion = respuestaGuardada().respuesta.publicacion;
  if (!publicacion || diasDesde(publicacion.creado) <= DIAS_PUBLICACION_VIEJA) { return null; }
  return "Webs sin revisar hace " + diasDesde(publicacion.creado) + " días.";
}

/* La licencia de OpenCesta pide que se la cite donde se usan sus datos */
function textoCitaDeOpenCesta(publicacion) {
  const fuentes = (publicacion && publicacion.fuentes) || [];
  const fuente = fuentes[posicionPor(fuentes, "id", "opencesta")];
  if (!fuente) { return null; }
  const zonas = [];
  for (let i = 0; i < CADENAS_EXTERNAS.length; i++) {
    const zona = fuente.zonas[CADENAS_EXTERNAS[i].id];
    if (zona) { zonas.push(CADENAS_EXTERNAS[i].tienda + " " + zona.zona + ", " + diaYMesDe(zona.fecha)); }
  }
  return "Precios de OpenCesta, ODbL (tiendas en línea). Zona y fecha: " + zonas.join("; ") + ".";
}

/* Solo si la familia ha ocultado algo */
function renderizarBotonDeOcultadas() {
  const ocultas = interesesOcultos().length;
  const boton = porId("boton-ocultadas");
  boton.hidden = ocultas === 0;
  boton.textContent = "Ocultadas (" + ocultas + ")";
}

/* Cuando llegan datos nuevos: solo se repinta su zona, sin mover la pantalla ni perder el foco */
function repintarExterno() {
  repintarEquivalentesAbiertos();
  const vista = vistaActual();
  if (vista === "ajustes") { return; }
  /* Recetas usa el mismo catálogo, y la Lista y Casa las fotos de lo vinculado: se repintan enteras */
  if (vista !== "ofertas") {
    renderizar();
    return;
  }
  const principal = porId("contenido");
  const posicion = principal.scrollTop;
  const zona = porId(ui.busqueda ? "ofertas-resultados" : "ofertas-normal");
  const clave = zona.contains(document.activeElement) ? document.activeElement.dataset.foco : null;
  if (ui.busqueda) {
    renderizarBusqueda();
  } else {
    renderizarVistaDePrecios();
  }
  principal.scrollTop = posicion;
  const mismo = clave ? controlConClave(controlesDisponibles(zona), clave) : null;
  if (mismo) { mismo.focus({ preventScroll: true }); }
}

/* [filas de entrada, filas que añade cada "Ver más"] según de qué lista sea */
function tandasDe(clave) {
  if (clave.startsWith(PREFIJO_DE_PAGINAS_DE_BUSQUEDA)) { return [RESULTADOS_DE_ENTRADA, OFERTAS_POR_TANDA]; }
  if (clave.startsWith(PREFIJO_DE_PAGINAS_DE_CATALOGO)) { return [FILAS_DE_CATALOGO_POR_TANDA, FILAS_DE_CATALOGO_POR_TANDA]; }
  return [FILAS_DE_OFERTAS_DE_ENTRADA, OFERTAS_POR_TANDA];
}

function verMasExternas(clave) {
  const tandas = tandasDe(clave);
  ui.verOfertas[clave] = (ui.verOfertas[clave] || tandas[0]) + tandas[1];
  renderizar();
}

/* Las listas cuya clave empieza así vuelven a su primera tanda */
function olvidarPaginas(prefijo) {
  const claves = Object.keys(ui.verOfertas);
  for (let i = 0; i < claves.length; i++) {
    if (claves[i].startsWith(prefijo)) { delete ui.verOfertas[claves[i]]; }
  }
}

/* ---------- Ocultar y editar ---------- */
function nombreDeSeccion(id) {
  return buscarSeccion(id).nombre;
}

/* [objetivo, clave, texto del botón, nombre para "Ocultadas"] de lo que se puede ocultar */
function opcionesDeOcultar(item, producto) {
  const opciones = [producto ? ["producto", producto.id, "No me interesa este producto", producto.nombre] :
    ["promo", item.clave, "No me interesa este producto", item.nombre]];
  if (item.marca) {
    opciones.push(["marca", claveDeMarca(item.marca), "No me interesa la marca " + item.marca, "Marca " + item.marca]);
  }
  const seccion = seccionDeItem(item, producto);
  if (seccion !== SIN_CLASIFICAR) {
    opciones.push(["seccion", seccion, "No me interesa la sección " + nombreDeSeccion(seccion),
      "Sección " + nombreDeSeccion(seccion)]);
  }
  return opciones;
}

/* Cambiarla crea (o abre) la oferta de la familia que la sustituye; la subida semanal no la toca */
function editarExterna() {
  const item = ui.externa.item;
  cerrarDetalle();
  const anterior = buscarPorId(datos.ofertas, idDeOfertaNueva({ origenExterno: item.clave }));
  if (anterior && ofertaVigente(anterior)) {
    abrirHojaDeOferta(anterior);
  } else {
    abrirHojaDeOferta(borradorDeItem(item, productoDeItem(item)));
  }
}

/* Cierra el detalle, apunta la preferencia y deja deshacerla */
function guardarPreferencia(objetivo, clave, valor, nombre, titulo) {
  cerrarDetalle();
  const copia = iniciarCambio();
  ponerInteres(objetivo, clave, valor, nombre);
  terminarCambio();
  enfocarEncabezado();
  mostrarAviso(titulo, [nombre], copia);
}

function ocultarInteres(posicion) {
  const opcion = ui.externa.ocultables[Number(posicion)];
  guardarPreferencia(opcion[0], opcion[1], VALOR_OCULTAR, opcion[3], "Oculto para la familia");
}

function preferirMarca() {
  const marca = ui.externa.item.marca;
  guardarPreferencia("marca", claveDeMarca(marca), VALOR_PREFERIR, "Marca " + marca, "Marca preferida");
}

/* ---------- Ocultadas ---------- */
function pintarOcultadas() {
  const ocultos = interesesOcultos();
  const filas = [];
  for (let i = 0; i < ocultos.length; i++) {
    const nombre = ocultos[i].nombre || ocultos[i].clave;
    const fila = crear("li", "oculta");
    const boton = crearBoton("boton boton-borde", "recuperarOculta", ocultos[i].id, "Recuperar");
    boton.setAttribute("aria-label", "Recuperar " + nombre);
    fila.append(crear("strong", "", nombre), crear("p", "meta", "Lo ocultó " + (ocultos[i].autor ? nombreDe(ocultos[i].autor) : "la familia")), boton);
    filas.push(fila);
  }
  porId("ocultadas-lista").replaceChildren(...filas);
}

function abrirOcultadas() {
  ocultarAviso();
  pintarOcultadas();
  porId("ocultadas").showModal();
}

function recuperarOculta(id) {
  iniciarCambio();
  quitarPorId(datos.intereses, id);
  terminarCambio();
  if (interesesOcultos().length === 0) {
    cerrarHoja("ocultadas");
    enfocarEncabezado();
  } else {
    pintarOcultadas();
    porId("ocultadas-lista").querySelector("button").focus();
  }
}

/* ---------- Ajustes ---------- */
function crearInterruptor(texto, atributo, valor, marcado) {
  const etiqueta = crear("label", "interruptor", texto);
  const control = crear("input");
  control.type = "checkbox";
  control.setAttribute("role", "switch");
  control.dataset[atributo] = valor;
  control.checked = marcado;
  etiqueta.appendChild(control);
  const fila = crear("li");
  fila.appendChild(etiqueta);
  return fila;
}

function renderizarAjustesDeOfertas() {
  const tarjetas = [];
  const nombres = Object.values(TARJETAS_DE_SUPER);
  for (let i = 0; i < nombres.length; i++) {
    tarjetas.push(crearInterruptor(nombres[i], "tarjeta", nombres[i], tarjetasDeFamilia().includes(nombres[i])));
  }
  porId("ajustes-tarjetas").replaceChildren(...tarjetas);
  const preferidos = [];
  for (let i = 0; i < CADENAS_EXTERNAS.length; i++) {
    const tienda = CADENAS_EXTERNAS[i].tienda;
    preferidos.push(crearInterruptor(tienda, "preferido", tienda, tieneInteres("tienda", tienda, VALOR_PREFERIR)));
  }
  porId("ajustes-preferidos").replaceChildren(...preferidos);
}

function alCambiarAjusteDeOfertas(control) {
  const tarjeta = control.dataset.tarjeta;
  const tienda = control.dataset.preferido;
  iniciarCambio();
  if (tarjeta) {
    ponerTarjeta(tarjeta, control.checked);
  } else if (control.checked) {
    ponerInteres("tienda", tienda, VALOR_PREFERIR, tienda);
  } else {
    quitarPorId(datos.intereses, idDeInteres("tienda", tienda));
  }
  terminarCambio();
  const atributo = tarjeta ? "tarjeta" : "preferido";
  document.querySelector("[data-" + atributo + '="' + (tarjeta || tienda) + '"]').focus();
}
