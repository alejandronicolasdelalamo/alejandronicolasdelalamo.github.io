"use strict";
/* Datos, estado de la interfaz, guardado y deshacer, cobertura y aviso */

/* ---------- Estado en memoria ---------- */
/* El día de hoy; en la demostración es siempre el mismo */
let HOY = new Date();

/* Todo lo que se guarda y se puede deshacer */
const datos = {
  version: VERSION_DATOS,
  productos: [],
  existencias: [],
  pendientes: [],
  /* De la compra más nueva a la más antigua */
  compras: [],
  /* "Voy yo": { id, tienda, quien, inicio, respuestas: { usuario: "nada" | "encargos" }, vistos: [ids de encargos ya vistos] } */
  salidas: [],
  /* Productos cuya sección o supermercado ha corregido el usuario: { id, productoId } */
  corregidos: [],
  plantillas: [],
  /* Último precio visto de cada producto en cada súper */
  precios: [],
  ofertas: [],
  /* Lo que la familia oculta o prefiere de las ofertas: { id, objetivo, clave, valor, autor, nombre } */
  intereses: [],
  /* Como mucho una: { id: "tarjetas", valor: [tarjetas de súper que tiene la familia] } */
  tarjetas: [],
  /* Como mucho uno: { id: "presupuesto", valor: céntimos al mes para toda la familia } */
  presupuesto: [],
  /* Como mucho una: { id: "recetas:favoritas", valor: [ids de receta] } */
  recetasFavoritas: [],
  platos: [],
  ajustesRecetas: [],
  recetasPropias: [],
  tiendas: []
};

/* Estado de la interfaz: no se deshace */
const ui = {
  usuario: USUARIOS[0],
  filtro: TODOS,
  plegadas: {},
  descartadas: {},
  sugerenciasAbiertas: false,
  pestana: "lista",
  pastilla: "favoritos",
  /* Apartado de Ajustes abierto; null: la portada */
  apartado: null,
  /* Pestaña Precios: súper elegido, comparaciones a la vista y las hojas de oferta y de precio */
  ofertasTienda: TODOS,
  comparacionesVisibles: 20,
  /* Cuántas ofertas de fuera se ven en cada sección, la oferta del menú abierto y el producto que se vincula */
  verOfertas: {},
  /* La búsqueda de Precios a la vista, o null. No se guarda */
  busqueda: null,
  externa: null,
  vinculando: null,
  oferta: null,
  precio: null,
  plantillaAbierta: null,
  marcas: {},
  comprasAbiertas: {},
  tiendaOrden: TIENDA_INICIAL,
  enCompra: false,
  hoja: null,
  nuevo: null,
  /* Hoja de confirmar, foto pedida, escáner y tique en revisión */
  confirmar: null,
  fotoPedida: null,
  escaner: null,
  tique: null,
  /* Pestaña Casa: vista, mueble abierto, partes del frigorífico, producto del panel y el que se señala */
  casaVista: "cocina",
  casaAbierto: null,
  partes: { nevera: false, congelador: false },
  casaProducto: null,
  casaResaltado: null,
  guardadosEnCasa: [],
  encargoTienda: null,
  gastarAbierto: false,
  verTodasGastar: false,
  tarjetaAbierta: null,
  fechaAbierta: false,
  otraFecha: false,
  sinCobertura: false,
  sinGuardar: false,
  /* Cambio que todavía admite añadidos: lo que se modifique se deshará con él */
  cambioAbierto: null,
  cambiosPendientes: 0,
  temporizadorFranja: 0,
  dictado: { frase: 0, trozo: 0, temporizador: 0 },
  deshacer: null,
  temporizadorAviso: 0,
  duracionAviso: 0,
  tocandoAviso: false
};

/* ---------- Guardado, deshacer y cambios sin cobertura ---------- */
/* Los datos tal como quedaron la última vez que se guardaron */
let datosBase = null;

function fijarBase() {
  datosBase = structuredClone(datos);
}

function anotarGuardado(correcto) {
  if (ui.sinGuardar && correcto) { ocultarFranja(); }
  ui.sinGuardar = !correcto;
}

/*
 * Convierte lo modificado desde la última vez en un lote, lo guarda, añade su inverso al cambio
 * abierto y lo publica. Devuelve { id, operaciones } o null si no hay nada nuevo.
 * "fraseFija" sustituye a la frase del historial que sale de comparar (null: sin apunte).
 */
function confirmarCambios(fraseFija) {
  const operaciones = comparar(datosBase, datos);
  if (operaciones.length === 0) { return null; }
  if (ui.cambioAbierto) {
    ui.cambioAbierto.inversas = invertir(operaciones, datosBase).concat(ui.cambioAbierto.inversas);
  }
  const tocadas = entidadesTocadas(operaciones, datosBase, datos);
  const frase = fraseFija === undefined ? describirCambios(tocadas, datos) : fraseFija;
  fijarBase();
  anotarGuardado(guardarDatos());
  publicarCambio(tocadas, frase, ui.cambioAbierto);
  return { id: nuevoId(), operaciones: operaciones };
}

/* Antes de modificar datos se retira el Deshacer anterior y se abre un cambio nuevo */
function iniciarCambio() {
  actualizarHoy();
  ocultarAviso();
  confirmarCambios();
  ui.cambioAbierto = { inversas: [], lotes: [], tocadas: [], frase: null };
  return ui.cambioAbierto;
}

/* Guarda el cambio y, en la cobertura simulada, lo cuenta como pendiente */
function registrarCambio(fraseFija) {
  confirmarCambios(fraseFija);
  if (ui.sinCobertura) { ui.cambiosPendientes++; }
}

/* Final común de las acciones que modifican datos */
function terminarCambio() {
  registrarCambio();
  renderizar();
}

/*
 * En familia los productos creados no se borran (ver publicarDeshacer): si aquí se quitaran, volverían del
 * servidor más tarde y mientras tanto se crearían otros con el mismo nombre
 */
function sinBorrarElCatalogo(operaciones) {
  const resto = [];
  for (let i = 0; i < operaciones.length; i++) {
    if (operaciones[i].op !== "borrar" || operaciones[i].tipo !== "producto") { resto.push(operaciones[i]); }
  }
  return resto;
}

/* Aplica el inverso de lo que hizo el cambio, sin volver a evaluar la reposición */
function deshacer() {
  const cambio = ui.deshacer;
  if (!cambio) { return; }
  confirmarCambios();
  const frase = cambio.frase ? ("deshizo: " + cambio.frase).slice(0, MAXIMO_TEXTO_SERVIDOR) : null;
  ocultarAviso();
  aplicar(datos, estaSincronizado() ? sinBorrarElCatalogo(cambio.inversas) : cambio.inversas);
  if (estaSincronizado()) {
    publicarDeshacer(cambio, frase);
  } else {
    registrarCambio(frase);
  }
  renderizar();
}

function pintarFranja() {
  const franja = porId("franja");
  const unidad = ui.cambiosPendientes === 1 ? " cambio pendiente" : " cambios pendientes";
  franja.classList.remove("sincronizada");
  ponerTexto(franja, "Sin cobertura · " + ui.cambiosPendientes + unidad);
}

/* La franja se repinta mientras no hay cobertura (real o simulada) o no se puede guardar */
function actualizarFranja() {
  pintarRetenidos();
  if (ui.sinCobertura) {
    pintarFranja();
  } else if (ui.sinGuardar) {
    ponerTexto(porId("franja"), "No se pueden guardar los cambios en este móvil");
  } else if (estaSincronizado()) {
    ponerTexto(porId("franja"), textoFranjaDeConexion());
  }
}

function textoDeCambios(total) {
  return total + (total === 1 ? " cambio" : " cambios");
}

function pintarBloqueRetenido(id, total, motivo) {
  porId(id).hidden = total === 0;
  ponerTexto(porId(id + "-texto"), total === 0 ? "" : motivo + ": " + textoDeCambios(total));
}

/* Avisos fijos de lo que está guardado aquí sin haber llegado a la familia */
function pintarRetenidos() {
  const apartados = estaSincronizado() ? sincro.apartados.length : 0;
  pintarBloqueRetenido("apartados", apartados, "No se han podido enviar");
  pintarBloqueRetenido("recuperables", lotesRecuperables().length, "Sin enviar desde que se perdió el acceso");
}

function ocultarFranja() {
  ponerTexto(porId("franja"), "");
}

function alCambiarCobertura() {
  ui.sinCobertura = porId("sin-cobertura").checked;
  clearTimeout(ui.temporizadorFranja);
  if (ui.sinCobertura) {
    pintarFranja();
    return;
  }
  ui.cambiosPendientes = 0;
  quitarMarcasSinEnviar();
  renderizar();
  porId("franja").textContent = "Sincronizado (simulado)";
  porId("franja").classList.add("sincronizada");
  ui.temporizadorFranja = setTimeout(ocultarFranja, DURACION_SINCRONIZADO);
}

/* ---------- Aviso no bloqueante ---------- */
function crearBotonCerrarAviso() {
  const cerrar = crearBoton("icono-boton", "ocultarAviso");
  cerrar.setAttribute("aria-label", "Cerrar aviso");
  cerrar.append(crearIcono(ICONO_CERRAR, 22), "Cerrar");
  return cerrar;
}

/* Los avisos con algo que hacer no caducan (duración 0); los informativos sí */
function duracionDeAviso(lineas, tieneAccion) {
  return tieneAccion ? 0 : Math.min(DURACION_MAXIMA, DURACION_AVISO + DURACION_POR_LINEA * lineas.length);
}

function mostrarAviso(titulo, lineas, cambio, extras) {
  ocultarAviso();
  /* Lo que se haga desde el aviso entra en el mismo Deshacer */
  ui.deshacer = cambio;
  ui.cambioAbierto = cambio;
  const aviso = crear("div", "aviso");
  const cabecera = crear("div", "aviso-cabecera");
  cabecera.append(crear("strong", "", titulo), crearBotonCerrarAviso());
  const lista = crear("ul");
  for (let i = 0; i < lineas.length; i++) {
    lista.appendChild(crear("li", "", lineas[i]));
  }
  const cuerpo = crear("div", "aviso-cuerpo");
  cuerpo.appendChild(lista);
  if (extras) {
    for (let i = 0; i < extras.length; i++) {
      cuerpo.appendChild(extras[i]);
    }
  }
  aviso.append(cabecera, cuerpo);
  if (cambio) {
    aviso.appendChild(crearBoton("boton boton-acento boton-ancho", "deshacer", undefined, "Deshacer"));
  }
  porId("zona-aviso").appendChild(aviso);
  ui.duracionAviso = duracionDeAviso(lineas, Boolean(cambio) || Boolean(extras && extras.length));
  armarAviso(ui.duracionAviso);
  mantenerFocoALaVista();
}

function armarAviso(duracion) {
  if (duracion === 0) { return; }
  ui.temporizadorAviso = setTimeout(caducarAviso, duracion);
}

/* Detiene la cuenta atrás sin perder el Deshacer */
function pausarAviso() {
  clearTimeout(ui.temporizadorAviso);
}

function reanudarAviso() {
  if (!porId("zona-aviso").firstElementChild) { return; }
  pausarAviso();
  armarAviso(ui.duracionAviso);
}

function alTocarAviso() {
  ui.tocandoAviso = true;
  pausarAviso();
}

function alSoltarAviso() {
  ui.tocandoAviso = false;
  reanudarAviso();
}

/* No retira el aviso mientras tenga el foco (:focus-within incluye :focus-visible) o se esté tocando */
function caducarAviso() {
  if (ui.tocandoAviso || porId("zona-aviso").matches(":focus-within")) {
    armarAviso(DURACION_AVISO);
  } else {
    ocultarAviso();
  }
}

function ocultarAviso() {
  const teniaFoco = porId("zona-aviso").contains(document.activeElement);
  pausarAviso();
  ui.tocandoAviso = false;
  ui.deshacer = null;
  ui.cambioAbierto = null;
  porId("zona-aviso").replaceChildren();
  if (teniaFoco) { enfocarEncabezado(); }
}
