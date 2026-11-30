"use strict";
// GENERADO por herramientas/generar-comun.js a partir de app/js. No editar a mano.
function crearComun(datos, ui, HOY) {
// ---------- app/js/datos-fijos.js ----------
/* Constantes y diccionario */

/* ---------- Datos fijos ---------- */
const USUARIOS = ["Papá", "Mamá", "Hijo", "Hija"];
/* Quienes pueden invitar y quitar móviles */
const ADMINISTRADORES = ["Papá", "Mamá"];
const TIENDAS = ["Mercadona", "Ahorramás", "Carrefour", "Día", "Otros"];
const TIENDA_INICIAL = "Mercadona";
const TODOS = "Todos";
const SIN_CLASIFICAR = "sin";
/* Cada sección indica dónde se guarda en casa la primera vez */
const SECCIONES = [
  { id: "fruta", nombre: "Fruta y verdura", ubicacion: "nevera", icono: "M12 8c-3-3-8-1-8 4s4 9 6 9c1 0 1-1 2-1s1 1 2 1c2 0 6-4 6-9s-5-7-8-4zM12 8c0-3 1-5 4-5" },
  { id: "panaderia", nombre: "Panadería", ubicacion: "almacen", icono: "M5 11C2 10 3 5 8 5h8c5 0 6 5 3 6v8H5zM9 9l2 3M14 9l2 3" },
  { id: "lacteos", nombre: "Lácteos y huevos", ubicacion: "nevera", icono: "M8 3h8v3l2 4v11H6V10l2-4zM8 6h8M6 13h12" },
  { id: "carne", nombre: "Carne", ubicacion: "nevera", icono: "M14 4c4 0 7 3 7 6 0 5-6 6-9 5l-3 3a2 2 0 1 1-3 1 2 2 0 1 1 1-3l3-3c-1-4 0-9 4-9z" },
  { id: "despensa", nombre: "Básicos y secos", ubicacion: "almacen", icono: "M7 3h10v3H7zM6 9l1-3h10l1 3v12H6zM6 12h12M6 17h12" },
  { id: "congelados", nombre: "Congelados", ubicacion: "congelador", icono: "M12 2v20M3 7l18 10M3 17L21 7M9 3l3 3 3-3M9 21l3-3 3 3" },
  { id: "bebidas", nombre: "Bebidas", ubicacion: "almacen", icono: "M6 7h10v14H6zM16 10h3v7h-3M9 11v6M13 11v6M6 7c0-5 10-5 10 0" },
  { id: "limpieza", nombre: "Limpieza", ubicacion: "bano", icono: "M9 9h6l2 4v8H7v-8zM10 9V5h4v4M10 5H6l-1 3M17 4h3M17 7l3 1" },
  { id: "higiene", nombre: "Higiene", ubicacion: "bano", icono: "M12 3s7 8 7 12a7 7 0 0 1-14 0c0-4 7-12 7-12zM9 15a3 3 0 0 0 3 3" },
  { id: "maquillaje", nombre: "Maquillaje", ubicacion: "bano", icono: "M8 12h8v9H8zM10 12V7l4-4v9M8 16h8" },
  { id: "farmacia", nombre: "Farmacia", ubicacion: "bano", icono: "M9 3h6v6h6v6h-6v6H9v-6H3V9h6z" },
  { id: "mascotas", nombre: "Mascotas", ubicacion: "almacen", icono: "M12 12c-3 0-6 4-6 6s2 3 6 1c4 2 6 1 6-1s-3-6-6-6zM5 11h.01M9 6h.01M15 6h.01M19 11h.01" },
  { id: SIN_CLASIFICAR, nombre: "Sin clasificar", ubicacion: "almacen", icono: "M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 3M12 19h.01" }
];
/* Cómo se llama cada zona de la casa en todo lo que se pinta */
const NOMBRES_ZONA = { nevera: "Nevera", almacen: "Despensa", congelador: "Congelador", bano: "Baño" };
const UBICACIONES = [
  { id: "nevera", nombre: NOMBRES_ZONA.nevera, icono: "M6 3h12v18H6zM6 10h12M9 6v2M9 13v4" },
  { id: "almacen", nombre: NOMBRES_ZONA.almacen, icono: "M4 3v18M20 3v18M4 9h16M4 15h16M4 21h16M8 9V6h3v3M13 15v-3h3v3" },
  { id: "congelador", nombre: NOMBRES_ZONA.congelador, icono: "M12 2v20M3 7l18 10M3 17L21 7M9 3l3 3 3-3M9 21l3-3 3 3" },
  { id: "bano", nombre: NOMBRES_ZONA.bano, icono: "M4 12h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5zM6 12V5a2 2 0 0 1 4 0M7 20l-1 2M17 20l1 2" }
];
/*
 * Lo que no se congela: [con qué empieza el nombre, trozos con los que sí se puede]. Solo vale si es lo
 * primero del nombre: "arroz con leche" o "salsa de tomate" son otra cosa
 */
const YA_PREPARADO = ["congelad", "almibar"];
const NO_CONGELABLE = [
  ["yogur", ["helado"]], ["leche", ["coco", "condensada", "evaporada", "polvo"]], ["huevo", []],
  ["lechuga", []], ["rucula", []], ["canonigo", []], ["escarola", []], ["endibia", []], ["brote", []],
  ["ensalada", []], ["espinaca", []], ["pepino", []],
  ["tomate", ["frito", "triturado", "concentrado", "tamizado", "pelado"]],
  ["patata", ["frit", "pure", "cocida"]], ["mayonesa", []], ["queso fresco", []], ["queso de burgos", []],
  ["manzana", []], ["pera", []], ["platano", []], ["banana", []], ["naranja", []], ["mandarina", []],
  ["clementina", []], ["limon", []], ["lima", []], ["pomelo", []], ["kiwi", []], ["melocoton", []],
  ["nectarina", []], ["paraguaya", []], ["albaricoque", []], ["ciruela", []], ["cereza", []],
  ["uva", ["pasa"]], ["fresa", []], ["freson", []], ["sandia", []], ["melon", []], ["pina", []],
  ["mango", []], ["aguacate", []], ["caqui", []], ["granada", []], ["higo", ["seco"]]
];
const ESTADOS_CASA = [
  { id: "hay", nombre: "Hay" },
  { id: "poco", nombre: "Queda poco" },
  { id: "acabado", nombre: "Se acabó" }
];
/* El orden de esta lista es el orden de aparición: lo urgente primero */
const PRIORIDADES = [
  { id: "urgente", nombre: "Urgente", icono: "M12 3l10 18H2zM12 10v5M12 18h.01" },
  { id: "normal", nombre: "Normal", icono: "M5 12h14" },
  { id: "espera", nombre: "Puede esperar", icono: "M12 3a9 9 0 1 0 .01 0zM12 7v5l3 2" }
];
/* ---------- Caducidades ---------- */
/* Días que aguanta en la nevera: por producto (en singular y sin tildes) y, si no, por sección */
const DIAS_FRESCO_PRODUCTO = [
  ["pollo", 2], ["pan de molde", 7], ["leche", 5], ["yogur", 14], ["queso", 20], ["jamon", 5], ["huevo", 21]
];
/* El pan va por la sección de panadería */
const DIAS_FRESCO_SECCION = { carne: 2, fruta: 5, panaderia: 2 };
const DIAS_CONGELADO = 90;
const DIAS_PRORROGA = 2;
const DIAS_AVISO_CADUCIDAD = 3;
const MAXIMO_TARJETAS = 3;
const CHIPS_CADUCIDAD = [
  { id: "hoy", nombre: "Hoy", dias: 0 },
  { id: "manana", nombre: "Mañana", dias: 1 },
  { id: "tres", nombre: "3 días", dias: 3 },
  { id: "semana", nombre: "1 semana", dias: 7 },
  { id: "otra", nombre: "Otra fecha" },
  { id: "sin", nombre: "Sin fecha" }
];
const ICONOS_CADUCIDAD = {
  caducado: "M12 3l10 18H2zM12 10v5M12 18h.01",
  gastar: "M12 3a9 9 0 1 0 .01 0zM12 7v5l3 2",
  pronto: "M4 6h16v15H4zM4 10h16M8 3v5M16 3v5"
};
const ICONO_DESPLEGAR = "M6 9l6 6 6-6";
const ICONO_ENCARGO = "M12 4a4 4 0 1 0 .01 0zM4 21c0-5 4-7 8-7s8 2 8 7";
const ICONO_AUTOMATICO = "M4 12a8 8 0 0 1 14-5l2 2M20 4v5h-5M20 12a8 8 0 0 1-14 5l-2-2M4 20v-5h5";
const ICONO_SIN_ENVIAR = "M12 3a9 9 0 1 0 .01 0zM6 6l12 12";
const PASTILLAS = [
  { id: "favoritos", nombre: "Favoritos" },
  { id: "frecuentes", nombre: "Frecuentes" },
  { id: "lista", nombre: "Listas" }
];
/* ---------- Ofertas ---------- */
const FIN_DOMINGO = "domingo";
const FIN_OTRA_FECHA = "otra";
/* Cuándo acaba una oferta: "dias" desde hoy */
const FINES_DE_OFERTA = [
  { id: FIN_DOMINGO, nombre: "Domingo" },
  { id: "semana", nombre: "1 semana", dias: 7 },
  { id: "quincena", nombre: "2 semanas", dias: 14 },
  { id: FIN_OTRA_FECHA, nombre: "Otra fecha" }
];
/* Páginas oficiales. La de Ahorramás es solo su portada; de Mercadona no hemos encontrado folleto */
const FOLLETOS = [
  { tienda: "Día", texto: "Folleto", url: "https://www.dia.es/folleto" },
  { tienda: "Carrefour", texto: "Tiendas en Madrid", url: "https://www.carrefour.es/tiendas-carrefour/comunidad-de-madrid/" },
  { tienda: "Ahorramás", texto: "Página principal", url: "https://www.ahorramas.com/" }
];
const ICONO_FLECHA = "M6 9l6 6 6-6";
const ICONO_MARCA = "M5 12l5 5 9-10";
const ICONO_CERRAR = "M6 6l12 12M18 6L6 18";
const ICONO_CARRO = "M3 4h3l2 11h10l2-8H7M9 20h.01M17 20h.01";
const ICONO_ESTRELLA = "M12 3l2.8 5.8 6.2.9-4.5 4.4 1.1 6.3-5.6-3-5.6 3 1.1-6.3L3 9.7l6.2-.9z";
const ICONO_MAS = "M12 5v14M5 12h14";
/* Un libro abierto: la pestaña Recetas */
const ICONO_RECETAS = "M12 6c-2-1.5-5-2-8-1v13c3-1 6-.5 8 1 2-1.5 5-2 8-1V5c-3-1-6-.5-8 1zM12 6v13";
const ICONO_SUBIR = "M12 19V5M6 11l6-6 6 6";
const ICONO_BAJAR = "M12 5v14M6 13l6 6 6-6";

/* Singular y plural de cada unidad */
const UNIDADES = {
  ud: ["unidad", "unidades"], kg: ["kg", "kg"], litro: ["litro", "litros"], brick: ["brick", "bricks"],
  pack: ["pack", "packs"], paquete: ["paquete", "paquetes"], lata: ["lata", "latas"], botellin: ["botellín", "botellines"],
  botella: ["botella", "botellas"], saco: ["saco", "sacos"], barra: ["barra", "barras"], bote: ["bote", "botes"],
  caja: ["caja", "cajas"], bolsa: ["bolsa", "bolsas"], tableta: ["tableta", "tabletas"], bandeja: ["bandeja", "bandejas"],
  rollo: ["rollo", "rollos"]
};
/* Unidades que se miden y avanzan de medio en medio */
const UNIDADES_FRACCIONABLES = ["kg", "litro"];

/*
 * Diccionario de demostración: [sección, unidades permitidas (la primera es la de por defecto), productos].
 * Los productos van en singular y sin tildes.
 */
const DICCIONARIO = [
  ["fruta", "kg ud", "manzana,platano,naranja,limon,tomate,patata,cebolla,zanahoria,fresa"],
  ["fruta", "ud kg", "lechuga,aguacate,sandia,melon,pepino"],
  ["panaderia", "barra ud", "pan,barra de pan"],
  ["panaderia", "paquete", "pan de molde"],
  ["panaderia", "ud paquete", "croissant,bollo,magdalena"],
  ["lacteos", "litro brick pack", "leche"],
  ["lacteos", "ud pack", "yogur"],
  ["lacteos", "ud caja", "huevo"],
  ["lacteos", "paquete ud kg", "queso,mantequilla"],
  ["lacteos", "brick bote", "nata,crema"],
  ["carne", "kg bandeja ud", "pollo,carne picada,ternera,cerdo,filete,pechuga,muslo"],
  ["carne", "paquete kg", "jamon,salchicha,chorizo"],
  ["despensa", "paquete kg", "arroz,pasta,macarron,azucar,sal,harina,lenteja,garbanzo,sal y pimienta"],
  ["despensa", "paquete caja", "galleta"],
  ["despensa", "paquete", "rebuena,cafe,cereal"],
  ["despensa", "bote brick", "salsa"],
  ["despensa", "litro botella", "aceite"],
  ["despensa", "lata pack", "atun"],
  ["despensa", "brick lata", "leche de coco"],
  ["despensa", "brick bote", "tomate frito"],
  ["despensa", "tableta caja", "turron,chocolate"],
  ["congelados", "ud caja", "helado,pizza,pizza de jamon y queso"],
  ["congelados", "bolsa caja", "croqueta,congelado,congelada"],
  ["bebidas", "lata botellin pack", "cerveza"],
  ["bebidas", "botella pack litro", "agua"],
  ["bebidas", "botella", "vino"],
  ["bebidas", "brick botella litro", "zumo"],
  ["bebidas", "lata botella pack", "refresco,coca cola"],
  ["limpieza", "bote paquete", "detergente,lejia,suavizante,lavavajillas,fregasuelos"],
  ["limpieza", "paquete ud", "estropajo,bolsa de basura"],
  ["limpieza", "pack rollo", "papel de cocina"],
  ["higiene", "pack rollo", "papel higienico"],
  ["higiene", "bote ud", "champu,gel"],
  ["higiene", "ud", "pasta de dientes,cepillo de dientes,desodorante,crema solar,crema de dia"],
  ["higiene", "paquete", "compresa,panal"],
  ["maquillaje", "ud", "pintalabios,rimel,colorete,base de maquillaje,desmaquillante,esmalte"],
  ["farmacia", "caja ud", "ibuprofeno,paracetamol,tirita,jarabe,suero,vitamina"],
  ["mascotas", "saco", "arena de gato,arena para gato"],
  ["mascotas", "paquete lata saco", "comida de gato,comida para gato"]
];
const PRODUCTO_DESCONOCIDO = { seccion: SIN_CLASIFICAR, unidades: ["ud", "paquete", "kg", "litro"] };

/* ---------- Qué se cuenta en casa ---------- */
/* [producto en singular y sin tildes, unidad en casa, unidades por cada compra en otra unidad, mínimo]; solo el nombre: no se cuenta */
const CUENTA_POR_DEFECTO = [
  ["leche", "brick", 1, 2],
  ["leche de coco", "brick", 1, 1],
  ["huevo", "ud", 12, 4],
  ["yogur", "ud", 4, 2],
  ["papel higienico", "rollo", 12, 4],
  ["aceite"],
  ["sal"],
  ["sal y pimienta"]
];
const MINIMO_HABITUAL = 1;
const MAXIMO_MINIMO = 99;
/* Al marcar "Hay" a mano se supone que quedan estas unidades por encima del mínimo */
const MARGEN_HAY = 2;
const VERSION_DATOS = 2;
/* Presupuesto del mes como mucho: 100.000 €, en céntimos */
const MAXIMO_PRESUPUESTO = 10000000;

/* ---------- Género de los nombres para el historial (lo que no termina como se espera) ---------- */
const NOMBRES_FEMENINOS = ["leche", "carne", "sal", "miel", "coliflor", "nuez"];
const NOMBRES_MASCULINOS = ["cava", "dia", "mapa"];

/* ---------- Patrones del intérprete (se aplican a texto sin tildes) ---------- */
const PALABRAS_UNIDAD = {
  kg: "kg", kilo: "kg", kilos: "kg", g: "g", gr: "g", gramo: "g", gramos: "g", l: "litro", litro: "litro", litros: "litro",
  unidad: "ud", unidades: "ud", brick: "brick", bricks: "brick", pack: "pack", packs: "pack", paquete: "paquete", paquetes: "paquete",
  lata: "lata", latas: "lata", botellin: "botellin", botellines: "botellin", botella: "botella", botellas: "botella",
  saco: "saco", sacos: "saco", barra: "barra", barras: "barra", bote: "bote", botes: "bote", caja: "caja", cajas: "caja",
  bolsa: "bolsa", bolsas: "bolsa", tableta: "tableta", tabletas: "tableta", bandeja: "bandeja", bandejas: "bandeja",
  rollo: "rollo", rollos: "rollo"
};
const NUMEROS = { medio: 0.5, media: 0.5, un: 1, una: 1, uno: 1, dos: 2, tres: 3, cuatro: 4, cinco: 5, seis: 6, siete: 7, ocho: 8, nueve: 9, diez: 10, once: 11, doce: 12, "media docena": 6, "una docena": 12 };
/* Expresiones que llevan "y" y no deben partirse */
const PATRON_CON_Y = /sal y pimienta|jamon y queso|(?:kilos?|litros?) y medio/g;
const PATRON_SEPARADOR = /\s*(?:[;\n]|,(?!\d)(?:\s*y(?=\s))?)\s*|\s+y\s+/g;
const PATRON_QUITAR = /^(quita|quitar|quitame|borra|borrar)\s+/;
const PATRON_ANADIR = /^(anade|anadir|apunta|apuntar|compra|comprar|pon|trae|necesitamos|necesito|hace falta|hacen falta)\s+/;
const PATRON_URGENTE = /(?:^|\s+)(?:(?:que\s+)?(?:es\s+|son\s+)?(?:muy\s+)?urgentes?|urgentemente|con urgencia)(?=\s|$)/;
const PATRON_ESPERA = /(?:^|\s+)(?:(?:que\s+)?puedes?n?\s+esperar|sin prisa)(?=\s|$)/;
/* "Día" no admite "de" a secas para no confundir la "crema de día" */
const PATRON_TIENDA = /(?:^|\s+)(?:(?:del|de el|en el|en la|de la|en|de)\s+(mercadona|ahorramas|carrefour|otros)|(?:del|en el|en)\s+(dia))(?=\s|$)/;
const PATRON_CANTIDAD = /^(media docena|una docena|medio|media|\d+(?:[.,]\d+)?|un|una|uno|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|once|doce)(?:\s+de(?=\s)|\s*x(?=\s))?(?:\s+|(?=(?:kg|gr?|l)\s))/;
const PATRON_CANTIDAD_FINAL = /\s+x\s?(\d+)$/;
const PATRON_UNIDAD = /^(?!bolsas? de basura)([a-z]+)(\s+y\s+medio)?\s+de\s+/;
const PATRON_ARTICULO = /^(el|la|los|las|unos|unas)\s+/;

const AVISOS = ["Alguien añade algo a la lista", "Oferta en un producto vigilado", "Se añade algo urgente"];
/* Cada frase se "dicta" por trozos completos, para poder parar en cualquier momento */
const FRASES_DEMO = [
  ["2 litros de leche", ", medio kilo de tomates", " y arena de gato"],
  ["cerveza urgente", " y 2 paquetes de galletas", " en Carrefour"]
];
/* Códigos inventados para el escáner simulado; el último no está en el catálogo */
const CODIGOS_DEMO = ["8410000000047", "8410000000023", "8410000000030", "8499999999990"];
/* Gasto de ejemplo de meses anteriores que no aparece en el historial detallado */
const GASTO_BASE_MESES = [
  { anio: 2026, mes: 7, importe: 412.30 },
  { anio: 2026, mes: 8, importe: 335.10 },
  { anio: 2026, mes: 9, importe: 280.40 },
  { anio: 2026, mes: 10, importe: 0 }
];

const PAUSA_DICTADO = 900;
const DURACION_AVISO = 8000;
const DURACION_POR_LINEA = 1200;
const DURACION_MAXIMA = 12000;
const DURACION_SINCRONIZADO = 4000;
const DIAS_RECIENTES = 7;
const MILISEGUNDOS_DIA = 86400000;
const MAXIMO_FRECUENTES = 10;
/* Lista: productos que se proponen al escribir */
const MAXIMO_AL_ESCRIBIR = 4;
/* Con menos compras no se puede hablar de costumbre */
const MINIMO_PARA_RECORDAR = 3;
const MARGEN_RECORDATORIO = 1.2;
const LADO_FOTO = 300;

// ---------- app/js/utilidades.js ----------
/* Creación de elementos, iconos, búsquedas, formatos y fechas */

/* ---------- Utilidades ---------- */
function porId(id) {
  return document.getElementById(id);
}

/* Crea un elemento insertando el texto siempre con textContent */
function crear(etiqueta, clase, texto) {
  const elemento = document.createElement(etiqueta);
  if (clase) { elemento.className = clase; }
  if (texto !== undefined) { elemento.textContent = texto; }
  return elemento;
}

/* Solo cambia si es distinto para que las regiones vivas no repitan el anuncio */
function ponerTexto(elemento, texto) {
  if (elemento.textContent !== texto) { elemento.textContent = texto; }
}

/* Muestra u oculta el error de un campo y lo enlaza con él */
function marcarError(campo, errorId, hayError) {
  porId(errorId).hidden = !hayError;
  campo.setAttribute("aria-invalid", String(hayError));
  if (hayError) {
    campo.setAttribute("aria-describedby", errorId);
  } else {
    campo.removeAttribute("aria-describedby");
  }
}

/* Formularios cuyo error es un mensaje aparte, sin ir enlazado a un campo */
const ERRORES_DE_FORMULARIO = { "oferta-formulario": "oferta-error", "precio-formulario": "precio-error" };

/* Un error deja de verse en cuanto se corrige: no espera a que se vuelva a pulsar el botón */
function quitarErrorAlEscribir(evento) {
  const campo = evento.target;
  if (campo.getAttribute("aria-invalid") === "true") {
    const errorId = campo.getAttribute("aria-describedby");
    if (errorId) {
      marcarError(campo, errorId, false);
    } else {
      campo.setAttribute("aria-invalid", "false");
    }
  }
  if (campo.form && Object.hasOwn(ERRORES_DE_FORMULARIO, campo.form.id)) {
    porId(ERRORES_DE_FORMULARIO[campo.form.id]).hidden = true;
  }
}

/* En el modo compra sin pendientes no hay cabecera: el foco va al botón de volver */
function enfocarEncabezado() {
  let destino = porId("titulo");
  if (ui.enCompra) { destino = porId(porId("compra-cabecera").hidden ? "boton-volver-lista" : "compra-tienda"); }
  destino.focus({ preventScroll: true });
}

/* El aviso encoge la zona principal y podría dejar fuera lo que tiene el foco */
function mantenerFocoALaVista() {
  const activo = document.activeElement;
  if (porId("contenido").contains(activo)) { activo.scrollIntoView({ block: "nearest" }); }
}

function crearTarjeta(clase) {
  return crear("section", clase);
}

function crearBoton(clase, accion, valor, texto) {
  const boton = crear("button", clase, texto);
  boton.type = "button";
  boton.dataset.accion = accion;
  if (valor !== undefined) {
    boton.dataset.valor = valor;
    boton.dataset.foco = accion + "-" + valor;
  }
  return boton;
}

function crearIcono(trazo, tamano, clase) {
  const espacio = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(espacio, "svg");
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("width", tamano);
  svg.setAttribute("height", tamano);
  svg.setAttribute("aria-hidden", "true");
  if (clase) { svg.setAttribute("class", clase); }
  const camino = document.createElementNS(espacio, "path");
  camino.setAttribute("d", trazo);
  svg.appendChild(camino);
  return svg;
}

function crearEtiqueta(clase, icono, texto) {
  const etiqueta = crear("span", "etiqueta " + clase);
  etiqueta.append(crearIcono(icono, 18), texto);
  return etiqueta;
}

/* Una pantalla sin nada: qué pasa y, si lo hay, qué se puede hacer */
function crearEstadoVacio(icono, titulo, texto, boton) {
  const estado = crear("div", "estado-vacio");
  estado.append(crearIcono(icono, 44), crear("h2", "", titulo), crear("p", "", texto));
  if (boton) { estado.appendChild(boton); }
  return estado;
}

/* Casilla redondeada con la marca, usada en todos los elementos marcables */
function crearCaja() {
  const caja = crear("span", "caja");
  caja.appendChild(crearIcono(ICONO_MARCA, 26));
  return caja;
}

function hacerMarcable(boton, marcado) {
  boton.setAttribute("role", "checkbox");
  boton.setAttribute("aria-checked", String(marcado));
}

function crearCasilla(accion, valor, marcada, etiqueta) {
  const casilla = crearBoton("casilla", accion, valor);
  hacerMarcable(casilla, marcada);
  casilla.setAttribute("aria-label", etiqueta);
  casilla.appendChild(crearCaja());
  return casilla;
}

function posicionPor(lista, campo, valor) {
  for (let i = 0; i < lista.length; i++) {
    if (lista[i][campo] === valor) { return i; }
  }
  return -1;
}

function buscarPorId(lista, id) {
  return lista[posicionPor(lista, "id", id)];
}

function filtrarPor(lista, campo, valor) {
  const resultado = [];
  for (let i = 0; i < lista.length; i++) {
    if (lista[i][campo] === valor) { resultado.push(lista[i]); }
  }
  return resultado;
}

function quitarPorId(lista, id) {
  const posicion = posicionPor(lista, "id", id);
  if (posicion >= 0) { lista.splice(posicion, 1); }
}

function buscarSeccion(id) {
  return buscarPorId(SECCIONES, id) || buscarPorId(SECCIONES, SIN_CLASIFICAR);
}

function buscarTienda(nombre) {
  return datos.tiendas[posicionPor(datos.tiendas, "nombre", nombre)];
}

function redondear(numero) {
  return Math.round(numero * 1000) / 1000;
}

function formatearNumero(numero) {
  return numero.toLocaleString("es-ES", { maximumFractionDigits: 3 });
}

function formatearPrecio(precio) {
  return precio.toLocaleString("es-ES", { style: "currency", currency: "EUR" });
}

function nombreUnidad(unidad, cantidad) {
  return UNIDADES[unidad][cantidad === 1 ? 0 : 1];
}

function textoCantidad(linea) {
  return formatearNumero(linea.cantidad) + " " + nombreUnidad(linea.unidad, linea.cantidad);
}

function textoProductos(total) {
  return total + (total === 1 ? " producto" : " productos");
}

function minusculaInicial(texto) {
  return texto.charAt(0).toLowerCase() + texto.slice(1);
}

/* Minúsculas y sin tildes; conserva la longitud de un texto en forma NFC */
function normalizar(texto) {
  return texto.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

/* Recorta las terminaciones de cada palabra para igualar singular y plural */
function sinPlural(texto) {
  return normalizar(texto).replace(/(?:es|s|e)(?=\s|$)/g, "");
}

function contieneTexto(texto, buscado) {
  return normalizar(texto).includes(normalizar(buscado.trim()));
}

/* ---------- Fechas ---------- */
function haceDias(dias) {
  const fecha = new Date(HOY);
  fecha.setDate(fecha.getDate() - dias);
  return fecha;
}

/* ---------- Piezas de interfaz compartidas ---------- */
function crearOpciones(selector, lista, elegido) {
  selector.replaceChildren();
  for (let i = 0; i < lista.length; i++) {
    const opcion = crear("option", "", lista[i].nombre);
    opcion.value = lista[i].id;
    selector.appendChild(opcion);
  }
  selector.value = elegido;
}

function crearFicha(accion, valor, texto, pulsada) {
  const ficha = crearBoton("ficha", accion, valor, texto);
  ficha.setAttribute("aria-pressed", String(pulsada));
  return ficha;
}

/* La dirección llega de fuera: solo valen las imágenes de Open Food Facts */
const PATRON_FOTO_OFF = /^https:\/\/images\.openfoodfacts\.org\/images\/products\/[A-Za-z0-9_./-]+$/;
const MAXIMA_DIRECCION_FOTO = 300;

function esUrlDeOpenFoodFacts(url) {
  return typeof url === "string" && url.length <= MAXIMA_DIRECCION_FOTO && PATRON_FOTO_OFF.test(url) && !url.includes("..");
}

/* Si no hay foto propia y sí una de Open Food Facts que sirva */
function usaFotoDeFuera(producto) {
  return !fotoNuestra(producto) && Boolean(producto.fotoFuente) && esUrlDeOpenFoodFacts(producto.fotoFuente.url);
}

/* La propia manda sobre la de Open Food Facts; null: se pinta el dibujo */
function fotoDe(producto) {
  const nuestra = fotoNuestra(producto);
  if (nuestra) { return nuestra; }
  return usaFotoDeFuera(producto) ? producto.fotoFuente.url : null;
}

/* Si la foto no carga (sin cobertura, por ejemplo), en su sitio va lo que dé "crearSustituto" */
function crearFoto(direccion, clase, crearSustituto) {
  const foto = crear("img", clase);
  function alFallar() { foto.replaceWith(crearSustituto()); }
  foto.addEventListener("error", alFallar);
  /* Antes de la dirección: a quien sirve las fotos de fuera no se le dice desde dónde se piden */
  foto.referrerPolicy = "no-referrer";
  foto.src = direccion;
  foto.alt = "";
  return foto;
}

/* Foto del producto o, si no tiene, el icono de su sección */
function crearMiniatura(seccion, imagen) {
  const miniatura = crear("span", "miniatura s-" + seccion);
  function crearDeSeccion() { return crearIcono(buscarSeccion(seccion).icono, 28); }
  miniatura.appendChild(imagen ? crearFoto(imagen, "", crearDeSeccion) : crearDeSeccion());
  return miniatura;
}

function compararNumeros(primero, segundo) {
  return primero - segundo;
}

function compararNombre(primero, segundo) {
  return primero.nombre.localeCompare(segundo.nombre, "es");
}

/* Días naturales transcurridos desde la fecha */
function diasDesde(fecha) {
  const hoy = new Date(HOY).setHours(0, 0, 0, 0);
  return Math.round((hoy - new Date(fecha).setHours(0, 0, 0, 0)) / MILISEGUNDOS_DIA);
}

function textoFecha(fecha) {
  const dias = diasDesde(fecha);
  if (dias === 0) { return "hoy"; }
  if (dias === 1) { return "ayer"; }
  return new Date(fecha).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function textoFechaLarga(fecha) {
  return fecha.toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric" });
}

function nombreMes(anio, mes) {
  const nombre = new Date(anio, mes, 1).toLocaleDateString("es-ES", { month: "long" });
  return nombre.charAt(0).toUpperCase() + nombre.slice(1);
}

function crearOpcionRadio(grupo, valor, texto, marcada) {
  const etiqueta = crear("label");
  const radio = crear("input");
  radio.type = "radio";
  radio.name = grupo;
  radio.value = valor;
  radio.checked = marcada;
  etiqueta.append(radio, texto);
  return etiqueta;
}

// ---------- app/js/catalogo.js ----------
/* Catálogo de productos y existencias de casa (sin DOM; lo comparte el servidor) */

/* Texto aleatorio para que dos móviles no repitan identificadores */
function nuevoId() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let id = "i";
  for (let i = 0; i < bytes.length; i++) {
    id += bytes[i].toString(16).padStart(2, "0");
  }
  return id;
}

function productoPorId(id) {
  return buscarPorId(datos.productos, id);
}

function posicionDeAlias(alias, nombre) {
  const buscado = sinPlural(nombre);
  for (let i = 0; i < alias.length; i++) {
    if (sinPlural(alias[i]) === buscado) { return i; }
  }
  return -1;
}

/* Manda el nombre y, si nadie se llama así, lo aprendido al corregir. Lo borrado no cuenta */
function productoPorNombre(nombre) {
  const buscado = sinPlural(nombre);
  let porAlias = null;
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    if (producto.retirado) { continue; }
    if (sinPlural(producto.nombre) === buscado) { return producto; }
    if (!porAlias && posicionDeAlias(producto.alias || [], nombre) >= 0) { porAlias = producto; }
  }
  return porAlias;
}

function productoPorCodigo(codigo) {
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado && datos.productos[i].codigos.includes(codigo)) { return datos.productos[i]; }
  }
  return null;
}

function crearProducto(nombre, seccion, unidad) {
  const producto = {
    id: nuevoId(), nombre: nombre, seccion: seccion, unidad: unidad, ubicacion: null, imagen: null,
    codigos: [], favorito: false, vigilado: false, seguirEnCasa: true, precios: {}, tiendaHabitual: null,
    cuenta: cuentaPorDefecto(nombre, unidad)
  };
  datos.productos.push(producto);
  return producto;
}

/* Devuelve el producto del catálogo o lo crea clasificándolo con el diccionario */
function obtenerProducto(nombre, unidad) {
  const existente = productoPorNombre(nombre);
  if (existente) { return existente; }
  const dato = buscarEnDiccionario(nombre);
  return crearProducto(nombre, dato.seccion, unidad || dato.unidades[0]);
}

function unidadesPermitidas(nombre) {
  const producto = productoPorNombre(nombre);
  const unidades = buscarEnDiccionario(nombre).unidades.slice();
  if (!producto) { return unidades; }
  const posicion = unidades.indexOf(producto.unidad);
  if (posicion >= 0 && !producto.unidadCorregida) { return unidades; }
  /* La unidad corregida a mano pasa a ser la de por defecto */
  if (posicion >= 0) { unidades.splice(posicion, 1); }
  unidades.unshift(producto.unidad);
  return unidades;
}

/* Hay un precio por producto y súper: el id es siempre el mismo en todos los móviles */
function idPrecio(productoId, tienda) {
  return "precio:" + productoId + ":" + tienda;
}

/*
 * Lo que costaría la línea según el último precio visto en ese súper; null si no se conoce para esa unidad.
 * "producto.precios" es de versiones anteriores: ya no se escribe y solo sirve de reserva.
 */
function precioLinea(linea, tienda) {
  const producto = productoPorId(linea.productoId);
  const visto = datos.precios[posicionPor(datos.precios, "id", idPrecio(producto.id, tienda))];
  if (visto && visto.unidad === linea.unidad) { return visto.precio * linea.cantidad; }
  if (producto.unidad !== linea.unidad || producto.precios[tienda] === undefined) { return null; }
  return producto.precios[tienda] * linea.cantidad;
}

/* Última línea comprada de un producto */
function ultimaLineaComprada(productoId) {
  for (let i = 0; i < datos.compras.length; i++) {
    const posicion = posicionPor(datos.compras[i].lineas, "productoId", productoId);
    if (posicion >= 0) { return datos.compras[i].lineas[posicion]; }
  }
  return null;
}

/* Cantidad y unidad con las que se suele pedir */
function pedidoHabitual(producto) {
  let anterior = ultimaLineaComprada(producto.id);
  /* Tras corregir la unidad, lo comprado con la antigua ya no sirve de modelo */
  if (anterior && producto.unidadCorregida && anterior.unidad !== producto.unidad) { anterior = null; }
  return anterior ? { cantidad: anterior.cantidad, unidad: anterior.unidad } : { cantidad: 1, unidad: producto.unidad };
}

/* La tienda forzada (la de un encargo) manda sobre todo lo demás */
function elegirTienda(producto, tiendaDicha, tiendaForzada) {
  const porFiltro = ui.filtro === TODOS ? TIENDA_INICIAL : ui.filtro;
  return tiendaForzada || tiendaDicha || producto.tiendaHabitual || porFiltro;
}

/* Recuerda que el usuario ha corregido un producto */
function crearCorreccion(productoId) {
  return { id: "corregido:" + productoId, productoId: productoId };
}

function existenciaDe(productoId) {
  return datos.existencias[posicionPor(datos.existencias, "productoId", productoId)];
}

function ubicacionPrevista(producto) {
  return producto.ubicacion || buscarSeccion(producto.seccion).ubicacion;
}

/* Quien vuelve a usar un producto borrado del todo le quita la marca. El null llega al servidor */
function recuperarSiRetirado(producto) {
  if (producto.retirado) { producto.retirado = null; }
}

/* Recuerda dónde se guarda y devuelve su existencia, vacía si es nueva */
function asegurarExistencia(producto, ubicacion) {
  recuperarSiRetirado(producto);
  producto.seguirEnCasa = true;
  producto.ubicacion = ubicacion;
  let existencia = existenciaDe(producto.id);
  if (!existencia) {
    existencia = crearExistencia(producto);
    datos.existencias.push(existencia);
  }
  return existencia;
}

/* Guarda el producto como "Hay" */
function guardarEnCasa(producto, ubicacion) {
  const existencia = asegurarExistencia(producto, ubicacion);
  if (estadoDe(existencia) === "hay") { return; }
  if (producto.cuenta) {
    ponerCantidad(existencia, cantidadSegunEstado(producto.cuenta, "hay"));
  } else {
    ponerEstado(existencia, "hay");
  }
}

function moverEnCasa(producto, ubicacion) {
  producto.ubicacion = ubicacion;
}

function dejarDeSeguir(producto) {
  producto.seguirEnCasa = false;
  const posicion = posicionPor(datos.existencias, "productoId", producto.id);
  if (posicion >= 0) { datos.existencias.splice(posicion, 1); }
}

/* Todos los supermercados con las secciones en su orden inicial */
function tiendasPorDefecto() {
  const tiendas = [];
  for (let i = 0; i < TIENDAS.length; i++) {
    const orden = [];
    for (let j = 0; j < SECCIONES.length; j++) {
      orden.push(SECCIONES[j].id);
    }
    tiendas.push({ nombre: TIENDAS[i], ordenSecciones: orden });
  }
  return tiendas;
}

/* Las secciones añadidas a la app después de guardar el orden van al final: sin ellas, sus productos no salen */
function completarSecciones(tienda) {
  const orden = tienda.ordenSecciones.slice();
  for (let i = 0; i < SECCIONES.length; i++) {
    if (!orden.includes(SECCIONES[i].id)) { orden.push(SECCIONES[i].id); }
  }
  tienda.ordenSecciones = orden;
}

/* Datos sin nada apuntado todavía */
function datosVacios() {
  return {
    version: VERSION_DATOS, productos: [], existencias: [], pendientes: [], compras: [], salidas: [],
    corregidos: [], plantillas: [], precios: [], ofertas: [], intereses: [], tarjetas: [], presupuesto: [], recetasFavoritas: [],
    platos: [], ajustesRecetas: [], recetasPropias: [],
    tiendas: tiendasPorDefecto()
  };
}

// ---------- app/js/cantidades.js ----------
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

// ---------- app/js/caducidad.js ----------
/* Caducidades: fechas, "Caduca antes" y chips de fecha */

/* ---------- Modelo (sin DOM) ---------- */
/* Las fechas se guardan como "AAAA-MM-DD" y se comparan siempre a las 00:00 locales */
function fechaDeTexto(texto) {
  const partes = texto.split("-");
  return new Date(Number(partes[0]), Number(partes[1]) - 1, Number(partes[2]));
}

function textoDeFecha(fecha) {
  const mes = String(fecha.getMonth() + 1).padStart(2, "0");
  const dia = String(fecha.getDate()).padStart(2, "0");
  return fecha.getFullYear() + "-" + mes + "-" + dia;
}

/* Fecha que cae tantos días después (o antes, si son negativos) de la dada; por defecto, de hoy */
function sumarDias(dias, desde) {
  const fecha = desde ? fechaDeTexto(desde) : new Date(HOY);
  fecha.setDate(fecha.getDate() + dias);
  return textoDeFecha(fecha);
}

/* Se redondea porque un día con cambio de hora no dura 24 horas */
function diasHasta(texto) {
  const hoy = new Date(HOY).setHours(0, 0, 0, 0);
  return Math.round((fechaDeTexto(texto).getTime() - hoy) / MILISEGUNDOS_DIA);
}

function nivelCaducidad(dias) {
  if (dias < 0) { return "caducado"; }
  if (dias <= 1) { return "gastar"; }
  return dias <= DIAS_AVISO_CADUCIDAD ? "pronto" : "lejos";
}

function textoPlazo(caduca) {
  const dias = diasHasta(caduca);
  if (dias < 0) { return "Caducó hace " + -dias + (dias === -1 ? " día" : " días"); }
  if (dias === 0) { return "Gastar hoy"; }
  if (dias === 1) { return "Gastar mañana"; }
  const fecha = fechaDeTexto(caduca);
  if (dias <= DIAS_AVISO_CADUCIDAD) {
    return "Pronto: el " + fecha.toLocaleDateString("es-ES", { weekday: "long" }) + " " + fecha.getDate();
  }
  return "Caduca el " + fecha.toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

function textoCaducidad(caduca, estimada) {
  return textoPlazo(caduca) + (estimada ? " (aprox.)" : "");
}

/* Versión corta para las etiquetas de las baldas; la completa la lee el lector de pantalla */
function textoPlazoCorto(caduca) {
  const dias = diasHasta(caduca);
  if (dias < 0) { return "Caducado"; }
  if (dias === 0) { return "Hoy"; }
  if (dias === 1) { return "Mañana"; }
  return fechaDeTexto(caduca).toLocaleDateString("es-ES", { day: "numeric", month: "short" });
}

/* Días que aguanta fresco en la nevera; null si no se sabe o se guarda en otro sitio */
function diasFresco(producto, ubicacion) {
  if (ubicacion !== "nevera") { return null; }
  const nombre = normalizar(producto.nombre);
  let mejor = null;
  let mejorLongitud = 0;
  for (let i = 0; i < DIAS_FRESCO_PRODUCTO.length; i++) {
    const clave = DIAS_FRESCO_PRODUCTO[i][0];
    if (clave.length > mejorLongitud && patronPalabras(clave).test(nombre)) {
      mejor = DIAS_FRESCO_PRODUCTO[i][1];
      mejorLongitud = clave.length;
    }
  }
  return mejor !== null ? mejor : DIAS_FRESCO_SECCION[producto.seccion] || null;
}

function ponerCaducidad(existencia, caduca, estimada) {
  existencia.caduca = caduca;
  existencia.estimada = caduca !== null && estimada;
}

/* Al comprar se estima la fecha; si quedaba género sin caducar con una fecha más próxima, manda esa */
function ponerCaducidadDeCompra(producto, anterior) {
  const existencia = existenciaDe(producto.id);
  const dias = diasFresco(producto, producto.ubicacion);
  const nueva = dias === null ? null : sumarDias(dias);
  const vigente = Boolean(anterior) && diasHasta(anterior.caduca) >= 0;
  if (vigente && (nueva === null || anterior.caduca <= nueva)) {
    ponerCaducidad(existencia, anterior.caduca, anterior.estimada);
  } else {
    ponerCaducidad(existencia, nueva, true);
  }
}

function contieneAlguno(texto, trozos) {
  for (let i = 0; i < trozos.length; i++) {
    if (texto.includes(trozos[i])) { return true; }
  }
  return false;
}

function esCongelable(producto) {
  const normal = normalizar(producto.nombre);
  if (contieneAlguno(normal, YA_PREPARADO)) { return true; }
  for (let i = 0; i < NO_CONGELABLE.length; i++) {
    const coincidencia = patronPalabras(NO_CONGELABLE[i][0]).exec(normal);
    if (coincidencia && coincidencia.index === 0) { return contieneAlguno(normal, NO_CONGELABLE[i][1]); }
  }
  return true;
}

/* "sinfecha" cuando no la tiene */
function nivelDeExistencia(existencia) {
  return existencia.caduca ? nivelCaducidad(diasHasta(existencia.caduca)) : "sinfecha";
}

/*
 * Lo que se puede hacer con un producto según lo cerca que esté de caducar, en el orden de los botones.
 * Lo caducado nunca se congela; sin urgencia solo cabe congelar
 */
function accionesDeCaducidad(producto, nivel) {
  if (nivel === "caducado") { return ["tirar", "gastado", "mas"]; }
  const congelar = producto.ubicacion === "nevera" && esCongelable(producto) ? ["congelar"] : [];
  if (nivel === "gastar" || nivel === "pronto") { return ["gastado"].concat(congelar, "mas"); }
  return congelar;
}

function sePuedeCongelar(existencia) {
  return accionesDeCaducidad(productoPorId(existencia.productoId), nivelDeExistencia(existencia)).includes("congelar");
}

/* Deja el producto sin nada; en lo contado devuelve lo que la lista haya cambiado sola */
function marcarAcabado(existencia) {
  if (cuentaDe(existencia)) { return ponerCantidad(existencia, 0); }
  ponerEstado(existencia, "acabado");
  ponerCaducidad(existencia, null, false);
  return null;
}

/* Tirar deja el producto como acabado y anota el día. Devuelve lo que la lista haya cambiado sola */
function tirarExistencia(existencia) {
  const reposicion = marcarAcabado(existencia);
  existencia.tirado = sumarDias(0);
  return reposicion;
}

/* La fecha estimada depende del sitio y se recalcula; la puesta a mano se conserva */
function moverExistencia(producto, ubicacion) {
  moverEnCasa(producto, ubicacion);
  const existencia = existenciaDe(producto.id);
  if (!existencia || !existencia.caduca || !existencia.estimada) { return; }
  const dias = ubicacion === "congelador" ? DIAS_CONGELADO : diasFresco(producto, ubicacion);
  ponerCaducidad(existencia, dias === null ? null : sumarDias(dias), true);
}

/* Al congelar desde una tarjeta, la fecha cambia aunque se hubiera puesto a mano */
function congelarExistencia(existencia) {
  moverEnCasa(productoPorId(existencia.productoId), "congelador");
  ponerCaducidad(existencia, sumarDias(DIAS_CONGELADO), true);
}

/* La prórroga cuenta desde hoy, o desde la fecha si todavía no ha llegado */
function prorrogar(existencia) {
  const base = diasHasta(existencia.caduca) > 0 ? existencia.caduca : sumarDias(0);
  ponerCaducidad(existencia, sumarDias(DIAS_PRORROGA, base), true);
}

function compararCaducidad(primera, segunda) {
  return primera.caduca.localeCompare(segunda.caduca);
}

/* Todas las existencias con fecha, la que antes caduca primero */
function porCaducidad() {
  const resultado = [];
  for (let i = 0; i < datos.existencias.length; i++) {
    if (datos.existencias[i].caduca) { resultado.push(datos.existencias[i]); }
  }
  return resultado.sort(compararCaducidad);
}

/* Existencias que caducan en pocos días o ya han caducado, la más urgente primero */
function porGastarPrimero() {
  const conFecha = porCaducidad();
  const resultado = [];
  for (let i = 0; i < conFecha.length; i++) {
    if (diasHasta(conFecha[i].caduca) <= DIAS_AVISO_CADUCIDAD) { resultado.push(conFecha[i]); }
  }
  return resultado;
}

function chipDeFecha(caduca) {
  if (caduca === null) { return "sin"; }
  const dias = diasHasta(caduca);
  for (let i = 0; i < CHIPS_CADUCIDAD.length; i++) {
    if (CHIPS_CADUCIDAD[i].dias === dias) { return CHIPS_CADUCIDAD[i].id; }
  }
  return "otra";
}

function fechaDeChip(id) {
  return id === "sin" ? null : sumarDias(buscarPorId(CHIPS_CADUCIDAD, id).dias);
}

/* ---------- Piezas de interfaz ---------- */
function crearPlazo(caduca, estimada) {
  const nivel = nivelCaducidad(diasHasta(caduca));
  if (nivel === "lejos") { return crear("span", "meta", textoCaducidad(caduca, estimada)); }
  return crearEtiqueta("cad-" + nivel, ICONOS_CADUCIDAD[nivel], textoCaducidad(caduca, estimada));
}

function crearPlazoCorto(caduca) {
  const nivel = nivelCaducidad(diasHasta(caduca));
  const icono = ICONOS_CADUCIDAD[nivel === "lejos" ? "pronto" : nivel];
  return crearEtiqueta("cad-" + nivel, icono, textoPlazoCorto(caduca));
}

/* Chips de fecha; el valor de cada botón es el prefijo seguido del chip */
function crearChipsCaducidad(accion, prefijo, activo) {
  const grupo = crear("div", "chips");
  grupo.setAttribute("role", "group");
  grupo.setAttribute("aria-label", "Fecha de caducidad");
  for (let i = 0; i < CHIPS_CADUCIDAD.length; i++) {
    const chip = CHIPS_CADUCIDAD[i];
    const boton = crearFicha(accion, prefijo + chip.id, chip.nombre, chip.id === activo);
    boton.prepend(crearIcono(ICONO_MARCA, 18));
    grupo.appendChild(boton);
  }
  return grupo;
}

function crearCampoFecha(id, caduca) {
  const etiqueta = crear("label", "buscador campo-fecha", "Otra fecha");
  const campo = crear("input", "campo");
  campo.type = "date";
  campo.id = id;
  campo.value = caduca || "";
  etiqueta.appendChild(campo);
  return etiqueta;
}

/* ---------- Pintado: Caduca antes ---------- */
function renderizarGastarPrimero() {
  const contenedor = porId("gastar-primero");
  const conFecha = porCaducidad();
  contenedor.replaceChildren();
  contenedor.hidden = conFecha.length === 0;
  if (contenedor.hidden) { return; }
  const tarjetas = crear("div");
  tarjetas.id = "gastar-tarjetas";
  tarjetas.hidden = !ui.gastarAbierto;
  pintarTarjetasGastar(tarjetas, conFecha);
  const titulo = crear("h3");
  titulo.appendChild(crearBarraGastar(porGastarPrimero().length));
  contenedor.append(titulo, tarjetas);
}

/* Una sola línea que despliega las tarjetas; el número son las urgentes */
function crearBarraGastar(urgentes) {
  const boton = crearBoton("barra-gastar", "alternarGastar");
  boton.dataset.foco = "alternarGastar";
  boton.setAttribute("aria-expanded", String(ui.gastarAbierto));
  boton.setAttribute("aria-controls", "gastar-tarjetas");
  boton.append(crearIcono(ICONOS_CADUCIDAD.gastar, 22), crear("span", "barra-gastar-texto", "Caduca antes"));
  if (urgentes) {
    boton.appendChild(crear("span", "barra-gastar-total", String(urgentes)));
    boton.setAttribute("aria-label", "Caduca antes. " + urgentes + (urgentes === 1 ? " urgente" : " urgentes"));
  }
  boton.appendChild(crearIcono(ICONO_DESPLEGAR, 22, "flecha"));
  return boton;
}

function pintarTarjetasGastar(contenedor, existencias) {
  const visibles = ui.verTodasGastar ? existencias.length : Math.min(existencias.length, MAXIMO_TARJETAS);
  for (let i = 0; i < visibles; i++) {
    contenedor.appendChild(crearTarjetaGastar(existencias[i]));
  }
  if (existencias.length > MAXIMO_TARJETAS) {
    const texto = ui.verTodasGastar ? "Ver menos" : "Ver todas";
    const boton = crearBoton("boton boton-borde boton-ancho", "alternarTodasGastar", undefined, texto);
    boton.dataset.foco = "alternarTodasGastar";
    boton.setAttribute("aria-expanded", String(ui.verTodasGastar));
    contenedor.appendChild(boton);
  }
}

function crearBotonTarjeta(accion, producto, texto) {
  const boton = crearBoton("boton boton-borde", accion, producto.id, texto);
  boton.setAttribute("aria-label", texto + ": " + producto.nombre);
  return boton;
}

const TEXTOS_DE_CADUCIDAD = { tirar: "Tirar", gastado: "Gastado", congelar: "Congelar" };

function crearBotonDeCaducidad(accion, producto, abierta) {
  if (accion !== "mas") { return crearBotonTarjeta(accion, producto, TEXTOS_DE_CADUCIDAD[accion]); }
  const mas = crearBotonTarjeta("alternarMas", producto, abierta ? "Menos" : "Más");
  mas.setAttribute("aria-expanded", String(abierta));
  return mas;
}

function crearTarjetaGastar(existencia) {
  const producto = productoPorId(existencia.productoId);
  const nivel = nivelDeExistencia(existencia);
  const tarjeta = crear("article", "tarjeta-gastar borde-" + nivel);
  const abierta = ui.tarjetaAbierta === producto.id;
  const acciones = crear("div", "tarjeta-acciones");
  const posibles = accionesDeCaducidad(producto, nivel);
  for (let i = 0; i < posibles.length; i++) {
    acciones.appendChild(crearBotonDeCaducidad(posibles[i], producto, abierta));
  }
  tarjeta.append(crear("strong", "nombre", producto.nombre), crearPlazo(existencia.caduca, existencia.estimada), acciones);
  if (abierta) { tarjeta.appendChild(crearAccionesExtra(producto, existencia)); }
  return tarjeta;
}

function crearAccionesExtra(producto, existencia) {
  const zona = crear("div");
  const acciones = crear("div", "tarjeta-acciones");
  const cambiar = crearBotonTarjeta("alternarFechaTarjeta", producto, "Cambiar fecha");
  cambiar.setAttribute("aria-expanded", String(ui.fechaAbierta));
  acciones.append(
    crearBotonTarjeta("aunEstaBien", producto, "Aún está bien"), cambiar,
    crearBotonTarjeta("yaNoEsta", producto, "Ya no está")
  );
  zona.appendChild(acciones);
  if (!ui.fechaAbierta) { return zona; }
  const activo = ui.otraFecha ? "otra" : chipDeFecha(existencia.caduca);
  zona.appendChild(crearChipsCaducidad("elegirCaducidad", producto.id + ":", activo));
  if (activo === "otra") {
    zona.append(
      crearCampoFecha("tarjeta-fecha", existencia.caduca),
      crearBotonTarjeta("ponerOtraFecha", producto, "Poner fecha")
    );
  }
  return zona;
}

/* ---------- Acciones de las tarjetas ---------- */
function alternarGastar() {
  ui.gastarAbierto = !ui.gastarAbierto;
  renderizar();
}

function alternarTodasGastar() {
  ui.verTodasGastar = !ui.verTodasGastar;
  renderizar();
}

function alternarMas(valor) {
  ui.tarjetaAbierta = ui.tarjetaAbierta === valor ? null : valor;
  ui.fechaAbierta = false;
  ui.otraFecha = false;
  renderizar();
}

function alternarFechaTarjeta() {
  ui.fechaAbierta = !ui.fechaAbierta;
  ui.otraFecha = false;
  renderizar();
}

/* Aplica un cambio sobre una existencia y cierra las opciones de la tarjeta: { copia, reposicion } */
function aplicarEnExistencia(valor, cambio) {
  const copia = iniciarCambio();
  const reposicion = cambio(existenciaDe(valor));
  ui.tarjetaAbierta = null;
  ui.fechaAbierta = false;
  ui.otraFecha = false;
  terminarCambio();
  return { copia: copia, reposicion: reposicion };
}

/* El aviso siempre ofrece Deshacer. Con "ofrecerApuntar", también apuntar lo que no esté ya en la lista */
function avisarDeExistencia(valor, hecho, titulo, lineas, ofrecerApuntar) {
  if (hecho.reposicion) { lineas.push(textoReposicion(hecho.reposicion)); }
  const extras = [];
  if (ofrecerApuntar && !pendienteDeProducto(valor)) {
    extras.push(crearBoton("boton boton-borde boton-ancho", "apuntarGastado", valor, "Apuntar en la lista"));
  }
  mostrarAviso(titulo, lineas, hecho.copia, extras);
}

function cambiarExistencia(valor, cambio, titulo, ofrecerApuntar) {
  const hecho = aplicarEnExistencia(valor, cambio);
  avisarDeExistencia(valor, hecho, titulo, [productoPorId(valor).nombre], ofrecerApuntar);
}

/*
 * A diferencia del botón "Se acabó", en lo que no se cuenta "Gastado" no apunta el producto:
 * gastar algo que iba a caducar no implica querer reponerlo, así que se ofrece en el aviso.
 */
function gastado(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  cambiarExistencia(valor, marcarAcabado, "Gastado", true);
}

/* "Tirados: Yogures (2)": con varias unidades se tiran todas */
function textoDeTirado(producto, existencia) {
  const cuantos = producto.cuenta && existencia.cantidad > 1 ? " (" + formatearNumero(existencia.cantidad) + ")" : "";
  return "Tirados: " + producto.nombre + cuantos;
}

/* No es un gasto ni apunta nada por su cuenta, salvo la reposición de siempre */
function tirar(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  const titulo = textoDeTirado(productoPorId(valor), existenciaDe(valor));
  avisarDeExistencia(valor, aplicarEnExistencia(valor, tirarExistencia), titulo, [], true);
}

function apuntarGastado(valor) {
  anadirVarios("Apuntado en la lista", [pedidoDe(productoPorId(valor))]);
}

/* La pantalla puede ser vieja: lo que ya no se puede congelar se deja como está */
function congelar(valor) {
  if (!existenciaDe(valor)) { renderizar(); return; }
  if (!sePuedeCongelar(existenciaDe(valor))) {
    renderizar();
    return;
  }
  cambiarExistencia(valor, congelarExistencia, "Guardado en el congelador");
}

function aunEstaBien(valor) {
  cambiarExistencia(valor, prorrogar, "Fecha ampliada");
}

function yaNoEsta(valor) {
  cambiarExistencia(valor, marcarAcabado, "Marcado como «Se acabó»");
}

function fijarFechaManual(valor, caduca) {
  function aplicar(existencia) {
    ponerCaducidad(existencia, caduca, false);
  }
  cambiarExistencia(valor, aplicar, "Fecha cambiada");
}

function elegirCaducidad(valor) {
  const partes = valor.split(":");
  if (partes[1] === "otra") {
    ui.otraFecha = true;
    renderizar();
    return;
  }
  fijarFechaManual(partes[0], fechaDeChip(partes[1]));
}

function ponerOtraFecha(valor) {
  const escrita = porId("tarjeta-fecha").value;
  if (escrita) { fijarFechaManual(valor, escrita); }
}

/* ---------- Caducidad dentro de la ficha (borrador hasta Guardar) ---------- */
function pintarCaducidadHoja() {
  const borrador = ui.hoja;
  porId("hoja-zona-caducidad").hidden = !borrador.enCasa || !porId("hoja-seguir").checked;
  const activo = borrador.otraFecha ? "otra" : chipDeFecha(borrador.caduca);
  pintarTextoCaducidadHoja();
  porId("hoja-chips").replaceChildren(crearChipsCaducidad("elegirCaducidadHoja", "", activo));
  if (activo === "otra") { porId("hoja-chips").appendChild(crearCampoFecha("hoja-fecha", borrador.caduca)); }
  pintarUbicacionesHoja();
}

/* A lo caducado no se le ofrece el congelador, salvo que ya esté en él */
function ubicacionesDeHoja() {
  const borrador = ui.hoja;
  const caducado = borrador.enCasa && Boolean(borrador.caduca) && diasHasta(borrador.caduca) < 0;
  const posibles = [];
  for (let i = 0; i < UBICACIONES.length; i++) {
    const id = UBICACIONES[i].id;
    if (!caducado || id !== "congelador" || borrador.ubicacionInicial === id) { posibles.push(UBICACIONES[i]); }
  }
  return posibles;
}

/* Se conserva lo elegido mientras siga siendo posible */
function pintarUbicacionesHoja() {
  const selector = porId("hoja-ubicacion");
  const posibles = ubicacionesDeHoja();
  const elegida = posicionPor(posibles, "id", selector.value) >= 0 ? selector.value : ui.hoja.ubicacionInicial;
  crearOpciones(selector, posibles, elegida);
}

function pintarTextoCaducidadHoja() {
  const borrador = ui.hoja;
  porId("hoja-caducidad-texto").textContent = borrador.caduca ? textoCaducidad(borrador.caduca, borrador.estimada) : "Sin fecha";
}

function ponerCaducidadBorrador(caduca) {
  ui.hoja.caduca = caduca;
  ui.hoja.estimada = false;
  ui.hoja.caducidadCambiada = true;
}

function elegirCaducidadHoja(chip) {
  ui.hoja.otraFecha = chip === "otra";
  if (!ui.hoja.otraFecha) { ponerCaducidadBorrador(fechaDeChip(chip)); }
  pintarCaducidadHoja();
  porId("hoja-chips").querySelector('[data-valor="' + chip + '"]').focus();
}

/* No repinta el campo para no interrumpir mientras se escribe la fecha */
function alCambiarFechaHoja(evento) {
  if (evento.target.id !== "hoja-fecha" || !evento.target.value) { return; }
  ui.hoja.otraFecha = true;
  ponerCaducidadBorrador(evento.target.value);
  pintarTextoCaducidadHoja();
  pintarUbicacionesHoja();
}

// ---------- app/js/interprete.js ----------
/* Intérprete de demostración (sin DOM) */

/* ---------- Diccionario de demostración ---------- */
function patronPalabras(clave) {
  return new RegExp("(^|\\s)" + clave.split(" ").join("(?:s|es)?\\s+") + "(?:s|es)?(?=\\s|$)");
}

/* Lo que va detrás de una preposición solo acompaña: las galletas "de chocolate" siguen siendo galletas */
const PATRON_COMPLEMENTO = /(^|\s)(de|del|con|sin|para|sabor|al|a la)(\s|$)/;

function nombraLoPrincipal(normal, clave) {
  /* Descarte rápido: se llama para cada producto de un catálogo entero */
  if (!normal.includes(clave.split(" ")[0])) { return false; }
  const coincidencia = patronPalabras(clave).exec(normal);
  return coincidencia !== null && !PATRON_COMPLEMENTO.test(normal.slice(0, coincidencia.index));
}

/* Gana la coincidencia más larga del diccionario */
function buscarEnDiccionario(nombre) {
  const normal = normalizar(nombre);
  let mejor = PRODUCTO_DESCONOCIDO;
  let mejorLongitud = 0;
  for (let i = 0; i < DICCIONARIO.length; i++) {
    const claves = DICCIONARIO[i][2].split(",");
    for (let j = 0; j < claves.length; j++) {
      if (claves[j].length > mejorLongitud && nombraLoPrincipal(normal, claves[j])) {
        mejor = { seccion: DICCIONARIO[i][0], unidades: DICCIONARIO[i][1].split(" ") };
        mejorLongitud = claves[j].length;
      }
    }
  }
  return mejor;
}

/* ---------- Intérprete de demostración ---------- */
/* Divide por comas y por " y ", respetando las expresiones que llevan "y" */
function dividirFrase(texto) {
  const normal = normalizar(texto);
  const protegidos = Array.from(normal.matchAll(PATRON_CON_Y));
  const separadores = Array.from(normal.matchAll(PATRON_SEPARADOR));
  const trozos = [];
  let desde = 0;
  for (let i = 0; i < separadores.length; i++) {
    if (!estaProtegido(protegidos, separadores[i].index)) {
      trozos.push(texto.slice(desde, separadores[i].index));
      desde = separadores[i].index + separadores[i][0].length;
    }
  }
  trozos.push(texto.slice(desde));
  return trozos;
}

function estaProtegido(coincidencias, posicion) {
  for (let i = 0; i < coincidencias.length; i++) {
    const inicio = coincidencias[i].index;
    if (posicion >= inicio && posicion < inicio + coincidencias[i][0].length) { return true; }
  }
  return false;
}

/* Busca el patrón sin tildes y lo elimina del texto original; devuelve la coincidencia */
function extraer(fragmento, patron) {
  const coincidencia = patron.exec(normalizar(fragmento.texto));
  if (coincidencia) {
    const fin = coincidencia.index + coincidencia[0].length;
    fragmento.texto = (fragmento.texto.slice(0, coincidencia.index) + fragmento.texto.slice(fin)).trim();
  }
  return coincidencia;
}

function extraerPrioridad(fragmento) {
  if (extraer(fragmento, PATRON_URGENTE)) { return "urgente"; }
  return extraer(fragmento, PATRON_ESPERA) ? "espera" : null;
}

function extraerTienda(fragmento) {
  const coincidencia = PATRON_TIENDA.exec(normalizar(fragmento.texto));
  if (!coincidencia) { return { nombre: null, alFinal: false }; }
  const alFinal = coincidencia.index + coincidencia[0].length === fragmento.texto.length;
  extraer(fragmento, PATRON_TIENDA);
  return { nombre: nombreTienda(coincidencia[1] || coincidencia[2]), alFinal: alFinal };
}

function nombreTienda(normal) {
  for (let i = 0; i < TIENDAS.length; i++) {
    if (normalizar(TIENDAS[i]) === normal) { return TIENDAS[i]; }
  }
  return null;
}

/* Devuelve la cantidad y la unidad dichas; null cuando no se dicen */
function extraerMedida(fragmento) {
  const numero = extraer(fragmento, PATRON_CANTIDAD) || extraer(fragmento, PATRON_CANTIDAD_FINAL);
  let cantidad = numero ? NUMEROS[numero[1]] || parseFloat(numero[1].replace(",", ".")) : null;
  let unidad = null;
  const palabra = PATRON_UNIDAD.exec(normalizar(fragmento.texto));
  if (palabra && Object.hasOwn(PALABRAS_UNIDAD, palabra[1])) {
    extraer(fragmento, PATRON_UNIDAD);
    unidad = PALABRAS_UNIDAD[palabra[1]];
    if (palabra[2]) { cantidad = (cantidad || 1) + 0.5; }
  }
  if (unidad === "g") {
    unidad = "kg";
    cantidad = cantidad / 1000;
  }
  return { cantidad: cantidad, unidad: unidad };
}

function interpretarTrozo(trozo, quitando) {
  const fragmento = { texto: trozo.replace(/[!¡?¿:]|\.(?!\d)/g, "").trim() };
  const prioridad = extraerPrioridad(fragmento);
  if (extraer(fragmento, PATRON_QUITAR)) {
    quitando = true;
  } else if (extraer(fragmento, PATRON_ANADIR)) {
    quitando = false;
  }
  const tienda = extraerTienda(fragmento);
  extraer(fragmento, PATRON_ARTICULO);
  const medida = extraerMedida(fragmento);
  extraer(fragmento, PATRON_ARTICULO);
  return {
    quitando: quitando,
    nombre: fragmento.texto.charAt(0).toUpperCase() + fragmento.texto.slice(1),
    cantidad: medida.cantidad,
    unidad: medida.unidad,
    tienda: tienda.nombre,
    tiendaAlFinal: tienda.alFinal,
    prioridad: prioridad
  };
}

function interpretarFrase(frase) {
  const trozos = dividirFrase(frase.normalize("NFC"));
  const ordenes = [];
  let quitando = false;
  for (let i = 0; i < trozos.length; i++) {
    const orden = interpretarTrozo(trozos[i], quitando);
    quitando = orden.quitando;
    /* Un "es urgente" suelto se refiere al producto anterior */
    if (!orden.nombre && orden.prioridad && ordenes.length > 0) {
      ordenes[ordenes.length - 1].prioridad = orden.prioridad;
    }
    ordenes.push(orden);
  }
  aplicarTiendaComun(ordenes);
  return ordenes;
}

/* Una única tienda dicha al final vale para toda la frase */
function aplicarTiendaComun(ordenes) {
  const ultima = ordenes[ordenes.length - 1];
  if (!ultima.tiendaAlFinal) { return; }
  for (let i = 0; i < ordenes.length - 1; i++) {
    if (ordenes[i].tienda) { return; }
  }
  for (let i = 0; i < ordenes.length - 1; i++) {
    ordenes[i].tienda = ultima.tienda;
  }
}

function elegirUnidad(orden, permitidas) {
  if (orden.unidad) {
    return permitidas.includes(orden.unidad) ? orden.unidad : permitidas[0];
  }
  /* "4 tomates" son unidades, aunque por defecto vayan al peso */
  const contados = permitidas[0] === "kg" && Number.isInteger(orden.cantidad) && permitidas.includes("ud");
  return contados ? "ud" : permitidas[0];
}

// ---------- app/js/correccion.js ----------
/* Errores de dictado: "lece" es "leche" (sin DOM; lo comparte el servidor) */

const MINIMO_LETRAS_A_CORREGIR = 4;
/* Con menos letras, dos cambiadas de sitio suelen formar otra palabra */
const MINIMO_LETRAS_INTERCAMBIO = 5;
/* Letras que se confunden al dictar. Nunca vocales entre sí: "pimiento" no es "pimienta" */
const LETRAS_CONFUNDIDAS = ["bv", "sz", "sc", "cz", "gj", "iy", "ck", "mn"];
/* Palabras que existen y se parecen a otras: no se tocan */
const PALABRAS_VALIDAS = (
  "pera,pero,perro,pata,pato,pavo,pasa,flan,plan,cola,col,coco,sal,salsa,sala,mora,lima,lomo,pimiento,pimienta,pina,pino," +
  "higo,mango,kiwi,cacao,caldo,callo,cana,canela,cava,casa,cebada,cereza,ciruela,gamba,judia,laurel,miel,mijo,nuez,rape," +
  "raya,sepia,soja,tofu,trigo,vela,tela,pila,pinza,cubo,brote,bote,bota,gota,rosa,masa,mesa,papa,pipa,menta,manta,carne," +
  "carbon,cerdo,coca,copa,sopa,ropa,tarta,torta,pasto,pasta,peso,beso,vaso,baso,bollo,pollo,rollo,polo,palo,pelo,poco," +
  "para,como,sabor,light,integral,entera,natural,fresco,fresca,casero,casera,grande,pequeno"
).split(",");
/* Cómo se escriben las del diccionario, que van sin tildes */
const GRAFIAS = {
  platano: "plátano", limon: "limón", melon: "melón", sandia: "sandía", jamon: "jamón", cafe: "café", azucar: "azúcar",
  macarron: "macarrón", atun: "atún", turron: "turrón", lejia: "lejía", champu: "champú", panal: "pañal",
  rimel: "rímel", higienico: "higiénico"
};

/* La palabra tal cual y sin la terminación de plural, cada una con lo que se le ha quitado */
function formasDe(palabra) {
  const formas = [{ raiz: palabra, final: "" }];
  if (palabra.endsWith("s")) { formas.push({ raiz: palabra.slice(0, -1), final: "s" }); }
  if (palabra.endsWith("es")) { formas.push({ raiz: palabra.slice(0, -2), final: "es" }); }
  return formas;
}

function anadirPalabras(conjunto, texto) {
  const palabras = normalizar(texto).split(/[\s,]+/);
  for (let i = 0; i < palabras.length; i++) {
    conjunto.add(palabras[i]);
  }
}

function palabrasDelDiccionario() {
  const palabras = new Set();
  for (let i = 0; i < DICCIONARIO.length; i++) {
    anadirPalabras(palabras, DICCIONARIO[i][2]);
  }
  return palabras;
}

/* Las del diccionario y las de los productos del catálogo */
function palabrasDelVocabulario() {
  const palabras = palabrasDelDiccionario();
  for (let i = 0; i < datos.productos.length; i++) {
    if (!datos.productos[i].retirado) { anadirPalabras(palabras, datos.productos[i].nombre); }
  }
  return palabras;
}

function esPalabraConocida(palabra, vocabulario) {
  const formas = formasDe(palabra);
  for (let i = 0; i < formas.length; i++) {
    if (vocabulario.has(formas[i].raiz) || PALABRAS_VALIDAS.includes(formas[i].raiz)) { return true; }
  }
  return false;
}

function esCorregible(palabra, vocabulario) {
  return palabra.length >= MINIMO_LETRAS_A_CORREGIR && !esPalabraConocida(palabra, vocabulario);
}

function primeraDiferencia(primera, segunda) {
  let i = 0;
  while (i < primera.length && primera[i] === segunda[i]) { i++; }
  return i;
}

/* A la corta le falta una letra de la larga, que no es la última (las finales marcan género y número) */
function faltaUnaLetra(corta, larga) {
  const i = primeraDiferencia(corta, larga);
  return i < corta.length && corta.slice(i) === larga.slice(i + 1);
}

/* Se ha escrito doble una letra que va sola */
function sobraUnaLetraDoble(oida, buena) {
  if (!faltaUnaLetra(buena, oida)) { return false; }
  const i = primeraDiferencia(buena, oida);
  return oida[i] === oida[i - 1] || oida[i] === oida[i + 1];
}

function seConfunden(primera, segunda) {
  return LETRAS_CONFUNDIDAS.includes(primera + segunda) || LETRAS_CONFUNDIDAS.includes(segunda + primera);
}

/* Una letra cambiada por otra que suena igual, o dos seguidas en orden contrario */
function cambioHabitual(oida, buena) {
  const i = primeraDiferencia(oida, buena);
  if (oida.slice(i + 1) === buena.slice(i + 1)) { return seConfunden(oida[i], buena[i]); }
  return oida.length >= MINIMO_LETRAS_INTERCAMBIO && i + 2 < oida.length && oida[i] === buena[i + 1] &&
    oida[i + 1] === buena[i] && oida.slice(i + 2) === buena.slice(i + 2);
}

function esErrorDeDictado(oida, buena) {
  if (buena.length < MINIMO_LETRAS_A_CORREGIR || oida === buena) { return false; }
  if (oida.replace("y", "ll") === buena) { return true; }
  if (buena.length === oida.length + 1) { return faltaUnaLetra(oida, buena); }
  if (oida.length === buena.length + 1) { return sobraUnaLetraDoble(oida, buena); }
  return oida.length === buena.length && cambioHabitual(oida, buena);
}

/* La palabra corregida solo si hay un único candidato; si no, null */
function palabraCorregida(palabra, vocabulario) {
  const formas = formasDe(palabra);
  const buenas = Array.from(vocabulario);
  const candidatas = new Set();
  for (let i = 0; i < formas.length; i++) {
    for (let j = 0; j < buenas.length; j++) {
      if (esErrorDeDictado(formas[i].raiz, buenas[j])) {
        candidatas.add((GRAFIAS[buenas[j]] || buenas[j]) + formas[i].final);
      }
    }
  }
  return candidatas.size === 1 ? Array.from(candidatas)[0] : null;
}

function conMismaInicial(original, corregida) {
  const mayuscula = original.charAt(0) !== original.charAt(0).toLowerCase();
  return mayuscula ? corregida.charAt(0).toUpperCase() + corregida.slice(1) : corregida;
}

/* Un nombre que ya es de un producto (o uno de sus alias) se respeta */
function corregirNombre(nombre) {
  if (productoPorNombre(nombre)) { return nombre; }
  const vocabulario = palabrasDelVocabulario();
  const palabras = nombre.split(" ");
  for (let i = 0; i < palabras.length; i++) {
    const normal = normalizar(palabras[i]);
    if (!esCorregible(normal, vocabulario)) { continue; }
    const corregida = palabraCorregida(normal, vocabulario);
    if (corregida) { palabras[i] = conMismaInicial(palabras[i], corregida); }
  }
  return palabras.join(" ");
}

/* True si alguna palabra no está en el diccionario: probablemente se apuntó mal */
function tienePalabraDesconocida(nombre) {
  const vocabulario = palabrasDelDiccionario();
  const palabras = normalizar(nombre).split(" ");
  for (let i = 0; i < palabras.length; i++) {
    if (esCorregible(palabras[i], vocabulario)) { return true; }
  }
  return false;
}

// ---------- app/js/pedidos.js ----------
/* Líneas de la lista: cómo se piden y se suman (sin DOM; lo comparte el servidor) */

/* Lo que pide una orden del intérprete, con la unidad y el supermercado ya decididos */
function pedidoDeOrden(orden, tiendaForzada) {
  const nombre = corregirNombre(orden.nombre);
  const unidad = elegirUnidad(orden, unidadesPermitidas(nombre));
  const producto = obtenerProducto(nombre, unidad);
  return {
    productoId: producto.id, cantidad: orden.cantidad || 1, unidad: unidad,
    tienda: elegirTienda(producto, orden.tienda, tiendaForzada), prioridad: orden.prioridad
  };
}

function lineaPendiente(pendiente) {
  const urgente = pendiente.prioridad === "urgente" ? " · Urgente" : "";
  return productoPorId(pendiente.productoId).nombre + ": " + textoCantidad(pendiente) + " · " + pendiente.tienda + urgente;
}

function pendienteDeProducto(productoId) {
  return datos.pendientes[posicionPor(datos.pendientes, "productoId", productoId)];
}

/* El id sale del contenido: dos móviles que piden lo mismo suman en la misma línea */
function idPendiente(pedido) {
  return "pend:" + pedido.productoId + ":" + pedido.unidad + ":" + pedido.tienda;
}

/* Línea con el mismo producto, unidad y supermercado, aunque ya esté en el carro */
function buscarSumable(pedido) {
  return buscarPorId(datos.pendientes, idPendiente(pedido)) || null;
}

function ordenPrioridad(id) {
  return posicionPor(PRIORIDADES, "id", id);
}

/* Una línea a la que se le suma algo deja de ser la que se apuntó sola */
function sumarAPendiente(pendiente, pedido) {
  pendiente.cantidad = redondear(pendiente.cantidad + pedido.cantidad);
  if (pedido.prioridad && ordenPrioridad(pedido.prioridad) < ordenPrioridad(pendiente.prioridad)) {
    pendiente.prioridad = pedido.prioridad;
  }
  delete pendiente.origen;
}

function anadirPendiente(pedido) {
  recuperarSiRetirado(productoPorId(pedido.productoId));
  const existente = buscarSumable(pedido);
  if (existente) {
    sumarAPendiente(existente, pedido);
    return existente;
  }
  const pendiente = {
    id: idPendiente(pedido), productoId: pedido.productoId, cantidad: pedido.cantidad, unidad: pedido.unidad, tienda: pedido.tienda,
    prioridad: pedido.prioridad || "normal", autor: ui.usuario, enCarro: false
  };
  datos.pendientes.push(pendiente);
  return pendiente;
}

/* Datos para pedir un producto como se suele pedir */
function pedidoDe(producto) {
  const habitual = pedidoHabitual(producto);
  return { productoId: producto.id, cantidad: habitual.cantidad, unidad: habitual.unidad, tienda: elegirTienda(producto, null) };
}

// ---------- app/js/cambios.js ----------
/* Cambios entre dos estados de los datos: comparar, invertir y aplicar (sin DOM) */

/* Cada tipo de entidad vive en una lista de datos y se identifica por un campo */
const TIPOS_ENTIDAD = [
  { tipo: "producto", lista: "productos", clave: "id" },
  { tipo: "existencia", lista: "existencias", clave: "productoId" },
  { tipo: "pendiente", lista: "pendientes", clave: "id" },
  { tipo: "compra", lista: "compras", clave: "id" },
  { tipo: "salida", lista: "salidas", clave: "id" },
  { tipo: "plantilla", lista: "plantillas", clave: "id" },
  { tipo: "tienda", lista: "tiendas", clave: "nombre" },
  { tipo: "precio", lista: "precios", clave: "id" },
  { tipo: "oferta", lista: "ofertas", clave: "id" },
  { tipo: "ajuste", lista: "corregidos", clave: "id" },
  { tipo: "interes", lista: "intereses", clave: "id" },
  /* Las recetas que escribe la familia (ver recetas-propias.js) */
  { tipo: "receta", lista: "recetasPropias", clave: "id" },
  /* En el servidor son ajustes con ese mismo id (los traduce protocolo.js) */
  { tipo: "tarjetas", lista: "tarjetas", clave: "id" },
  { tipo: "presupuesto", lista: "presupuesto", clave: "id" },
  { tipo: "recetas:favoritas", lista: "recetasFavoritas", clave: "id" },
  /* El menú de la semana: un plato por hueco, y lo de cada semana y las preferencias */
  { tipo: "plato", lista: "platos", clave: "id" },
  { tipo: "ajusteReceta", lista: "ajustesRecetas", clave: "id" }
];
/* Los contadores viajan como sumas para que dos cambios a la vez no se pisen */
const CAMPOS_CONTADOR = { existencia: "cantidad", pendiente: "cantidad" };
/* Un null en estos campos significa que el campo desaparece; en los demás, null es un valor */
const CAMPOS_OPCIONALES = ["salidaId", "autorPrevio", "origen", "tirado"];
/* Marcas de la pantalla que no forman parte de ningún cambio */
const CAMPOS_LOCALES = ["sinEnviar"];

function definicionDeTipo(tipo) {
  return TIPOS_ENTIDAD[posicionPor(TIPOS_ENTIDAD, "tipo", tipo)];
}

function mismoValor(primero, segundo) {
  return JSON.stringify(primero) === JSON.stringify(segundo);
}

function copiaDeValor(valor) {
  return valor === undefined ? null : structuredClone(valor);
}

function camposDe(entidad, clave) {
  const campos = {};
  const nombres = Object.keys(entidad);
  for (let i = 0; i < nombres.length; i++) {
    if (nombres[i] !== clave && !CAMPOS_LOCALES.includes(nombres[i])) { campos[nombres[i]] = copiaDeValor(entidad[nombres[i]]); }
  }
  return campos;
}

function operacionSumar(tipo, id, campo, delta) {
  return { op: "sumar", tipo: tipo, id: id, campo: campo, delta: redondear(delta) };
}

/*
 * Crear una entidad son una suma (si tiene contador) y un "poner" con el resto.
 * La posición solo sirve en este dispositivo para devolverla a su sitio.
 */
function operacionesDeAlta(definicion, entidad, posicion) {
  const tipo = definicion.tipo;
  const id = entidad[definicion.clave];
  const campos = camposDe(entidad, definicion.clave);
  const contador = CAMPOS_CONTADOR[tipo];
  const operaciones = [];
  if (contador && typeof campos[contador] === "number") {
    operaciones.push(operacionSumar(tipo, id, contador, campos[contador]));
    delete campos[contador];
  }
  operaciones.push({ op: "poner", tipo: tipo, id: id, campos: campos });
  operaciones[0].posicion = posicion;
  return operaciones;
}

function operacionesDeModificacion(definicion, antes, despues) {
  const tipo = definicion.tipo;
  const id = despues[definicion.clave];
  const nombres = Object.keys(Object.assign(camposDe(antes, definicion.clave), camposDe(despues, definicion.clave)));
  const operaciones = [];
  const campos = {};
  for (let i = 0; i < nombres.length; i++) {
    const nombre = nombres[i];
    if (mismoValor(antes[nombre], despues[nombre])) { continue; }
    if (nombre === CAMPOS_CONTADOR[tipo] && typeof antes[nombre] === "number" && typeof despues[nombre] === "number") {
      operaciones.push(operacionSumar(tipo, id, nombre, despues[nombre] - antes[nombre]));
    } else {
      campos[nombre] = copiaDeValor(despues[nombre]);
    }
  }
  if (Object.keys(campos).length > 0) { operaciones.push({ op: "poner", tipo: tipo, id: id, campos: campos }); }
  return operaciones;
}

function indicePorClave(lista, clave) {
  const indice = new Map();
  for (let i = 0; i < lista.length; i++) {
    indice.set(lista[i][clave], lista[i]);
  }
  return indice;
}

/* Primero los borrados y luego las altas y modificaciones, en el orden de la lista nueva */
function compararListas(definicion, antes, despues, operaciones) {
  const anteriores = indicePorClave(antes, definicion.clave);
  const actuales = indicePorClave(despues, definicion.clave);
  for (let i = 0; i < antes.length; i++) {
    const id = antes[i][definicion.clave];
    if (!actuales.has(id)) { operaciones.push({ op: "borrar", tipo: definicion.tipo, id: id }); }
  }
  for (let i = 0; i < despues.length; i++) {
    const anterior = anteriores.get(despues[i][definicion.clave]);
    const nuevas = anterior ? operacionesDeModificacion(definicion, anterior, despues[i]) :
      operacionesDeAlta(definicion, despues[i], i);
    operaciones.push(...nuevas);
  }
}

/* Operaciones que convierten "antes" en "despues" */
function comparar(antes, despues) {
  const operaciones = [];
  for (let i = 0; i < TIPOS_ENTIDAD.length; i++) {
    const lista = TIPOS_ENTIDAD[i].lista;
    compararListas(TIPOS_ENTIDAD[i], antes[lista], despues[lista], operaciones);
  }
  return operaciones;
}

function inversaDeModificacion(operacion, anterior) {
  if (operacion.op === "sumar") {
    return operacionSumar(operacion.tipo, operacion.id, operacion.campo, -operacion.delta);
  }
  const campos = {};
  const nombres = Object.keys(operacion.campos);
  for (let i = 0; i < nombres.length; i++) {
    campos[nombres[i]] = copiaDeValor(anterior[nombres[i]]);
  }
  return { op: "poner", tipo: operacion.tipo, id: operacion.id, campos: campos };
}

/*
 * Operaciones que deshacen otras, sabiendo cómo estaban los datos "antes" de ellas.
 * Primero se quita lo creado para que lo recuperado vuelva a su posición exacta.
 */
function invertir(operaciones, antes) {
  const quitarCreado = [];
  const recuperar = [];
  const creados = new Set();
  for (let i = 0; i < operaciones.length; i++) {
    const operacion = operaciones[i];
    const definicion = definicionDeTipo(operacion.tipo);
    const posicion = posicionPor(antes[definicion.lista], definicion.clave, operacion.id);
    const anterior = antes[definicion.lista][posicion];
    if (!anterior) {
      const marca = operacion.tipo + " " + operacion.id;
      if (!creados.has(marca)) { quitarCreado.push({ op: "borrar", tipo: operacion.tipo, id: operacion.id }); }
      creados.add(marca);
    } else if (operacion.op === "borrar") {
      recuperar.push(...operacionesDeAlta(definicion, anterior, posicion));
    } else {
      recuperar.push(inversaDeModificacion(operacion, anterior));
    }
  }
  return quitarCreado.concat(recuperar);
}

function ponerCampos(entidad, campos) {
  const nombres = Object.keys(campos);
  for (let i = 0; i < nombres.length; i++) {
    if (campos[nombres[i]] === null && CAMPOS_OPCIONALES.includes(nombres[i])) {
      delete entidad[nombres[i]];
    } else {
      entidad[nombres[i]] = copiaDeValor(campos[nombres[i]]);
    }
  }
}

/* Devuelve la entidad a la que afecta la operación y la crea si no existe */
function entidadParaOperacion(lista, clave, operacion) {
  const posicion = posicionPor(lista, clave, operacion.id);
  if (posicion >= 0) { return lista[posicion]; }
  const nueva = {};
  nueva[clave] = operacion.id;
  const destino = operacion.posicion === undefined ? lista.length : operacion.posicion;
  lista.splice(destino, 0, nueva);
  return nueva;
}

function aplicarOperacion(estado, operacion) {
  const definicion = definicionDeTipo(operacion.tipo);
  if (!definicion) { return; }
  const lista = estado[definicion.lista];
  if (operacion.op === "borrar") {
    const posicion = posicionPor(lista, definicion.clave, operacion.id);
    if (posicion >= 0) { lista.splice(posicion, 1); }
    return;
  }
  const entidad = entidadParaOperacion(lista, definicion.clave, operacion);
  if (operacion.op === "sumar") {
    entidad[operacion.campo] = redondear((entidad[operacion.campo] || 0) + operacion.delta);
  } else if (operacion.op === "poner") {
    ponerCampos(entidad, operacion.campos);
  }
}

function aplicar(estado, operaciones) {
  for (let i = 0; i < operaciones.length; i++) {
    aplicarOperacion(estado, operaciones[i]);
  }
}

function entidadEn(estado, definicion, id) {
  const lista = estado[definicion.lista];
  const posicion = posicionPor(lista, definicion.clave, id);
  return posicion >= 0 ? copiaDeValor(lista[posicion]) : null;
}

/* Las entidades a las que afectan unas operaciones, una vez cada una, con su estado antes y después (o null) */
function entidadesTocadas(operaciones, antes, despues) {
  const vistas = new Set();
  const tocadas = [];
  for (let i = 0; i < operaciones.length; i++) {
    const operacion = operaciones[i];
    const marca = operacion.tipo + " " + operacion.id;
    if (vistas.has(marca)) { continue; }
    vistas.add(marca);
    const definicion = definicionDeTipo(operacion.tipo);
    tocadas.push({
      tipo: operacion.tipo, id: operacion.id,
      antes: entidadEn(antes, definicion, operacion.id), despues: entidadEn(despues, definicion, operacion.id)
    });
  }
  return tocadas;
}

// ---------- app/js/almacen.js ----------
/* Guardado en el móvil (localStorage), migración y validación de lo guardado (sin DOM) */

const CLAVE_DATOS = "listaCompra.datos";
/* Copia de lo que no se pudo leer, para no perderlo sin remedio */
const CLAVE_RESPALDO = "listaCompra.ilegible";

/* El almacenamiento puede faltar, estar bloqueado o lleno: nunca debe romper la app */
function leerGuardado(clave) {
  try {
    return localStorage.getItem(clave);
  } catch (error) {
    return null;
  }
}

/* Devuelve true si se ha podido escribir */
function escribirGuardado(clave, texto) {
  try {
    localStorage.setItem(clave, texto);
    return true;
  } catch (error) {
    return false;
  }
}

/* ---------- Cuando el móvil se queda sin sitio ---------- */
const AVISO_SIN_SITIO = "No queda sitio en este móvil: lo último no se ha guardado. Quita alguna foto.";
const AVISO_FOTO_NO_CABE = "No queda sitio: la foto nueva no se ha guardado. Las que había siguen igual.";
const AVISO_CAMBIOS_SIN_GUARDAR =
  "No queda sitio: hay cambios sin enviar que se perderían al cerrar la app. Conéctate para enviarlos.";
/* Hueco apartado para los cambios sin enviar: las fotos nuevas no pueden ocuparlo */
const CLAVE_RESERVA = "listaCompra.reserva";
const TEXTO_DE_RESERVA = " ".repeat(100 * 1024);

/* Con null se quita */
function mostrarAvisoDeEspacio(texto) {
  const aviso = porId("sin-sitio");
  aviso.hidden = texto === null;
  ponerTexto(aviso, texto || "");
}

function estaIgualEn(lista, elemento) {
  for (let i = 0; i < lista.length; i++) {
    if (mismoValor(lista[i], elemento)) { return true; }
  }
  return false;
}

/* Si cada cosa de la copia sigue igual en los datos de ahora, borrarla no pierde nada */
function copiaYaEstaEnLosDatos(copia, actuales) {
  const nombres = Object.keys(copia);
  for (let i = 0; i < nombres.length; i++) {
    const lista = copia[nombres[i]];
    if (!Array.isArray(lista)) { continue; }
    for (let j = 0; j < lista.length; j++) {
      if (!estaIgualEn(actuales[nombres[i]] || [], lista[j])) { return false; }
    }
  }
  return true;
}

/* La copia de antes de unirse no se borra si es la única de algo */
function liberarCopiaRedundante() {
  const copia = leerObjetoGuardado(CLAVE_ANTES_DE_UNIRSE);
  const guardados = leerObjetoGuardado(CLAVE_DATOS);
  /* Tiene que estar en lo que hay en memoria y también en lo ya escrito */
  const sobra = copia && guardados && copiaYaEstaEnLosDatos(copia, datos) && copiaYaEstaEnLosDatos(copia, guardados);
  if (sobra) { borrarGuardado(CLAVE_ANTES_DE_UNIRSE); }
}

/* Si no cabe, se suelta primero lo que no se echa de menos */
function escribirHaciendoSitio(clave, texto) {
  if (escribirGuardado(clave, texto)) { return true; }
  /* Las ofertas de las webs se vuelven a pedir */
  borrarGuardado(CLAVE_EXTERNO);
  if (escribirGuardado(clave, texto)) { return true; }
  liberarCopiaRedundante();
  return escribirGuardado(clave, texto);
}

/* Si falta, la vuelve a apartar. Devuelve false si no cabe */
function asegurarReserva() {
  return leerGuardado(CLAVE_RESERVA) !== null || escribirGuardado(CLAVE_RESERVA, TEXTO_DE_RESERVA);
}

/* Los cambios sin enviar son los únicos que pueden gastar el hueco apartado */
function escribirConPrioridad(clave, texto) {
  if (escribirHaciendoSitio(clave, texto)) { return true; }
  borrarGuardado(CLAVE_RESERVA);
  if (escribirGuardado(clave, texto)) { return true; }
  mostrarAvisoDeEspacio(AVISO_CAMBIOS_SIN_GUARDAR);
  return false;
}

/* La foto de cada producto en un texto guardado antes, por su id */
function fotosDeTextoGuardado(texto) {
  const fotos = new Map();
  try {
    const productos = JSON.parse(texto).productos;
    for (let i = 0; i < productos.length; i++) {
      fotos.set(productos[i].id, productos[i].imagen);
    }
  } catch (error) {
    /* Sin nada guardado que se entienda, todas las fotos son nuevas */
  }
  return fotos;
}

/* Devuelve [{ posicion, anterior }] de las fotos puestas o cambiadas desde ese texto */
function fotosNuevasDesde(texto) {
  const guardadas = fotosDeTextoGuardado(texto);
  const nuevas = [];
  for (let i = 0; i < datos.productos.length; i++) {
    const producto = datos.productos[i];
    const anterior = guardadas.get(producto.id) || null;
    if (producto.imagen && producto.imagen !== anterior) { nuevas.push({ posicion: i, anterior: anterior }); }
  }
  return nuevas;
}

/* Los datos de ahora, pero con las fotos nuevas como estaban */
function productosSinFotosNuevas(nuevas) {
  const productos = datos.productos.slice();
  for (let i = 0; i < nuevas.length; i++) {
    const posicion = nuevas[i].posicion;
    productos[posicion] = Object.assign({}, productos[posicion], { imagen: nuevas[i].anterior });
  }
  return productos;
}

/*
 * Si no cabe, o una foto nueva dejaría sin hueco a los cambios sin enviar, se rechazan las fotos nuevas.
 * Lo ya guardado nunca se recorta: si ni así cabe, no se sobrescribe
 */
function guardarDatos() {
  const anterior = leerGuardado(CLAVE_DATOS);
  const entero = escribirHaciendoSitio(CLAVE_DATOS, JSON.stringify(datos));
  if (entero && asegurarReserva()) {
    mostrarAvisoDeEspacio(null);
    return true;
  }
  const nuevas = fotosNuevasDesde(anterior);
  if (nuevas.length > 0) {
    const productos = productosSinFotosNuevas(nuevas);
    const sinNuevas = Object.assign({}, datos, { productos: productos });
    if (escribirHaciendoSitio(CLAVE_DATOS, JSON.stringify(sinNuevas))) {
      datos.productos = productos;
      /* Rechazarlas no es un cambio de la familia */
      fijarBase();
      asegurarReserva();
      mostrarAvisoDeEspacio(AVISO_FOTO_NO_CABE);
      return true;
    }
  }
  mostrarAvisoDeEspacio(entero ? null : AVISO_SIN_SITIO);
  return entero;
}

function borrarGuardado(clave) {
  try {
    localStorage.removeItem(clave);
  } catch (error) {
    /* Sin almacenamiento no hay nada que borrar */
  }
}

/* ---------- Migración ---------- */
/* La versión 1 numeraba con un único contador, así que el texto sigue sin repetirse */
function idTexto(id) {
  return "v1-" + id;
}

function migrarLineas(lineas) {
  for (let i = 0; i < lineas.length; i++) {
    lineas[i].id = idTexto(lineas[i].id);
    lineas[i].productoId = idTexto(lineas[i].productoId);
  }
}

/* Devuelve los productos por su id nuevo */
function migrarProductos(estado) {
  const productos = new Map();
  for (let i = 0; i < estado.productos.length; i++) {
    const producto = estado.productos[i];
    producto.id = idTexto(producto.id);
    producto.cuenta = cuentaPorDefecto(producto.nombre, producto.unidad);
    productos.set(producto.id, producto);
  }
  return productos;
}

function migrarExistencias(estado, productos) {
  for (let i = 0; i < estado.existencias.length; i++) {
    const existencia = estado.existencias[i];
    existencia.productoId = idTexto(existencia.productoId);
    const cuenta = productos.get(existencia.productoId).cuenta;
    existencia.cantidad = cuenta ? cantidadSegunEstado(cuenta, existencia.estado) : null;
    existencia.avisoArmado = !cuenta || existencia.cantidad > cuenta.minimo;
    if (cuenta) { existencia.estado = null; }
  }
}

/* Une las líneas repetidas bajo su id determinista; devuelve el id nuevo de cada id viejo */
function migrarPendientes(estado) {
  const nuevos = new Map();
  const unidos = [];
  for (let i = 0; i < estado.pendientes.length; i++) {
    const pendiente = estado.pendientes[i];
    const viejo = idTexto(pendiente.id);
    pendiente.productoId = idTexto(pendiente.productoId);
    if (pendiente.salidaId !== undefined) { pendiente.salidaId = idTexto(pendiente.salidaId); }
    pendiente.id = idPendiente(pendiente);
    nuevos.set(viejo, pendiente.id);
    const repetido = buscarPorId(unidos, pendiente.id);
    if (repetido) {
      sumarAPendiente(repetido, pendiente);
    } else {
      unidos.push(pendiente);
    }
  }
  estado.pendientes = unidos;
  return nuevos;
}

function migrarSalidas(estado, idsPendientes) {
  for (let i = 0; i < estado.salidas.length; i++) {
    const salida = estado.salidas[i];
    salida.id = idTexto(salida.id);
    salida.inicio = new Date(salida.inicio).toISOString();
    const vistos = [];
    for (let j = 0; j < salida.vistos.length; j++) {
      const nuevo = idsPendientes.get(idTexto(salida.vistos[j]));
      if (nuevo) { vistos.push(nuevo); }
    }
    salida.vistos = vistos;
  }
}

function migrarComprasPlantillasYAjustes(estado) {
  for (let i = 0; i < estado.compras.length; i++) {
    const compra = estado.compras[i];
    compra.id = idTexto(compra.id);
    compra.fecha = new Date(compra.fecha).toISOString();
    migrarLineas(compra.lineas);
  }
  for (let i = 0; i < estado.plantillas.length; i++) {
    estado.plantillas[i].id = idTexto(estado.plantillas[i].id);
    migrarLineas(estado.plantillas[i].lineas);
  }
  const corregidos = [];
  for (let i = 0; i < estado.corregidos.length; i++) {
    corregidos.push(crearCorreccion(idTexto(estado.corregidos[i])));
  }
  estado.corregidos = corregidos;
}

/* De ids numéricos, fechas Date y estados a mano a la versión 2 */
function migrarDesdeVersion1(guardado) {
  const estado = structuredClone(guardado);
  migrarExistencias(estado, migrarProductos(estado));
  migrarSalidas(estado, migrarPendientes(estado));
  migrarComprasPlantillasYAjustes(estado);
  estado.version = VERSION_DATOS;
  return estado;
}

/* Lo guardado antes de que hubiera precios y ofertas no trae esas listas */
function completarListasAusentes(estado) {
  /* Una versión anterior ignoraba lo que la familia tuviera de estos tipos: hay que volver a pedirlo todo */
  const faltaAlguna = estado.intereses === undefined || estado.presupuesto === undefined ||
    estado.recetasFavoritas === undefined || estado.platos === undefined || estado.recetasPropias === undefined;
  if (faltaAlguna) { sincro.pendienteEstado = true; }
  const nuevas = [
    "precios", "ofertas", "intereses", "tarjetas", "presupuesto", "recetasFavoritas", "platos", "ajustesRecetas",
    "recetasPropias"
  ];
  for (let i = 0; i < nuevas.length; i++) {
    if (estado[nuevas[i]] === undefined) { estado[nuevas[i]] = []; }
  }
  /* Si las tiendas no sirven, ya lo dirá la validación */
  for (let i = 0; Array.isArray(estado.tiendas) && i < estado.tiendas.length; i++) {
    if (esObjeto(estado.tiendas[i]) && tiendaValida(estado.tiendas[i])) { completarSecciones(estado.tiendas[i]); }
  }
  return estado;
}

/* Devuelve los datos en la versión actual, o null si la versión no se conoce */
function migrar(guardado) {
  if (guardado.version === VERSION_DATOS) { return completarListasAusentes(guardado); }
  const antiguo = guardado.version === undefined || guardado.version === 1;
  return antiguo ? completarListasAusentes(migrarDesdeVersion1(guardado)) : null;
}

/* ---------- Validación ---------- */
function esTexto(valor) {
  return typeof valor === "string" && valor !== "";
}

function esObjeto(valor) {
  return typeof valor === "object" && valor !== null && !Array.isArray(valor);
}

function todosCumplen(lista, comprobacion, contexto) {
  if (!Array.isArray(lista)) { return false; }
  for (let i = 0; i < lista.length; i++) {
    if (!esObjeto(lista[i]) || !comprobacion(lista[i], contexto)) { return false; }
  }
  return true;
}

function cuentaValida(cuenta) {
  if (cuenta === null) { return true; }
  return esObjeto(cuenta) && Object.hasOwn(UNIDADES, cuenta.unidad) && Number.isFinite(cuenta.porCompra) &&
    Number.isFinite(cuenta.minimo) && (cuenta.reponer === null || Number.isFinite(cuenta.reponer));
}

/* Lo que nunca se ha guardado en Casa todavía no tiene sitio */
function sitioValido(ubicacion) {
  return ubicacion === null || posicionPor(UBICACIONES, "id", ubicacion) >= 0;
}

function productoValido(producto) {
  const fotoPropia = producto.imagen === null || String(producto.imagen).startsWith("data:image/");
  return esTexto(producto.id) && esTexto(producto.nombre) && esTexto(producto.seccion) &&
    Object.hasOwn(UNIDADES, producto.unidad) && Array.isArray(producto.codigos) && esObjeto(producto.precios) &&
    fotoPropia && sitioValido(producto.ubicacion) && cuentaValida(producto.cuenta);
}

function existenciaValida(existencia, productos) {
  const producto = productos.get(existencia.productoId);
  if (!producto) { return false; }
  const fecha = existencia.caduca === null || /^\d{4}-\d{2}-\d{2}$/.test(existencia.caduca);
  const nivel = producto.cuenta ? Number.isFinite(existencia.cantidad) :
    posicionPor(ESTADOS_CASA, "id", existencia.estado) >= 0;
  return fecha && nivel;
}

function lineaValida(linea, productos) {
  return esTexto(linea.id) && productos.has(linea.productoId) && Number.isFinite(linea.cantidad) &&
    Object.hasOwn(UNIDADES, linea.unidad);
}

function pendienteValido(pendiente, productos) {
  return lineaValida(pendiente, productos) && TIENDAS.includes(pendiente.tienda) &&
    posicionPor(PRIORIDADES, "id", pendiente.prioridad) >= 0;
}

function compraValida(compra, productos) {
  return esTexto(compra.id) && TIENDAS.includes(compra.tienda) && !Number.isNaN(Date.parse(compra.fecha)) &&
    (compra.ticket === null || Number.isFinite(compra.ticket)) && todosCumplen(compra.lineas, lineaValida, productos);
}

function salidaValida(salida) {
  return esTexto(salida.id) && TIENDAS.includes(salida.tienda) && esTexto(salida.quien) &&
    esObjeto(salida.respuestas) && Array.isArray(salida.vistos);
}

function plantillaValida(plantilla, productos) {
  return esTexto(plantilla.id) && esTexto(plantilla.nombre) && Array.isArray(plantilla.pasos) &&
    todosCumplen(plantilla.lineas, lineaValida, productos);
}

function tiendaValida(tienda) {
  return Array.isArray(tienda.ordenSecciones);
}

/* Están todos los supermercados, una vez cada uno */
function tiendasCompletas(tiendas) {
  if (!todosCumplen(tiendas, tiendaValida) || tiendas.length !== TIENDAS.length) { return false; }
  for (let i = 0; i < TIENDAS.length; i++) {
    if (posicionPor(tiendas, "nombre", TIENDAS[i]) < 0) { return false; }
  }
  return true;
}

function correccionValida(correccion, productos) {
  return esTexto(correccion.id) && productos.has(correccion.productoId);
}

/* Un día escrito como 2026-11-28 */
function esDia(valor) {
  return typeof valor === "string" && /^\d{4}-\d{2}-\d{2}$/.test(valor);
}

function precioValido(precio, productos) {
  return esTexto(precio.id) && productos.has(precio.productoId) && TIENDAS.includes(precio.tienda) &&
    Number.isFinite(precio.precio) && precio.precio > 0 && Object.hasOwn(UNIDADES, precio.unidad) && esDia(precio.fecha);
}

function ofertaValida(oferta) {
  return esTexto(oferta.id) && esTexto(oferta.nombre) && TIENDAS.includes(oferta.tienda) && esDia(oferta.hasta);
}

function interesValido(interes) {
  return esTexto(interes.id) && esTexto(interes.objetivo) && esTexto(interes.clave) && esTexto(interes.valor);
}

function tarjetasValidas(ajuste) {
  return esTexto(ajuste.id) && Array.isArray(ajuste.valor);
}

function presupuestoValido(ajuste) {
  return esTexto(ajuste.id) && Number.isInteger(ajuste.valor) && ajuste.valor > 0;
}

/* Las recetas favoritas, los platos del menú y sus ajustes */
function listaDeTextosValida(ajuste) {
  if (!esTexto(ajuste.id) || !Array.isArray(ajuste.valor)) { return false; }
  for (let i = 0; i < ajuste.valor.length; i++) {
    if (!esTexto(ajuste.valor[i])) { return false; }
  }
  return true;
}

/* Los ingredientes y los pasos se miran al enseñarlos (ver recetas-propias.js) */
function recetaPropiaValida(receta) {
  return esTexto(receta.id) && receta.id.startsWith(PREFIJO_RECETA_PROPIA) && esTexto(receta.nombre) &&
    TIPOS_DE_RECETA_PROPIA.includes(receta.tipo);
}

function datosValidos(estado) {
  if (!todosCumplen(estado.productos, productoValido)) { return false; }
  const productos = indicePorClave(estado.productos, "id");
  return todosCumplen(estado.existencias, existenciaValida, productos) &&
    todosCumplen(estado.pendientes, pendienteValido, productos) &&
    todosCumplen(estado.compras, compraValida, productos) &&
    todosCumplen(estado.salidas, salidaValida) &&
    todosCumplen(estado.plantillas, plantillaValida, productos) &&
    todosCumplen(estado.corregidos, correccionValida, productos) &&
    todosCumplen(estado.precios, precioValido, productos) &&
    todosCumplen(estado.ofertas, ofertaValida) && todosCumplen(estado.intereses, interesValido) &&
    todosCumplen(estado.tarjetas, tarjetasValidas) && todosCumplen(estado.presupuesto, presupuestoValido) &&
    todosCumplen(estado.recetasFavoritas, listaDeTextosValida) && todosCumplen(estado.platos, listaDeTextosValida) &&
    todosCumplen(estado.ajustesRecetas, listaDeTextosValida) &&
    todosCumplen(estado.recetasPropias, recetaPropiaValida) && tiendasCompletas(estado.tiendas);
}


/* ---------- Carga ---------- */
/* Devuelve los datos listos para usar o null si el texto no sirve */
function interpretarGuardado(texto) {
  try {
    const estado = migrar(JSON.parse(texto));
    return estado && datosValidos(estado) ? estado : null;
  } catch (error) {
    /* Si lo que falla es la propia app (un archivo sin cargar deja funciones sin definir), no son datos
       ilegibles: se detiene aquí y lo guardado queda intacto */
    if (error.name === "ReferenceError") { throw error; }
    return null;
  }
}

/* Devuelve true si había datos guardados y se han recuperado */
function cargarDatos() {
  const texto = leerGuardado(CLAVE_DATOS);
  if (texto === null) { return false; }
  const estado = interpretarGuardado(texto);
  if (!estado) {
    escribirGuardado(CLAVE_RESPALDO, texto);
    return false;
  }
  Object.assign(datos, estado);
  return true;
}

/* Al abrir la app: lo guardado o, la primera vez, los datos de ejemplo (solo en la demostración) */
function iniciarDatos() {
  cargarConexion();
  actualizarHoy();
  const habiaGuardado = leerGuardado(CLAVE_DATOS) !== null;
  let ilegible = false;
  if (cargarDatos()) {
    /* Las marcas "Sin enviar" eran de una cobertura simulada que ya no está activa */
    quitarMarcasSinEnviar();
  } else {
    ilegible = habiaGuardado;
    /* Sin la copia local hay que volver a pedirlo todo */
    sincro.iniciado = false;
    if (esDemo()) {
      cargarEjemplos();
    } else {
      Object.assign(datos, datosVacios());
    }
  }
  fijarBase();
  /* Si había algo que no se ha podido leer, no se pisa nada más abrir */
  if (!ilegible) { anotarGuardado(guardarDatos()); }
}

// ---------- app/js/protocolo.js ----------
/*
 * Traducción entre los datos de la app y la API de sincronización (sin DOM; la comparte el servidor).
 * En el servidor un campo nulo no existe, y cada operación va a una entidad por su id.
 */

const MAXIMO_OPERACIONES_LOTE = 200;
/* El servidor admite 64 KB; se deja margen para el resto del lote */
const MAXIMO_BYTES_LOTE = 60 * 1024;
const MAXIMO_TEXTO_SERVIDOR = 140;
const MAXIMO_ALIAS_SERVIDOR = 20;
const PREFIJO_CORREGIDO = "corregido:";
/* El ajuste con las tarjetas de los súper que tiene la familia */
const ID_TARJETAS = "tarjetas";
/* El ajuste con el presupuesto del mes de la familia, en céntimos */
const ID_PRESUPUESTO = "presupuesto";
/* El ajuste con los ids de las recetas favoritas de la familia */
const ID_RECETAS_FAVORITAS = "recetas:favoritas";
/* Las recetas que escribe la familia: su id es "fam-" y diez letras o cifras */
const PREFIJO_RECETA_PROPIA = "fam-";
const TIPOS_DE_RECETA_PROPIA = ["comida", "cena"];
/* El menú de la semana: "plato:<día>:<comida|cena>", "semana:<lunes>" y las preferencias de la familia */
const PREFIJO_PLATO = "plato:";
const PREFIJO_SEMANA = "semana:";
const ID_PREFERENCIAS_DE_RECETAS = "recetas:prefs";
/* "equiv:<cadena>.<sku>": lo que la familia ha dicho que no es lo mismo que ese producto */
const PREFIJO_EQUIVALENCIAS = "equiv:";
/* "hecho:<fecha>:<comida|receta>": si se cocinó y el gasto que se apuntó */
const PREFIJO_HECHO = "hecho:";
/* "coleccion:<slug>": una colección de recetas de la familia; "voto:<usuario>": lo que le gusta a cada uno */
const PREFIJO_COLECCION = "coleccion:";
const PREFIJO_VOTO = "voto:";
/* Los ajustes de recetas que se reconocen por cómo empieza su id */
const PREFIJOS_DE_AJUSTE_DE_RECETAS = [
  PREFIJO_SEMANA, PREFIJO_EQUIVALENCIAS, PREFIJO_HECHO, PREFIJO_COLECCION, PREFIJO_VOTO
];
/* En la app van en su propia lista y en el servidor son un ajuste con ese id */
const AJUSTES_PROPIOS = [ID_TARJETAS, ID_PRESUPUESTO, ID_RECETAS_FAVORITAS];
const TIPOS_QUE_SON_AJUSTES = AJUSTES_PROPIOS.concat("plato", "ajusteReceta");
/* La clave de estas entidades también es un campo obligatorio en el servidor */
const CLAVE_COMO_CAMPO = { existencia: "productoId", tienda: "nombre" };
/* Las fotos propias no caben en el servidor: se quedan en el móvil que las hizo */
const CAMPOS_SOLO_MOVIL = { producto: ["imagen"] };

/* ---------- De la app al servidor ---------- */
/* Se quedan los más recientes, cada uno recortado como el nombre */
function aliasDeServidor(alias) {
  const recortados = [];
  for (let i = Math.max(0, alias.length - MAXIMO_ALIAS_SERVIDOR); i < alias.length; i++) {
    recortados.push(alias[i].slice(0, MAXIMO_TEXTO_SERVIDOR));
  }
  return recortados;
}

function camposDeServidor(tipo, entidad) {
  /* Una corrección es en el servidor un ajuste cuyo valor es el producto */
  if (tipo === "ajuste") { return { valor: entidad.productoId }; }
  const clave = definicionDeTipo(tipo).clave;
  const campos = camposDe(entidad, clave);
  const soloMovil = CAMPOS_SOLO_MOVIL[tipo] || [];
  for (let i = 0; i < soloMovil.length; i++) {
    delete campos[soloMovil[i]];
  }
  if (CLAVE_COMO_CAMPO[tipo]) { campos[CLAVE_COMO_CAMPO[tipo]] = entidad[clave]; }
  if (tipo === "producto") {
    campos.nombre = campos.nombre.slice(0, MAXIMO_TEXTO_SERVIDOR);
    if (campos.alias) { campos.alias = aliasDeServidor(campos.alias); }
  }
  return campos;
}

function operacionPoner(tipo, id, campos) {
  return { op: "poner", tipo: tipo, id: id, campos: campos };
}

/*
 * Primero el "poner" (sobre una lápida empieza de cero y así el contador no arrastra lo viejo)
 * y después la suma, para que dos altas a la vez se sumen.
 */
function grupoDeAlta(tipo, id, entidad) {
  const campos = camposDeServidor(tipo, entidad);
  const contador = CAMPOS_CONTADOR[tipo];
  /* Lo que se apunta solo lo pueden apuntar dos móviles a la vez: la cantidad va fija para que no se sume */
  const apuntadoSolo = tipo === "pendiente" && entidad.origen === "auto";
  if (apuntadoSolo || !contador || !(campos[contador] > 0)) { return [operacionPoner(tipo, id, campos)]; }
  const suma = operacionSumar(tipo, id, contador, campos[contador]);
  delete campos[contador];
  return [operacionPoner(tipo, id, campos), suma];
}

/* "respuestas" se combina en el servidor: solo viaja lo que cambia, y lo quitado va a null */
function diferenciaDeMapa(antes, despues) {
  const claves = Object.keys(Object.assign({}, antes, despues));
  const diferencia = {};
  for (let i = 0; i < claves.length; i++) {
    const nuevo = copiaDeValor(despues[claves[i]]);
    if (!mismoValor(copiaDeValor(antes[claves[i]]), nuevo)) { diferencia[claves[i]] = nuevo; }
  }
  return diferencia;
}

function grupoDeModificacion(tipo, id, antes, despues) {
  const anteriores = camposDeServidor(tipo, antes);
  const nuevos = camposDeServidor(tipo, despues);
  const nombres = Object.keys(Object.assign({}, anteriores, nuevos));
  const contador = CAMPOS_CONTADOR[tipo];
  const operaciones = [];
  const campos = {};
  for (let i = 0; i < nombres.length; i++) {
    const nombre = nombres[i];
    const viejo = copiaDeValor(anteriores[nombre]);
    const nuevo = copiaDeValor(nuevos[nombre]);
    if (mismoValor(viejo, nuevo)) { continue; }
    if (nombre === contador && typeof viejo === "number" && typeof nuevo === "number") {
      operaciones.push(operacionSumar(tipo, id, nombre, nuevo - viejo));
    } else if (tipo === "salida" && nombre === "respuestas") {
      campos[nombre] = diferenciaDeMapa(viejo, nuevo);
    } else {
      campos[nombre] = nuevo;
    }
  }
  if (Object.keys(campos).length > 0) { operaciones.push(operacionPoner(tipo, id, campos)); }
  return operaciones;
}

function grupoDeEntidad(tocada, deshaciendo) {
  const tipo = tocada.tipo;
  if (tocada.antes && tocada.despues) { return grupoDeModificacion(tipo, tocada.id, tocada.antes, tocada.despues); }
  if (tocada.antes) { return [{ op: "borrar", tipo: tipo, id: tocada.id }]; }
  if (!tocada.despues) { return []; }
  /* Al deshacer, lo borrado se recupera con un solo "poner" completo, como exige el servidor */
  if (deshaciendo) { return [operacionPoner(tipo, tocada.id, camposDeServidor(tipo, tocada.despues))]; }
  return grupoDeAlta(tipo, tocada.id, tocada.despues);
}

/* Las tarjetas, el presupuesto y lo de las recetas son para el servidor un ajuste más */
function conTipoDeServidor(operaciones) {
  for (let i = 0; i < operaciones.length; i++) {
    if (TIPOS_QUE_SON_AJUSTES.includes(operaciones[i].tipo)) { operaciones[i].tipo = "ajuste"; }
  }
  return operaciones;
}

/* Las operaciones de cada entidad tocada, juntas: un grupo nunca se parte entre dos lotes */
function gruposDeEnvio(tocadas, deshaciendo) {
  const grupos = [];
  for (let i = 0; i < tocadas.length; i++) {
    const grupo = conTipoDeServidor(grupoDeEntidad(tocadas[i], deshaciendo));
    if (grupo.length > 0) { grupos.push(grupo); }
  }
  return grupos;
}

function bytesDe(valor) {
  return new TextEncoder().encode(JSON.stringify(valor)).length;
}

/* Reparte los grupos, en orden, en listas de operaciones que el servidor admita */
function trocearOperaciones(grupos) {
  const trozos = [];
  let actual = [];
  let bytes = 0;
  for (let i = 0; i < grupos.length; i++) {
    const tamano = bytesDe(grupos[i]);
    const lleno = actual.length + grupos[i].length > MAXIMO_OPERACIONES_LOTE || bytes + tamano > MAXIMO_BYTES_LOTE;
    if (lleno && actual.length > 0) {
      trozos.push(actual);
      actual = [];
      bytes = 0;
    }
    actual.push(...grupos[i]);
    bytes += tamano;
  }
  if (actual.length > 0) { trozos.push(actual); }
  return trozos;
}

/* ---------- Del servidor a la app ---------- */
/* Lo que falta en el servidor vale null (o su valor de partida) en la app */
function camposDePartida(tipo) {
  const partida = {
    producto: {
      seccion: SIN_CLASIFICAR, unidad: "ud", ubicacion: null, imagen: null, codigos: [], favorito: false,
      vigilado: false, seguirEnCasa: true, precios: {}, tiendaHabitual: null, cuenta: null
    },
    existencia: { estado: null, cantidad: null, avisoArmado: true, caduca: null, estimada: false },
    pendiente: { prioridad: "normal", autor: USUARIOS[0], enCarro: false },
    compra: { ticket: null },
    salida: { inicio: new Date(0).toISOString(), respuestas: {}, vistos: [] },
    plantilla: { pasos: [] },
    tienda: { ordenSecciones: tiendasPorDefecto()[0].ordenSecciones },
    precio: {
      localidad: null, cantidad: null, formato: null, contenido: null, ean: null, promocion: false,
      precioNormal: null, fechaNormal: null, autor: null
    },
    oferta: {
      productoId: null, precio: null, precioAntes: null, condicion: null, contenido: null, desde: null,
      autor: null, creada: null
    },
    receta: { raciones: null, ingredientes: [], pasos: [], completa: false, autor: null, creada: null }
  };
  return partida[tipo] || {};
}

function entidadDesdeServidor(definicion, id, campos, anterior) {
  if (definicion.tipo === "ajuste") { return crearCorreccion(campos.valor); }
  const entidad = Object.assign(camposDePartida(definicion.tipo), structuredClone(campos));
  entidad[definicion.clave] = id;
  if (definicion.tipo === "producto") {
    if (entidad.cuenta) { entidad.cuenta = Object.assign({ reponer: null }, entidad.cuenta); }
    if (anterior) { entidad.imagen = anterior.imagen; }
  }
  return entidad;
}

function esAjusteDeRecetas(id) {
  for (let i = 0; i < PREFIJOS_DE_AJUSTE_DE_RECETAS.length; i++) {
    if (id.startsWith(PREFIJOS_DE_AJUSTE_DE_RECETAS[i])) { return true; }
  }
  return id === ID_PREFERENCIAS_DE_RECETAS;
}

/* A qué lista de la app va un ajuste, según su id; null si esta versión no lo conoce */
function tipoDeAjuste(id) {
  if (AJUSTES_PROPIOS.includes(id)) { return id; }
  if (id.startsWith(PREFIJO_PLATO)) { return "plato"; }
  if (esAjusteDeRecetas(id)) { return "ajusteReceta"; }
  return id.startsWith(PREFIJO_CORREGIDO) ? "ajuste" : null;
}

/* De los ajustes, la app solo usa las correcciones y los suyos propios; lo que no conoce se ignora */
function definicionDeRecibida(recibida) {
  if (recibida.tipo !== "ajuste") { return definicionDeTipo(recibida.tipo); }
  const tipo = tipoDeAjuste(recibida.id);
  return tipo === null ? undefined : definicionDeTipo(tipo);
}

/* Sustituye o quita en "estado" cada entidad recibida del servidor */
function ponerEntidades(estado, entidades) {
  for (let i = 0; i < entidades.length; i++) {
    const recibida = entidades[i];
    const definicion = definicionDeRecibida(recibida);
    if (!definicion) { continue; }
    const lista = estado[definicion.lista];
    const posicion = posicionPor(lista, definicion.clave, recibida.id);
    if (recibida.borrado) {
      if (posicion >= 0) { lista.splice(posicion, 1); }
      continue;
    }
    const entidad = entidadDesdeServidor(definicion, recibida.id, recibida.datos, lista[posicion]);
    if (posicion >= 0) {
      lista[posicion] = entidad;
    } else {
      lista.push(entidad);
    }
  }
}

function quedarseCon(lista, comprobacion, contexto) {
  const validos = [];
  for (let i = 0; i < lista.length; i++) {
    if (comprobacion(lista[i], contexto)) { validos.push(lista[i]); }
  }
  return validos;
}

/* Una existencia que otro móvil dejó a medias se completa según se cuente o no */
function completarExistencias(estado, productos) {
  for (let i = 0; i < estado.existencias.length; i++) {
    const existencia = estado.existencias[i];
    const producto = productos.get(existencia.productoId);
    if (!producto) { continue; }
    if (producto.cuenta) {
      if (!Number.isFinite(existencia.cantidad)) { existencia.cantidad = 0; }
    } else if (posicionPor(ESTADOS_CASA, "id", existencia.estado) < 0) {
      existencia.estado = "hay";
    }
  }
}

/* La app espera los supermercados de siempre, en su orden */
function ordenarTiendas(tiendas) {
  const completas = tiendasPorDefecto();
  for (let i = 0; i < completas.length; i++) {
    const posicion = posicionPor(tiendas, "nombre", completas[i].nombre);
    if (posicion >= 0 && tiendaValida(tiendas[posicion])) {
      completas[i] = tiendas[posicion];
      completarSecciones(completas[i]);
    }
  }
  return completas;
}

function pendienteCompleto(pendiente, productos) {
  return pendienteValido(pendiente, productos) && pendiente.cantidad > 0;
}

/* De la compra más nueva a la más antigua */
function compararCompras(primera, segunda) {
  return Date.parse(segunda.fecha) - Date.parse(primera.fecha);
}

/*
 * Un producto borrado del todo que aún está en la lista o en casa (lo ha usado otro móvil) se
 * recupera para que no quede invisible. Devuelve los ids recuperados
 */
function recuperarRetiradosEnUso(estado) {
  const productos = indicePorClave(estado.productos, "id");
  const usos = estado.pendientes.concat(estado.existencias);
  const recuperados = [];
  for (let i = 0; i < usos.length; i++) {
    const producto = productos.get(usos[i].productoId);
    if (producto && producto.retirado) {
      recuperarSiRetirado(producto);
      recuperados.push(producto.id);
    }
  }
  return recuperados;
}

/* Para que la familia quite también la marca */
function gruposDeRecuperacion(ids) {
  const grupos = [];
  for (let i = 0; i < ids.length; i++) {
    grupos.push([operacionPoner("producto", ids[i], { retirado: null })]);
  }
  return grupos;
}

/* Quita lo que ha quedado incompleto o apunta a un producto que no está */
function depurar(estado) {
  estado.productos = quedarseCon(estado.productos, productoValido);
  const productos = indicePorClave(estado.productos, "id");
  completarExistencias(estado, productos);
  estado.existencias = quedarseCon(estado.existencias, existenciaValida, productos);
  estado.pendientes = quedarseCon(estado.pendientes, pendienteCompleto, productos);
  estado.compras = quedarseCon(estado.compras, compraValida, productos).sort(compararCompras);
  estado.salidas = quedarseCon(estado.salidas, salidaValida);
  estado.plantillas = quedarseCon(estado.plantillas, plantillaValida, productos);
  estado.corregidos = quedarseCon(estado.corregidos, correccionValida, productos);
  estado.precios = quedarseCon(estado.precios, precioValido, productos);
  estado.ofertas = quedarseCon(estado.ofertas, ofertaValida);
  estado.intereses = quedarseCon(estado.intereses, interesValido);
  estado.tarjetas = quedarseCon(estado.tarjetas, tarjetasValidas);
  estado.presupuesto = quedarseCon(estado.presupuesto, presupuestoValido);
  estado.recetasFavoritas = quedarseCon(estado.recetasFavoritas, listaDeTextosValida);
  estado.platos = quedarseCon(estado.platos, listaDeTextosValida);
  estado.ajustesRecetas = quedarseCon(estado.ajustesRecetas, listaDeTextosValida);
  estado.recetasPropias = quedarseCon(estado.recetasPropias, recetaPropiaValida);
  estado.tiendas = ordenarTiendas(estado.tiendas);
}

// ---------- app/js/actividad.js ----------
/*
 * "Quién cambió qué": una frase en pasado para cada cambio, sacada de comparar el antes y el después
 * (sin DOM; la comparte el servidor). El nombre de quien lo hizo se pone delante al mostrarla.
 */

const MAXIMO_NOMBRES_FRASE = 2;

/* ---------- Nombres con artículo ---------- */
function palabraPrincipal(nombre) {
  return normalizar(nombre).split(" ")[0];
}

function esPlural(nombre) {
  return palabraPrincipal(nombre).endsWith("s");
}

function esFemenino(nombre) {
  const palabra = palabraPrincipal(nombre);
  const singular = palabra.replace(/s$/, "");
  if (NOMBRES_MASCULINOS.includes(singular)) { return false; }
  return singular.endsWith("a") || NOMBRES_FEMENINOS.includes(singular) || NOMBRES_FEMENINOS.includes(palabra);
}

/* "la leche", "los huevos", "el café" */
function conArticulo(nombre) {
  const femenino = esFemenino(nombre) && palabraPrincipal(nombre) !== "agua";
  const articulos = femenino ? ["la", "las"] : ["el", "los"];
  return articulos[esPlural(nombre) ? 1 : 0] + " " + minusculaInicial(nombre);
}

/* "acabada", "acabados": concuerda con el nombre */
function concordar(raiz, nombre) {
  return raiz + (esFemenino(nombre) ? "a" : "o") + (esPlural(nombre) ? "s" : "");
}

function enumerar(nombres) {
  if (nombres.length === 1) { return conArticulo(nombres[0]); }
  const visibles = [];
  for (let i = 0; i < Math.min(nombres.length, MAXIMO_NOMBRES_FRASE); i++) {
    visibles.push(conArticulo(nombres[i]));
  }
  const resto = nombres.length - visibles.length;
  if (resto > 0) { return visibles.join(", ") + " y " + resto + " más"; }
  return visibles.join(" y ");
}

function nombreDeProducto(estado, productoId) {
  const producto = buscarPorId(estado.productos, productoId);
  return producto ? producto.nombre : "un producto";
}

/* ---------- Qué ha pasado ---------- */
function nivelEn(estado, existencia) {
  const producto = buscarPorId(estado.productos, existencia.productoId);
  const cuenta = producto && producto.cuenta;
  if (!cuenta) { return existencia.estado; }
  if (existencia.cantidad <= 0) { return "acabado"; }
  return existencia.cantidad <= cuenta.minimo ? "poco" : "hay";
}

/* Los cambios de un tipo que cumplen una condición */
function cambiosQue(tocadas, tipo, condicion, contexto) {
  const resultado = [];
  for (let i = 0; i < tocadas.length; i++) {
    if (tocadas[i].tipo === tipo && condicion(tocadas[i], contexto)) { resultado.push(tocadas[i]); }
  }
  return resultado;
}

function esAlta(tocada) {
  return !tocada.antes && Boolean(tocada.despues);
}

function esBaja(tocada) {
  return Boolean(tocada.antes) && !tocada.despues;
}

function esModificacion(tocada) {
  return Boolean(tocada.antes) && Boolean(tocada.despues);
}

function nombresDe(cambios, estado) {
  const nombres = [];
  for (let i = 0; i < cambios.length; i++) {
    const entidad = cambios[i].despues || cambios[i].antes;
    const nombre = nombreDeProducto(estado, entidad.productoId);
    if (!nombres.includes(nombre)) { nombres.push(nombre); }
  }
  return nombres;
}

function frasePara(inicio, cambios, estado) {
  return cambios.length === 0 ? null : inicio + " " + enumerar(nombresDe(cambios, estado));
}

/* Sin artículo, para "gastó leche" o "marcó que hay huevos"; con un solo cambio dice cuántos quedan */
function fraseDeCantidad(inicio, cambios, estado) {
  if (cambios.length === 0) { return null; }
  const nombres = nombresDe(cambios, estado);
  const sueltos = [];
  for (let i = 0; i < nombres.length; i++) {
    sueltos.push(minusculaInicial(nombres[i]));
  }
  const cantidad = cambios.length === 1 ? cambios[0].despues.cantidad : null;
  const final = cantidad > 0 ? " (" + (cantidad === 1 ? "queda " : "quedan ") + formatearNumero(cantidad) + ")" : "";
  return inicio + " " + sueltos.join(", ") + final;
}

function fraseDeCompra(tocadas, estado) {
  const nuevas = cambiosQue(tocadas, "compra", esAlta);
  if (nuevas.length === 1) {
    const compra = nuevas[0].despues;
    /* Sin líneas es un gasto apuntado desde una receta */
    if (compra.lineas.length === 0) { return "apuntó un gasto en " + compra.tienda; }
    const nombres = nombresDe(lineasComoCambios(compra.lineas), estado);
    return "compró " + enumerar(nombres) + " en " + compra.tienda;
  }
  if (nuevas.length > 1) { return "hizo la compra en " + nuevas.length + " supermercados"; }
  const cambiadas = cambiosQue(tocadas, "compra", esModificacion);
  return cambiadas.length > 0 ? "anotó el ticket de " + cambiadas[0].despues.tienda : null;
}

function lineasComoCambios(lineas) {
  const cambios = [];
  for (let i = 0; i < lineas.length; i++) {
    cambios.push({ despues: lineas[i] });
  }
  return cambios;
}

function saleSinNecesitarNada(tocada) {
  if (!esModificacion(tocada)) { return false; }
  const claves = Object.keys(tocada.despues.respuestas);
  for (let i = 0; i < claves.length; i++) {
    if (tocada.despues.respuestas[claves[i]] === "nada" && tocada.antes.respuestas[claves[i]] !== "nada") { return true; }
  }
  return false;
}

function fraseDeSalida(tocadas) {
  const nuevas = cambiosQue(tocadas, "salida", esAlta);
  if (nuevas.length > 0) { return "va a " + nuevas[0].despues.tienda; }
  const cerradas = cambiosQue(tocadas, "salida", esBaja);
  if (cerradas.length > 0) { return "ya no va a " + cerradas[0].antes.tienda; }
  const sinNada = cambiosQue(tocadas, "salida", saleSinNecesitarNada);
  return sinNada.length > 0 ? "no necesita nada de " + sinNada[0].despues.tienda : null;
}

function pasaA(nivel) {
  return function pasaAlNivel(tocada, estado) {
    return Boolean(tocada.despues) && nivelEn(estado, tocada.despues) === nivel &&
      (!tocada.antes || nivelEn(estado, tocada.antes) !== nivel);
  };
}

function constaComoTirado(tocada) {
  const despues = tocada.despues;
  return Boolean(despues) && Boolean(despues.tirado) && (!tocada.antes || tocada.antes.tirado !== despues.tirado);
}

function fraseDeTirado(tocadas, estado) {
  return frasePara("tiró", cambiosQue(tocadas, "existencia", constaComoTirado), estado);
}

function fraseDeAcabado(tocadas, estado) {
  const acabadas = cambiosQue(tocadas, "existencia", pasaA("acabado"), estado);
  if (acabadas.length === 0) { return null; }
  const nombres = nombresDe(acabadas, estado);
  const acordado = nombres.length === 1 ? concordar("acabad", nombres[0]) : "acabados";
  return "marcó " + enumerar(nombres) + " como " + acordado;
}

/* Lo que alguien ha pedido: líneas nuevas o con más cantidad, sin las que se apuntan solas */
function esPeticion(tocada) {
  if (!tocada.despues || tocada.despues.origen === "auto") { return false; }
  return !tocada.antes || tocada.despues.cantidad > tocada.antes.cantidad;
}

function fraseDePeticion(tocadas, estado) {
  const pedidas = cambiosQue(tocadas, "pendiente", esPeticion);
  if (pedidas.length === 0) { return null; }
  const inicio = pedidas[0].despues.salidaId ? "pidió por encargo" : "apuntó";
  return frasePara(inicio, pedidas, estado);
}

function bajaCantidad(tocada) {
  return esModificacion(tocada) && tocada.despues.cantidad !== null && tocada.despues.cantidad < tocada.antes.cantidad;
}

function subeCantidad(tocada) {
  return esModificacion(tocada) && tocada.antes.cantidad !== null && tocada.despues.cantidad > tocada.antes.cantidad;
}

function fraseDeGasto(tocadas, estado) {
  return fraseDeCantidad("gastó", cambiosQue(tocadas, "existencia", bajaCantidad), estado);
}

function fraseDePocos(tocadas, estado) {
  return fraseDeCantidad("marcó que queda poco de", cambiosQue(tocadas, "existencia", pasaA("poco"), estado), estado);
}

function cambiaLaLinea(tocada) {
  if (!esModificacion(tocada)) { return false; }
  return tocada.antes.cantidad !== tocada.despues.cantidad || tocada.antes.prioridad !== tocada.despues.prioridad;
}

function fraseDeLista(tocadas, estado) {
  return frasePara("quitó de la lista", cambiosQue(tocadas, "pendiente", esBaja), estado) ||
    frasePara("cambió en la lista", cambiosQue(tocadas, "pendiente", cambiaLaLinea), estado);
}

/* Va antes que la lista: al eliminar de casa puede salir también la línea apuntada sola */
function fraseDeEliminadoDeCasa(tocadas, estado) {
  return frasePara("eliminó de Casa", cambiosQue(tocadas, "existencia", esBaja), estado);
}

function cambiaLaFecha(tocada) {
  return esModificacion(tocada) && tocada.antes.caduca !== tocada.despues.caduca;
}

function fraseDeCasa(tocadas, estado) {
  return fraseDeCantidad("repuso", cambiosQue(tocadas, "existencia", subeCantidad), estado) ||
    frasePara("guardó en Casa", cambiosQue(tocadas, "existencia", esAlta), estado) ||
    fraseDeCantidad("marcó que hay", cambiosQue(tocadas, "existencia", pasaA("hay"), estado), estado) ||
    frasePara("cambió la fecha de", cambiosQue(tocadas, "existencia", cambiaLaFecha), estado);
}

function fraseDeCatalogo(tocadas, estado) {
  const tiendas = cambiosQue(tocadas, "tienda", esModificacion);
  if (tiendas.length > 0) { return "cambió el orden de las secciones de " + tiendas[0].despues.nombre; }
  const productos = cambiosQue(tocadas, "producto", esModificacion);
  if (productos.length === 0) { return null; }
  const producto = productos[0].despues;
  const inicio = producto.ubicacion !== productos[0].antes.ubicacion ? "cambió de sitio " : "cambió la ficha de ";
  return inicio + conArticulo(nombreDeProducto(estado, producto.id));
}

function seBorraDelTodo(tocada) {
  return esModificacion(tocada) && !tocada.antes.retirado && tocada.despues.retirado === true;
}

function fraseDeBorrado(tocadas) {
  const borrados = cambiosQue(tocadas, "producto", seBorraDelTodo);
  return borrados.length > 0 ? "borró del todo " + conArticulo(borrados[0].antes.nombre) : null;
}

function cambiaDeNombre(tocada) {
  return esModificacion(tocada) && tocada.antes.nombre !== tocada.despues.nombre;
}

function fraseDeNombre(tocadas) {
  const cambiados = cambiosQue(tocadas, "producto", cambiaDeNombre);
  if (cambiados.length === 0) { return null; }
  return "cambió el nombre de «" + cambiados[0].antes.nombre + "» a «" + cambiados[0].despues.nombre + "»";
}

function fraseDeOferta(tocadas) {
  const cambios = cambiosQue(tocadas, "oferta", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  const oferta = cambios[0].despues || cambios[0].antes;
  let inicio = cambios[0].antes ? "cambió" : "apuntó";
  if (!cambios[0].despues) { inicio = "quitó"; }
  return inicio + " la oferta de " + minusculaInicial(oferta.nombre) + " en " + oferta.tienda;
}

function esPrecioApuntado(tocada) {
  return Boolean(tocada.despues);
}

function fraseDePrecios(tocadas, estado) {
  const apuntados = cambiosQue(tocadas, "precio", esPrecioApuntado);
  if (apuntados.length === 0) { return null; }
  const tienda = apuntados[0].despues.tienda;
  if (apuntados.length > 1) { return "apuntó " + apuntados.length + " precios en " + tienda; }
  return "apuntó el precio de " + enumerar(nombresDe(apuntados, estado)) + " en " + tienda;
}

function fraseDePresupuesto(tocadas) {
  const cambios = cambiosQue(tocadas, "presupuesto", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  let inicio = cambios[0].antes ? "cambió" : "puso";
  if (!cambios[0].despues) { inicio = "quitó"; }
  return inicio + " el presupuesto del mes";
}

function fraseDeMenu(tocadas) {
  const cambios = cambiosQue(tocadas, "plato", function esCualquiera() { return true; });
  return cambios.length > 0 ? "cambió el menú de la semana" : null;
}

function fraseDeReceta(tocadas) {
  const cambios = cambiosQue(tocadas, "receta", function esCualquiera() { return true; });
  if (cambios.length === 0) { return null; }
  let inicio = cambios[0].antes ? "cambió" : "añadió";
  if (!cambios[0].despues) { inicio = "borró"; }
  return inicio + " la receta «" + (cambios[0].despues || cambios[0].antes).nombre + "»";
}

/* De lo más importante a lo menos: de cada acción solo se cuenta una frase */
const FRASES_DE_ACTIVIDAD = [
  fraseDeBorrado, fraseDeNombre, fraseDeCompra, fraseDeSalida, fraseDeTirado, fraseDeAcabado, fraseDePeticion, fraseDeGasto, fraseDePocos, fraseDeEliminadoDeCasa, fraseDeLista,
  fraseDeCasa, fraseDeOferta, fraseDePrecios, fraseDeCatalogo, fraseDePresupuesto,
  fraseDeMenu, fraseDeReceta
];

/* Devuelve la frase del cambio o null si no merece quedar en el historial (el carro, lo ya visto…) */
function describirCambios(tocadas, estado) {
  for (let i = 0; i < FRASES_DE_ACTIVIDAD.length; i++) {
    const frase = FRASES_DE_ACTIVIDAD[i](tocadas, estado);
    if (frase) { return frase.slice(0, MAXIMO_TEXTO_SERVIDOR); }
  }
  return null;
}

return { anadirPendiente, comparar, datosVacios, depurar, describirCambios, entidadesTocadas, existenciaDe, gruposDeEnvio, interpretarFrase, minusculaInicial, normalizar, pedidoDeOrden, ponerCantidad, ponerEntidades, productoPorId, recuperarRetiradosEnUso, sinPlural, textoCantidad, textoQuedanDe, textoReposicion };
}
