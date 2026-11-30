"use strict";
/* Ilustraciones SVG de los productos de Casa. Todos los envases se apoyan en y = 76 de un lienzo 64 × 80 */

/* ---------- Qué dibujo le toca a cada producto (sin DOM) ---------- */
/*
 * [clave sin tildes y en singular, forma, color principal, color secundario].
 * Gana la clave más larga y, si empatan, la primera: por eso "pizza" va antes que "jamon" y "queso".
 */
const DIBUJOS_PRODUCTO = [
  ["pizza", "pizza", "#D89A45", "#F6CF5B"],
  ["manzana", "manzana", "#D8342C", "#4F9A2A"],
  ["platano", "platano", "#F7CE2F", "#7A5A18"],
  ["naranja", "citrico", "#F28C18", "#3F8F2C"],
  ["limon", "citrico", "#F4D928", "#3F8F2C"],
  ["tomate", "tomate", "#E23B28", "#3E7D27"],
  ["tomate frito", "brik", "#C32F22", "#F6E3B4"],
  ["patata", "patata", "#C99A5B", "#8A6233"],
  ["cebolla", "cebolla", "#D98B3C", "#9A5A22"],
  ["zanahoria", "zanahoria", "#EE7D1E", "#3F8F2C"],
  ["fresa", "fresa", "#E0293B", "#3F8F2C"],
  ["lechuga", "lechuga", "#7DBB3C", "#B9DC6F"],
  ["coliflor", "lechuga", "#7DBB3C", "#F4EFD8"],
  ["brocoli", "lechuga", "#2F6B2A", "#5E9B3A"],
  ["aguacate", "aguacate", "#3F5E22", "#D5DE7E"],
  ["sandia", "fruta", "#2F7D38", "#9CCB4A"],
  ["melon", "fruta", "#D9C65A", "#6E8F2C"],
  ["pepino", "fruta", "#4C8A2E", "#9CCB4A"],
  ["pan", "barra", "#D18F45", "#F3D69A"],
  ["pan de molde", "molde", "#E8BE7A", "#2F6DB5"],
  ["croissant", "bollo", "#D9953F", "#F5DDA6"],
  ["bollo", "bollo", "#CC8840", "#F5DDA6"],
  ["magdalena", "bollo", "#D9A04A", "#F5DDA6"],
  ["leche", "brik", "#F7F9FB", "#2874C6"],
  ["leche de coco", "lata", "#F3EBDD", "#7B4A25"],
  ["yogur", "yogur", "#FBFAF6", "#D9487A"],
  ["huevo", "huevera", "#B9A184", "#F2D7B0"],
  ["queso", "queso", "#F6C945", "#E08A1E"],
  ["mantequilla", "pastilla", "#F5DC6E", "#2E7D4F"],
  ["nata", "brik", "#F7F9FB", "#C2453B"],
  ["crema", "brik", "#FBF3DE", "#B88A3C"],
  ["merluza", "pescado", "#9FB7C6", "#E7F0F4"],
  ["salmon", "pescado", "#EC8A6A", "#F8C3AC"],
  ["bacalao", "pescado", "#C9B994", "#F1E8D0"],
  ["pollo", "bandeja", "#F2B7A0", "#F4F6F7"],
  ["carne picada", "bandeja", "#C4473F", "#2F3437"],
  ["ternera", "bandeja", "#A93630", "#F4F6F7"],
  ["cerdo", "bandeja", "#E28C84", "#F4F6F7"],
  ["jamon", "embutido", "#E4857A", "#FCE3DA"],
  ["chorizo", "embutido", "#B7301F", "#F6C9A8"],
  ["salchicha", "embutido", "#D98162", "#F8DCC6"],
  ["arroz", "paquete", "#2D68AE", "#FFFBEA"],
  ["pasta", "paquete", "#C2402C", "#F0B429"],
  ["macarron", "paquete", "#C2402C", "#F0B429"],
  ["lenteja", "paquete", "#4B7A38", "#9A5B2E"],
  ["garbanzo", "paquete", "#A5662C", "#EBCB87"],
  ["azucar", "paquete", "#3F8FCB", "#FFFFFF"],
  ["harina", "paquete", "#E9DCC0", "#FFFDF6"],
  ["cafe", "paquete", "#6B3F25", "#3B2112"],
  ["sal", "tarro", "#EEF2F4", "#2D68AE"],
  ["sal y pimienta", "tarro", "#D8CFC0", "#39322C"],
  ["galleta", "caja", "#8A4B24", "#F0B95A"],
  ["rebuena", "caja", "#1F6E8C", "#F3C74F"],
  ["cereal", "caja", "#E9A21C", "#C23B22"],
  ["aceite", "botella", "#B4A51E", "#2F5E2A"],
  ["atun", "lataBaja", "#1F5F9E", "#F2C230"],
  ["turron", "tableta", "#B3242C", "#E2B56A"],
  ["chocolate", "tableta", "#4E2C86", "#6A3A1E"],
  ["helado", "tarrina", "#F3E6CC", "#D2527F"],
  ["croqueta", "bolsaCongelado", "#D9662A", "#C98532"],
  ["guisante congelado", "bolsaCongelado", "#2F8A4C", "#9BD04E"],
  ["gamba congelada", "bolsaCongelado", "#1D5C8E", "#F4846B"],
  ["cerveza", "lata", "#E8B021", "#1E6B3A"],
  ["refresco", "lata", "#2C8FC9", "#F4F6F7"],
  ["coca cola", "lata", "#C8201F", "#F4F6F7"],
  ["agua", "botellaAgua", "#8ECDF0", "#1D6FC0"],
  ["vino", "botellaVino", "#4A1D2E", "#8C1F2C"],
  ["cava", "botellaVino", "#234A2C", "#D9B24A"],
  ["zumo", "brik", "#F79A1F", "#FFF1CF"],
  ["detergente", "bidon", "#2A67C9", "#F6C928"],
  ["suavizante", "bidon", "#8FC7F0", "#E8639B"],
  ["lejia", "botellaLejia", "#F6D42B", "#1F7A4A"],
  ["lavavajillas", "bote", "#5DBB3F", "#F6F8F4"],
  ["fregasuelos", "botella", "#8D55C4", "#F2E6FF"],
  ["estropajo", "esponja", "#F7D23E", "#2F8A4C"],
  ["papel", "rollo", "#FBFBF8", "#B98F62"],
  ["bolsa de basura", "rollo", "#3D464C", "#B98F62"],
  ["champu", "bote", "#1FA3A0", "#F28C28"],
  ["gel", "bote", "#3C7FD0", "#F2F6FA"],
  ["pasta de dientes", "tubo", "#F4F7F9", "#D7322F"],
  ["cepillo de dientes", "cepillo", "#2C8FC9", "#E6EEF2"],
  ["desodorante", "spray", "#4A6FA5", "#E9EEF1"],
  ["crema solar", "tubo", "#F4A62A", "#1D6FC0"],
  ["crema de dia", "tarro", "#F6D9DF", "#B88A3C"],
  ["compresa", "paquete", "#C75B9B", "#FFFFFF"],
  ["panal", "paquete", "#4AA3C7", "#FFFFFF"],
  ["pintalabios", "frasco", "#2B2B30", "#C8203F"],
  ["rimel", "tubo", "#35323A", "#D9B24A"],
  ["colorete", "tarro", "#E9839A", "#3A3438"],
  ["base de maquillaje", "frasco", "#D9A57C", "#3A3438"],
  ["desmaquillante", "botellaAgua", "#F4B8CC", "#B0447A"],
  ["esmalte", "frasco", "#D1203A", "#2B2B30"],
  ["ibuprofeno", "cajaMedicina", "#FDFDFD", "#D5412F"],
  ["paracetamol", "cajaMedicina", "#FDFDFD", "#2874C6"],
  ["vitamina", "cajaMedicina", "#FDFDFD", "#E98A15"],
  ["tirita", "cajaMedicina", "#F7E3C8", "#B0562F"],
  ["jarabe", "frasco", "#8A4A1F", "#F4F6F7"],
  ["suero", "botellaAgua", "#CFE9F5", "#2F8A4C"],
  ["arena de gato", "saco", "#7C58B0", "#F4C96B"],
  ["arena para gato", "saco", "#7C58B0", "#F4C96B"],
  ["comida de gato", "lataBaja", "#7A3E9D", "#F6C544"],
  ["comida para gato", "lataBaja", "#7A3E9D", "#F6C544"],
  ["carbon", "saco", "#3A3E42", "#E8671C"]
];

/* El dibujo y el color de cada categoría de receta (categoriaDeReceta, en recetas-calculo.js) */
const DIBUJOS_DE_CATEGORIA = {
  pescado: { forma: "pescado", color1: "#6F9DB8", color2: "#E7F0F4" },
  ave: { forma: "muslo", color1: "#D08A32", color2: "#F4EBDD" },
  cerdo: { forma: "bandeja", color1: "#E28C84", color2: "#F4F6F7" },
  ternera: { forma: "bandeja", color1: "#A93630", color2: "#F4F6F7" },
  embutido: { forma: "embutido", color1: "#E4857A", color2: "#FCE3DA" },
  legumbre: { forma: "legumbres", color1: "#B5532F", color2: "#A97434" },
  huevo: { forma: "huevera", color1: "#B9A184", color2: "#F2D7B0" },
  verdura: { forma: "lechuga", color1: "#7DBB3C", color2: "#B9DC6F" },
  pasta: { forma: "platoPasta", color1: "#2D68AE", color2: "#F2C14E" },
  arroz: { forma: "cuencoArroz", color1: "#3E7D5A", color2: "#F6EFD6" },
  pizza: { forma: "pizza", color1: "#D89A45", color2: "#F6CF5B" },
  pan: { forma: "barra", color1: "#D18F45", color2: "#F3D69A" },
  dulce: { forma: "bollo", color1: "#D9A04A", color2: "#F5DDA6" }
};

/* Cuando el nombre no dice nada, manda la sección */
const FORMA_SECCION = {
  fruta: { forma: "fruta", color1: "#E8742C", color2: "#3F8F2C" },
  panaderia: { forma: "bollo", color1: "#CC8840", color2: "#F5DDA6" },
  lacteos: { forma: "brik", color1: "#F7F9FB", color2: "#2874C6" },
  carne: { forma: "bandeja", color1: "#C4473F", color2: "#F4F6F7" },
  despensa: { forma: "paquete", color1: "#7B8A2A", color2: "#E8C57A" },
  congelados: { forma: "bolsaCongelado", color1: "#2C7F96", color2: "#9BD04E" },
  bebidas: { forma: "botella", color1: "#D8641C", color2: "#7A2E0C" },
  limpieza: { forma: "bote", color1: "#5B4BCB", color2: "#F6F8F4" },
  higiene: { forma: "bote", color1: "#9B3DB5", color2: "#F6F2F8" },
  maquillaje: { forma: "tarro", color1: "#E58AAC", color2: "#3A3438" },
  farmacia: { forma: "cajaMedicina", color1: "#FDFDFD", color2: "#2D4FA8" },
  mascotas: { forma: "saco", color1: "#8A6047", color2: "#F4C96B" },
  sin: { forma: "caja", color1: "#8B968F", color2: "#E9EEEA", marca: "?" }
};

/* Devuelve { forma, color1, color2 } y, para lo desconocido, la marca que lleva la caja */
function dibujoDe(producto) {
  const nombre = normalizar(producto.nombre);
  let mejor = null;
  let mejorLongitud = 0;
  for (let i = 0; i < DIBUJOS_PRODUCTO.length; i++) {
    const clave = DIBUJOS_PRODUCTO[i][0];
    /* Descarte rápido antes de montar el patrón: se pinta una miniatura por producto */
    if (clave.length > mejorLongitud && nombre.includes(clave.split(" ")[0]) && patronPalabras(clave).test(nombre)) {
      mejor = DIBUJOS_PRODUCTO[i];
      mejorLongitud = clave.length;
    }
  }
  if (mejor) { return { forma: mejor[1], color1: mejor[2], color2: mejor[3] }; }
  return FORMA_SECCION[producto.seccion] || FORMA_SECCION.sin;
}

/* ---------- Ayudantes de dibujo ---------- */
/* Color de los detalles oscuros: códigos de barras, textos impresos */
const TINTA = "#2A1D12";

/*
 * Luces compartidas por todos los dibujos, con el foco arriba a la izquierda.
 * [id, tipo, atributos, paradas como [posición, color, opacidad]]
 */
const DEGRADADOS = [
  ["plana", "linearGradient", { x1: 0, y1: 0, x2: 1, y2: 1 },
    [[0, "#FFFFFF", 0.26], [0.45, "#FFFFFF", 0], [1, "#000000", 0.2]]],
  ["cilindro", "linearGradient", { x1: 0, y1: 0, x2: 1, y2: 0 },
    [[0, "#000000", 0.18], [0.22, "#FFFFFF", 0.32], [0.46, "#FFFFFF", 0], [0.78, "#000000", 0.12], [1, "#000000", 0.32]]],
  ["esfera", "radialGradient", { cx: 0.36, cy: 0.3, r: 0.76 },
    [[0, "#FFFFFF", 0.4], [0.32, "#FFFFFF", 0.08], [0.66, "#000000", 0.05], [1, "#000000", 0.4]]],
  ["metal", "linearGradient", { x1: 0, y1: 0, x2: 1, y2: 0 },
    [[0, "#858C92", 1], [0.24, "#F5F6F7", 1], [0.52, "#B9C0C4", 1], [0.76, "#E1E5E7", 1], [1, "#7C8389", 1]]],
  ["reflejo", "linearGradient", { x1: 0, y1: 0, x2: 0, y2: 1 },
    [[0, "#FFFFFF", 0.25], [0.3, "#FFFFFF", 1], [1, "#FFFFFF", 0.1]]],
  ["contacto", "radialGradient", { cx: 0.5, cy: 0.5, r: 0.5 },
    [[0, "#000000", 0.42], [0.55, "#000000", 0.2], [1, "#000000", 0]]]
];
const ID_DEGRADADOS = "degradados-dibujos";
/* Separa las motas de una textura sin que se note ningún patrón y siempre igual */
const ANGULO_AUREO = 2.39996;

function anadirSvg(padre, etiqueta, atributos) {
  const elemento = document.createElementNS("http://www.w3.org/2000/svg", etiqueta);
  /* La regla global de los iconos no sirve aquí: cada forma dice su relleno y su trazo */
  elemento.setAttribute("stroke", "none");
  const nombres = Object.keys(atributos);
  for (let i = 0; i < nombres.length; i++) {
    elemento.setAttribute(nombres[i], atributos[nombres[i]]);
  }
  padre.appendChild(elemento);
  return elemento;
}

function anadirDegradado(defs, definicion) {
  const degradado = anadirSvg(defs, definicion[1], definicion[2]);
  degradado.setAttribute("id", "dib-" + definicion[0]);
  const paradas = definicion[3];
  for (let i = 0; i < paradas.length; i++) {
    anadirSvg(degradado, "stop", { offset: paradas[i][0], "stop-color": paradas[i][1], "stop-opacity": paradas[i][2] });
  }
}

/*
 * Un único SVG con las luces para todo el documento. No puede llevar display:none,
 * porque entonces los demás SVG dejarían de ver sus degradados.
 */
function asegurarDegradados() {
  if (document.getElementById(ID_DEGRADADOS)) { return; }
  const svg = crearLienzo("degradados", "0 0 1 1");
  svg.setAttribute("id", ID_DEGRADADOS);
  const defs = anadirSvg(svg, "defs", {});
  for (let i = 0; i < DEGRADADOS.length; i++) {
    anadirDegradado(defs, DEGRADADOS[i]);
  }
  document.body.appendChild(svg);
}

function degradado(nombre) {
  return "url(#dib-" + nombre + ")";
}

/* Mancha de color sin borde */
function mancha(svg, trazo, color, opacidad) {
  return anadirSvg(svg, "path", { d: trazo, fill: color, opacity: opacidad === undefined ? 1 : opacidad });
}

/* Parte de la silueta: un filo muy suave la separa de los fondos claros */
function silueta(svg, trazo, color) {
  return anadirSvg(svg, "path", {
    d: trazo, fill: color, stroke: "#000000", "stroke-opacity": 0.2, "stroke-width": 0.6, "class": "contorno"
  });
}

/* Pieza con volumen: color de base y la luz que le toca por su forma */
function pieza(svg, trazo, color, luz) {
  const base = silueta(svg, trazo, color);
  mancha(svg, trazo, degradado(luz || "plana"));
  return base;
}

function metal(svg, trazo) {
  return silueta(svg, trazo, degradado("metal"));
}

function raya(svg, trazo, color, grosor, opacidad) {
  return anadirSvg(svg, "path", {
    d: trazo, fill: "none", stroke: color, "stroke-width": grosor, opacity: opacidad === undefined ? 1 : opacidad
  });
}

/* Filo de un envase transparente */
function filoVidrio(svg, trazo) {
  raya(svg, trazo, "#4E6E7A", 0.8, 0.6).setAttribute("class", "contorno");
}

function ovalo(cx, cy, rx, ry) {
  return "M" + (cx - rx) + " " + cy + "a" + rx + " " + ry + " 0 1 0 " + 2 * rx + " 0a" + rx + " " + ry + " 0 1 0 " + -2 * rx + " 0z";
}

function bloque(x, y, ancho, alto, radio) {
  return "M" + (x + radio) + " " + y + "h" + (ancho - 2 * radio) + "q" + radio + " 0 " + radio + " " + radio +
    "v" + (alto - 2 * radio) + "q0 " + radio + " " + -radio + " " + radio + "h" + -(ancho - 2 * radio) +
    "q" + -radio + " 0 " + -radio + " " + -radio + "v" + -(alto - 2 * radio) + "q0 " + -radio + " " + radio + " " + -radio + "z";
}

/* Reflejo de vidrio, plástico o metal, que se desvanece en los extremos */
function brillo(svg, trazo, opacidad) {
  return mancha(svg, trazo, degradado("reflejo"), opacidad || 0.35);
}

function penumbra(svg, trazo, opacidad) {
  return mancha(svg, trazo, "#000000", opacidad || 0.12);
}

/* Textura de motas irregulares repartidas dentro de un óvalo: [cx, cy, rx, ry] */
function salpicar(svg, zona, total, radio, color, opacidad) {
  for (let i = 0; i < total; i++) {
    const distancia = Math.sqrt((i + 0.5) / total);
    const x = zona[0] + zona[2] * distancia * Math.cos(i * ANGULO_AUREO);
    const y = zona[1] + zona[3] * distancia * Math.sin(i * ANGULO_AUREO);
    mancha(svg, ovalo(x, y, radio * (0.6 + (i % 3) * 0.3), radio * (0.5 + (i % 2) * 0.35)), color, opacidad);
  }
}

/* Etiqueta impresa de un envase: fondo liso, la marca y una línea fina */
function etiquetaEnvase(svg, x, y, ancho, alto, fondo, tinta) {
  mancha(svg, bloque(x, y, ancho, alto, 1.2), fondo);
  raya(svg, "M" + (x + ancho * 0.2) + " " + (y + alto * 0.4) + "h" + ancho * 0.6, tinta, 1.8, 0.9);
  raya(svg, "M" + (x + ancho * 0.3) + " " + (y + alto * 0.66) + "h" + ancho * 0.4, tinta, 0.8, 0.6);
}

/* ---------- Envases ---------- */
function dibujarBrik(svg, d) {
  pieza(svg, "M43 25l9-5v51l-9 5z", d.color1);
  penumbra(svg, "M43 25l9-5v51l-9 5z", 0.14);
  pieza(svg, "M16 25h27v51H18q-2 0-2-2z", d.color1);
  pieza(svg, "M16 25l7-12h20v12z", d.color1);
  pieza(svg, "M43 13l9 7-9 5z", d.color1);
  penumbra(svg, "M43 13l9 7-9 5z", 0.2);
  pieza(svg, "M23 13V9h20v4z", d.color1);
  pieza(svg, bloque(30, 15, 9, 6, 2), d.color2, "cilindro");
  mancha(svg, "M16.4 40h26.6v25H16.4z", d.color2);
  mancha(svg, "M43 40l8.7-4.8v25L43 65z", d.color2, 0.75);
  etiquetaEnvase(svg, 19.5, 45, 20, 15, "#FBF9F4", d.color2);
  raya(svg, "M20 70h15", d.color2, 1.4, 0.7);
  brillo(svg, "M19 27h3v46h-3z", 0.35);
}

function dibujarBotella(svg, d, nivel) {
  const contorno = "M27 10h10v12c0 7 10 9 10 19v30q0 5-5 5H22q-5 0-5-5V41c0-10 10-12 10-19z";
  mancha(svg, contorno, "#DCEBE8", 0.8);
  if (nivel === "poco") {
    mancha(svg, "M17.500 63h29v8q0 5-5 5h-19q-5 0-5-5z", d.color1);
    raya(svg, "M18 63h28", "#FFFFFF", 1, 0.8);
  } else {
    mancha(svg, "M22 31h20c3 3 5 6 5 10v30q0 5-5 5H22q-5 0-5-5V41c0-4 2-7 5-10z", d.color1);
  }
  mancha(svg, contorno, degradado("cilindro"));
  filoVidrio(svg, contorno);
  pieza(svg, bloque(25.5, 4, 13, 8, 1.5), d.color2, "cilindro");
  mancha(svg, "M17 44h30v16H17z", d.color2);
  etiquetaEnvase(svg, 21, 46, 22, 12, "#F7F1E2", d.color2);
  mancha(svg, "M17 44h30v16H17z", degradado("cilindro"), 0.6);
  brillo(svg, "M21 40q1-6 6-10v-18h2v19q-4 5-4 10v32h-4z", 0.6);
}

function dibujarBotellaVino(svg, d) {
  const cuerpo = "M27.500 6h9v19c0 7 9 9 9 19v29q0 3-3 3h-21q-3 0-3-3V44c0-10 9-12 9-19z";
  pieza(svg, cuerpo, d.color1, "cilindro");
  pieza(svg, "M27 3h10v17H27z", d.color2, "cilindro");
  raya(svg, "M27 17h10", "#E9D8A6", 0.8, 0.9);
  etiquetaEnvase(svg, 21, 47, 22, 20, "#F3ECDC", d.color2);
  mancha(svg, bloque(21, 47, 22, 20, 1.2), degradado("cilindro"), 0.6);
  brillo(svg, "M22.500 45q0-6 6-11l1.500-12v-14h1.500v14q0 10-7 17v33h-2z", 0.45);
}

function dibujarBotellaAgua(svg, d, nivel) {
  const contorno = "M26 11h12v5c0 5 8 6 8 14v8q-3 3 0 6v28q0 4-5 4H23q-5 0-5-4V44q3-3 0-6v-8c0-8 8-9 8-14z";
  mancha(svg, contorno, "#E3F1F7", 0.85);
  if (nivel === "poco") {
    mancha(svg, "M18.500 63h27v9q0 4-5 4H23q-5 0-4.500-4z", d.color1);
  } else {
    mancha(svg, "M19 29q13 3 26 0v9q-3 3 0 6v28q0 4-5 4H23q-5 0-4-4V44q3-3 0-6z", d.color1, 0.7);
  }
  mancha(svg, contorno, degradado("cilindro"), 0.7);
  filoVidrio(svg, contorno);
  pieza(svg, bloque(25.5, 4, 13, 7, 1.5), d.color2, "cilindro");
  mancha(svg, "M18.500 46h27v15h-27z", d.color2);
  etiquetaEnvase(svg, 22, 48, 20, 11, "#F8FAFB", d.color2);
  raya(svg, "M20 66q12 2 24 0M20 71q12 2 24 0M21 27q11 3 22 0", "#FFFFFF", 0.9, 0.9);
  brillo(svg, "M21.500 31q0-6 6-10v-9h2v10q-5 4-5 10v41h-3z", 0.7);
}

function dibujarLata(svg, d) {
  const cuerpo = "M17 23v49c0 5.500 30 5.500 30 0V23z";
  pieza(svg, cuerpo, d.color1, "cilindro");
  mancha(svg, "M17 58q15-3 30-9v7q-15 7-30 9z", d.color2, 0.9);
  etiquetaEnvase(svg, 22, 35, 20, 13, "#F9F6EE", d.color1);
  mancha(svg, cuerpo, degradado("cilindro"), 0.45);
  metal(svg, "M17 23v4c0 5.500 30 5.500 30 0v-4z");
  metal(svg, "M17 69v3c0 5.500 30 5.500 30 0v-3c0 5.500-30 5.500-30 0z");
  metal(svg, ovalo(32, 23, 15, 4.500));
  mancha(svg, ovalo(32, 23.500, 12, 3), "#9AA2A8", 0.7);
  metal(svg, ovalo(33, 22.800, 5, 1.700));
  brillo(svg, "M21 29h2.500v40H21z", 0.5);
}

function dibujarLataBaja(svg, d) {
  const cuerpo = "M10 55v14c0 9.500 44 9.500 44 0V55z";
  pieza(svg, cuerpo, d.color1, "cilindro");
  mancha(svg, "M10 61c0 9 44 9 44 0v7c0 9-44 9-44 0z", "#F6F0DF");
  mancha(svg, "M21 70q8-6 17 0q-9 6-17 0zM37 70l6-3.500v7z", d.color2);
  mancha(svg, "M10 61c0 9 44 9 44 0v7c0 9-44 9-44 0z", degradado("cilindro"), 0.7);
  metal(svg, ovalo(32, 55, 22, 6.500));
  mancha(svg, ovalo(32, 55.500, 18, 4.800), "#9DA5AB", 0.65);
  raya(svg, ovalo(32, 55.500, 14, 3.600), "#EDF0F2", 0.8, 0.8);
  metal(svg, ovalo(36, 55, 5, 2));
  brillo(svg, "M14 61h3v12l-3-2z", 0.55);
}

function dibujarBote(svg, d, nivel) {
  const contorno = "M18 34c0-8 6-10 10-11v-6h8v6c4 1 10 3 10 11v37q0 5-5 5H23q-5 0-5-5z";
  mancha(svg, contorno, "#E6EDEF", 0.92);
  if (nivel === "poco") {
    mancha(svg, "M18.500 63h27v8q0 5-5 5H23q-5 0-4.500-5z", d.color1);
    raya(svg, "M19 63h26", "#FFFFFF", 1, 0.8);
  } else {
    mancha(svg, "M18 36q1-6 8-8h12q7 2 8 8v35q0 5-5 5H23q-5 0-5-5z", d.color1);
  }
  mancha(svg, contorno, degradado("cilindro"));
  filoVidrio(svg, contorno);
  pieza(svg, bloque(25, 9, 14, 9, 1.5), d.color2, "cilindro");
  pieza(svg, "M28 9V5h15q2 0 2 2t-2 2z", d.color2);
  etiquetaEnvase(svg, 22, 41, 20, 22, d.color2, d.color1);
  mancha(svg, bloque(22, 41, 20, 22, 1.2), degradado("cilindro"), 0.5);
  brillo(svg, "M21.500 35h2.500v37h-2.500z", 0.6);
}

function dibujarTarro(svg, d) {
  pieza(svg, "M15 51q0-5 6-5h22q6 0 6 5v20q0 5-5 5H20q-5 0-5-5z", d.color1, "cilindro");
  etiquetaEnvase(svg, 20, 55, 24, 14, "#FBF8F1", d.color2);
  mancha(svg, bloque(20, 55, 24, 14, 1.2), degradado("cilindro"), 0.5);
  pieza(svg, bloque(17, 35, 30, 12, 2.5), d.color2, "cilindro");
  raya(svg, "M18 38h28", "#FFFFFF", 0.7, 0.5);
  brillo(svg, "M19 50h2.500v22H19z", 0.65);
}

function dibujarHuevera(svg, d, nivel) {
  const huevos = nivel === "poco" ? 2 : 4;
  pieza(svg, "M9 58l4-24q.5-3 4-3h30q3.500 0 4 3l4 24z", d.color1);
  penumbra(svg, "M13 55l3-20h32l3 20z", 0.2);
  for (let i = 0; i < huevos; i++) {
    const x = 14 + i * 12;
    pieza(svg, "M" + x + " 45c4 0 6.500 7 6.500 12s-3 8-6.500 8-6.500-3-6.500-8 2.500-12 6.500-12z", d.color2, "esfera");
  }
  pieza(svg, "M6 60q6.500-6 13 0t13 0 13 0 13 0l-3 13q-.5 3-4 3H13q-3.500 0-4-3z", d.color1);
  salpicar(svg, [32, 68, 22, 7], 26, 0.55, "#5D4A33", 0.28);
  raya(svg, "M19 61l1 14M32 61v14M45 61l-1 14", "#000000", 0.8, 0.16);
  etiquetaEnvase(svg, 21, 64.5, 22, 8, "#F6F0E1", "#8A4A2C");
}

function dibujarTarrito(svg, d, x, y) {
  pieza(svg, "M" + x + " " + (y + 4) + "h24l-3 20q-.4 2-3 2h-12q-2.600 0-3-2z", d.color1, "cilindro");
  mancha(svg, "M" + (x + 1.500) + " " + (y + 11) + "h21l-1.600 10h-17.800z", d.color2);
  etiquetaEnvase(svg, x + 6, y + 12, 12, 8, "#FBF7F3", d.color2);
  mancha(svg, "M" + (x + 1.500) + " " + (y + 11) + "h21l-1.600 10h-17.800z", degradado("cilindro"), 0.55);
  brillo(svg, "M" + (x + 3) + " " + (y + 5) + "h2.500l.5 19h-1.500z", 0.6);
  metal(svg, bloque(x - 1, y, 26, 4.500, 1.500));
  metal(svg, "M" + (x + 19) + " " + y + "l6-4 3 3-3 3z");
}

function dibujarYogur(svg, d, nivel) {
  if (nivel === "poco") {
    dibujarTarrito(svg, d, 20, 50);
    return;
  }
  dibujarTarrito(svg, d, 6, 50);
  dibujarTarrito(svg, d, 33, 50);
  dibujarTarrito(svg, d, 19.500, 24);
}

/* Agujero con el borde interior iluminado por abajo */
function dibujarOjoQueso(svg, x, y, rx, ry) {
  mancha(svg, ovalo(x, y, rx, ry), "#C8901F", 0.75);
  mancha(svg, ovalo(x + rx * 0.2, y + ry * 0.28, rx * 0.75, ry * 0.65), "#F4D778", 0.7);
}

function dibujarQueso(svg, d) {
  pieza(svg, "M7 54L40 36q13 3 18 15z", "#F6DC8C");
  pieza(svg, "M7 54l51-3v21L7 76z", d.color1);
  pieza(svg, "M52 51.500l6-.5v21l-6 .4z", d.color2);
  raya(svg, "M40 36q13 3 18 15", d.color2, 2.6);
  salpicar(svg, [30, 64, 20, 9], 34, 0.5, "#B98418", 0.32);
  salpicar(svg, [34, 47, 15, 5], 16, 0.45, "#B98418", 0.28);
  dibujarOjoQueso(svg, 20, 64, 4, 3.600);
  dibujarOjoQueso(svg, 35, 70, 2.800, 2.400);
  dibujarOjoQueso(svg, 41, 59, 3.200, 2.800);
  dibujarOjoQueso(svg, 33, 45, 3.600, 1.500);
  raya(svg, "M7 54l51-3", "#FFF2C0", 0.9, 0.8);
}

function dibujarPastilla(svg, d) {
  pieza(svg, "M7 58l9-10h42l-9 10z", "#F5E9AE");
  pieza(svg, "M49 58l9-10v17l-9 11z", d.color1);
  penumbra(svg, "M49 58l9-10v17l-9 11z", 0.16);
  pieza(svg, "M7 58h42v18H7z", d.color1);
  mancha(svg, "M19 58.800h18v16.400H19z", d.color2);
  mancha(svg, "M19 58l9-10h18l-9 10z", d.color2, 0.75);
  etiquetaEnvase(svg, 21.5, 61.5, 13, 11, "#F9F3DC", d.color2);
  raya(svg, "M10 66.500h6M40 66.500h6", "#A67F24", 0.8, 0.7);
  brillo(svg, "M9 60h38v2.500H9z", 0.4);
}

function dibujarMacarronesDentro(svg, d) {
  raya(svg, "M25 52q4-6 8-3M33 55q4-6 8-3M24 61q4-6 8-3M33 64q4-6 8-3M27 68q4-5 7-2", d.color2, 4);
  raya(svg, "M26 51q3-4 6-2.500M34 54q3-4 6-2.500M25 60q3-4 6-2.500M34 63q3-4 6-2.500", "#FFF3C8", 1, 0.8);
}

function dibujarLentejasDentro(svg, d) {
  mancha(svg, bloque(23, 49, 18, 19, 6), "#5E3A18", 0.55);
  salpicar(svg, [32, 59, 8, 9], 34, 2, d.color2);
  salpicar(svg, [31, 57, 7, 8], 12, 0.7, "#F2D9AE", 0.6);
}

function dibujarGranosDentro(svg, d) {
  mancha(svg, bloque(23, 49, 18, 19, 6), d.color2);
  salpicar(svg, [32, 59, 8, 9], 30, 1.1, "#FFFFFF", 0.45);
  salpicar(svg, [32.8, 60, 8, 8.5], 22, 0.9, TINTA, 0.18);
}

/* El color del contenido decide lo que se ve por la ventana de la bolsa */
const CONTENIDO_PAQUETE = { "#F0B429": dibujarMacarronesDentro, "#9A5B2E": dibujarLentejasDentro };

function dibujarPaquete(svg, d) {
  pieza(svg, "M18 18h28l-1.500 6q4 24 4 47 0 5-5 5h-23q-5 0-5-5 0-23 4-47z", d.color1, "cilindro");
  pieza(svg, "M17 11l3.500 1.500L24 11l4 1.500 4-1.500 4 1.500 4-1.500 3.500 1.500L47 11l-1 8H18z", d.color1);
  penumbra(svg, "M18 17h28v2H18z", 0.2);
  etiquetaEnvase(svg, 22, 26, 20, 15, "#FAF6EB", d.color1);
  mancha(svg, bloque(22, 46, 20, 25, 8), "#F5ECD8");
  const dibujarContenido = CONTENIDO_PAQUETE[d.color2] || dibujarGranosDentro;
  dibujarContenido(svg, d);
  brillo(svg, "M24 50q1-3 4-3.500l-1 22h-3z", 0.45);
  brillo(svg, "M19.500 27h2l-1.500 46h-2z", 0.4);
}

function dibujarCaja(svg, d) {
  pieza(svg, "M44 23l9-5v52l-9 6z", d.color1);
  penumbra(svg, "M44 23l9-5v52l-9 6z", 0.18);
  pieza(svg, "M13 23l9-5h31l-9 5z", d.color1);
  pieza(svg, "M13 23h31v53H15q-2 0-2-2z", d.color1);
  etiquetaEnvase(svg, 17, 28, 23, 14, "#F9F3E4", d.color1);
  if (d.marca) {
    const letra = anadirSvg(svg, "text", {
      x: 28.500, y: 68, fill: d.color2, "font-size": 28, "font-weight": 600, "text-anchor": "middle"
    });
    letra.textContent = d.marca;
    return;
  }
  pieza(svg, ovalo(23, 58, 6, 5.500), d.color2, "esfera");
  pieza(svg, ovalo(34, 62, 6.500, 6), d.color2, "esfera");
  pieza(svg, ovalo(26, 68, 6, 5), d.color2, "esfera");
  salpicar(svg, [28, 63, 10, 8], 16, 0.55, "#4A2A10", 0.55);
}

function dibujarTableta(svg, d) {
  pieza(svg, bloque(17, 20, 30, 56, 2), d.color2);
  raya(svg, "M27 22v22M37 22v22M18 31h28M18 42h28", "#2B1707", 1.200, 0.5);
  raya(svg, "M20 23.500h5M30 23.500h5M40 23.500h4M20 33.500h5M30 33.500h5M40 33.500h4", "#FFFFFF", 0.9, 0.4);
  metal(svg, "M17 45l5 3 5-3 5 3 5-3 5 3 5-3v4H17z");
  pieza(svg, "M17 49h30v24q0 3-3 3H20q-3 0-3-3z", d.color1);
  etiquetaEnvase(svg, 21, 55, 22, 14, "#F8EFD8", d.color1);
}

/* ---------- Pan ---------- */
function dibujarBarraPan(svg, d) {
  const cuerpo = "M9 70C6 61 36 24 47 19q9-3 10 4 1 5-4 11L24 73q-5 5-10 3-4-2-5-6z";
  pieza(svg, cuerpo, d.color1);
  penumbra(svg, "M18 75q4 0 7-3l28-38q5-6 4-11-5 14-39 52z", 0.22);
  const cortes = ["M20 62q9-1 13-9q-9 1-13 9z", "M30 50q9-1 13-9q-9 1-13 9z", "M40 37q8-1 11-8q-8 0-11 8z"];
  for (let i = 0; i < cortes.length; i++) {
    pieza(svg, cortes[i], d.color2);
  }
  raya(svg, "M20 62q4-8 13-9M30 50q4-8 13-9M40 37q3-7 11-8", "#8A4E16", 1.1, 0.65);
  salpicar(svg, [30, 53, 9, 9], 22, 0.6, "#FFF4DC", 0.55);
  salpicar(svg, [40, 42, 8, 8], 12, 0.6, "#7C4312", 0.35);
  brillo(svg, "M13 65q7-17 32-41 4-3 7-3-20 17-36 46z", 0.3);
}

function dibujarMolde(svg, d) {
  pieza(svg, "M40 42q6-10 15-5t3 14v20l-9 5H40z", "#BE8648");
  pieza(svg, "M8 52q-3-14 11-15h24q14 1 11 15l-1 2v20q0 2-2 2H11q-2 0-2-2V54z", d.color1);
  pieza(svg, "M12 52q-2-10 8-11h22q10 1 8 11l-1 2v18H13V54z", "#F6E4BB");
  salpicar(svg, [31, 49, 17, 7], 26, 0.55, "#B08A4C", 0.45);
  mancha(svg, "M9 57h45v14H9z", "#EAF2F6", 0.35);
  mancha(svg, "M9 58h45v11H9z", d.color2);
  etiquetaEnvase(svg, 19, 59.5, 25, 8, "#F7F9FB", d.color2);
  raya(svg, "M47 40q6 6 5 14M52 38q5 6 4 13", "#7E5220", 0.8, 0.5);
  metal(svg, bloque(55, 47, 3, 7, 1));
  brillo(svg, "M12 40q4-2 8-2l-5 36h-3z", 0.45);
}

function dibujarBollo(svg, d) {
  pieza(svg, "M8 67c0-17 12-26 24-26s24 9 24 26q0 9-24 9T8 67z", d.color1, "esfera");
  penumbra(svg, "M8 66q3 6 24 6t24-6v1q0 9-24 9T8 67z", 0.18);
  raya(svg, "M19 51q-3 8-1 15M31 45q-3 11-1 22M43 49q2 8 0 17", d.color2, 2.600, 0.75);
  salpicar(svg, [32, 55, 19, 11], 30, 0.6, "#8A4E14", 0.32);
  salpicar(svg, [29, 51, 14, 8], 14, 0.55, "#FFF4D2", 0.8);
}

/* ---------- Carne ---------- */
function dibujarBandeja(svg, d) {
  pieza(svg, "M5 59h54l-5 14q-1 3-4 3H14q-3 0-4-3z", d.color2);
  const carne = "M10 59c0-10 10-16 18-11 4-7 16-7 19 1 6 0 9 5 7 10z";
  pieza(svg, carne, d.color1, "esfera");
  salpicar(svg, [32, 53, 18, 5], 26, 0.7, "#5A100C", 0.28);
  raya(svg, "M16 55q3-5 7-3t6-3M31 52q4-4 7-1t7-1M23 58q4-3 7-1M43 57q3-2 7 0", "#FBE6DC", 0.9, 0.8);
  pieza(svg, bloque(3.500, 57, 57, 5, 2), d.color2);
  brillo(svg, "M13 58q1-8 12-11L16 59zM35 47l6-1-15 13h-6z", 0.55);
  mancha(svg, bloque(29, 63.500, 22, 10, 1), "#FBFBF9");
  raya(svg, "M32 66v5M34 66v5M35.500 66v5M38 66v5M39.500 66v5", TINTA, 0.8, 0.8);
  raya(svg, "M43 67h5M43 70h5", "#B03A2E", 1.2);
}

function dibujarRodaja(svg, d, x, y, radio) {
  pieza(svg, ovalo(x, y, radio, radio), d.color1, "esfera");
  salpicar(svg, [x, y, radio - 2.500, radio - 2.500], Math.round(radio), 1.05, d.color2, 0.9);
  salpicar(svg, [x + 0.8, y + 0.6, radio - 2, radio - 2], 9, 0.5, "#6E140E", 0.4);
  raya(svg, ovalo(x, y, radio - 0.8, radio - 0.8), "#6B2012", 1, 0.45);
}

function dibujarEmbutido(svg, d) {
  pieza(svg, "M13 40q-4-7 3-11t13 3l25 21q6 6 1 12t-13 2L17 49q-4-3-4-9z", d.color1);
  penumbra(svg, "M17 47l25 20q8 4 13-2-3 11-13 3L17 49z", 0.28);
  salpicar(svg, [32, 47, 15, 7], 22, 0.8, d.color2, 0.5);
  brillo(svg, "M17 35q3-5 8-2l24 20q-5-1-9-3z", 0.4);
  raya(svg, "M16 29q-3-1-4-5", "#B99A68", 1.2);
  raya(svg, "M24 33l-8 10M43 49l-8 11", "#EFE2CF", 1.4, 0.7);
  dibujarRodaja(svg, d, 22, 65, 11);
  dibujarRodaja(svg, d, 39, 68, 8);
}

/* ---------- Congelados ---------- */
function dibujarGuisantesDentro(svg, d) {
  const puntos = [[27, 52], [35, 50], [39, 57], [31, 59], [25, 61], [34, 66], [41, 64], [28, 67]];
  for (let i = 0; i < puntos.length; i++) {
    pieza(svg, ovalo(puntos[i][0], puntos[i][1], 4, 4), d.color2, "esfera");
  }
}

function dibujarCroquetasDentro(svg, d) {
  raya(svg, "M25 54l9-4M30 66l10-3M34 58l9-3", d.color2, 7.500).setAttribute("stroke-linecap", "round");
  raya(svg, "M26 52.500l7-3M31 64.500l8-2.500M35 56.500l7-2.500", "#EBC376", 2, 0.8);
  salpicar(svg, [33, 59, 10, 9], 22, 0.55, "#7A4510", 0.35);
}

function dibujarGambasDentro(svg, d) {
  raya(svg, "M36 49q-12-1-11 8t10 6M41 57q-10 0-9 7t9 5", d.color2, 5);
  raya(svg, "M29 51l3 3M26 57h4M29 62l3-2M35 61l2 2", "#FFF1EA", 0.9, 0.85);
  raya(svg, "M36 49l5-3M36 49l6 1M41 69l4 2M41 69l3 4", d.color2, 1.4);
}

const CONTENIDO_BOLSA = { "#C98532": dibujarCroquetasDentro, "#F4846B": dibujarGambasDentro };

function dibujarBolsaCongelado(svg, d) {
  pieza(svg, "M15 21h34l-2.500 6q6 24 6.500 44 0 5-5 5H16q-5 0-5-5 .5-20 6.500-44z", d.color1, "cilindro");
  pieza(svg, "M14 14h36l-1.500 8h-33z", d.color1);
  raya(svg, "M19 15v6M24 15v6M29 15v6M34 15v6M39 15v6M44 15v6", "#FFFFFF", 0.8, 0.55);
  etiquetaEnvase(svg, 19, 28, 26, 12, "#F8F9F9", d.color1);
  mancha(svg, ovalo(32, 59, 15.500, 14), "#EEF4F6");
  const dibujarContenido = CONTENIDO_BOLSA[d.color2] || dibujarGuisantesDentro;
  dibujarContenido(svg, d);
  salpicar(svg, [32, 68, 19, 6], 30, 0.7, "#FFFFFF", 0.65);
  brillo(svg, "M18 28h3q-5 24-4 44h-3q0-22 4-44z", 0.55);
}

function dibujarPepperoni(svg, x, y) {
  pieza(svg, ovalo(x, y, 4.600, 4.300), "#A93423", "esfera");
  raya(svg, ovalo(x, y, 4.200, 3.900), "#6E170D", 0.8, 0.7);
  salpicar(svg, [x, y, 2.800, 2.600], 5, 0.55, "#E7A287", 0.8);
}

function dibujarPizza(svg, d) {
  pieza(svg, ovalo(32, 52, 25, 24), d.color1, "esfera");
  salpicar(svg, [32, 52, 24.500, 23.500], 46, 0.9, "#8A4A12", 0.28);
  mancha(svg, ovalo(32, 52, 20.500, 19.800), "#B53C26");
  mancha(svg, "M32 34q9-1 12 6 8 4 5 13 1 9-9 11-5 6-13 2-10 0-10-10-6-7 1-13 1-9 14-9z", d.color2);
  salpicar(svg, [32, 52, 16, 15], 24, 1.500, "#C77A1E", 0.35);
  salpicar(svg, [31, 51, 15, 14], 18, 1.200, "#FFF0BE", 0.6);
  const rodajas = [[25, 44], [40, 46], [31, 54], [23, 60], [39, 62]];
  for (let i = 0; i < rodajas.length; i++) {
    dibujarPepperoni(svg, rodajas[i][0], rodajas[i][1]);
  }
  mancha(svg, "M33 42q5-3 6 1-4 3-6-1zM27 68q1-5 6-4-1 5-6 4zM45 54q4-1 4 3-4 2-4-3z", "#3F6B25");
  raya(svg, "M32 29v46M12 40l40 24M52 40L12 64", "#7A3E10", 0.600, 0.35);
}

function dibujarTarrina(svg, d) {
  pieza(svg, "M12 44h40l-5 29q-.5 3-4 3H21q-3.500 0-4-3z", d.color1, "cilindro");
  mancha(svg, "M13.500 53h37l-2.400 15h-32.200z", d.color2);
  etiquetaEnvase(svg, 20, 55, 24, 11, "#FAF3E4", d.color2);
  mancha(svg, "M13.500 53h37l-2.400 15h-32.200z", degradado("cilindro"), 0.6);
  pieza(svg, bloque(9, 36, 46, 10, 3), d.color2, "cilindro");
  brillo(svg, bloque(13, 37.500, 22, 2.500, 1.200), 0.6);
  salpicar(svg, [32, 45.500, 21, 2], 22, 0.600, "#FFFFFF", 0.75);
}

/* ---------- Limpieza e higiene ---------- */
function dibujarBidon(svg, d) {
  pieza(svg, "M12 34q0-8 8-8h7v-6h14v6l4 2q7 3 7 11v32q0 5-5 5H17q-5 0-5-5z", d.color1, "cilindro");
  pieza(svg, "M40 33q9 1 9 10v8q0 3-3.500 3t-3.500-3v-7q0-3-4-3-3 0-3-2.500 0-5.500 5-5.500z", "#E4EBEF");
  pieza(svg, bloque(26, 10, 16, 11, 2), d.color2, "cilindro");
  raya(svg, "M29.500 12v7M34 12v7M38.500 12v7", "#000000", 0.7, 0.25);
  etiquetaEnvase(svg, 17, 49, 27, 21, "#F7F8F8", d.color1);
  mancha(svg, "M17 65h27v3.800q0 1.200-1.200 1.200H18.200q-1.200 0-1.200-1.200z", d.color2);
  brillo(svg, "M15.500 36h3v36h-3z", 0.5);
}

function dibujarBotellaLejia(svg, d) {
  pieza(svg, "M17 40c0-9 7-11 12-13V15h11v12c4 2 8 5 8 12v32q0 5-5 5H22q-5 0-5-5z", d.color1, "cilindro");
  raya(svg, "M29 19h11M29 23h11", "#000000", 0.7, 0.25);
  pieza(svg, bloque(27, 6, 15, 10, 2), d.color2, "cilindro");
  etiquetaEnvase(svg, 19, 45, 27, 22, "#F8F6EE", d.color2);
  mancha(svg, "M23 57l4-7 4 7z", d.color2, 0.9);
  raya(svg, "M33 55h10M33 59h8", TINTA, 0.8, 0.55);
  brillo(svg, "M20.500 38h3v35h-3z", 0.55);
}

function dibujarEsponja(svg, d) {
  pieza(svg, "M7 60l8-8h42l-8 8z", d.color2);
  pieza(svg, "M49 60l8-8v16l-8 8z", d.color1);
  penumbra(svg, "M49 60l8-8v16l-8 8z", 0.18);
  pieza(svg, "M7 60h42v16H9q-2 0-2-2z", d.color1);
  pieza(svg, "M7 58h42v6H7z", d.color2);
  salpicar(svg, [28, 70, 19, 5], 30, 0.9, "#9C760C", 0.45);
  salpicar(svg, [32, 55.500, 22, 3], 28, 0.7, "#0F3F1E", 0.5);
  salpicar(svg, [31, 55, 21, 3], 16, 0.55, "#D4EFD9", 0.6);
}

function dibujarUnRollo(svg, d, x, y, ancho, alto) {
  const medio = ancho / 2;
  const cuerpo = "M" + x + " " + y + "v" + alto + "c0 6 " + ancho + " 6 " + ancho + " 0v" + -alto + "z";
  pieza(svg, cuerpo, d.color1, "cilindro");
  pieza(svg, ovalo(x + medio, y, medio, 6), d.color1);
  raya(svg, ovalo(x + medio, y, medio * 0.7, 4), "#000000", 0.5, 0.14);
  pieza(svg, ovalo(x + medio, y, medio * 0.380, 2.600), d.color2);
  mancha(svg, ovalo(x + medio, y + 0.700, medio * 0.250, 1.500), "#4A3220", 0.8);
}

function dibujarRollo(svg, d) {
  dibujarUnRollo(svg, d, 31, 36, 26, 28);
  dibujarUnRollo(svg, d, 7, 48, 33, 24);
  raya(svg, "M12 59q11 4 23 0M12 66q11 4 23 0", "#8497A6", 0.8, 0.45);
  pieza(svg, "M40 53q6 1 8 6v14q-5-3-8 0z", d.color1);
}

function dibujarTubo(svg, d) {
  pieza(svg, "M19 18h26l-4.500 46h-17z", d.color1, "cilindro");
  mancha(svg, "M20.500 32q12 8 23-1l-1.300 13q-10 7-20.300 0z", d.color2);
  raya(svg, "M25 51h14", d.color2, 1.800);
  raya(svg, "M27 56h10", d.color2, 0.9, 0.7);
  pieza(svg, bloque(18, 12, 28, 7, 1.200), d.color1);
  raya(svg, "M22 13.500v4M27 13.500v4M32 13.500v4M37 13.500v4M42 13.500v4", "#000000", 0.7, 0.25);
  pieza(svg, bloque(23, 63, 18, 13, 2), d.color2, "cilindro");
  raya(svg, "M27 66v7M31 66v7M35 66v7", "#FFFFFF", 0.7, 0.35);
  brillo(svg, "M23 21h3l1.500 40h-2z", 0.6);
}

function dibujarSpray(svg, d) {
  pieza(svg, "M20 36q0-6 6-8h12q6 2 6 8v36q0 4-4 4H24q-4 0-4-4z", d.color1, "cilindro");
  etiquetaEnvase(svg, 20, 44, 24, 24, d.color2, d.color1);
  mancha(svg, "M20 44h24v24H20z", degradado("cilindro"), 0.7);
  metal(svg, "M25 28q0-7 7-7t7 7z");
  pieza(svg, bloque(27, 12, 11, 10, 2), "#E4E8EA", "cilindro");
  pieza(svg, "M27 15h-5v4h5z", "#5E686F");
  brillo(svg, "M23 34h2.500v39H23z", 0.6);
}

function dibujarUnCepillo(svg, mango, cerdas) {
  pieza(svg, "M27 62L14 15l7-2 12 49z", mango);
  pieza(svg, "M12 11l10-3 4 14-6 2z", mango);
  pieza(svg, "M22 9l6-1.700 3.500 12-6 1.700z", cerdas);
  raya(svg, "M24 12l5-1.400M25 15l5-1.400M26 18l5-1.400", "#4A5B66", 0.6, 0.6);
}

function dibujarCepillo(svg, d) {
  dibujarUnCepillo(svg, d.color1, d.color2);
  const reflejado = anadirSvg(svg, "g", { transform: "translate(62 0) scale(-1 1)" });
  dibujarUnCepillo(reflejado, "#C9728F", d.color2);
  mancha(svg, "M17 50h30l-3 23q-.5 3-3.500 3h-17q-3 0-3.500-3z", "#CFE4EC", 0.8);
  mancha(svg, "M17 50h30l-3 23q-.5 3-3.500 3h-17q-3 0-3.500-3z", degradado("cilindro"), 0.7);
  filoVidrio(svg, "M17 50h30l-3 23q-.5 3-3.500 3h-17q-3 0-3.500-3z");
  brillo(svg, "M21 52h4l-1.500 22h-2z", 0.8);
}

function dibujarFrasco(svg, d) {
  pieza(svg, "M19 52q0-7 8-8h10q8 1 8 8v19q0 5-5 5H24q-5 0-5-5z", d.color1, "cilindro");
  etiquetaEnvase(svg, 22, 55, 20, 14, "#F9F4E9", d.color1);
  metal(svg, "M27 38h10v7H27z");
  pieza(svg, "M25 22q0-4 4-4h6q4 0 4 4v17H25z", d.color2, "cilindro");
  brillo(svg, "M21.500 52h2.500v20h-2.500z", 0.65);
}

/* ---------- Farmacia y mascotas ---------- */
function dibujarCajaMedicina(svg, d) {
  pieza(svg, "M8 52l8-8h42l-8 8z", d.color1);
  pieza(svg, "M50 52l8-8v24l-8 8z", d.color1);
  penumbra(svg, "M50 52l8-8v24l-8 8z", 0.16);
  pieza(svg, "M8 52h42v24H10q-2 0-2-2z", d.color1);
  mancha(svg, "M8.400 67h41.200v5H8.400z", d.color2);
  mancha(svg, "M15 55.500h5v3.500h3.500v5H20v3h-5v-3h-3.500v-5H15z", d.color2);
  raya(svg, "M28 57.500h17", "#3D4A53", 2);
  raya(svg, "M28 62.500h11", "#3D4A53", 0.9, 0.7);
  mancha(svg, "M20 52l8-8h8l-8 8z", d.color2, 0.85);
}

function dibujarLlama(svg) {
  mancha(svg, "M32 49q3 7 7 10t2 9q-3 6-9 6t-9-6q-2-5 3-10 0 4 3 4-2-8 3-13z", "#C9601C");
  mancha(svg, "M32 61q5 4 4 8-1 4-4 4t-4-4q-1-4 4-8z", "#E7B046");
}

/* Silueta de gato como logotipo del saco */
function dibujarGato(svg, d) {
  mancha(svg, "M23 56l1-10 6 5h4l6-5 1 10q3 4 1 8-3 8-10 8t-10-8q-2-4 1-8z", d.color2);
}

const EMBLEMA_SACO = { "#E8671C": dibujarLlama };

function dibujarSaco(svg, d) {
  pieza(svg, "M19 24q-9 14-10 34-1 18 8 18h30q9 0 8-18-1-20-10-34z", d.color1, "cilindro");
  pieza(svg, "M16 12l5 2 5-2 6 2 6-2 5 2 5-2-3 13H19z", d.color1);
  pieza(svg, bloque(17, 22, 30, 5, 2), "#DDCCA8");
  raya(svg, "M20 24.500h24", "#8C7446", 0.7, 0.8);
  raya(svg, "M22 36h20", "#F7F0DE", 2.2);
  raya(svg, "M26 41h12", "#F7F0DE", 0.9, 0.75);
  mancha(svg, ovalo(32, 59, 15, 15), "#F5EEDD");
  const dibujarEmblema = EMBLEMA_SACO[d.color2] || dibujarGato;
  dibujarEmblema(svg, d);
  raya(svg, "M18 33q-5 14-5 30M46 33q5 12 5 28", "#000000", 0.8, 0.16);
}

/* ---------- Fruta y verdura ---------- */
function dibujarManzana(svg, d) {
  pieza(svg, "M32 42c-8-7-24-3-24 13 0 13 9 21 16 21 4 0 5-2 8-2s4 2 8 2c7 0 16-8 16-21 0-16-16-20-24-13z", d.color1, "esfera");
  salpicar(svg, [34, 63, 17, 10], 20, 0.55, "#F6D46A", 0.45);
  mancha(svg, ovalo(32, 42.500, 6, 2), "#000000", 0.2);
  raya(svg, "M32 43q-1-8 3-14", "#5E3D20", 2);
  pieza(svg, "M35 34q6-11 17-7-5 11-17 7z", d.color2);
  raya(svg, "M36 33.500q7-4 13-5.500", "#CBE0A0", 0.6, 0.8);
  brillo(svg, "M15 56q0-9 9-11-5 5-5 13 0 5 2 9-6-5-6-11z", 0.5);
}

function dibujarPlatano(svg, d) {
  pieza(svg, "M15 28q2 22 18 29 11 5 24 1-6 14-24 11Q12 63 10 31z", d.color1);
  penumbra(svg, "M13 40q2 20 22 25 12 3 20-5-5 12-22 9Q16 64 13 40z", 0.14);
  pieza(svg, "M13 34q-5 26 10 36t31 1q-8 9-24 5C11 71 3 52 8 33z", d.color1);
  raya(svg, "M11 40q-1 22 15 30t26 2M13 33q3 20 18 26t24 0", "#8F6E12", 0.7, 0.55);
  salpicar(svg, [24, 64, 11, 8], 10, 0.5, "#5E3F0C", 0.4);
  brillo(svg, "M17 38q3 17 17 22l-4 .5Q18 52 17 38z", 0.55);
  pieza(svg, "M8 33l1-9 6-1 1 8z", d.color2);
  mancha(svg, "M8.800 25.500l6-1v2.500l-6 .5z", "#3E2C08", 0.7);
  pieza(svg, "M54 71l5-3 1 3-4 3z", d.color2);
  pieza(svg, "M57 58l4-1v4l-5 1z", d.color2);
}

function dibujarFrutaRedonda(svg, color, cx, cy, radio) {
  pieza(svg, ovalo(cx, cy, radio, radio), color, "esfera");
  brillo(svg, ovalo(cx - radio * 0.420, cy - radio * 0.400, radio * 0.200, radio * 0.280), 0.4);
}

function dibujarCitrico(svg, d) {
  dibujarFrutaRedonda(svg, d.color1, 32, 55, 21);
  salpicar(svg, [32, 55, 19.500, 19.500], 60, 0.55, "#7A4300", 0.2);
  salpicar(svg, [29, 51, 14, 13], 26, 0.45, "#FFF3C4", 0.4);
  mancha(svg, ovalo(32, 36.500, 3, 1.800), "#56701E");
  pieza(svg, "M33 35q6-13 19-9-6 13-19 9z", d.color2);
  raya(svg, "M35 34q8-5 14-7", "#C2DC98", 0.700);
}

function dibujarTomate(svg, d) {
  pieza(svg, "M32 40c5-3 14-3 19 3s7 14 3 22-12 11-22 11-18-3-22-11-2-16 3-22 14-6 19-3z", d.color1, "esfera");
  raya(svg, "M20 46q-6 10-2 22M44 46q6 10 2 22", "#7E140A", 0.8, 0.2);
  brillo(svg, "M16 53q1-9 11-11-8 6-8 15z", 0.65);
  pieza(svg, "M32 42l-3-7-1 6-11-1 9 5-6 6 10-3 2 6 3-6 10 3-6-6 9-5-11 1-1-6z", d.color2);
  raya(svg, "M31.500 38q1-6 5-8", d.color2, 2.200);
}

function dibujarPatata(svg, d) {
  pieza(svg, "M30 40q14-8 24 2t2 20q-8 9-18 3-14-5-14-12t6-13z", d.color1, "esfera");
  salpicar(svg, [42, 53, 15, 12], 28, 0.6, "#6B4620", 0.35);
  pieza(svg, "M8 66q-2-13 13-15 13-2 20 7t-2 15q-9 6-19 2T8 66z", d.color1, "esfera");
  salpicar(svg, [25, 64, 15, 9], 28, 0.6, "#6B4620", 0.35);
  salpicar(svg, [22, 62, 12, 8], 12, 0.5, "#F2DDB4", 0.5);
  const ojos = [[19, 66], [28, 60], [34, 70], [43, 47], [49, 58]];
  for (let i = 0; i < ojos.length; i++) {
    raya(svg, "M" + (ojos[i][0] - 2) + " " + ojos[i][1] + "q2 1.600 4 0", d.color2, 1.200, 0.85);
  }
}

function dibujarCebolla(svg, d) {
  pieza(svg, "M32 29q1 10 8 15 15 7 15 18 0 13-23 13T9 62q0-11 15-18 7-5 8-15z", d.color1, "esfera");
  raya(svg, "M32 36q-4 8-12 15t-3 21M32 36q4 8 12 15t3 21M32 36q-1 20 0 39M32 38q-11 12-17 22M32 38q11 12 17 22", d.color2, 0.8, 0.7);
  raya(svg, "M26 46q-7 9-7 20M38 46q7 9 7 20", "#FCE3B4", 0.7, 0.65);
  raya(svg, "M32 30l-3-9M32 30l2-11M32 30l6-7", d.color2, 1.600);
  raya(svg, "M28 75l-3 4M32 76v3M36 75l3 4M30 75.500l-1 3.500", "#7A5A34", 0.8);
  brillo(svg, "M15 61q1-9 11-14-6 8-5 22-5-3-6-8z", 0.4);
}

function dibujarUnaZanahoria(svg, d) {
  pieza(svg, "M11 76q-3-3 2-10l22-30q5-6 12-1t1 12L22 71q-6 7-11 5z", d.color1);
  raya(svg, "M22 59l6 3M29 49l7 4M38 40l6 5M17 68l4 2M34 44l3 1.500M26 55l2 1M45 47l-5-2M33 59l-4-1.500", "#8A3A00", 0.7, 0.45);
  brillo(svg, "M15 68l22-30q3-3 6-3L20 66z", 0.45);
}

function dibujarZanahoria(svg, d) {
  raya(svg, "M44 38q2-14-5-22M45 38q8-10 16-12M44 39q6-18 14-23M44 38l-6-18", d.color2, 2.400);
  salpicar(svg, [48, 22, 13, 9], 30, 1.500, d.color2);
  salpicar(svg, [47, 21, 12, 8], 12, 0.900, "#A8CE62", 0.7);
  dibujarUnaZanahoria(svg, d);
  const grupo = anadirSvg(svg, "g", { transform: "translate(21 20) scale(.72)" });
  dibujarUnaZanahoria(grupo, d);
}

function dibujarLechuga(svg, d) {
  pieza(svg, "M9 62q-8-9 2-16-2-11 10-11 4-10 14-6 11-5 15 6 12 2 9 13 8 8-2 15-3 13-25 13T9 62z", "#4F8230", "esfera");
  pieza(svg, "M14 63q-5-9 4-13 0-12 11-9 6-8 14 0 11 0 8 12 6 8-3 13-5 10-18 10T14 63z", d.color1, "esfera");
  pieza(svg, "M21 67q-2-14 8-19 4-6 9 0 9 5 7 19-5 9-13 9t-11-9z", d.color2, "esfera");
  raya(svg, "M32 74V52M32 67l-8-9M32 62l8-8M32 72l-9-3M32 70l10-4M14 52q8 2 11 12M52 50q-8 4-9 14M30 35q4 5 3 11M16 43l8 6M47 40l-6 8", "#EAF5CF", 0.9, 0.85);
  raya(svg, "M10 56q5 3 6 9M20 39q4 2 5 7M45 36q-2 5 0 8M54 57q-5 2-6 8", "#24480F", 0.8, 0.35);
}

function dibujarUnaFresa(svg, d, cx, cy, escala) {
  const grupo = anadirSvg(svg, "g", { transform: "translate(" + cx + " " + cy + ") scale(" + escala + ")" });
  pieza(grupo, "M0-14c9-4 19 0 17 10S7 19 0 19-15 6-17-4s8-14 17-10z", d.color1, "esfera");
  const semillas = [[-9, -4], [0, -6], [9, -4], [-5, 3], [5, 3], [0, 11], [-10, 5], [10, 5], [0, 1], [-4, -2], [4, -2], [-4, 9], [4, 9]];
  for (let i = 0; i < semillas.length; i++) {
    mancha(grupo, ovalo(semillas[i][0], semillas[i][1], 0.800, 1.200), "#6E0A10", 0.45);
    mancha(grupo, ovalo(semillas[i][0], semillas[i][1] - 0.300, 0.500, 0.800), "#F5D88A");
  }
  brillo(grupo, "M-13-3q0-8 9-9-5 5-5 11z", 0.6);
  pieza(grupo, "M0-12l-12-6 8 0-1-7 6 5 5-6 0 8 9-1-9 8-3-3z", d.color2);
}

function dibujarFresa(svg, d) {
  dibujarUnaFresa(svg, d, 43, 53, 0.850);
  dibujarUnaFresa(svg, d, 23, 57, 1);
}

function dibujarAguacate(svg, d) {
  pieza(svg, "M32 27c8 0 10 10 12 17 3 8 10 12 10 19 0 9-10 13-22 13s-22-4-22-13c0-7 7-11 10-19 2-7 4-17 12-17z", d.color1, "esfera");
  salpicar(svg, [32, 55, 20, 20], 40, 0.6, "#1D2E0C", 0.35);
  pieza(svg, "M32 32c5 0 7 9 9 15 3 7 8 10 8 16 0 7-8 10-17 10s-17-3-17-10c0-6 5-9 8-16 2-6 4-15 9-15z", d.color2);
  pieza(svg, ovalo(32, 61, 9.500, 9.500), "#7E4E24", "esfera");
}

function dibujarFruta(svg, d) {
  dibujarFrutaRedonda(svg, d.color1, 32, 56, 20);
  salpicar(svg, [32, 56, 18, 18], 24, 0.5, "#FFF0C0", 0.35);
  raya(svg, "M32 37q0-7 5-11", "#5E3D20", 2);
  pieza(svg, "M33 35q-7-12-19-7 7 12 19 7z", d.color2);
}

function dibujarPescado(svg, d) {
  pieza(svg, "M42 58l18-14q-6 14 0 28z", d.color1);
  pieza(svg, "M3 58q10-19 28-19 13 0 20 19-7 18-20 18Q13 76 3 58z", d.color1, "esfera");
  mancha(svg, "M7 62q10 11 24 11 11 0 17-11-14 5-24 4T7 62z", d.color2, 0.9);
  raya(svg, "M21 45q8 13 0 26M31 52q4 5 0 10M38 50q4 5 0 10M31 63q4 4 0 8", "#1F3642", 1, 0.35);
  mancha(svg, ovalo(13, 54, 2.800, 2.800), "#FFFFFF");
  mancha(svg, ovalo(13, 54, 1.500, 1.500), TINTA);
  pieza(svg, "M25 40q8-11 18 1-9-2-18-1z", d.color1);
}

/* Un muslo: la carne arriba a la derecha y el hueso asomando abajo */
function dibujarMuslo(svg, d) {
  raya(svg, "M24 62L13 71", d.color2, 6);
  mancha(svg, ovalo(10, 70, 4.200, 4.200), d.color2);
  mancha(svg, ovalo(14, 73, 3.600, 3.600), d.color2);
  pieza(svg, "M20 62q-2-6 6-12 8-18 23-15 14 4 11 20-3 17-21 17-6 8-14 4t-5-14z", d.color1, "esfera");
  salpicar(svg, [41, 52, 15, 13], 20, 0.7, "#6E3A0C", 0.35);
  brillo(svg, "M31 48q5-11 17-10-10 4-13 14z", 0.5);
}

/* El montón de comida, lo que lo distingue y el cuenco por delante */
function dibujarCuenco(svg, d, adornar) {
  pieza(svg, "M9 56q3-17 23-17t23 17z", d.color2, "esfera");
  adornar(svg);
  pieza(svg, "M5 54h54q-2 17-15 21-12 3-24 0Q7 71 5 54z", d.color1, "cilindro");
  raya(svg, "M6 55h52", "#FFFFFF", 1.500, 0.5);
}

function ponerLegumbres(svg) {
  salpicar(svg, [32, 49, 18, 6], 30, 2, "#6B3F14", 0.85);
  salpicar(svg, [30, 48, 15, 5], 12, 1.400, "#E0B25C");
}

function ponerPasta(svg) {
  raya(svg, "M14 52q8-12 16-3t18-2M18 47q8-9 15-1t16 4M24 44q8-6 16 2M15 54q10-5 18 0t17-1", "#C98A12", 1.800);
  salpicar(svg, [32, 47, 11, 5], 7, 1.700, "#C23B22");
}

function ponerArroz(svg) {
  salpicar(svg, [32, 49, 18, 7], 45, 1, "#B9A877", 0.7);
  salpicar(svg, [32, 48, 12, 5], 8, 1.300, "#4F8230");
}

function dibujarLegumbres(svg, d) {
  dibujarCuenco(svg, d, ponerLegumbres);
}

function dibujarPlatoDePasta(svg, d) {
  dibujarCuenco(svg, d, ponerPasta);
}

function dibujarCuencoDeArroz(svg, d) {
  dibujarCuenco(svg, d, ponerArroz);
}

/* ---------- Registro de formas ---------- */
const FORMAS = {
  brik: dibujarBrik, botella: dibujarBotella, botellaVino: dibujarBotellaVino, botellaAgua: dibujarBotellaAgua,
  lata: dibujarLata, lataBaja: dibujarLataBaja, bote: dibujarBote, tarro: dibujarTarro, huevera: dibujarHuevera,
  yogur: dibujarYogur, queso: dibujarQueso, pastilla: dibujarPastilla, paquete: dibujarPaquete, caja: dibujarCaja,
  tableta: dibujarTableta, barra: dibujarBarraPan, molde: dibujarMolde, bollo: dibujarBollo, bandeja: dibujarBandeja,
  embutido: dibujarEmbutido, bolsaCongelado: dibujarBolsaCongelado, pizza: dibujarPizza, tarrina: dibujarTarrina,
  bidon: dibujarBidon, botellaLejia: dibujarBotellaLejia, esponja: dibujarEsponja, rollo: dibujarRollo, tubo: dibujarTubo,
  spray: dibujarSpray, cepillo: dibujarCepillo, frasco: dibujarFrasco, cajaMedicina: dibujarCajaMedicina, saco: dibujarSaco,
  manzana: dibujarManzana, platano: dibujarPlatano, citrico: dibujarCitrico, tomate: dibujarTomate, patata: dibujarPatata,
  cebolla: dibujarCebolla, zanahoria: dibujarZanahoria, lechuga: dibujarLechuga, fresa: dibujarFresa,
  aguacate: dibujarAguacate, fruta: dibujarFruta, pescado: dibujarPescado, muslo: dibujarMuslo,
  legumbres: dibujarLegumbres, platoPasta: dibujarPlatoDePasta, cuencoArroz: dibujarCuencoDeArroz
};

/*
 * Aumento de cada forma para que llene el lienzo sin perder la proporción entre envases:
 * las botellas siguen siendo lo más alto y las latas quedan por debajo de los briks.
 */
const ESCALAS_FORMA = {
  brik: 1.08, botella: 1.04, botellaVino: 1.04, botellaAgua: 1.04, lata: 1.22, lataBaja: 1.4, bote: 1.05, tarro: 1.35,
  huevera: 1.2, yogur: 1.15, queso: 1.22, pastilla: 1.22, paquete: 1.12, caja: 1.18, tableta: 1.2, barra: 1.1, molde: 1.1,
  bollo: 1.28, bandeja: 1.1, embutido: 1.2, bolsaCongelado: 1.16, pizza: 1.25, tarrina: 1.32, bidon: 1.08,
  botellaLejia: 1.07, esponja: 1.25, rollo: 1.22, tubo: 1.14, spray: 1.12, cepillo: 1.08, frasco: 1.18, cajaMedicina: 1.24,
  saco: 1.12, manzana: 1.28, platano: 1.12, citrico: 1.3, tomate: 1.28, patata: 1.22, cebolla: 1.18, zanahoria: 1.1,
  lechuga: 1.12, fresa: 1.2, aguacate: 1.28, fruta: 1.3, pescado: 1.04, muslo: 1.12, legumbres: 1.1,
  platoPasta: 1.1, cuencoArroz: 1.1
};
/* Un solo tarrito de yogur puede crecer más que los tres apilados */
const ESCALA_YOGUR_SUELTO = 1.6;

/* Amplía el dibujo sin moverle la base, que está en el punto (32, 76) */
function crearGrupoEscalado(svg, escala) {
  return anadirSvg(svg, "g", { transform: "translate(32 76) scale(" + escala + ") translate(-32 -76)" });
}

function crearLienzo(clase, caja) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("viewBox", caja);
  svg.setAttribute("class", clase);
  svg.setAttribute("aria-hidden", "true");
  return svg;
}

function crearDibujoCon(dibujo, nivel) {
  asegurarDegradados();
  const svg = crearLienzo("dibujo", "0 0 64 80");
  /* Sombra de contacto difusa, algo desplazada a la derecha */
  mancha(svg, ovalo(34, 76, 29, 4.200), degradado("contacto"));
  const suelto = dibujo.forma === "yogur" && nivel === "poco";
  const escala = suelto ? ESCALA_YOGUR_SUELTO : ESCALAS_FORMA[dibujo.forma];
  FORMAS[dibujo.forma](crearGrupoEscalado(svg, escala), dibujo, nivel);
  return svg;
}

/* nivel "poco" enseña menos contenido en las formas que lo permiten */
function crearDibujo(producto, nivel) {
  return crearDibujoCon(dibujoDe(producto), nivel);
}
