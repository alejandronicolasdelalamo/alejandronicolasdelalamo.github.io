"use strict";
/* Datos de ejemplo: solo se cargan en la demostración */

/* La demostración transcurre siempre este día */
const FECHA_DEMO = new Date(2026, 10, 27, 12, 0);

/* ---------- Datos de ejemplo ---------- */
/* [nombre, unidad, supermercado habitual, precios inventados, sección si el diccionario no la sabe] */
const CATALOGO_EJEMPLO = [
  ["Plátanos", "kg", "Mercadona", { "Mercadona": 1.79 }],
  ["Leche semidesnatada", "litro", "Mercadona", { "Mercadona": 0.95, "Día": 0.92 }],
  ["Pan de molde", "paquete", "Mercadona", { "Mercadona": 1.35 }],
  ["Café", "paquete", "Mercadona", { "Mercadona": 3.20 }],
  ["Tomates", "ud", "Ahorramás", { "Ahorramás": 0.35 }],
  ["Pechuga de pollo", "bandeja", "Ahorramás", { "Ahorramás": 4.60 }],
  ["Cerveza", "lata", "Carrefour", { "Carrefour": 0.46, "Mercadona": 0.53 }],
  ["Huevos", "ud", "Día", { "Día": 0.21, "Mercadona": 0.22 }],
  ["Detergente", "bote", "Día", { "Día": 5.95 }],
  ["Ibuprofeno", "caja", "Otros", {}],
  ["Comida de gato", "paquete", "Otros", {}],
  ["Yogures", "ud", "Mercadona", { "Mercadona": 0.25 }],
  ["Aceite de oliva", "botella", "Ahorramás", { "Ahorramás": 7.29, "Mercadona": 7.85 }],
  ["Arroz", "paquete", "Ahorramás", { "Ahorramás": 1.30, "Mercadona": 1.25 }],
  ["Arena de gato", "saco", "Mercadona", { "Mercadona": 4.50 }],
  ["Turrón", "tableta", "Mercadona", { "Mercadona": 2.95 }],
  ["Rebuenas", "paquete", "Mercadona", { "Mercadona": 1.60 }],
  ["Lejía", "bote", "Día", { "Día": 1.10 }],
  ["Rímel", "ud", "Otros", {}],
  ["Papel higiénico", "pack", "Carrefour", { "Carrefour": 3.40 }],
  ["Guisantes congelados", "bolsa", "Mercadona", { "Mercadona": 1.20 }],
  ["Pizza", "ud", "Mercadona", { "Mercadona": 2.50 }],
  ["Champú", "bote", "Mercadona", { "Mercadona": 2.30 }],
  ["Lentejas", "paquete", "Mercadona", { "Mercadona": 1.15 }],
  ["Zanahorias", "kg", "Mercadona", { "Mercadona": 1.10 }],
  ["Cebollas", "kg", "Mercadona", { "Mercadona": 1.40 }],
  ["Patatas", "kg", "Mercadona", { "Mercadona": 1.30 }],
  ["Chorizo", "paquete", "Mercadona", { "Mercadona": 1.90 }],
  ["Macarrones", "paquete", "Mercadona", { "Mercadona": 0.85 }],
  ["Tomate frito", "brick", "Mercadona", { "Mercadona": 0.95 }],
  ["Carne picada", "bandeja", "Mercadona", { "Mercadona": 3.80 }],
  ["Queso", "paquete", "Mercadona", { "Mercadona": 2.40 }],
  ["Jamón", "paquete", "Mercadona", { "Mercadona": 2.75 }],
  ["Salchichas", "paquete", "Mercadona", { "Mercadona": 1.45 }],
  ["Pan", "barra", "Mercadona", { "Mercadona": 0.55 }],
  ["Zumo", "brick", "Mercadona", { "Mercadona": 1.20 }],
  ["Mantequilla", "paquete", "Mercadona", { "Mercadona": 2.10 }],
  ["Cava", "botella", "Carrefour", { "Carrefour": 4.95 }, "bebidas"],
  ["Gambas congeladas", "bolsa", "Mercadona", { "Mercadona": 6.50 }],
  ["Carbón", "bolsa", "Carrefour", {}],
  ["Manzanas", "kg", "Mercadona", { "Mercadona": 1.85 }],
  ["Lechuga", "ud", "Mercadona", { "Mercadona": 0.89 }],
  ["Agua", "botella", "Mercadona", { "Mercadona": 0.45 }],
  ["Atún", "lata", "Mercadona", { "Mercadona": 0.80 }],
  ["Galletas", "paquete", "Mercadona", { "Mercadona": 1.25 }],
  ["Cereales", "paquete", "Mercadona", { "Mercadona": 2.20 }],
  ["Helado", "ud", "Mercadona", { "Mercadona": 3.10 }],
  ["Croquetas", "bolsa", "Mercadona", { "Mercadona": 2.35 }],
  ["Pasta de dientes", "ud", "Mercadona", { "Mercadona": 1.50 }],
  ["Gel", "bote", "Mercadona", { "Mercadona": 1.75 }],
  ["Papel de cocina", "pack", "Mercadona", { "Mercadona": 2.05 }],
  ["Suavizante", "bote", "Mercadona", { "Mercadona": 1.65 }]
];
/* Cuánto trae cada unidad de venta, para poder comparar sus precios */
const CONTENIDOS_EJEMPLO = {
  "Cerveza": "33 cl", "Aceite de oliva": "1 l", "Arroz": "1 kg", "Huevos": "1 ud", "Café": "250 g", "Turrón": "250 g"
};
/* [producto, supermercado, precio, precio de antes, nombre de la oferta, contenido, días que le quedan] */
const OFERTAS_EJEMPLO = [
  ["Cerveza", "Carrefour", 4.99, 6.99, "Cerveza, 12 latas de 33 cl", "12x33 cl", 1],
  ["Turrón", "Mercadona", 2.95, 3.80, "Turrón blando, 250 g", "250 g", 9],
  ["Detergente", "Día", 5.95, 7.50, "Detergente, 40 lavados", null, 5],
  ["Aceite de oliva", "Ahorramás", 7.29, 8.45, "Aceite de oliva, 1 l", "1 l", 0]
];
const FAVORITOS_EJEMPLO = ["Rebuenas", "Leche semidesnatada", "Arena de gato", "Comida de gato", "Cerveza", "Huevos"];
const VIGILADOS_EJEMPLO = ["Turrón", "Cerveza"];
/* [nombre, cantidad, unidad, supermercado, autor, prioridad] */
const PENDIENTES_EJEMPLO = [
  ["Plátanos", 1.5, "kg", "Mercadona", "Mamá"],
  ["Leche semidesnatada", 6, "litro", "Mercadona", "Mamá", "urgente"],
  ["Pan de molde", 1, "paquete", "Mercadona", "Hija"],
  ["Café", 2, "paquete", "Mercadona", "Papá", "espera"],
  ["Tomates", 4, "ud", "Ahorramás", "Papá"],
  ["Pechuga de pollo", 2, "bandeja", "Ahorramás", "Papá"],
  ["Cerveza", 12, "lata", "Carrefour", "Papá"],
  ["Huevos", 12, "ud", "Día", "Hijo"],
  ["Detergente", 1, "bote", "Día", "Mamá"],
  ["Ibuprofeno", 1, "caja", "Otros", "Mamá", "urgente"],
  ["Comida de gato", 2, "paquete", "Otros", "Hija"]
];
/* [nombre, ubicación, estado] y, si caduca, [días desde hoy, fecha estimada] */
const CASA_EJEMPLO = [
  ["Yogures", "nevera", "poco", -1, false], ["Queso", "nevera", "hay", 1, false],
  ["Huevos", "nevera", "hay", 3, true], ["Zanahorias", "nevera", "hay", 0, true],
  ["Aceite de oliva", "almacen", "poco"], ["Arroz", "almacen", "hay"], ["Cebollas", "almacen", "hay"], ["Patatas", "almacen", "hay"],
  ["Macarrones", "almacen", "hay"], ["Café", "almacen", "poco"],
  ["Guisantes congelados", "congelador", "hay"], ["Pizza", "congelador", "hay"],
  ["Lejía", "bano", "hay"], ["Papel higiénico", "bano", "hay"], ["Champú", "bano", "hay"],
  /* Las fechas siguientes quedan lejos para no cambiar los cuatro urgentes de la demostración */
  ["Leche semidesnatada", "nevera", "acabado"], ["Zumo", "nevera", "poco"], ["Mantequilla", "nevera", "hay"],
  ["Jamón", "nevera", "hay", 4, true], ["Chorizo", "nevera", "hay"], ["Pechuga de pollo", "nevera", "hay", 4, true],
  ["Tomates", "nevera", "hay", 5, true], ["Lechuga", "nevera", "poco", 5, true], ["Manzanas", "nevera", "hay"],
  ["Pan", "almacen", "hay"], ["Lentejas", "almacen", "hay"], ["Tomate frito", "almacen", "hay"], ["Atún", "almacen", "hay"],
  ["Galletas", "almacen", "hay"], ["Cerveza", "almacen", "hay"], ["Agua", "almacen", "hay"], ["Cava", "almacen", "hay"],
  ["Turrón", "almacen", "hay"], ["Arena de gato", "almacen", "hay"], ["Cereales", "almacen", "hay"],
  ["Pan de molde", "almacen", "poco"], ["Rebuenas", "almacen", "poco"], ["Comida de gato", "almacen", "acabado"],
  ["Gambas congeladas", "congelador", "hay"], ["Helado", "congelador", "hay"], ["Croquetas", "congelador", "poco"],
  ["Detergente", "bano", "acabado"], ["Ibuprofeno", "bano", "acabado"], ["Suavizante", "bano", "hay"],
  ["Pasta de dientes", "bano", "poco"], ["Gel", "bano", "hay"], ["Rímel", "bano", "hay"], ["Papel de cocina", "bano", "hay"]
];
/* [días atrás, supermercado, quién, ticket, líneas [nombre, cantidad, unidad]] */
const COMPRAS_EJEMPLO = [
  [0, "Mercadona", "Papá", null, [["Yogures", 8, "ud"]]],
  [1, "Día", "Mamá", 38.90, [["Lejía", 1, "bote"], ["Leche semidesnatada", 6, "litro"]]],
  [4, "Carrefour", "Papá", 62.15, [["Cerveza", 12, "lata"], ["Papel higiénico", 1, "pack"]]],
  [12, "Ahorramás", "Hijo", null, [["Arroz", 2, "paquete"], ["Pechuga de pollo", 2, "bandeja"], ["Aceite de oliva", 1, "botella"]]],
  [18, "Mercadona", "Mamá", 84.30, [["Arena de gato", 1, "saco"], ["Leche semidesnatada", 6, "litro"], ["Café", 2, "paquete"]]],
  [20, "Mercadona", "Papá", 112.40, [["Plátanos", 1.5, "kg"], ["Pan de molde", 1, "paquete"], ["Yogures", 8, "ud"], ["Huevos", 12, "ud"]]],
  [31, "Otros", "Hija", null, [["Rímel", 1, "ud"]]],
  [32, "Mercadona", "Mamá", 71.20, [["Arena de gato", 1, "saco"], ["Leche semidesnatada", 6, "litro"], ["Yogures", 8, "ud"]]],
  [46, "Mercadona", "Papá", 93.60, [["Arena de gato", 1, "saco"], ["Café", 2, "paquete"], ["Leche semidesnatada", 6, "litro"]]],
  [62, "Carrefour", "Papá", 55.40, [["Cerveza", 12, "lata"], ["Detergente", 1, "bote"]]]
];
/* [tipo, nombre, líneas [nombre, cantidad, unidad]] */
const PLANTILLAS_EJEMPLO = [
  ["lista", "Navidad", [["Turrón", 2, "tableta"], ["Cava", 2, "botella"], ["Gambas congeladas", 1, "bolsa"], ["Queso", 1, "paquete"], ["Jamón", 1, "paquete"], ["Zumo", 2, "brick"]]],
  ["lista", "Barbacoa", [["Carne picada", 2, "bandeja"], ["Chorizo", 1, "paquete"], ["Salchichas", 2, "paquete"], ["Pan", 3, "barra"], ["Cerveza", 12, "lata"], ["Carbón", 1, "bolsa"]]],
  ["lista", "Desayuno", [["Leche semidesnatada", 2, "litro"], ["Café", 1, "paquete"], ["Pan de molde", 1, "paquete"], ["Mantequilla", 1, "paquete"], ["Zumo", 1, "brick"], ["Yogures", 4, "ud"]]]
];

/* ---------- Carga ---------- */
function lineasEjemplo(filas) {
  const lineas = [];
  for (let i = 0; i < filas.length; i++) {
    lineas.push({ id: nuevoId(), productoId: productoPorNombre(filas[i][0]).id, cantidad: filas[i][1], unidad: filas[i][2] });
  }
  return lineas;
}

function cargarCatalogo() {
  for (let i = 0; i < CATALOGO_EJEMPLO.length; i++) {
    const fila = CATALOGO_EJEMPLO[i];
    const seccion = fila[4] || buscarEnDiccionario(fila[0]).seccion;
    const producto = crearProducto(fila[0], seccion, fila[1]);
    producto.tiendaHabitual = fila[2];
    producto.favorito = FAVORITOS_EJEMPLO.includes(producto.nombre);
    producto.vigilado = VIGILADOS_EJEMPLO.includes(producto.nombre);
  }
  /* Los tres primeros códigos de demostración pertenecen a productos conocidos */
  productoPorNombre("Leche semidesnatada").codigos.push(CODIGOS_DEMO[0]);
  productoPorNombre("Café").codigos.push(CODIGOS_DEMO[1]);
  productoPorNombre("Detergente").codigos.push(CODIGOS_DEMO[2]);
  /* Vinculados con los productos inventados de las ofertas de ejemplo */
  productoPorNombre("Leche semidesnatada").enlacesExternos = { mercadona: "ejemplo-leche", dia: "ejemplo-leche" };
  productoPorNombre("Huevos").enlacesExternos = { dia: "ejemplo-huevos" };
  productoPorNombre("Rebuenas").enlacesExternos = { ahorramas: "ejemplo-rebuenas" };
}

function cargarPendientes() {
  for (let i = 0; i < PENDIENTES_EJEMPLO.length; i++) {
    const fila = PENDIENTES_EJEMPLO[i];
    const pendiente = {
      productoId: productoPorNombre(fila[0]).id, cantidad: fila[1], unidad: fila[2],
      tienda: fila[3], autor: fila[4], prioridad: fila[5] || "normal", enCarro: false
    };
    pendiente.id = idPendiente(pendiente);
    datos.pendientes.push(pendiente);
  }
}

function cargarCasa() {
  for (let i = 0; i < CASA_EJEMPLO.length; i++) {
    const producto = productoPorNombre(CASA_EJEMPLO[i][0]);
    fijarEstado(asegurarExistencia(producto, CASA_EJEMPLO[i][1]), CASA_EJEMPLO[i][2]);
    /* Las columnas de caducidad solo las tienen algunos productos */
    if (CASA_EJEMPLO[i].length > 3) {
      ponerCaducidad(existenciaDe(producto.id), sumarDias(CASA_EJEMPLO[i][3]), CASA_EJEMPLO[i][4]);
    }
  }
}

function cargarComprasYPlantillas() {
  for (let i = 0; i < COMPRAS_EJEMPLO.length; i++) {
    const fila = COMPRAS_EJEMPLO[i];
    datos.compras.push({ id: nuevoId(), fecha: haceDias(fila[0]).toISOString(), tienda: fila[1], quien: fila[2], ticket: fila[3], lineas: lineasEjemplo(fila[4]) });
  }
  for (let i = 0; i < PLANTILLAS_EJEMPLO.length; i++) {
    const fila = PLANTILLAS_EJEMPLO[i];
    datos.plantillas.push({ id: nuevoId(), tipo: fila[0], nombre: fila[1], lineas: lineasEjemplo(fila[2]), pasos: [] });
  }
}

/* Precios inventados del catálogo, vistos en distintos días de la última semana y media */
function cargarPreciosDeEjemplo() {
  for (let i = 0; i < CATALOGO_EJEMPLO.length; i++) {
    const producto = productoPorNombre(CATALOGO_EJEMPLO[i][0]);
    const precios = CATALOGO_EJEMPLO[i][3];
    const tiendas = Object.keys(precios);
    for (let j = 0; j < tiendas.length; j++) {
      anotarPrecio({
        productoId: producto.id, tienda: tiendas[j], precio: precios[tiendas[j]], unidad: producto.unidad,
        fecha: sumarDias(-1 - (i + j) % 9), origen: ORIGEN_MANO, formato: MARCA_EJEMPLO,
        contenido: leerContenido(CONTENIDOS_EJEMPLO[producto.nombre])
      });
    }
  }
}

function cargarOfertasDeEjemplo() {
  for (let i = 0; i < OFERTAS_EJEMPLO.length; i++) {
    const fila = OFERTAS_EJEMPLO[i];
    guardarOferta({
      id: null, productoId: productoPorNombre(fila[0]).id, tienda: fila[1], precio: fila[2], precioAntes: fila[3],
      nombre: fila[4], contenido: leerContenido(fila[5]), condicion: MARCA_EJEMPLO, desde: null,
      hasta: sumarDias(fila[6])
    });
  }
}

/* El menú de la semana que viene, ya preparado: [días desde su lunes, comida o cena, receta] */
const MENU_DE_EJEMPLO = [
  [0, "cena", "salmon-plancha-brocoli"], [1, "cena", "coliflor-ajada"], [2, "cena", "bacalao-tomate"],
  [3, "cena", "crema-calabacin"], [4, "cena", "tofu-salteado-verduras"], [5, "comida", "lomo-pimientos"],
  [6, "comida", "ensalada-lentejas"]
];
const PREFERENCIAS_DE_EJEMPLO = [
  "pres:7000", "pers:4", "sano:equilibrada", "min:0", "super:comparar", "plan:lun.cena", "plan:mar.cena", "plan:mie.cena",
  "plan:jue.cena", "plan:vie.cena", "plan:sab.comida", "plan:dom.comida", "aparato:fuego", "aparato:horno",
  "aparato:microondas"
];

function cargarMenuDeEjemplo() {
  const lunes = sumarDias(7 - (new Date(HOY).getDay() + 6) % 7);
  datos.platos = [];
  datos.recetasPropias = [];
  for (let i = 0; i < MENU_DE_EJEMPLO.length; i++) {
    const fila = MENU_DE_EJEMPLO[i];
    datos.platos.push({ id: PREFIJO_PLATO + sumarDias(fila[0], lunes) + ":" + fila[1], valor: [fila[2], "p4"] });
  }
  datos.ajustesRecetas = [
    { id: ID_PREFERENCIAS_DE_RECETAS, valor: PREFERENCIAS_DE_EJEMPLO.slice() },
    { id: PREFIJO_SEMANA + lunes, valor: ["g:0", textoDeSuper(SUPER_COMPARAR)] }
  ];
}

function cargarEjemplos() {
  datos.tiendas = tiendasPorDefecto();
  cargarCatalogo();
  cargarPendientes();
  cargarCasa();
  cargarComprasYPlantillas();
  cargarPreciosDeEjemplo();
  cargarOfertasDeEjemplo();
  cargarMenuDeEjemplo();
}
