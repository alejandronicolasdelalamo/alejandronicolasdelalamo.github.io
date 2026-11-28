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

/* Partes que no cambian durante la sesión: usuarios, supermercados y avisos */
function renderizarAjustesFijos() {
  marcarPreferencias();
  const invitables = [];
  for (let i = 0; i < USUARIOS.length; i++) {
    porId("usuarios").appendChild(crearOpcionRadio("usuario", USUARIOS[i], USUARIOS[i], USUARIOS[i] === ui.usuario));
    invitables.push({ id: USUARIOS[i], nombre: USUARIOS[i] });
  }
  crearOpciones(porId("invitacion-usuario"), invitables, USUARIOS[1]);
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
  location.reload();
}

/* Al entrar en Ajustes se preparan los avisos; al salir se quitan los códigos de la pantalla */
function alCambiarDeAjustes(pestana) {
  if (pestana === "ajustes") {
    prepararPush();
  } else {
    porId("bloque-recuperacion").open = false;
    olvidarCodigos();
  }
}

function renderizarAjustes() {
  renderizarOrden();
  renderizarAprendido();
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
    const partes = [buscarSeccion(producto.seccion).nombre];
    if (producto.tiendaHabitual) { partes.push(producto.tiendaHabitual); }
    lista.appendChild(crear("li", "", producto.nombre + " → " + partes.join(" · ")));
  }
  if (datos.corregidos.length === 0) {
    lista.appendChild(crear("li", "", "Aún nada. Cambia la sección o el supermercado de un producto."));
  }
}

function alCambiarAjuste(evento) {
  const control = evento.target;
  if (control.name === "tema" || control.name === "letra") {
    cambiarPreferencia(control.name, control.value);
  } else if (control.name === "usuario") {
    cambiarUsuario(control.value);
  } else if (control.id === "orden-tienda") {
    ui.tiendaOrden = control.value;
    renderizarOrden();
  } else if (control.id === "sin-cobertura") {
    alCambiarCobertura();
  }
}
