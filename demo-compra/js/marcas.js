"use strict";
/* La marca de cada supermercado: su logotipo sobre una placa blanca o una insignia propia con el nombre */

/* Dibujos propios: no imitan ninguna marca. El color de cada uno va en estilos.css */
const ICONOS_DE_INSIGNIA = {
  "Mercadona": ICONO_CARRO,
  "Ahorramás": "M3 10h18l-2 10H5zM8 10l4-6 4 6M9 13v4M15 13v4",
  "Carrefour": "M5 8h14l1 13H4zM9 11V6a3 3 0 0 1 6 0v5",
  "Día": "M4 4h16l1 6H3zM3 10a3 3 0 0 0 6 0a3 3 0 0 0 6 0a3 3 0 0 0 6 0M5 13v8h14v-8M10 21v-5h4v5",
  "Otros": "M3 12V3h9l9 9-9 9zM8 8h.01"
};

/* El cuadrito con el dibujo: es un adorno, el nombre va escrito al lado */
function crearInsignia(tienda) {
  const insignia = crear("span", "marca-insignia");
  insignia.dataset.tienda = tienda;
  const conDibujo = Object.hasOwn(ICONOS_DE_INSIGNIA, tienda) ? tienda : "Otros";
  insignia.appendChild(crearIcono(ICONOS_DE_INSIGNIA[conDibujo], 20));
  return insignia;
}

/*
 * La marca sola, que dice el nombre a quien no la ve. Si no hay logotipo (o no carga), el dibujo no
 * basta para reconocer el súper y el nombre va escrito al lado. "compacta": para las filas.
 */
function crearMarcaTienda(tienda, compacta) {
  const marca = crear("span", compacta ? "marca-tienda compacta" : "marca-tienda");
  const ruta = logoDeTienda(tienda);
  if (!ruta) {
    marca.append(crearInsignia(tienda), crear("span", "marca-nombre", tienda));
    return marca;
  }
  const logo = crear("img", "marca-logo");
  function ponerNombre() { logo.replaceWith(crearInsignia(tienda), crear("span", "marca-nombre", tienda)); }
  logo.addEventListener("error", ponerNombre);
  logo.dataset.tienda = tienda;
  logo.src = ruta;
  logo.alt = tienda;
  marca.appendChild(logo);
  return marca;
}

/* La marca en su propio renglón o seguida de otros textos, sin que se estire */
function crearLineaConMarca(etiqueta, tienda, compacta, antes, despues) {
  const linea = crear(etiqueta, "linea-con-marca");
  if (antes) { linea.appendChild(crear("span", "", antes)); }
  linea.appendChild(crearMarcaTienda(tienda, compacta));
  if (despues) { linea.appendChild(crear("span", "", despues)); }
  return linea;
}
