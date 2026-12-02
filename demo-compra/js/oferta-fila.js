"use strict";
/*
 * La fila corta de una oferta o de un precio: nombre, súper, lo que cuesta, lo que sale por litro, kilo o
 * unidad y, como mucho, una etiqueta si la promo cambia el precio. Todo lo demás va en la hoja de detalle.
 */

/* La clave de una fila dice de dónde sale: oferta de la familia, de fuera o precio visto */
const FILA_FAMILIAR = "f";
const FILA_EXTERNA = "x";
const FILA_VISTA = "v";
const SEPARADOR_DE_TIPO = ":";
const SEPARADOR_DE_VISTO = "|";

/* ---------- Textos del precio (sin DOM) ---------- */
function textoPorMedidaCorto(valor, contenido) {
  return textoImportePorMedida({ importe: precioPorMedida(valor, contenido), medida: contenido.medida });
}

/* "3x2", "2ª ud" o null, según el tipo de promo o, si no lo trae, según lo que diga su texto */
function etiquetaDeCantidad(promo, texto) {
  if (promo.tipoPromo === "nxm" && promo.lleva) { return promo.lleva + "x" + promo.paga; }
  if (promo.tipoPromo === "segunda") { return "2ª ud"; }
  /* "6x1 l" es un formato, no una promo */
  const nxm = /\b([2-9])\s?x\s?([1-9])\b(?!\s?(?:g|kg|l|ml|cl)\b)/i.exec(texto);
  if (nxm) { return nxm[1] + "x" + nxm[2]; }
  return /2\.?\s?ª|segunda/i.test(texto) ? "2ª ud" : null;
}

/* La única etiqueta de la fila, o null. "sinCalcular": hay promo pero no se sabe en cuánto queda el precio */
function etiquetaDePrecio(promo, texto, sinCalcular) {
  const partes = [];
  const cantidad = etiquetaDeCantidad(promo, texto);
  if (cantidad) { partes.push(cantidad); }
  if (promo.soloClub || /club/i.test(texto)) {
    partes.push("Club");
  } else if (promo.soloOnline || /online/i.test(texto)) {
    partes.push("Online");
  }
  if (partes.length === 0 && sinCalcular) { partes.push("Promo"); }
  return partes.length > 0 ? partes.join(" ") : null;
}

function textoUnidadDeCalculo(calculo) {
  if (calculo.porMedida) { return textoImportePorMedida(calculo.porMedida); }
  return calculo.porUnidadDelPack === null ? null : formatearPrecio(calculo.porUnidadDelPack) + "/ud";
}

/*
 * El cálculo de un envase suelto, sin la promo, cuando hay que comprar varias y el precio de la web es el de
 * uno solo; si no se sabe, null
 */
function calculoSinPromo(item) {
  const exigeVarias = Boolean(item.calculo) && item.calculo.comprar > 1;
  if (!exigeVarias || item.precioDe !== "unidad") { return null; }
  return calcularPromo(Object.assign({}, item, { tipoPromo: "precio", lleva: null }));
}

/* { importe, unidad }. Si la promo no se puede calcular, solo el precio de la web: no se inventa nada */
function preciosDeCalculo(item, calculo) {
  if (!calculo) { return { importe: item.precio ? formatearPrecio(item.precio) : null, unidad: null }; }
  /* Al peso variable no hay precio total: manda el del kilo */
  if (calculo.unidad === null) { return { importe: textoUnidadDeCalculo(calculo), unidad: null }; }
  return { importe: formatearPrecio(calculo.unidad), unidad: textoUnidadDeCalculo(calculo) };
}

/*
 * "dudoso": antiguo; se enseña con "≈" y en color suave. "comprar": cuántas pide la promo. "efectivo": el
 * precio a la vista solo vale comprando esas. "comprandoVarias": si el precio a la vista es el de una suelta, a
 * cuánto sale cada una comprando esas
 */
function resumenDeItem(item) {
  const suelto = calculoSinPromo(item);
  const comprar = item.calculo ? item.calculo.comprar : 1;
  const texto = (item.textoPromo || "") + " " + (item.etiqueta || "");
  const hayPromo = item.origen === "web" && Boolean(item.textoPromo) && item.tipoPromo !== "precio";
  /* La promo no está en el precio a la vista: tiene que decirlo una etiqueta */
  const sinAplicar = hayPromo && (!item.calculo || suelto !== null);
  return Object.assign(preciosDeCalculo(item, suelto || item.calculo), {
    dudoso: esAntiguo(item.capturado), etiqueta: etiquetaDePrecio(item, texto, sinAplicar),
    comprar: comprar, efectivo: comprar > 1 && suelto === null,
    comprandoVarias: suelto && item.calculo.unidad !== null ? formatearPrecio(item.calculo.unidad) : null
  });
}

/* La que viene de una promo que pide varias guarda el precio al que sale cada una */
function resumenDeOfertaFamiliar(oferta) {
  const hayPrecio = oferta.precio !== null;
  const comprar = oferta.lleva || 1;
  return {
    importe: hayPrecio ? formatearPrecio(oferta.precio) : null,
    unidad: hayPrecio && oferta.contenido ? textoPorMedidaCorto(oferta.precio, oferta.contenido) : null,
    dudoso: false, etiqueta: etiquetaDePrecio(oferta, oferta.condicion || "", !hayPrecio),
    comprar: comprar, efectivo: hayPrecio && comprar > 1
  };
}

/* Un precio de tique o apuntado a mano, tal como lo da filasDeProducto */
function resumenDeVisto(fila) {
  return {
    importe: formatearPrecio(fila.valor),
    unidad: fila.contenido ? textoPorMedidaCorto(fila.valor, fila.contenido) : null,
    dudoso: fila.antiguo, etiqueta: null, comprar: 1, efectivo: false
  };
}

/*
 * "comprando N" o null. Se dice si el precio a la vista solo vale así o si se ha ordenado o comparado por lo
 * que sale comprando varias; en ese caso, si a la vista está el de una suelta, se añade a cuánto sale cada una
 */
function textoDeCantidadExigida(resumen, porEfectivo) {
  const hayQueDecirlo = resumen.comprar > 1 && (resumen.efectivo || porEfectivo);
  if (!hayQueDecirlo) { return null; }
  const cadaUna = porEfectivo && resumen.comprandoVarias ? ": " + resumen.comprandoVarias + "/ud" : "";
  return "comprando " + resumen.comprar + cadaUna;
}

/* ---------- Filas (sin DOM): { clave, nombre, tienda, resumen, foto, porEfectivo, sinMarca } ---------- */
function filaDeOfertaFamiliar(oferta) {
  return {
    clave: FILA_FAMILIAR + SEPARADOR_DE_TIPO + oferta.id, nombre: oferta.nombre, tienda: oferta.tienda,
    resumen: resumenDeOfertaFamiliar(oferta)
  };
}

function filaDeItemExterno(item) {
  return {
    clave: FILA_EXTERNA + SEPARADOR_DE_TIPO + item.clave, nombre: item.nombre, tienda: item.tienda,
    resumen: resumenDeItem(item), foto: urlDeFoto(item), fotoDelProducto: urlCompartidaDeCatalogo(item)
  };
}

function filaDePrecioVisto(producto, visto) {
  return {
    clave: FILA_VISTA + SEPARADOR_DE_TIPO + producto.id + SEPARADOR_DE_VISTO + visto.tienda,
    nombre: producto.nombre, tienda: visto.tienda, resumen: resumenDeVisto(visto), fotoDelProducto: fotoDe(producto)
  };
}

/* ---------- Pantalla ---------- */
/* Lo que cuesta y, debajo, lo que sale por medida */
function crearPrecioDeFila(resumen) {
  const precio = crear("span", resumen.dudoso ? "fila-compacta-precio precio-dudoso" : "fila-compacta-precio");
  if (resumen.importe) {
    const aproximado = resumen.dudoso ? "≈ " : "";
    precio.appendChild(crear("span", "fila-compacta-importe", aproximado + resumen.importe));
  }
  if (resumen.unidad) { precio.appendChild(crear("span", "fila-compacta-unidad", resumen.unidad)); }
  return precio;
}

function anadirEtiquetaYCantidad(contenedor, resumen, porEfectivo) {
  if (resumen.etiqueta) { contenedor.appendChild(crear("span", "etiqueta etiqueta-promo", resumen.etiqueta)); }
  const cantidad = textoDeCantidadExigida(resumen, porEfectivo);
  if (cantidad) { contenedor.appendChild(crear("span", "", cantidad)); }
}

/* El botón entero abre el detalle */
function crearBotonDeFila(fila) {
  const boton = crearBoton("fila-compacta oferta-fila", "abrirDetalleOferta", fila.clave);
  const cuerpo = crear("span", "fila-compacta-cuerpo");
  const meta = crear("span", "fila-compacta-meta");
  if (!fila.sinMarca) { meta.appendChild(crearMarcaTienda(fila.tienda, true)); }
  anadirEtiquetaYCantidad(meta, fila.resumen, fila.porEfectivo);
  cuerpo.append(crear("span", "fila-compacta-nombre", fila.nombre), meta);
  const foto = crearFotoPreferida(fila.fotoDelProducto, fila.foto, LADO_DE_FOTO_EN_FILA);
  if (foto) { boton.appendChild(foto); }
  boton.appendChild(cuerpo);
  if (fila.resumen.importe || fila.resumen.unidad) { boton.appendChild(crearPrecioDeFila(fila.resumen)); }
  return boton;
}

function crearFilaDeOferta(fila) {
  const elemento = crear("li");
  elemento.appendChild(crearBotonDeFila(fila));
  return elemento;
}
