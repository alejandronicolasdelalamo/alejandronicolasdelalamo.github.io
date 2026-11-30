"use strict";
/*
 * "Una receta" en pantalla, por niveles: la entrada con sus mosaicos, los subapartados y las listas. El árbol
 * de apartados está en recetas-apartados.js y la navegación en niveles.js
 */

const NOMBRE_DE_LA_ENTRADA = "Recetas";
const RUTA_CON_LO_DE_CASA = "casa";
const RUTA_FAVORITAS = "favoritas";
const RUTA_NUESTRAS = "nuestras";
/* Con un asterisco no puede coincidir con el id de ninguna colección */
const HOJA_DE_FAVORITAS = "*favoritas";
const SEPARADOR_DE_RUTA = "/";
/* Milisegundos tras la última tecla antes de buscar */
const ESPERA_AL_BUSCAR_RECETA = 150;
let esperaDeBusquedaDeReceta = null;

/* El árbol solo cambia cuando cambian las recetas de la familia: se monta una vez por cada cambio */
const arbolGuardado = { propias: null, arbol: null };

/* ---------- Qué hay en cada ruta ---------- */
function arbolDeAhora() {
  const propias = JSON.stringify(datos.recetasPropias);
  if (arbolGuardado.propias !== propias) {
    arbolGuardado.propias = propias;
    arbolGuardado.arbol = arbolDeApartados(todasLasRecetas());
  }
  return arbolGuardado.arbol;
}

function idsDeRecetasPropias() {
  const ids = [];
  for (let i = 0; i < datos.recetasPropias.length; i++) {
    ids.push(datos.recetasPropias[i].id);
  }
  return ids;
}

/* "Favoritas y colecciones" entero, solo las favoritas o una colección (otro móvil ha podido borrarla) */
function idsDeFavoritas(hoja) {
  if (hoja === HOJA_DE_FAVORITAS) { return idsDeRecetasFavoritas(); }
  if (hoja) {
    const coleccion = leerColeccion(hoja);
    return coleccion ? coleccion.recetas : [];
  }
  let ids = idsDeRecetasFavoritas();
  const colecciones = leerColecciones();
  for (let i = 0; i < colecciones.length; i++) {
    ids = ids.concat(colecciones[i].recetas);
  }
  return ids;
}

/* De una lista ya evaluada, las de esa ruta y en el mismo orden. En "Con lo de casa" valen todas */
function evaluadasDeRuta(ruta, evaluadas) {
  if (ruta[0] === RUTA_CON_LO_DE_CASA) { return evaluadas; }
  if (ruta[0] === RUTA_NUESTRAS) { return evaluadasDeEsosIds(evaluadas, idsDeRecetasPropias()); }
  if (ruta[0] === RUTA_FAVORITAS) { return evaluadasDeEsosIds(evaluadas, idsDeFavoritas(ruta[1])); }
  const nodo = nodoDeRuta(arbolDeAhora(), ruta);
  return nodo ? evaluadasDeEsosIds(evaluadas, nodo.ids) : [];
}

/* Las que pasan los filtros: primero lo de temporada o, con "Más baratas", lo que menos cuesta */
function recetasOrdenadas(casa, precios) {
  return recetasParaComprar(todasLasRecetas(), vistaDeRecetas.filtros, casa, precios);
}

function recetasDeNivel(ruta, casa, precios) {
  if (ruta[0] === RUTA_CON_LO_DE_CASA) {
    return recetasConLoDeCasa(todasLasRecetas(), vistaDeRecetas.filtros, casa, precios);
  }
  /* En las nuestras mandan los votos */
  if (ruta[0] === RUTA_NUESTRAS && !ordenandoPorBaratas()) {
    return recetasDeLaFamilia(todasLasRecetas(), vistaDeRecetas.filtros, casa);
  }
  return evaluadasDeRuta(ruta, recetasOrdenadas(casa, precios));
}

function recetasBuscadas(casa, precios) {
  const dicen = recetasQueDicen(todasLasRecetas(), vistaDeRecetas.busqueda);
  return recetasParaComprar(dicen, vistaDeRecetas.filtros, casa, precios);
}

function estaBuscandoReceta() {
  return rutaActual("recetas").length === 0 && vistaDeRecetas.busqueda.trim() !== "";
}

function preciosSiHacenFalta() {
  return ordenandoPorBaratas() ? preciosDelSuper() : null;
}

/* Cuántas se verán al cerrar la hoja de filtros */
function totalDeRecetasALaVista() {
  const casa = casaPorIngrediente(INGREDIENTES_DE_RECETA);
  if (estaBuscandoReceta()) { return recetasBuscadas(casa, preciosSiHacenFalta()).length; }
  const ruta = rutaActual("recetas");
  const precios = preciosSiHacenFalta();
  return ruta.length === 0 ? recetasOrdenadas(casa, precios).length : recetasDeNivel(ruta, casa, precios).length;
}

function nombreDeRuta(ruta) {
  if (ruta[0] === RUTA_CON_LO_DE_CASA) { return "Con lo de casa"; }
  if (ruta[0] === RUTA_NUESTRAS) { return "Nuestras recetas"; }
  if (ruta[0] === RUTA_FAVORITAS) {
    if (ruta.length === 1) { return "Favoritas y colecciones"; }
    const coleccion = leerColeccion(ruta[1]);
    return coleccion ? coleccion.nombre : "Favoritas";
  }
  const nodo = nodoDeRuta(arbolDeAhora(), ruta);
  return nodo ? nodo.nombre : NOMBRE_DE_LA_ENTRADA;
}

/* Las rutas que cuelgan de esta; ninguna: es una lista */
function rutasDentroDe(ruta) {
  if (ruta.length !== 1) { return []; }
  const rutas = [];
  if (ruta[0] === RUTA_FAVORITAS) {
    const colecciones = leerColecciones();
    if (colecciones.length === 0) { return []; }
    rutas.push([RUTA_FAVORITAS, HOJA_DE_FAVORITAS]);
    for (let i = 0; i < colecciones.length; i++) {
      rutas.push([RUTA_FAVORITAS, colecciones[i].id]);
    }
    return rutas;
  }
  const apartado = buscarPorId(arbolDeAhora(), ruta[0]);
  const hojas = apartado ? apartado.hojas : [];
  for (let i = 0; i < hojas.length; i++) {
    rutas.push([ruta[0], hojas[i].id]);
  }
  return rutas;
}

/* ---------- Mosaicos ---------- */
function crearMosaico(ruta, total, clase) {
  const valor = ruta.join(SEPARADOR_DE_RUTA);
  const boton = crearBoton(clase || "mosaico", "abrirNivelDeRecetas", valor);
  boton.dataset.foco = "nivel-" + valor;
  boton.append(crear("span", "mosaico-nombre", nombreDeRuta(ruta)), crear("span", "mosaico-total", String(total)));
  const elemento = crear("li");
  elemento.appendChild(boton);
  return elemento;
}

/* Lo que se verá al entrar: la misma cuenta que la lista. En las nuestras, también las guardadas como lista */
function totalDeLista(ruta, casa, precios) {
  const guardadas = ruta[0] === RUTA_NUESTRAS ? recetasGuardadas().length : 0;
  return recetasDeNivel(ruta, casa, precios).length + guardadas;
}

/* Los que se quedan sin recetas no salen */
function mosaicosDeRutas(rutas, ordenadas) {
  const mosaicos = [];
  for (let i = 0; i < rutas.length; i++) {
    const total = evaluadasDeRuta(rutas[i], ordenadas).length;
    if (total > 0) { mosaicos.push(crearMosaico(rutas[i], total)); }
  }
  return mosaicos;
}

function recetasGuardadas() {
  return filtrarPor(datos.plantillas, "tipo", "receta");
}

/* Los apartados según la temporada, las favoritas y las nuestras, que también es donde se crean */
function mosaicosDeLaEntrada(ordenadas, casa, precios) {
  const apartados = apartadosSegunTemporada(arbolDeAhora(), sumarDias(0));
  const rutas = [];
  for (let i = 0; i < apartados.length; i++) {
    rutas.push([apartados[i].id]);
  }
  rutas.push([RUTA_FAVORITAS]);
  const mosaicos = mosaicosDeRutas(rutas, ordenadas);
  const nuestras = totalDeLista([RUTA_NUESTRAS], casa, precios);
  if (nuestras > 0 || (mosaicos.length > 0 && sePuedenGuardarRecetasPropias())) {
    mosaicos.push(crearMosaico([RUTA_NUESTRAS], nuestras));
  }
  return mosaicos;
}

/* ---------- Filas ---------- */
function textoDeFaltas(evaluacion) {
  if (evaluacion.faltan === 0) { return "lo tienes todo"; }
  const cuantas = evaluacion.faltanQueCuentan;
  if (cuantas === 0) { return "tienes lo principal"; }
  return cuantas === 1 ? "falta 1" : "faltan " + cuantas;
}

/* Lo que cuesta comprar lo que falta; con precios sin saber, nunca como si fuera el total */
function textoDeCompras(evaluacion) {
  if (evaluacion.sinPrecio === 0) { return formatearPrecio(evaluacion.compras); }
  return evaluacion.compras === 0 ? "sin precio" : "desde " + formatearPrecio(evaluacion.compras);
}

/* "35 min · faltan 2 · 3,40 €", solo con lo que se sabe */
function textoDeFila(evaluacion) {
  const partes = [];
  const minutos = evaluacion.receta.minutos;
  if (minutos !== null && minutos !== undefined) { partes.push(minutos + " min"); }
  if (!sinIngredientes(evaluacion.receta)) {
    partes.push(textoDeFaltas(evaluacion));
    if (evaluacion.conPrecios && evaluacion.faltan > 0) { partes.push(textoDeCompras(evaluacion)); }
  }
  return partes.join(" · ");
}

function crearFilaDeReceta(evaluacion) {
  const receta = evaluacion.receta;
  const abrir = crearBoton("fila-compacta receta-fila", "abrirReceta", receta.id);
  const textos = crear("span", "fila-compacta-cuerpo");
  textos.appendChild(crear("span", "fila-compacta-nombre", receta.nombre));
  const resumen = textoDeFila(evaluacion);
  if (resumen) {
    const meta = crear("span", "fila-compacta-meta", resumen);
    if (evaluacion.conPrecios && evaluacion.sinPrecio > 0) { meta.classList.add("receta-incompleta"); }
    textos.appendChild(meta);
  }
  abrir.append(crearImagenDeReceta(receta, true), textos);
  const elemento = crear("li");
  elemento.appendChild(abrir);
  return elemento;
}

function pintarFilasDeRecetas(evaluadas) {
  const filas = [];
  const visibles = Math.min(evaluadas.length, vistaDeRecetas.visibles);
  for (let i = 0; i < visibles; i++) {
    filas.push(crearFilaDeReceta(evaluadas[i]));
  }
  porId("recetas-lista").replaceChildren(...filas);
  if (evaluadas.length > visibles) {
    const boton = crearBoton("boton boton-borde boton-ancho separado", "verMasRecetas", undefined, "Ver más");
    boton.dataset.foco = "verMasRecetas";
    porId("recetas-mas").appendChild(boton);
  }
}

/* ---------- Sin nada que enseñar ---------- */
function hayFiltrosDeRecetas() {
  return filtrosActivos(vistaDeRecetas.filtros, ordenandoPorBaratas()) > 0;
}

function crearBotonDeQuitarFiltros() {
  return crearBoton("boton boton-borde", "quitarFiltrosDeRecetas", undefined, "Quitar filtros");
}

function crearVacioConLoDeCasa() {
  const botones = crear("div", "botonera");
  botones.append(crearBoton("boton boton-borde", "volverDeNivel", undefined, "Ver recetas"),
    crearBoton("boton boton-primario", "anadirACasaDesdeRecetas", undefined, "Añadir a Casa"));
  if (hayFiltrosDeRecetas()) { botones.appendChild(crearBotonDeQuitarFiltros()); }
  return crearEstadoVacio(ICONO_RECETAS, SIN_PLATOS_CON_LO_DE_CASA, "", botones);
}

function crearVacioDeRecetas(ruta) {
  if (ruta[0] === RUTA_CON_LO_DE_CASA) { return crearVacioConLoDeCasa(); }
  if (ruta[0] === RUTA_FAVORITAS && idsDeFavoritas(ruta[1]).length === 0) {
    return crearEstadoVacio(ICONO_ESTRELLA, "Sin favoritas todavía", "Toca la estrella de una receta para guardarla aquí.");
  }
  const quitar = hayFiltrosDeRecetas() ? crearBotonDeQuitarFiltros() : null;
  return crearEstadoVacio(ICONO_RECETAS, "No sale ninguna receta", quitar ? "Prueba con otros filtros." : "", quitar);
}

function anadirACasaDesdeRecetas() {
  cambiarPestana("casa");
  abrirNuevoCasa();
}

/* ---------- La pestaña ---------- */
/* Buscar solo está en la entrada; dentro, su sitio es para volver */
function pintarBarraDeRecetas(ruta) {
  const enLaEntrada = ruta.length === 0;
  porId("recetas-buscar-formulario").hidden = !enLaEntrada;
  const volver = enLaEntrada ? [] :
    [crearBotonDeVolver(nombreDelNivelAnterior("recetas", NOMBRE_DE_LA_ENTRADA))];
  porId("recetas-volver").replaceChildren(...volver);
  porId("recetas-volver").hidden = enLaEntrada;
  porId("recetas-nivel-titulo").hidden = enLaEntrada;
  ponerTexto(porId("recetas-nivel-titulo"), enLaEntrada ? "" : nombreDeRuta(ruta));
  const activos = filtrosActivos(vistaDeRecetas.filtros, ordenandoPorBaratas());
  porId("filtros-recetas-numero").textContent = String(activos);
  porId("filtros-recetas-numero").hidden = activos === 0;
}

function pintarEstadoDePreciosDeRecetas(precios) {
  const baratas = ordenandoPorBaratas();
  ponerTexto(porId("recetas-estado"), baratas ? textoDeEstadoDePrecios(superDeRecetas(), precios) : "");
  porId("recetas-reintentar").hidden = !baratas || !sePuedeReintentar();
}

/* Las recetas que la familia ya tenía guardadas como lista de la compra: se abren como antes */
function pintarRecetasGuardadas(visibles) {
  const guardadas = visibles ? recetasGuardadas() : [];
  const contenedor = porId("recetas-guardadas");
  contenedor.replaceChildren();
  if (guardadas.length === 0) { return; }
  contenedor.appendChild(crear("h2", "recetas-titulo", "Guardadas por vosotros (" + guardadas.length + ")"));
  for (let i = 0; i < guardadas.length; i++) {
    contenedor.appendChild(crearBotonDePlantilla(guardadas[i], "abrirRecetaGuardada"));
  }
}

function pintarEntrada(casa, precios) {
  const ordenadas = recetasOrdenadas(casa, precios);
  const mosaicos = mosaicosDeLaEntrada(ordenadas, casa, precios);
  const conCasa = totalDeLista([RUTA_CON_LO_DE_CASA], casa, precios);
  /* El presupuesto no afecta a "Con lo de casa": puede tener platos aunque no quede ningún apartado */
  if (mosaicos.length === 0 && conCasa === 0) {
    porId("recetas-mas").appendChild(crearVacioDeRecetas([]));
    return;
  }
  porId("recetas-con-casa").replaceChildren(crearMosaico([RUTA_CON_LO_DE_CASA], conCasa, "mosaico mosaico-casa"));
  porId("recetas-mosaicos").replaceChildren(...mosaicos);
}

function pintarLista(ruta, evaluadas) {
  const nuestrasGuardadas = ruta[0] === RUTA_NUESTRAS && recetasGuardadas().length > 0;
  pintarFilasDeRecetas(evaluadas);
  if (evaluadas.length === 0 && !nuestrasGuardadas) { porId("recetas-mas").appendChild(crearVacioDeRecetas(ruta)); }
}

function pintarNivel(ruta, casa, precios) {
  const dentro = rutasDentroDe(ruta);
  if (dentro.length === 0) {
    pintarLista(ruta, recetasDeNivel(ruta, casa, precios));
  } else {
    const mosaicos = mosaicosDeRutas(dentro, recetasOrdenadas(casa, precios));
    porId("recetas-mosaicos").replaceChildren(...mosaicos);
    if (mosaicos.length === 0) { porId("recetas-mas").appendChild(crearVacioDeRecetas(ruta)); }
  }
  const coleccion = ruta[0] === RUTA_FAVORITAS && ruta.length === 2 ? leerColeccion(ruta[1]) : null;
  if (coleccion) { porId("recetas-mas").appendChild(crearBotonDeBorrarColeccion(coleccion)); }
}

function vaciarZonasDeRecetas() {
  const zonas = ["recetas-con-casa", "recetas-mosaicos", "recetas-lista", "recetas-mas"];
  for (let i = 0; i < zonas.length; i++) {
    porId(zonas[i]).replaceChildren();
  }
}

function renderizarUnaReceta() {
  const ruta = rutaActual("recetas");
  const casa = casaPorIngrediente(INGREDIENTES_DE_RECETA);
  const precios = preciosSiHacenFalta();
  const enNuestras = ruta[0] === RUTA_NUESTRAS;
  pintarBarraDeRecetas(ruta);
  pintarEstadoDePreciosDeRecetas(precios);
  porId("receta-nueva").hidden = !enNuestras || !sePuedenGuardarRecetasPropias();
  vaciarZonasDeRecetas();
  if (estaBuscandoReceta()) {
    pintarLista(ruta, recetasBuscadas(casa, precios));
  } else if (ruta.length === 0) {
    pintarEntrada(casa, precios);
  } else {
    pintarNivel(ruta, casa, precios);
  }
  pintarRecetasGuardadas(enNuestras);
}

/* ---------- Acciones ---------- */
function abrirNivelDeRecetas(valor) {
  const ruta = valor.split(SEPARADOR_DE_RUTA);
  vistaDeRecetas.visibles = RECETAS_POR_TANDA;
  ocultarAviso();
  entrarEnNivel("recetas", ruta, nombreDeRuta(ruta));
  porId("recetas-nivel-titulo").focus({ preventScroll: true });
}

/* El campo no se repinta: el teclado sigue abierto mientras se escribe. Se busca al parar de teclear */
function alBuscarReceta() {
  vistaDeRecetas.busqueda = porId("recetas-buscar").value;
  vistaDeRecetas.visibles = RECETAS_POR_TANDA;
  clearTimeout(esperaDeBusquedaDeReceta);
  esperaDeBusquedaDeReceta = setTimeout(renderizar, ESPERA_AL_BUSCAR_RECETA);
}

/* Intro solo esconde el teclado */
function enviarBusquedaDeReceta(evento) {
  evento.preventDefault();
  porId("recetas-buscar").blur();
}
