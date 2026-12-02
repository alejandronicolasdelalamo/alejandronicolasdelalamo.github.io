"use strict";
/*
 * Ingredientes del recetario (solo datos, sin DOM). Lo que usan las recetas de recetario.js.
 *
 * grupo: verdura, fruta, legumbre, cereal, integral, carne, carneProcesada, pescado (incluye marisco),
 *   lacteo, huevo, grasa, azucar u otro (aquí va también la patata).
 * alergenos: claves de los 14 de la UE: gluten, crustaceos, huevo, pescado, cacahuetes, soja, leche,
 *   frutos_cascara, apio, mostaza, sesamo, sulfitos, altramuces, moluscos. Van por lo alto: si un
 *   producto de ese tipo suele poder llevarlo, se pone. No sustituyen a leer la etiqueta.
 * basico: se da por hecho que está en casa y no se le pone precio.
 * gPorUd: gramos (aproximados) de una unidad, para pasar de "ud" a gramos; null si no tiene sentido.
 * enCasa: nombres con los que puede estar apuntado en casa.
 * buscar: cómo encontrarlo en el catálogo de un súper (null: sin precio).
 *   El nombre del producto se compara en minúsculas, sin tildes y con todo lo que no sea letra, número
 *   o "%" convertido en un espacio, y con un espacio delante y otro detrás. Cada palabra de "todas" y de
 *   "ninguna" casa con el principio de una palabra ("cocid" vale para cocido y cocidas); si acaba en
 *   espacio, tiene que ser la palabra entera ("col "). Se exigen todas las de "todas" y ninguna de
 *   "ninguna". medida: la del precio por medida (kg, litro o ud). minimo y maximo: tamaño del envase
 *   en gramos si es kg, en mililitros si es litro y en unidades si es ud (con un 1 % de margen).
 *   De lo que casa se elige lo más barato por medida.
 */
const INGREDIENTES_DE_RECETA = {
  cebolla: {
    nombre: "Cebollas", grupo: "verdura", alergenos: [], basico: false, gPorUd: 150,
    enCasa: ["cebolla", "cebollas"],
    buscar: {
      todas: ["cebolla"],
      ninguna: [
        "frit", "crujiente", "crema", "sopa", "aro", "polvo", "encurtid", "caramel", "cebollino",
        "cebolleta", "deshidrat", "salsa", "snack", "patata", "pizza", "vinagre", "queso", "troceada"
      ],
      medida: "kg", minimo: 200, maximo: 3000
    }
  },
  ajo: {
    nombre: "Ajos", grupo: "verdura", alergenos: [], basico: false, gPorUd: 5,
    enCasa: ["ajo", "ajos", "diente de ajo"],
    buscar: {
      todas: ["ajo"],
      ninguna: [
        "polvo", "salsa", "granulad", "pan", "aceite", "negro", "tierno", "puerro", "molido", "picad",
        "perejil", "crema", "sopa", "gamba", "pollo", "aceitun", "queso", "mayonesa", "pasta", "pate",
        "frit", "pimiento", "baguette", "troceado", "arriero", "alin", "en grano", "sal ", "picatoste",
        "ajillo", "ajonjoli"
      ],
      medida: "kg", minimo: 50, maximo: 500
    }
  },
  tomate: {
    nombre: "Tomates", grupo: "verdura", alergenos: [], basico: false, gPorUd: 120,
    enCasa: ["tomate", "tomates"],
    buscar: {
      todas: ["tomate"],
      ninguna: [
        "frit", "triturad", "salsa", "seco", "ketchup", "concentrad", "zumo", "rallad", "entero", "pelad",
        "natural", "sopa", "crema", "gazpacho", "mermelada", "atun", "sardina", "caballa", "mejillon",
        "pasta", "conserva", "troce", "tacos", "doble", "polvo", "aceite", "snack", "patata", "pizza",
        "arroz", "tortellini", "ravioli", "bonito", "queso", "mozzarella", "pan", "oregano", "albahaca",
        "para untar", "huevo", "galleta", "tortita", "crackers", "aroma", "hummus", "pesto", "margarita",
        "ensalada",
        "cherry", "kumato", "tamizado", "alubia", "sofrito", "helice"
      ],
      medida: "kg", minimo: 100, maximo: 2500
    }
  },
  "tomate-triturado": {
    nombre: "Tomate triturado", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["tomate triturado"],
    buscar: {
      todas: ["tomate", "triturad"],
      ninguna: ["frit", "salsa", "ajo", "cebolla", "albahaca", "aceite"],
      medida: "kg", minimo: 350, maximo: 1500
    }
  },
  "tomate-frito": {
    nombre: "Tomate frito", grupo: "verdura", alergenos: ["apio"], basico: false, gPorUd: null,
    enCasa: ["tomate frito"],
    buscar: {
      todas: ["tomate", "frito"],
      ninguna: [
        "atun", "pisto", "sardina", "caballa", "mejillon", "calamar", "picant", "albondiga", "huevo",
        "carne", "pasta", "arroz", "bacalao", "magro"
      ],
      medida: "kg", minimo: 300, maximo: 900
    }
  },
  "pimiento-rojo": {
    nombre: "Pimientos rojos", grupo: "verdura", alergenos: [], basico: false, gPorUd: 200,
    enCasa: ["pimiento rojo", "pimientos rojos"],
    buscar: {
      todas: ["pimiento", "rojo"],
      ninguna: [
        "asad", "tira", "bote", "lata", "conserva", "piquillo", "salsa", "seco", "molid", "relleno",
        "encurtid", "congelad", "mojo", "pesto", "crema", "mezcla", "brocheta", "diamir", "morron",
        "y verde", "pollo"
      ],
      medida: "kg", minimo: 150, maximo: 1500
    }
  },
  "pimiento-verde": {
    nombre: "Pimientos verdes", grupo: "verdura", alergenos: [], basico: false, gPorUd: 80,
    enCasa: ["pimiento verde", "pimientos verdes"],
    buscar: {
      todas: ["pimiento", "verde"],
      ninguna: [
        "asad", "tira", "bote", "lata", "conserva", "salsa", "frit", "encurtid", "congelad", "padron",
        "aceitun", "mojo", "guindilla", "mezcla", "brocheta", "y rojo", "pollo", "tocino", "rojo y"
      ],
      medida: "kg", minimo: 80, maximo: 1500
    }
  },
  zanahoria: {
    nombre: "Zanahorias", grupo: "verdura", alergenos: [], basico: false, gPorUd: 80,
    enCasa: ["zanahoria", "zanahorias"],
    buscar: {
      todas: ["zanahoria"],
      ninguna: [
        "rallad", "baby", "zumo", "crema", "guisante", "conserva", "bote", "juliana", "ensalada", "potito",
        "tarrito", "snack", "cocid", "judia", "menestra", "sopa", "pure", "tira", "brocoli", "coliflor"
      ],
      medida: "kg", minimo: 300, maximo: 2000
    }
  },
  patata: {
    nombre: "Patatas", grupo: "otro", alergenos: [], basico: false, gPorUd: 180,
    enCasa: ["patata", "patatas"],
    buscar: {
      todas: ["patata"],
      ninguna: [
        "frit", "chips", "pure", "gajo", "prefrit", "congelad", "snack", "ondulad", "tortilla", "sabor",
        "paja", "bravas", "microondas", "vapor", "cocid", "asad", "crema", "sopa", "ensalad", "jamon",
        "horno", "boniato", "aceite", "light", "original", "sal ", "pringles", "lisas", "artesan",
        "rustic", "corte", "palitos", "croqueta", "deluxe", "guarnicion", "aros"
      ],
      medida: "kg", minimo: 200, maximo: 5000
    }
  },
  calabacin: {
    nombre: "Calabacines", grupo: "verdura", alergenos: [], basico: false, gPorUd: 300,
    enCasa: ["calabacín", "calabacines"],
    buscar: {
      todas: ["calabacin"],
      ninguna: [
        "crema", "pure", "sopa", "frit", "tallarin", "espagueti", "noodle", "relleno", "pisto",
        "hamburguesa", "quinoa", "pizza", "pasta", "queso", "salteado", "verdura"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  berenjena: {
    nombre: "Berenjenas", grupo: "verdura", alergenos: [], basico: false, gPorUd: 300,
    enCasa: ["berenjena", "berenjenas"],
    buscar: {
      todas: ["berenjena"],
      ninguna: [
        "frit", "almagro", "encurtid", "alin", "rebozad", "relleno", "crema", "asad", "pisto", "pate",
        "lasana", "mediterranea"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  espinaca: {
    nombre: "Espinacas", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["espinacas"],
    buscar: {
      todas: ["espinaca"],
      ninguna: [
        "garbanzo", "crema", "bechamel", "pizza", "canelon", "ravioli", "croqueta", "tortellini",
        "empanad", "pasta", "queso", "lasana", "hamburguesa", "nata", "tortilla", "quiche", "sopa", "pure",
        "potito", "tarrito", "espagueti", "tallarin", "fusilli", "macarron", "gnocchi", "noodle", "wrap",
        "tortita", "margarita"
      ],
      medida: "kg", minimo: 200, maximo: 1000
    }
  },
  lechuga: {
    nombre: "Lechuga", grupo: "verdura", alergenos: [], basico: false, gPorUd: 400,
    enCasa: ["lechuga"],
    buscar: {
      todas: ["lechuga"],
      ninguna: ["salsa", "sandwich", "ensaladilla", "cogollo"],
      medida: "ud", minimo: 1, maximo: 3
    }
  },
  brocoli: {
    nombre: "Brócoli", grupo: "verdura", alergenos: [], basico: false, gPorUd: 400,
    enCasa: ["brócoli"],
    buscar: {
      todas: ["brocoli"],
      ninguna: [
        "arroz", "crema", "pure", "mix", "mezcla", "menestra", "salteado", "potito", "tarrito",
        "hamburguesa", "croqueta", "pizza", "coliflor", "zanahoria", "pasta", "queso"
      ],
      medida: "kg", minimo: 250, maximo: 1200
    }
  },
  coliflor: {
    nombre: "Coliflor", grupo: "verdura", alergenos: [], basico: false, gPorUd: 800,
    enCasa: ["coliflor"],
    buscar: {
      todas: ["coliflor"],
      ninguna: [
        "arroz", "crema", "pure", "mix", "mezcla", "menestra", "brocoli", "encurtid", "vinagre", "pizza",
        "gratinad", "bechamel"
      ],
      medida: "kg", minimo: 250, maximo: 2000
    }
  },
  "judia-verde": {
    nombre: "Judías verdes", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["judías verdes"],
    buscar: {
      todas: ["judia", "verde"],
      ninguna: [
        "menestra", "mezcla", "mix", "patata", "zanahoria", "jamon", "salteado", "potito", "tarrito",
        "ensalad", "te "
      ],
      medida: "kg", minimo: 250, maximo: 1500
    }
  },
  champinon: {
    nombre: "Champiñones", grupo: "verdura", alergenos: [], basico: false, gPorUd: 20,
    enCasa: ["champiñón", "champiñones"],
    buscar: {
      todas: ["champinon"],
      ninguna: [
        "crema", "sopa", "salsa", "ajillo", "pizza", "relleno", "croqueta", "arroz", "pasta", "tortellini",
        "ravioli", "conserva", "bote", "lata", "al natural", "pate", "jamon", "queso", "setas"
      ],
      medida: "kg", minimo: 200, maximo: 1000
    }
  },
  puerro: {
    nombre: "Puerros", grupo: "verdura", alergenos: [], basico: false, gPorUd: 200,
    enCasa: ["puerro", "puerros"],
    buscar: {
      todas: ["puerro"],
      ninguna: ["crema", "sopa", "pure", "patata", "zanahoria", "quiche", "croqueta", "caldo", "verdura"],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  calabaza: {
    nombre: "Calabaza", grupo: "verdura", alergenos: [], basico: false, gPorUd: 1000,
    enCasa: ["calabaza"],
    buscar: {
      todas: ["calabaza"],
      ninguna: [
        "crema", "sopa", "pure", "pipa", "semilla", "pan", "ravioli", "tortellini", "gnocchi", "croqueta",
        "zumo", "cabello", "hamburguesa", "potito", "tarrito", "verdura", "zanahoria", "boniato"
      ],
      medida: "kg", minimo: 250, maximo: 2500
    }
  },
  guisante: {
    nombre: "Guisantes", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["guisantes"],
    buscar: {
      todas: ["guisante"],
      ninguna: [
        "zanahoria", "jamon", "menestra", "mezcla", "ensalad", "crema", "pure", "wasabi", "snack",
        "potito", "tarrito", "arroz", "salteado", "champu"
      ],
      medida: "kg", minimo: 250, maximo: 1000
    }
  },
  "maiz-dulce": {
    nombre: "Maíz dulce", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["maíz", "maíz dulce"],
    buscar: {
      todas: ["maiz", "dulce"],
      ninguna: ["palomita", "tortita", "snack", "harina", "ensalad", "frito", "mazorca", "mix", "mezcla", "copos"],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  perejil: {
    nombre: "Perejil", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["perejil"],
    buscar: {
      todas: ["perejil"],
      ninguna: ["ajo", "salsa", "aceite", "hueso", "perro"],
      medida: "kg", minimo: 1, maximo: 200
    }
  },
  aguacate: {
    nombre: "Aguacates", grupo: "fruta", alergenos: [], basico: false, gPorUd: 200,
    enCasa: ["aguacate", "aguacates"],
    buscar: {
      todas: ["aguacate"],
      ninguna: [
        "aceite", "salsa", "guacamole", "crema", "champu", "mascarilla", "jabon", "gel", "hummus",
        "mayonesa", "batido", "yogur", "helado"
      ],
      medida: "kg", minimo: 200, maximo: 1000
    }
  },
  limon: {
    nombre: "Limones", grupo: "fruta", alergenos: [], basico: false, gPorUd: 120,
    enCasa: ["limón", "limones"],
    buscar: {
      todas: ["limon"],
      ninguna: [
        "zumo", "exprimid", "refresco", "yogur", "helado", "galleta", "aroma", "detergente",
        "lavavajillas", "limpia", "gel", "jabon", "infusion", "te ", "caramelo", "sorbete", "tarta",
        "bizcocho", "mousse", "agua", "cerveza", "sabor", "salsa", "mayonesa", "pimienta", "ambientador",
        "suavizante", "friegasuelos", "bebida", "sal ", "bolsas", "kombucha", "chicle", "tonica",
        "isotonic", "crema"
      ],
      medida: "kg", minimo: 150, maximo: 2000
    }
  },
  platano: {
    nombre: "Plátanos", grupo: "fruta", alergenos: [], basico: false, gPorUd: 150,
    enCasa: ["plátano", "plátanos", "bananas"],
    buscar: {
      todas: ["platano"],
      ninguna: [
        "frito", "chips", "macho", "yogur", "batido", "potito", "tarrito", "sabor", "snack", "deshidrat",
        "zumo", "smoothie", "gelatina", "pure", "galleta", "cereal", "barrita", "fresa", "leche", "bebida",
        "pouch", "manzana"
      ],
      medida: "kg", minimo: 150, maximo: 2000
    }
  },
  manzana: {
    nombre: "Manzanas", grupo: "fruta", alergenos: [], basico: false, gPorUd: 180,
    enCasa: ["manzana", "manzanas"],
    buscar: {
      todas: ["manzana"],
      ninguna: [
        "zumo", "refresco", "yogur", "compota", "potito", "tarrito", "pure", "vinagre", "sidra", "sabor",
        "snack", "deshidrat", "tarta", "gel", "champu", "jabon", "infusion", "bebida", "nectar", "licor",
        "salsa", "gelatina", "smoothie", "galleta", "barrita", "pastel", "hojaldre", "empanadilla",
        "chips", "ambientador", "mermelada", "morcilla", "canela", "te "
      ],
      medida: "kg", minimo: 150, maximo: 2500
    }
  },
  naranja: {
    nombre: "Naranjas", grupo: "fruta", alergenos: [], basico: false, gPorUd: 200,
    enCasa: ["naranja", "naranjas"],
    buscar: {
      todas: ["naranja"],
      ninguna: [
        "zumo", "refresco", "yogur", "mermelada", "nectar", "sabor", "chocolate", "galleta", "bebida",
        "gel", "jabon", "detergente", "limpia", "licor", "infusion", "te ", "caramelo", "piel", "confitad",
        "bizcocho", "pato", "salsa", "agua", "isotonic", "gelatina", "sorbete", "helado", "batido",
        "tonica", "cola ", "gaseosa", "fanta", "mousse", "ambientador"
      ],
      medida: "kg", minimo: 500, maximo: 5000
    }
  },
  fresa: {
    nombre: "Fresas", grupo: "fruta", alergenos: [], basico: false, gPorUd: 15,
    enCasa: ["fresa", "fresas", "fresones"],
    buscar: {
      todas: ["fresa"],
      ninguna: [
        "yogur", "mermelada", "sabor", "batido", "helado", "galleta", "gelatina", "zumo", "nectar",
        "caramelo", "chicle", "leche", "bebida", "postre", "tarta", "nata", "barrita", "cereal",
        "dentifrico", "gominola", "mousse", "queso", "petit", "gel", "chuche", "licor", "sirope",
        "golosina", "potito", "tarrito", "smoothie", "platano", "confitura", "bifidus", "brazo", "relleno",
        "bizcocho"
      ],
      medida: "kg", minimo: 250, maximo: 1000
    }
  },
  pasas: {
    nombre: "Pasas", grupo: "fruta", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["pasas"],
    buscar: {
      todas: ["pasas "],
      ninguna: [
        "chocolate", "cereal", "galleta", "pan", "muesli", "barrita", "mezcla", "mix", "coctel", "nuez",
        "queso", "bizcocho", "ciruela", "bifidus", "tosta"
      ],
      medida: "kg", minimo: 80, maximo: 500
    }
  },
  aceitunas: {
    nombre: "Aceitunas", grupo: "otro", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["aceitunas", "olivas"],
    buscar: {
      todas: ["aceituna"],
      ninguna: [
        "aceite", "pate", "pan", "pizza", "pasta", "snack", "cebolla", "queso", "vinagre", "salsa",
        "picos", "empanad", "mayonesa", "crema", "ensalada", "mortadela", "chopped", "pavo", "anchoa"
      ],
      medida: "kg", minimo: 100, maximo: 500
    }
  },
  lenteja: {
    nombre: "Lentejas", grupo: "legumbre", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["lentejas"],
    buscar: {
      todas: ["lenteja"],
      ninguna: [
        "cocid", "bote", "ensalada", "crema", "chorizo", "verdura", "estofad", "riojana", "guisad",
        "hummus", "snack", "pasta", "tortita", "lata", "jamon", "arroz", "hamburguesa", "sopa", "quinoa",
        "potito", "receta", "jardinera"
      ],
      medida: "kg", minimo: 400, maximo: 2000
    }
  },
  "garbanzo-cocido": {
    nombre: "Garbanzos cocidos", grupo: "legumbre", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["garbanzos", "garbanzos cocidos"],
    buscar: {
      todas: ["garbanzo", "cocid"],
      ninguna: [
        "espinaca", "callos", "bacalao", "chorizo", "estofad", "guisad", "hummus", "snack", "verdura",
        "ensalada", "crema"
      ],
      medida: "kg", minimo: 300, maximo: 1000
    }
  },
  "alubia-cocida": {
    nombre: "Alubias cocidas", grupo: "legumbre", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["alubias", "alubias cocidas", "judías blancas"],
    buscar: {
      todas: ["alubia", "cocid"],
      ninguna: [
        "chorizo", "estofad", "guisad", "verdura", "ensalada", "morcilla", "compango", "fabada", "jamon",
        "almeja", "callos"
      ],
      medida: "kg", minimo: 300, maximo: 1000
    }
  },
  tofu: {
    nombre: "Tofu", grupo: "legumbre", alergenos: ["soja"], basico: false, gPorUd: null,
    enCasa: ["tofu"],
    buscar: {
      todas: ["tofu"],
      ninguna: ["salsa", "hamburguesa", "salchicha", "pate", "postre", "sopa", "ravioli", "empanad"],
      medida: "kg", minimo: 150, maximo: 600
    }
  },
  arroz: {
    nombre: "Arroz", grupo: "cereal", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["arroz"],
    buscar: {
      todas: ["arroz"],
      ninguna: [
        "integral", "leche", "tortita", "bebida", "vinagre", "harina", "fideo", "noodle", "microondas",
        "vaso", "vasito", "cocido", "delicias", "paella", "marisco", "pollo", "verdura", "galleta",
        "snack", "cereal", "chocolate", "basmati", "jazmin", "salvaje", "sushi", "papel", "salteado",
        "preparado", "sabroz", "risotto", "negro", "cubana", "curry", "champinon", "setas", "inflado",
        "crispies", "copos", "rojo", "quinoa", "gato", "perro"
      ],
      medida: "kg", minimo: 500, maximo: 5000
    }
  },
  macarron: {
    nombre: "Macarrones", grupo: "cereal", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["macarrones", "pasta", "espirales"],
    buscar: {
      todas: ["macarron"],
      ninguna: [
        "integral", "gratinad", "carbonara", "bolonesa", "queso", "tomate", "chorizo", "huevo", "gluten",
        "preparad", "microondas", "vegetal", "verdura", "lenteja", "garbanzo", "atun", "salsa", "fresc"
      ],
      medida: "kg", minimo: 400, maximo: 2000
    }
  },
  fideo: {
    nombre: "Fideos", grupo: "cereal", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["fideos"],
    buscar: {
      todas: ["fideo"],
      ninguna: [
        "integral", "sopa", "sobre", "arroz", "transparent", "soja", "oriental", "yakisoba", "preparad",
        "huevo", "gluten", "chocolate", "noodle", "pollo", "konjac", "udon", "vaso", "cup", "instant"
      ],
      medida: "kg", minimo: 250, maximo: 1000
    }
  },
  pan: {
    nombre: "Pan de barra", grupo: "cereal", alergenos: ["gluten", "soja", "sesamo"], basico: false, gPorUd: 250,
    enCasa: ["pan", "barra de pan"],
    buscar: {
      todas: ["barra"],
      ninguna: [
        "integral", "chocolate", "cereal", "proteina", "labial", "turron", "helado", "queso", "fuet",
        "sin gluten", "dulce", "pescado", "cacao", "mantequilla", "salami", "mortadela", "chopped",
        "jamon", "bizcocho", "galleta", "sonido", "desodorante", "jabon", "pegamento", "surimi", "ajo"
      ],
      medida: "kg", minimo: 200, maximo: 600
    }
  },
  "pan-integral": {
    nombre: "Pan de molde integral", grupo: "integral", alergenos: ["gluten", "soja", "leche", "sesamo"], basico: false, gPorUd: 30,
    enCasa: ["pan integral", "pan de molde integral"],
    buscar: {
      todas: ["pan", "molde", "integral"],
      ninguna: ["sin gluten", "brioche"],
      medida: "kg", minimo: 300, maximo: 1000
    }
  },
  "pan-rallado": {
    nombre: "Pan rallado", grupo: "cereal", alergenos: ["gluten", "soja", "sesamo"], basico: false, gPorUd: null,
    enCasa: ["pan rallado"],
    buscar: {
      todas: ["pan rallado"],
      ninguna: ["gluten", "integral"],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  harina: {
    nombre: "Harina de trigo", grupo: "cereal", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["harina", "harina de trigo"],
    buscar: {
      todas: ["harina", "trigo"],
      ninguna: [
        "integral", "gluten", "maiz", "garbanzo", "avena", "centeno", "espelta", "sarraceno", "arroz",
        "bizcocho", "preparad", "freir", "rebozar", "tempura", "pizza", "tortita", "fuerza"
      ],
      medida: "kg", minimo: 500, maximo: 2000
    }
  },
  "tortilla-trigo": {
    nombre: "Tortillas de trigo", grupo: "cereal", alergenos: ["gluten", "sulfitos"], basico: false, gPorUd: 40,
    enCasa: ["tortillas de trigo", "wraps"],
    buscar: {
      todas: ["tortilla", "trigo"],
      ninguna: ["integral", "patata", "francesa", "maiz", "chips", "snack", "gluten"],
      medida: "kg", minimo: 200, maximo: 800
    }
  },
  "masa-pizza": {
    nombre: "Masa de pizza", grupo: "cereal", alergenos: ["gluten", "soja", "leche"], basico: false, gPorUd: null,
    enCasa: ["masa de pizza"],
    buscar: {
      todas: ["masa", "pizza"],
      ninguna: ["sin gluten", "integral", "harina"],
      medida: "kg", minimo: 200, maximo: 600
    }
  },
  "arroz-integral": {
    nombre: "Arroz integral", grupo: "integral", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["arroz integral"],
    buscar: {
      todas: ["arroz", "integral"],
      ninguna: [
        "tortita", "microondas", "vaso", "vasito", "cocido", "galleta", "bebida", "leche", "fideo",
        "noodle", "quinoa", "verdura", "snack", "cereal", "chocolate", "preparad", "salteado"
      ],
      medida: "kg", minimo: 500, maximo: 2000
    }
  },
  "macarron-integral": {
    nombre: "Macarrones integrales", grupo: "integral", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["pasta integral", "macarrones integrales"],
    buscar: {
      todas: ["macarron", "integral"],
      ninguna: ["gluten", "preparad", "microondas", "queso", "tomate", "salsa"],
      medida: "kg", minimo: 400, maximo: 1000
    }
  },
  avena: {
    nombre: "Copos de avena", grupo: "integral", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["avena", "copos de avena"],
    buscar: {
      todas: ["copos", "avena"],
      ninguna: [
        "chocolate", "galleta", "barrita", "bebida", "muesli", "granola", "crunchy", "miel", "fruta",
        "proteina", "sabor", "cacao", "papilla", "trigo", "maiz", "arroz"
      ],
      medida: "kg", minimo: 350, maximo: 1500
    }
  },
  quinoa: {
    nombre: "Quinoa", grupo: "integral", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["quinoa"],
    buscar: {
      todas: ["quinoa"],
      ninguna: [
        "vaso", "vasito", "microondas", "ensalada", "arroz", "lenteja", "verdura", "preparad", "galleta",
        "tortita", "barrita", "pan", "bebida", "hamburguesa", "salteado", "mix", "mezcla", "cocid",
        "leche", "pasta", "snack", "cereales", "muesli"
      ],
      medida: "kg", minimo: 200, maximo: 1000
    }
  },
  "pechuga-pollo": {
    nombre: "Pechuga de pollo", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["pechuga de pollo", "pollo"],
    buscar: {
      todas: ["pechuga", "pollo"],
      ninguna: [
        "empanad", "cocid", "fiambre", "lonchas", "adobad", "marinad", "rellen", "braseada", "asad",
        "horno", "gato", "perro", "sopa", "caldo", "hamburguesa", "nugget", "ahumad", "jamon",
        "precocinad", "kebab", "curry", "barbacoa", "ajillo", "limon", "especia", "rebozad", "crujiente",
        "ensalada", "sandwich", "pate", "salsa", "york", "lote"
      ],
      medida: "kg", minimo: 250, maximo: 2000
    }
  },
  "muslo-pollo": {
    nombre: "Muslos de pollo (jamoncitos)", grupo: "carne", alergenos: [], basico: false, gPorUd: 200,
    enCasa: ["muslos de pollo", "jamoncitos de pollo"],
    buscar: {
      todas: ["jamoncito", "pollo"],
      ninguna: [
        "empanad", "cocid", "adobad", "marinad", "rellen", "asad", "gato", "perro", "barbacoa", "ajillo",
        "limon", "especia", "precocinad", "confitad", "salsa", "lote", "patatas"
      ],
      medida: "kg", minimo: 400, maximo: 2500
    }
  },
  "pechuga-pavo": {
    nombre: "Pechuga de pavo fresca", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["pechuga de pavo", "filetes de pavo"],
    buscar: {
      todas: ["filete", "pechuga", "pavo"],
      ninguna: [
        "empanad", "cocid", "fiambre", "lonchas", "adobad", "marinad", "rellen", "braseada", "asad",
        "gato", "perro", "ahumad", "jamon", "sandwich"
      ],
      medida: "kg", minimo: 250, maximo: 1500
    }
  },
  "carne-picada": {
    nombre: "Carne picada", grupo: "carne", alergenos: ["sulfitos", "soja", "gluten", "leche"], basico: false, gPorUd: null,
    enCasa: ["carne picada"],
    buscar: {
      todas: ["carne picada"],
      ninguna: [
        "vegetal", "soja texturiz", "gato", "perro", "salsa", "empanadilla", "pizza", "lasana", "canelon",
        "cocinad", "preparad para", "ajo", "perejil", "cebolla", "tomate", "aceitun", "almendra",
        "pimiento", "tabaco", "fruta", "hielo", "pollo", "pavo", "hamburguesa", "chorizo", "longaniza",
        "pate", "verdura", "nuez", "jamon"
      ],
      medida: "kg", minimo: 300, maximo: 1500
    }
  },
  "lomo-cerdo": {
    nombre: "Lomo de cerdo fresco", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["lomo de cerdo", "cinta de lomo"],
    buscar: {
      todas: ["lomo", "cerdo"],
      ninguna: [
        "embuchad", "adobad", "bellota", "lonchas", "curad", "cocid", "asad", "sajonia", "ahumad",
        "fiambre", "gato", "perro", "marinad", "rellen", "ajillo", "pimenton", "empanad", "salsa", "cana",
        "chuleta", "cabeza"
      ],
      medida: "kg", minimo: 300, maximo: 2500
    }
  },
  "ternera-guisar": {
    nombre: "Ternera para guisar", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["ternera", "carne para guisar"],
    buscar: {
      todas: ["vacuno", "guisar"],
      ninguna: ["gato", "perro", "salsa", "potito", "tarrito", "cocinad"],
      medida: "kg", minimo: 300, maximo: 1500
    }
  },
  "filete-ternera": {
    nombre: "Filetes de ternera", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["filetes de ternera", "filete de ternera"],
    buscar: {
      todas: ["filete", "vacuno"],
      ninguna: ["gato", "perro", "higado", "marinad", "empanado", "adobad", "salsa", "potito", "tarrito", "cocinad"],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  chorizo: {
    nombre: "Chorizo de guisar", grupo: "carneProcesada", alergenos: ["leche", "soja", "sulfitos", "gluten"], basico: false, gPorUd: 60,
    enCasa: ["chorizo"],
    buscar: {
      todas: ["chorizo"],
      ninguna: [
        "lonchas", "pavo", "vegan", "vegetal", "pizza", "croqueta", "lenteja", "alubia", "garbanzo",
        "patata", "fabada", "empanad", "pate", "pan", "snack", "vela", "queso", "cular", "pamplona",
        "salami", "sabor", "macarron", "sobrasada", "crema", "bocadito", "mini", "taquito", "aperitivo",
        "callos", "migas", "morcilla"
      ],
      medida: "kg", minimo: 200, maximo: 800
    }
  },
  "jamon-serrano": {
    nombre: "Jamón serrano", grupo: "carneProcesada", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["jamón serrano"],
    buscar: {
      todas: ["jamon", "serrano"],
      ninguna: [
        "croqueta", "pizza", "sabor", "snack", "queso", "hueso", "caldo", "empanad", "pan", "pate",
        "deshuesado", "centro", "pieza", "sandwich", "tortellini", "fuet", "flamenquin"
      ],
      medida: "kg", minimo: 60, maximo: 500
    }
  },
  "jamon-cocido": {
    nombre: "Jamón cocido", grupo: "carneProcesada", alergenos: ["soja", "leche", "sulfitos", "gluten"], basico: false, gPorUd: null,
    enCasa: ["jamón cocido", "jamón york"],
    buscar: {
      todas: ["jamon", "cocido"],
      ninguna: [
        "croqueta", "pizza", "pavo", "queso", "sandwich", "empanad", "tortellini", "gato", "perro",
        "garbanzo", "snack", "pasta", "rellen"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  merluza: {
    nombre: "Merluza", grupo: "pescado", alergenos: ["pescado", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["merluza"],
    buscar: {
      todas: ["merluza"],
      ninguna: [
        "empanad", "rebozad", "romana", "varitas", "croqueta", "palitos", "gato", "perro", "potito",
        "tarrito", "salsa", "sopa", "figurita", "nugget", "hamburguesa", "pimiento", "pudin", "pate",
        "rellen", "huevas", "crujiente", "pescadilla", "al huevo",
        "ventresca", "finger"
      ],
      medida: "kg", minimo: 250, maximo: 1500
    }
  },
  salmon: {
    nombre: "Salmón", grupo: "pescado", alergenos: ["pescado"], basico: false, gPorUd: 125,
    enCasa: ["salmón"],
    buscar: {
      todas: ["lomo", "salmon"],
      ninguna: [
        "ahumad", "marinad", "gato", "perro", "empanad", "pate", "salsa", "sushi", "ensalada", "potito",
        "tarrito", "pienso", "lata", "aceite", "teriyaki"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  bacalao: {
    nombre: "Bacalao", grupo: "pescado", alergenos: ["pescado", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["bacalao"],
    buscar: {
      todas: ["bacalao"],
      ninguna: [
        "empanad", "rebozad", "croqueta", "bunuelo", "ahumad", "salsa", "gato", "perro", "pate",
        "pimiento", "garbanzo", "ensalada", "pizza", "brandada", "vizcaina", "tomate", "rellen",
        "hamburguesa", "migas", "desmigad", "salado", "salazon"
      ],
      medida: "kg", minimo: 250, maximo: 1500
    }
  },
  "atun-lata": {
    nombre: "Atún en lata", grupo: "pescado", alergenos: ["pescado", "soja"], basico: false, gPorUd: null,
    enCasa: ["atún", "atún en lata"],
    buscar: {
      todas: ["atun", "aceite"],
      ninguna: [
        "empanad", "empanadilla", "pizza", "ensalada", "gato", "perro", "pate", "salsa", "tomate",
        "pimiento", "mayonesa", "fresco", "sandwich", "rellen", "aceituna", "picant"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  calamar: {
    nombre: "Anillas de calamar o pota", grupo: "pescado", alergenos: ["moluscos", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["calamares", "anillas de calamar"],
    buscar: {
      todas: ["anilla"],
      ninguna: [
        "romana", "rebozad", "empanad", "salsa", "tinta", "americana", "snack", "lata", "conserva",
        "andaluza", "cebolla", "pina", "caramelo", "gominola", "pimiento"
      ],
      medida: "kg", minimo: 250, maximo: 1500
    }
  },
  gambas: {
    nombre: "Gambas peladas", grupo: "pescado", alergenos: ["crustaceos", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["gambas", "gambas peladas", "langostinos"],
    buscar: {
      todas: ["gamba", "pelad"],
      ninguna: [
        "salsa", "pizza", "croqueta", "gabardina", "rebozad", "empanad", "ajillo", "sopa", "snack",
        "sabor", "ensalada", "pan", "cocid", "gato", "perro", "arroz", "pasta", "tortellini", "wok",
        "brocheta", "fideo"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  mejillon: {
    nombre: "Mejillones frescos", grupo: "pescado", alergenos: ["moluscos", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["mejillones frescos"],
    buscar: {
      todas: ["mejillon"],
      ninguna: [
        "escabeche", "lata", "conserva", "salsa", "tigre", "croqueta", "vinagreta", "gallega", "aceite",
        "empanad", "relleno", "pate", "patata", "sabor", "cocid", "vieira"
      ],
      medida: "kg", minimo: 400, maximo: 2000
    }
  },
  leche: {
    nombre: "Leche", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["leche"],
    buscar: {
      todas: ["leche"],
      ninguna: [
        "coco", "corporal", "almendra", "soja", "avena", "arroz", "condensada", "evaporada", "polvo",
        "chocolate", "cacao", "batido", "limpiadora", "solar", "hidratante", "merengada", "frita",
        "fermentada", "crecimiento", "infantil", "continuacion", "inicio", "preparado", "galleta", "pan",
        "cafe", "capuchino", "helado", "mousse", "flan", "turron", "caramelo", "calcio", "omega",
        "proteina", "vitamina", "sabor", "crema", "gel", "jabon", "chocolatina", "barrita", "cabra",
        "oveja", "yogur", "postre", "bebida", "lactantes", "torrija", "vainilla", "fresa"
      ],
      medida: "litro", minimo: 900, maximo: 9000
    }
  },
  "yogur-natural": {
    nombre: "Yogur natural", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: 125,
    enCasa: ["yogur", "yogures", "yogur natural"],
    buscar: {
      todas: ["yogur", "natural"],
      ninguna: [
        "azucarad", "edulcorad", "sabor", "fruta", "fresa", "limon", "coco", "soja", "vegetal", "griego",
        "bebible", "liquido", "mango", "vainilla", "miel", "cereal", "muesli", "helado", "galleta",
        "proteina", "avena", "almendra", "gato", "perro", "trozos", "oveja", "cabra"
      ],
      medida: "kg", minimo: 400, maximo: 2000
    }
  },
  "yogur-griego": {
    nombre: "Yogur griego natural", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: 125,
    enCasa: ["yogur griego"],
    buscar: {
      todas: ["griego", "natural"],
      ninguna: [
        "azucarad", "edulcorad", "sabor", "fruta", "fresa", "limon", "coco", "soja", "vegetal", "mango",
        "vainilla", "miel", "cereal", "helado", "stracciatella", "salsa"
      ],
      medida: "kg", minimo: 400, maximo: 1500
    }
  },
  "queso-rallado": {
    nombre: "Queso rallado", grupo: "lacteo", alergenos: ["leche", "huevo"], basico: false, gPorUd: null,
    enCasa: ["queso rallado"],
    buscar: {
      todas: ["queso", "rallad"],
      ninguna: ["vegan", "vegetal", "pan ", "polvo",
        "picante", "tex"
      ],
      medida: "kg", minimo: 100, maximo: 500
    }
  },
  "queso-fresco": {
    nombre: "Queso fresco", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["queso fresco"],
    buscar: {
      todas: ["queso fresco"],
      ninguna: [
        "untar", "crema", "batido", "sabor", "fruta", "fresa", "miel", "membrillo", "ensalada", "rulo",
        "postre", "vegan", "gato"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  mozzarella: {
    nombre: "Mozzarella", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["mozzarella"],
    buscar: {
      todas: ["mozzarella"],
      ninguna: [
        "rallad", "pizza", "empanad", "stick", "palito", "vegan", "ensalada", "pasta", "tomate",
        "croqueta", "ravioli", "tortellini", "gnocchi", "snack", "finger"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  "queso-curado": {
    nombre: "Queso curado", grupo: "lacteo", alergenos: ["leche", "huevo"], basico: false, gPorUd: null,
    enCasa: ["queso curado"],
    buscar: {
      todas: ["queso", "curado"],
      ninguna: [
        "rallad", "semicurado", "untar", "crema", "snack", "gato", "perro", "jamon", "lomo", "salchichon",
        "chorizo", "sabor", "picos", "pate", "cheddar", "flamengo", "mini tostas"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  "queso-untar": {
    nombre: "Queso de untar", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["queso de untar", "queso crema"],
    buscar: {
      todas: ["queso", "untar"],
      ninguna: [
        "finas hierbas", "salmon", "jamon", "ajo", "cebolla", "pimienta", "azul", "cabrales", "vegan",
        "sabor", "nuez", "chocolate", "fresa", "pimiento", "atun", "roquefort", "cheddar", "curado"
      ],
      medida: "kg", minimo: 150, maximo: 600
    }
  },
  huevo: {
    nombre: "Huevos", grupo: "huevo", alergenos: ["huevo"], basico: false, gPorUd: 60,
    enCasa: ["huevo", "huevos"],
    buscar: {
      todas: ["huevos"],
      ninguna: [
        "codorniz", "cocido", "chocolate", "pasta", "pascua", "sorpresa", "hilado", "fideo", "tallarin",
        "nido", "flan", "mayonesa", "kinder", "clara", "yema", "liquido", "pochad", "frito", "rellen",
        "revuelto", "galleta", "spaghett", "espagueti", "macarron"
      ],
      medida: "ud", minimo: 6, maximo: 30
    }
  },
  mantequilla: {
    nombre: "Mantequilla", grupo: "grasa", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["mantequilla"],
    buscar: {
      todas: ["mantequilla"],
      ninguna: [
        "cacahuete", "galleta", "corporal", "margarina", "vegetal", "sabor", "palomita", "croissant",
        "bizcocho", "almendra", "anacardo", "pistacho", "cacao", "karite", "crema", "salsa", "magdalena",
        "pastas", "sobao", "hierbas", "ajo", "rosquilla"
      ],
      medida: "kg", minimo: 200, maximo: 500
    }
  },
  aceite: {
    nombre: "Aceite de oliva", grupo: "grasa", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["aceite", "aceite de oliva"],
    buscar: null
  },
  mayonesa: {
    nombre: "Mayonesa", grupo: "grasa", alergenos: ["huevo", "mostaza"], basico: false, gPorUd: null,
    enCasa: ["mayonesa"],
    buscar: {
      todas: ["mayonesa"],
      ninguna: [
        "ajo", "picant", "vegan", "sin huevo", "ligera", "light", "trufa", "chipotle", "kimchi", "limon",
        "wasabi", "mostaza", "atun", "ensalad"
      ],
      medida: "litro", minimo: 200, maximo: 900
    }
  },
  azucar: {
    nombre: "Azúcar", grupo: "azucar", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["azúcar"],
    buscar: {
      todas: ["azucar"],
      ninguna: [
        "sin azucar", "moreno", "glas", "glace", "avainillad", "vainill", "edulcorante", "gelificante",
        "refresco", "bebida", "yogur", "leche", "chicle", "caramelo", "galleta", "cereal", "anadido", "0%",
        "zero", "sustituto", "canela", "coco", "panela", "stevia", "zumo", "nectar", "mermelada",
        "compota", "tomate", "cacao", "chocolate", "infusion", "batido", "tortita", "almibar", "postre"
      ],
      medida: "kg", minimo: 500, maximo: 2000
    }
  },
  miel: {
    nombre: "Miel", grupo: "azucar", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["miel"],
    buscar: {
      todas: ["miel "],
      ninguna: [
        "galleta", "cereal", "jamon", "salsa", "mostaza", "caramelo", "gel", "champu", "jabon", "yogur",
        "infusion", "te ", "pollo", "costilla", "turron", "barrita", "muesli", "granola", "crema", "queso",
        "nuez", "aros", "copos", "con ", "sabor", "bebida", "pan", "licor", "mascarilla", "leche",
        "almendra", "cacahuete", "anacardo", "pastilla", "jalea"
      ],
      medida: "kg", minimo: 200, maximo: 1000
    }
  },
  chocolate: {
    nombre: "Chocolate negro", grupo: "azucar", alergenos: ["leche", "soja", "frutos_cascara", "cacahuetes", "gluten"], basico: false, gPorUd: null,
    enCasa: ["chocolate negro"],
    buscar: {
      todas: ["chocolate", "negro"],
      ninguna: [
        "galleta", "helado", "cereal", "barrita", "almendra", "avellana", "naranja", "menta", "relleno",
        "bizcocho", "tarta", "mousse", "yogur", "batido", "leche", "sirope", "crema", "tortita", "cookie",
        "turron", "bombon", "fresa", "frambuesa", "caramelo", "sal ", "nuez", "snack", "magdalena",
        "muesli", "cacahuete"
      ],
      medida: "kg", minimo: 75, maximo: 500
    }
  },
  "cacao-polvo": {
    nombre: "Cacao puro en polvo", grupo: "azucar", alergenos: ["leche", "soja", "frutos_cascara", "gluten"], basico: false, gPorUd: null,
    enCasa: ["cacao puro", "cacao en polvo"],
    buscar: {
      todas: ["cacao", "puro"],
      ninguna: [
        "chocolate ", "tableta", "crema", "galleta", "cereal", "manteca", "labial", "azucarado",
        "instantaneo", "soluble"
      ],
      medida: "kg", minimo: 100, maximo: 500
    }
  },
  mermelada: {
    nombre: "Mermelada", grupo: "azucar", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["mermelada"],
    buscar: {
      todas: ["mermelada"],
      ninguna: ["cebolla", "pimiento", "tomate", "queso", "galleta", "yogur", "tarta", "salsa"],
      medida: "kg", minimo: 200, maximo: 800
    }
  },
  nuez: {
    nombre: "Nueces peladas", grupo: "otro", alergenos: ["frutos_cascara", "cacahuetes"], basico: false, gPorUd: null,
    enCasa: ["nueces"],
    buscar: {
      todas: ["nue", "pelad"],
      ninguna: [
        "moscada", "pan", "chocolate", "yogur", "queso", "mezcla", "mix", "coctel", "crema", "galleta",
        "barrita", "cereal", "muesli", "granola", "helado", "macadamia", "pecan", "brasil", "caramelizad",
        "bebida", "salsa", "pasta", "ravioli", "pasas", "miel", "anacardo", "almendra", "turron",
        "bizcocho", "cascara", "nuevo", "nueva", "bifidus", "fresas", "nuestra"
      ],
      medida: "kg", minimo: 80, maximo: 600
    }
  },
  almendra: {
    nombre: "Almendras naturales", grupo: "otro", alergenos: ["frutos_cascara", "cacahuetes"], basico: false, gPorUd: null,
    enCasa: ["almendras"],
    buscar: {
      todas: ["almendra", "natural"],
      ninguna: [
        "frit", "sal ", "salad", "bebida", "leche", "crema", "harina", "chocolate", "turron", "galleta",
        "yogur", "helado", "mezcla", "mix", "coctel", "barrita", "cereal", "miel", "caramel", "tarta",
        "aceite", "gel"
      ],
      medida: "kg", minimo: 80, maximo: 600
    }
  },
  "caldo-verduras": {
    nombre: "Caldo de verduras", grupo: "otro", alergenos: ["apio", "gluten"], basico: false, gPorUd: null,
    enCasa: ["caldo de verduras"],
    buscar: {
      todas: ["caldo", "verdura"],
      ninguna: [
        "pollo", "carne", "pescado", "cocido", "jamon", "pastilla", "cubito", "concentrad", "sopa de",
        "fideo", "deshidrat", "sobre", "arroz", "paella", "fumet", "marisco"
      ],
      medida: "litro", minimo: 500, maximo: 2000
    }
  },
  "caldo-pollo": {
    nombre: "Caldo de pollo", grupo: "otro", alergenos: ["apio", "gluten", "soja"], basico: false, gPorUd: null,
    enCasa: ["caldo de pollo"],
    buscar: {
      todas: ["caldo", "pollo"],
      ninguna: [
        "pastilla", "cubito", "concentrad", "fideo", "deshidrat", "sobre", "gato", "perro", "arroz",
        "paella", "verdura", "pienso", "jamon"
      ],
      medida: "litro", minimo: 500, maximo: 2000
    }
  },
  "caldo-pescado": {
    nombre: "Caldo de pescado", grupo: "otro", alergenos: ["pescado", "crustaceos", "moluscos", "apio", "gluten"], basico: false, gPorUd: null,
    enCasa: ["caldo de pescado", "fumet"],
    buscar: {
      todas: ["caldo", "pescado"],
      ninguna: ["pastilla", "cubito", "concentrad", "fideo", "deshidrat", "sobre", "gato", "perro", "arroz con"],
      medida: "litro", minimo: 500, maximo: 2000
    }
  },
  "vino-blanco": {
    nombre: "Vino blanco", grupo: "otro", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["vino blanco", "vino para cocinar"],
    buscar: {
      todas: ["vino", "blanco"],
      ninguna: [
        "vinagre", "sin alcohol", "aceituna", "salsa", "queso", "tinto", "sangria", "vermut", "espumoso",
        "semidulce", "dulce", "frizzante", "aguja"
      ],
      medida: "litro", minimo: 500, maximo: 1500
    }
  },
  "salsa-soja": {
    nombre: "Salsa de soja", grupo: "otro", alergenos: ["soja", "gluten"], basico: false, gPorUd: null,
    enCasa: ["salsa de soja"],
    buscar: {
      todas: ["salsa", "soja"],
      ninguna: ["dulce", "teriyaki", "wok", "fideo", "noodle", "arroz", "yakisoba", "bebida", "miel"],
      medida: "litro", minimo: 100, maximo: 1000
    }
  },
  "leche-coco": {
    nombre: "Leche de coco", grupo: "otro", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["leche de coco"],
    buscar: {
      todas: ["leche", "coco"],
      ninguna: [
        "bebida", "yogur", "galleta", "corporal", "gel", "champu", "rallad", "helado", "postre", "arroz",
        "chocolate", "agua", "mascarilla", "batido"
      ],
      medida: "litro", minimo: 150, maximo: 1000
    }
  },
  curry: {
    nombre: "Curry en polvo", grupo: "otro", alergenos: ["mostaza", "apio", "gluten"], basico: false, gPorUd: null,
    enCasa: ["curry"],
    buscar: {
      todas: ["curry"],
      ninguna: [
        "salsa", "arroz", "pollo", "fideo", "noodle", "yakisoba", "pasta de", "verdura", "garbanzo",
        "lenteja", "sopa", "ramen", "vaso", "mayonesa", "ketchup", "salchicha", "pasta", "maggi", "fusian"
      ],
      medida: "kg", minimo: 20, maximo: 200
    }
  },
  comino: {
    nombre: "Comino", grupo: "otro", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["comino", "cominos"],
    buscar: {
      todas: ["comino"],
      ninguna: ["queso", "pan"],
      medida: "kg", minimo: 10, maximo: 200
    }
  },
  oregano: {
    nombre: "Orégano", grupo: "otro", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["orégano"],
    buscar: {
      todas: ["oregano"],
      ninguna: ["salsa", "tomate", "queso", "aceite", "pizza", "pan", "galleta", "cracker"],
      medida: "kg", minimo: 5, maximo: 200
    }
  },
  canela: {
    nombre: "Canela molida", grupo: "otro", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["canela"],
    buscar: {
      todas: ["canela", "molida"],
      ninguna: ["galleta", "cereal", "chocolate", "leche", "arroz", "infusion"],
      medida: "kg", minimo: 15, maximo: 200
    }
  },
  levadura: {
    nombre: "Levadura química", grupo: "otro", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["levadura química", "polvo de hornear"],
    buscar: {
      todas: ["impulsor", "gasificante"],
      ninguna: ["panader", "fresca", "cerveza"],
      medida: "kg", minimo: 20, maximo: 300
    }
  },
  "placas-lasana": {
    nombre: "Placas de lasaña", grupo: "cereal", alergenos: ["gluten", "huevo"], basico: false, gPorUd: null,
    enCasa: ["placas de lasaña", "láminas de lasaña"],
    buscar: {
      todas: ["placas", "lasana"],
      ninguna: [
        "gluten", "canelon", "fresc"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  canelones: {
    nombre: "Placas de canelones", grupo: "cereal", alergenos: ["gluten", "huevo"], basico: false, gPorUd: null,
    enCasa: ["placas de canelones", "canelones"],
    buscar: {
      todas: ["placas", "canelon"],
      ninguna: [
        "gluten", "lasana"
      ],
      medida: "kg", minimo: 50, maximo: 500
    }
  },
  espagueti: {
    nombre: "Espaguetis", grupo: "cereal", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["espaguetis", "spaghetti"],
    buscar: {
      todas: ["spaghetti"],
      ninguna: [
        "integral", "gluten", "carbonara", "bolonesa", "queso", "tomate", "calabacin", "preparad",
        "verdura", "salsa", "fresc", "huevo"
      ],
      medida: "kg", minimo: 400, maximo: 2000
    }
  },
  cuscus: {
    nombre: "Cuscús", grupo: "cereal", alergenos: ["gluten"], basico: false, gPorUd: null,
    enCasa: ["cuscús", "cous cous"],
    buscar: {
      todas: ["cous", "cous"],
      ninguna: [
        "verdura", "preparad", "ensalada", "pollo", "integral", "especia"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  "pan-hamburguesa": {
    nombre: "Pan de hamburguesa", grupo: "cereal", alergenos: ["gluten", "soja", "leche", "huevo", "sesamo"], basico: false, gPorUd: 75,
    enCasa: ["pan de hamburguesa"],
    buscar: {
      todas: ["pan", "burger"],
      ninguna: [
        "gluten", "rallado", "salsa", "brioche", "bretzel", "mini", "queso"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  "pan-pita": {
    nombre: "Pan de pita", grupo: "cereal", alergenos: ["gluten", "soja", "leche", "sesamo"], basico: false, gPorUd: 70,
    enCasa: ["pan de pita", "pan pita"],
    buscar: {
      todas: ["pan", "pita"],
      ninguna: [
        "salsa", "kebab", "pollo", "snack", "cracker", "chips"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  "masa-quebrada": {
    nombre: "Masa quebrada", grupo: "cereal", alergenos: ["gluten", "huevo", "leche", "soja"], basico: false, gPorUd: null,
    enCasa: ["masa quebrada", "masa brisa"],
    buscar: {
      todas: ["masa", "quebrada"],
      ninguna: [
        "gluten", "dulce", "rellen"
      ],
      medida: "kg", minimo: 150, maximo: 600
    }
  },
  "masa-empanada": {
    nombre: "Masa de empanada", grupo: "cereal", alergenos: ["gluten", "huevo", "leche", "soja"], basico: false, gPorUd: null,
    enCasa: ["masa de empanada"],
    buscar: {
      todas: ["masa", "empanada "],
      ninguna: [
        "gluten", "atun", "carne", "rellen"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  "nata-cocinar": {
    nombre: "Nata para cocinar", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["nata para cocinar", "nata de cocinar"],
    buscar: {
      todas: ["nata", "cocinar"],
      ninguna: [
        "vegetal", "vegan", "spray", "montar", "soja", "avena", "champi", "queso", "lactosa"
      ],
      medida: "litro", minimo: 180, maximo: 1500
    }
  },
  "queso-feta": {
    nombre: "Queso feta", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["queso feta", "feta"],
    buscar: {
      todas: ["queso", "feta "],
      ninguna: [
        "salsa", "ensalada", "untar", "vegan", "pizza", "crema"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  "queso-cabra": {
    nombre: "Rulo de queso de cabra", grupo: "lacteo", alergenos: ["leche", "huevo"], basico: false, gPorUd: null,
    enCasa: ["queso de cabra", "rulo de cabra"],
    buscar: {
      todas: ["rulo", "cabra"],
      ninguna: [
        "untar", "crema", "ensalada", "pizza", "salsa", "patata",
        "pack 2"
      ],
      medida: "kg", minimo: 80, maximo: 500
    }
  },
  "queso-lonchas": {
    nombre: "Queso en lonchas", grupo: "lacteo", alergenos: ["leche", "huevo"], basico: false, gPorUd: 20,
    enCasa: ["queso en lonchas", "lonchas de queso"],
    buscar: {
      todas: ["queso", "lonchas"],
      ninguna: [
        "jamon", "pavo", "vegan", "cabra", "oveja", "cheddar", "fundido", "lactosa", "lomo", "salami",
        "york", "curado", "light", "lacon"
      ],
      medida: "kg", minimo: 100, maximo: 800
    }
  },
  "queso-requeson": {
    nombre: "Requesón", grupo: "lacteo", alergenos: ["leche"], basico: false, gPorUd: null,
    enCasa: ["requesón"],
    buscar: {
      todas: ["requeson"],
      ninguna: [
        "miel", "fruta", "postre", "salsa", "lasana", "espinaca", "ravioli", "tortellini"
      ],
      medida: "kg", minimo: 150, maximo: 800
    }
  },
  bacon: {
    nombre: "Bacon", grupo: "carneProcesada", alergenos: ["leche", "soja", "sulfitos", "gluten"], basico: false, gPorUd: null,
    enCasa: ["bacon", "beicon"],
    buscar: {
      todas: ["bacon"],
      ninguna: [
        "salsa", "snack", "sabor", "queso", "pizza", "patata", "vegan", "pavo", "aperitivo", "macarron",
        "pannini", "panini", "flauta", "ensalada", "burger", "sandwich",
        "pack 2"
      ],
      medida: "kg", minimo: 80, maximo: 600
    }
  },
  "pavo-lonchas": {
    nombre: "Pechuga de pavo en lonchas", grupo: "carneProcesada", alergenos: ["leche", "soja", "sulfitos", "gluten"], basico: false, gPorUd: null,
    enCasa: ["pavo en lonchas", "fiambre de pavo"],
    buscar: {
      todas: ["pechuga", "pavo", "lonchas"],
      ninguna: [
        "queso", "chorizo", "salchichon", "mortadela", "adobad", "bacon", "oliva", "sandwich"
      ],
      medida: "kg", minimo: 80, maximo: 600
    }
  },
  "salmon-ahumado": {
    nombre: "Salmón ahumado", grupo: "pescado", alergenos: ["pescado"], basico: false, gPorUd: null,
    enCasa: ["salmón ahumado"],
    buscar: {
      todas: ["salmon", "ahumado"],
      ninguna: [
        "pate", "salsa", "queso", "ensalada", "pizza", "sushi", "sashimi", "gato", "tarrito", "crema"
      ],
      medida: "kg", minimo: 50, maximo: 400
    }
  },
  "contramuslo-pollo": {
    nombre: "Contramuslos de pollo", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["contramuslos de pollo", "contramuslos"],
    buscar: {
      todas: ["contramuslo", "pollo"],
      ninguna: [
        "adobad", "marinad", "empanad", "asad", "salsa", "especia", "ajillo", "rellen", "barbacoa", "curry",
        "limon", "hierbas", "lote", "patata",
        "deshuesad", "filete"
      ],
      medida: "kg", minimo: 300, maximo: 2000
    }
  },
  "solomillo-cerdo": {
    nombre: "Solomillo de cerdo", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["solomillo de cerdo", "solomillo"],
    buscar: {
      todas: ["solomillo", "cerdo"],
      ninguna: [
        "adobad", "marinad", "empanad", "asad", "salsa", "especia", "rellen", "ajillo", "iberico", "cocid",
        "preparado", "romero", "jamon", "provenzal"
      ],
      medida: "kg", minimo: 200, maximo: 2000
    }
  },
  "costilla-cerdo": {
    nombre: "Costillas de cerdo", grupo: "carne", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["costillas de cerdo", "costillas"],
    buscar: {
      todas: ["costilla", "cerdo"],
      ninguna: [
        "adobad", "marinad", "asad", "salsa", "barbacoa", "cocinad", "miel", "duroc"
      ],
      medida: "kg", minimo: 300, maximo: 2000
    }
  },
  "picada-pollo": {
    nombre: "Carne picada de pollo", grupo: "carne", alergenos: ["sulfitos", "soja", "gluten", "leche"], basico: false, gPorUd: null,
    enCasa: ["carne picada de pollo"],
    buscar: {
      todas: ["carne picada", "pollo"],
      ninguna: [
        "salsa", "hamburguesa", "gato", "perro", "cerdo", "vacuno", "ternera", "mixta"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  dorada: {
    nombre: "Dorada", grupo: "pescado", alergenos: ["pescado", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["dorada", "doradas"],
    buscar: {
      todas: ["dorada"],
      ninguna: [
        "gato", "perro", "patata", "salsa", "cebolla", "cerveza", "crujiente", "galleta", "perfume",
        "lenor", "orquidea", "pata ", "croqueta", "empanad", "filetes"
      ],
      medida: "kg", minimo: 200, maximo: 2000
    }
  },
  emperador: {
    nombre: "Emperador", grupo: "pescado", alergenos: ["pescado", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["emperador", "pez espada"],
    buscar: {
      todas: ["emperador"],
      ninguna: [
        "gato", "perro", "salsa", "pate", "marinad", "adobad"
      ],
      medida: "kg", minimo: 150, maximo: 2000
    }
  },
  almeja: {
    nombre: "Almejas", grupo: "pescado", alergenos: ["moluscos", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["almejas"],
    buscar: {
      todas: ["almeja"],
      ninguna: [
        "salsa", "natural", "lata", "conserva", "sopa", "fideo", "fabes", "faba", "alubia"
      ],
      medida: "kg", minimo: 200, maximo: 1500
    }
  },
  "caballa-lata": {
    nombre: "Caballa en aceite", grupo: "pescado", alergenos: ["pescado", "soja"], basico: false, gPorUd: null,
    enCasa: ["caballa", "caballa en lata"],
    buscar: {
      todas: ["caballa", "aceite"],
      ninguna: [
        "tomate", "escabeche", "picant", "ensalada", "pate", "fresc", "ahumad", "gato"
      ],
      medida: "kg", minimo: 60, maximo: 600
    }
  },
  pepino: {
    nombre: "Pepino", grupo: "verdura", alergenos: [], basico: false, gPorUd: 300,
    enCasa: ["pepino", "pepinos"],
    buscar: {
      todas: ["pepino"],
      ninguna: [
        "encurtid", "vinagre", "pepinillo", "crema", "sopa", "gel", "champu", "salsa", "agua", "snack",
        "crudites"
      ],
      medida: "kg", minimo: 150, maximo: 1500
    }
  },
  "esparrago-verde": {
    nombre: "Espárragos verdes", grupo: "verdura", alergenos: [], basico: false, gPorUd: null,
    enCasa: ["espárragos verdes", "espárragos trigueros"],
    buscar: {
      todas: ["esparrago", "verde"],
      ninguna: [
        "salteado", "blanco", "lata", "bote", "conserva", "crema", "sopa", "tortilla", "salsa", "quiche",
        "revuelto"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  repollo: {
    nombre: "Repollo", grupo: "verdura", alergenos: [], basico: false, gPorUd: 1500,
    enCasa: ["repollo", "col"],
    buscar: {
      todas: ["repollo"],
      ninguna: [
        "encurtid", "ensalada", "crema", "sopa"
      ],
      medida: "kg", minimo: 200, maximo: 3000
    }
  },
  piquillo: {
    nombre: "Pimientos del piquillo", grupo: "verdura", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["pimientos del piquillo", "piquillos"],
    buscar: {
      todas: ["piquillo", "enteros"],
      ninguna: [
        "rellen", "salsa", "queso", "crema", "atun", "mermelada", "bacalao", "merluza"
      ],
      medida: "kg", minimo: 100, maximo: 900
    }
  },
  alcachofa: {
    nombre: "Alcachofas", grupo: "verdura", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["alcachofas"],
    buscar: {
      todas: ["alcachofa", "troceada"],
      ninguna: [
        "pizza", "ensalada", "crema", "salsa", "pasta", "infusion", "capsul", "corazon", "baby", "salteado",
        "jamon"
      ],
      medida: "kg", minimo: 150, maximo: 1500
    }
  },
  pera: {
    nombre: "Peras", grupo: "fruta", alergenos: [], basico: false, gPorUd: 180,
    enCasa: ["pera", "peras"],
    buscar: {
      todas: ["pera "],
      ninguna: [
        "tomate", "zumo", "yogur", "compota", "potito", "tarrito", "nectar", "sabor", "pure", "agua",
        "bebida", "gel", "tarta", "almibar", "bifidus", "papilla", "manzana"
      ],
      medida: "kg", minimo: 250, maximo: 2500
    }
  },
  kiwi: {
    nombre: "Kiwis", grupo: "fruta", alergenos: [], basico: false, gPorUd: 90,
    enCasa: ["kiwi", "kiwis"],
    buscar: {
      todas: ["kiwi"],
      ninguna: [
        "zumo", "yogur", "compota", "nectar", "sabor", "gel", "bebida", "smoothie", "helado", "mermelada",
        "bifidus", "kefir", "postre"
      ],
      medida: "kg", minimo: 200, maximo: 2000
    }
  },
  "alubia-roja": {
    nombre: "Alubias rojas cocidas", grupo: "legumbre", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["alubias rojas", "judías rojas"],
    buscar: {
      todas: ["alubia", "roja", "cocid"],
      ninguna: [
        "chorizo", "estofad", "guisad", "verdura", "ensalada", "vasca"
      ],
      medida: "kg", minimo: 250, maximo: 1000
    }
  },
  "lenteja-cocida": {
    nombre: "Lentejas cocidas", grupo: "legumbre", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["lentejas cocidas"],
    buscar: {
      todas: ["lenteja", "cocid"],
      ninguna: [
        "chorizo", "estofad", "guisad", "verdura", "ensalada", "jamon", "quinoa", "arroz", "crema"
      ],
      medida: "kg", minimo: 250, maximo: 1000
    }
  },
  mostaza: {
    nombre: "Mostaza", grupo: "otro", alergenos: ["mostaza", "sulfitos"], basico: false, gPorUd: null,
    enCasa: ["mostaza"],
    buscar: {
      todas: ["mostaza"],
      ninguna: [
        "salsa de", "miel", "mayonesa", "ketchup", "vinagreta", "pollo", "queso", "lomo", "antigua"
      ],
      medida: "kg", minimo: 100, maximo: 600
    }
  },
  pesto: {
    nombre: "Salsa pesto", grupo: "otro", alergenos: ["leche", "frutos_cascara", "cacahuetes", "huevo", "soja"], basico: false, gPorUd: null,
    enCasa: ["pesto", "salsa pesto"],
    buscar: {
      todas: ["pesto"],
      ninguna: [
        "aceituna", "pasta ", "gnocchi", "pollo", "pizza", "fusilli", "macarron", "ensalada", "ravioli",
        "tortellini", "rosso", "rojo", "calabrese", "hummus"
      ],
      medida: "kg", minimo: 100, maximo: 500
    }
  },
  datil: {
    nombre: "Dátiles sin hueso", grupo: "fruta", alergenos: ["sulfitos"], basico: false, gPorUd: null,
    enCasa: ["dátiles"],
    buscar: {
      todas: ["datil", "sin hueso"],
      ninguna: [
        "bacon", "queso", "barrita", "crema", "pasta"
      ],
      medida: "kg", minimo: 80, maximo: 600
    }
  },
  "crema-cacahuete": {
    nombre: "Crema de cacahuete", grupo: "otro", alergenos: ["cacahuetes", "frutos_cascara", "soja"], basico: false, gPorUd: null,
    enCasa: ["crema de cacahuete"],
    buscar: {
      todas: ["crema", "cacahuete"],
      ninguna: [
        "chocolate", "cacao", "galleta", "helado", "barrita", "corporal", "turron", "caramelo"
      ],
      medida: "kg", minimo: 150, maximo: 1000
    }
  },
  sal: {
    nombre: "Sal", grupo: "otro", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["sal"],
    buscar: null
  },
  agua: {
    nombre: "Agua", grupo: "otro", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["agua"],
    buscar: null
  },
  pimienta: {
    nombre: "Pimienta", grupo: "otro", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["pimienta"],
    buscar: null
  },
  pimenton: {
    nombre: "Pimentón", grupo: "otro", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["pimentón"],
    buscar: null
  },
  laurel: {
    nombre: "Laurel", grupo: "otro", alergenos: [], basico: true, gPorUd: null,
    enCasa: ["laurel"],
    buscar: null
  },
  vinagre: {
    nombre: "Vinagre", grupo: "otro", alergenos: ["sulfitos"], basico: true, gPorUd: null,
    enCasa: ["vinagre"],
    buscar: null
  }
};
