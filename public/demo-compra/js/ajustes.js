"use strict";
/* Pestaña Ajustes */

/* ---------- Ajustes ---------- */
/* El Deshacer pendiente es de quien hizo el cambio: no pasa a la siguiente persona */
function cambiarUsuario(usuario) {
  dejarDeMirarLista();
  ocultarAviso();
  ui.usuario = usuario;
  renderizar();
  notificarPreguntas();
}

/* Marca en Ajustes quién está usando la app */
function renderizarUsuario() {
  const radios = porId("usuarios").querySelectorAll("input");
  for (let i = 0; i < radios.length; i++) {
    radios[i].checked = radios[i].value === ui.usuario;
  }
}

/* "Soy…" (modo local) y "Invitar a": los miembros de la familia, con sus nombres */
function pintarMiembrosEnAjustes() {
  const miembros = miembrosDeLaFamilia();
  porId("usuarios").replaceChildren();
  for (let i = 0; i < miembros.length; i++) {
    const marcada = miembros[i].id === ui.usuario;
    porId("usuarios").appendChild(crearOpcionRadio("usuario", miembros[i].id, miembros[i].nombre, marcada));
  }
  crearOpciones(porId("invitacion-usuario"), miembros, miembros[Math.min(1, miembros.length - 1)].id);
}

/* Partes que no cambian al usar la app: supermercados y avisos; los miembros, solo si los cambia el servidor */
function renderizarAjustesFijos() {
  marcarPreferencias();
  pintarMiembrosEnAjustes();
  const tiendas = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    tiendas.push({ id: TIENDAS[i], nombre: TIENDAS[i] });
  }
  crearOpciones(porId("orden-tienda"), tiendas, ui.tiendaOrden);
  for (let i = 0; i < AVISOS.length; i++) {
    const etiqueta = crear("label", "interruptor", AVISOS[i]);
    const control = crear("input");
    control.type = "checkbox";
    control.setAttribute("role", "switch");
    control.checked = true;
    etiqueta.appendChild(control);
    const fila = crear("li");
    fila.appendChild(etiqueta);
    porId("avisos").appendChild(fila);
  }
}

/* ---------- Restablecer demo ---------- */
function pedirRestablecer() {
  ocultarAviso();
  porId("restablecer").showModal();
}

/* Se vuelve a abrir la app para empezar de cero, sin restos en pantalla */
function restablecerDemo() {
  borrarGuardado(CLAVE_DATOS);
  borrarGuardado(CLAVE_HISTORIAL);
  borrarFotosDeRecetas();
  olvidarFotosDeFamilia().then(function volverAAbrir() { location.reload(); });
}

/* Al entrar en Ajustes se preparan los avisos; al salir se quitan los códigos de la pantalla */
function alCambiarDeAjustes(pestana) {
  /* Al entrar y al salir se vuelve a la portada */
  ui.apartado = null;
  mostrarApartado();
  if (pestana === "ajustes") {
    refrescarMiembros();
    prepararPush();
  } else {
    cerrarRecuperacion();
  }
}

/* Plegar el bloque no basta: puede haber códigos a la vista */
function cerrarRecuperacion() {
  porId("bloque-recuperacion").open = false;
  olvidarCodigos();
}

/* ---------- Portada y apartados ---------- */
function mostrarApartado() {
  porId("ajustes-portada").hidden = ui.apartado !== null;
  const apartados = document.querySelectorAll(".apartado-ajustes");
  for (let i = 0; i < apartados.length; i++) {
    apartados[i].hidden = apartados[i].dataset.apartado !== ui.apartado;
  }
}

function irAApartado(apartado, idDelFoco) {
  ocultarAviso();
  ui.apartado = apartado;
  mostrarApartado();
  renderizar();
  porId("contenido").scrollTop = 0;
  porId(idDelFoco).focus({ preventScroll: true });
}

function abrirApartado(apartado) {
  irAApartado(apartado, "titulo-" + apartado);
}

/* El foco vuelve a la fila del apartado que estaba abierto */
function cerrarApartado() {
  cerrarRecuperacion();
  irAApartado(null, "fila-" + ui.apartado);
}

function renderizarAjustes() {
  porId("avisos-sin-familia").hidden = estaSincronizado() || esDemo();
  renderizarOrden();
  renderizarAprendido();
  renderizarAjustesDeOfertas();
  marcarInterruptorDeFotos();
  pintarContadorSinFoto();
  pintarEstadoDeFotos();
}

function crearBotonOrden(seccion, sentido, texto, icono, posible) {
  const boton = crearBoton("boton boton-borde", "moverSeccion", seccion.id + ":" + sentido);
  boton.setAttribute("aria-label", texto + " " + seccion.nombre);
  boton.append(crearIcono(icono, 20), texto);
  boton.disabled = !posible;
  return boton;
}

function renderizarOrden() {
  const orden = buscarTienda(ui.tiendaOrden).ordenSecciones;
  const lista = porId("orden-secciones");
  lista.replaceChildren();
  for (let i = 0; i < orden.length; i++) {
    const seccion = buscarSeccion(orden[i]);
    const info = crear("span", "info");
    info.append(crearIcono(seccion.icono, 26), (i + 1) + ". " + seccion.nombre);
    const fila = crear("li", "orden");
    fila.append(
      info,
      crearBotonOrden(seccion, -1, "Subir", ICONO_SUBIR, i > 0),
      crearBotonOrden(seccion, 1, "Bajar", ICONO_BAJAR, i < orden.length - 1)
    );
    lista.appendChild(fila);
  }
}

function moverSeccion(valor) {
  const partes = valor.split(":");
  const orden = buscarTienda(ui.tiendaOrden).ordenSecciones;
  const posicion = orden.indexOf(partes[0]);
  const destino = posicion + Number(partes[1]);
  ocultarAviso();
  orden[posicion] = orden[destino];
  orden[destino] = partes[0];
  terminarCambio();
}

function renderizarAprendido() {
  const lista = porId("aprendido");
  lista.replaceChildren();
  for (let i = 0; i < datos.corregidos.length; i++) {
    const producto = productoPorId(datos.corregidos[i].productoId);
    const fila = crear("li", "", producto.nombre + " → " + buscarSeccion(producto.seccion).nombre);
    if (producto.tiendaHabitual) { fila.appendChild(crearMarcaTienda(producto.tiendaHabitual, true)); }
    lista.appendChild(fila);
  }
  if (datos.corregidos.length === 0) {
    lista.appendChild(crear("li", "", "Aún nada. Cambia la sección o el supermercado de un producto."));
  }
}

function alCambiarAjuste(evento) {
  const control = evento.target;
  if (Object.hasOwn(PREFERENCIAS, control.name)) {
    cambiarPreferencia(control.name, control.value);
  } else if (control.name === "usuario") {
    cambiarUsuario(control.value);
  } else if (control.id === "orden-tienda") {
    ui.tiendaOrden = control.value;
    renderizarOrden();
  } else if (control.dataset.tarjeta || control.dataset.preferido) {
    alCambiarAjusteDeOfertas(control);
  } else if (control.id === "fotos-mercadona") {
    cambiarFotos(control.checked);
    renderizar();
  } else if (control.id === "sin-cobertura") {
    alCambiarCobertura();
  }
}
