"use strict";
/*
 * Comparar precios: la pestaña, con lo justo de cada producto, y las filas de lo que ha visto la familia, sus
 * ofertas y las de las webs, que se enseñan en la hoja de equivalentes. "Más barato" solo se dice entre precios
 * de la misma medida y con condiciones que la familia cumple.
 */

/* Lo que se está buscando o por qué no se ha podido, por producto */
const avisosDeParecidos = {};

/* ---------- Filas de un producto ---------- */
function detalleDeFila(fila, medida) {
  const partes = [];
  if (fila.oferta) {
    partes.push("oferta, " + textoFinDeOferta(fila.oferta));
    if (fila.oferta.condicion) { partes.push(fila.oferta.condicion); }
  } else if (fila.externa) {
    const origen = fila.externa.inventado ? "Ejemplo inventado" : "OpenCesta, ODbL (precio web)";
    partes.push(origen, "zona " + fila.externa.zona, "del " + diaYMesDe(fila.fecha));
  } else if (fila.valor === null) {
    partes.push("solo visto en oferta");
  } else {
    if (fila.antiguo) { partes.push("antiguo"); }
    partes.push("visto el " + diaYMesDe(fila.fecha));
    if (fila.formato) { partes.push(fila.formato); }
  }
  if (fila.valor !== null && !fila.contenido) {
    partes.push("falta el contenido: no se compara");
  } else if (medida !== null && fila.contenido && fila.contenido.medida !== medida) {
    partes.push("otra medida: no se compara");
  }
  if (fila.promocion) {
    partes.push("visto en oferta el " + diaYMesDe(fila.promocion.fecha) + " (" +
      textoPrecioDeVenta(fila.promocion.precio, fila.unidad) + ")");
  }
  return partes.join(" · ");
}

/* Lo de la familia y, aparte y señalado, el precio de OpenCesta de lo vinculado (que nunca se guarda) */
function filasParaComparar(productoId) {
  const producto = productoPorId(productoId);
  const filas = filasDeProducto(productoId).concat(filasExternasDeProducto(productoId));
  const marcadas = [];
  for (let i = 0; i < filas.length; i++) {
    marcadas.push({ fila: filas[i], identidad: identidadDeFila(filas[i], producto) });
  }
  const unicas = sinPreciosRepetidos(marcadas);
  const resultado = [];
  for (let i = 0; i < unicas.length; i++) {
    resultado.push(unicas[i].fila);
  }
  return resultado;
}

/* "Más barato por kg", "por L" o "por ud" */
function textoDeMasBarato(medida) {
  return "Más barato por " + MEDIDA_EN_PRECIO[medida];
}

function rotuloDeBarata(comparacion) {
  const texto = textoDeMasBarato(comparacion.medida);
  return esEmpate(comparacion) ? "Empate: m" + texto.slice(1) : texto;
}

/* Las baratas primero: [{ fila, rotulo }] */
function filasOrdenadas(comparacion) {
  const ordenadas = [];
  for (let i = 0; i < comparacion.baratas.length; i++) {
    ordenadas.push({ fila: comparacion.baratas[i], rotulo: rotuloDeBarata(comparacion) });
  }
  for (let i = 0; i < comparacion.resto.length; i++) {
    ordenadas.push({ fila: comparacion.resto[i], rotulo: null });
  }
  return ordenadas;
}

/* La foto de una fila como las de filasDeProducto: solo la tienen los precios de súper */
function urlDeFotoDeFila(fila) {
  return fila.externa ? fila.externa.foto : null;
}

/* Los precios propios de la familia llevan la foto de su producto */
function fotoDelProductoDeFila(fila, productoId) {
  return fila.externa ? null : fotoDe(productoPorId(productoId));
}

/* ---------- Nombre y tamaño de una fila ---------- */
/* Hasta esta diferencia, dos tamaños son el mismo: el de las webs sale de un precio por medida redondeado */
const DIFERENCIA_DE_TAMANO = 0.02;
/* Con menos, redondear el precio por medida al céntimo cambia demasiado el tamaño calculado */
const IMPORTE_QUE_DA_TAMANO = 1;
const SIN_TAMANO = "tamaño sin indicar";

/* Los precios vistos no tienen nombre propio: son el producto de la familia */
function nombreDeFila(fila, producto) {
  if (fila.oferta) { return fila.oferta.nombre; }
  return fila.externa ? fila.externa.nombre : producto.nombre;
}

function esMismoTamano(uno, otro) {
  return uno.medida === otro.medida &&
    Math.abs(uno.cantidad - otro.cantidad) <= DIFERENCIA_DE_TAMANO * Math.max(uno.cantidad, otro.cantidad);
}

/* El de una web: el que dice su nombre o, si no, el calculado cuando es de fiar; null si no se sabe */
function contenidoALaVista(fila) {
  if (!fila.externa || !fila.contenido) { return fila.contenido; }
  const leido = leerContenidoDePack(fila.externa.nombre) || leerContenido(fila.externa.nombre);
  if (leido && esMismoTamano(leido, fila.contenido)) { return leido; }
  return precioPorMedida(fila.valor, fila.contenido) >= IMPORTE_QUE_DA_TAMANO ? fila.contenido : null;
}

/* En centilitros lo que no llega al litro; lo demás, como en los catálogos */
function textoDeEnvase(contenido) {
  const centilitros = contenido.cantidad * 100;
  const enCentilitros = contenido.medida === "litro" && contenido.cantidad < 1 &&
    Math.abs(centilitros - Math.round(centilitros)) < 0.2;
  return enCentilitros ? Math.round(centilitros) + " cl" : textoDeTamano(contenido);
}

/* "12 × 33 cl" si el texto dice cuántos trae; si no, el total */
function textoDeTamanoDeFila(contenido, texto) {
  if (!contenido) { return SIN_TAMANO; }
  const unidades = unidadesDelEnvase(texto).unidades;
  const delPack = leerContenidoDePack(texto);
  if (unidades > 1 && contenido.medida !== "ud" && delPack && esMismoTamano(delPack, contenido)) {
    return unidades + " × " + textoDeEnvase({ cantidad: contenido.cantidad / unidades, medida: contenido.medida });
  }
  return textoDeEnvase(contenido);
}

/* El nombre de lo que cuesta ese precio y cuánto trae. El formato del tique manda si dice el tamaño */
function lineaDeProducto(fila, producto) {
  const nombre = nombreDeFila(fila, producto);
  const texto = fila.formato && leerContenido(fila.formato) ? fila.formato : nombre;
  return nombre + " · " + textoDeTamanoDeFila(contenidoALaVista(fila), texto);
}

/* ---------- Filas repetidas ---------- */
/*
 * Entre dos iguales se queda la que compite; si compiten las dos o ninguna, la de la fuente que va antes y, en
 * la misma, la más reciente
 */
const PUESTO_DE_FUENTE = { oferta: 0, familia: 1, web: 2 };

/* { tienda, valor, contenido, nombre, fuente, fecha, compite } de una fila como las de filasDeProducto */
function identidadDeFila(fila, producto) {
  const fuente = fila.oferta ? "oferta" : fila.externa ? "web" : "familia";
  return {
    tienda: fila.tienda, valor: fila.valor, contenido: fila.contenido, fuente: fuente,
    nombre: normalizar(nombreDeFila(fila, producto)), fecha: fila.oferta ? fila.oferta.creada : fila.fecha,
    compite: compite(fila)
  };
}

function compararPreferencia(primera, segunda) {
  return Number(segunda.identidad.compite) - Number(primera.identidad.compite) ||
    PUESTO_DE_FUENTE[primera.identidad.fuente] - PUESTO_DE_FUENTE[segunda.identidad.fuente] ||
    String(segunda.identidad.fecha || "").localeCompare(String(primera.identidad.fecha || ""));
}

/* Misma tienda, mismo precio y mismo tamaño. Sin tamaño solo se sabe que es lo mismo si se llama igual */
function cuestaYTraeLoMismo(una, otra) {
  if (una.tienda !== otra.tienda || una.valor === null || otra.valor === null ||
    redondearCentimos(una.valor) !== redondearCentimos(otra.valor)) { return false; }
  if (una.contenido && otra.contenido) { return esMismoTamano(una.contenido, otra.contenido); }
  return !una.contenido && !otra.contenido && una.nombre === otra.nombre;
}

/* En un grupo no caben dos nombres de la misma fuente: son productos distintos que cuestan igual */
function cabeEnGrupo(grupo, identidad) {
  for (let i = 0; i < grupo.length; i++) {
    if (grupo[i].fuente === identidad.fuente && grupo[i].nombre !== identidad.nombre) { return false; }
  }
  return cuestaYTraeLoMismo(grupo[0], identidad);
}

function grupoDondeCabe(grupos, identidad) {
  for (let i = 0; i < grupos.length; i++) {
    if (cabeEnGrupo(grupos[i], identidad)) { return grupos[i]; }
  }
  return null;
}

/* De [{ identidad, ... }], una por cada precio repetido, sin cambiar el orden */
function sinPreciosRepetidos(marcadas) {
  const porPreferencia = marcadas.slice().sort(compararPreferencia);
  const grupos = [];
  const elegidas = new Set();
  for (let i = 0; i < porPreferencia.length; i++) {
    const grupo = grupoDondeCabe(grupos, porPreferencia[i].identidad);
    if (grupo) {
      grupo.push(porPreferencia[i].identidad);
    } else {
      grupos.push([porPreferencia[i].identidad]);
      elegidas.add(porPreferencia[i]);
    }
  }
  const unicas = [];
  for (let i = 0; i < marcadas.length; i++) {
    if (elegidas.has(marcadas[i])) { unicas.push(marcadas[i]); }
  }
  return unicas;
}

/* ---------- Pestaña Comparar ---------- */
/* Sin precios en dos súper, interesa si está en la lista, vigilado o con algún precio, para compararlo */
function esParaComparar(producto, tienda) {
  if (tienda !== TODOS) { return tiendasDeFilas(filasParaComparar(producto.id)).includes(tienda); }
  return Boolean(pendienteDeProducto(producto.id)) || Boolean(producto.vigilado) ||
    preciosDeProducto(producto.id).length > 0;
}

function productosDeLaPestanaComparar(tienda) {
  const productos = productosComparables(tienda, filasParaComparar);
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (!producto.retirado && !productos.includes(producto) && esParaComparar(producto, tienda)) {
      productos.push(producto);
    }
  }
  return productos.sort(compararParaComparar);
}

/* La tienda, lo que sale por medida y lo que cuesta */
function crearTiendaYPrecio(fila) {
  const linea = crear("span", "fila-compacta-meta");
  linea.appendChild(crearMarcaTienda(fila.tienda, true));
  if (fila.valor !== null) {
    const resumen = resumenDeVisto(fila);
    if (resumen.unidad) { linea.appendChild(crear("span", "fila-precio-medida", resumen.unidad)); }
    linea.appendChild(crear("span", "", (resumen.dudoso ? "≈ " : "") + resumen.importe));
  }
  if (fila.oferta) { anadirEtiquetaYCantidad(linea, resumenDeOfertaFamiliar(fila.oferta), true); }
  return linea;
}

function crearPrecioComparado(producto, entrada) {
  const fila = entrada.fila;
  const boton = crearBoton("fila-precio", "compararProducto", producto.id);
  boton.dataset.foco = ["compararProducto", producto.id, fila.tienda, Boolean(fila.externa), Boolean(fila.oferta)].join("-");
  const delProducto = fotoDelProductoDeFila(fila, producto.id);
  const foto = crearFotoPreferida(delProducto, urlDeFotoDeFila(fila), LADO_DE_FOTO_EN_COMPARACION);
  if (foto) { boton.appendChild(foto); }
  const cuerpo = crear("span", "fila-compacta-cuerpo");
  cuerpo.append(crear("span", "fila-precio-nombre", lineaDeProducto(fila, producto)), crearTiendaYPrecio(fila));
  if (entrada.rotulo) { cuerpo.appendChild(crear("span", "etiqueta rotulo-barato", entrada.rotulo)); }
  boton.appendChild(cuerpo);
  const elemento = crear("li", entrada.rotulo ? "mas-barato" : "");
  elemento.appendChild(boton);
  return elemento;
}

function crearParecido(producto, item) {
  const elemento = crear("li", "parecido");
  elemento.appendChild(crearBotonDeFila(filaDeItemExterno(item)));
  if (esPedidoDeSku(item.cadena, item.sku)) {
    const usar = crearBoton("boton boton-borde parecido-usar", "esEsteParecido",
      [producto.id, item.cadena, item.sku].join(SEPARADOR_DE_VISTO), "Es este");
    usar.setAttribute("aria-label", "Es este: " + item.nombre + " en " + item.tienda);
    elemento.appendChild(usar);
  }
  return elemento;
}

function crearBotonDeParecidos(producto) {
  const zona = crear("div", "parecidos");
  const boton = crearBoton("boton boton-borde boton-ancho", "pedirParecidos", producto.id, "Buscar precios parecidos");
  boton.setAttribute("aria-label", "Buscar precios parecidos a " + producto.nombre);
  const aviso = crear("p", "meta", avisosDeParecidos[producto.id] || "");
  aviso.setAttribute("role", "status");
  zona.append(boton, aviso);
  return zona;
}

/* El bloque aparte con lo hallado o el botón para buscarlo; null si ya está vinculado */
function crearZonaDeParecidos(producto) {
  const precios = parecidosGuardados(producto);
  if (!precios) { return producto.enlacesExternos ? null : crearBotonDeParecidos(producto); }
  const zona = crear("div", "parecidos");
  zona.appendChild(crear("h4", "", "Parecidos (sin confirmar)"));
  const items = itemsParecidos(producto, precios);
  if (items.length === 0) {
    zona.appendChild(crear("p", "meta", "No hay parecidos."));
    return zona;
  }
  const lista = crear("ul", "filas");
  for (let i = 0; i < items.length; i++) {
    lista.appendChild(crearParecido(producto, items[i]));
  }
  zona.appendChild(lista);
  return zona;
}

function crearComparacion(producto) {
  const tarjeta = crear("li", "comparacion");
  const titulo = crear("h3");
  titulo.appendChild(crearBoton("enlace", "abrirFicha", producto.id, producto.nombre));
  const ordenadas = filasOrdenadas(compararFilas(filasParaComparar(producto.id)));
  const lista = crear("ul", "precios-comparados");
  for (let i = 0; i < ordenadas.length; i++) {
    lista.appendChild(crearPrecioComparado(producto, ordenadas[i]));
  }
  const comparar = crearBoton("boton boton-borde boton-ancho", "compararProducto", producto.id, "Comparar súper");
  comparar.setAttribute("aria-label", "Comparar " + producto.nombre + " en los súper");
  tarjeta.append(titulo, lista, comparar);
  return tarjeta;
}

const ICONO_COMPARAR = "M4 7h13M13 3l4 4-4 4M20 17H7M11 13l-4 4 4 4";

function renderizarComparacion() {
  asegurarCatalogos();
  const productos = productosDeLaPestanaComparar(ui.ofertasTienda);
  const contenedor = porId("comparar");
  contenedor.replaceChildren();
  if (productos.length === 0) {
    contenedor.appendChild(crearEstadoVacio(ICONO_COMPARAR, "Aún no hay precios que comparar",
      "Salen al guardar un tique o al apuntar un precio desde la ficha de un producto.",
      crearBoton("boton boton-borde", "abrirTique", undefined, "Apuntar tique")));
    return;
  }
  const lista = crear("ul", "comparaciones");
  const visibles = Math.min(productos.length, ui.comparacionesVisibles);
  for (let i = 0; i < visibles; i++) {
    lista.appendChild(crearComparacion(productos[i]));
  }
  contenedor.appendChild(lista);
  if (productos.length > visibles) {
    const mas = crearBoton("boton boton-borde boton-ancho separado", "verMasComparaciones", undefined,
      "Ver " + COMPARACIONES_POR_TANDA + " más");
    mas.dataset.foco = "verMasComparaciones";
    contenedor.appendChild(mas);
  }
}

function verMasComparaciones() {
  ui.comparacionesVisibles += COMPARACIONES_POR_TANDA;
  renderizar();
}

async function pedirParecidos(productoId) {
  const producto = productoPorId(productoId);
  if (!producto) { return; }
  avisosDeParecidos[productoId] = "Buscando…";
  renderizar();
  avisosDeParecidos[productoId] = await buscarParecidosDe(producto);
  repintarExterno();
}

/* Lo confirma la familia: se vincula igual que desde la ficha */
function esEsteParecido(valor) {
  const partes = valor.split(SEPARADOR_DE_VISTO);
  cambiarEnlace(partes[0], partes[1], partes[2], "Vinculado");
}

/* ---------- Hoja de una oferta de fuera: filas (sin DOM) ---------- */
/* { tienda, origen, detalle, precios: [textos], porMedida, comprar, condiciones, compite, foto } */
function filaComparableDeItem(item) {
  const calculo = item.calculo;
  const porMedida = calculo ? calculo.porMedida : null;
  const precios = [];
  if (calculo && calculo.unidad !== null) {
    if (calculo.porUnidadDelPack !== null) {
      precios.push("Pack " + formatearPrecio(calculo.unidad), formatearPrecio(calculo.porUnidadDelPack) + "/ud");
    } else {
      precios.push(formatearPrecio(calculo.unidad) + " el envase");
    }
  } else if (!calculo) {
    precios.push(item.textoPromo || "Sin precio");
    if (item.precio) { precios.push("en la web: " + formatearPrecio(item.precio)); }
  }
  const condiciones = condicionesDeItem(item);
  if (item.textoPromo && calculo) { condiciones.unshift(item.textoPromo); }
  const competidora = Boolean(porMedida) && cumpleCondiciones(item, item.tienda);
  return {
    tienda: item.tienda, origen: item.origen === "web" ? "Oferta de la web" : "Precio web", detalle: textoFuente(item),
    foto: urlDeFoto(item),
    precios: precios, porMedida: porMedida, comprar: calculo ? calculo.comprar : null, condiciones: condiciones,
    compite: competidora,
    identidad: identidadDeItem(item, competidora)
  };
}

function identidadDeItem(item, compiteEnLaHoja) {
  const valor = item.calculo ? item.calculo.unidad : null;
  const porMedida = item.calculo ? item.calculo.porMedida : null;
  return {
    tienda: item.tienda, valor: valor, fuente: "web", nombre: normalizar(item.nombre), fecha: item.capturado,
    contenido: valor !== null && porMedida ? { cantidad: valor / porMedida.importe, medida: porMedida.medida } : null,
    compite: compiteEnLaHoja
  };
}

/* Un precio visto o una oferta de la familia, tal como los da filasDeProducto */
function filaComparableDeFamilia(fila, producto) {
  const porMedida = fila.valor !== null && fila.contenido ?
    { importe: precioPorMedida(fila.valor, fila.contenido), medida: fila.contenido.medida } : null;
  const oferta = fila.oferta;
  const condiciones = [];
  if (oferta && oferta.condicion) { condiciones.push(oferta.condicion); }
  if (oferta && oferta.soloClub) { condiciones.push("Solo " + TARJETAS_DE_SUPER[fila.tienda]); }
  if (oferta && oferta.limite) { condiciones.push("máx. " + oferta.limite); }
  return {
    tienda: fila.tienda, origen: oferta ? "Oferta de la familia" : "Visto por la familia",
    detalle: oferta ? textoFinDeOferta(oferta) : "visto el " + diaYMesDe(fila.fecha) + (fila.antiguo ? " · antiguo" : ""),
    precios: fila.valor === null ? ["Sin precio"] : [textoPrecioDeVenta(fila.valor, fila.unidad || "ud")],
    porMedida: porMedida, comprar: (oferta && oferta.lleva) || null, condiciones: condiciones,
    compite: Boolean(porMedida) && !fila.antiguo && cumpleCondiciones(oferta || {}, fila.tienda),
    identidad: identidadDeFila(fila, producto)
  };
}

/* Con producto de la familia, todo lo suyo; sin él, solo la oferta de la que se parte */
function filasParaLaHoja(item, producto) {
  const filas = [];
  if (!producto) { return [filaComparableDeItem(item)]; }
  const deFamilia = filasDeProducto(producto.id);
  for (let i = 0; i < deFamilia.length; i++) {
    filas.push(filaComparableDeFamilia(deFamilia[i], producto));
  }
  const deFuera = itemsDeProducto(producto.id);
  for (let i = 0; i < deFuera.length; i++) {
    if (!ofertaQueSustituye(deFuera[i])) { filas.push(filaComparableDeItem(deFuera[i])); }
  }
  return sinPreciosRepetidos(filas);
}

/* Primero por medida (en el orden de siempre) y dentro de ella de menor a mayor; lo que no tiene, al final */
function compararFilasDeHoja(primera, segunda) {
  if (!primera.porMedida || !segunda.porMedida) { return Number(!primera.porMedida) - Number(!segunda.porMedida); }
  return MEDIDAS.indexOf(primera.porMedida.medida) - MEDIDAS.indexOf(segunda.porMedida.medida) ||
    primera.porMedida.importe - segunda.porMedida.importe;
}

function medidasDeHoja(filas) {
  const medidas = [];
  for (let i = 0; i < filas.length; i++) {
    if (filas[i].porMedida) { medidas.push(filas[i].porMedida.medida); }
  }
  return medidas;
}

/* Marca "barata" en las que ganan en su medida, si en ella hay al menos dos tiendas que comparar */
function marcarMasBaratas(filas) {
  const medidas = medidasDeHoja(filas);
  for (let m = 0; m < MEDIDAS.length; m++) {
    const rivales = [];
    for (let i = 0; i < filas.length; i++) {
      if (filas[i].compite && filas[i].porMedida.medida === MEDIDAS[m]) { rivales.push(filas[i]); }
    }
    if (tiendasDeFilas(rivales).length < 2 || !seComparaEnMedida(MEDIDAS[m], medidas)) { continue; }
    let minimo = rivales[0].porMedida.importe;
    for (let i = 1; i < rivales.length; i++) {
      minimo = Math.min(minimo, rivales[i].porMedida.importe);
    }
    for (let i = 0; i < rivales.length; i++) {
      rivales[i].barata = rivales[i].porMedida.importe - minimo < DIFERENCIA_DE_EMPATE - 1e-9;
    }
  }
  return filas.sort(compararFilasDeHoja);
}

/* ---------- Hoja de una oferta de fuera: pantalla ---------- */
function crearFilaDeHoja(fila) {
  const elemento = crear("li", fila.barata ? "fila-comparada mas-barato" : "fila-comparada");
  if (fila.barata) {
    elemento.appendChild(crear("span", "rotulo-barato", textoDeMasBarato(fila.porMedida.medida)));
  }
  const principal = crear("span", "fila-comparada-precio");
  principal.appendChild(crearMarcaTienda(fila.tienda, true));
  if (fila.porMedida) { principal.appendChild(crear("span", "precio", textoImportePorMedida(fila.porMedida))); }
  const precios = fila.precios.slice();
  if (fila.comprar > 1) { precios.push("comprando " + fila.comprar); }
  elemento.append(principal, crear("p", "", precios.join(" · ")));
  if (fila.condiciones.length > 0) { elemento.appendChild(crear("p", "oferta-condicion", fila.condiciones.join(" · "))); }
  elemento.appendChild(crear("p", "meta", fila.origen + " · " + fila.detalle));
  anadirFotoAFilaDeHoja(elemento, fila.foto);
  return elemento;
}
