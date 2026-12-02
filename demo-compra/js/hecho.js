"use strict";
/*
 * "¿Lo habéis hecho?" (sin DOM): lo que cocinar una receta gasta de Casa, lo que hay que volver a apuntar y,
 * solo si se pide, el gasto. La marca "hecho:<fecha>:<comida|receta>" = [si|no, compra, receta] se sincroniza
 * para que el otro móvil no vuelva a preguntar
 */

const COCINADO = "si";
const SIN_COCINAR = "no";
const SIN_GASTO = "-";
const PREFIJO_GASTO_DE_RECETA = "gasto-";
/* Una compra de hasta estos días antes de cocinar puede ser la de la receta */
const DIAS_DE_COMPRA_RECIENTE = 2;
const TIENDA_SIN_SABER = "Otros";
/* Para que 1,999999 unidades no se queden en 1 */
const MARGEN_DE_UNIDADES = 0.01;

/* ---------- La marca ---------- */
function idDeHecho(fecha, sufijo) {
  return PREFIJO_HECHO + fecha + ":" + sufijo;
}

/* { estado, compra: id o null, receta } o null */
function marcaDeHecho(id) {
  const valor = valorDeAjusteDeRecetas(id);
  if (!valor) { return null; }
  return { estado: valor[0], compra: valor[1] === SIN_GASTO ? null : valor[1], receta: valor[2] };
}

function guardarMarcaDeHecho(id, estado, compra, receta) {
  ponerValorEn(datos.ajustesRecetas, id, [estado, compra || SIN_GASTO, receta]);
}

/* La del plato mientras siga siendo la misma receta, o null */
function marcaDePlato(plato) {
  const marca = marcaDeHecho(idDeHecho(plato.fecha, plato.comida));
  return marca && marca.receta === plato.receta ? marca : null;
}

/* Solo se pregunta por los de días ya pasados; las sobras ya se cocinaron otro día */
function faltaPreguntarPorElPlato(plato) {
  return !plato.sobras && plato.fecha < sumarDias(0) && marcaDePlato(plato) === null;
}

function yaConstaCocinado(cocinado) {
  const marca = marcaDeHecho(cocinado.id);
  return marca !== null && marca.estado === COCINADO && marca.receta === cocinado.receta;
}

function marcarSinCocinar(cocinado) {
  guardarMarcaDeHecho(cocinado.id, SIN_COCINAR, null, cocinado.receta);
  olvidarMenuViejo();
}

/* ---------- Qué se ha cocinado ---------- */
/* Un "cocinado" es { id (el de su marca), fecha, receta, personas } */
function cocinadoDePlato(plato) {
  return { id: idDeHecho(plato.fecha, plato.comida), fecha: plato.fecha, receta: plato.receta, personas: plato.personas };
}

/* Una receta cocinada desde su ficha: si está en el menú de hoy, es ese plato (nunca el de sus sobras) */
function cocinadoDeReceta(recetaId, personas) {
  const hoy = sumarDias(0);
  for (let i = 0; i < datos.platos.length; i++) {
    const plato = platoDesdeAjuste(datos.platos[i]);
    if (!plato.sobras && plato.fecha === hoy && plato.receta === recetaId) {
      return Object.assign(cocinadoDePlato(plato), { personas: personas });
    }
  }
  return { id: idDeHecho(hoy, recetaId), fecha: hoy, receta: recetaId, personas: personas };
}

/* ---------- Lo que se gasta de Casa ---------- */
/* Cuánto de la receta es una de las que se cuentan en casa, o null si no se puede restar */
function equivalenciaDeCuenta(ingrediente, existencia, unidad) {
  const cuenta = cuentaDe(existencia);
  if (!cuenta || unidad === "al gusto") { return null; }
  return convertirCantidad(ingrediente, 1, cuenta.unidad, unidad) || null;
}

/* Las piezas se quedan en enteros: media cebolla gastada es una menos */
function cantidadQueQueda(unidad, cantidad) {
  if (UNIDADES_FRACCIONABLES.includes(unidad)) { return Math.max(0, redondear(cantidad)); }
  return Math.max(0, Math.floor(cantidad + MARGEN_DE_UNIDADES));
}

/* Reparte lo que pide la receta entre lo que se puede restar: [{ productoId, queda }] */
function restasDeLinea(linea, existencias) {
  const restas = [];
  let pendiente = linea.cantidad;
  for (let i = 0; i < existencias.length; i++) {
    const equivalencia = equivalenciaDeCuenta(linea.ingrediente, existencias[i], linea.unidad);
    if (equivalencia === null || !(pendiente > 0)) { continue; }
    const usado = Math.min(pendiente, existencias[i].cantidad * equivalencia);
    const queda = cantidadQueQueda(cuentaDe(existencias[i]).unidad, existencias[i].cantidad - usado / equivalencia);
    restas.push({ productoId: existencias[i].productoId, queda: queda });
    pendiente -= usado;
  }
  return restas;
}

/*
 * Lo de la receta que hay en casa: { linea, preguntar, restas, productos, acaba }. "preguntar": no se puede
 * restar y solo cabe decir si se ha acabado
 */
function pasoDeCasa(linea, existencias) {
  const restas = restasDeLinea(linea, existencias);
  const productos = [];
  for (let i = 0; i < existencias.length; i++) {
    productos.push(existencias[i].productoId);
  }
  let acaba = restas.length === existencias.length;
  for (let i = 0; i < restas.length; i++) {
    acaba = acaba && restas[i].queda === 0;
  }
  let seCuenta = false;
  for (let i = 0; i < existencias.length; i++) {
    seCuenta = seCuenta || equivalenciaDeCuenta(linea.ingrediente, existencias[i], linea.unidad) !== null;
  }
  return { linea: linea, preguntar: !seCuenta, restas: restas, productos: productos, acaba: acaba };
}

function cuentaParaCocinar(linea) {
  return linea.estado !== "basico" && !linea.opcional;
}

function planDeCasa(lineas, casa) {
  const plan = [];
  for (let i = 0; i < lineas.length; i++) {
    const existencias = cuentaParaCocinar(lineas[i]) ? casa[lineas[i].id] : [];
    if (existencias.length > 0) { plan.push(pasoDeCasa(lineas[i], existencias)); }
  }
  return plan;
}

/* Lo que no había nada en casa */
function lineasQueNoHabia(lineas, casa) {
  const faltaban = [];
  for (let i = 0; i < lineas.length; i++) {
    if (cuentaParaCocinar(lineas[i]) && casa[lineas[i].id].length === 0) { faltaban.push(lineas[i]); }
  }
  return faltaban;
}

/* ---------- El gasto ---------- */
/* Lo que costaba lo que faltaba y, si no faltaba nada, lo que vale lo gastado; null si no se sabe */
function importeEstimado(evaluacion) {
  const importe = evaluacion.compras > 0 ? evaluacion.compras : evaluacion.usas;
  return evaluacion.conPrecios && importe > 0 ? redondearCentimos(importe) : null;
}

/* "elegido": el nombre de una tienda, comparar o "" */
function tiendaDelGasto(elegido, reparto) {
  if (elegido === SUPER_COMPARAR) {
    return reparto && reparto.cadenas.length === 1 ? tiendaDeCadena(reparto.cadenas[0]) : TIENDA_SIN_SABER;
  }
  return elegido || TIENDA_SIN_SABER;
}

function llevaAlgunoDeLosProductos(compra, productos) {
  for (let i = 0; i < compra.lineas.length; i++) {
    if (posicionPor(productos, "id", compra.lineas[i].productoId) >= 0) { return true; }
  }
  return false;
}

/* La compra reciente que trae al menos la mitad de esos ingredientes, o null */
function compraQueLoCubre(lineas, fecha) {
  const porNombre = productosPorSuNombre();
  const desde = sumarDias(-DIAS_DE_COMPRA_RECIENTE, fecha);
  for (let i = 0; i < datos.compras.length; i++) {
    const compra = datos.compras[i];
    const dia = textoDeFecha(new Date(compra.fecha));
    /* Ni demasiado antigua ni posterior al día del plato: una compra de después no pudo usarse */
    if (dia < desde || dia > fecha) { continue; }
    let cubiertos = 0;
    for (let j = 0; j < lineas.length; j++) {
      const productos = productosDeIngrediente(lineas[j].ingrediente, porNombre);
      if (llevaAlgunoDeLosProductos(compra, productos)) { cubiertos++; }
    }
    if (cubiertos > 0 && cubiertos * 2 >= lineas.length) { return compra; }
  }
  return null;
}

function lineasDelGasto(lineas, faltaban) {
  if (faltaban.length > 0) { return faltaban; }
  const todas = [];
  for (let i = 0; i < lineas.length; i++) {
    if (cuentaParaCocinar(lineas[i])) { todas.push(lineas[i]); }
  }
  return todas;
}

/* Todo lo que hace falta para preguntar: { cocinado, plan, faltaban, importe, tienda, cubierta } */
function proponerHecho(cocinado, precios, elegido) {
  /* Aquí no se sugiere nada: lo cocinado se resta de lo que hubiera, caducado incluido */
  const casa = existenciasPorIngrediente(INGREDIENTES_DE_RECETA);
  const evaluacion = evaluarReceta(recetaPorId(cocinado.receta), cocinado.personas, casa, precios);
  const faltaban = lineasQueNoHabia(evaluacion.lineas, casa);
  return {
    cocinado: cocinado, plan: planDeCasa(evaluacion.lineas, casa), faltaban: faltaban,
    importe: importeEstimado(evaluacion), tienda: tiendaDelGasto(elegido, evaluacion.reparto),
    cubierta: compraQueLoCubre(lineasDelGasto(evaluacion.lineas, faltaban), cocinado.fecha)
  };
}

/* ---------- Guardar ---------- */
/* Si se resta de casa, lo que se queda sin nada. "acabados": ids de ingrediente que se ha dicho que se acaban */
function pasosQueSeAcaban(plan, acabados) {
  const pasos = [];
  for (let i = 0; i < plan.length; i++) {
    const seAcaba = plan[i].preguntar ? acabados.includes(plan[i].linea.id) : plan[i].acaba;
    if (seAcaba) { pasos.push(plan[i]); }
  }
  return pasos;
}

/* Lo que se apuntaría en la lista: una unidad de lo que se acaba y lo que no había */
function articulosQueSeAcaban(propuesta, eleccion) {
  const articulos = [];
  const pasos = eleccion.restar ? pasosQueSeAcaban(propuesta.plan, eleccion.acabados) : [];
  for (let i = 0; i < pasos.length; i++) {
    const linea = pasos[i].linea;
    articulos.push({ id: linea.id, ingrediente: linea.ingrediente, unidad: linea.unidad, falta: 0, envases: 1 });
  }
  return articulos.concat(propuesta.faltaban);
}

/*
 * Con "apuntar", lo que cruza el mínimo se trata como siempre (puede apuntarse solo); sin ello, la lista no
 * se toca
 */
function dejarCantidad(existencia, cantidad, apuntar) {
  if (apuntar) {
    ponerCantidad(existencia, cantidad);
    return;
  }
  existencia.cantidad = cantidad;
  if (cantidad === 0) { ponerCaducidad(existencia, null, false); }
}

function acabarExistencia(existencia, apuntar) {
  if (cuentaDe(existencia)) {
    dejarCantidad(existencia, 0, apuntar);
  } else {
    marcarAcabado(existencia);
  }
}

function restarPaso(paso, acabados, apuntar) {
  if (paso.preguntar) {
    for (let i = 0; i < paso.productos.length && acabados.includes(paso.linea.id); i++) {
      const existencia = existenciaDe(paso.productos[i]);
      if (existencia) { acabarExistencia(existencia, apuntar); }
    }
    return;
  }
  for (let i = 0; i < paso.restas.length; i++) {
    const existencia = existenciaDe(paso.restas[i].productoId);
    if (existencia) { dejarCantidad(existencia, paso.restas[i].queda, apuntar); }
  }
}

/* El id sale de la marca: si dos móviles apuntan lo mismo a la vez, es una sola compra */
function idDeGasto(cocinado) {
  return PREFIJO_GASTO_DE_RECETA + cocinado.id.slice(PREFIJO_HECHO.length).split(":").join("-");
}

function apuntarGastoDeReceta(cocinado, importe, tienda) {
  const id = idDeGasto(cocinado);
  if (!buscarPorId(datos.compras, id)) {
    const fecha = cocinado.fecha === sumarDias(0) ? new Date(HOY).toISOString() : fechaDeCompra(cocinado.fecha);
    insertarCompra({ id: id, fecha: fecha, tienda: tienda, quien: ui.usuario, ticket: importe, lineas: [] });
  }
  return id;
}

/*
 * eleccion: { restar, apuntar, importe (null: sin gasto), acabados: [ids] }. El cambio y el Deshacer los pone
 * quien llama. Devuelve los textos para el aviso
 */
function guardarHecho(propuesta, eleccion) {
  const textos = [];
  const enLaLista = datos.pendientes.length;
  if (eleccion.restar && propuesta.plan.length > 0) {
    for (let i = 0; i < propuesta.plan.length; i++) {
      restarPaso(propuesta.plan[i], eleccion.acabados, eleccion.apuntar);
    }
    textos.push("Restado de Casa");
  }
  if (eleccion.apuntar) { apuntarArticulos(articulosPorApuntar(articulosQueSeAcaban(propuesta, eleccion)), ""); }
  /* Cuenta también lo que se ha apuntado solo al restar de casa */
  if (datos.pendientes.length > enLaLista) { textos.push("A la lista: " + (datos.pendientes.length - enLaLista)); }
  let compra = null;
  if (eleccion.importe !== null) {
    compra = apuntarGastoDeReceta(propuesta.cocinado, eleccion.importe, propuesta.tienda);
    textos.push("En Gastos: " + formatearPrecio(eleccion.importe));
  }
  guardarMarcaDeHecho(propuesta.cocinado.id, COCINADO, compra, propuesta.cocinado.receta);
  olvidarMenuViejo();
  return textos;
}

/* ---------- Gasto de receta y tique: nunca las dos veces ---------- */
function mismaTienda(primera, segunda) {
  return primera === segunda || primera === TIENDA_SIN_SABER || segunda === TIENDA_SIN_SABER;
}

/* [{ marcaId, marca, compra }] de los gastos apuntados desde una receta ese día en ese súper */
function gastosDeRecetaDe(fecha, tienda) {
  const gastos = [];
  for (let i = 0; i < datos.ajustesRecetas.length; i++) {
    const id = datos.ajustesRecetas[i].id;
    if (!id.startsWith(PREFIJO_HECHO)) { continue; }
    const marca = marcaDeHecho(id);
    const compra = marca.compra ? buscarPorId(datos.compras, marca.compra) : null;
    /* Solo un gasto creado al cocinar (por su id): un tique sin líneas reconocidas nunca se sustituye */
    if (compra && String(compra.id).startsWith(PREFIJO_GASTO_DE_RECETA) && compra.lineas.length === 0 &&
        textoDeFecha(new Date(compra.fecha)) === fecha &&
        mismaTienda(compra.tienda, tienda)) {
      gastos.push({ marcaId: id, marca: marca, compra: compra });
    }
  }
  return gastos;
}

/* El tique ocupa el sitio de lo apuntado desde las recetas */
function sustituirGastosDeReceta(gastos, compraNueva) {
  for (let i = 0; i < gastos.length; i++) {
    quitarPorId(datos.compras, gastos[i].compra.id);
    guardarMarcaDeHecho(gastos[i].marcaId, gastos[i].marca.estado, compraNueva, gastos[i].marca.receta);
  }
}

/* El nombre de la receta desde la que se apuntó esa compra, o "" */
function recetaDeGasto(compraId) {
  for (let i = 0; i < datos.ajustesRecetas.length; i++) {
    const id = datos.ajustesRecetas[i].id;
    if (!id.startsWith(PREFIJO_HECHO) || marcaDeHecho(id).compra !== compraId) { continue; }
    const receta = recetaPorId(marcaDeHecho(id).receta);
    return receta ? receta.nombre : "";
  }
  return "";
}
