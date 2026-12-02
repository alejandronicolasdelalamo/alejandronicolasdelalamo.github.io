"use strict";
/*
 * Servidor falso de la demo: las rutas de servidor/src/rutas.js con las mismas respuestas, sin red.
 * Lo de la sincronización copia servidor/src/sql-operaciones.js. El estado se guarda en localStorage.
 * Necesita crearComun (comun-demo.js), la misma lógica que usa el servidor real para Siri.
 */
(function crearServidorDeDemo() {
  const CLAVE_ESTADO = "listaCompra.demoServidor";
  const CLAVE_DE_ALTA = "demo";
  /* Inventado: en la demo solo está la familia 1 */
  const CODIGO_DE_FAMILIA_DEMO = "DEMOFAMILIA1";
  const USUARIOS_DEMO = ["Papá", "Mamá", "Hijo", "Hija"];
  const ADMINISTRADORES_DEMO = ["Papá", "Mamá"];
  const FRASE_PRIMERA = "empezó la lista de la familia";
  const MAXIMA = 100000;
  const MAXIMO_FILAS_CAMBIOS = 500;
  const MAXIMO_ENTRADAS = 50;
  const MAXIMO_SEMANALES = 8;
  const MAXIMO_RESTO = 5;
  const ALFABETO_CODIGO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const VALIDEZ_INVITACION_MS = 15 * 60 * 1000;
  const UNA_HORA_MS = 60 * 60 * 1000;
  const UN_DIA_MS = 24 * UNA_HORA_MS;
  /* Las reglas de servidor/src/esquema.js que afectan a cómo se aplica una operación */
  const REGLAS = {
    producto: { obligatorios: ["nombre"] },
    existencia: { obligatorios: ["productoId"], sumables: ["cantidad"] },
    pendiente: { obligatorios: ["productoId", "unidad", "tienda"], sumables: ["cantidad"] },
    compra: { obligatorios: ["fecha", "tienda", "quien", "lineas"], fijos: ["fecha", "tienda", "quien", "lineas"] },
    salida: { obligatorios: ["tienda", "quien"], fusionables: ["respuestas"] },
    plantilla: { obligatorios: ["tipo", "nombre", "lineas"] },
    tienda: { obligatorios: ["nombre"] },
    precio: { obligatorios: ["productoId", "tienda", "precio", "unidad", "fecha", "origen"] },
    oferta: { obligatorios: ["nombre", "tienda", "hasta"] },
    interes: { obligatorios: ["objetivo", "clave", "valor"] },
    alias: { obligatorios: ["texto", "productoId"] },
    receta: { obligatorios: ["nombre", "tipo"] },
    ajuste: { obligatorios: ["valor"] }
  };
  const PREFERENCIAS_DE_AVISO = ["salidas", "encargos", "lista", "reposicion"];
  const PREFERENCIAS_DE_PARTIDA_DEMO = { salidas: true, encargos: true, lista: false, reposicion: false, bajadas: true };
  /* Actividad inventada de antes de abrir la demo: [usuario, frase, hace cuántas horas] */
  const ACTIVIDAD_INICIAL = [
    ["Mamá", FRASE_PRIMERA, 168],
    ["Papá", "apuntó la cerveza y los tomates", 50],
    ["Hija", "apuntó el pan de molde", 27],
    ["Hijo", "apuntó los huevos", 5],
    ["Papá", "compró los yogures en Mercadona", 2]
  ];
  /* Códigos inventados (empiezan por 200, reservado a uso interno de tienda) */
  const FICHAS_EAN = {
    "2000000000015": { nombre: "Crema de cacao", marca: "Marca de ejemplo", cantidad: "400 g", seccionSugerida: "despensa" },
    "2000000000022": { nombre: "Zumo de naranja", marca: "Marca de ejemplo", cantidad: "1 l", seccionSugerida: "bebidas" },
    "2000000000039": { nombre: "Queso fresco", marca: "Marca de ejemplo", cantidad: "250 g", seccionSugerida: "lacteos" }
  };
  const TIQUE_DE_EJEMPLO = {
    tienda: "MERCADONA", fecha: "2026-11-27", total: 14.94,
    lineas: [
      { texto: "LECHE SEMI", cantidad: 6, unidad: "ud", importe: 5.70 },
      { texto: "PAN DE MOLDE", cantidad: 1, unidad: "ud", importe: 1.35 },
      { texto: "PLATANO", cantidad: 1.5, unidad: "kg", importe: 2.69, precioUnidad: 1.79 },
      { texto: "YOGURES", cantidad: 8, unidad: "ud", importe: 2.00 },
      { texto: "CAFE", cantidad: 1, unidad: "ud", importe: 3.20 }
    ]
  };
  const PRODUCTOS_DE_FOTO = [
    { nombre: "Yogures", seccion: "lacteos", unidad: "ud", confianza: "alta", ean: null },
    { nombre: "Plátanos", seccion: "fruta", unidad: "kg", confianza: "media", ean: null },
    { nombre: "Detergente", seccion: "limpieza", unidad: "bote", confianza: "baja", ean: null }
  ];
  /* Ofertas y precios inventados: ni productos ni precios de ninguna web ni de OpenCesta */
  /* Las fechas se calculan desde el día de la demo para que no caduquen */
  const DIAS_DESDE_LA_CAPTURA = 3;
  /* Como externo-generar.mjs: si no se dice cuándo acaba, una semana desde la captura */
  const DIAS_SIN_FECHA_FIN = 7;
  /* [cadena, nombre, promo, más campos, días que quedan si la web dice cuándo acaba] */
  const PROMOS_DE_EJEMPLO = [
    ["dia", "Leche de la vaca imaginaria 1 l", "2x1", {
      sku: "ejemplo-leche", marca: "Prado Inventado", precio: 2.4, precioDe: "unidad", tipoPromo: "nxm", lleva: 2, paga: 1,
      contenido: { cantidad: 1, medida: "litro" }
    }, 2],
    ["dia", "Huevos del corral inventado, 12 ud", "-25 %", {
      sku: "ejemplo-huevos", marca: "Prado Inventado", precio: 1.8, precioAntes: 2.4, precioDe: "final",
      tipoPromo: "descuento", pct: 25, contenido: { cantidad: 12, medida: "ud" }
    }],
    ["ahorramas", "Rebuenas inventadas, caja de ejemplo", "3x2",
      { sku: "ejemplo-rebuenas", precio: 1.5, precioDe: "unidad", tipoPromo: "nxm", lleva: 3, paga: 2, limite: 6 }, 5],
    ["carrefour", "Refresco de mentira, 6 latas de 330 ml", "2ª ud al 70 % dto", {
      marca: "Burbuja de Ejemplo", precio: 3.96, precioDe: "unidad", tipoPromo: "segunda", lleva: 2, paga: 2, pct: 70,
      contenido: { cantidad: 1.98, medida: "litro" }, unidades: 6, soloClub: true
    }],
    ["carrefour", "Detergente Nube de mentira (toda la gama)", "3x2", { mezclable: true, tipoPromo: "nxm", lleva: 3, paga: 2 }]
  ];
  /* Precios de las tiendas en línea inventadas. "antes": ha bajado */
  const PRECIOS_DE_EJEMPLO = [
    { cadena: "mercadona", sku: "ejemplo-leche", nombre: "Leche imaginaria 1 l (Ejemplo)", precio: 0.9,
      porMedida: { importe: 0.9, medida: "litro" } },
    { cadena: "ahorramas", sku: "ejemplo-leche-2", nombre: "Leche entera soñada 1 l (Ejemplo)", precio: 1.05,
      porMedida: { importe: 1.05, medida: "litro" } },
    { cadena: "mercadona", sku: "ejemplo-yogur", nombre: "Yogures de la nube, pack de 4 (Ejemplo)", precio: 1.8, antes: 2.4,
      porMedida: { importe: 3.6, medida: "kg" } },
    { cadena: "dia", sku: "ejemplo-cafe", nombre: "Café Despertar de ejemplo 250 g (Ejemplo)", precio: 2.75,
      porMedida: { importe: 11, medida: "kg" } }
  ];
  /* Solo salen en el catálogo, para que haya qué mirar: { cadena: [nombre, precio, importe por medida, medida] } */
  const CATALOGO_DE_EJEMPLO = {
    mercadona: [["Arroz del arrozal imaginario 1 kg", 1.3, 1.3, "kg"], ["Agua del manantial soñado 1,5 l", 0.6, 0.4, "litro"],
      ["Detergente Nube de mentira 2 l", 4.5, 2.25, "litro"], ["Manzanas del huerto inventado 1 kg", 2.1, 2.1, "kg"],
      ["Pan de molde de fantasía 450 g", 1.15, 2.56, "kg"], ["Pizza congelada de cuento 400 g", 2.4, 6, "kg"]],
    ahorramas: [["Aceite del olivar imaginario 1 l", 5.9, 5.9, "litro"], ["Cerveza de mentira, lata 33 cl", 0.55, 1.67, "litro"],
      ["Pollo del corral inventado 1 kg", 5.2, 5.2, "kg"], ["Yogur de la nube 4 x 125 g", 1.4, 2.8, "kg"],
      ["Papel higiénico soñado 12 ud", 3.6, 0.3, "ud"]],
    dia: [["Galletas del recreo inventado 800 g", 1.7, 2.13, "kg"], ["Zumo de naranja de ejemplo 1 l", 1.25, 1.25, "litro"],
      ["Champú burbuja de mentira 400 ml", 2.2, 5.5, "litro"], ["Cosa rara de ejemplo", 3, null, null]]
  };
  /* Lo que piden las recetas, con precios inventados y el mismo en los tres súper de la demo */
  const DESPENSA_DE_EJEMPLO = [
    ["Cebollas de cuento 500 g", 0.4, 0.8, "kg"], ["Ajos de cuento 500 g", 0.6, 1.2, "kg"],
    ["Tomate pera de cuento 500 g", 0.8, 1.6, "kg"], ["Tomate triturado de cuento 500 g", 1, 2, "kg"],
    ["Tomate frito de cuento 500 g", 1.2, 2.4, "kg"], ["Pimientos rojos de cuento 500 g", 1.4, 2.8, "kg"],
    ["Pimientos verdes de cuento 500 g", 1.6, 3.2, "kg"], ["Zanahorias de cuento 500 g", 0.4, 0.8, "kg"],
    ["Patatas de cuento 900 g", 1.08, 1.2, "kg"], ["Calabacines de cuento 500 g", 0.8, 1.6, "kg"],
    ["Berenjenas de cuento 500 g", 1, 2, "kg"], ["Espinacas de cuento 500 g", 1.2, 2.4, "kg"],
    ["Lechuga de cuento 1 ud", 0.42, 0.42, "ud"], ["Brócoli de cuento 500 g", 1.6, 3.2, "kg"],
    ["Coliflor de cuento 500 g", 0.4, 0.8, "kg"], ["Judías verdes de cuento 500 g", 0.6, 1.2, "kg"],
    ["Champiñones de cuento 500 g", 0.8, 1.6, "kg"], ["Puerros de cuento 500 g", 1, 2, "kg"],
    ["Calabaza de cuento 500 g", 1.2, 2.4, "kg"], ["Guisantes de cuento 500 g", 1.4, 2.8, "kg"],
    ["Maíz dulce de cuento 500 g", 1.6, 3.2, "kg"], ["Perejil de cuento 200 g", 0.16, 0.8, "kg"],
    ["Aguacates de cuento 500 g", 0.6, 1.2, "kg"], ["Limones de cuento 500 g", 0.8, 1.6, "kg"],
    ["Plátanos de cuento 500 g", 1, 2, "kg"], ["Manzanas de cuento 500 g", 1.2, 2.4, "kg"],
    ["Naranjas de cuento 500 g", 1.4, 2.8, "kg"], ["Fresas de cuento 500 g", 1.6, 3.2, "kg"],
    ["Pasas de cuento 500 g", 0.4, 0.8, "kg"], ["Aceitunas de cuento 500 g", 0.6, 1.2, "kg"],
    ["Lentejas de cuento 500 g", 0.8, 1.6, "kg"], ["Garbanzos cocidos de cuento 500 g", 1, 2, "kg"],
    ["Alubias cocidas de cuento 500 g", 1.2, 2.4, "kg"], ["Tofu de cuento 500 g", 1.4, 2.8, "kg"],
    ["Arroz de cuento 500 g", 1.6, 3.2, "kg"], ["Macarrones de cuento 500 g", 0.4, 0.8, "kg"],
    ["Fideos de cuento 500 g", 0.6, 1.2, "kg"], ["Pan de barra de cuento 500 g", 0.8, 1.6, "kg"],
    ["Pan de molde integral de cuento 500 g", 1, 2, "kg"], ["Pan rallado de cuento 500 g", 1.2, 2.4, "kg"],
    ["Harina de trigo de cuento 500 g", 1.4, 2.8, "kg"], ["Tortillas de trigo de cuento 500 g", 1.6, 3.2, "kg"],
    ["Masa de pizza de cuento 500 g", 0.4, 0.8, "kg"], ["Arroz integral de cuento 500 g", 0.6, 1.2, "kg"],
    ["Macarrones integrales de cuento 500 g", 0.8, 1.6, "kg"], ["Copos de avena de cuento 500 g", 1, 2, "kg"],
    ["Quinoa de cuento 500 g", 1.2, 2.4, "kg"], ["Pechuga de pollo de cuento 500 g", 1.4, 2.8, "kg"],
    ["Muslos de pollo (jamoncitos) de cuento 500 g", 1.6, 3.2, "kg"], ["Filete pechuga pavo de cuento 500 g", 0.4, 0.8, "kg"],
    ["Carne picada de cuento 500 g", 0.6, 1.2, "kg"], ["Lomo de cerdo fresco de cuento 500 g", 0.8, 1.6, "kg"],
    ["Vacuno guisar de cuento 500 g", 1, 2, "kg"],
    ["Filetes de vacuno de cuento 400 g", 5.6, 14, "kg"], ["Chorizo de guisar de cuento 500 g", 1.2, 2.4, "kg"],
    ["Jamón serrano de cuento 500 g", 1.4, 2.8, "kg"], ["Jamón cocido de cuento 500 g", 1.6, 3.2, "kg"],
    ["Merluza de cuento 500 g", 0.4, 0.8, "kg"], ["Lomo salmon de cuento 500 g", 0.6, 1.2, "kg"],
    ["Bacalao de cuento 500 g", 0.8, 1.6, "kg"], ["Atun aceite de cuento 500 g", 1, 2, "kg"],
    ["Anillas de calamar o pota de cuento 500 g", 1.2, 2.4, "kg"], ["Gambas peladas de cuento 500 g", 1.4, 2.8, "kg"],
    ["Mejillones frescos de cuento 500 g", 1.6, 3.2, "kg"], ["Leche de cuento 900 ml", 0.72, 0.8, "litro"],
    ["Yogur natural de cuento 500 g", 0.6, 1.2, "kg"], ["Yogur griego natural de cuento 500 g", 0.8, 1.6, "kg"],
    ["Queso rallado de cuento 500 g", 1, 2, "kg"], ["Queso fresco de cuento 500 g", 1.2, 2.4, "kg"],
    ["Mozzarella de cuento 500 g", 1.4, 2.8, "kg"], ["Queso curado de cuento 500 g", 1.6, 3.2, "kg"],
    ["Queso de untar de cuento 500 g", 0.4, 0.8, "kg"], ["Huevos de cuento 6 ud", 1.08, 0.18, "ud"],
    ["Mantequilla de cuento 500 g", 0.8, 1.6, "kg"], ["Mayonesa de cuento 500 ml", 1, 2, "litro"],
    ["Azúcar de cuento 500 g", 1.2, 2.4, "kg"], ["Miel de cuento 500 g", 1.4, 2.8, "kg"],
    ["Chocolate negro de cuento 500 g", 1.6, 3.2, "kg"], ["Cacao puro en polvo de cuento 500 g", 0.4, 0.8, "kg"],
    ["Mermelada de cuento 500 g", 0.6, 1.2, "kg"], ["Nueces peladas de cuento 500 g", 0.8, 1.6, "kg"],
    ["Almendras naturales de cuento 500 g", 1, 2, "kg"], ["Caldo de verduras de cuento 500 ml", 1.2, 2.4, "litro"],
    ["Caldo de pollo de cuento 500 ml", 1.4, 2.8, "litro"], ["Caldo de pescado de cuento 500 ml", 1.6, 3.2, "litro"],
    ["Vino blanco de cuento 500 ml", 0.4, 0.8, "litro"], ["Salsa de soja de cuento 500 ml", 0.6, 1.2, "litro"],
    ["Leche de coco de cuento 500 ml", 0.8, 1.6, "litro"], ["Curry en polvo de cuento 200 g", 0.4, 2, "kg"],
    ["Comino de cuento 200 g", 0.48, 2.4, "kg"], ["Orégano de cuento 200 g", 0.56, 2.8, "kg"],
    ["Canela molida de cuento 200 g", 0.64, 3.2, "kg"], ["Impulsor gasificante de cuento 300 g", 0.24, 0.8, "kg"],
    ["Placas de lasaña de cuento 200 g", 1.6, 8, "kg"], ["Placas de canelones de cuento 200 g", 1.4, 7, "kg"],
    ["Spaghetti de cuento 500 g", 0.9, 1.8, "kg"], ["Cous cous de cuento 500 g", 1.2, 2.4, "kg"],
    ["Pan de burger de cuento 300 g", 1.3, 4.33, "kg"], ["Pan de pita de cuento 300 g", 1.2, 4, "kg"],
    ["Masa quebrada de cuento 250 g", 1.1, 4.4, "kg"], ["Masa de empanada de cuento 300 g", 1.4, 4.67, "kg"],
    ["Nata para cocinar de cuento 500 ml", 1.6, 3.2, "litro"], ["Queso feta de cuento 200 g", 2.4, 12, "kg"],
    ["Rulo de cabra de cuento 200 g", 2.6, 13, "kg"], ["Queso en lonchas de cuento 200 g", 1.9, 9.5, "kg"],
    ["Requesón de cuento 200 g", 1, 5, "kg"], ["Bacon de cuento 200 g", 1.6, 8, "kg"],
    ["Pechuga de pavo en lonchas de cuento 200 g", 2.1, 10.5, "kg"], ["Salmón ahumado de cuento 100 g", 3.2, 32, "kg"],
    ["Contramuslos de pollo de cuento 600 g", 3, 5, "kg"], ["Solomillo de cerdo de cuento 500 g", 4, 8, "kg"],
    ["Costillas de cerdo de cuento 600 g", 4.2, 7, "kg"], ["Carne picada de pollo de cuento 500 g", 3.6, 7.2, "kg"],
    ["Dorada de cuento 400 g", 4.4, 11, "kg"], ["Emperador de cuento 400 g", 5.2, 13, "kg"],
    ["Almejas de cuento 500 g", 3.5, 7, "kg"], ["Caballa en aceite de cuento 100 g", 1.5, 15, "kg"],
    ["Pepino de cuento 400 g", 0.8, 2, "kg"], ["Espárragos verdes de cuento 300 g", 2.4, 8, "kg"],
    ["Repollo de cuento 900 g", 1.5, 1.67, "kg"], ["Pimientos del piquillo enteros de cuento 260 g", 1.4, 5.38, "kg"],
    ["Alcachofa troceada de cuento 400 g", 2.2, 5.5, "kg"], ["Pera de cuento 1000 g", 2, 2, "kg"],
    ["Kiwis de cuento 500 g", 2.1, 4.2, "kg"], ["Alubias rojas cocidas de cuento 400 g", 0.9, 2.25, "kg"],
    ["Lentejas cocidas de cuento 400 g", 0.85, 2.12, "kg"], ["Mostaza de cuento 300 g", 1.1, 3.67, "kg"],
    ["Pesto de cuento 190 g", 1.9, 10, "kg"], ["Dátiles sin hueso de cuento 250 g", 1.6, 6.4, "kg"],
    ["Crema de cacahuete de cuento 350 g", 2.5, 7.14, "kg"]
  ];
  const PATRON_ES_GASTO = /^(gasta|gaste|gastado|he gastado|queda|quedan)(\s|$)/;
  const PATRON_GASTAR_UNO =
    /^(?:(?:gasta|gaste|gastado|he gastado)\s+(?:un|uno|una)|queda\s+(?:un|uno|una)\s+menos)\s+de\s+(?:(?:el|la|los|las)\s+)?(.+)$/;
  const SIN_CAMBIOS = " No he cambiado nada.";
  const TIPOS_DE_LA_CASA = ["producto", "existencia", "pendiente", "compra", "tienda", "salida"];

  const red = { sinRed: false, latenciaMinima: 300, latenciaMaxima: 600, fotos: 0, copiaEnMemoria: null };

  class ErrorDeDemo extends Error {
    constructor(estado, mensaje) {
      super(mensaje);
      this.name = "ErrorDeDemo";
      this.estado = estado;
    }
  }

  function exigir(condicion) {
    if (!condicion) { throw new ErrorDeDemo(400, "Datos no válidos."); }
  }

  function noEncontrado() {
    return new ErrorDeDemo(404, "No encontrado.");
  }

  /* El mismo día que usa la app en la demostración */
  function hoyDeDemo() {
    return typeof FECHA_DEMO === "undefined" ? new Date() : new Date(FECHA_DEMO);
  }

  /* ---------- Estado ---------- */
  function aleatorio(largo, alfabeto) {
    const bytes = crypto.getRandomValues(new Uint8Array(largo));
    let texto = "";
    for (let i = 0; i < bytes.length; i++) {
      texto += alfabeto[bytes[i] % alfabeto.length];
    }
    return texto;
  }

  function nuevoDispositivo(id, usuario, nombre, alcance, creado) {
    return { id: id, token: "demo-" + aleatorio(24, ALFABETO_CODIGO), usuario: usuario, nombre: nombre,
      alcance: alcance, creado: creado, ultimoUso: null, revocado: null };
  }

  function estadoInicial() {
    const ahora = Date.now();
    const mama = nuevoDispositivo("demo-mama", "Mamá", "Este móvil (demo)", "app", ahora - 30 * UN_DIA_MS);
    mama.token = "demo";
    const papa = nuevoDispositivo("demo-papa", "Papá", "iPhone de Papá", "app", ahora - 40 * UN_DIA_MS);
    papa.ultimoUso = ahora - UNA_HORA_MS;
    const hija = nuevoDispositivo("demo-hija", "Hija", "Móvil de Hija", "app", ahora - 12 * UN_DIA_MS);
    hija.ultimoUso = ahora - 3 * UN_DIA_MS;
    return {
      seq: 0, entidades: {}, lotes: {}, actividad: [], dispositivos: [papa, mama, hija], invitaciones: [],
      recuperacion: [], copias: [], ultimaCopia: 0, copiaPendiente: false, avisos: {}, purga: 0, ultimoCambio: null,
      fotos: {}, fotosRetiradas: [], fotosSeq: 0
    };
  }

  function cargarEstado() {
    let texto = null;
    try {
      texto = localStorage.getItem(CLAVE_ESTADO);
    } catch (error) {
      texto = null;
    }
    texto = texto || red.copiaEnMemoria;
    if (!texto) { return estadoInicial(); }
    /* Lo guardado por una demo de antes puede no traer las fotos */
    return Object.assign({ fotos: {}, fotosRetiradas: [], fotosSeq: 0 }, JSON.parse(texto));
  }

  /* Si el navegador no deja guardar, el estado vive hasta que se cierre la página */
  function guardarEstado(estado) {
    const texto = JSON.stringify(estado);
    try {
      localStorage.setItem(CLAVE_ESTADO, texto);
      red.copiaEnMemoria = null;
    } catch (error) {
      red.copiaEnMemoria = texto;
    }
  }

  /* Todo o nada, como una transacción: si "tarea" falla no se guarda */
  function enTransaccion(tarea) {
    const estado = cargarEstado();
    const resultado = tarea(estado);
    guardarEstado(estado);
    return resultado;
  }

  /* ---------- Aplicar operaciones ---------- */
  function esMapaJson(valor) {
    return typeof valor === "object" && valor !== null && !Array.isArray(valor);
  }

  /* Como json_patch de SQLite: null quita, los mapas se combinan y lo demás se sustituye */
  function parchear(destino, parche) {
    const resultado = esMapaJson(destino) ? Object.assign({}, destino) : {};
    const claves = Object.keys(parche);
    for (let i = 0; i < claves.length; i++) {
      const valor = parche[claves[i]];
      if (valor === null) {
        delete resultado[claves[i]];
      } else {
        resultado[claves[i]] = esMapaJson(valor) ? parchear(resultado[claves[i]], valor) : valor;
      }
    }
    return resultado;
  }

  function claveDeEntidad(tipo, id) {
    return tipo + " " + id;
  }

  function camposDeOperacion(operacion) {
    if (operacion.op === "poner") { return Object.keys(operacion.campos); }
    return operacion.op === "sumar" ? [operacion.campo] : [];
  }

  function incluyeTodos(nombres, buscados) {
    for (let i = 0; i < buscados.length; i++) {
      if (!nombres.includes(buscados[i])) { return false; }
    }
    return true;
  }

  function puedeCrear(operacion) {
    if (operacion.op === "poner") {
      return incluyeTodos(Object.keys(operacion.campos), REGLAS[operacion.tipo].obligatorios);
    }
    return operacion.op === "sumar";
  }

  function versionesNuevas(operacion, seq) {
    const versiones = {};
    const campos = camposDeOperacion(operacion);
    for (let i = 0; i < campos.length; i++) {
      versiones[campos[i]] = seq;
    }
    return versiones;
  }

  /* Dos parches: el primero quita los campos para que el segundo los sustituya enteros */
  function datosTrasPoner(entidad, operacion) {
    const vaciado = {};
    const campos = Object.keys(operacion.campos);
    const fusionables = REGLAS[operacion.tipo].fusionables || [];
    for (let i = 0; i < campos.length; i++) {
      if (!fusionables.includes(campos[i])) { vaciado[campos[i]] = null; }
    }
    return parchear(parchear(entidad.borrado ? {} : entidad.datos, vaciado), operacion.campos);
  }

  function datosTrasSumar(entidad, operacion) {
    const actual = entidad.borrado ? 0 : entidad.datos[operacion.campo] || 0;
    const suma = Math.max(0, Math.min(MAXIMA, actual + operacion.delta));
    const datos = Object.assign({}, entidad.datos);
    datos[operacion.campo] = Math.round(suma * 1000) / 1000;
    return datos;
  }

  function cambiarEntidad(entidad, operacion, seq) {
    if (operacion.op === "borrar") {
      entidad.borrado = true;
      entidad.seq = seq;
      return;
    }
    entidad.datos = operacion.op === "poner" ? datosTrasPoner(entidad, operacion) : datosTrasSumar(entidad, operacion);
    entidad.versiones = parchear(entidad.versiones, versionesNuevas(operacion, seq));
    if (entidad.borrado) { entidad.creada = seq; }
    entidad.seq = seq;
    entidad.borrado = false;
  }

  function valoresIniciales(operacion) {
    if (operacion.op === "poner") { return operacion.campos; }
    const iniciales = {};
    iniciales[operacion.campo] = Math.max(0, operacion.delta);
    return iniciales;
  }

  function crearOCambiar(estado, operacion, seq) {
    const clave = claveDeEntidad(operacion.tipo, operacion.id);
    const entidad = estado.entidades[clave];
    if (!entidad) {
      estado.entidades[clave] = {
        tipo: operacion.tipo, id: operacion.id, datos: parchear({}, valoresIniciales(operacion)),
        versiones: versionesNuevas(operacion, seq), seq: seq, creada: seq, borrado: false
      };
      return;
    }
    /* Una entidad con campos fijos solo se vuelve a escribir entera si estaba borrada */
    const soloSiBorrada = operacion.op === "poner" && Boolean(REGLAS[operacion.tipo].fijos);
    if (!soloSiBorrada || entidad.borrado) { cambiarEntidad(entidad, operacion, seq); }
  }

  /* ---------- Deshacer ---------- */
  function sePuedeDeshacer(entidad, operacion, originales) {
    if (operacion.op === "borrar") {
      return !entidad.borrado && originales.includes(entidad.seq) && originales.includes(entidad.creada);
    }
    if (entidad.borrado) { return originales.includes(entidad.seq); }
    const campos = camposDeOperacion(operacion);
    for (let i = 0; i < campos.length; i++) {
      if (!originales.includes(entidad.versiones[campos[i]])) { return false; }
    }
    return true;
  }

  function usuarioDelLote(estado, seq) {
    const ids = Object.keys(estado.lotes);
    for (let i = 0; i < ids.length; i++) {
      if (estado.lotes[ids[i]].seq === seq) { return estado.lotes[ids[i]].usuario; }
    }
    return null;
  }

  /* Quien hizo el cambio que lo impide: el último o, si es un lote original, quien creó la entidad */
  function quienImpide(estado, entidad, originales) {
    if (!entidad) { return null; }
    return usuarioDelLote(estado, originales.includes(entidad.seq) ? entidad.creada : entidad.seq);
  }

  function deshacerOperacion(estado, operacion, originales, lote, indice) {
    const entidad = estado.entidades[claveDeEntidad(operacion.tipo, operacion.id)];
    if (entidad && sePuedeDeshacer(entidad, operacion, originales)) {
      cambiarEntidad(entidad, operacion, lote.seq);
      return;
    }
    lote.conflictos.push({
      indice: indice, tipo: operacion.tipo, id: operacion.id, quien: quienImpide(estado, entidad, originales)
    });
  }

  function seqsDe(estado, ids) {
    const seqs = [];
    for (let i = 0; i < ids.length; i++) {
      if (estado.lotes[ids[i]]) { seqs.push(estado.lotes[ids[i]].seq); }
    }
    return seqs;
  }

  function aplicarOperacion(estado, operacion, seq) {
    if (puedeCrear(operacion)) {
      crearOCambiar(estado, operacion, seq);
      return;
    }
    /* Un "poner" parcial o un "borrar" solo afectan a lo que sigue vivo */
    const entidad = estado.entidades[claveDeEntidad(operacion.tipo, operacion.id)];
    if (entidad && !entidad.borrado) { cambiarEntidad(entidad, operacion, seq); }
  }

  function anotarActividad(estado, usuario, texto, creado) {
    estado.actividad.push({ seq: estado.actividad.length + 1, usuario: usuario, texto: texto, creado: creado });
  }

  function nuevoLote(estado, loteId, sesion) {
    estado.seq++;
    const lote = { seq: estado.seq, dispositivoId: sesion.dispositivoId, usuario: sesion.usuario, conflictos: [] };
    estado.lotes[loteId] = lote;
    return lote;
  }

  function aplicarLote(estado, cuerpo, sesion) {
    const lote = nuevoLote(estado, cuerpo.loteId, sesion);
    const originales = cuerpo.deshace ? seqsDe(estado, [].concat(cuerpo.deshace)) : null;
    for (let i = 0; i < cuerpo.operaciones.length; i++) {
      if (originales) {
        deshacerOperacion(estado, cuerpo.operaciones[i], originales, lote, i);
      } else {
        aplicarOperacion(estado, cuerpo.operaciones[i], lote.seq);
      }
    }
    if (cuerpo.texto !== undefined && cuerpo.texto !== FRASE_PRIMERA && lote.conflictos.length < cuerpo.operaciones.length) {
      anotarActividad(estado, sesion.usuario, cuerpo.texto, Date.now());
    }
    if (globalThis.alAplicarLoteEnDemo) { globalThis.alAplicarLoteEnDemo(cuerpo); }
    if (!originales) { avisarDeLote(estado, cuerpo, sesion.usuario, lote.seq); }
    return lote;
  }

  /* ---------- Avisos simulados ---------- */
  function eventoDeEntidad(estado, entidad, autor) {
    if (entidad.tipo === "salida") {
      return { categoria: "salidas", titulo: entidad.datos.quien + " va a " + entidad.datos.tienda,
        cuerpo: "¿Necesitas algo? Toca para responder." };
    }
    if (entidad.tipo !== "pendiente" || entidad.datos.salidaId) { return null; }
    const producto = estado.entidades[claveDeEntidad("producto", entidad.datos.productoId)];
    const nombre = producto ? producto.datos.nombre.toLowerCase() : "un producto";
    return { categoria: "lista", titulo: "La lista de la compra", cuerpo: autor + " ha apuntado " + nombre };
  }

  /* A la persona que mira la demo le llegan los de los cambios de otros, según sus preferencias */
  function avisarDeLote(estado, cuerpo, autor, seq) {
    if (!globalThis.alAvisarEnDemo) { return; }
    const ids = Object.keys(estado.avisos);
    for (let i = 0; i < ids.length; i++) {
      const dispositivo = buscarDispositivo(estado, ids[i]);
      if (!dispositivo || dispositivo.revocado || dispositivo.usuario === autor) { continue; }
      for (let j = 0; j < cuerpo.operaciones.length; j++) {
        const operacion = cuerpo.operaciones[j];
        const entidad = estado.entidades[claveDeEntidad(operacion.tipo, operacion.id)];
        if (operacion.op !== "poner" || !entidad || entidad.creada !== seq) { continue; }
        const evento = eventoDeEntidad(estado, entidad, autor);
        if (evento && estado.avisos[ids[i]].avisos[evento.categoria]) { globalThis.alAvisarEnDemo(evento); }
      }
    }
  }

  /* ---------- Sincronización ---------- */
  /* La primera subida deja además la actividad inventada. La copia semanal se hace después, porque la
     subida puede llegar repartida en varios lotes */
  function completarPrimeraSubida(estado) {
    const ahora = Date.now();
    for (let i = 0; i < ACTIVIDAD_INICIAL.length; i++) {
      anotarActividad(estado, ACTIVIDAD_INICIAL[i][0], ACTIVIDAD_INICIAL[i][1], ahora - ACTIVIDAD_INICIAL[i][2] * UNA_HORA_MS);
    }
    estado.copiaPendiente = true;
  }

  function recibirLote(peticion) {
    const cuerpo = peticion.cuerpo;
    exigir(esMapaJson(cuerpo) && typeof cuerpo.loteId === "string" && Array.isArray(cuerpo.operaciones));
    const estado = peticion.estado;
    const anterior = estado.lotes[cuerpo.loteId];
    if (anterior) {
      if (anterior.dispositivoId !== peticion.sesion.dispositivoId) {
        throw new ErrorDeDemo(409, "Ese identificador de lote ya está usado.");
      }
      return { datos: { seq: anterior.seq, repetido: true, conflictos: anterior.conflictos } };
    }
    const lote = aplicarLote(estado, cuerpo, peticion.sesion);
    /* Una lista grande puede salir en varios lotes: la frase solo va en el primero */
    if (cuerpo.texto === FRASE_PRIMERA && estado.actividad.length === 0) {
      completarPrimeraSubida(estado);
    } else if (!cuerpo.deshace) {
      estado.ultimoCambio = cuerpo.operaciones;
    }
    return { datos: { seq: lote.seq, repetido: false, conflictos: lote.conflictos } };
  }

  function compararFilas(primera, segunda) {
    if (primera.seq !== segunda.seq) { return primera.seq - segunda.seq; }
    const una = claveDeEntidad(primera.tipo, primera.id);
    return una < claveDeEntidad(segunda.tipo, segunda.id) ? -1 : 1;
  }

  function entidadesOrdenadas(estado) {
    const filas = Object.values(estado.entidades);
    filas.sort(compararFilas);
    return filas;
  }

  /* De las lápidas no salen los datos */
  function entidadDeSalida(fila) {
    if (fila.borrado) { return { tipo: fila.tipo, id: fila.id, seq: fila.seq, borrado: true }; }
    return { tipo: fila.tipo, id: fila.id, seq: fila.seq, borrado: false, datos: fila.datos, versiones: fila.versiones };
  }

  /* Un lote nunca se parte entre dos páginas: sus filas comparten seq */
  function paginarCambios(filas, desde) {
    const hayMas = filas.length > MAXIMO_FILAS_CAMBIOS;
    const corte = hayMas ? filas[MAXIMO_FILAS_CAMBIOS].seq : Infinity;
    const cambios = [];
    for (let i = 0; i < filas.length && filas[i].seq < corte; i++) {
      cambios.push(entidadDeSalida(filas[i]));
    }
    const hasta = cambios.length > 0 ? cambios[cambios.length - 1].seq : desde;
    return { hasta: hasta, hayMas: hayMas, cambios: cambios };
  }

  function numeroDeConsulta(peticion, nombre, porDefecto) {
    const escrito = peticion.consulta.get(nombre);
    if (escrito === null && porDefecto !== undefined) { return porDefecto; }
    exigir(/^\d{1,15}$/.test(escrito));
    return Number(escrito);
  }

  function darCambios(peticion) {
    const desde = numeroDeConsulta(peticion, "desde");
    const estado = peticion.estado;
    /* El móvil pide novedades cuando ya lo ha enviado todo */
    if (estado.copiaPendiente) {
      hacerCopia(estado, "semanal", null, Date.now() - 4 * UN_DIA_MS);
      estado.copiaPendiente = false;
    }
    if (desde < estado.purga || desde > estado.seq) { return { datos: { requiereEstado: true } }; }
    const todas = entidadesOrdenadas(estado);
    const nuevas = [];
    for (let i = 0; i < todas.length && nuevas.length <= MAXIMO_FILAS_CAMBIOS; i++) {
      if (todas[i].seq > desde) { nuevas.push(todas[i]); }
    }
    return { datos: Object.assign({ usuario: peticion.sesion.usuario, fotosHasta: estado.fotosSeq },
      paginarCambios(nuevas, desde)) };
  }

  function darEstado(peticion) {
    const todas = entidadesOrdenadas(peticion.estado);
    const vivas = [];
    for (let i = 0; i < todas.length; i++) {
      if (!todas[i].borrado) { vivas.push(entidadDeSalida(todas[i])); }
    }
    return { datos: { usuario: peticion.sesion.usuario, hasta: peticion.estado.seq,
      fotosHasta: peticion.estado.fotosSeq, entidades: vivas } };
  }

  function listarActividad(peticion) {
    const antes = numeroDeConsulta(peticion, "antes", Number.MAX_SAFE_INTEGER);
    const entradas = [];
    const todas = peticion.estado.actividad;
    for (let i = todas.length - 1; i >= 0 && entradas.length < MAXIMO_ENTRADAS; i--) {
      if (todas[i].seq < antes) { entradas.push(todas[i]); }
    }
    return { datos: { actividad: entradas } };
  }

  /* ---------- Acceso y dispositivos ---------- */
  function exigirAdministrador(sesion) {
    if (!sesion.admin) { throw new ErrorDeDemo(403, "Solo Papá y Mamá pueden hacer esto."); }
  }

  function exigirTextos(cuerpo, claves) {
    exigir(esMapaJson(cuerpo));
    for (let i = 0; i < claves.length; i++) {
      exigir(typeof cuerpo[claves[i]] === "string" && cuerpo[claves[i]].length > 0);
    }
  }

  function buscarDispositivo(estado, id) {
    for (let i = 0; i < estado.dispositivos.length; i++) {
      if (estado.dispositivos[i].id === id) { return estado.dispositivos[i]; }
    }
    return null;
  }

  function autenticar(estado, autorizacion, alcance) {
    const token = (autorizacion || "").replace("Bearer ", "");
    for (let i = 0; i < estado.dispositivos.length; i++) {
      const dispositivo = estado.dispositivos[i];
      if (dispositivo.token !== token || dispositivo.revocado) { continue; }
      if (dispositivo.alcance !== alcance) { throw new ErrorDeDemo(403, "Este acceso no permite esa operación."); }
      dispositivo.ultimoUso = Date.now();
      return { dispositivoId: dispositivo.id, usuario: dispositivo.usuario,
        admin: ADMINISTRADORES_DEMO.includes(dispositivo.usuario) };
    }
    throw new ErrorDeDemo(401, "Acceso no autorizado.");
  }

  function crearAcceso(estado, usuario, nombre, alcance) {
    const dispositivo = nuevoDispositivo("d" + aleatorio(12, ALFABETO_CODIGO), usuario, nombre, alcance, Date.now());
    estado.dispositivos.push(dispositivo);
    return { estado: 201, datos: { token: dispositivo.token, dispositivoId: dispositivo.id, usuario: usuario } };
  }

  /* En la demo el alta funciona siempre con su clave, aunque la familia ya exista */
  function darDeAlta(peticion) {
    exigirTextos(peticion.cuerpo, ["clave", "nombreDispositivo"]);
    if (peticion.cuerpo.clave !== CLAVE_DE_ALTA) { throw new ErrorDeDemo(401, "Clave de alta incorrecta."); }
    return crearAcceso(peticion.estado, "Papá", peticion.cuerpo.nombreDispositivo, "app");
  }

  function miembrosDeDemo() {
    const miembros = [];
    for (let i = 0; i < USUARIOS_DEMO.length; i++) {
      miembros.push({ id: USUARIOS_DEMO[i], nombre: USUARIOS_DEMO[i], admin: ADMINISTRADORES_DEMO.includes(USUARIOS_DEMO[i]) });
    }
    return miembros;
  }

  function normalizarCodigo(codigo) {
    return codigo.toUpperCase().replaceAll(" ", "").replaceAll("-", "");
  }

  /* Como en el servidor real: se entra como el primer miembro y la app pregunta quién es */
  function unirseConCodigo(peticion) {
    exigirTextos(peticion.cuerpo, ["codigo", "nombreDispositivo"]);
    if (normalizarCodigo(peticion.cuerpo.codigo) !== CODIGO_DE_FAMILIA_DEMO) {
      throw new ErrorDeDemo(401, "El código de familia no es válido.");
    }
    const acceso = crearAcceso(peticion.estado, USUARIOS_DEMO[0], peticion.cuerpo.nombreDispositivo, "app");
    Object.assign(acceso.datos, { familia: 1, miembros: miembrosDeDemo(), elegir: true });
    return acceso;
  }

  function guardarInvitacion(estado, usuario) {
    const codigo = aleatorio(10, ALFABETO_CODIGO);
    const caduca = Date.now() + VALIDEZ_INVITACION_MS;
    estado.invitaciones.push({ codigo: codigo, usuario: usuario, caduca: caduca, usado: null });
    return { codigo: codigo, usuario: usuario, caduca: caduca };
  }

  function crearInvitacion(peticion) {
    exigirAdministrador(peticion.sesion);
    exigirTextos(peticion.cuerpo, ["usuario"]);
    exigir(USUARIOS_DEMO.includes(peticion.cuerpo.usuario));
    return { estado: 201, datos: guardarInvitacion(peticion.estado, peticion.cuerpo.usuario) };
  }

  /* El código sin usar (y sin caducar) de una lista, o null */
  function codigoVigente(lista, codigo) {
    for (let i = 0; i < lista.length; i++) {
      const caducado = lista[i].caduca !== undefined && lista[i].caduca <= Date.now();
      if (lista[i].codigo === codigo && lista[i].usado === null && !caducado) { return lista[i]; }
    }
    return null;
  }

  function canjearInvitacion(peticion) {
    exigirTextos(peticion.cuerpo, ["codigo", "nombreDispositivo"]);
    const invitacion = codigoVigente(peticion.estado.invitaciones, normalizarCodigo(peticion.cuerpo.codigo));
    if (!invitacion) { throw new ErrorDeDemo(401, "El código no es válido o ha caducado."); }
    invitacion.usado = Date.now();
    return crearAcceso(peticion.estado, invitacion.usuario, peticion.cuerpo.nombreDispositivo, "app");
  }

  function darSesion(peticion) {
    return { datos: {
      usuario: peticion.sesion.usuario, dispositivoId: peticion.sesion.dispositivoId, admin: peticion.sesion.admin,
      familia: 1, miembros: miembrosDeDemo()
    } };
  }

  function cambiarDeUsuarioEnServidor(peticion) {
    exigirTextos(peticion.cuerpo, ["usuario"]);
    const usuario = peticion.cuerpo.usuario;
    exigir(USUARIOS_DEMO.includes(usuario));
    const sesion = peticion.sesion;
    if (usuario !== sesion.usuario) {
      anotarActividad(peticion.estado, sesion.usuario,
        "ha cambiado este móvil de " + sesion.usuario + " a " + usuario, Date.now());
      buscarDispositivo(peticion.estado, sesion.dispositivoId).usuario = usuario;
    }
    return darSesion({ sesion: { usuario: usuario, dispositivoId: sesion.dispositivoId,
      admin: ADMINISTRADORES_DEMO.includes(usuario) } });
  }

  function listarDispositivos(peticion) {
    const visibles = [];
    const todos = peticion.estado.dispositivos;
    for (let i = 0; i < todos.length; i++) {
      if (todos[i].revocado || (!peticion.sesion.admin && todos[i].usuario !== peticion.sesion.usuario)) { continue; }
      visibles.push({ id: todos[i].id, usuario: todos[i].usuario, nombre: todos[i].nombre, alcance: todos[i].alcance,
        creado: todos[i].creado, ultimoUso: todos[i].ultimoUso });
    }
    return { datos: { dispositivos: visibles } };
  }

  function revocar(estado, id) {
    const dispositivo = buscarDispositivo(estado, id);
    if (!dispositivo || dispositivo.revocado) { throw noEncontrado(); }
    dispositivo.revocado = Date.now();
    delete estado.avisos[dispositivo.id];
    return { datos: { revocado: dispositivo.id } };
  }

  function revocarDispositivo(peticion) {
    exigirAdministrador(peticion.sesion);
    return revocar(peticion.estado, peticion.captura);
  }

  /* El propio móvil se sale de la familia */
  function salirDeLaSesion(peticion) {
    return revocar(peticion.estado, peticion.sesion.dispositivoId);
  }

  function revocarSiriDe(estado, usuario) {
    let revocados = 0;
    for (let i = 0; i < estado.dispositivos.length; i++) {
      const dispositivo = estado.dispositivos[i];
      if (dispositivo.usuario === usuario && dispositivo.alcance === "siri" && !dispositivo.revocado) {
        dispositivo.revocado = Date.now();
        revocados++;
      }
    }
    return revocados;
  }

  function crearTokenSiri(peticion) {
    revocarSiriDe(peticion.estado, peticion.sesion.usuario);
    return crearAcceso(peticion.estado, peticion.sesion.usuario, "Siri", "siri");
  }

  function revocarTokenSiri(peticion) {
    return { datos: { revocados: revocarSiriDe(peticion.estado, peticion.sesion.usuario) } };
  }

  /* ---------- Recuperación ---------- */
  function crearCodigosDeRecuperacion(peticion) {
    exigirAdministrador(peticion.sesion);
    const estado = peticion.estado;
    const usuario = peticion.sesion.usuario;
    const conservados = [];
    for (let i = 0; i < estado.recuperacion.length; i++) {
      if (estado.recuperacion[i].usuario !== usuario || estado.recuperacion[i].usado !== null) {
        conservados.push(estado.recuperacion[i]);
      }
    }
    const ahora = Date.now();
    const codigos = [];
    for (let i = 0; i < 8; i++) {
      /* Empiezan por DEMO para que nadie los confunda con códigos de verdad */
      const visible = "DEMO-" + aleatorio(4, ALFABETO_CODIGO) + "-" + aleatorio(4, ALFABETO_CODIGO);
      codigos.push(visible);
      conservados.push({ codigo: normalizarCodigo(visible), usuario: usuario, creado: ahora, usado: null });
    }
    estado.recuperacion = conservados;
    return { estado: 201, datos: { codigos: codigos, creado: ahora } };
  }

  function consultarRecuperacion(peticion) {
    exigirAdministrador(peticion.sesion);
    let quedan = 0;
    let creado = null;
    const todos = peticion.estado.recuperacion;
    for (let i = 0; i < todos.length; i++) {
      if (todos[i].usuario !== peticion.sesion.usuario) { continue; }
      if (todos[i].usado === null) { quedan++; }
      creado = Math.max(creado || 0, todos[i].creado);
    }
    return { datos: { quedan: quedan, creado: creado } };
  }

  function canjearRecuperacion(peticion) {
    exigirTextos(peticion.cuerpo, ["codigo", "nombreDispositivo"]);
    const codigo = codigoVigente(peticion.estado.recuperacion, normalizarCodigo(peticion.cuerpo.codigo));
    if (!codigo) { throw new ErrorDeDemo(401, "El código no es válido o ya se ha usado."); }
    codigo.usado = Date.now();
    const nombre = peticion.cuerpo.nombreDispositivo;
    anotarActividad(peticion.estado, "Alguien",
      "ha entrado como " + codigo.usuario + " con un código de recuperación en «" + nombre + "»", Date.now());
    return crearAcceso(peticion.estado, codigo.usuario, nombre, "app");
  }

  /* ---------- Copias ---------- */
  function resumenDeCopia(copia) {
    return { id: copia.id, creado: copia.creado, origen: copia.origen, hasta: copia.hasta,
      entidades: copia.filas.length, autor: copia.autor };
  }

  /* Quita las que ya no caben; la protegida se queda siempre */
  function rotarCopias(estado, protegida) {
    const quedan = [];
    let semanales = 0;
    let resto = 0;
    for (let i = estado.copias.length - 1; i >= 0; i--) {
      const copia = estado.copias[i];
      const puesto = copia.origen === "semanal" ? ++semanales : ++resto;
      const maximo = copia.origen === "semanal" ? MAXIMO_SEMANALES : MAXIMO_RESTO;
      if (puesto <= maximo || copia.id === protegida) { quedan.unshift(copia); }
    }
    estado.copias = quedan;
  }

  function hacerCopia(estado, origen, autor, creado, protegida) {
    const todas = entidadesOrdenadas(estado);
    const filas = [];
    for (let i = 0; i < todas.length; i++) {
      if (!todas[i].borrado) { filas.push({ tipo: todas[i].tipo, id: todas[i].id, datos: todas[i].datos }); }
    }
    estado.ultimaCopia++;
    const copia = { id: estado.ultimaCopia, creado: creado, origen: origen, hasta: estado.seq, autor: autor, filas: filas };
    estado.copias.push(copia);
    rotarCopias(estado, protegida);
    return resumenDeCopia(copia);
  }

  function buscarCopiaPorId(estado, id) {
    for (let i = 0; i < estado.copias.length; i++) {
      if (estado.copias[i].id === Number(id)) { return estado.copias[i]; }
    }
    throw noEncontrado();
  }

  function listarCopias(peticion) {
    exigirAdministrador(peticion.sesion);
    const copias = [];
    for (let i = peticion.estado.copias.length - 1; i >= 0; i--) {
      copias.push(resumenDeCopia(peticion.estado.copias[i]));
    }
    return { datos: { copias: copias } };
  }

  function crearCopiaManual(peticion) {
    exigirAdministrador(peticion.sesion);
    return { estado: 201, datos: { copia: hacerCopia(peticion.estado, "manual", peticion.sesion.usuario, Date.now()) } };
  }

  function descargarCopia(peticion) {
    exigirAdministrador(peticion.sesion);
    const copia = buscarCopiaPorId(peticion.estado, peticion.captura);
    return { datos: { formato: "lista-compra-copia", version: 1, creado: copia.creado, hasta: copia.hasta,
      entidades: copia.filas } };
  }

  /* Lo que no está en la copia pasa a lápida y lo que está vuelve; todas las versiones cambian */
  function volverALaCopia(estado, copia, seq) {
    const enCopia = {};
    for (let i = 0; i < copia.filas.length; i++) {
      enCopia[claveDeEntidad(copia.filas[i].tipo, copia.filas[i].id)] = copia.filas[i];
    }
    const claves = Object.keys(estado.entidades);
    for (let i = 0; i < claves.length; i++) {
      if (!enCopia[claves[i]]) {
        estado.entidades[claves[i]].borrado = true;
        estado.entidades[claves[i]].seq = seq;
      }
    }
    const vuelven = Object.keys(enCopia);
    for (let i = 0; i < vuelven.length; i++) {
      restaurarEntidad(estado, vuelven[i], enCopia[vuelven[i]], seq);
    }
  }

  function restaurarEntidad(estado, clave, fila, seq) {
    const anterior = estado.entidades[clave];
    const campos = Object.keys(Object.assign({}, anterior ? anterior.versiones : {}, fila.datos));
    const versiones = {};
    for (let i = 0; i < campos.length; i++) {
      versiones[campos[i]] = seq;
    }
    estado.entidades[clave] = {
      tipo: fila.tipo, id: fila.id, datos: structuredClone(fila.datos), versiones: versiones, seq: seq,
      creada: anterior && !anterior.borrado ? anterior.creada : seq, borrado: false
    };
  }

  function diaYMes(instante) {
    const formato = new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "2-digit", timeZone: "Europe/Madrid" });
    return formato.format(instante);
  }

  function restaurarCopia(peticion) {
    exigirAdministrador(peticion.sesion);
    exigir(esMapaJson(peticion.cuerpo) && peticion.cuerpo.confirmar === "RESTAURAR");
    const estado = peticion.estado;
    const copia = buscarCopiaPorId(estado, peticion.captura);
    const previa = hacerCopia(estado, "antes-de-restaurar", peticion.sesion.usuario, Date.now(), copia.id);
    const lote = nuevoLote(estado, "restaurar-" + aleatorio(12, ALFABETO_CODIGO), peticion.sesion);
    volverALaCopia(estado, copia, lote.seq);
    anotarActividad(estado, peticion.sesion.usuario, "ha restaurado la copia del " + diaYMes(copia.creado), Date.now());
    estado.purga = lote.seq;
    return { datos: { restaurada: copia.id, seq: lote.seq, copiaPrevia: previa } };
  }

  /* ---------- Avisos ---------- */
  function darClaveDeAvisos() {
    return { datos: { clave: "clave-de-demo" } };
  }

  function responderPreferencias(fila) {
    const avisos = Object.assign({}, fila ? fila.avisos : PREFERENCIAS_DE_PARTIDA_DEMO);
    return { datos: { suscrito: Boolean(fila), avisos: avisos, contenido: fila ? fila.contenido : true } };
  }

  function consultarAvisos(peticion) {
    return responderPreferencias(peticion.estado.avisos[peticion.sesion.dispositivoId]);
  }

  function guardarSuscripcion(peticion) {
    const cuerpo = peticion.cuerpo;
    exigir(esMapaJson(cuerpo) && esMapaJson(cuerpo.avisos) && typeof cuerpo.contenido === "boolean");
    for (let i = 0; i < PREFERENCIAS_DE_AVISO.length; i++) {
      exigir(typeof cuerpo.avisos[PREFERENCIAS_DE_AVISO[i]] === "boolean");
    }
    const fila = { avisos: cuerpo.avisos, contenido: cuerpo.contenido };
    peticion.estado.avisos[peticion.sesion.dispositivoId] = fila;
    return responderPreferencias(fila);
  }

  function borrarSuscripcion(peticion) {
    delete peticion.estado.avisos[peticion.sesion.dispositivoId];
    return responderPreferencias(null);
  }

  function probarAvisos(peticion) {
    if (!peticion.estado.avisos[peticion.sesion.dispositivoId]) {
      throw new ErrorDeDemo(409, "Activa antes los avisos en este móvil.");
    }
    if (globalThis.alAvisarEnDemo) {
      globalThis.alAvisarEnDemo({ titulo: "La lista de la compra", cuerpo: "Los avisos funcionan en este móvil." });
    }
    return { datos: { resultado: "ok" } };
  }

  /* ---------- Códigos de barras e IA ---------- */
  function buscarEan(peticion) {
    const codigo = peticion.captura;
    exigir(/^(\d{8}|\d{13})$/.test(codigo));
    if (!Object.hasOwn(FICHAS_EAN, codigo)) { throw new ErrorDeDemo(404, "No encuentro ese código."); }
    return { datos: Object.assign({ foto: null }, FICHAS_EAN[codigo]) };
  }

  /* La fecha ("AAAA-MM-DD") que cae tantos días después del día de la demo, o antes si son negativos */
  function fechaDeEjemplo(dias) {
    const fecha = hoyDeDemo();
    fecha.setHours(12, 0, 0, 0);
    fecha.setDate(fecha.getDate() + dias);
    return fecha.toISOString().slice(0, 10);
  }

  function promoDeEjemplo(fila, posicion) {
    const conFin = fila[4] !== undefined;
    return Object.assign({
      id: "ejemplo-" + posicion, estable: "web-ejemplo-" + posicion, cadena: fila[0], nombre: fila[1], promo: fila[2],
      etiqueta: "Ejemplo", hasta: fechaDeEjemplo(conFin ? fila[4] : DIAS_SIN_FECHA_FIN - DIAS_DESDE_LA_CAPTURA),
      hastaReal: conFin, fuente: "ejemplo", capturado: fechaDeEjemplo(-DIAS_DESDE_LA_CAPTURA)
    }, fila[3]);
  }

  function precioDeEjemplo(precio) {
    const fecha = fechaDeEjemplo(-DIAS_DESDE_LA_CAPTURA);
    return Object.assign({ zona: "inventada", fecha: fecha, fuente: "ejemplo", etiqueta: "Ejemplo" }, precio);
  }

  /* Los precios inventados que cumplen "vale" */
  function preciosDeEjemplo(vale) {
    const elegidos = [];
    for (let i = 0; i < PRECIOS_DE_EJEMPLO.length; i++) {
      if (vale(PRECIOS_DE_EJEMPLO[i])) { elegidos.push(precioDeEjemplo(PRECIOS_DE_EJEMPLO[i])); }
    }
    return elegidos;
  }

  function darExterno() {
    const promos = [];
    for (let i = 0; i < PROMOS_DE_EJEMPLO.length; i++) {
      promos.push(promoDeEjemplo(PROMOS_DE_EJEMPLO[i], i));
    }
    const captura = fechaDeEjemplo(-DIAS_DESDE_LA_CAPTURA);
    /* El id cambia con el día para que lo guardado en el móvil se renueve */
    const publicacion = { id: "ejemplo-" + captura, creado: Date.parse(captura + "T09:00:00Z"), fuentes: [] };
    function haBajado(precio) { return precio.antes !== undefined; }
    return { datos: { publicacion: publicacion, promos: promos, destacados: preciosDeEjemplo(haBajado) } };
  }

  function sinTildes(texto) {
    return (texto || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  }

  /* Sin cadena es la b\u00fasqueda de la pesta\u00f1a: en todas, y las palabras de "opc" pueden faltar */
  function buscarExterno(peticion) {
    const buscado = sinTildes(peticion.consulta.get("q"));
    exigir(buscado.length >= 2);
    const opcionales = sinTildes(peticion.consulta.get("opc")).split(/\s+/);
    const palabras = buscado.split(/\s+/);
    const cadena = peticion.consulta.get("cadena");
    function coincide(precio) {
      const nombre = sinTildes(precio.nombre);
      let todas = cadena === null || precio.cadena === cadena;
      for (let i = 0; i < palabras.length; i++) {
        const puedeFaltar = cadena === null && opcionales.includes(palabras[i]);
        todas = todas && (puedeFaltar || nombre.includes(palabras[i]));
      }
      return todas;
    }
    const datos = { productos: preciosDeEjemplo(coincide) };
    if (cadena === null) { datos.recortadas = []; }
    return { datos: datos };
  }

  function darPreciosExternos(peticion) {
    const pedidos = [];
    for (let i = 0; i < peticion.cuerpo.skus.length; i++) {
      pedidos.push(peticion.cuerpo.skus[i].join(" "));
    }
    function pedido(precio) { return pedidos.includes(precio.cadena + " " + precio.sku); }
    return { datos: { precios: preciosDeEjemplo(pedido) } };
  }

  /* Inventado: cada producto pedido bajó dos veces hace poco, hasta el precio de hoy */
  function darHistorialExterno(peticion) {
    const historial = [];
    const skus = peticion.cuerpo.skus;
    for (let i = 0; i < skus.length; i++) {
      const pedido = skus[i].join(" ");
      const precio = preciosDeEjemplo(function esEste(candidato) { return candidato.cadena + " " + candidato.sku === pedido; })[0];
      if (!precio) { continue; }
      historial.push({ cadena: skus[i][0], sku: skus[i][1], cambios: cambiosDeEjemplo(precio) });
    }
    return { datos: { historial: historial } };
  }

  /* [día, precio, importe por medida, anterior], del más antiguo al más reciente */
  function cambiosDeEjemplo(precio) {
    const importe = precio.porMedida ? precio.porMedida.importe : null;
    function conRecargo(valor, parte) { return valor === null ? null : Math.round(valor * (1 + parte) * 100) / 100; }
    const intermedio = conRecargo(precio.precio, 0.08);
    return [
      [fechaDeEjemplo(-40), intermedio, conRecargo(importe, 0.08), conRecargo(precio.precio, 0.15)],
      [fechaDeEjemplo(-DIAS_DESDE_LA_CAPTURA - 12), precio.precio, importe, intermedio]
    ];
  }

  /* Como en el servidor: [sku, nombre, marca, precio, importe por medida, medida, ean] */
  function filasDeCatalogoDeEjemplo(cadena) {
    const filas = [];
    for (let i = 0; i < PRECIOS_DE_EJEMPLO.length; i++) {
      const precio = PRECIOS_DE_EJEMPLO[i];
      if (precio.cadena !== cadena) { continue; }
      filas.push([precio.sku, precio.nombre, null, precio.precio, precio.porMedida.importe, precio.porMedida.medida, null]);
    }
    const sueltos = CATALOGO_DE_EJEMPLO[cadena].concat(DESPENSA_DE_EJEMPLO);
    for (let i = 0; i < sueltos.length; i++) {
      filas.push(["ejemplo-catalogo-" + i, sueltos[i][0] + " (Ejemplo)", null, sueltos[i][1], sueltos[i][2], sueltos[i][3], null]);
    }
    return filas;
  }

  function darCatalogo(peticion) {
    const cadena = peticion.consulta.get("cadena");
    exigir(Object.hasOwn(CATALOGO_DE_EJEMPLO, cadena));
    const fecha = fechaDeEjemplo(-DIAS_DESDE_LA_CAPTURA);
    const publicacion = { id: "ejemplo-" + fecha, zona: "inventada", fecha: fecha, fuente: "ejemplo", etiqueta: "Ejemplo" };
    return {
      etiqueta: "\"" + publicacion.id + ":" + cadena + "\"",
      datos: { publicacion: publicacion, productos: filasDeCatalogoDeEjemplo(cadena) }
    };
  }

  function exigirImagen(cuerpo) {
    exigir(esMapaJson(cuerpo) && typeof cuerpo.imagen === "string");
    if (!cuerpo.imagen.startsWith("data:image/jpeg;base64,")) { throw new ErrorDeDemo(415, "La imagen debe ser JPEG."); }
  }

  /* La IA es de mentira: la foto no se mira y la respuesta es siempre de ejemplo */
  function leerTiqueDeDemo(peticion) {
    exigirImagen(peticion.cuerpo);
    return { datos: TIQUE_DE_EJEMPLO };
  }

  function reconocerProductoDeDemo(peticion) {
    exigirImagen(peticion.cuerpo);
    const producto = PRODUCTOS_DE_FOTO[red.fotos % PRODUCTOS_DE_FOTO.length];
    red.fotos++;
    return { datos: producto };
  }

  /* ---------- Siri (como servidor/src/siri.js) ---------- */
  function cargarCasaDeSiri(estado, usuario) {
    const filas = entidadesOrdenadas(estado);
    const entidades = [];
    for (let i = 0; i < filas.length; i++) {
      if (!filas[i].borrado && TIPOS_DE_LA_CASA.includes(filas[i].tipo)) {
        entidades.push({ tipo: filas[i].tipo, id: filas[i].id, borrado: false, datos: filas[i].datos });
      }
    }
    const datos = {};
    const comun = crearComun(datos, { usuario: usuario, filtro: "Todos" }, hoyDeDemo());
    Object.assign(datos, comun.datosVacios());
    comun.ponerEntidades(datos, entidades);
    comun.depurar(datos);
    return { comun: comun, datos: datos };
  }

  /* Guarda lo que "tarea" cambie en la casa como un lote de ese usuario; devuelve lo que responda */
  function cambiarLaCasa(estado, sesion, tarea) {
    const casa = cargarCasaDeSiri(estado, sesion.usuario);
    const antes = structuredClone(casa.datos);
    casa.comun.recuperarRetiradosEnUso(casa.datos);
    const respuesta = tarea(casa);
    const comun = casa.comun;
    const tocadas = comun.entidadesTocadas(comun.comparar(antes, casa.datos), antes, casa.datos);
    const grupos = comun.gruposDeEnvio(tocadas, false);
    if (grupos.length > 0) {
      const lote = { loteId: "falso-" + aleatorio(12, ALFABETO_CODIGO), operaciones: grupos.flat() };
      const frase = comun.describirCambios(tocadas, casa.datos);
      if (frase) { lote.texto = frase.slice(0, 140); }
      aplicarLote(estado, lote, sesion);
    }
    return respuesta;
  }

  function unir(textos) {
    if (textos.length === 1) { return textos[0]; }
    return textos.slice(0, -1).join(", ") + " y " + textos[textos.length - 1];
  }

  function textoApuntado(comun, orden, pedido) {
    const nombre = comun.minusculaInicial(comun.productoPorId(pedido.productoId).nombre);
    const tienda = orden.tienda ? " en " + orden.tienda : "";
    const urgente = orden.prioridad === "urgente" ? " (urgente)" : "";
    return comun.textoCantidad(pedido) + " de " + nombre + tienda + urgente;
  }

  function apuntar(casa, frase) {
    const interpretadas = casa.comun.interpretarFrase(frase);
    const ordenes = [];
    for (let i = 0; i < interpretadas.length; i++) {
      if (interpretadas[i].nombre) { ordenes.push(interpretadas[i]); }
    }
    if (ordenes.length === 0 || ordenes.length > 20) { return "No he entendido qué apuntar." + SIN_CAMBIOS; }
    for (let i = 0; i < ordenes.length; i++) {
      if (ordenes[i].quitando) { return "Por Siri solo puedo apuntar o gastar uno." + SIN_CAMBIOS; }
    }
    const apuntados = [];
    for (let i = 0; i < ordenes.length; i++) {
      const pedido = casa.comun.pedidoDeOrden(ordenes[i], null);
      casa.comun.anadirPendiente(pedido);
      apuntados.push(textoApuntado(casa.comun, ordenes[i], pedido));
    }
    return "Apuntado: " + unir(apuntados);
  }

  /* Solo valen los productos que se cuentan en casa. Manda el nombre exacto y, si no, el que lo contiene */
  function candidatos(casa, buscado, exacto) {
    const comun = casa.comun;
    const objetivo = comun.sinPlural(buscado);
    const encontrados = [];
    for (let i = 0; i < casa.datos.existencias.length; i++) {
      const producto = comun.productoPorId(casa.datos.existencias[i].productoId);
      if (!producto.cuenta) { continue; }
      const nombre = comun.sinPlural(producto.nombre);
      if (exacto ? nombre === objetivo : (" " + nombre + " ").includes(" " + objetivo + " ")) {
        encontrados.push(producto);
      }
    }
    return encontrados;
  }

  function restarUno(casa, producto) {
    const existencia = casa.comun.existenciaDe(producto.id);
    if (existencia.cantidad <= 0) { return casa.comun.textoQuedanDe(producto, existencia) + "." + SIN_CAMBIOS; }
    const reposicion = casa.comun.ponerCantidad(existencia, existencia.cantidad - 1);
    return "Hecho: " + (reposicion ? casa.comun.textoReposicion(reposicion) : casa.comun.textoQuedanDe(producto, existencia));
  }

  function gastarUnoPorSiri(casa, buscado) {
    let productos = candidatos(casa, buscado, true);
    if (productos.length === 0) { productos = candidatos(casa, buscado, false); }
    if (productos.length === 0) {
      return "No encuentro en casa nada que se cuente y se llame " + buscado + "." + SIN_CAMBIOS;
    }
    if (productos.length > 1) {
      const nombres = [];
      for (let i = 0; i < productos.length; i++) {
        nombres.push(casa.comun.minusculaInicial(productos[i].nombre));
      }
      return "Hay varios: " + unir(nombres) + ". Di el nombre completo." + SIN_CAMBIOS;
    }
    return restarUno(casa, productos[0]);
  }

  function cumplirFrase(casa, frase) {
    const normal = casa.comun.normalizar(frase).replace(/[.!¡?¿]+/g, "").trim();
    if (!PATRON_ES_GASTO.test(normal)) { return apuntar(casa, frase); }
    const gasto = PATRON_GASTAR_UNO.exec(normal);
    return gasto ? gastarUnoPorSiri(casa, gasto[1]) : "Solo sé gastar de uno en uno: di «gasta uno de leche»." + SIN_CAMBIOS;
  }

  function responderASiri(estado, usuario, frase) {
    function cumplir(casa) { return cumplirFrase(casa, frase); }
    return cambiarLaCasa(estado, { dispositivoId: "siri-" + usuario, usuario: usuario }, cumplir);
  }

  function atenderSiri(peticion) {
    const frase = peticion.cuerpo && peticion.cuerpo.texto;
    exigir(typeof frase === "string" && frase.trim() !== "" && frase.length <= 300);
    return { texto: responderASiri(peticion.estado, peticion.sesion.usuario, frase.trim()) };
  }

  /* ---------- Lo que hace "la familia" mientras se mira la demo ---------- */
  const SESION_DE_PAPA = { dispositivoId: "demo-papa", usuario: "Papá" };

  function papaApuntaPanYHuevos() {
    function apuntarPanYHuevos(casa) { return "Papá: " + apuntar(casa, "pan y huevos"); }
    return enTransaccion(function aplicar(estado) { return cambiarLaCasa(estado, SESION_DE_PAPA, apuntarPanYHuevos); });
  }

  /* Como iniciarSalida de la app */
  function salirAlMercadona(casa) {
    const salidas = casa.datos.salidas;
    for (let i = 0; i < salidas.length; i++) {
      if (salidas[i].tienda === "Mercadona") { return salidas[i].quien + " ya está yendo a Mercadona."; }
    }
    salidas.push({ id: "salida-" + aleatorio(12, ALFABETO_CODIGO), tienda: "Mercadona", quien: "Papá",
      inicio: hoyDeDemo().toISOString(), respuestas: {}, vistos: [] });
    return "Papá va al Mercadona: ya puedes pedirle un encargo.";
  }

  function papaVaAlMercadona() {
    return enTransaccion(function aplicar(estado) { return cambiarLaCasa(estado, SESION_DE_PAPA, salirAlMercadona); });
  }

  /* La operación más visible del último cambio: una suma, un pendiente o, si no, la primera */
  function operacionPrincipal(operaciones) {
    let elegida = operaciones[0];
    let puntos = 0;
    for (let i = 0; i < operaciones.length; i++) {
      const propios = (operaciones[i].tipo === "producto" ? 0 : 2) + (operaciones[i].op === "sumar" ? 3 : 0) +
        (operaciones[i].tipo === "pendiente" ? 1 : 0);
      if (propios > puntos) {
        elegida = operaciones[i];
        puntos = propios;
      }
    }
    return elegida;
  }

  /* Una operación de otro sobre lo mismo, para que el Deshacer ya no pueda aplicarse ahí */
  function cambioSobreLoMismo(entidad, operacion) {
    const base = { tipo: entidad.tipo, id: entidad.id };
    /* Lo quitado vuelve entero */
    if (entidad.borrado) { return Object.assign({ op: "poner", campos: entidad.datos }, base); }
    if (operacion.op === "sumar") { return Object.assign({ op: "sumar", campo: operacion.campo, delta: 1 }, base); }
    const campo = operacion.op === "poner" ? Object.keys(operacion.campos)[0] : Object.keys(entidad.datos)[0];
    const campos = {};
    campos[campo] = campo === "prioridad" ? "urgente" : entidad.datos[campo] === undefined ? null : entidad.datos[campo];
    /* Un mapa se combina: con su valor actual basta para marcarlo como cambiado */
    return Object.assign({ op: "poner", campos: campos }, base);
  }

  function nombreDeEntidad(estado, entidad) {
    const productoId = entidad.tipo === "producto" ? entidad.id : entidad.datos.productoId;
    const producto = estado.entidades[claveDeEntidad("producto", productoId)];
    return producto ? producto.datos.nombre : entidad.datos.nombre || entidad.datos.tienda || "lo mismo";
  }

  function pisarUltimoCambio(estado) {
    if (!estado.ultimoCambio) { return "Primero cambia algo en la lista o en Casa."; }
    const operacion = operacionPrincipal(estado.ultimoCambio);
    const entidad = estado.entidades[claveDeEntidad(operacion.tipo, operacion.id)];
    if (!entidad) { return "Eso ya no está: haz otro cambio."; }
    const nombre = nombreDeEntidad(estado, entidad);
    const lote = { loteId: "falso-" + aleatorio(12, ALFABETO_CODIGO), operaciones: [cambioSobreLoMismo(entidad, operacion)],
      texto: "cambió también: " + nombre };
    aplicarLote(estado, lote, SESION_DE_PAPA);
    return "Papá acaba de cambiar también «" + nombre + "».";
  }

  function papaCambiaLoMismo() {
    return enTransaccion(pisarUltimoCambio);
  }

  /* ---------- Fotos compartidas: como servidor/src/fotos.js, sin cupo, cuota ni revisar el JPEG ---------- */
  const SIN_FOTO = "ninguna";

  function exigirLoDeLaClave(estado, clave) {
    const tipo = clave.startsWith("p:") ? "producto" : clave.startsWith("r:fam-") ? "receta" : null;
    const entidad = tipo ? estado.entidades[claveDeEntidad(tipo, clave.slice(2))] : null;
    if (tipo && (!entidad || entidad.borrado)) { throw noEncontrado(); }
  }

  function claveDeFotoPedida(peticion) {
    const clave = peticion.consulta.get("clave");
    exigir(typeof clave === "string" && /^[prce]:./.test(clave));
    return clave;
  }

  /* La foto que hay ahora en esa clave, o null */
  function fotoActiva(estado, clave) {
    const foto = estado.fotos[clave];
    return foto && !foto.borrada ? foto : null;
  }

  function hashActivo(estado, clave) {
    const foto = fotoActiva(estado, clave);
    return foto ? foto.hash : SIN_FOTO;
  }

  function conflictoDeFoto(estado, clave) {
    const foto = fotoActiva(estado, clave);
    return { estado: 409, datos: { error: "La foto ha cambiado.",
      actual: foto ? { hash: foto.hash, autor: foto.autor } : null } };
  }

  /* La anterior pasa a retiradas y en la clave queda "foto" (sin datos: una lápida) */
  function escribirFoto(estado, clave, foto) {
    const anterior = fotoActiva(estado, clave);
    if (anterior) { estado.fotosRetiradas.push(Object.assign({ clave: clave }, anterior)); }
    estado.fotosSeq++;
    estado.fotos[clave] = Object.assign(foto, { seq: estado.fotosSeq });
    return estado.fotosSeq;
  }

  function darIndiceDeFotos(peticion) {
    const desde = numeroDeConsulta(peticion, "desde");
    const estado = peticion.estado;
    if (desde > estado.fotosSeq) { return { datos: { requiereTodo: true } }; }
    const fotos = [];
    const claves = Object.keys(estado.fotos);
    for (let i = 0; i < claves.length; i++) {
      const foto = estado.fotos[claves[i]];
      if (foto.seq > desde) {
        fotos.push({ clave: claves[i], hash: foto.hash, autor: foto.autor, seq: foto.seq, borrada: foto.borrada });
      }
    }
    return { datos: { hasta: estado.fotosSeq, hayMas: false, fotos: fotos } };
  }

  function darFoto(peticion) {
    const fotos = Object.values(peticion.estado.fotos);
    for (let i = 0; i < fotos.length; i++) {
      if (!fotos[i].borrada && fotos[i].hash === peticion.captura) { return { jpeg: fotos[i].datos }; }
    }
    throw noEncontrado();
  }

  function subirFotoEnDemo(peticion) {
    const estado = peticion.estado;
    const clave = claveDeFotoPedida(peticion);
    exigir(Boolean(peticion.foto));
    exigirLoDeLaClave(estado, clave);
    const activa = fotoActiva(estado, clave);
    if (activa && activa.hash === peticion.foto.hash) { return { datos: { hash: activa.hash, seq: activa.seq } }; }
    if (peticion.cabeceras["X-Foto-Antes"] !== hashActivo(estado, clave)) { return conflictoDeFoto(estado, clave); }
    const seq = escribirFoto(estado, clave,
      { hash: peticion.foto.hash, datos: peticion.foto.datos, autor: peticion.sesion.usuario, borrada: false });
    return { estado: 201, datos: { hash: peticion.foto.hash, seq: seq } };
  }

  function quitarFotoEnDemo(peticion) {
    const estado = peticion.estado;
    const clave = claveDeFotoPedida(peticion);
    const antes = peticion.consulta.get("antes");
    const guardada = estado.fotos[clave];
    if (!guardada) { throw noEncontrado(); }
    if (guardada.borrada && guardada.hash === antes) { return { datos: { seq: guardada.seq } }; }
    if (hashActivo(estado, clave) !== antes) { return conflictoDeFoto(estado, clave); }
    return { datos: { seq: escribirFoto(estado, clave,
      { hash: antes, datos: null, autor: guardada.autor, borrada: true }) } };
  }

  function ultimaRetirada(estado, clave) {
    for (let i = estado.fotosRetiradas.length - 1; i >= 0; i--) {
      if (estado.fotosRetiradas[i].clave === clave) { return i; }
    }
    throw noEncontrado();
  }

  function recuperarFotoEnDemo(peticion) {
    exigirTextos(peticion.cuerpo, ["clave", "actual"]);
    const estado = peticion.estado;
    const clave = peticion.cuerpo.clave;
    const posicion = ultimaRetirada(estado, clave);
    exigirLoDeLaClave(estado, clave);
    if (hashActivo(estado, clave) !== peticion.cuerpo.actual) { return conflictoDeFoto(estado, clave); }
    const vuelta = estado.fotosRetiradas.splice(posicion, 1)[0];
    const seq = escribirFoto(estado, clave,
      { hash: vuelta.hash, datos: vuelta.datos, autor: vuelta.autor, borrada: false });
    return { datos: { hash: vuelta.hash, seq: seq, autor: vuelta.autor } };
  }

  function textoEnBase64(bytes) {
    let binario = "";
    for (let i = 0; i < bytes.length; i++) {
      binario += String.fromCharCode(bytes[i]);
    }
    return btoa(binario);
  }

  function bytesDeBase64(texto) {
    const binario = atob(texto);
    const bytes = new Uint8Array(binario.length);
    for (let i = 0; i < binario.length; i++) {
      bytes[i] = binario.charCodeAt(i);
    }
    return bytes;
  }

  /* Una foto llega como archivo: se lee antes de atender la ruta */
  async function leerFotoDelCuerpo(cuerpo) {
    const bytes = new Uint8Array(await cuerpo.arrayBuffer());
    const resumen = new Uint8Array(await crypto.subtle.digest("SHA-256", bytes));
    const hash = textoEnBase64(resumen).replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
    return { datos: textoEnBase64(bytes), hash: hash };
  }

  /* ---------- Enrutador ---------- */
  const RUTAS_DE_DEMO = [
    ["POST", /^\/api\/alta$/, null, darDeAlta],
    ["POST", /^\/api\/unirse$/, null, unirseConCodigo],
    ["POST", /^\/api\/invitaciones\/canjear$/, null, canjearInvitacion],
    ["POST", /^\/api\/invitaciones$/, "app", crearInvitacion],
    ["POST", /^\/api\/recuperacion\/canjear$/, null, canjearRecuperacion],
    ["POST", /^\/api\/recuperacion$/, "app", crearCodigosDeRecuperacion],
    ["GET", /^\/api\/recuperacion$/, "app", consultarRecuperacion],
    ["GET", /^\/api\/copias$/, "app", listarCopias],
    ["POST", /^\/api\/copias$/, "app", crearCopiaManual],
    ["GET", /^\/api\/copias\/(\d+)$/, "app", descargarCopia],
    ["POST", /^\/api\/copias\/(\d+)\/restaurar$/, "app", restaurarCopia],
    ["GET", /^\/api\/avisos\/clave$/, "app", darClaveDeAvisos],
    ["POST", /^\/api\/avisos\/prueba$/, "app", probarAvisos],
    ["GET", /^\/api\/avisos$/, "app", consultarAvisos],
    ["PUT", /^\/api\/avisos$/, "app", guardarSuscripcion],
    ["DELETE", /^\/api\/avisos$/, "app", borrarSuscripcion],
    ["GET", /^\/api\/sesion$/, "app", darSesion],
    ["DELETE", /^\/api\/sesion$/, "app", salirDeLaSesion],
    ["POST", /^\/api\/sesion\/usuario$/, "app", cambiarDeUsuarioEnServidor],
    ["GET", /^\/api\/dispositivos$/, "app", listarDispositivos],
    ["DELETE", /^\/api\/dispositivos\/([A-Za-z0-9_-]{1,40})$/, "app", revocarDispositivo],
    ["POST", /^\/api\/siri\/token$/, "app", crearTokenSiri],
    ["DELETE", /^\/api\/siri\/token$/, "app", revocarTokenSiri],
    ["POST", /^\/api\/siri$/, "siri", atenderSiri],
    ["POST", /^\/api\/lote$/, "app", recibirLote],
    ["GET", /^\/api\/cambios$/, "app", darCambios],
    ["GET", /^\/api\/estado$/, "app", darEstado],
    ["GET", /^\/api\/actividad$/, "app", listarActividad],
    ["GET", /^\/api\/fotos$/, "app", darIndiceDeFotos],
    ["PUT", /^\/api\/fotos$/, "app", subirFotoEnDemo],
    ["DELETE", /^\/api\/fotos$/, "app", quitarFotoEnDemo],
    ["POST", /^\/api\/fotos\/recuperar$/, "app", recuperarFotoEnDemo],
    ["GET", /^\/api\/fotos\/([A-Za-z0-9_-]{43})$/, "app", darFoto],
    ["POST", /^\/api\/ia\/tique$/, "app", leerTiqueDeDemo],
    ["POST", /^\/api\/ia\/producto$/, "app", reconocerProductoDeDemo],
    ["GET", /^\/api\/ean\/([A-Za-z0-9_-]{1,40})$/, "app", buscarEan],
    ["GET", /^\/api\/externo$/, "app", darExterno],
    ["GET", /^\/api\/externo\/buscar$/, "app", buscarExterno],
    ["POST", /^\/api\/externo\/precios$/, "app", darPreciosExternos],
    ["POST", /^\/api\/externo\/historial$/, "app", darHistorialExterno],
    ["GET", /^\/api\/externo\/catalogo$/, "app", darCatalogo]
  ];

  function despachar(estado, metodo, direccion, opciones, foto) {
    for (let i = 0; i < RUTAS_DE_DEMO.length; i++) {
      const partes = RUTAS_DE_DEMO[i][1].exec(direccion.camino);
      if (!partes || RUTAS_DE_DEMO[i][0] !== metodo) { continue; }
      const alcance = RUTAS_DE_DEMO[i][2];
      const cabeceras = opciones.headers || {};
      const peticion = {
        estado: estado, captura: partes[1], consulta: direccion.consulta,
        sesion: alcance === null ? null : autenticar(estado, cabeceras.Authorization, alcance),
        cuerpo: typeof opciones.body === "string" ? JSON.parse(opciones.body) : undefined,
        cabeceras: cabeceras, foto: foto
      };
      return RUTAS_DE_DEMO[i][3](peticion);
    }
    throw noEncontrado();
  }

  function respuestaJson(estado, datos, etiqueta) {
    const cabeceras = { "Content-Type": "application/json; charset=utf-8" };
    if (etiqueta) { cabeceras.ETag = etiqueta; }
    return new Response(JSON.stringify(datos), { status: estado, headers: cabeceras });
  }

  /* Con la etiqueta que ya se tiene, 304 sin cuerpo */
  function respuestaDeRuta(resultado, cabeceras) {
    if (resultado.jpeg !== undefined) {
      return new Response(bytesDeBase64(resultado.jpeg), { headers: { "Content-Type": "image/jpeg" } });
    }
    if (resultado.texto !== undefined) { return new Response(resultado.texto); }
    if (resultado.etiqueta && (cabeceras || {})["If-None-Match"] === resultado.etiqueta) {
      return new Response(null, { status: 304, headers: { ETag: resultado.etiqueta } });
    }
    return respuestaJson(resultado.estado || 200, resultado.datos, resultado.etiqueta);
  }

  function responder(ruta, opciones, foto) {
    const trozos = ruta.split("?");
    const direccion = { camino: trozos[0], consulta: new URLSearchParams(trozos[1]) };
    try {
      const resultado = enTransaccion(function atenderRuta(estado) {
        return despachar(estado, opciones.method || "GET", direccion, opciones, foto);
      });
      return respuestaDeRuta(resultado, opciones.headers);
    } catch (error) {
      if (!(error instanceof ErrorDeDemo)) { console.error("Servidor de demo:", error); }
      return respuestaJson(error.estado || 500, { error: error.message });
    }
  }

  async function atender(ruta, opciones) {
    const esArchivo = Boolean(opciones.body) && typeof opciones.body !== "string";
    return atenderConEspera(ruta, opciones, esArchivo ? await leerFotoDelCuerpo(opciones.body) : null);
  }

  /* Como fetch: tarda un poco, se puede cancelar y sin red lanza TypeError */
  function atenderConEspera(ruta, opciones, foto) {
    function esperar(resolver, rechazar) {
      const senal = opciones.signal;
      function cancelar() {
        clearTimeout(temporizador);
        rechazar(new DOMException("Petición cancelada.", "AbortError"));
      }
      function contestar() {
        if (senal) { senal.removeEventListener("abort", cancelar); }
        if (red.sinRed) {
          rechazar(new TypeError("Sin red (simulado)."));
        } else {
          resolver(responder(ruta, opciones, foto));
        }
      }
      const margen = red.latenciaMaxima - red.latenciaMinima;
      const temporizador = setTimeout(contestar, red.latenciaMinima + Math.random() * margen);
      if (senal && senal.aborted) {
        cancelar();
      } else if (senal) {
        senal.addEventListener("abort", cancelar);
      }
    }
    return new Promise(esperar);
  }

  globalThis.servidorDemo = {
    atender: atender,
    rutas: RUTAS_DE_DEMO,
    red: red,
    ponerSinRed: function ponerSinRed(valor) { red.sinRed = valor; },
    decirASiri: function decirASiri(usuario, frase) {
      return enTransaccion(function aplicar(estado) { return responderASiri(estado, usuario, frase); });
    },
    crearInvitacionDePrueba: function crearInvitacionDePrueba(usuario) {
      return enTransaccion(function aplicar(estado) { return guardarInvitacion(estado, usuario).codigo; });
    },
    codigosDeEjemplo: function codigosDeEjemplo() { return Object.keys(FICHAS_EAN); },
    papaApuntaPanYHuevos: papaApuntaPanYHuevos,
    papaVaAlMercadona: papaVaAlMercadona,
    papaCambiaLoMismo: papaCambiaLoMismo
  };
})();
