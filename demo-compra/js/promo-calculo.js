"use strict";
/*
 * Precio efectivo de una oferta de fuera: lo que se paga llevando lo que pide, entre lo que se lleva (sin DOM).
 * Ante la duda no se calcula y solo se enseña el texto de la promo.
 */

/*
 * Qué parte del precio que enseña la web se paga de verdad por unidad, o null si no se sabe. Hace falta
 * saber si ese precio es el de una unidad suelta ("unidad") o ya cuenta la promo ("final")
 */
function parteQueSePaga(promo) {
  if (promo.tipoPromo === "precio" || promo.precioDe === "final") { return 1; }
  if (promo.tipoPromo === "descuento") {
    if (promo.precioDe === "unidad") { return 1 - promo.pct / 100; }
    /* Si la web enseña el precio de antes, el que muestra al lado ya está rebajado */
    return promo.precioAntes > promo.precio ? 1 : null;
  }
  if (promo.precioDe !== "unidad") { return null; }
  if (promo.tipoPromo === "nxm") { return promo.paga / promo.lleva; }
  return promo.tipoPromo === "segunda" ? (2 - promo.pct / 100) / 2 : null;
}

/* El ahorro en tanto por ciento, o null. De un precio rebajado solo se sabe si consta el de antes */
function ahorroDePromo(promo, parte) {
  if (parte < 1) { return Math.round((1 - parte) * 100); }
  if (promo.precioAntes > promo.precio) { return Math.round((1 - promo.precio / promo.precioAntes) * 100); }
  if (promo.tipoPromo === "nxm") { return Math.round((1 - promo.paga / promo.lleva) * 100); }
  return promo.tipoPromo === "segunda" ? Math.round(promo.pct / 2) : null;
}

/* Con el contenido sale del precio efectivo; si no, se ajusta el que dé la web */
function porMedidaEfectivo(promo, unidad, parte) {
  if (promo.contenido && unidad !== null) {
    return { importe: unidad / promo.contenido.cantidad, medida: promo.contenido.medida };
  }
  return promo.porMedida ? { importe: promo.porMedida.importe * parte, medida: promo.porMedida.medida } : null;
}

/*
 * { unidad, porUnidadDelPack, porMedida, comprar, ahorro } o null. "unidad" es lo que cuesta cada artículo
 * (el pack entero, si es un pack) y vale null cuando el peso es variable
 */
function calcularPromo(promo) {
  if (!promo.tipoPromo || promo.mezclable || promo.variosPrecios) { return null; }
  const conPrecio = promo.precio > 0 && !promo.pesoVariable;
  if (!conPrecio && !(promo.pesoVariable && promo.porMedida)) { return null; }
  const parte = parteQueSePaga(promo);
  if (parte === null) { return null; }
  const unidad = conPrecio ? promo.precio * parte : null;
  return {
    unidad: unidad,
    porUnidadDelPack: unidad !== null && promo.unidades > 1 ? unidad / promo.unidades : null,
    porMedida: porMedidaEfectivo(promo, unidad, parte),
    comprar: promo.lleva || 1,
    ahorro: ahorroDePromo(promo, parte)
  };
}
