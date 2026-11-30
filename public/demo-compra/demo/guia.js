"use strict";
/* La guía de la demo: la barra, el índice de lo que se puede probar y los rótulos de lo simulado */
(function prepararGuia() {
  const CLAVE_BIENVENIDA = "listaCompra.demoBienvenida";
  const ROTULO = "Simulado en la demo";
  const TIQUE_PEGADO = "MERCADONA\n27/11/2026\n6 LECHE SEMI 0,95 5,70\nPAN DE MOLDE 1,35\nPLATANO\n1,500 kg 1,79 €/kg 2,69\nTOTAL (€) 9,74";
  const FRASE_DE_CONFLICTO = "2 aguacates";
  /* Bloques y diálogos que llevan rótulo: [id, texto] */
  const ROTULOS = [
    ["siri", "No hay Siri ni token de verdad: prueba la frase en el campo de abajo."],
    ["consentimiento", "La foto no se envía a ningún sitio."],
    ["leyendo", "No hay IA: la respuesta es un ejemplo preparado."],
    ["familia", "La familia, sus móviles y los códigos son inventados."],
    ["alta", "La clave de alta es «demo». Los códigos solo valen dentro de esta demo."],
    ["cambiando-usuario", "El cambio solo ocurre dentro de la demo."],
    ["escaner-resultado", "La búsqueda del código usa datos de ejemplo."],
    ["zona-familia", "Familia y cambio de usuario funcionan con un servidor de mentira."],
    ["bloque-avisos", "No se piden permisos: el aviso sale dentro de la app."],
    ["bloque-copias", "Las copias se guardan solo en este navegador."],
    ["bloque-recuperacion", "Los códigos son falsos y empiezan por DEMO."]
  ];

  /* ---------- Piezas ---------- */
  function boton(clase, texto, alPulsarlo) {
    const nuevo = crear("button", "boton " + clase, texto);
    nuevo.type = "button";
    nuevo.addEventListener("click", alPulsarlo);
    return nuevo;
  }

  function crearDialogo(id, titulo, piezas) {
    const dialogo = crear("dialog", "demo-dialogo");
    dialogo.id = id;
    const encabezado = crear("h2", "", titulo);
    encabezado.id = id + "-titulo";
    encabezado.tabIndex = -1;
    dialogo.setAttribute("aria-labelledby", encabezado.id);
    function cerrar() { dialogo.close(); }
    const pie = crear("div", "botonera");
    pie.appendChild(boton("boton-borde", "Cerrar", cerrar));
    dialogo.append(encabezado);
    dialogo.append(...piezas);
    dialogo.appendChild(pie);
    document.body.appendChild(dialogo);
    return dialogo;
  }

  function abrirDialogoDeDemo(id) {
    porId(id).showModal();
    porId(id + "-titulo").focus();
  }

  function cerrarDialogos() {
    const abiertos = document.querySelectorAll("dialog[open]");
    for (let i = 0; i < abiertos.length; i++) {
      abiertos[i].close();
    }
  }

  /* ---------- Ir a cada sitio ---------- */
  function irA(pestana) {
    cerrarDialogos();
    if (ui.enCompra) { salirCompra(); }
    cambiarPestana(pestana);
  }

  function ensenar(id) {
    porId(id).scrollIntoView({ block: "start" });
  }

  function irAApartadoDeAjustes(apartado) {
    irA("ajustes");
    abrirApartado(apartado);
  }

  function abrirBloque(id) {
    irAApartadoDeAjustes(porId(id).closest(".apartado-ajustes").dataset.apartado);
    porId(id).open = true;
    ensenar(id);
  }

  function verCasa(vista) {
    irA("casa");
    cambiarVistaCasa(vista);
  }

  function irALista() { irA("lista"); }
  function irAModoCompra() { irA("lista"); entrarCompra(); }
  function irACocina() { verCasa("cocina"); }

  function irACaducidad() {
    verCasa("cocina");
    if (!ui.gastarAbierto) { alternarGastar(); }
    ensenar("gastar-primero");
  }

  function irAFavoritos() {
    irA("lista");
    ui.pastilla = "favoritos";
    abrirHabituales();
  }

  function irARecetas() { irA("recetas"); }
  function irAPrecios() { irA("ofertas"); }
  function irAGastos() { irA("gastos"); }

  function irAlTiquePegado() {
    irA("casa");
    abrirTique();
    const campo = porId("tique-texto");
    campo.value = TIQUE_PEGADO;
    campo.closest("details").open = true;
    campo.closest("details").scrollIntoView({ block: "start" });
  }

  function irAlTiqueConFoto() { irA("casa"); abrirTique(); }

  function irAProductoConFoto() {
    irA("casa");
    abrirDialogoDeDemo("demo-foto");
  }

  function irAlEscaner() { irA("casa"); abrirEscaner(); }
  function irAlDictado() { irA("lista"); abrirEscucha(); }
  function irASiri() { irA("ajustes"); abrirSiri(); }
  function irAWhatsapp() { irA("lista"); abrirMenuCompra(); }

  function irASincronizacion() {
    irA("lista");
    ponerTexto(porId("demo-vivo-nota"), "");
    abrirDialogoDeDemo("demo-vivo");
  }

  function irASinCobertura() {
    irAApartadoDeAjustes("datos");
    porId("sin-cobertura").closest(".apartado").scrollIntoView({ block: "start" });
  }

  function irAAvisos() { abrirBloque("bloque-avisos"); }
  function irACopias() { abrirBloque("bloque-copias"); }
  function irARecuperacion() { abrirBloque("bloque-recuperacion"); }
  function irAFotos() { abrirBloque("bloque-fotos"); }
  function irAFamilia() { irA("ajustes"); abrirFamilia(); }

  function irAlAlta() {
    irA("ajustes");
    porId("demo-alta-codigo").textContent = "";
    abrirDialogoDeDemo("demo-alta");
  }

  function irACambiarUsuario() {
    irAApartadoDeAjustes("familia");
    if (porId("otros-usuarios").hidden) { alternarOtrosUsuarios(); }
    ensenar("zona-familia");
  }

  async function irAEncargos() {
    irA("lista");
    mostrarAvisoDeDemo({ titulo: "La familia", cuerpo: globalThis.servidorDemo.papaVaAlMercadona() });
    await sincronizar();
  }

  function irAlHistorial() { irA("ajustes"); abrirHistorial(); }

  function irAApariencia() {
    irAApartadoDeAjustes("aspecto");
    document.querySelector('input[name="tema"]').closest("fieldset").scrollIntoView({ block: "start" });
  }

  /* [título, qué se puede hacer, cómo llegar] */
  const INDICE = [
    ["La lista", "Escribe «2 yogures y pan», marca, filtra por súper.", irALista],
    ["Modo compra", "La lista en grande para ir por el súper.", irAModoCompra],
    ["Casa y cocina", "Lo que hay, dibujado en la cocina o en lista.", irACocina],
    ["Caducidad", "Qué hay que gastar primero.", irACaducidad],
    ["La estrella de la lista", "Favoritos, frecuentes y listas, a un toque.", irAFavoritos],
    ["Recetas", "Por apartados y con lo de casa, con precios de ejemplo.", irARecetas],
    ["Precios", "Catálogo, ofertas y comparación, todo de ejemplo.", irAPrecios],
    ["Gastos", "Gasto del mes y compras hechas.", irAGastos],
    ["Tique pegado", "Ya va un texto de ejemplo: toca «Revisar texto».", irAlTiquePegado],
    ["Tique con foto", "Haz una foto o usa la de ejemplo.", irAlTiqueConFoto],
    ["Producto con foto", "Reconocer un producto por una foto.", irAProductoConFoto],
    ["Escáner de códigos", "Códigos de ejemplo, foto, a mano o tu cámara.", irAlEscaner],
    ["Dictado", "Dictar varias cosas a la vez.", irAlDictado],
    ["Siri", "Prueba lo que le dirías.", irASiri],
    ["Enviar por WhatsApp", "Abre WhatsApp con la lista de ejemplo.", irAWhatsapp],
    ["Sincronización y Deshacer", "Papá cambia cosas; mira qué pasa al deshacer.", irASincronizacion],
    ["Sin cobertura", "Corta la red, haz cambios y recupérala.", irASinCobertura],
    ["Voy yo y encargos", "Papá sale al súper: pídele algo.", irAEncargos],
    ["Avisos", "Actívalos y envía uno de prueba.", irAAvisos],
    ["Copias de seguridad", "Hacer, descargar y restaurar.", irACopias],
    ["Recuperar el acceso", "Códigos de un solo uso.", irARecuperacion],
    ["Fotos de este móvil", "Guardarlas y recuperarlas.", irAFotos],
    ["Familia", "Invitar, ver móviles y quitar acceso.", irAFamilia],
    ["Alta y canjear invitación", "Entra como si fuera un móvil nuevo.", irAlAlta],
    ["Cambiar de usuario", "Pasar este móvil a otra persona.", irACambiarUsuario],
    ["Quién cambió qué", "El historial de la familia.", irAlHistorial],
    ["Tema y tamaño de letra", "Claro, oscuro y letra grande.", irAApariencia]
  ];

  /* ---------- Índice y barra ---------- */
  function crearEntrada(entrada) {
    const nuevo = boton("boton-borde demo-entrada", undefined, entrada[2]);
    nuevo.append(crear("span", "", entrada[0]), crear("span", "meta", entrada[1]));
    const fila = crear("li");
    fila.appendChild(nuevo);
    return fila;
  }

  function crearIndice() {
    const lista = crear("ul", "demo-lista");
    for (let i = 0; i < INDICE.length; i++) {
      lista.appendChild(crearEntrada(INDICE[i]));
    }
    crearDialogo("demo-indice", "Qué puedes probar", [
      crear("p", "separado", "Es una demostración con datos inventados. Todo ocurre en tu navegador: no se envía nada a ningún servidor."),
      lista
    ]);
  }

  function abrirIndice() {
    cerrarDialogos();
    abrirDialogoDeDemo("demo-indice");
  }

  function pedirReinicio() {
    ocultarAviso();
    porId("restablecer").showModal();
  }

  function crearBarra() {
    const barra = crear("div", "demo-barra");
    barra.setAttribute("role", "region");
    barra.setAttribute("aria-label", "Demo");
    barra.append(
      crear("strong", "", "Demo"),
      boton("boton-borde", "Qué puedes probar", abrirIndice),
      boton("boton-borde", "Reiniciar demo", pedirReinicio)
    );
    const notificacion = crear("div", "demo-notificacion");
    notificacion.id = "demo-notificacion";
    notificacion.setAttribute("role", "status");
    notificacion.hidden = true;
    porId("franja").before(barra, notificacion);
  }

  /* ---------- Sincronización en vivo ---------- */
  /* Hace lo de Papá, lo cuenta y trae las novedades sin esperar al sondeo */
  async function hacerDePapa(accion) {
    ponerTexto(porId("demo-vivo-nota"), accion());
    await sincronizar();
  }

  function apuntarComoPapa() { hacerDePapa(globalThis.servidorDemo.papaApuntaPanYHuevos); }
  function salirComoPapa() { hacerDePapa(globalThis.servidorDemo.papaVaAlMercadona); }
  function cambiarComoPapa() { hacerDePapa(globalThis.servidorDemo.papaCambiaLoMismo); }

  /* Un cambio propio, otro de Papá encima y el aviso con "Deshacer" a la vista */
  async function probarConflicto() {
    if (globalThis.servidorDemo.red.sinRed) {
      ponerTexto(porId("demo-vivo-nota"), "Antes quita «Simular sin cobertura» en Ajustes.");
      return;
    }
    irA("lista");
    ejecutarFrase(FRASE_DE_CONFLICTO);
    await sincronizar();
    const hecho = globalThis.servidorDemo.papaCambiaLoMismo();
    await sincronizar();
    mostrarAvisoDeDemo({ titulo: hecho, cuerpo: "Ahora toca «Deshacer» abajo y mira qué pasa." });
  }

  function crearDialogoEnVivo() {
    const nota = crear("p", "nota-memoria");
    nota.id = "demo-vivo-nota";
    nota.setAttribute("role", "status");
    const botones = crear("div", "demo-columna");
    botones.append(
      boton("boton-primario", "Papá apunta pan y huevos", apuntarComoPapa),
      boton("boton-primario", "Papá va al Mercadona", salirComoPapa),
      boton("boton-primario", "Papá cambia lo mismo", cambiarComoPapa),
      boton("boton-acento", "Probar un Deshacer con conflicto", probarConflicto)
    );
    crearDialogo("demo-vivo", "La familia en vivo", [
      crear("p", "demo-rotulo", ROTULO),
      crear("p", "separado", "«Papá cambia lo mismo» toca lo último que has cambiado: si después deshaces, la app respeta lo suyo."),
      botones, nota
    ]);
  }

  /* ---------- Fotos de ejemplo ---------- */
  /* Dibuja una foto y la entrega a un selector de archivo como si se hubiera elegido */
  function entregarFotoDeEjemplo(idCampo, rotulo) {
    const lienzo = crear("canvas");
    lienzo.width = 600;
    lienzo.height = 800;
    const trazo = lienzo.getContext("2d");
    trazo.fillStyle = "#FFFFFF";
    trazo.fillRect(0, 0, lienzo.width, lienzo.height);
    trazo.fillStyle = "#14201A";
    trazo.font = "40px sans-serif";
    trazo.fillText(rotulo, 60, 120);
    function entregar(contenido) {
      const transferencia = new DataTransfer();
      transferencia.items.add(new File([contenido], "ejemplo.jpg", { type: "image/jpeg" }));
      porId(idCampo).files = transferencia.files;
      porId(idCampo).dispatchEvent(new Event("change"));
    }
    lienzo.toBlob(entregar, "image/jpeg", 0.8);
  }

  function usarTiqueDeEjemplo() {
    entregarFotoDeEjemplo("tique-archivo", "Tique de ejemplo");
  }

  function elegirFotoPropia() {
    porId("demo-foto").close();
    anadirConFoto();
  }

  function usarProductoDeEjemplo() {
    porId("demo-foto").close();
    ocultarAviso();
    ui.fotoPedida = { destino: pestanaDeDestino(), codigo: null };
    entregarFotoDeEjemplo("producto-archivo", "Producto de ejemplo");
  }

  function crearAyudasDeFoto() {
    const botones = crear("div", "demo-columna");
    botones.append(
      boton("boton-primario", "Usar una foto de ejemplo", usarProductoDeEjemplo),
      boton("boton-borde", "Hacer o elegir una foto", elegirFotoPropia)
    );
    crearDialogo("demo-foto", "Producto con foto", [
      crear("p", "demo-rotulo", ROTULO),
      crear("p", "separado", "La foto no se envía ni se analiza: la respuesta es un ejemplo preparado."),
      botones
    ]);
    const zona = crear("div", "demo-columna");
    zona.append(
      crear("p", "demo-rotulo", ROTULO + ": la foto no sale del navegador y la lectura es de ejemplo."),
      boton("boton-borde", "Usar una foto de ejemplo", usarTiqueDeEjemplo)
    );
    porId("tique-foto").after(zona);
  }

  /* ---------- Alta ---------- */
  function crearCodigoDePrueba() {
    porId("demo-alta-codigo").textContent = globalThis.servidorDemo.crearInvitacionDePrueba("Hija");
  }

  /* Este móvil olvida su acceso y se ve la pantalla de entrada */
  function entrarComoMovilNuevo() {
    cerrarDialogos();
    clearTimeout(sincro.temporizador);
    sincro.sesion = null;
    borrarGuardado(CLAVE_SESION);
    reiniciarSincronizacion();
    prepararModo();
    renderizar();
    mostrarAlta("");
  }

  function crearDialogoDeAlta() {
    const codigo = crear("p", "codigo-invitacion");
    codigo.id = "demo-alta-codigo";
    codigo.setAttribute("aria-live", "polite");
    const botones = crear("div", "demo-columna");
    botones.append(
      boton("boton-borde", "Crear un código para Hija", crearCodigoDePrueba),
      codigo,
      boton("boton-primario", "Entrar como un móvil nuevo", entrarComoMovilNuevo)
    );
    crearDialogo("demo-alta", "Alta y canjear invitación", [
      crear("p", "demo-rotulo", ROTULO),
      crear("p", "separado", "Apunta el código (o usa la clave de alta «demo», un código de recuperación o el código de familia «DEMO-FAMILIA-1») y entra como un móvil nuevo. «Reiniciar demo» lo deja todo como al principio."),
      botones
    ]);
  }

  /* ---------- Siri, escáner y rótulos ---------- */
  async function decirASiri(evento) {
    evento.preventDefault();
    const frase = porId("demo-siri-frase").value.trim();
    if (!frase) { return; }
    ponerTexto(porId("demo-siri-respuesta"), "Siri: " + globalThis.servidorDemo.decirASiri(sincro.sesion.usuario, frase));
    await sincronizar();
  }

  function crearPruebaDeSiri() {
    const formulario = crear("form", "demo-columna");
    formulario.noValidate = true;
    formulario.addEventListener("submit", decirASiri);
    const etiqueta = crear("label", "grupo", "Prueba lo que le dirías a Siri");
    const campo = crear("input", "campo");
    campo.id = "demo-siri-frase";
    campo.type = "text";
    campo.autocomplete = "off";
    campo.placeholder = "2 litros de leche";
    etiqueta.appendChild(campo);
    const enviar = crear("button", "boton boton-primario", "Decírselo");
    enviar.type = "submit";
    const respuesta = crear("p", "nota-memoria");
    respuesta.id = "demo-siri-respuesta";
    respuesta.setAttribute("role", "status");
    formulario.append(etiqueta, enviar, respuesta);
    porId("siri-titulo").closest(".hoja-cabecera").after(formulario);
  }

  /* La cámara y su permiso solo se piden al tocar este botón */
  function usarCamaraDeVerdad() {
    porId("escaner-camara").hidden = true;
    encenderCamara();
  }

  function crearBotonDeCamara() {
    const real = boton("boton-primario boton-ancho separado", "Usar la cámara de verdad", usarCamaraDeVerdad);
    porId("escaner-codigos").before(real, crear("p", "nota separado", "Lee el código en tu equipo: la imagen no sale de él."));
  }

  function crearRotulo(texto) {
    return crear("p", "demo-rotulo", ROTULO + ": " + texto);
  }

  function ponerRotulos() {
    for (let i = 0; i < ROTULOS.length; i++) {
      const destino = porId(ROTULOS[i][0]);
      const rotulo = crearRotulo(ROTULOS[i][1]);
      const titulo = destino.querySelector(":scope > h2, :scope > summary, :scope > .hoja-cabecera");
      if (destino.id === "escaner-resultado") {
        /* El resultado se repinta entero: el rótulo va delante */
        destino.before(rotulo);
        rotulo.id = "demo-rotulo-ean";
      } else if (titulo) {
        titulo.after(rotulo);
      } else {
        destino.prepend(rotulo);
      }
    }
  }

  /* El rótulo del resultado solo se ve junto a un resultado */
  function seguirResultadoDelEscaner() {
    const resultado = porId("escaner-resultado");
    function copiarVisibilidad() { porId("demo-rotulo-ean").hidden = resultado.hidden; }
    new MutationObserver(copiarVisibilidad).observe(resultado, { attributes: true, attributeFilter: ["hidden"] });
    copiarVisibilidad();
  }

  function cambiarTextosDeConsentimiento() {
    porId("consentimiento").querySelector("p.separado:not(.demo-rotulo)").textContent =
      "En esta demo nada sale del navegador: la respuesta es un ejemplo preparado. La app de verdad envía la foto a Cloudflare para leerla.";
    porId("consentimiento").querySelector('[data-accion="aceptarEnvioDeFotos"]').textContent = "Aceptar";
  }

  /* ---------- Bienvenida: el índice, una sola vez ---------- */
  function darBienvenida() {
    if (leerGuardado(CLAVE_BIENVENIDA) !== null) { return; }
    escribirGuardado(CLAVE_BIENVENIDA, "1");
    abrirDialogoDeDemo("demo-indice");
  }

  /* La primera vez se espera a que la lista esté descargada (hasta entonces está el diálogo de espera) */
  function darBienvenidaAlEstarLista() {
    if (!estaSincronizado() || sincro.iniciado) {
      if (!porId("alta").open) { darBienvenida(); }
      return;
    }
    const alQuedarListoDeLaApp = globalThis.alQuedarListo;
    globalThis.alQuedarListo = function alQuedarListoConBienvenida() {
      alQuedarListoDeLaApp();
      darBienvenida();
    };
  }

  crearBarra();
  crearIndice();
  crearDialogoEnVivo();
  crearDialogoDeAlta();
  crearAyudasDeFoto();
  crearPruebaDeSiri();
  crearBotonDeCamara();
  ponerRotulos();
  seguirResultadoDelEscaner();
  cambiarTextosDeConsentimiento();
  darBienvenidaAlEstarLista();
})();
