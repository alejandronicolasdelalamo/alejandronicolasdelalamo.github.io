"use strict";
/* Cuántos hay en casa de cada producto, estado derivado y reposición automática (sin DOM) */

/* ---------- Configuración de lo que se cuenta ---------- */
function crearCuenta(unidad, porCompra, minimo) {
  return { unidad: unidad, porCompra: porCompra, minimo: minimo, reponer: null, auto: true };
}

/* Cuenta con la que se empieza si el usuario decide contar algo que no se contaba */
function cuentaBasica(unidad) {
  const entera = UNIDADES_FRACCIONABLES.includes(unidad) ? "ud" : unidad;
  return crearCuenta(entera, 1, MINIMO_HABITUAL);
}

/* null: no se cuenta. Manda la tabla y, si no, no se cuenta lo que va al peso o a granel */
function cuentaPorDefecto(nombre, unidad) {
  const normal = normalizar(nombre);
  let mejor = null;
  for (let i = 0; i < CUENTA_POR_DEFECTO.length; i++) {
    const clave = CUENTA_POR_DEFECTO[i][0];
    if ((mejor === null || clave.length > mejor[0].length) && nombraLoPrincipal(normal, clave)) { mejor = CUENTA_POR_DEFECTO[i]; }
  }
  if (mejor === null) { return UNIDADES_FRACCIONABLES.includes(unidad) ? null : cuentaBasica(unidad); }
  return mejor.length > 1 ? crearCuenta(mejor[1], mejor[2], mejor[3]) : null;
}

/* Cantidad que representa un estado puesto a mano */
function cantidadSegunEstado(cuenta, estado) {
  if (estado === "acabado") { return 0; }
  return estado === "poco" ? cuenta.minimo : cuenta.minimo + MARGEN_HAY;
}

/* ---------- Estado de una existencia ---------- */
function cuentaDe(existencia) {
  return productoPorId(existencia.productoId).cuenta;
}

function estadoDe(existencia) {
  const cuenta = cuentaDe(existencia);
  if (!cuenta) { return existencia.estado; }
  if (existencia.cantidad <= 0) { return "acabado"; }
  return existencia.cantidad <= cuenta.minimo ? "poco" : "hay";
}

function porEncimaDelMinimo(existencia) {
  const cuenta = cuentaDe(existencia);
  return Boolean(cuenta) && existencia.cantidad > cuenta.minimo;
}

/* Lo que vuelve a haber deja de constar como tirado */
function olvidarTirado(existencia) {
  if (existencia.tirado) { delete existencia.tirado; }
}

/* El estado de lo que no se cuenta */
function ponerEstado(existencia, estado) {
  existencia.estado = estado;
  if (estado !== "acabado") { olvidarTirado(existencia); }
}

/* Coloca un estado sin disparar la reposición */
function fijarEstado(existencia, estado) {
  const cuenta = cuentaDe(existencia);
  if (!cuenta) {
    ponerEstado(existencia, estado);
    return;
  }
  existencia.estado = null;
  existencia.cantidad = cantidadSegunEstado(cuenta, estado);
  if (existencia.cantidad > 0) { olvidarTirado(existencia); }
  existencia.avisoArmado = porEncimaDelMinimo(existencia);
}

/* Existencia sin nada todavía */
function crearExistencia(producto) {
  return {
    productoId: producto.id, estado: producto.cuenta ? null : "acabado", cantidad: producto.cuenta ? 0 : null,
    avisoArmado: !producto.cuenta, caduca: null, estimada: false
  };
}

/* ---------- Reposición ---------- */
/* La línea que se apuntó sola y nadie ha tocado ni cogido */
function retirarLineaAutomatica(producto) {
  for (let i = 0; i < datos.pendientes.length; i++) {
    const pendiente = datos.pendientes[i];
    if (pendiente.productoId === producto.id && pendiente.origen === "auto" && !pendiente.enCarro) {
      datos.pendientes.splice(i, 1);
      return { tipo: "quitado", pendiente: pendiente };
    }
  }
  return null;
}

function reponer(producto, existencia) {
  if (!producto.cuenta.auto || !existencia.avisoArmado) { return null; }
  existencia.avisoArmado = false;
  const anterior = pendienteDeProducto(producto.id);
  if (anterior) { return { tipo: "yaEstaba", pendiente: anterior }; }
  const pedido = pedidoDe(producto);
  if (producto.cuenta.reponer !== null) { pedido.cantidad = producto.cuenta.reponer; }
  const pendiente = anadirPendiente(pedido);
  pendiente.origen = "auto";
  return { tipo: "apuntado", pendiente: pendiente };
}

/*
 * Ejecuta un cambio de cantidad o de mínimo. Solo apunta al cruzar el mínimo hacia abajo,
 * y al volver a superarlo rearma el aviso y retira la línea automática.
 * Devuelve { tipo: "apuntado" | "yaEstaba" | "quitado", pendiente } o null.
 */
function vigilarMinimo(producto, existencia, cambio) {
  const estabaPorEncima = porEncimaDelMinimo(existencia);
  cambio();
  if (porEncimaDelMinimo(existencia)) {
    existencia.avisoArmado = true;
    return retirarLineaAutomatica(producto);
  }
  return estabaPorEncima ? reponer(producto, existencia) : null;
}

function ponerCantidad(existencia, cantidad) {
  function cambiar() {
    existencia.cantidad = Math.max(0, redondear(cantidad));
    /* Lo que se ha acabado no tiene fecha */
    if (existencia.cantidad === 0) {
      ponerCaducidad(existencia, null, false);
    } else {
      olvidarTirado(existencia);
    }
  }
  return vigilarMinimo(productoPorId(existencia.productoId), existencia, cambiar);
}

/* Cada unidad comprada puede traer varias de las que se cuentan en casa */
function sumarCompra(existencia, linea) {
  const cuenta = cuentaDe(existencia);
  const factor = linea.unidad === cuenta.unidad ? 1 : cuenta.porCompra;
  const resultado = ponerCantidad(existencia, existencia.cantidad + linea.cantidad * factor);
  existencia.avisoArmado = true;
  return resultado;
}

/* ajustes: null para no contar, o { minimo, auto } */
function configurarCuenta(producto, ajustes) {
  const existencia = existenciaDe(producto.id);
  if (!ajustes) {
    dejarDeContar(producto, existencia);
    return null;
  }
  if (!producto.cuenta) {
    empezarAContar(producto, existencia, ajustes);
    return null;
  }
  function cambiar() {
    producto.cuenta = Object.assign({}, producto.cuenta, ajustes);
  }
  if (existencia) { return vigilarMinimo(producto, existencia, cambiar); }
  cambiar();
  return null;
}

function dejarDeContar(producto, existencia) {
  if (producto.cuenta && existencia) {
    existencia.estado = estadoDe(existencia);
    existencia.cantidad = null;
    existencia.avisoArmado = true;
  }
  producto.cuenta = null;
}

function empezarAContar(producto, existencia, ajustes) {
  producto.cuenta = Object.assign(cuentaPorDefecto(producto.nombre, producto.unidad) || cuentaBasica(producto.unidad), ajustes);
  if (existencia) { fijarEstado(existencia, existencia.estado); }
}

/* ---------- Textos ---------- */
/* "Queda 1 brick", "Quedan 3 bricks" */
function textoQuedan(existencia) {
  const cantidad = existencia.cantidad;
  if (cantidad <= 0) { return "No queda nada"; }
  const verbo = cantidad === 1 ? "Queda " : "Quedan ";
  return verbo + formatearNumero(cantidad) + " " + nombreUnidad(cuentaDe(existencia).unidad, cantidad);
}

/* "Quedan 2 de leche" */
function textoQuedanDe(producto, existencia) {
  const nombre = minusculaInicial(producto.nombre);
  if (existencia.cantidad <= 0) { return "No queda " + nombre; }
  return (existencia.cantidad === 1 ? "Queda " : "Quedan ") + formatearNumero(existencia.cantidad) + " de " + nombre;
}

/* Lo que se cuenta al usuario cuando la lista cambia sola */
function textoReposicion(resultado) {
  const producto = productoPorId(resultado.pendiente.productoId);
  const existencia = existenciaDe(producto.id);
  if (resultado.tipo === "quitado") {
    return "Quitada de la lista: ya hay " + formatearNumero(existencia.cantidad) + " de " + minusculaInicial(producto.nombre);
  }
  const final = resultado.tipo === "apuntado" ? ": apuntada en la lista" : ": ya estaba en la lista";
  return textoQuedanDe(producto, existencia) + final;
}
