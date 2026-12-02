"use strict";
/* Copias de seguridad de la familia (solo Papá y Mamá) */

const COPIAS_A_LA_VISTA = 3;
const CONFIRMACION_RESTAURAR = "RESTAURAR";
const ORIGENES_COPIA = {
  semanal: "Automática",
  manual: "Hecha a mano",
  "antes-de-restaurar": "De antes de restaurar",
  archivo: "Subida desde un archivo"
};
const AVISO_COPIA_PERDIDA = "Esa copia ya no está. Cierra y vuelve a abrir este apartado.";
const AVISO_CAMBIOS_SIN_ENVIAR =
  "Este móvil tiene cambios sin enviar. Espera a que se envíen (con cobertura) y vuelve a intentarlo.";

/* La lista descargada, si se ven todas y la copia preparada para guardar: { id, archivo } */
const copiasVista = { lista: [], todas: false, preparada: null };

function notaDeCopias(texto) {
  ponerTexto(porId("copias-nota"), texto);
}

function textoFechaDeCopia(copia) {
  const hora = new Date(copia.creado).toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" });
  return fechaCorta(copia.creado) + ", " + hora;
}

function textoDeCosas(total) {
  return total + (total === 1 ? " cosa" : " cosas");
}

function textoDetalleDeCopia(copia) {
  const partes = [ORIGENES_COPIA[copia.origen] || "Copia", textoDeCosas(copia.entidades)];
  if (copia.autor) { partes.push(nombreDe(copia.autor)); }
  return partes.join(" · ");
}

function crearBotonDeCopia(accion, copia, texto) {
  const boton = crearBoton("boton boton-borde", accion, String(copia.id), texto);
  boton.setAttribute("aria-label", texto + ", copia del " + textoFechaDeCopia(copia));
  return boton;
}

function crearFilaDeCopia(copia) {
  const info = crear("span", "info");
  info.append(crear("span", "nombre", textoFechaDeCopia(copia)), crear("span", "meta", textoDetalleDeCopia(copia)));
  const preparada = copiasVista.preparada !== null && copiasVista.preparada.id === String(copia.id);
  const botones = crear("div", "par");
  botones.append(
    preparada ? crearBotonDeCopia("guardarCopiaPreparada", copia, "Guardar en Archivos") :
      crearBotonDeCopia("prepararCopiaParaGuardar", copia, "Preparar copia"),
    crearBotonDeCopia("pedirRestaurarCopia", copia, "Restaurar")
  );
  const fila = crear("li", "fila-copia");
  fila.append(info, botones);
  return fila;
}

function pintarCopias() {
  const lista = porId("copias-lista");
  const total = copiasVista.lista.length;
  const visibles = copiasVista.todas ? total : Math.min(total, COPIAS_A_LA_VISTA);
  lista.replaceChildren();
  for (let i = 0; i < visibles; i++) {
    lista.appendChild(crearFilaDeCopia(copiasVista.lista[i]));
  }
  lista.hidden = total === 0;
  porId("copias-mas").hidden = visibles === total;
  porId("copias-mas").textContent = "Ver las demás (" + (total - visibles) + ")";
}

function verTodasLasCopias() {
  copiasVista.todas = true;
  pintarCopias();
}

function olvidarCopias() {
  copiasVista.lista = [];
  copiasVista.todas = false;
  copiasVista.preparada = null;
  notaDeCopias("");
  pintarCopias();
}

async function descargarListaDeCopias() {
  const respuesta = await pedirEnFamilia("GET", "/api/copias", undefined, "copias-nota", AVISO_SIN_RUTA);
  if (!respuesta) { return; }
  copiasVista.lista = respuesta.copias;
  if (copiasVista.lista.length === 0) { notaDeCopias("Todavía no hay ninguna copia."); }
  pintarCopias();
}

function alAbrirCopias() {
  olvidarCopias();
  if (porId("bloque-copias").open) { descargarListaDeCopias(); }
}

async function hacerCopiaAhora() {
  const boton = porId("copias-hacer");
  boton.disabled = true;
  const respuesta = await pedirEnFamilia("POST", "/api/copias", undefined, "copias-nota", AVISO_SIN_RUTA);
  if (respuesta) {
    await descargarListaDeCopias();
    notaDeCopias("Copia hecha.");
  }
  boton.disabled = false;
}

function buscarCopia(id) {
  const posicion = posicionPor(copiasVista.lista, "id", Number(id));
  return posicion >= 0 ? copiasVista.lista[posicion] : null;
}

function enfocarBotonDeCopia(accion, id) {
  const boton = porId("copias-lista").querySelector('[data-foco="' + accion + "-" + id + '"]');
  if (boton) { boton.focus(); }
}

/* Primer toque: se descarga la copia y queda lista para guardarla */
async function prepararCopiaParaGuardar(id) {
  const copia = buscarCopia(id);
  notaDeCopias("Preparando…");
  try {
    const contenido = await pedirArchivoApi("/api/copias/" + copia.id);
    const nombre = "lista-compra-copia-" + diaParaNombre(copia.creado) + ".json";
    copiasVista.preparada = { id: id, archivo: crearArchivoJson(contenido, nombre) };
    notaDeCopias("Lista. Pulsa «Guardar en Archivos».");
    pintarCopias();
    enfocarBotonDeCopia("guardarCopiaPreparada", id);
  } catch (error) {
    atenderFalloDeSesion(error);
    notaDeCopias(textoDeFallo(error, AVISO_COPIA_PERDIDA));
  }
}

/* Segundo toque: sin esperas antes de abrir la hoja de compartir */
async function guardarCopiaPreparada() {
  notaDeCopias(await guardarArchivo(copiasVista.preparada.archivo));
}

/* Restaurar con cambios sin enviar los mezclaría con la copia: primero tienen que salir */
function puedeRestaurar() {
  confirmarCambios();
  if (lotesRetenidos().length === 0) { return true; }
  sincronizar();
  notaDeCopias(AVISO_CAMBIOS_SIN_ENVIAR);
  return false;
}

async function confirmarRestauracion(copia) {
  const fecha = textoFechaDeCopia(copia);
  const primera = await preguntar("¿Restaurar esta copia?",
    "La lista, la casa y los gastos volverán a como estaban el " + fecha + " (" + textoDeCosas(copia.entidades) +
    "). Antes se guarda cómo está todo ahora, por si te arrepientes. Los móviles con cambios sin enviar los añadirán después.",
    "Continuar");
  if (!primera) { return false; }
  return preguntar("¿Seguro? Cambia para toda la familia",
    "Todos veréis la copia del " + fecha + " en lugar de lo que hay ahora.", "Sí, restaurar");
}

async function pedirRestaurarCopia(id) {
  const copia = buscarCopia(id);
  notaDeCopias("");
  if (!puedeRestaurar() || !(await confirmarRestauracion(copia)) || !puedeRestaurar()) { return; }
  notaDeCopias("Restaurando…");
  const respuesta = await pedirEnFamilia("POST", "/api/copias/" + copia.id + "/restaurar",
    { confirmar: CONFIRMACION_RESTAURAR }, "copias-nota", AVISO_COPIA_PERDIDA);
  if (!respuesta) { return; }
  await recargarTrasRestaurar();
  notaDeCopias("Restaurada la copia del " + textoFechaDeCopia(copia) + ". Antes se ha guardado cómo estaba todo.");
}

/* Se pide el estado entero ya, sin esperar al siguiente sondeo */
async function recargarTrasRestaurar() {
  sincro.pendienteEstado = true;
  guardarMarcas();
  await sincronizar();
  copiasVista.preparada = null;
  await descargarListaDeCopias();
}
