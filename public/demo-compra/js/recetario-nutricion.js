"use strict";
/*
 * Nutrición de los ingredientes del recetario (solo datos, sin DOM).
 *
 * Fuente: USDA FoodData Central, SR Legacy (abril de 2018), dominio público (CC0). La versión Foundation
 * disponible no trae las tablas de alimentos y nutrientes, así que no se usa.
 *
 * Cifras por 100 g de parte comestible: kcal, y gramos de proteína, hidratos, fibra y grasa. "hidratos" son
 * los disponibles, como en las etiquetas de aquí: los "por diferencia" de USDA menos la fibra.
 * fibra: null si USDA no la da.
 * estado: cómo está el alimento, según se usa en las recetas (el peso de la receta es en ese estado).
 * parteComestible: fracción de lo que pone la receta que se come. Salvo huevo, limón y naranja (sacados de
 *   las raciones de USDA), son estimaciones propias de lo que se tira (piel, hueso, concha, hojas).
 * gPorMl: gramos por mililitro, sacados de las medidas caseras de USDA; null si no se mide en ml.
 * aproximado: null, o por qué la cifra es solo orientativa.
 * Una entrada null es que no hay dato fiable o que no cuenta (sal, agua y especias).
 */
const NUTRICION_DE_INGREDIENTES = {
  cebolla: {
    kcal: 40, proteina: 1.1, hidratos: 7.64, fibra: 1.7, grasa: 0.1, parteComestible: 0.9, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 170000,
    origen: "Onions, raw"
  },
  ajo: {
    kcal: 149, proteina: 6.36, hidratos: 30.96, fibra: 2.1, grasa: 0.5, parteComestible: 0.87, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169230,
    origen: "Garlic, raw"
  },
  tomate: {
    kcal: 18, proteina: 0.88, hidratos: 2.69, fibra: 1.2, grasa: 0.2, parteComestible: 0.95, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 170457,
    origen: "Tomatoes, red, ripe, raw, year round average"
  },
  "tomate-triturado": {
    kcal: 32, proteina: 1.64, hidratos: 5.39, fibra: 1.9, grasa: 0.28, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "triturado en conserva", fdcId: 170501,
    origen: "Tomatoes, crushed, canned"
  },
  "tomate-frito": {
    kcal: 50, proteina: 1.39, hidratos: 5.63, fibra: 1.8, grasa: 1.61, parteComestible: 1, gPorMl: null,
    aproximado: "el tomate frito español suele llevar más aceite que esta salsa",
    estado: "salsa en conserva", fdcId: 171192,
    origen: "Sauce, pasta, spaghetti/marinara, ready-to-serve"
  },
  "pimiento-rojo": {
    kcal: 26, proteina: 0.99, hidratos: 3.93, fibra: 2.1, grasa: 0.3, parteComestible: 0.82, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 170108,
    origen: "Peppers, sweet, red, raw"
  },
  "pimiento-verde": {
    kcal: 20, proteina: 0.86, hidratos: 2.94, fibra: 1.7, grasa: 0.17, parteComestible: 0.82, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 170427,
    origen: "Peppers, sweet, green, raw"
  },
  zanahoria: {
    kcal: 41, proteina: 0.93, hidratos: 6.78, fibra: 2.8, grasa: 0.24, parteComestible: 0.89, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 170393,
    origen: "Carrots, raw"
  },
  patata: {
    kcal: 77, proteina: 2.05, hidratos: 15.39, fibra: 2.1, grasa: 0.09, parteComestible: 0.85, gPorMl: null,
    aproximado: null,
    estado: "cruda, con piel", fdcId: 170026,
    origen: "Potatoes, flesh and skin, raw"
  },
  calabacin: {
    kcal: 17, proteina: 1.21, hidratos: 2.11, fibra: 1, grasa: 0.32, parteComestible: 0.95, gPorMl: null,
    aproximado: null,
    estado: "crudo, con piel", fdcId: 169291,
    origen: "Squash, summer, zucchini, includes skin, raw"
  },
  berenjena: {
    kcal: 25, proteina: 0.98, hidratos: 2.88, fibra: 3, grasa: 0.18, parteComestible: 0.82, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 169228,
    origen: "Eggplant, raw"
  },
  espinaca: {
    kcal: 23, proteina: 2.86, hidratos: 1.43, fibra: 2.2, grasa: 0.39, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 168462,
    origen: "Spinach, raw"
  },
  lechuga: {
    kcal: 17, proteina: 1.23, hidratos: 1.19, fibra: 2.1, grasa: 0.3, parteComestible: 0.75, gPorMl: null,
    aproximado: null,
    estado: "cruda (romana)", fdcId: 169247,
    origen: "Lettuce, cos or romaine, raw"
  },
  brocoli: {
    kcal: 34, proteina: 2.82, hidratos: 4.04, fibra: 2.6, grasa: 0.37, parteComestible: 0.8, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 170379,
    origen: "Broccoli, raw"
  },
  coliflor: {
    kcal: 25, proteina: 1.92, hidratos: 2.97, fibra: 2, grasa: 0.28, parteComestible: 0.7, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 169986,
    origen: "Cauliflower, raw"
  },
  "judia-verde": {
    kcal: 31, proteina: 1.83, hidratos: 4.27, fibra: 2.7, grasa: 0.22, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 169961,
    origen: "Beans, snap, green, raw"
  },
  champinon: {
    kcal: 22, proteina: 3.09, hidratos: 2.26, fibra: 1, grasa: 0.34, parteComestible: 0.95, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169251,
    origen: "Mushrooms, white, raw"
  },
  puerro: {
    kcal: 61, proteina: 1.5, hidratos: 12.35, fibra: 1.8, grasa: 0.3, parteComestible: 0.65, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169246,
    origen: "Leeks, (bulb and lower leaf-portion), raw"
  },
  calabaza: {
    kcal: 45, proteina: 1, hidratos: 9.69, fibra: 2, grasa: 0.1, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda (cacahuete), peso de la pulpa", fdcId: 169295,
    origen: "Squash, winter, butternut, raw"
  },
  guisante: {
    kcal: 77, proteina: 5.22, hidratos: 9.12, fibra: 4.5, grasa: 0.4, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "congelado, sin cocer", fdcId: 170016,
    origen: "Peas, green, frozen, unprepared (Includes foods for USDA's Food Distribution Program)"
  },
  "maiz-dulce": {
    kcal: 67, proteina: 2.29, hidratos: 12.34, fibra: 2, grasa: 1.22, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "en conserva, escurrido", fdcId: 169214,
    origen: "Corn, sweet, yellow, canned, whole kernel, drained solids"
  },
  perejil: {
    kcal: 36, proteina: 2.97, hidratos: 3.03, fibra: 3.3, grasa: 0.79, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "fresco", fdcId: 170416,
    origen: "Parsley, fresh"
  },
  aguacate: {
    kcal: 160, proteina: 2, hidratos: 1.83, fibra: 6.7, grasa: 14.66, parteComestible: 0.7, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 171705,
    origen: "Avocados, raw, all commercial varieties"
  },
  limon: {
    kcal: 22, proteina: 0.35, hidratos: 6.6, fibra: 0.3, grasa: 0.24, parteComestible: 0.4, gPorMl: null,
    aproximado: null,
    estado: "zumo; lo comestible sale de los 48 g de zumo por limón de USDA", fdcId: 167747,
    origen: "Lemon juice, raw"
  },
  platano: {
    kcal: 89, proteina: 1.09, hidratos: 20.24, fibra: 2.6, grasa: 0.33, parteComestible: 0.65, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 173944,
    origen: "Bananas, raw"
  },
  manzana: {
    kcal: 52, proteina: 0.26, hidratos: 11.41, fibra: 2.4, grasa: 0.17, parteComestible: 0.9, gPorMl: null,
    aproximado: null,
    estado: "cruda, con piel", fdcId: 171688,
    origen: "Apples, raw, with skin (Includes foods for USDA's Food Distribution Program)"
  },
  naranja: {
    kcal: 45, proteina: 0.7, hidratos: 10.2, fibra: 0.2, grasa: 0.2, parteComestible: 0.43, gPorMl: null,
    aproximado: null,
    estado: "zumo; lo comestible sale de los 86 g de zumo por naranja de USDA", fdcId: 169098,
    origen: "Orange juice, raw (Includes foods for USDA's Food Distribution Program)"
  },
  fresa: {
    kcal: 32, proteina: 0.67, hidratos: 5.68, fibra: 2, grasa: 0.3, parteComestible: 0.95, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 167762,
    origen: "Strawberries, raw"
  },
  pasas: {
    kcal: 299, proteina: 3.3, hidratos: 74.82, fibra: 4.5, grasa: 0.25, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "secas", fdcId: 168165,
    origen: "Raisins, dark, seedless (Includes foods for USDA's Food Distribution Program)"
  },
  aceitunas: {
    kcal: 145, proteina: 1.03, hidratos: 0.54, fibra: 3.3, grasa: 15.32, parteComestible: 1, gPorMl: null,
    aproximado: "la aceituna española varía según el aliño",
    estado: "verdes en conserva, sin hueso", fdcId: 169096,
    origen: "Olives, pickled, canned or bottled, green"
  },
  lenteja: {
    kcal: 352, proteina: 24.63, hidratos: 52.65, fibra: 10.7, grasa: 1.06, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "seca, sin cocer", fdcId: 172420,
    origen: "Lentils, raw"
  },
  "garbanzo-cocido": {
    kcal: 139, proteina: 7.05, hidratos: 16.13, fibra: 6.4, grasa: 2.77, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "en conserva, escurrido", fdcId: 173800,
    origen: "Chickpeas (garbanzo beans, bengal gram), mature seeds, canned, drained solids"
  },
  "alubia-cocida": {
    kcal: 139, proteina: 9.73, hidratos: 18.79, fibra: 6.3, grasa: 0.35, parteComestible: 1, gPorMl: null,
    aproximado: "es la cocida en casa; la de bote suele tener algo menos",
    estado: "cocida y escurrida", fdcId: 175203,
    origen: "Beans, white, mature seeds, cooked, boiled, without salt"
  },
  tofu: {
    kcal: 144, proteina: 17.27, hidratos: 0.48, fibra: 2.3, grasa: 8.72, parteComestible: 1, gPorMl: null,
    aproximado: "el tofu de aquí suele tener menos proteína",
    estado: "firme, crudo", fdcId: 172475,
    origen: "Tofu, raw, firm, prepared with calcium sulfate"
  },
  arroz: {
    kcal: 365, proteina: 7.13, hidratos: 78.65, fibra: 1.3, grasa: 0.66, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169756,
    origen: "Rice, white, long-grain, regular, raw, unenriched"
  },
  macarron: {
    kcal: 371, proteina: 13.04, hidratos: 71.47, fibra: 3.2, grasa: 1.51, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "pasta seca", fdcId: 168927,
    origen: "Pasta, dry, unenriched"
  },
  fideo: {
    kcal: 371, proteina: 13.04, hidratos: 71.47, fibra: 3.2, grasa: 1.51, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "pasta seca", fdcId: 168927,
    origen: "Pasta, dry, unenriched"
  },
  pan: {
    kcal: 272, proteina: 10.75, hidratos: 49.68, fibra: 2.2, grasa: 2.42, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "de barra", fdcId: 172675,
    origen: "Bread, french or vienna (includes sourdough)"
  },
  "pan-integral": {
    kcal: 252, proteina: 12.45, hidratos: 36.71, fibra: 6, grasa: 3.5, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "de molde integral", fdcId: 172688,
    origen: "Bread, whole-wheat, commercially prepared"
  },
  "pan-rallado": {
    kcal: 395, proteina: 13.35, hidratos: 67.48, fibra: 4.5, grasa: 5.3, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "seco", fdcId: 174928,
    origen: "Bread, crumbs, dry, grated, plain"
  },
  harina: {
    kcal: 364, proteina: 10.33, hidratos: 73.61, fibra: 2.7, grasa: 0.98, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "de trigo", fdcId: 169761,
    origen: "Wheat flour, white, all-purpose, unenriched"
  },
  "tortilla-trigo": {
    kcal: 297, proteina: 8.01, hidratos: 46.87, fibra: 2.4, grasa: 7.58, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "lista para calentar", fdcId: 167535,
    origen: "Tortillas, ready-to-bake or -fry, flour, shelf stable"
  },
  "masa-pizza": {
    kcal: 243, proteina: 8.59, hidratos: 43.75, fibra: 2.6, grasa: 2.88, parteComestible: 1, gPorMl: null,
    aproximado: "no hay masa de pizza: se usa una masa de pan refrigerada",
    estado: "masa refrigerada sin hornear", fdcId: 173261,
    origen: "Pillsbury, Crusty French Loaf, refrigerated dough"
  },
  "arroz-integral": {
    kcal: 367, proteina: 7.54, hidratos: 72.65, fibra: 3.6, grasa: 3.2, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169703,
    origen: "Rice, brown, long-grain, raw (Includes foods for USDA's Food Distribution Program)"
  },
  "macarron-integral": {
    kcal: 352, proteina: 13.87, hidratos: 64.17, fibra: 9.2, grasa: 2.93, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "pasta seca", fdcId: 169738,
    origen: "Pasta, whole-wheat, dry (Includes foods for USDA's Food Distribution Program)"
  },
  avena: {
    kcal: 379, proteina: 13.15, hidratos: 57.6, fibra: 10.1, grasa: 6.52, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "copos secos", fdcId: 173904,
    origen: "Cereals, oats, regular and quick, not fortified, dry"
  },
  quinoa: {
    kcal: 368, proteina: 14.12, hidratos: 57.16, fibra: 7, grasa: 6.07, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 168874,
    origen: "Quinoa, uncooked"
  },
  "pechuga-pollo": {
    kcal: 120, proteina: 22.5, hidratos: 0, fibra: 0, grasa: 2.62, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda, sin piel", fdcId: 171077,
    origen: "Chicken, broiler or fryers, breast, skinless, boneless, meat only, raw"
  },
  "muslo-pollo": {
    kcal: 161, proteina: 18.08, hidratos: 0.11, fibra: 0, grasa: 9.2, parteComestible: 0.67, gPorMl: null,
    aproximado: null,
    estado: "jamoncito crudo con piel; las cifras son sin hueso", fdcId: 172373,
    origen: "Chicken, broilers or fryers, drumstick, meat and skin, raw"
  },
  "pechuga-pavo": {
    kcal: 114, proteina: 23.66, hidratos: 0.14, fibra: 0, grasa: 1.48, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 171098,
    origen: "Turkey, whole, breast, meat only, raw"
  },
  "carne-picada": {
    kcal: 215, proteina: 18.59, hidratos: 0, fibra: 0, grasa: 15, parteComestible: 1, gPorMl: null,
    aproximado: "la carne picada mixta española varía en grasa",
    estado: "cruda, 15 % de grasa", fdcId: 171796,
    origen: "Beef, ground, 85% lean meat / 15% fat, raw (Includes foods for USDA's Food Distribution Program)"
  },
  "lomo-cerdo": {
    kcal: 155, proteina: 21.55, hidratos: 0, fibra: 0, grasa: 6.94, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cinta sin hueso, cruda", fdcId: 167839,
    origen: "Pork, fresh, loin, top loin (chops), boneless, separable lean and fat, raw"
  },
  "ternera-guisar": {
    kcal: 128, proteina: 21.75, hidratos: 0.16, fibra: 0, grasa: 4.48, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 171206,
    origen: "Beef, chuck for stew, separable lean and fat, all grades, raw"
  },
  "filete-ternera": {
    kcal: 121, proteina: 23.59, hidratos: 0, fibra: 0, grasa: 2.94, parteComestible: 1, gPorMl: null,
    aproximado: "corte magro de la pierna; otros filetes tienen más grasa",
    estado: "crudos", fdcId: 171757,
    origen: "Beef, round, top round steak, boneless, separable lean only, trimmed to 0\" fat, all grades, raw"
  },
  chorizo: {
    kcal: 296, proteina: 13.63, hidratos: 3.78, fibra: 0, grasa: 25.1, parteComestible: 1, gPorMl: null,
    aproximado: "chorizo fresco de estilo americano; el de guisar suele ser más graso",
    estado: "fresco, crudo", fdcId: 173859,
    origen: "Sausage, pork, chorizo, link or ground, raw"
  },
  "jamon-serrano": {
    kcal: 195, proteina: 27.8, hidratos: 0.3, fibra: 0, grasa: 8.32, parteComestible: 1, gPorMl: null,
    aproximado: "jamón curado estadounidense (country ham)",
    estado: "curado, solo lo magro", fdcId: 168282,
    origen: "Pork, cured, ham, center slice, country-style, separable lean only, raw"
  },
  "jamon-cocido": {
    kcal: 164, proteina: 16.6, hidratos: 2.33, fibra: 1.3, grasa: 8.8, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "loncheado", fdcId: 173864,
    origen: "Ham, sliced, regular (approximately 11% fat)"
  },
  merluza: {
    kcal: 90, proteina: 18.31, hidratos: 0, fibra: 0, grasa: 1.31, parteComestible: 1, gPorMl: null,
    aproximado: "no hay merluza: se usa whiting, de la misma familia",
    estado: "cruda, en filetes", fdcId: 173713,
    origen: "Fish, whiting, mixed species, raw"
  },
  salmon: {
    kcal: 208, proteina: 20.42, hidratos: 0, fibra: 0, grasa: 13.42, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "de piscifactoría, crudo, sin piel ni espinas", fdcId: 175167,
    origen: "Fish, salmon, Atlantic, farmed, raw"
  },
  bacalao: {
    kcal: 82, proteina: 17.81, hidratos: 0, fibra: 0, grasa: 0.67, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "fresco o ya desalado, crudo", fdcId: 171955,
    origen: "Fish, cod, Atlantic, raw"
  },
  "atun-lata": {
    kcal: 198, proteina: 29.13, hidratos: 0, fibra: 0, grasa: 8.21, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "en aceite, escurrido", fdcId: 173708,
    origen: "Fish, tuna, light, canned in oil, drained solids"
  },
  calamar: {
    kcal: 92, proteina: 15.58, hidratos: 3.08, fibra: 0, grasa: 1.38, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 174223,
    origen: "Mollusks, squid, mixed species, raw"
  },
  gambas: {
    kcal: 71, proteina: 13.61, hidratos: 0.91, fibra: 0, grasa: 1.01, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudas, peladas", fdcId: 174210,
    origen: "Crustaceans, shrimp, mixed species, raw (may contain additives to retain moisture)"
  },
  mejillon: {
    kcal: 86, proteina: 11.9, hidratos: 3.69, fibra: 0, grasa: 2.24, parteComestible: 0.35, gPorMl: null,
    aproximado: null,
    estado: "carne cruda; el peso de la receta es con concha", fdcId: 174216,
    origen: "Mollusks, mussel, blue, raw"
  },
  leche: {
    kcal: 50, proteina: 3.3, hidratos: 4.8, fibra: 0, grasa: 1.98, parteComestible: 1, gPorMl: 1.03,
    aproximado: "2 % de grasa; la semidesnatada española tiene 1,6 %",
    estado: "semidesnatada", fdcId: 171267,
    origen: "Milk, reduced fat, fluid, 2% milkfat, with added vitamin A and vitamin D"
  },
  "yogur-natural": {
    kcal: 61, proteina: 3.47, hidratos: 4.66, fibra: 0, grasa: 3.25, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "entero natural", fdcId: 171284,
    origen: "Yogurt, plain, whole milk"
  },
  // Sin equivalente fiable: el griego de USDA es colado y tiene casi el triple de proteína que el griego natural de aquí
  "yogur-griego": null,
  "queso-rallado": {
    kcal: 393, proteina: 26.96, hidratos: 1.44, fibra: 0, grasa: 30.99, parteComestible: 1, gPorMl: null,
    aproximado: "se usa queso suizo; los rallados de aquí son mezclas",
    estado: "rallado", fdcId: 171251,
    origen: "Cheese, swiss"
  },
  // Sin equivalente fiable: USDA no tiene nada parecido al queso fresco de Burgos (el mexicano y el requesón se alejan mucho)
  "queso-fresco": null,
  mozzarella: {
    kcal: 299, proteina: 22.17, hidratos: 2.4, fibra: 0, grasa: 22.14, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "de leche entera", fdcId: 170845,
    origen: "Cheese, mozzarella, whole milk"
  },
  "queso-curado": {
    kcal: 413, proteina: 29.81, hidratos: 0.36, fibra: 0, grasa: 32.34, parteComestible: 1, gPorMl: null,
    aproximado: "se usa gruyer; no hay manchego",
    estado: "curado", fdcId: 171242,
    origen: "Cheese, gruyere"
  },
  "queso-untar": {
    kcal: 350, proteina: 6.15, hidratos: 5.52, fibra: 0, grasa: 34.44, parteComestible: 1, gPorMl: null,
    aproximado: "el queso crema de aquí suele tener menos grasa",
    estado: "queso crema", fdcId: 173418,
    origen: "Cheese, cream"
  },
  huevo: {
    kcal: 143, proteina: 12.56, hidratos: 0.72, fibra: 0, grasa: 9.51, parteComestible: 0.83, gPorMl: null,
    aproximado: null,
    estado: "crudo, sin cáscara (50 g por huevo grande según USDA)", fdcId: 171287,
    origen: "Egg, whole, raw, fresh"
  },
  mantequilla: {
    kcal: 717, proteina: 0.85, hidratos: 0.06, fibra: 0, grasa: 81.11, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "con sal", fdcId: 173410,
    origen: "Butter, salted"
  },
  aceite: {
    kcal: 884, proteina: 0, hidratos: 0, fibra: 0, grasa: 100, parteComestible: 1, gPorMl: 0.91,
    aproximado: null,
    estado: "de oliva", fdcId: 171413,
    origen: "Oil, olive, salad or cooking"
  },
  mayonesa: {
    kcal: 680, proteina: 0.96, hidratos: 0.57, fibra: 0, grasa: 74.85, parteComestible: 1, gPorMl: 0.93,
    aproximado: null,
    estado: "comercial", fdcId: 171009,
    origen: "Salad dressing, mayonnaise, regular"
  },
  azucar: {
    kcal: 387, proteina: 0, hidratos: 99.98, fibra: 0, grasa: 0, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "blanco", fdcId: 169655,
    origen: "Sugars, granulated"
  },
  miel: {
    kcal: 304, proteina: 0.3, hidratos: 82.2, fibra: 0.2, grasa: 0, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "miel", fdcId: 169640,
    origen: "Honey"
  },
  chocolate: {
    kcal: 550, proteina: 5.09, hidratos: 52.77, fibra: 7.2, grasa: 32.2, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "negro, del 45 al 85 % de cacao", fdcId: 170274,
    origen: "Candies, chocolate, dark, NFS (45-59% cacao solids 90%; 60-69% cacao solids 5%; 70-85% cacao solids 5%)"
  },
  "cacao-polvo": {
    kcal: 228, proteina: 19.6, hidratos: 20.9, fibra: 37, grasa: 13.7, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "sin azúcar", fdcId: 169593,
    origen: "Cocoa, dry powder, unsweetened"
  },
  mermelada: {
    kcal: 278, proteina: 0.37, hidratos: 67.76, fibra: 1.1, grasa: 0.07, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "mermelada", fdcId: 169641,
    origen: "Jams and preserves"
  },
  nuez: {
    kcal: 654, proteina: 15.23, hidratos: 7.01, fibra: 6.7, grasa: 65.21, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "pelada", fdcId: 170187,
    origen: "Nuts, walnuts, english"
  },
  almendra: {
    kcal: 579, proteina: 21.15, hidratos: 9.05, fibra: 12.5, grasa: 49.93, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "natural", fdcId: 170567,
    origen: "Nuts, almonds"
  },
  "caldo-verduras": {
    kcal: 5, proteina: 0.24, hidratos: 0.93, fibra: 0, grasa: 0.07, parteComestible: 1, gPorMl: 0.93,
    aproximado: null,
    estado: "listo para usar", fdcId: 171583,
    origen: "Soup, vegetable broth, ready to serve"
  },
  "caldo-pollo": {
    kcal: 6, proteina: 0.64, hidratos: 0.44, fibra: 0, grasa: 0.21, parteComestible: 1, gPorMl: 1.05,
    aproximado: null,
    estado: "listo para usar", fdcId: 174536,
    origen: "Soup, chicken broth, ready-to-serve"
  },
  "caldo-pescado": {
    kcal: 16, proteina: 2.26, hidratos: 0, fibra: 0, grasa: 0.81, parteComestible: 1, gPorMl: 0.98,
    aproximado: null,
    estado: "casero", fdcId: 172885,
    origen: "Soup, stock, fish, home-prepared"
  },
  "vino-blanco": {
    kcal: 82, proteina: 0.07, hidratos: 2.6, fibra: 0, grasa: 0, parteComestible: 1, gPorMl: 0.99,
    aproximado: null,
    estado: "crudo (la energía incluye el alcohol)", fdcId: 174837,
    origen: "Alcoholic beverage, wine, table, white"
  },
  "salsa-soja": {
    kcal: 53, proteina: 8.14, hidratos: 4.13, fibra: 0.8, grasa: 0.57, parteComestible: 1, gPorMl: 1.08,
    aproximado: null,
    estado: "de soja y trigo", fdcId: 174277,
    origen: "Soy sauce made from soy and wheat (shoyu)"
  },
  "leche-coco": {
    kcal: 197, proteina: 2.02, hidratos: 2.81, fibra: null, grasa: 21.33, parteComestible: 1, gPorMl: 0.96,
    aproximado: null,
    estado: "en conserva", fdcId: 170173,
    origen: "Nuts, coconut milk, canned (liquid expressed from grated meat and water)"
  },
  curry: null,
  comino: null,
  oregano: null,
  canela: null,
  levadura: null,
  "placas-lasana": {
    kcal: 371, proteina: 13.04, hidratos: 71.47, fibra: 3.2, grasa: 1.51, parteComestible: 1, gPorMl: null,
    aproximado: "pasta seca corriente; las placas al huevo tienen algo más de grasa",
    estado: "pasta seca", fdcId: 169736,
    origen: "Pasta, dry, enriched"
  },
  canelones: {
    kcal: 371, proteina: 13.04, hidratos: 71.47, fibra: 3.2, grasa: 1.51, parteComestible: 1, gPorMl: null,
    aproximado: "pasta seca corriente; las placas al huevo tienen algo más de grasa",
    estado: "pasta seca", fdcId: 169736,
    origen: "Pasta, dry, enriched"
  },
  espagueti: {
    kcal: 371, proteina: 13.04, hidratos: 71.47, fibra: 3.2, grasa: 1.51, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "secos", fdcId: 169736,
    origen: "Pasta, dry, enriched"
  },
  cuscus: {
    kcal: 376, proteina: 12.76, hidratos: 72.43, fibra: 5, grasa: 0.64, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "seco", fdcId: 169699,
    origen: "Couscous, dry"
  },
  "pan-hamburguesa": {
    kcal: 279, proteina: 9.77, hidratos: 48.32, fibra: 1.8, grasa: 3.91, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "bollo", fdcId: 172796,
    origen: "Rolls, hamburger or hotdog, plain"
  },
  "pan-pita": {
    kcal: 275, proteina: 9.1, hidratos: 53.5, fibra: 2.2, grasa: 1.2, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "pan de pita blanco", fdcId: 174915,
    origen: "Bread, pita, white, enriched"
  },
  "masa-quebrada": {
    kcal: 445, proteina: 2.97, hidratos: 49.31, fibra: 1.8, grasa: 25.46, parteComestible: 1, gPorMl: null,
    aproximado: "base estadounidense; la grasa varía según la marca",
    estado: "refrigerada sin hornear", fdcId: 167932,
    origen: "Pie crust, refrigerated, regular, unbaked"
  },
  "masa-empanada": {
    kcal: 445, proteina: 2.97, hidratos: 49.31, fibra: 1.8, grasa: 25.46, parteComestible: 1, gPorMl: null,
    aproximado: "se usa la de una base de tarta; la grasa varía según la marca",
    estado: "refrigerada sin hornear", fdcId: 167932,
    origen: "Pie crust, refrigerated, regular, unbaked"
  },
  "nata-cocinar": {
    kcal: 195, proteina: 2.96, hidratos: 3.66, fibra: 0, grasa: 19.1, parteComestible: 1, gPorMl: 1.01,
    aproximado: "19 % de grasa; las de cocinar van del 12 al 20 %",
    estado: "nata líquida", fdcId: 170857,
    origen: "Cream, fluid, light (coffee cream or table cream)"
  },
  "queso-feta": {
    kcal: 265, proteina: 14.21, hidratos: 3.88, fibra: 0, grasa: 21.49, parteComestible: 1, gPorMl: null,
    aproximado: "el feta de mezcla puede variar",
    estado: "queso feta", fdcId: 173420,
    origen: "Cheese, feta"
  },
  "queso-cabra": {
    kcal: 264, proteina: 18.52, hidratos: 0, fibra: 0, grasa: 21.08, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "tierno", fdcId: 173435,
    origen: "Cheese, goat, soft type"
  },
  "queso-lonchas": {
    kcal: 356, proteina: 24.94, hidratos: 2.22, fibra: 0, grasa: 27.44, parteComestible: 1, gPorMl: null,
    aproximado: "gouda; otros quesos en lonchas varían",
    estado: "gouda", fdcId: 171241,
    origen: "Cheese, gouda"
  },
  "queso-requeson": {
    kcal: 138, proteina: 11.39, hidratos: 5.14, fibra: 0, grasa: 7.91, parteComestible: 1, gPorMl: null,
    aproximado: "se usa ricotta semidesnatada",
    estado: "semidesnatado", fdcId: 171248,
    origen: "Cheese, ricotta, part skim milk"
  },
  bacon: {
    kcal: 393, proteina: 13.66, hidratos: 0, fibra: 0, grasa: 37.13, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 168277,
    origen: "Pork, cured, bacon, unprepared"
  },
  "pavo-lonchas": {
    kcal: 106, proteina: 14.81, hidratos: 2.2, fibra: 0, grasa: 3.77, parteComestible: 1, gPorMl: null,
    aproximado: "el contenido de pavo cambia mucho según la marca",
    estado: "fiambre en lonchas", fdcId: 172941,
    origen: "Turkey breast, sliced, prepackaged"
  },
  "salmon-ahumado": {
    kcal: 117, proteina: 18.28, hidratos: 0, fibra: 0, grasa: 4.32, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "ahumado", fdcId: 173687,
    origen: "Fish, salmon, chinook, smoked"
  },
  "contramuslo-pollo": {
    kcal: 121, proteina: 19.66, hidratos: 0, fibra: 0, grasa: 4.12, parteComestible: 0.8, gPorMl: null,
    aproximado: "el hueso que se tira es una estimación",
    estado: "crudos, sin piel", fdcId: 173627,
    origen: "Chicken, broilers or fryers, dark meat, thigh, meat only, raw"
  },
  "solomillo-cerdo": {
    kcal: 109, proteina: 20.95, hidratos: 0, fibra: 0, grasa: 2.17, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 168249,
    origen: "Pork, fresh, loin, tenderloin, separable lean only, raw"
  },
  "costilla-cerdo": {
    kcal: 277, proteina: 15.47, hidratos: 0, fibra: 0, grasa: 23.4, parteComestible: 0.65, gPorMl: null,
    aproximado: "el hueso que se tira es una estimación",
    estado: "crudas", fdcId: 167853,
    origen: "Pork, fresh, spareribs, separable lean and fat, raw"
  },
  "picada-pollo": {
    kcal: 143, proteina: 17.44, hidratos: 0.04, fibra: 0, grasa: 8.1, parteComestible: 1, gPorMl: null,
    aproximado: "el preparado del súper puede llevar otros ingredientes",
    estado: "cruda", fdcId: 171116,
    origen: "Chicken, ground, raw"
  },
  dorada: {
    kcal: 97, proteina: 18.43, hidratos: 0, fibra: 0, grasa: 2, parteComestible: 0.55, gPorMl: null,
    aproximado: "se usa lubina de mar; lo que se tira es una estimación",
    estado: "cruda", fdcId: 175142,
    origen: "Fish, sea bass, mixed species, raw"
  },
  emperador: {
    kcal: 144, proteina: 19.66, hidratos: 0, fibra: 0, grasa: 6.65, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 173703,
    origen: "Fish, swordfish, raw"
  },
  almeja: {
    kcal: 86, proteina: 14.67, hidratos: 3.57, fibra: 0, grasa: 0.96, parteComestible: 0.35, gPorMl: null,
    aproximado: "la concha que se tira es una estimación",
    estado: "crudas", fdcId: 174214,
    origen: "Mollusks, clam, mixed species, raw"
  },
  "caballa-lata": {
    kcal: 156, proteina: 23.19, hidratos: 0, fibra: 0, grasa: 6.3, parteComestible: 1, gPorMl: null,
    aproximado: "conserva sin aceite; la caballa en aceite tiene más grasa",
    estado: "en conserva, escurrida", fdcId: 175121,
    origen: "Fish, mackerel, jack, canned, drained solids"
  },
  pepino: {
    kcal: 15, proteina: 0.65, hidratos: 3.13, fibra: 0.5, grasa: 0.11, parteComestible: 0.97, gPorMl: null,
    aproximado: null,
    estado: "crudo, con piel", fdcId: 168409,
    origen: "Cucumber, with peel, raw"
  },
  "esparrago-verde": {
    kcal: 20, proteina: 2.2, hidratos: 1.78, fibra: 2.1, grasa: 0.12, parteComestible: 0.9, gPorMl: null,
    aproximado: null,
    estado: "crudos", fdcId: 168389,
    origen: "Asparagus, raw"
  },
  repollo: {
    kcal: 25, proteina: 1.28, hidratos: 3.3, fibra: 2.5, grasa: 0.1, parteComestible: 0.85, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 169975,
    origen: "Cabbage, raw"
  },
  piquillo: {
    kcal: 23, proteina: 1.1, hidratos: 3.2, fibra: 1.9, grasa: 0.3, parteComestible: 1, gPorMl: null,
    aproximado: "pimiento morrón en conserva",
    estado: "en conserva", fdcId: 168559,
    origen: "Pimento, canned"
  },
  alcachofa: {
    kcal: 38, proteina: 2.63, hidratos: 3.85, fibra: 3.9, grasa: 0.43, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "congeladas", fdcId: 168387,
    origen: "Artichokes, (globe or french), frozen, unprepared"
  },
  pera: {
    kcal: 57, proteina: 0.36, hidratos: 12.13, fibra: 3.1, grasa: 0.14, parteComestible: 0.9, gPorMl: null,
    aproximado: null,
    estado: "cruda", fdcId: 169118,
    origen: "Pears, raw"
  },
  kiwi: {
    kcal: 61, proteina: 1.14, hidratos: 11.66, fibra: 3, grasa: 0.52, parteComestible: 0.86, gPorMl: null,
    aproximado: null,
    estado: "crudo", fdcId: 168153,
    origen: "Kiwifruit, green, raw"
  },
  "alubia-roja": {
    kcal: 124, proteina: 7.98, hidratos: 15.99, fibra: 5.5, grasa: 1.05, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "en conserva, escurridas", fdcId: 174285,
    origen: "Beans, kidney, red, mature seeds, canned, drained solids"
  },
  "lenteja-cocida": {
    kcal: 116, proteina: 9.02, hidratos: 12.23, fibra: 7.9, grasa: 0.38, parteComestible: 1, gPorMl: null,
    aproximado: "cocidas sin sal; las de bote son parecidas",
    estado: "cocidas", fdcId: 172421,
    origen: "Lentils, mature seeds, cooked, boiled, without salt"
  },
  mostaza: {
    kcal: 60, proteina: 3.74, hidratos: 1.83, fibra: 4, grasa: 3.34, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "preparada", fdcId: 172234,
    origen: "Mustard, prepared, yellow"
  },
  pesto: {
    kcal: 426, proteina: 5, hidratos: 4.44, fibra: 1.7, grasa: 42.42, parteComestible: 1, gPorMl: null,
    aproximado: "cada marca de pesto es distinta",
    estado: "de bote", fdcId: 171580,
    origen: "Sauce, pesto, ready-to-serve, shelf stable"
  },
  datil: {
    kcal: 282, proteina: 2.45, hidratos: 67.03, fibra: 8, grasa: 0.39, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "secos, sin hueso", fdcId: 171726,
    origen: "Dates, deglet noor"
  },
  "crema-cacahuete": {
    kcal: 598, proteina: 22.21, hidratos: 17.31, fibra: 5, grasa: 51.36, parteComestible: 1, gPorMl: null,
    aproximado: null,
    estado: "sin sal", fdcId: 172470,
    origen: "Peanut butter, smooth style, without salt"
  },
  sal: null,
  agua: null,
  pimienta: null,
  pimenton: null,
  laurel: null,
  vinagre: {
    kcal: 18, proteina: 0, hidratos: 0.04, fibra: 0, grasa: 0, parteComestible: 1, gPorMl: 1.01,
    aproximado: null,
    estado: "destilado", fdcId: 172237,
    origen: "Vinegar, distilled"
  }
};
