"use strict";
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
