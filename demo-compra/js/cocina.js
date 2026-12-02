"use strict";
/* Cocina visual de la pestaña Casa: muebles, baldas, animaciones y panel del producto */

/* ---------- Reparto en baldas (sin DOM) ---------- */
const NOMBRES_BALDA = { verduras: "Cajón de verduras", puerta: "Puerta", congelador: "Congelador" };
/* Secciones que van primero en cada mueble; las demás siguen el orden de SECCIONES */
const PRIMERAS_BALDAS = {
  almacen: ["despensa", "panaderia", "bebidas", "mascotas", SIN_CLASIFICAR],
  nevera: ["lacteos", "carne"],
  bano: ["limpieza", "higiene", "maquillaje", "farmacia"]
};
const FORMAS_PUERTA = ["brik", "botella", "botellaAgua", "lata", "huevera"];

/* El congelador es una sola estancia: todo va al mismo sitio */
function baldaDe(ubicacion, producto) {
  if (ubicacion === "congelador") { return "congelador"; }
  if (ubicacion === "nevera") {
    if (FORMAS_PUERTA.includes(dibujoDe(producto).forma)) { return "puerta"; }
    if (producto.seccion === "fruta") { return "verduras"; }
  }
  return buscarSeccion(producto.seccion).id;
}

function ordenBaldas(ubicacion) {
  if (ubicacion === "congelador") { return ["congelador"]; }
  const orden = PRIMERAS_BALDAS[ubicacion].slice();
  for (let i = 0; i < SECCIONES.length; i++) {
    if (!orden.includes(SECCIONES[i].id)) { orden.push(SECCIONES[i].id); }
  }
  if (ubicacion === "nevera") { orden.push("verduras", "puerta"); }
  return orden;
}

function estaAcabado(producto) {
  return estadoDe(existenciaDe(producto.id)) === "acabado";
}

/* Lo que tiene fecha va delante, la más próxima primero */
function compararPorFecha(primero, segundo) {
  const una = existenciaDe(primero.id);
  const otra = existenciaDe(segundo.id);
  if (una.caduca && otra.caduca) { return compararCaducidad(una, otra); }
  return Number(!una.caduca) - Number(!otra.caduca);
}

/* Primero lo que antes caduca, luego lo que no tiene fecha y al final lo acabado */
function compararEnBalda(primero, segundo) {
  return Number(estaAcabado(primero)) - Number(estaAcabado(segundo)) ||
    compararPorFecha(primero, segundo) || compararNombre(primero, segundo);
}

function agruparPorBalda(ubicacion, productos) {
  const grupos = {};
  for (let i = 0; i < productos.length; i++) {
    const id = baldaDe(ubicacion, productos[i]);
    if (!grupos[id]) { grupos[id] = []; }
    grupos[id].push(productos[i]);
  }
  return grupos;
}

/* Devuelve [{ id, nombre, productos }] solo con las baldas que tienen algo */
function repartirMueble(ubicacion, productos) {
  const orden = ordenBaldas(ubicacion);
  const grupos = agruparPorBalda(ubicacion, productos);
  const baldas = [];
  for (let i = 0; i < orden.length; i++) {
    const contenido = grupos[orden[i]];
    if (!contenido) { continue; }
    const nombre = NOMBRES_BALDA[orden[i]] || buscarSeccion(orden[i]).nombre;
    baldas.push({ id: orden[i], nombre: nombre, productos: contenido.sort(compararEnBalda) });
  }
  return baldas;
}

function nombreEstado(id) {
  return buscarPorId(ESTADOS_CASA, id).nombre;
}

/* Lo que lee el lector de pantalla en cada producto */
function textoProductoCasa(producto) {
  const existencia = existenciaDe(producto.id);
  const partes = [producto.nombre];
  if (producto.cuenta) { partes.push(textoQuedan(existencia)); }
  partes.push(nombreEstado(estadoDe(existencia)));
  if (existencia.caduca) { partes.push(textoCaducidad(existencia.caduca, existencia.estimada)); }
  if (pendienteDeProducto(producto.id)) { partes.push("Ya está en la lista"); }
  return partes.join(". ");
}

/* "Nevera · Puerta" */
function lugarDe(producto, separador) {
  const balda = repartirMueble(producto.ubicacion, [producto])[0];
  const mueble = NOMBRES_ZONA[producto.ubicacion];
  return balda.nombre === mueble ? mueble : mueble + separador + balda.nombre;
}

function textoCosas(total) {
  return total + (total === 1 ? " cosa" : " cosas");
}

function textoCoinciden(total) {
  return total + (total === 1 ? " coincide" : " coinciden");
}

/* ---------- Muebles ---------- */
/* A qué mueble pertenece cada destino y qué partes deja abiertas */
const DESTINOS_CASA = {
  almacen: { mueble: "almacen", partes: [] },
  bano: { mueble: "bano", partes: [] },
  nevera: { mueble: "frigo", partes: ["nevera"] },
  congelador: { mueble: "frigo", partes: ["congelador"] }
};
const UBICACIONES_MUEBLE = { almacen: ["almacen"], frigo: ["nevera", "congelador"], bano: ["bano"] };
const PARTES_FRIGO = ["nevera", "congelador"];
/* Cómo se nombra cada puerta en su botón de abrir y cerrar */
const ARTICULOS_PARTE = { nevera: "la nevera", congelador: "el congelador" };
/* Las cuatro zonas en el orden de la barra */
const ZONAS_DE_LA_BARRA = ["almacen", "nevera", "congelador", "bano"];
const ICONO_VOLVER = "M15 5l-7 7 7 7";

const DURACION_CIERRE = 380;
const DURACION_CIERRE_SUAVE = 120;
const DURACION_ENTRADA_PRODUCTOS = 800;
/* Alto máximo de la escena cerrada y hueco que se deja bajo ella */
const ALTO_MAXIMO_ESCENA = 660;
const MARGEN_ESCENA = 4;
/* Lo que tarda el frigorífico en recolocarse antes de desplazar la vista */
const ESPERA_DESPLIEGUE = 440;
const ESPERA_RESULTADO = 520;
const DURACION_RESALTADO = 2800;
const MAXIMO_ESCALONADOS = 14;

/* Referencias a las piezas fijas; se crean una sola vez */
let piezasCocina = null;
const animacionCocina = {
  esperando: false, cierre: 0, plegado: { nevera: 0, congelador: 0 }, desplazamiento: 0, recien: 0, resaltado: 0
};

function sinMovimiento() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function duracionCierre() {
  return sinMovimiento() ? DURACION_CIERRE_SUAVE : DURACION_CIERRE;
}

/* Elemento decorativo, sin contenido para el lector de pantalla */
function crearAdorno(clase) {
  const adorno = crear("span", clase);
  adorno.setAttribute("aria-hidden", "true");
  return adorno;
}

function crearAdornos(clases) {
  const trozos = [];
  for (let i = 0; i < clases.length; i++) {
    trozos.push(crearAdorno(clases[i]));
  }
  return trozos;
}

/* Puerta lisa con su tirador */
function crearHoja(clase) {
  const hoja = crearAdorno("hoja " + clase);
  hoja.appendChild(crearAdorno("tirador"));
  return hoja;
}

function crearRotulo(nombre) {
  const rotulo = crear("span", "rotulo");
  const cuenta = crear("span", "rotulo-cuenta");
  const avisos = crear("span", "rotulo-avisos");
  rotulo.append(crear("span", "rotulo-nombre", nombre), cuenta, avisos);
  return { raiz: rotulo, cuenta: cuenta, avisos: avisos };
}

/* Cada frente de la escena abre un destino */
function crearFrente(destino, clase, nombre) {
  const boton = crearBoton("frente " + clase, "abrirMueble", destino);
  boton.setAttribute("aria-expanded", "false");
  boton.setAttribute("aria-controls", "mueble-" + DESTINOS_CASA[destino].mueble);
  const rotulo = crearRotulo(nombre);
  return { boton: boton, rotulo: rotulo };
}

function crearFrenteDespensa(frentes) {
  const frente = crearFrente("almacen", "frente-almacen", NOMBRES_ZONA.almacen);
  const puertas = crearAdorno("frente-puertas");
  puertas.append(crearHoja("hoja-izq"), crearHoja("hoja-der"));
  frente.boton.append(crearAdorno("cornisa"), puertas, crearAdorno("zocalo"), frente.rotulo.raiz);
  frentes.almacen = frente;
  return frente.boton;
}

function crearFrenteFrio(frentes, destino) {
  const frente = crearFrente(destino, "frente-frio frente-" + destino, NOMBRES_ZONA[destino]);
  frente.boton.append(crearAdorno("asa-puerta"), frente.rotulo.raiz);
  /* En la puerta de la nevera, una nota sujeta con un imán y otros dos imanes */
  if (destino === "nevera") {
    frente.boton.append(...crearAdornos(["comida-nevera", "nota-nevera", "iman iman-1", "iman iman-2"]));
  }
  frentes[destino] = frente;
  return frente.boton;
}

/* Frigorífico combi: la nevera arriba y el congelador debajo */
function crearFrenteFrigo(frentes) {
  const frigo = crear("div", "frente-frigo");
  frigo.append(crearFrenteFrio(frentes, "nevera"), crearFrenteFrio(frentes, "congelador"), crearAdorno("zocalo"));
  return frigo;
}

function crearFrenteBano(frentes) {
  const frente = crearFrente("bano", "frente-bano", NOMBRES_ZONA.bano);
  const armario = crearAdorno("bano-armario");
  armario.append(crearHoja("hoja-izq"), crearHoja("hoja-der"));
  /* El nombre va en su cajón: sobre el mueble, sin tapar los tiradores ni la junta de las puertas */
  const cajon = crear("span", "bano-cajon");
  cajon.appendChild(frente.rotulo.raiz);
  frente.boton.append(crearAdorno("repisa-cosas"), crearAdorno("encimera"), cajon, armario, crearAdorno("zocalo"));
  frentes.bano = frente;
  return frente.boton;
}

function crearEscena(frentes) {
  const escena = crear("div", "escena");
  const cocina = crear("div", "estancia estancia-cocina");
  cocina.append(crearFrenteDespensa(frentes), crearFrenteFrigo(frentes));
  const aseo = crear("div", "estancia estancia-bano");
  aseo.appendChild(crearFrenteBano(frentes));
  escena.append(cocina, aseo);
  return escena;
}

/* Cada pestaña de la barra: el nombre de la zona y lo que tiene */
function crearBotonDeBarra(zona) {
  const boton = crearBoton("barra-mueble", "abrirMueble", zona);
  const total = crear("span", "barra-mueble-total");
  boton.append(crear("span", "barra-mueble-nombre", NOMBRES_ZONA[zona]), total);
  return { boton: boton, total: total };
}

function crearBarraMuebles() {
  const barra = crear("div", "cocina-barra");
  const volver = crearBoton("barra-volver", "cerrarMueble");
  volver.setAttribute("aria-label", "Volver a la cocina");
  volver.append(crearIcono(ICONO_VOLVER, 22), "Cocina");
  const grupo = crear("div", "barra-muebles");
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", "Cambiar de mueble");
  const botones = [];
  for (let i = 0; i < ZONAS_DE_LA_BARRA.length; i++) {
    const pieza = crearBotonDeBarra(ZONAS_DE_LA_BARRA[i]);
    botones.push(pieza);
    grupo.appendChild(pieza.boton);
  }
  barra.append(volver, grupo);
  return { raiz: barra, botones: botones };
}

/* Puerta que gira: cara por fuera y dorso por dentro */
function crearPuerta(clase, cara) {
  const puerta = crearAdorno("puerta " + clase);
  const dorso = crearAdorno("puerta-dorso");
  puerta.append(cara, dorso);
  return puerta;
}

function crearCaraDeHoja(clase) {
  const cara = crearAdorno("puerta-cara");
  cara.appendChild(crearHoja(clase));
  return cara;
}

function crearTituloMueble() {
  const titulo = crear("h3", "mueble-titulo");
  titulo.tabIndex = -1;
  return titulo;
}

/* Despensa y baño: armazón con hueco, dos puertas y las hojas que se ven una vez abiertas */
function crearMuebleDePuertas(id) {
  const raiz = crear("section", "mueble mueble-" + id);
  raiz.id = "mueble-" + id;
  const titulo = crearTituloMueble();
  const armazon = crear("div", "armazon");
  const hueco = crear("div", "hueco");
  const interior = crear("div", "interior");
  hueco.appendChild(interior);
  armazon.append(hueco,
    crearPuerta("puerta-izq", crearCaraDeHoja("hoja-izq")), crearPuerta("puerta-der", crearCaraDeHoja("hoja-der")),
    crearAdorno("canto-abierto canto-izq"), crearAdorno("canto-abierto canto-der"));
  raiz.append(titulo, crearAdorno("cornisa"), armazon, crearAdorno("zocalo"));
  return { raiz: raiz, titulo: titulo, interior: interior };
}

/* Nevera y congelador: botón de abrir, cuerpo con su interior y puerta que gira */
function crearCompartimento(parte) {
  const raiz = crear("div", "compartimento compartimento-" + parte);
  const mando = crear("div", "mando");
  const titulo = crearTituloMueble();
  const boton = crearBoton("mando-boton", "alternarParte", parte);
  boton.setAttribute("aria-controls", "interior-" + parte);
  mando.append(titulo, boton);
  const cuerpo = crear("div", "frio-cuerpo");
  const interior = crear("div", "interior frio-interior");
  interior.id = "interior-" + parte;
  const rotulo = crearRotulo(NOMBRES_ZONA[parte]);
  const cara = crearAdorno("puerta-cara");
  cara.append(crearAdorno("asa-puerta"), rotulo.raiz);
  const puerta = crearPuerta("puerta-frio", cara);
  /* Tocar la puerta cerrada también la abre; con teclado se usa el botón de arriba */
  puerta.dataset.accion = "alternarParte";
  puerta.dataset.valor = parte;
  cuerpo.append(interior, puerta, crearAdorno("canto-abierto canto-frio"));
  raiz.append(mando, cuerpo);
  return { raiz: raiz, titulo: titulo, boton: boton, interior: interior, rotulo: rotulo };
}

function crearMuebleFrigo() {
  const raiz = crear("section", "mueble mueble-frigo");
  raiz.id = "mueble-frigo";
  const armazon = crear("div", "armazon");
  const partes = { nevera: crearCompartimento("nevera"), congelador: crearCompartimento("congelador") };
  armazon.append(partes.nevera.raiz, partes.congelador.raiz);
  raiz.append(armazon, crearAdorno("zocalo"));
  return { raiz: raiz, partes: partes };
}

function crearCocina() {
  const raiz = porId("cocina");
  const frentes = {};
  const escena = crearEscena(frentes);
  const barra = crearBarraMuebles();
  const muebles = {
    almacen: crearMuebleDePuertas("almacen"),
    frigo: crearMuebleFrigo(),
    bano: crearMuebleDePuertas("bano")
  };
  raiz.append(barra.raiz, escena, muebles.almacen.raiz, muebles.frigo.raiz, muebles.bano.raiz);
  piezasCocina = { raiz: raiz, escena: escena, barra: barra, frentes: frentes, muebles: muebles };
}

/* ---------- Pintado ---------- */
function contarCoincidencias(productos, buscado) {
  let total = 0;
  for (let i = 0; i < productos.length; i++) {
    if (contieneTexto(productos[i].nombre, buscado)) { total++; }
  }
  return total;
}

/* Avisos de un frente: lo acabado, lo que queda poco y lo que hay que gastar ya */
function avisosDe(productos) {
  let acabados = 0;
  let pocos = 0;
  let urgentes = 0;
  for (let i = 0; i < productos.length; i++) {
    const existencia = existenciaDe(productos[i].id);
    const estado = estadoDe(existencia);
    if (estado === "acabado") { acabados++; }
    if (estado === "poco") { pocos++; }
    if (existencia.caduca && diasHasta(existencia.caduca) <= 0) { urgentes++; }
  }
  const avisos = [];
  if (urgentes) {
    avisos.push({ clase: "cad-caducado", icono: ICONOS_CADUCIDAD.gastar, texto: urgentes + " gastar hoy", corto: urgentes + " hoy" });
  }
  if (acabados) {
    avisos.push({
      clase: "cad-gastar", icono: ICONO_CERRAR, texto: acabados + (acabados === 1 ? " se acabó" : " se acabaron"),
      corto: acabados + (acabados === 1 ? " acabado" : " acabados")
    });
  }
  if (pocos) {
    avisos.push({
      clase: "cad-pronto", icono: ICONOS_CADUCIDAD.caducado, texto: pocos + (pocos === 1 ? " queda poco" : " quedan poco"),
      corto: pocos + " poco"
    });
  }
  return avisos;
}

/* El cartel solo enseña el aviso más urgente; la etiqueta del botón los dice todos */
function pintarRotulo(rotulo, boton, nombre, zona, buscado) {
  const productos = productosEnUbicacion(zona, "");
  const total = contarZona(zona);
  ponerTexto(rotulo.cuenta, String(total));
  rotulo.avisos.replaceChildren();
  const frases = [nombre, textoCosas(total)];
  if (buscado) {
    const coinciden = contarCoincidencias(productos, buscado);
    if (coinciden) {
      rotulo.avisos.appendChild(crear("span", "etiqueta coinciden", textoCoinciden(coinciden)));
      frases.push(textoCoinciden(coinciden));
    }
  } else {
    const avisos = avisosDe(productos);
    for (let i = 0; i < avisos.length; i++) {
      frases.push(avisos[i].texto);
    }
    if (avisos.length > 0) { rotulo.avisos.appendChild(crearEtiqueta(avisos[0].clase, avisos[0].icono, avisos[0].corto)); }
  }
  boton.setAttribute("aria-label", frases.join(". "));
}

function pintarFrentes(buscado) {
  const destinos = Object.keys(piezasCocina.frentes);
  for (let i = 0; i < destinos.length; i++) {
    const frente = piezasCocina.frentes[destinos[i]];
    pintarRotulo(frente.rotulo, frente.boton, NOMBRES_ZONA[destinos[i]], destinos[i], buscado);
    frente.boton.setAttribute("aria-expanded", String(ui.casaAbierto === DESTINOS_CASA[destinos[i]].mueble));
  }
}

function botonBarraActivo(destino) {
  if (ui.casaAbierto !== DESTINOS_CASA[destino].mueble) { return false; }
  if (destino === "nevera") { return ui.partes.nevera; }
  return destino !== "congelador" || !ui.partes.nevera;
}

function pintarBarra() {
  piezasCocina.barra.raiz.hidden = !ui.casaAbierto;
  const botones = piezasCocina.barra.botones;
  for (let i = 0; i < botones.length; i++) {
    const boton = botones[i].boton;
    const zona = boton.dataset.valor;
    ponerTexto(botones[i].total, String(contarZona(zona)));
    boton.setAttribute("aria-label", NOMBRES_ZONA[zona] + ". " + textoCosas(contarZona(zona)));
    if (botonBarraActivo(zona)) {
      boton.setAttribute("aria-current", "true");
    } else {
      boton.removeAttribute("aria-current");
    }
  }
}

function crearMarcaEnLista(texto) {
  return crearEtiqueta("etiqueta-carro", ICONO_CARRO, texto);
}

const ICONOS_ESTADO = { poco: ICONOS_CADUCIDAD.caducado, acabado: ICONO_CERRAR };
const ESTADOS_CORTOS = { poco: "Poco", acabado: "Acabado" };

/* "Leche · 3": el número acompaña siempre al nombre de lo que se cuenta */
function crearNombreProducto(producto, existencia) {
  const nombre = crear("span", "producto-nombre", producto.nombre);
  if (producto.cuenta) {
    nombre.append(" ", crear("span", "producto-cantidad", "·\u00A0" + formatearNumero(existencia.cantidad)));
  }
  return nombre;
}

function crearRotuloProducto(producto, existencia) {
  const rotulo = crear("span", "producto-rotulo");
  rotulo.appendChild(crearNombreProducto(producto, existencia));
  const estado = estadoDe(existencia);
  if (estado !== "hay") {
    rotulo.appendChild(crearEtiqueta("estado-" + estado, ICONOS_ESTADO[estado], ESTADOS_CORTOS[estado]));
  }
  if (existencia.caduca) { rotulo.appendChild(crearPlazoCorto(existencia.caduca)); }
  if (pendienteDeProducto(producto.id)) { rotulo.appendChild(crearMarcaEnLista("En lista")); }
  return rotulo;
}

/* La foto, si la hay, sustituye al dibujo */
function crearImagenProducto(producto, nivel) {
  const imagen = crear("span", "producto-imagen");
  const direccion = fotoEnListaYCasa(producto);
  function crearSuDibujo() { return crearDibujo(producto, nivel); }
  imagen.appendChild(direccion ? crearFoto(direccion, "producto-foto", crearSuDibujo) : crearSuDibujo());
  return imagen;
}

function crearFichaProducto(producto, indice, buscado) {
  const existencia = existenciaDe(producto.id);
  const fila = crear("li", "producto");
  fila.style.setProperty("--i", Math.min(indice, MAXIMO_ESCALONADOS));
  const boton = crearBoton("producto-casa", "abrirProductoCasa", producto.id);
  const estado = estadoDe(existencia);
  boton.classList.add("nivel-" + estado);
  if (buscado) { boton.classList.add(contieneTexto(producto.nombre, buscado) ? "coincide" : "no-coincide"); }
  if (ui.casaResaltado === producto.id) { boton.classList.add("resaltado"); }
  boton.setAttribute("aria-label", textoProductoCasa(producto));
  boton.append(crearImagenProducto(producto, estado), crearRotuloProducto(producto, existencia));
  fila.appendChild(boton);
  return fila;
}

function crearBalda(balda, desde, buscado) {
  const zona = crear("div", "balda balda-" + balda.id);
  const titulo = crear("h4", "balda-nombre", balda.nombre);
  const lista = crear("ul", "balda-productos");
  lista.setAttribute("aria-label", balda.nombre);
  for (let i = 0; i < balda.productos.length; i++) {
    lista.appendChild(crearFichaProducto(balda.productos[i], desde + i, buscado));
  }
  zona.append(titulo, lista);
  return zona;
}

function crearBaldaVacia() {
  const zona = crear("div", "balda balda-vacia");
  zona.appendChild(crear("p", "nada", "Aquí no hay nada todavía."));
  return zona;
}

function pintarBaldas(interior, baldas, buscado) {
  interior.replaceChildren();
  let desde = 0;
  for (let i = 0; i < baldas.length; i++) {
    interior.appendChild(crearBalda(baldas[i], desde, buscado));
    desde += baldas[i].productos.length;
  }
  if (baldas.length === 0) { interior.appendChild(crearBaldaVacia()); }
}

function textoMando(parte) {
  return (ui.partes[parte] ? "Cerrar " : "Abrir ") + ARTICULOS_PARTE[parte];
}

function pintarCompartimento(parte, buscado) {
  const piezas = piezasCocina.muebles.frigo.partes[parte];
  ponerTexto(piezas.titulo, tituloDeZona(parte));
  pintarBaldas(piezas.interior, repartirMueble(parte, productosEnUbicacion(parte, "")), buscado);
  ponerTexto(piezas.boton, textoMando(parte));
  pintarRotulo(piezas.rotulo, piezas.boton, textoMando(parte), parte, buscado);
}

function pintarInterior(mueble, buscado) {
  const piezas = piezasCocina.muebles[mueble];
  if (mueble !== "frigo") {
    ponerTexto(piezas.titulo, tituloDeZona(mueble));
    pintarBaldas(piezas.interior, repartirMueble(mueble, productosEnUbicacion(mueble, "")), buscado);
    return;
  }
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    pintarCompartimento(PARTES_FRIGO[i], buscado);
  }
}

/* Una palabra o etiqueta que no cabe en su columna deja esa balda a dos columnas */
function ajustarColumnas(mueble) {
  const listas = mueble.querySelectorAll(".balda-productos");
  for (let i = 0; i < listas.length; i++) {
    listas[i].classList.remove("dos-columnas");
    const textos = listas[i].querySelectorAll(".producto-nombre, .producto-rotulo .etiqueta");
    for (let j = 0; j < textos.length; j++) {
      if (textos[j].scrollWidth > textos[j].clientWidth) {
        listas[i].classList.add("dos-columnas");
        break;
      }
    }
  }
}

/* La escena cerrada ocupa el hueco que queda en pantalla; con las tarjetas de "Caduca antes" abiertas no se recalcula */
function ajustarAltoEscena() {
  const gastarDesplegado = ui.gastarAbierto && !porId("gastar-primero").hidden;
  if (!piezasCocina || gastarDesplegado || piezasCocina.escena.getClientRects().length === 0) { return; }
  const contenido = porId("contenido");
  const arriba = piezasCocina.escena.getBoundingClientRect().top - contenido.getBoundingClientRect().top + contenido.scrollTop;
  const alto = Math.min(contenido.clientHeight - arriba - MARGEN_ESCENA, ALTO_MAXIMO_ESCENA);
  piezasCocina.escena.style.setProperty("--alto-escena", Math.max(alto, 0) + "px");
}

function alRedimensionarCocina() {
  if (piezasCocina && ui.casaAbierto) { ajustarColumnas(piezasCocina.muebles[ui.casaAbierto].raiz); }
  ajustarAltoEscena();
}

/* Lo que no se ve no puede recibir el foco ni leerse */
function dejarAccesible(elemento, accesible) {
  elemento.inert = !accesible;
  if (accesible) {
    elemento.removeAttribute("aria-hidden");
  } else {
    elemento.setAttribute("aria-hidden", "true");
  }
}

function plegarParte(parte) {
  piezasCocina.muebles.frigo.partes[parte].raiz.classList.add("plegado");
}

/* Una puerta cerrada se encoge solo cuando ya ha terminado de cerrarse */
function aplicarPuertaFrio(parte) {
  const piezas = piezasCocina.muebles.frigo.partes[parte];
  const abierta = ui.partes[parte] && !animacionCocina.esperando;
  clearTimeout(animacionCocina.plegado[parte]);
  if (abierta) {
    piezas.raiz.classList.remove("plegado");
    /* Se fuerza el cálculo para que la puerta gire con su altura definitiva */
    piezas.raiz.getBoundingClientRect();
  } else if (piezas.raiz.classList.contains("abierto")) {
    animacionCocina.plegado[parte] = setTimeout(plegarParte, duracionCierre(), parte);
  } else if (!ui.partes[parte]) {
    plegarParte(parte);
  }
  piezas.raiz.classList.toggle("abierto", abierta);
  piezas.boton.setAttribute("aria-expanded", String(ui.partes[parte]));
  dejarAccesible(piezas.interior, ui.partes[parte]);
}

/* Pone las puertas como dice ui */
function aplicarPuertas() {
  const muebles = piezasCocina.muebles;
  const listo = !animacionCocina.esperando;
  muebles.almacen.raiz.classList.toggle("puertas-abiertas", listo && ui.casaAbierto === "almacen");
  muebles.bano.raiz.classList.toggle("puertas-abiertas", listo && ui.casaAbierto === "bano");
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    aplicarPuertaFrio(PARTES_FRIGO[i]);
  }
}

function crearResultado(producto) {
  const fila = crear("li");
  const boton = crearBoton("boton boton-borde boton-ancho resultado", "verEnCasa", producto.id);
  boton.append(crear("strong", "", producto.nombre), crear("span", "", " · " + lugarDe(producto, ", ")));
  fila.appendChild(boton);
  return fila;
}

function pintarResultados(buscado) {
  const zona = porId("casa-resultados");
  zona.replaceChildren();
  let encontrados = 0;
  for (let i = 0; i < UBICACIONES.length; i++) {
    const productos = productosEnUbicacion(UBICACIONES[i].id, buscado);
    for (let j = 0; buscado && j < productos.length; j++) {
      zona.appendChild(crearResultado(productos[j]));
      encontrados++;
    }
  }
  zona.hidden = encontrados === 0;
  const vacia = datos.existencias.length === 0 ? "Casa está vacía: apunta un tique o añade el primer producto." : "";
  ponerTexto(porId("casa-vacio"), textoDeCasaSinResultados(buscado, encontrados) || vacia);
}

function actualizarCocina(buscado) {
  if (!piezasCocina) { crearCocina(); }
  const texto = buscado.trim();
  piezasCocina.raiz.dataset.abierto = ui.casaAbierto || "";
  pintarFrentes(texto);
  pintarBarra();
  piezasCocina.escena.hidden = Boolean(ui.casaAbierto);
  const muebles = Object.keys(piezasCocina.muebles);
  for (let i = 0; i < muebles.length; i++) {
    const abierto = ui.casaAbierto === muebles[i];
    piezasCocina.muebles[muebles[i]].raiz.hidden = !abierto;
    if (abierto) {
      pintarInterior(muebles[i], texto);
      ajustarColumnas(piezasCocina.muebles[muebles[i]].raiz);
    }
  }
  aplicarPuertas();
  pintarResultados(texto);
  ajustarAltoEscena();
}

/* ---------- Abrir y cerrar ---------- */
function quitarRecienAbierto() {
  piezasCocina.raiz.classList.remove("recien-abierto");
}

/* Solo los productos recién enseñados entran escalonados */
function animarProductos() {
  clearTimeout(animacionCocina.recien);
  piezasCocina.raiz.classList.add("recien-abierto");
  animacionCocina.recien = setTimeout(quitarRecienAbierto, DURACION_ENTRADA_PRODUCTOS);
}

/* Si mientras tanto se ha pedido cerrar, las puertas ya no se abren */
function girarPuertas() {
  if (animacionCocina.cierre) { return; }
  animacionCocina.esperando = false;
  aplicarPuertas();
}

/* Dos fotogramas de margen para que el navegador pinte las puertas cerradas antes de girarlas */
function esperarSegundoFotograma() {
  requestAnimationFrame(girarPuertas);
}

function partesCerradas() {
  const partes = {};
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    partes[PARTES_FRIGO[i]] = false;
  }
  return partes;
}

function partesDe(destino) {
  const abiertas = DESTINOS_CASA[destino].partes;
  const partes = partesCerradas();
  for (let i = 0; i < abiertas.length; i++) {
    partes[abiertas[i]] = true;
  }
  return partes;
}

function cancelarCierre() {
  clearTimeout(animacionCocina.cierre);
  animacionCocina.cierre = 0;
}

function cancelarDesplazamiento() {
  clearTimeout(animacionCocina.desplazamiento);
}

function plegarPartesCerradas() {
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    if (!ui.partes[PARTES_FRIGO[i]]) { plegarParte(PARTES_FRIGO[i]); }
  }
}

/* Enseña el mueble del destino con sus puertas abiertas */
function desplegarMueble(destino) {
  const mueble = DESTINOS_CASA[destino].mueble;
  const cambiaDeMueble = ui.casaAbierto !== mueble;
  cancelarCierre();
  cancelarDesplazamiento();
  ui.casaAbierto = mueble;
  ui.partes = partesDe(destino);
  if (cambiaDeMueble) {
    animacionCocina.esperando = true;
    if (piezasCocina) { plegarPartesCerradas(); }
  }
  animarProductos();
  renderizar();
  if (cambiaDeMueble) { requestAnimationFrame(esperarSegundoFotograma); }
  mostrarMueble(destino);
}

function abrirMueble(destino) {
  desplegarMueble(destino);
  if (destino === "congelador") {
    animacionCocina.desplazamiento = setTimeout(desplazarAParte, ESPERA_DESPLIEGUE, destino);
  }
}

/* Sube la puerta hasta justo debajo de la barra pegajosa */
function desplazarAParte(parte) {
  const raiz = piezasCocina.muebles.frigo.partes[parte].boton;
  const hueco = raiz.getBoundingClientRect().top - piezasCocina.barra.raiz.getBoundingClientRect().bottom - 4;
  porId("contenido").scrollBy({ top: hueco, behavior: sinMovimiento() ? "auto" : "smooth" });
}

/* El título del mueble y, en el frigorífico, el de la parte pedida */
function tituloDeDestino(destino) {
  const mueble = piezasCocina.muebles[DESTINOS_CASA[destino].mueble];
  return mueble.partes ? mueble.partes[destino].titulo : mueble.titulo;
}

function mostrarMueble(destino) {
  tituloDeDestino(destino).focus({ preventScroll: true });
  piezasCocina.raiz.scrollIntoView({ block: "start" });
}

function frenteDeVuelta() {
  if (ui.casaAbierto !== "frigo") { return ui.casaAbierto; }
  return ui.partes.nevera ? "nevera" : "congelador";
}

function terminarCierre(destino) {
  animacionCocina.cierre = 0;
  animacionCocina.esperando = false;
  ui.casaAbierto = null;
  ui.casaResaltado = null;
  ui.partes = partesCerradas();
  renderizar();
  const frente = piezasCocina.frentes[destino].boton;
  frente.focus({ preventScroll: true });
  frente.scrollIntoView({ block: "nearest" });
}

function cerrarMueble() {
  if (!ui.casaAbierto || animacionCocina.cierre) { return; }
  const destino = frenteDeVuelta();
  const mueble = piezasCocina.muebles[ui.casaAbierto].raiz;
  cancelarDesplazamiento();
  mueble.classList.remove("puertas-abiertas");
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    clearTimeout(animacionCocina.plegado[PARTES_FRIGO[i]]);
    piezasCocina.muebles.frigo.partes[PARTES_FRIGO[i]].raiz.classList.remove("abierto");
  }
  animacionCocina.cierre = setTimeout(terminarCierre, duracionCierre(), destino);
}

function alternarParte(parte) {
  ui.partes[parte] = !ui.partes[parte];
  if (ui.partes[parte]) { animarProductos(); }
  renderizar();
}

/* Parte abierta del frigorífico en la que está el foco, o null */
function parteConFoco() {
  if (ui.casaAbierto !== "frigo") { return null; }
  for (let i = 0; i < PARTES_FRIGO.length; i++) {
    const parte = piezasCocina.muebles.frigo.partes[PARTES_FRIGO[i]];
    if (ui.partes[PARTES_FRIGO[i]] && parte.raiz.contains(document.activeElement)) { return PARTES_FRIGO[i]; }
  }
  return null;
}

function alTeclaCasa(evento) {
  if (evento.key !== "Escape" || !ui.casaAbierto || ui.casaVista !== "cocina" || evento.target.tagName === "INPUT") { return; }
  evento.preventDefault();
  const parte = parteConFoco();
  if (parte) {
    alternarParte(parte);
    piezasCocina.muebles.frigo.partes[parte].boton.focus();
  } else {
    cerrarMueble();
  }
}

function cambiarVistaCasa(vista) {
  ui.casaVista = vista;
  renderizar();
}

/* ---------- Ir a un resultado de la búsqueda ---------- */
function fichaDentroDe(zona, id) {
  return zona.querySelector('[data-foco="abrirProductoCasa-' + id + '"]');
}

function fichaEnCocina(id) {
  return fichaDentroDe(piezasCocina.raiz, id);
}

function quitarResaltado() {
  ui.casaResaltado = null;
  const marcada = piezasCocina.raiz.querySelector(".resaltado");
  if (marcada) { marcada.classList.remove("resaltado"); }
}

function mostrarResultado(id) {
  const ficha = fichaEnCocina(id);
  if (!ficha) { return; }
  ficha.focus({ preventScroll: true });
  ficha.scrollIntoView({ block: "center" });
}

function verEnCasa(valor) {
  const producto = productoPorId(valor);
  clearTimeout(animacionCocina.resaltado);
  ui.casaResaltado = producto.id;
  desplegarMueble(producto.ubicacion);
  /* Se espera a que el mueble termine de abrirse antes de desplazar la vista */
  setTimeout(mostrarResultado, ESPERA_RESULTADO, producto.id);
  animacionCocina.resaltado = setTimeout(quitarResaltado, DURACION_RESALTADO);
}

/* ---------- Panel del producto ---------- */
function abrirProductoCasa(valor) {
  ui.casaProducto = valor;
  ocultarAviso();
  pintarPanelCasa();
  porId("casa-producto").showModal();
}

function pintarEstadosPanel(producto, existencia) {
  const grupo = porId("casa-producto-estados");
  grupo.replaceChildren();
  grupo.setAttribute("aria-label", "Cuánto queda de " + producto.nombre);
  for (let i = 0; i < ESTADOS_CASA.length; i++) {
    const estado = ESTADOS_CASA[i];
    const boton = crearBoton("estado-casa e-" + estado.id, "estadoDesdePanel", producto.id + ":" + estado.id);
    boton.setAttribute("aria-pressed", String(existencia.estado === estado.id));
    boton.append(crearIcono(ICONO_MARCA, 18), estado.nombre);
    grupo.appendChild(boton);
  }
}

/* Un botón desactivado pierde el foco: en ese caso pasa al de sumar */
function pintarContadorPanel(producto, existencia) {
  ponerTexto(porId("casa-producto-cantidad"), textoQuedan(existencia));
  const botones = porId("casa-producto-cuenta").querySelectorAll("button");
  for (let i = 0; i < botones.length; i++) {
    const resta = botones[i].dataset.accion === "quedaUnoMenos";
    const teniaFoco = botones[i] === document.activeElement;
    botones[i].dataset.valor = producto.id;
    botones[i].disabled = resta && existencia.cantidad <= 0;
    if (botones[i].disabled && teniaFoco) { porId("casa-producto-mas").focus(); }
  }
}

/* Lo contado tiene contador; lo demás, los tres estados */
function pintarNivelPanel(producto, existencia) {
  const contado = Boolean(producto.cuenta);
  porId("casa-producto-estados").hidden = contado;
  porId("casa-producto-cuenta").hidden = !contado;
  if (contado) {
    pintarContadorPanel(producto, existencia);
  } else {
    pintarEstadosPanel(producto, existencia);
  }
}

/* Los botones de las tarjetas de "Caduca antes", sin "Más": para eso está "Ver ficha" */
const ACCIONES_DE_PANEL = { tirar: "tirarDesdePanel", gastado: "gastadoDesdePanel", congelar: "congelarDesdePanel" };

function pintarAccionesPanel(producto, existencia) {
  const zona = porId("casa-producto-acciones");
  zona.replaceChildren();
  const posibles = estadoDe(existencia) === "acabado" ? [] :
    accionesDeCaducidad(producto, nivelDeExistencia(existencia));
  for (let i = 0; i < posibles.length; i++) {
    if (!Object.hasOwn(ACCIONES_DE_PANEL, posibles[i])) { continue; }
    zona.appendChild(crearBoton("boton boton-borde", ACCIONES_DE_PANEL[posibles[i]], producto.id,
      TEXTOS_DE_CADUCIDAD[posibles[i]]));
  }
  zona.hidden = zona.childElementCount === 0;
}

function pintarPanelCasa() {
  const producto = productoPorId(ui.casaProducto);
  const existencia = producto && existenciaDe(producto.id);
  if (!existencia) { return; }
  const estado = estadoDe(existencia);
  porId("casa-producto-dibujo").replaceChildren(crearImagenProducto(producto, estado));
  porId("casa-producto-dibujo").className = "panel-escena nivel-" + estado;
  porId("casa-producto-nombre").textContent = producto.nombre;
  porId("casa-producto-atribucion").hidden = !usaFotoDeFuera(producto);
  porId("casa-producto-lugar").textContent = lugarDe(producto, " · ");
  const plazo = porId("casa-producto-plazo");
  plazo.replaceChildren();
  if (existencia.caduca) { plazo.appendChild(crearPlazo(existencia.caduca, existencia.estimada)); }
  if (pendienteDeProducto(producto.id)) { plazo.appendChild(crearMarcaEnLista("En la lista")); }
  pintarNivelPanel(producto, existencia);
  pintarAccionesPanel(producto, existencia);
  porId("casa-producto-ficha").dataset.valor = producto.id;
  porId("casa-producto-eliminar").dataset.valor = producto.id;
}

function cerrarPanelCasa() {
  porId("casa-producto").close();
}

/* "Se acabó" cierra el panel para que se vea el aviso con Deshacer */
function estadoDesdePanel(valor) {
  if (valor.split(":")[1] === "acabado") {
    cerrarPanelCasa();
    marcarEstado(valor);
    return;
  }
  marcarEstado(valor);
  porId("casa-producto").querySelector('[data-valor="' + valor + '"]').focus();
}

function tirarDesdePanel(valor) {
  cerrarPanelCasa();
  tirar(valor);
}

function gastadoDesdePanel(valor) {
  cerrarPanelCasa();
  gastado(valor);
}

function congelarDesdePanel(valor) {
  cerrarPanelCasa();
  congelar(valor);
}

function fichaDesdePanel(valor) {
  cerrarPanelCasa();
  abrirFicha(valor);
}

/* El evento close cubre los botones y la tecla Escape */
function alCerrarPanelCasa() {
  const id = ui.casaProducto;
  ui.casaProducto = null;
  if (id === null || document.querySelector("dialog[open]")) { return; }
  /* En el inventario se vuelve a la fila, sin mover el scroll */
  if (ui.casaVista === "lista") {
    const fila = fichaDentroDe(porId("casa"), id);
    if (fila) { fila.focus({ preventScroll: true }); }
    return;
  }
  const ficha = fichaEnCocina(id);
  if (ficha && estaDisponible(ficha)) {
    ficha.focus({ preventScroll: true });
  } else if (ui.casaAbierto) {
    tituloDeDestino(frenteDeVuelta()).focus({ preventScroll: true });
  }
}
