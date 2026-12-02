"use strict";
/* La hoja de detalle: lo que no cabe en la fila (de dónde sale, de cuándo es, condiciones) y qué hacer con ella */

const NOTA_PRECIO_NORMAL = "Precio de la tienda en línea, no es una oferta; puede llevar alguna rebaja. " +
  "No hay catálogo de Carrefour.";

/* ---------- Piezas comunes ---------- */
function crearBotonDeDetalle(accion, valor, texto) {
  return crearBoton("boton boton-borde boton-ancho", accion, valor, texto);
}

/* El botón principal de la hoja */
function crearBotonDeAnadir(accion, valor) {
  return crearBoton("boton boton-primario boton-ancho", accion, valor, "Añadir a la lista");
}

function textosQueHay(textos) {
  const llenos = [];
  for (let i = 0; i < textos.length; i++) {
    if (textos[i]) { llenos.push(textos[i]); }
  }
  return llenos;
}

/* Si en la búsqueda a la vista es la más barata de su grupo, se dice aquí */
function textosDeSerLaMasBarata(esEsta) {
  const resultado = ui.busqueda && ui.busqueda.resultado;
  if (!resultado) { return []; }
  const grupos = [
    ["La oferta más barata", resultado.ofertas.principales],
    ["En las tiendas en línea, lo más bajo", resultado.precios.principales]
  ];
  for (let i = 0; i < grupos.length; i++) {
    const barata = laMasBarata(grupos[i][1]);
    if (barata && esEsta(barata)) {
      return [textoDeLaMasBarata(grupos[i][0], barata),
        "Solo compiten precios de la misma medida, sin condiciones de club o web que no cumpláis."];
    }
  }
  return [];
}

/* ---------- Oferta de la familia ---------- */
function detalleDeOfertaFamiliar(id) {
  const oferta = buscarPorId(datos.ofertas, id);
  if (!oferta) { return null; }
  const antes = oferta.precioAntes === null ? null : "Antes " + formatearPrecio(oferta.precioAntes);
  const fila = filaDeOfertaFamiliar(oferta);
  const varias = fila.resumen.efectivo ?
    textoComprandoVarias(fila.resumen.comprar, oferta.precio, fila.resumen.unidad) : null;
  function esEsta(candidato) { return Boolean(candidato.oferta) && candidato.oferta.id === oferta.id; }
  const botones = [crearBotonDeAnadir("anadirOferta", oferta.id)];
  const enlazado = Boolean(oferta.productoId) && Boolean(productoPorId(oferta.productoId));
  botones.push(enlazado ? crearBotonDeDetalle("compararProducto", oferta.productoId, "Comparar") :
    crearBotonDeDetalle("compararOferta", oferta.id, "Comparar"));
  botones.push(crearBotonDeDetalle("editarOferta", oferta.id, "Editar"));
  return {
    fila: fila, botones: botones, cita: null,
    textos: textosQueHay([
      antes, oferta.condicion, varias, textoFinDeOferta(oferta), oferta.autor && "La apuntó " + nombreDe(oferta.autor),
      oferta.origenExterno && "Cambiada por la familia: sustituye a la de la web."
    ]).concat(textosDeSerLaMasBarata(esEsta))
  };
}

/* ---------- Oferta o precio de fuera ---------- */
function esPrecioNormal(item) {
  return item.origen === "opencesta" && item.precioAntes === null;
}

/* Cuántas hay que comprar, lo que se paga en total y a cuánto sale cada una */
function textoComprandoVarias(comprar, cadaUna, porMedida) {
  const medida = porMedida ? " (" + porMedida + ")" : "";
  return "Comprando " + comprar + " pagas " + formatearPrecio(cadaUna * comprar) + " en total: sale a " +
    formatearPrecio(cadaUna) + " cada una" + medida + ".";
}

function textoDeCalculo(item) {
  const calculo = item.calculo;
  if (!calculo) { return "No se puede calcular en cuánto queda con la promo."; }
  if (calculo.comprar === 1) { return null; }
  const porMedida = calculo.porMedida ? textoImportePorMedida(calculo.porMedida) : null;
  /* Al peso variable no se sabe cuánto sumará */
  if (calculo.unidad === null) { return "Comprando " + calculo.comprar + " sale a " + porMedida + "."; }
  return textoComprandoVarias(calculo.comprar, calculo.unidad, porMedida);
}

/* Con quién coincide solo por el nombre, o null */
function textoDeCoincidencia(item) {
  const secciones = clasificarItems([item]);
  const entrada = secciones.lista.concat(secciones.interesan, secciones.resto)[0];
  return entrada && entrada.porNombre ? "Coincide por nombre con «" + entrada.porNombre.nombre + "»" : null;
}

/* Añadir, comparar, editarla (o apuntarla como oferta) y lo de no volver a verla */
function botonesDeItem(item) {
  const producto = productoDeItem(item);
  ui.externa = { item: item, ocultables: opcionesDeOcultar(item, producto) };
  const botones = [
    crearBotonDeAnadir("anadirResultado", item.clave),
    crearBotonDeDetalle("abrirComparar", item.clave, "Comparar"),
    crearBotonDeDetalle("editarExterna", undefined, esPrecioNormal(item) ? "Apuntar como oferta" : "Editar")
  ];
  for (let i = 0; i < ui.externa.ocultables.length; i++) {
    botones.push(crearBotonDeDetalle("ocultarInteres", String(i), ui.externa.ocultables[i][2]));
  }
  if (item.marca && !tieneInteres("marca", claveDeMarca(item.marca), VALOR_PREFERIR)) {
    botones.push(crearBotonDeDetalle("preferirMarca", undefined, "Preferir la marca " + item.marca));
  }
  return botones;
}

function detalleDeItemExterno(clave) {
  const item = itemPorClave(clave);
  if (!item) { return null; }
  function esEsta(candidato) { return Boolean(candidato.item) && candidato.item.clave === item.clave; }
  const publicacion = respuestaGuardada().respuesta.publicacion;
  return {
    item: item, fila: filaDeItemExterno(item), botones: botonesDeItem(item),
    cita: item.origen === "opencesta" ? textoCitaDeOpenCesta(publicacion) : null,
    textos: textosQueHay([
      item.textoPromo, textoDeCalculo(item), textoDetalleDePrecio(item), condicionesDeItem(item).join(" · "),
      textoDeCoincidencia(item), item.hastaReal && textoFinDeOferta(item), textoFuente(item),
      esPrecioNormal(item) && NOTA_PRECIO_NORMAL
    ]).concat(textosDeSerLaMasBarata(esEsta))
  };
}

/* ---------- Precio visto por la familia ---------- */
function detalleDePrecioVisto(valor) {
  const partes = valor.split(SEPARADOR_DE_VISTO);
  const producto = productoPorId(partes[0]);
  const vistas = producto ? filasVistas(producto.id) : [];
  const visto = vistas[posicionPor(vistas, "tienda", partes[1])];
  if (!visto) { return null; }
  return {
    fila: filaDePrecioVisto(producto, visto), cita: null, productoId: producto.id,
    textos: [detalleDeFila(visto, null), "Precio visto por la familia; puede haber cambiado."],
    botones: [
      crearBotonDeAnadir("anadirVisto", producto.id),
      crearBotonDeDetalle("compararProducto", producto.id, "Comparar"),
      crearBotonDeDetalle("fichaDesdeDetalle", producto.id, "Ver la ficha del producto")
    ]
  };
}

/* ---------- Pantalla ---------- */
const DETALLES_POR_TIPO = {
  [FILA_FAMILIAR]: detalleDeOfertaFamiliar, [FILA_EXTERNA]: detalleDeItemExterno, [FILA_VISTA]: detalleDePrecioVisto
};

/* El que está a la vista, para repintar su foto */
const detalleAbierto = { detalle: null };

/* El producto de la familia o el del catálogo del súper; null si no admite foto compartida */
function objetivoDeFotoDeDetalle(detalle) {
  if (detalle.productoId) { return { productoId: detalle.productoId }; }
  const item = detalle.item;
  const objetivo = item ? { catalogo: { cadena: item.cadena, sku: item.sku, ean: item.ean } } : null;
  return objetivo && claveNueva(objetivo) ? objetivo : null;
}

function repintarFotoDeDetalle() {
  const detalle = detalleAbierto.detalle;
  const zona = porId("detalle-oferta-foto");
  if (!detalle || !zona) { return; }
  const objetivo = fotosCompartidas() ? objetivoDeFotoDeDetalle(detalle) : null;
  const producto = detalle.productoId ? productoPorId(detalle.productoId) : null;
  const delProducto = producto ? fotoDe(producto) :
    (objetivo && urlCompartidaDe(objetivo)) || detalle.fila.fotoDelProducto;
  /* Sin foto, el hueco es el botón de añadirla */
  const sobraElHueco = objetivo !== null && !delProducto && !detalle.fila.foto;
  const foto = sobraElHueco ? null : crearFotoDeDetalle(detalle.fila.foto, detalle.fila.nombre, delProducto);
  const piezas = foto ? [foto] : [];
  if (objetivo) { piezas.push(crearBloqueDeFoto(objetivo)); }
  zona.replaceChildren(...piezas);
}

function pintarDetalle(detalle) {
  porId("detalle-oferta-titulo").textContent = detalle.fila.nombre;
  const resumen = crear("div", "detalle-resumen");
  resumen.appendChild(crearMarcaTienda(detalle.fila.tienda, true));
  if (detalle.fila.resumen.importe || detalle.fila.resumen.unidad) {
    resumen.appendChild(crearPrecioDeFila(detalle.fila.resumen));
  }
  const zonaDeFoto = crear("div");
  zonaDeFoto.id = "detalle-oferta-foto";
  detalleAbierto.detalle = detalle;
  const piezas = [zonaDeFoto, resumen];
  const anterior = crearZonaDePrecioAnterior(detalle.item);
  if (anterior) { piezas.push(anterior); }
  for (let i = 0; i < detalle.textos.length; i++) {
    piezas.push(crear("p", "detalle-texto", detalle.textos[i]));
  }
  if (detalle.cita) { piezas.push(crear("p", "nota separado", detalle.cita)); }
  porId("detalle-oferta-cuerpo").replaceChildren(...piezas);
  repintarFotoDeDetalle();
  porId("detalle-oferta-botones").replaceChildren(...detalle.botones);
}

function abrirDetalleOferta(clave) {
  const corte = clave.indexOf(SEPARADOR_DE_TIPO);
  const detalle = DETALLES_POR_TIPO[clave.slice(0, corte)](clave.slice(corte + 1));
  if (!detalle) { return; }
  ocultarAviso();
  pintarDetalle(detalle);
  porId("detalle-oferta").showModal();
}

/* Antes de cambiar algo se cierra: el aviso para deshacer quedaría tapado */
function cerrarDetalle() {
  if (porId("detalle-oferta").open) { cerrarHoja("detalle-oferta"); }
}

function fichaDesdeDetalle(productoId) {
  cerrarDetalle();
  abrirFicha(productoId);
}
