"use strict";
/*
 * Productos equivalentes entre los catálogos de los súper (sin DOM). De cada producto se saca una ficha (tipo,
 * grupos que no se pueden mezclar, marca, variantes y tamaño) y se indexa por tipo: comparar es mirar un solo
 * cubo. Mejor no enseñar nada que enseñar algo que no es lo mismo.
 */

/* El mismo que el de las listas de los ajustes en el servidor */
const MAXIMO_NO_EQUIVALENTES = 200;
const MAXIMO_POR_CADENA = 3;
const FICHAS_POR_TANDA = 2000;
/* Al partir de un nombre, estar en un súper más pesa más que cualquier número de productos */
const MAXIMO_LETRAS_DE_UN_ID = 80;
const PESO_DE_UNA_CADENA = 100000;
/* Y no traer nada especial que no se haya pedido, más que los súper */
const PESO_DE_LO_CORRIENTE = 1000000;
/* Un parecido puede ser desde la cuarta parte hasta cuatro veces el tamaño; el mismo, un 10 % arriba o abajo */
const PARECIDO_DESDE = 0.25;
const PARECIDO_HASTA = 4;
const MARGEN_DEL_MISMO = 0.1;
const MEDIDA_LAVADO = "lavado";
const MARCA_BLANCA = "blanca";
/* Desde este peso, lo que no dice si es seco o húmedo se toma por pienso */
const PESO_DE_UN_PIENSO = 0.75;

/* ---------- Marcas ---------- */
/* Las blancas no son "el mismo producto" de un súper a otro. En minúsculas y sin tildes */
const MARCAS_BLANCAS = [
  "hacendado", "bosque verde", "deliplus", "compy", "delikuit", "steinburg", "alipende", "lanta"
];
/* Las de Día llevan "Dia" en el nombre o son una de estas */
const PATRON_BLANCA_DE_DIA = /(^|\s)dia(\s|$)|^(diasol|selecci.n de dia)/;
/* En este orden se buscan en el nombre: Mercadona no dice la marca aparte. Delante, las de varias palabras */
const MARCAS_CONOCIDAS = [
  "dolce gusto", "estrella galicia", "estrella damm", "san miguel", "voll-damm", "el aguila", "la lechera",
  "el pozo", "la masia", "la espanola", "oral-b", "don limpio", "cola cao",
  "mahou", "cruzcampo", "alhambra", "heineken", "amstel", "damm", "ambar", "victoria", "carlsberg",
  "finish", "fairy", "somat", "ariel", "skip", "colon", "dixan", "wipp", "norit", "micolor", "puntomatic",
  "flor", "mimosin", "vernel", "scottex", "foxy", "colhogar", "dodot", "huggies", "nivea",
  "nescafe", "nespresso", "tassimo", "senseo", "marcilla", "starbucks", "saimaza", "lor", "bonka",
  "danone", "oikos", "nestle", "kaiku", "pascual", "asturiana", "puleva", "lauki", "celta", "president",
  "carbonell", "hojiblanca", "coosur", "koipe", "koipesol", "ybarra", "calvo", "isabel", "albo", "ribeira",
  "sos", "brillante", "sabroz", "la fallera", "gallo", "barilla", "garofalo", "armando",
  "suchard", "lacasa", "antiu xixona", "felix", "whiskas", "gourmet", "purina", "pedigree", "cesar",
  "ultima", "brekkies", "meque", "royal", "heinz", "orlando", "hida", "fanta", "aquarius",
  "colgate", "sensodyne", "bimbo", "oroweat", "schar", "recondo", "pantene", "milka", "valor", "nutella"
];
/* La tienda de cápsulas que vale en cada máquina no es la marca del café */
const SISTEMAS_COMO_MARCA = ["dolce gusto", "tassimo", "senseo", "nespresso"];

/* ---------- Palabras ---------- */
/* Expresiones que significan lo mismo, antes de partir en palabras */
const SINONIMOS_DE_EXPRESIONES = [
  [/\b(todo en (1|uno)|all in (1|one))\b/g, "todoen1"], [/\b5 estrellas\b/g, "especial"],
  [/\bsin alcohol\b|\b0,0 ?%?( alcohol)?|\b00(?= tostada\b)/g, " sinalcohol "], [/\bpan de barra\b|\bbarra de pan\b/g, "baguette"],
  [/\bpapel higienico\b/g, "papelhigienico"], [/\bsin glu?ten\b/g, "singluten"], [/\bsin lactosa\b/g, "sinlactosa"],
  [/\bsin azucar(es)?( anadidos?)?\b|\b0 ?% azucar(es)?( anadidos)?\b|\bzero\b/g, " sinazucar "]
];
const SINONIMOS = {
  classic: "clasic", clasica: "clasic", clasico: "clasic", spaghetti: "espagueti", spaguetti: "espagueti",
  platinium: "platinum", quantum: "quantum", descafeinada: "descafeinado", azucarado: "azucar",
  azucarada: "azucar", natural: "natural", limon: "limon", capsula: "capsula", unidades: "unidad"
};
/* Lo que no distingue un producto de otro: conectores, envases, medidas y relleno de las tiendas */
const PALABRAS_QUE_NO_DISTINGUEN = [
  "a", "al", "con", "de", "del", "e", "el", "en", "la", "las", "los", "para", "por", "y", "o", "u", "un", "una", "sin",
  "sabor", "aroma", "fragancia", "perfume", "formato", "envase", "pack", "unidad", "ud", "uds", "bolsa", "bote",
  "botella", "brik", "lata", "bandeja", "caja", "paquete", "tarro", "garrafa", "frasco", "dosificador", "x",
  "kg", "g", "gr", "ml", "cl", "l", "lt", "litro", "lavado", "gratis", "aprox", "original", "producto", "dia"
];

const PALABRAS_QUE_NO_DICEN_QUE_ES = [
  "azucar", "sinazucar", "singluten", "sinlactosa", "sinalcohol", "natural", "limon", "clasic", "extra", "especial", "zero"
];

/* ---------- Grupos que no se mezclan ---------- */
/* { valores: [[valor, patrón]], todos: si valen varios a la vez, defecto } */
function crearGrupo(valores, opciones) {
  return Object.assign({ valores: valores, todos: false, defecto: "" }, opciones);
}

function marcaDeGrupo(valor, patron) {
  return crearGrupo([[valor, patron]]);
}

const GRUPO_DE_BEBE = marcaDeGrupo("bebe", /\bbebes?\b|infantil|lactante|junior|ninos\b/);

const GRUPOS_DE_TODOS = [
  marcaDeGrupo("singluten", /singluten/), marcaDeGrupo("sinlactosa", /sinlactosa/),
  marcaDeGrupo("congelado", /congelad/),
  crearGrupo([["gato", /\bgatos?\b|gatito/], ["perro", /\bperros?\b|cachorro/]])
];

const GRUPO_SIN_AZUCAR = marcaDeGrupo("sinazucar", /sinazucar|edulcorad/);
const GRUPO_INTEGRAL = marcaDeGrupo("integral", /integral/);
const GRUPO_DESCAFEINADO = marcaDeGrupo("descafeinado", /descafeinad/);
const GRUPO_SISTEMA = crearGrupo([["dolcegusto", /dolce ?gusto/], ["tassimo", /tassimo/], ["senseo", /senseo|monodosis/]],
  { defecto: "nespresso" });
const GRUPO_BEBIDA_DE_CAFE = crearGrupo([["conleche", /con leche|latte/], ["cortado", /cortado|macchiato/],
  ["capuccino", /cap+uc+ino/], ["chocolate", /chocolate|choco|cacao/]]);
const GRUPO_SABOR_DE_CAFE = crearGrupo([["vainilla", /vainilla/], ["caramelo", /caramel/], ["avellana", /avellana|hazelnut/],
  ["galleta", /biscuit|cookie|galleta/], ["canela", /canela/], ["coco", /\bcoco\b/]], { todos: true });

const GRUPOS_DE_ACEITE = [
  crearGrupo([["orujo", /orujo/], ["girasol", /girasol/], ["coco", /\bcoco\b/], ["sesamo", /sesamo/], ["maiz", /maiz/],
    ["semillas", /semillas/], ["oliva", /oliva/]]),
  crearGrupo([["virgenextra", /virgen extra/], ["virgen", /virgen/], ["intenso", /intenso|\bsabor\b|\b1 ?[º°]/],
    ["suave", /suave|0[,.]4/]], { defecto: "suave" }),
  marcaDeGrupo("spray", /spray|air ?fryer|freidora/),
  marcaDeGrupo("aromatizado", /trufa|ajo|guindilla|albahaca|romero/)
];

const GRUPOS_DE_LECHE = [
  crearGrupo([["semi", /semi/], ["desnatada", /desnatada/], ["entera", /entera/]]),
  crearGrupo([["cabra", /cabra/], ["oveja", /oveja/]]),
  marcaDeGrupo("enriquecida", /calcio|prote|omega|vitamina|fibra|digest|ligera plus/),
  marcaDeGrupo("preparada", /polvo|condensada|evaporada|merengada|chocolate|cacao|batido|fresa|vainilla/)
];

const GRUPOS_DE_BARRA = [
  GRUPO_INTEGRAL, marcaDeGrupo("cereales", /semillas|cereales|centeno|espelta|maiz|pipas|avena|multicereal/),
  marcaDeGrupo("mini", /mini/)
];

const GRUPOS_DE_CERVEZA = [
  marcaDeGrupo("sinalcohol", /sinalcohol/),
  crearGrupo([["limon", /limon|radler|shandy|clara/], ["sabor", /mango|frambuesa|tequila|cereza|manzana/]]),
  crearGrupo([["tostada", /tostada|roja|ambar de/], ["negra", /negra|stout/], ["ipa", /\bipa\b/], ["trigo", /trigo|weiss|wit/],
    ["doble", /doble|bock|abadia|triple|reserva|selecta|maestra|1925|inedit/]])
];

const GRUPOS_DE_YOGUR = [
  marcaDeGrupo("griego", /grieg/), marcaDeGrupo("liquido", /liquido|para beber/), GRUPO_SIN_AZUCAR,
  marcaDeGrupo("desnatado", /desnatado|0 ?%|ligero/), marcaDeGrupo("proteinas", /prote/),
  crearGrupo([["cabra", /cabra/], ["oveja", /oveja/], ["vegetal", /soja|avena|coco y vegetal|vegetal/]]),
  marcaDeGrupo("tropezones", /bolitas|disqu|disco|smarties|kit ?kat|oreo|granola|chocolate|galleta|cereales|nueces/),
  crearGrupo([["fresa", /fresa/], ["limon", /limon/], ["platano", /platano/], ["coco", /\bcoco\b/], ["macedonia", /macedonia/],
    ["pina", /pina/], ["frutos", /frutos|frambuesa|arandano|mora\b/], ["melocoton", /melocoton/], ["mango", /mango/],
    ["manzana", /manzana/], ["cereza", /cereza/], ["vainilla", /vainilla/], ["stracciatella", /stracciatella/],
    ["sabores", /sabores|variad|surtido|frutas/]], { todos: true })
];

const GRUPOS_DE_ATUN = [
  marcaDeGrupo("claro", /claro/),
  crearGrupo([["tomate", /tomate/], ["escabeche", /escabeche/], ["girasol", /girasol/], ["oliva", /oliva/],
    ["natural", /natural/]]),
  crearGrupo([["ventresca", /ventresca/], ["listado", /listado/]]), marcaDeGrupo("bajoensal", /bajo en sal/)
];

const GRUPOS_DE_ARROZ = [
  /* Del integral no siempre se dice si es largo: ahí no separa */
  crearGrupo([["basmati", /basmati/], ["jazmin", /jazmin/], ["bomba", /bomba/], ["risotto", /risotto|arborio|carnaroli/],
    ["vaporizado", /vaporizado|vapor\b|precocido|no se pasa/], ["salvaje", /salvaje/], ["albufera", /albufera/],
    ["largo", /^(?!.*integral).*\blargo\b/]], { defecto: "redondo" }),
  GRUPO_INTEGRAL, marcaDeGrupo("cocido", /cocido|microondas|\bxl\b|vasito|pack 2/)
];

const GRUPOS_DE_PASTA = [
  GRUPO_INTEGRAL, marcaDeGrupo("huevo", /huevo/), marcaDeGrupo("fresca", /fresca/),
  marcaDeGrupo("vegetales", /vegetal|verduras|espinaca|tomate|tricolor/),
  marcaDeGrupo("legumbre", /lenteja|garbanzo|guisante|legumbre|prote/)
];

const GRUPOS_DE_PIENSO = [
  crearGrupo([["junior", /junior|cachorro|kitten|gatito/], ["senior", /senior|\b(7|10) ?\+/]]),
  marcaDeGrupo("esterilizado", /esterilizad|sterili/), marcaDeGrupo("mini", /\bmini\b|razas pequenas|yorkshire/)
];
const GRUPOS_DE_COMIDA_HUMEDA = GRUPOS_DE_PIENSO.concat(
  crearGrupo([["pate", /\bpate\b|mousse|tarrina/], ["trozos", /bocaditos|gelatina|salsa|trozos|delicias/]]));

const GRUPOS_DE_PANAL = [
  crearGrupo([["adulto", /adulto|incontinencia/], ["banador", /banador/], ["noche", /noche|drynites/]]),
  marcaDeGrupo("braguita", /pants|braguita/)
];

const GRUPOS_DE_TURRON = [
  crearGrupo([["blando", /blando|jijona/], ["duro", /\bduro\b|alicante/], ["yema", /yema/], ["coco", /\bcoco\b/],
    ["fruta", /fruta/], ["guirlache", /guirlache/], ["cacahuete", /cacahuete/], ["pistacho", /pistacho/],
    ["praline", /praline|trufa|tres chocolates/], ["chocolate", /chocolate|choco\b|clasico/], ["nata", /\bnata\b/],
    ["nuez", /nuez|nueces/], ["cafe", /\bcafe\b|capuc|macchiato/], ["arrozconleche", /arroz/],
    ["queso", /cheesecake|tarta de queso/], ["galleta", /galleta|oreo|biscoff|cookie|filipinos/],
    ["avellana", /avellana/], ["crema", /crema|caramel|croissant|naranja|surtido|mini/]], { todos: true }),
  crearGrupo([["blanco", /blanco/], ["negro", /negro/]]),
  marcaDeGrupo("crujiente", /crujiente/), marcaDeGrupo("conalmendra", /(chocolate|choco).*almendra/), GRUPO_SIN_AZUCAR
];

const GRUPOS_DE_DETERGENTE = [
  crearGrupo([["capsulas", /capsula|pastilla|pods|caps\b|triocaps|discs/], ["polvo", /polvo/]], { defecto: "liquido" }),
  marcaDeGrupo("delicada", /delicad|lana|a mano|norit/), marcaDeGrupo("oscura", /negra|oscur/),
  marcaDeGrupo("marsella", /marsella/)
];

/* Una talla no es otra: "M/L" es su propio grupo y lo que no la dice no se junta con las que sí */
const GRUPO_TALLA_DE_HUEVO = crearGrupo([["ml", /\bm ?[\/-] ?l\b/], ["xl", /\bxl\b|super ?grandes/], ["l", /\bl\b|grandes/],
  ["m", /\bm\b|medianos/], ["s", /\bs\b|pequenos/]]);

/* ---------- Tipos ---------- */
/*
 * Los de mucha compra se reconocen con una regla; el primero que encaje gana. "contar": se comparan por
 * unidades o por lavados. "quitar": las palabras que ya van en el tipo (no son variantes).
 * Lo que no encaja en ninguno solo se compara con lo que se llama igual
 */
function crearRegla(id, si, opciones) {
  return Object.assign({ id: id, si: si, no: null, grupos: [], contar: null, quitar: [], conMarca: false }, opciones);
}

const QUITAR_DE_LAVAVAJILLAS = ["lavavajilla", "detergente", "pastilla", "capsula", "tableta", "gel", "maquina",
  "liquido", "vajilla", "grano"];
const PATRON_NO_ES_TURRON = /helado|barquillo|flan|postre|berlina|almendras rellenas|mousse|galletas? rellena|yogur/;
const PATRON_PLATO_DE_ARROZ = new RegExp("con leche|delicias|negro|marinera|marisco|verdura|seta|pollo|pescado|" +
  "paella (de|con)|secreto|iberico|carne|curry|inflado|vinagre|pizza|tortita|bebida|harina|crema|fideo|salsa|brasa");
const PATRON_PLATO_DE_PASTA = new RegExp("carbonara|bolones|pollo|jamon|queso|carne|salsa|rellen|pesto|atun|setas|" +
  "boletus|dientes|dental|sesamo|almendra|oriental|yakisoba|tortellini|ravioli|gyoza|sopa");

const REGLAS_DE_TIPO = [
  crearRegla("limpiamaquinas", /limpia ?maquinas|limpiador.*lavavajilla/, { quitar: QUITAR_DE_LAVAVAJILLAS.concat("limpiamaquina", "limpiador") }),
  crearRegla("ambientador lavavajillas", /(ambientador|perfumador).*lavavajilla|lavavajilla.*ambientador/,
    { quitar: QUITAR_DE_LAVAVAJILLAS.concat("ambientador", "perfumador") }),
  crearRegla("abrillantador lavavajillas", /abrillantador.*lavavajilla|lavavajilla.*abrillantador/,
    { quitar: QUITAR_DE_LAVAVAJILLAS.concat("abrillantador") }),
  crearRegla("sal lavavajillas", /^sal\b.*lavavajilla/, { quitar: QUITAR_DE_LAVAVAJILLAS.concat("sal") }),
  crearRegla("pastillas lavavajillas", /(lavavajilla.*(pastilla|capsula|tableta|pods))|((pastilla|capsula|tableta|pods).*lavavajilla)/,
    { contar: MEDIDA_LAVADO, quitar: QUITAR_DE_LAVAVAJILLAS }),
  crearRegla("gel lavavajillas", /(gel|polvo).*(lavavajilla|vajilla)|(lavavajilla|vajilla).*(maquina|lavados|en gel|\bpolvo\b)|lavavajillas? total/,
    { contar: MEDIDA_LAVADO, quitar: QUITAR_DE_LAVAVAJILLAS }),
  crearRegla("lavavajillas a mano", /^lavavajilla/, { no: /bayeta/, quitar: ["lavavajilla", "mano", "liquido"] }),
  crearRegla("suavizante ropa", /^suavizante/, { no: /cabello|pelo|labial|capilar/, contar: MEDIDA_LAVADO, quitar: ["suavizante", "ropa"] }),
  crearRegla("detergente ropa", /^detergente|^gel detergente/, { no: /vajilla|amoniaco|lejia|limpiahogar/, grupos: GRUPOS_DE_DETERGENTE,
    contar: MEDIDA_LAVADO, quitar: ["detergente", "ropa", "liquido", "polvo", "capsula", "pastilla"] }),

  crearRegla("papel higienico humedo", /papelhigienico.*humed|toallitas.*wc/, { contar: "ud", quitar: ["papelhigienico", "humedo", "wc"] }),
  crearRegla("papel higienico", /^papelhigienico/, { contar: "ud", quitar: ["papelhigienico", "rollo"] }),
  crearRegla("papel de cocina", /^(rollo de )?papel (de )?cocina/, { contar: "ud", quitar: ["papel", "cocina", "rollo"] }),
  /* Los litros son la talla de la bolsa, no lo que trae el paquete */
  crearRegla("bolsa de basura", /^bolsas? (de )?basura/, { contar: "ud", quitar: ["bolsa", "basura"],
    grupos: [crearGrupo([["10l", /\b([5-9]|1[0-5]) ?(l|litros)\b/], ["23l", /\b2[0-5] ?(l|litros)\b/],
      ["30l", /\b3\d ?(l|litros)\b/], ["50l", /\b[45]\d ?(l|litros)\b/], ["100l", /\b1\d\d ?(l|litros)\b/]])] }),
  crearRegla("panal", /^panal(es)?\b|^pants braguita/, { no: /crema|pomada/, grupos: GRUPOS_DE_PANAL, contar: "ud",
    quitar: ["panal", "pants", "braguita", "talla", "bebe"] }),

  crearRegla("pienso", /^(pienso|alimento|comida|bocaditos|pate|mousse|gelatina|delicias).*(\bgatos?\b|\bperros?\b)/,
    { grupos: GRUPOS_DE_PIENSO }),

  crearRegla("baguette rellena", /^(\d+ )?baguette.*(ajo|jamon|queso|pizza|bacon|york|atun|pollo|lomo|tortilla|serrano|sobrasada|chorizo)/),
  crearRegla("baguette", /^(\d+ )?(mini )?(baguettes?|barra rustica|barra chapata|chapata|pan baguette)\b/,
    { no: /cristal|burger|hamburguesa|tostad/, grupos: GRUPOS_DE_BARRA,
      quitar: ["baguette", "barra", "pan", "horno", "hornear"] }),
  crearRegla("pan de molde", /^pan de molde/, { grupos: [GRUPO_INTEGRAL,
    marcaDeGrupo("sincorteza", /sin corteza/), marcaDeGrupo("cereales", /semillas|cereales|centeno|espelta|avena|pipas/),
    marcaDeGrupo("proteinas", /prote/)],
    quitar: ["pan", "molde"] }),

  crearRegla("huevos", /^huevos\b/, { no: /chocolate|sorpresa|codorniz|cocidos|liquid|clara|peluche|hilado/, contar: "ud",
    grupos: [crearGrupo([["ecologicos", /ecologic/], ["camperos", /camper/], ["suelo", /suelo/]]), GRUPO_TALLA_DE_HUEVO],
    quitar: ["huevo", "talla", "clase", "grande", "mediano", "s", "m", "xl"] }),
  /* La marca es parte de lo que es: se mira el nombre entero */
  crearRegla("refresco de cola", /^(refresco (de )?)?(coca[ -]?cola|pepsi|cola)\b/, { no: /cacao|caramelo|golosina/, conMarca: true,
    grupos: [GRUPO_SIN_AZUCAR, marcaDeGrupo("sincafeina", /sin cafeina/),
      crearGrupo([["limon", /limon|lemon/], ["cereza", /cherry|cereza/], ["vainilla", /vainilla|vanilla/]])],
    quitar: ["refresco", "cola", "coca", "pepsi"] }),
  crearRegla("leche", /^leche\b.*(entera|semidesnatada|desnatada)/, { no: /corporal|facial|limpiadora|lactante|continuacion|crecimiento|almendra|soja|avena|arroz|coco|cafe/,
    grupos: GRUPOS_DE_LECHE, quitar: ["leche", "entera", "semidesnatada", "desnatada", "uht"] }),
  crearRegla("aceite", /^aceite\b.*(oliva|girasol|orujo|semillas|de maiz)|^aceite (refinado )?de (coco|sesamo)/,
    { no: /corporal|facial|cabello|capilar|crema|atun|sardina|capsulas/, grupos: GRUPOS_DE_ACEITE,
      quitar: ["aceite", "oliva", "girasol", "orujo", "virgen", "extra", "suave", "intenso"] }),
  crearRegla("cerveza", /^cerveza/, { grupos: GRUPOS_DE_CERVEZA, quitar: ["cerveza", "rubia", "lager"] }),
  crearRegla("capsulas de cafe", /(capsula|monodosis).*(\bcafe\b|cortado)|(\bcafe\b|cortado|cappuccino|capuccino).*(capsula|monodosis)/,
    { grupos: [GRUPO_SISTEMA, GRUPO_DESCAFEINADO, GRUPO_BEBIDA_DE_CAFE, GRUPO_SABOR_DE_CAFE], contar: "ud",
      quitar: ["cafe", "capsula", "monodosi", "intensidad", "maquina"] }),
  crearRegla("cafe molido", /^cafe\b.*molido|^cafe molido/, { grupos: [GRUPO_DESCAFEINADO,
    crearGrupo([["mezcla", /mezcla/]])], quitar: ["cafe", "molido"] }),
  crearRegla("cafe en grano", /^cafe\b.*grano/, { grupos: [GRUPO_DESCAFEINADO, crearGrupo([["mezcla", /mezcla/]])], quitar: ["cafe", "grano"] }),
  crearRegla("cafe soluble", /^cafe\b.*soluble/, { grupos: [GRUPO_DESCAFEINADO], quitar: ["cafe", "soluble"] }),
  crearRegla("yogur", /^yogur/, { grupos: GRUPOS_DE_YOGUR, quitar: ["yogur", "estilo"] }),
  crearRegla("atun", /^atun\b/, { no: /ensalada|empanadilla|pizza|fresco|lomo de atun|tronco/, grupos: GRUPOS_DE_ATUN, quitar: ["atun", "aceite"] }),
  crearRegla("arroz", /^arroz\b/, { no: PATRON_PLATO_DE_ARROZ, grupos: GRUPOS_DE_ARROZ, quitar: ["arroz"] }),
  crearRegla("macarrones", /^(pasta )?macarron/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA, quitar: ["pasta", "macarron"] }),
  crearRegla("espaguetis", /^(pasta )?(espagueti|spaghetti)(?!ni)/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA, quitar: ["pasta", "espagueti"] }),
  crearRegla("helices", /^(pasta )?(espirales|helices|fusilli)/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA, quitar: ["pasta", "espiral", "helic", "fusilli"] }),
  crearRegla("tallarines", /^(pasta )?tallarin/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA, quitar: ["pasta", "tallarin"] }),
  crearRegla("plumas", /^(pasta )?(plumas|penne)/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA, quitar: ["pasta", "pluma", "penne"] }),
  crearRegla("fideos", /^(pasta )?fideos?\b/, { no: PATRON_PLATO_DE_PASTA, grupos: GRUPOS_DE_PASTA.concat(
    crearGrupo([["cabello", /cabello/], ["grueso", /grueso|gordo/]])), quitar: ["pasta", "fideo"] }),
  crearRegla("turron", /^(surtido de )?turron/, { no: PATRON_NO_ES_TURRON, grupos: GRUPOS_DE_TURRON, quitar: ["turron"] })
];

const REGLA_DE_COMIDA_HUMEDA = crearRegla("comida humeda de mascota", /./, { grupos: GRUPOS_DE_COMIDA_HUMEDA });
const PATRON_COMIDA_HUMEDA = /humeda|bocaditos|\bpate\b|mousse|gelatina|salsa|tarrina|delicias|tartalette|sobres/;
const PATRON_CHUCHE_DE_MASCOTA = /snack|golosina|premio|stick|hueso|barrita|leche para/;

/* ---------- Leer el nombre ---------- */
function nombreParaFicha(texto) {
  let limpio = normalizar(String(texto)).replace(/[()´'’]/g, "").replace(/\s+/g, " ").trim();
  for (let i = 0; i < SINONIMOS_DE_EXPRESIONES.length; i++) {
    limpio = limpio.replace(SINONIMOS_DE_EXPRESIONES[i][0], SINONIMOS_DE_EXPRESIONES[i][1]);
  }
  return limpio.replace(/\s+/g, " ").trim();
}

function contieneMarca(texto, marca) {
  return (" " + texto + " ").includes(" " + marca + " ");
}

function marcaConocidaEn(texto) {
  for (let i = 0; i < MARCAS_CONOCIDAS.length; i++) {
    if (contieneMarca(texto, MARCAS_CONOCIDAS[i])) { return MARCAS_CONOCIDAS[i]; }
  }
  return null;
}

function marcaBlancaEn(texto) {
  for (let i = 0; i < MARCAS_BLANCAS.length; i++) {
    if (contieneMarca(texto, MARCAS_BLANCAS[i])) { return MARCAS_BLANCAS[i]; }
  }
  return null;
}

/* { marca: "" si no se sabe, "blanca" o la de fábrica, quitar: los textos que sobran del nombre } */
function leerMarca(nombre, marcaDeTienda) {
  const aparte = nombreParaFicha(marcaDeTienda || "");
  const blanca = marcaBlancaEn(aparte) || marcaBlancaEn(nombre);
  if (blanca) { return { marca: MARCA_BLANCA, quitar: [aparte, blanca] }; }
  if (PATRON_BLANCA_DE_DIA.test(aparte)) { return { marca: MARCA_BLANCA, quitar: [aparte, "de dia"] }; }
  const conocida = marcaConocidaEn(aparte) || marcaConocidaEn(nombre);
  if (!conocida) { return { marca: aparte, quitar: [aparte] }; }
  /* "Dolce Gusto" dice en qué máquina va: se quita de la marca, pero cuenta como grupo */
  return { marca: SISTEMAS_COMO_MARCA.includes(conocida) ? "" : conocida, quitar: [conocida] };
}

function sinTextos(nombre, textos) {
  let resto = " " + nombre + " ";
  for (let i = 0; i < textos.length; i++) {
    if (textos[i]) { resto = resto.split(" " + textos[i] + " ").join(" "); }
  }
  return resto.trim();
}

/* "35+18 lavados" son 53 */
const PATRON_LAVADOS = /(\d{1,3})(?: ?\+ ?(\d{1,3}))? ?(?:lavados?|lav\b|dosis)/;
const PATRON_UNIDADES = /(\d{1,3})(?: ?\+ ?(\d{1,3}))? ?(?:unidades|unidad|uds|ud\b|u\b|rollos|capsulas|pastillas|monodosis|panales)/;
const PATRON_PACK_SUELTO = /\bpack[ -]?(\d{1,2})\b(?! ?(?:x|×|g\b|ml|cl|l\b|kg))|\bp(\d{1,2})\b/;

function sumaDeCuenta(partes) {
  return partes ? Number(partes[1] || partes[2]) + (partes[1] && partes[2] ? Number(partes[2]) : 0) : null;
}

function lavadosEnNombre(nombre) {
  return sumaDeCuenta(PATRON_LAVADOS.exec(nombre));
}

function unidadesEnNombre(nombre) {
  return sumaDeCuenta(PATRON_UNIDADES.exec(nombre)) || sumaDeCuenta(PATRON_PACK_SUELTO.exec(nombre));
}

function crearTamano(medida, cantidad, importe) {
  return { medida: medida, cantidad: cantidad, importe: importe };
}

function tamanoContado(medida, cantidad, precio) {
  return crearTamano(medida, cantidad, precio.precio / cantidad);
}

/* Por unidades o lavados: manda lo que dice el nombre; las tiendas calculan a veces otra cosa */
function tamanoPorCuenta(medida, nombre, precio, porMedida) {
  const lavados = lavadosEnNombre(nombre);
  const cuenta = medida === MEDIDA_LAVADO ? lavados || unidadesEnNombre(nombre) : unidadesEnNombre(nombre);
  if (cuenta) { return tamanoContado(medida, cuenta, precio); }
  if (porMedida && porMedida.medida === "ud") {
    return crearTamano(medida, Math.round(precio.precio / porMedida.importe), porMedida.importe);
  }
  /* En litros o kilos solo sirve para lo que se puede comparar así (un detergente sin sus lavados) */
  return medida === MEDIDA_LAVADO && porMedida ? crearTamano(porMedida.medida, precio.precio / porMedida.importe, porMedida.importe) : null;
}

/* { medida, cantidad, importe } o con todo a null si la tienda no lo dice */
function leerTamano(nombre, precio, contar) {
  const porMedida = porMedidaDePrecio(precio);
  const sinTamano = crearTamano(null, null, null);
  if (contar) { return tamanoPorCuenta(contar, nombre, precio, porMedida) || sinTamano; }
  const lavados = lavadosEnNombre(nombre);
  if (lavados) { return tamanoContado(MEDIDA_LAVADO, lavados, precio); }
  if (porMedida) {
    const cantidad = precio.precio / porMedida.importe;
    return crearTamano(porMedida.medida, porMedida.medida === "ud" ? Math.round(cantidad) : cantidad, porMedida.importe);
  }
  const contenido = leerContenidoDePack(precio.nombre) || leerContenido(precio.nombre);
  if (contenido) { return tamanoContado(contenido.medida, contenido.cantidad, precio); }
  const unidades = unidadesEnNombre(nombre);
  return unidades ? tamanoContado("ud", unidades, precio) : sinTamano;
}

/* ---------- Tipo, grupos y variantes ---------- */
/* "resto" es el nombre sin la marca */
function reglaDeNombre(nombre, resto) {
  for (let i = 0; i < REGLAS_DE_TIPO.length; i++) {
    const candidata = REGLAS_DE_TIPO[i];
    const texto = candidata.conMarca ? nombre : resto;
    if (candidata.si.test(texto) && !(candidata.no && candidata.no.test(texto))) { return candidata; }
  }
  return null;
}

/* Lo de mascotas se parte en seco y húmedo; las chucherías se comparan solo por su nombre */
function ajustarReglaDeMascota(elegida, nombre, precio) {
  if (!elegida || elegida.id !== "pienso") { return elegida; }
  if (PATRON_CHUCHE_DE_MASCOTA.test(nombre)) { return null; }
  if (PATRON_COMIDA_HUMEDA.test(nombre)) { return REGLA_DE_COMIDA_HUMEDA; }
  if (nombre.startsWith("pienso")) { return elegida; }
  const porMedida = porMedidaDePrecio(precio);
  const esGrande = porMedida && porMedida.medida === "kg" && precio.precio / porMedida.importe >= PESO_DE_UN_PIENSO;
  return esGrande ? elegida : REGLA_DE_COMIDA_HUMEDA;
}

function valoresDeGrupo(definicion, texto) {
  const hallados = [];
  for (let i = 0; i < definicion.valores.length; i++) {
    if (!definicion.valores[i][1].test(texto)) { continue; }
    hallados.push(definicion.valores[i][0]);
    if (!definicion.todos) { break; }
  }
  return hallados.length > 0 ? hallados.join("+") : definicion.defecto;
}

function firmaDeGrupos(grupos, texto) {
  const partes = [];
  for (let i = 0; i < grupos.length; i++) {
    partes.push(valoresDeGrupo(grupos[i], texto));
  }
  return partes.join("/");
}

/* "Talla 4" o "T4"; las de braguita van por letras y las que no la dicen, por los kilos */
function tallaDePanal(texto) {
  const talla = /\btalla (\d|xxl|xl|l|m|s)\b|\bt(\d)\b/.exec(texto);
  if (talla) { return talla[1] || talla[2]; }
  const kilos = /(\d{1,2}) ?- ?(\d{1,2}) ?kg/.exec(texto);
  return kilos ? kilos[0].replace(/ /g, "") : "?";
}

/* La talla no es una lista cerrada de valores: se lee aparte */
function grupoPropioDeRegla(elegida, texto) {
  if (elegida.id !== "panal") { return ""; }
  return "/talla" + tallaDePanal(texto);
}

function singular(palabra) {
  if (palabra.length > 4 && /[nrld]es$/.test(palabra)) { return palabra.slice(0, -2); }
  return palabra.length > 3 && palabra.endsWith("s") ? palabra.slice(0, -1) : palabra;
}

/* Los números pegados a una letra ("CR2032") no son un tamaño */
const PATRON_TAMANO_ESCRITO = /(^|[^a-z0-9])\d+(?:[.,]\d+)? ?(?:x ?\d+(?:[.,]\d+)? ?)?(?:kgs?|grs?|g|ml|cl|lt?|litros?|uds?|u|unidades|%|º|°)?(?![a-z0-9])/g;

/* "85 %" de cacao no separa dos parecidos, pero con otro tanto por ciento ya no es el mismo */
function porcentajesDe(texto) {
  return (texto.match(/\d{2,3} ?%/g) || []).join(" ").replace(/ %/g, "%");
}

/* Las palabras que quedan al quitar tamaños y relleno, en singular, sin repetir y en orden alfabético */
function palabrasQueDistinguen(texto, quitar) {
  const sinTamanos = texto.replace(PATRON_TAMANO_ESCRITO, "$1 ");
  const trozos = sinTamanos.split(/[^a-z0-9]+/);
  const elegidas = [];
  for (let i = 0; i < trozos.length; i++) {
    if (!trozos[i] || PALABRAS_QUE_NO_DISTINGUEN.includes(trozos[i])) { continue; }
    let palabra = singular(trozos[i]);
    palabra = Object.hasOwn(SINONIMOS, palabra) ? SINONIMOS[palabra] : palabra;
    if (!PALABRAS_QUE_NO_DISTINGUEN.includes(palabra) && !quitar.includes(palabra) && !elegidas.includes(palabra)) {
      elegidas.push(palabra);
    }
  }
  return elegidas.sort().join(" ");
}

/* Los de todos más los suyos. Los pañales son siempre de bebé salvo que digan que son de adulto */
function gruposDeRegla(elegida) {
  const propios = elegida ? elegida.grupos : [GRUPO_SIN_AZUCAR, GRUPO_INTEGRAL];
  const deBebe = elegida && elegida.id === "panal" ? [] : [GRUPO_DE_BEBE];
  return GRUPOS_DE_TODOS.concat(deBebe, propios);
}

/* Quitada la marca, "zero azúcar" o "limón" no dicen qué es el producto */
function diceQueEs(palabras) {
  const sueltas = palabras.split(" ");
  for (let i = 0; i < sueltas.length; i++) {
    if (sueltas[i] && !PALABRAS_QUE_NO_DICEN_QUE_ES.includes(sueltas[i])) { return true; }
  }
  return false;
}

/* ---------- Ficha ---------- */
/* "precio": como los del catálogo. "seccion": la del diccionario, si ya se sabe */
function fichaDePrecio(precio, seccion) {
  const nombre = nombreParaFicha(precio.nombre);
  const marca = leerMarca(nombre, precio.marca);
  const resto = sinTextos(nombre, marca.quitar);
  const elegida = ajustarReglaDeMascota(reglaDeNombre(nombre, resto), resto, precio);
  const grupos = gruposDeRegla(elegida);
  /* El sistema de las cápsulas puede venir solo en la marca */
  const textoDeGrupos = elegida && (elegida.conMarca || elegida.id === "capsulas de cafe") ? nombre : resto;
  let firma = firmaDeGrupos(grupos, textoDeGrupos);
  const variantes = palabrasQueDistinguen(resto, elegida ? elegida.quitar : []);
  let tipo = null;
  if (elegida) {
    tipo = elegida.id;
    firma += grupoPropioDeRegla(elegida, resto);
  } else if (diceQueEs(variantes)) {
    /* Sin regla solo se parece a lo que se llama igual y está en la misma sección */
    tipo = "=" + variantes + "@" + (seccion || buscarEnDiccionario(precio.nombre).seccion);
  }
  const medidas = leerTamano(nombre, precio, elegida ? elegida.contar : null);
  return {
    precio: precio, cadena: precio.cadena, sku: precio.sku || "", ean: precio.ean || "", marca: marca.marca,
    clave: tipo === null ? null : tipo + "|" + firma, variantes: variantes + porcentajesDe(resto), medida: medidas.medida,
    cantidad: medidas.cantidad, importe: medidas.importe,
    /* Para buscar por un nombre: con los mismos sinónimos que lo que se escribe */
    trozos: trozosDeTexto(nombreParaFicha(precio.nombre + " " + (precio.marca || "")))
  };
}

/* Lo buscado por un nombre se apunta con el nombre: el producto que lo representa puede cambiar */
function idDeFicha(ficha) {
  return ficha.idPropio || ficha.cadena + "." + ficha.sku;
}

/* ---------- Índice ---------- */
/* { fichas, porClave: Map, porEan: Map, porId: Map } */
function indiceVacio() {
  return { fichas: [], porClave: new Map(), porEan: new Map(), porId: new Map() };
}

function apuntarEn(mapa, clave, ficha) {
  const cubo = mapa.get(clave);
  if (cubo) {
    cubo.push(ficha);
  } else {
    mapa.set(clave, [ficha]);
  }
}

/* "entradas": como las de un catálogo cargado ({ precio, seccion }); desde "inicio" hasta "fin" sin incluirlo */
function indexarEntradas(indice, entradas, inicio, fin) {
  for (let i = inicio; i < fin; i++) {
    const ficha = fichaDePrecio(entradas[i].precio, entradas[i].seccion);
    indice.fichas.push(ficha);
    indice.porId.set(idDeFicha(ficha), ficha);
    if (ficha.clave !== null) { apuntarEn(indice.porClave, ficha.clave, ficha); }
    if (ficha.ean) { apuntarEn(indice.porEan, ficha.ean, ficha); }
  }
}

function construirIndice(entradas) {
  const indice = indiceVacio();
  indexarEntradas(indice, entradas, 0, entradas.length);
  return indice;
}

/* Por tandas para no dejar la pantalla parada. "alTerminar" recibe el índice */
function construirIndicePorTandas(entradas, alTerminar) {
  const indice = indiceVacio();
  function seguir(inicio) {
    const fin = Math.min(entradas.length, inicio + FICHAS_POR_TANDA);
    indexarEntradas(indice, entradas, inicio, fin);
    if (fin < entradas.length) {
      setTimeout(seguir, 0, fin);
    } else {
      alTerminar(indice);
    }
  }
  seguir(0);
}

/* ---------- "No es lo mismo" ---------- */
function idDeNoEquivalentes(id) {
  return PREFIJO_EQUIVALENCIAS + id;
}

function noEquivalentesDe(id) {
  return valorDeAjusteDeRecetas(idDeNoEquivalentes(id)) || [];
}

/* Se quedan los últimos que admite el servidor */
function marcarNoEquivalente(idDeOrigen, idDescartado) {
  const lista = noEquivalentesDe(idDeOrigen).slice();
  if (!lista.includes(idDescartado)) { lista.push(idDescartado); }
  ponerValorEn(datos.ajustesRecetas, idDeNoEquivalentes(idDeOrigen),
    lista.slice(Math.max(0, lista.length - MAXIMO_NO_EQUIVALENTES)));
}

/* Vale en los dos sentidos: desde cualquiera de los dos deja de salir el otro */
function sonDistintos(origen, candidata) {
  return noEquivalentesDe(idDeFicha(origen)).includes(idDeFicha(candidata)) ||
    noEquivalentesDe(idDeFicha(candidata)).includes(idDeFicha(origen));
}

/* ---------- Comparar ---------- */
function razonDeTamanos(origen, candidata) {
  return origen.medida && origen.medida === candidata.medida ? candidata.cantidad / origen.cantidad : null;
}

/* El mismo código, o misma marca de fábrica, mismo tipo, mismas variantes y casi el mismo tamaño */
function esElMismoEnOtroSitio(origen, candidata) {
  if (origen.ean && origen.ean === candidata.ean) { return true; }
  if (!origen.marca || origen.marca === MARCA_BLANCA || origen.marca !== candidata.marca) { return false; }
  const razon = razonDeTamanos(origen, candidata);
  return origen.variantes === candidata.variantes && razon !== null && Math.abs(razon - 1) <= MARGEN_DEL_MISMO + 1e-9;
}

function tieneTamanoParecido(origen, candidata) {
  const razon = razonDeTamanos(origen, candidata);
  return razon === null || (razon >= PARECIDO_DESDE && razon <= PARECIDO_HASTA);
}

/* Primero lo de la misma medida de menor a mayor; detrás, lo que no se puede comparar, por precio */
function ordenDeParecidos(medida) {
  function puesto(ficha) {
    return medida && ficha.medida === medida ? 0 : 1;
  }
  return function comparar(primera, segunda) {
    if (puesto(primera) !== puesto(segunda)) { return puesto(primera) - puesto(segunda); }
    if (puesto(primera) === 0) { return primera.importe - segunda.importe; }
    return primera.precio.precio - segunda.precio.precio;
  };
}

/* Mercadona repite a veces un producto con otro código: iguales a la vista, solo se enseña uno */
function sinRepetidas(fichas) {
  const vistas = new Set();
  const unicas = [];
  for (let i = 0; i < fichas.length; i++) {
    const huella = fichas[i].precio.nombre + "|" + fichas[i].precio.precio + "|" + fichas[i].cantidad;
    if (!vistas.has(huella)) {
      vistas.add(huella);
      unicas.push(fichas[i]);
    }
  }
  return unicas;
}

/* Si el origen es de una marca, la mejor de esa marca no se queda fuera */
function conSuMarca(fichas, marca) {
  const elegidas = fichas.slice(0, MAXIMO_POR_CADENA);
  if (!marca || marca === MARCA_BLANCA) { return elegidas; }
  const posicion = posicionPor(fichas, "marca", marca);
  if (posicion >= MAXIMO_POR_CADENA) { elegidas[MAXIMO_POR_CADENA - 1] = fichas[posicion]; }
  return elegidas;
}

/* Si hay con qué comparar por medida, lo de otra medida sobra */
function mejoresParecidos(fichas, medida, marca) {
  fichas.sort(ordenDeParecidos(medida));
  const comparables = [];
  const otras = [];
  for (let i = 0; i < fichas.length; i++) {
    const deOtraMedida = medida && fichas[i].medida && fichas[i].medida !== medida;
    (deOtraMedida ? otras : comparables).push(fichas[i]);
  }
  return conSuMarca(sinRepetidas(comparables.length > 0 ? comparables : otras), marca);
}

function candidatasDe(indice, origen) {
  const porTipo = origen.clave === null ? [] : indice.porClave.get(origen.clave) || [];
  const porEan = origen.ean ? indice.porEan.get(origen.ean) || [] : [];
  return Array.from(new Set(porEan.concat(porTipo)));
}

/*
 * { cadena: { mismos: [fichas], parecidos: [fichas] } } para cada una de "cadenas". "origen.porNombre": no es
 * un producto concreto (se ha buscado por el nombre), así que él también sale y nada es "el mismo"
 */
function equivalentesDe(indice, origen, cadenas) {
  const grupos = {};
  for (let i = 0; i < cadenas.length; i++) {
    grupos[cadenas[i]] = { mismos: [], parecidos: [] };
  }
  const candidatas = candidatasDe(indice, origen);
  for (let i = 0; i < candidatas.length; i++) {
    const candidata = candidatas[i];
    const esElOrigen = !origen.porNombre && idDeFicha(candidata) === idDeFicha(origen);
    if (esElOrigen || !Object.hasOwn(grupos, candidata.cadena) || sonDistintos(origen, candidata)) { continue; }
    if (!origen.porNombre && esElMismoEnOtroSitio(origen, candidata)) {
      grupos[candidata.cadena].mismos.push(candidata);
    } else if (tieneTamanoParecido(origen, candidata)) {
      grupos[candidata.cadena].parecidos.push(candidata);
    }
  }
  for (let i = 0; i < cadenas.length; i++) {
    const deLaCadena = grupos[cadenas[i]];
    deLaCadena.mismos = sinRepetidas(deLaCadena.mismos.sort(ordenDeParecidos(origen.medida))).slice(0, MAXIMO_POR_CADENA);
    const marca = deLaCadena.mismos.length > 0 || origen.porNombre ? "" : origen.marca;
    deLaCadena.parecidos = mejoresParecidos(deLaCadena.parecidos, origen.medida, marca);
  }
  return grupos;
}

/* ---------- Partir de un nombre ---------- */
/* Como se dice en casa y como lo llaman las tiendas, con el texto ya normalizado */
const NOMBRES_DE_CASA = {
  "pan": "baguette", "pan para hornear": "baguette", "pan de hornear": "baguette", "barra": "baguette",
  "agua": "agua mineral", "huevo": "huevos l", "huevos": "huevos l", "sal": "sal fina", "cafe": "cafe molido", "yogur": "yogur natural", "jamon york": "jamon cocido", "jamon de york": "jamon cocido"
};
/* Lo que no se elige por alguien que no lo ha pedido */
const PATRON_ESPECIAL = /singluten|sinlactosa|congelado|bebe|sinazucar|sinalcohol|descafeinado|integral|virgenextra|virgen/g;

function textoQueSeBusca(texto) {
  const dicho = normalizar(texto).replace(/\s+/g, " ").trim();
  return nombreParaFicha(Object.hasOwn(NOMBRES_DE_CASA, dicho) ? NOMBRES_DE_CASA[dicho] : dicho);
}

function pideLoEspecial(clave, buscado) {
  const especiales = clave.slice(clave.indexOf("|")).match(PATRON_ESPECIAL) || [];
  /* En los grupos va junto y escrito, separado */
  const dicho = buscado.replace("virgen extra", "virgenextra");
  for (let i = 0; i < especiales.length; i++) {
    if (!dicho.includes(especiales[i])) { return false; }
  }
  return true;
}

/* "entera": la palabra tal cual (o en singular o plural); si no, vale como principio de otra */
function comienzaCon(trozo, palabra, entera) {
  if (!entera) { return trozoCoincide(trozo, palabra); }
  return formasDeBusqueda(trozo).includes(palabra) || formasDeBusqueda(palabra).includes(trozo);
}

function tieneTodas(trozos, palabras, entera) {
  for (let i = 0; i < palabras.length; i++) {
    let esta = false;
    for (let j = 0; j < trozos.length && !esta; j++) {
      esta = comienzaCon(trozos[j], palabras[i], entera);
    }
    if (!esta) { return false; }
  }
  return true;
}

/* Las que tienen todas las palabras; si alguna empieza por la primera, solo esas */
function fichasConPalabras(indice, palabras, entera) {
  const todas = [];
  const queEmpiezan = [];
  for (let i = 0; i < indice.fichas.length; i++) {
    const ficha = indice.fichas[i];
    if (ficha.clave === null || !tieneTodas(ficha.trozos, palabras, entera)) { continue; }
    todas.push(ficha);
    if (comienzaCon(ficha.trozos[0], palabras[0], entera)) { queEmpiezan.push(ficha); }
  }
  return queEmpiezan.length > 0 ? queEmpiezan : todas;
}

/* Lo que se suele querer decir: sin rarezas no pedidas, en más súper y, a igualdad, con más productos */
function puntosDeGrupo(cubo, buscado) {
  const cadenas = new Set();
  for (let i = 0; i < cubo.length; i++) {
    cadenas.add(cubo[i].cadena);
  }
  const corriente = pideLoEspecial(cubo[0].clave, buscado) ? PESO_DE_LO_CORRIENTE : 0;
  return corriente + cadenas.size * PESO_DE_UNA_CADENA + cubo.length;
}

function grupoMasHabitual(fichas, buscado) {
  const porClave = new Map();
  for (let i = 0; i < fichas.length; i++) {
    apuntarEn(porClave, fichas[i].clave, fichas[i]);
  }
  let elegido = null;
  let mejor = 0;
  for (const cubo of porClave.values()) {
    const puntos = puntosDeGrupo(cubo, buscado);
    if (puntos > mejor) {
      mejor = puntos;
      elegido = cubo;
    }
  }
  return elegido;
}

/* El de tamaño intermedio representa al grupo */
function compararPorCantidad(primera, segunda) {
  return (primera.cantidad || 0) - (segunda.cantidad || 0) || primera.sku.localeCompare(segunda.sku);
}

function representanteDe(fichas) {
  const ordenadas = fichas.slice().sort(compararPorCantidad);
  return ordenadas[Math.floor(ordenadas.length / 2)];
}

/* Para lo que no es un producto de un catálogo: una ficha "porNombre", o null si no hay nada así */
function fichaPorNombre(indice, texto) {
  const buscado = textoQueSeBusca(texto);
  const consulta = analizarBusqueda(buscado);
  if (!consulta) { return null; }
  /* Primero con las palabras enteras ("sal" no es "salsa") y, si no hay nada, como principio de otra */
  let halladas = fichasConPalabras(indice, consulta.palabras, true);
  if (halladas.length === 0) { halladas = fichasConPalabras(indice, consulta.palabras, false); }
  if (halladas.length === 0) { return null; }
  const propio = "nombre." + consulta.palabras.join(" ").slice(0, MAXIMO_LETRAS_DE_UN_ID);
  return Object.assign({}, representanteDe(grupoMasHabitual(halladas, buscado)), { porNombre: true, idPropio: propio });
}

/* ---------- Partir de lo que se está mirando ---------- */
/* Los vinculados a un producto de la familia, en el orden de los súper: { cadena: ficha } */
function fichasVinculadas(indice, producto) {
  const enlaces = producto.enlacesExternos || {};
  const vinculadas = {};
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    const ficha = indice.porId.get(CADENAS_CON_PRECIOS[i] + "." + enlaces[CADENAS_CON_PRECIOS[i]]);
    if (ficha) { vinculadas[CADENAS_CON_PRECIOS[i]] = ficha; }
  }
  return vinculadas;
}

function fichaPorCodigos(indice, codigos) {
  for (let i = 0; i < codigos.length; i++) {
    const conEseCodigo = indice.porEan.get(eanDePrecio(codigos[i]));
    if (conEseCodigo) { return conEseCodigo[0]; }
  }
  return null;
}

/* Lo vinculado manda; después su código de barras y, si no, su nombre */
function origenDeProducto(indice, producto) {
  const vinculadas = Object.values(fichasVinculadas(indice, producto));
  return vinculadas[0] || fichaPorCodigos(indice, producto.codigos || []) || fichaPorNombre(indice, producto.nombre);
}

/*
 * Una oferta o un precio que se está mirando: { cadena, sku, nombre, marca, precio, porMedida, ean }. Si no está
 * en el catálogo, se saca la ficha de lo que dice; y si eso no se parece a nada, se busca por el nombre
 */
function origenDeSuelto(indice, suelto) {
  const delCatalogo = indice.porId.get(suelto.cadena + "." + suelto.sku);
  if (delCatalogo) { return delCatalogo; }
  if (suelto.precio) {
    const propia = fichaDePrecio(suelto, null);
    if (candidatasDe(indice, propia).length > 0) { return propia; }
  }
  return fichaPorNombre(indice, suelto.nombre);
}

/* ---------- "Más barato" ---------- */
/* La medida del origen o, si no la tiene, la que más se repite; null si no hay ninguna */
function medidaQueManda(origen, fichas) {
  if (origen.medida) { return origen.medida; }
  const cuantas = {};
  let elegida = null;
  for (let i = 0; i < fichas.length; i++) {
    const medida = fichas[i].medida;
    if (!medida) { continue; }
    cuantas[medida] = (cuantas[medida] || 0) + 1;
    if (elegida === null || cuantas[medida] > cuantas[elegida]) { elegida = medida; }
  }
  return elegida;
}

function medidasDeFichas(fichas) {
  const medidas = [];
  for (let i = 0; i < fichas.length; i++) {
    medidas.push(fichas[i].medida);
  }
  return medidas;
}

/* Los ids de las más baratas entre las de la misma medida; ninguna si no hay dos tiendas que comparar en ella */
function idsMasBaratos(origen, fichas) {
  const medida = medidaQueManda(origen, fichas);
  const rivales = [];
  const tiendas = new Set();
  let minimo = Infinity;
  for (let i = 0; i < fichas.length; i++) {
    if (medida && fichas[i].medida === medida) {
      rivales.push(fichas[i]);
      tiendas.add(fichas[i].cadena);
      minimo = Math.min(minimo, fichas[i].importe);
    }
  }
  const ids = new Set();
  if (tiendas.size < 2 || !seComparaEnMedida(medida, medidasDeFichas(fichas))) { return ids; }
  for (let i = 0; i < rivales.length; i++) {
    if (rivales[i].importe - minimo < DIFERENCIA_DE_EMPATE - 1e-9) { ids.add(idDeFicha(rivales[i])); }
  }
  return ids;
}

/* ---------- El índice de los catálogos cargados ---------- */
/* "de": los catálogos con los que está hecho (o haciéndose) */
let indiceDeCatalogos = { de: [], indice: null };

function catalogosConPrecios() {
  const hay = [];
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    const cargado = catalogos.cargados[CADENAS_CON_PRECIOS[i]];
    if (cargado && cargado.entradas.length > 0) { hay.push(cargado); }
  }
  return hay;
}

/* Aún puede llegar alguno: ni está ni ha fallado */
function faltaAlgunCatalogo() {
  for (let i = 0; i < CADENAS_CON_PRECIOS.length; i++) {
    if (!catalogos.cargados[CADENAS_CON_PRECIOS[i]] && !catalogos.fallidos[CADENAS_CON_PRECIOS[i]]) { return true; }
  }
  return false;
}

/*
 * { estado: "listo" | "preparando" | "sin", indice }. Se hace una vez por publicación; "alEstarListo" se llama
 * cuando acaba de prepararse
 */
function indiceDeComparar(alEstarListo) {
  const hay = catalogosConPrecios();
  if (estaSincronizado() && faltaAlgunCatalogo()) { return { estado: "preparando", indice: null }; }
  if (hay.length === 0) {
    /* Al cerrar sesión o cambiar de familia se suelta lo que hubiera */
    indiceDeCatalogos = { de: [], indice: null };
    return { estado: "sin", indice: null };
  }
  if (!mismosElementos(hay, indiceDeCatalogos.de)) {
    const pedido = { de: hay, indice: null };
    indiceDeCatalogos = pedido;
    let entradas = [];
    for (let i = 0; i < hay.length; i++) {
      entradas = entradas.concat(hay[i].entradas);
    }
    construirIndicePorTandas(entradas, function guardarIndice(indice) {
      pedido.indice = indice;
      if (indiceDeCatalogos === pedido) { alEstarListo(); }
    });
  }
  const indice = indiceDeCatalogos.indice;
  return { estado: indice ? "listo" : "preparando", indice: indice };
}

function mismosElementos(unos, otros) {
  if (unos.length !== otros.length) { return false; }
  for (let i = 0; i < unos.length; i++) {
    if (unos[i] !== otros[i]) { return false; }
  }
  return true;
}
