"use strict";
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
