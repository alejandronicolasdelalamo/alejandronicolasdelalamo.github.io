"use strict";
/*
 * Las fotos de los platos (solo datos, sin DOM), por el id de su receta. Las fotos proceden de Wikimedia Commons,
 * Flickr y WordPress Photo Directory, recortadas a 4:3 y redimensionadas; las de licencia CC BY-SA se comparten con la misma licencia.
 * tipo: "mismo" (el plato), "parecida" (orientativa) o "IA" (creada con IA con FLUX.1 schnell en Cloudflare
 * Workers AI y revisada a mano; no necesita autor ni licencia).
 * urlLicencia va vacía en las de dominio público. Las recetas sin foto llevan un bloque con su nombre.
 * titulo: solo en las de fuera de Commons, donde la dirección de la página no lo dice.
 */
const FOTOS_DE_RECETA = {
  "lentejas-chorizo": {
    archivo: "fotos-platos/lentejas-chorizo.webp", tipo: "mismo",
    autor: "Jonathan Pincas from Leon, Spain", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Quick_Lentils_with_Chorizo_(7017166123).jpg"
  },
  "potaje-bacalao": {
    archivo: "fotos-platos/potaje-bacalao.webp", tipo: "mismo",
    autor: "Toniher", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Potaje_de_vigilia.jpg"
  },
  "arroz-pollo": {
    archivo: "fotos-platos/arroz-pollo.webp", tipo: "mismo",
    autor: "Kobako", licencia: "CC BY-SA 2.5", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.5",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz-con-Pollo.jpg"
  },
  "macarrones-tomate-atun": {
    archivo: "fotos-platos/macarrones-tomate-atun.webp", tipo: "mismo",
    autor: "B25es", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Macarrons_amb_tonyina.jpg"
  },
  "macarrones-gratinados": {
    archivo: "fotos-platos/macarrones-gratinados.webp", tipo: "mismo",
    autor: "Javier Leiva from Vic, Barcelona", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Macarrones_gratinados_-_Javier_Leiva.jpg"
  },
  "macarrones-integrales-brocoli": {
    archivo: "fotos-platos/macarrones-integrales-brocoli.webp", tipo: "parecida",
    autor: "naotakem", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Penne_with_Gorgonzola,_broccoli,_chicken,_and_Savoy_cabbage_%E3%83%96%E3%83%AD%E3%83%83%E3%82%B3%E3%83%AA%E3%83%BC%E3%80%81%E3%83%81%E3%82%AD%E3%83%B3%E3%80%81%E7%B8%AE%E7%B7%AC%E3%82%AD%E3%83%A3%E3%83%99%E3%83%84%E5%85%A5%E3%82%8A%E3%83%9A%E3%83%B3%E3%83%8D%E3%81%AE%E3%82%B4%E3%83%AB%E3%82%B4%E3%83%B3%E3%82%BE%E3%83%BC%E3%83%A9%E3%82%BD%E3%83%BC%E3%82%B9.jpg"
  },
  "fideua-gambas": {
    archivo: "fotos-platos/fideua-gambas.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:%22Fideu%C3%A0%22,_gastronomia_de_Castell%C3%B3n.jpg"
  },
  "pollo-horno-patatas": {
    archivo: "fotos-platos/pollo-horno-patatas.webp", tipo: "mismo",
    autor: "Vauia Rex", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chicken_leg_quarter_20260412_145303.jpg"
  },
  "pollo-ajillo": {
    archivo: "fotos-platos/pollo-ajillo.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pollo_al_ajillo.jpg"
  },
  "lomo-pimientos": {
    archivo: "fotos-platos/lomo-pimientos.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Lomo_de_cerdo_a_la_brasa.jpg"
  },
  "ternera-estofada": {
    archivo: "fotos-platos/ternera-estofada.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Estofado_de_ternera_con_patatas_nuevas._Ragout.jpg"
  },
  "albondigas-tomate": {
    archivo: "fotos-platos/albondigas-tomate.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Meatballs_with_tomato_sauce_(Spain).jpg"
  },
  "salmon-horno-verduras": {
    archivo: "fotos-platos/salmon-horno-verduras.webp", tipo: "mismo",
    autor: "Gerda Arendt", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Steckenroth,_salmon_on_baked_vegetables.jpg"
  },
  "pisto-huevo": {
    archivo: "fotos-platos/pisto-huevo.webp", tipo: "mismo",
    autor: "El Mono Español", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pisto_con_huevos.jpg"
  },
  "ensalada-lentejas": {
    archivo: "fotos-platos/ensalada-lentejas.webp", tipo: "parecida",
    autor: "Joey Doll", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Lentil_salad_(29308018298).jpg"
  },
  "lasana-bolonesa": {
    archivo: "fotos-platos/lasana-bolonesa.webp", tipo: "mismo",
    autor: "Rebecca Siegel", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Lasagna_bolognese,_February_2012.jpg"
  },
  "lasana-verduras": {
    archivo: "fotos-platos/lasana-verduras.webp", tipo: "mismo",
    autor: "Wheeler Cowperthwaite", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Eggplant_Lasagna_(Vegitarian)_(2_of_6).jpg"
  },
  "canelones-carne": {
    archivo: "fotos-platos/canelones-carne.webp", tipo: "parecida", titulo: "Cannelloni mit Zucchini-Hack",
    autor: "Katrin Gilger", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/26242865@N04/7149050187"
  },
  "espaguetis-carbonara": {
    archivo: "fotos-platos/espaguetis-carbonara.webp", tipo: "mismo",
    autor: "Tamorlan", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spaghetti_alla_Carbonara_(Madrid).JPG"
  },
  "espaguetis-almejas": {
    archivo: "fotos-platos/espaguetis-almejas.webp", tipo: "mismo",
    autor: "Flickr user: [2], retouched by AM", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spaghetti_alle_vongole.jpg"
  },
  "macarrones-norma": {
    archivo: "fotos-platos/macarrones-norma.webp", tipo: "mismo",
    autor: "Paoletta S.", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pasta_alla_Norma_(2563876877).jpg"
  },
  "wok-espaguetis-cerdo": {
    archivo: "fotos-platos/wok-espaguetis-cerdo.webp", tipo: "parecida",
    autor: "Blue Lotus from Tokyo", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Yakisoba_(fried_noodles)_with_pork,_onions,_cabbage_and_carrot.jpg"
  },
  "ensalada-pasta-atun": {
    archivo: "fotos-platos/ensalada-pasta-atun.webp", tipo: "parecida",
    autor: "FotoosVanRobin from Netherlands", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tuna_pasta_salad.jpg"
  },
  "arroz-horno-costillas": {
    archivo: "fotos-platos/arroz-horno-costillas.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz_al_horno_(Valencia).jpg"
  },
  "risotto-champinones": {
    archivo: "fotos-platos/risotto-champinones.webp", tipo: "mismo",
    autor: "spurekar", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Mushroom_and_Leek_Risotto_(49535206656).jpg"
  },
  "arroz-tres-delicias": {
    archivo: "fotos-platos/arroz-tres-delicias.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz_tres_delicias.jpg"
  },
  "arroz-integral-pollo-brocoli": {
    archivo: "fotos-platos/arroz-integral-pollo-brocoli.webp", tipo: "parecida",
    autor: "Discover Lehigh Valley, PA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chicken_And_Broccoli_@_Bamboo_Asian_Cuisine.jpg"
  },
  "alubias-almejas": {
    archivo: "fotos-platos/alubias-almejas.webp", tipo: "mismo",
    autor: "jlastras", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fabes_con_almejas_-_Jlastras.jpg"
  },
  "chili-alubias-maiz": {
    archivo: "fotos-platos/chili-alubias-maiz.webp", tipo: "mismo",
    autor: "Benreis", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chilli_sine_carne_Zur_Tanne_Harsdorf.jpg"
  },
  "musaka-lentejas": {
    archivo: "fotos-platos/musaka-lentejas.webp", tipo: "parecida",
    autor: "Fotograf: Dieter Mueller (dino1948) Kamera: de:Nikon 885", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0/",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Mousakas.jpg"
  },
  "pollo-pepitoria": {
    archivo: "fotos-platos/pollo-pepitoria.webp", tipo: "mismo",
    autor: "Tamorlan", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Gallina_en_Pepitoria_(Ciriaco).JPG"
  },
  "pollo-chilindron": {
    archivo: "fotos-platos/pollo-chilindron.webp", tipo: "mismo",
    autor: "Josue Mendivil", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pollo_al_chilindr%C3%B3n-01.jpg"
  },
  "costillas-miel-mostaza": {
    archivo: "fotos-platos/costillas-miel-mostaza.webp", tipo: "parecida",
    autor: "Horacio Cambeiro", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Costillas_de_cerdo_asadas_al_horno_(24627).jpg"
  },
  "pastel-carne-patata": {
    archivo: "fotos-platos/pastel-carne-patata.webp", tipo: "mismo",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Shepherds_pie_-_The_Kew_Greenhouse_Cafe_2025-05-14.jpg"
  },
  "calabacines-rellenos-carne": {
    archivo: "fotos-platos/calabacines-rellenos-carne.webp", tipo: "mismo",
    autor: "E4024", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Sandal_sefasi.jpg"
  },
  "empanada-atun": {
    archivo: "fotos-platos/empanada-atun.webp", tipo: "parecida",
    autor: "Tamorlan", licencia: "CC BY 3.0", urlLicencia: "https://creativecommons.org/licenses/by/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Empanada_gallega-Chorizo.jpg"
  },
  "quiche-espinacas-queso": {
    archivo: "fotos-platos/quiche-espinacas-queso.webp", tipo: "mismo",
    autor: "Karen and Brad Emerson", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spinach_quiche_(4333163002).jpg"
  },
  "cuscus-verduras-garbanzos": {
    archivo: "fotos-platos/cuscus-verduras-garbanzos.webp", tipo: "mismo",
    autor: "Rainer Zenz", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0/",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Couscous-1.jpg"
  },
  "patatas-riojana": {
    archivo: "fotos-platos/patatas-riojana.webp", tipo: "mismo",
    autor: "Lorena Suárez", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Patatas_a_la_riojana.jpg"
  },
  "menestra-huevo": {
    archivo: "fotos-platos/menestra-huevo.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Menestra_de_verduras_hervidas.jpg"
  },
  "tortilla-patatas": {
    archivo: "fotos-platos/tortilla-patatas.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tortilla_espa%C3%B1ola_con_patatas_y_cebolla.jpg"
  },
  "tortilla-francesa-ensalada": {
    archivo: "fotos-platos/tortilla-francesa-ensalada.webp", tipo: "parecida", titulo: "Omelette and Salad",
    autor: "blmurch", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/82439748@N00/369439042"
  },
  "revuelto-champinones": {
    archivo: "fotos-platos/revuelto-champinones.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Revuelto_de_setas_y_gambas,_gastronom%C3%ADa_de_Espa%C3%B1a.jpg"
  },
  "crema-calabacin": {
    archivo: "fotos-platos/crema-calabacin.webp", tipo: "mismo",
    autor: "Sb2s3", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Zucchini_soup.JPG"
  },
  "crema-zanahoria": {
    archivo: "fotos-platos/crema-zanahoria.webp", tipo: "mismo",
    autor: "Lablascovegmenu from London", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Crema_de_zanahoria,_patata_y_calabac%C3%ADn_-_Carrot,_potato_and_zucchini_soup_(5137418042).jpg"
  },
  "sopa-fideos-pollo": {
    archivo: "fotos-platos/sopa-fideos-pollo.webp", tipo: "mismo",
    autor: "Hoyabird8 at English Wikipedia", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chicken_Noodle_Soup.jpg"
  },
  "judias-verdes-jamon": {
    archivo: "fotos-platos/judias-verdes-jamon.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Jud%C3%ADas_verdes_cocidas_salteadas_con_jam%C3%B3n_serrano.jpg"
  },
  "ensalada-mixta": {
    archivo: "fotos-platos/ensalada-mixta.webp", tipo: "mismo",
    autor: "Venta Aurelio", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Ensalada-mixta-lechuga-huevo-tomates-cebolla-maiz-remolacha-restaurante-chipiona.JPG"
  },
  "pechuga-plancha-calabacin": {
    archivo: "fotos-platos/pechuga-plancha-calabacin.webp", tipo: "mismo",
    autor: "Infrogmation of New Orleans", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pesto_Chicken_and_Grilled_Zucchini.jpg"
  },
  "merluza-rebozada": {
    archivo: "fotos-platos/merluza-rebozada.webp", tipo: "parecida",
    autor: "Acabashi", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fish_chips_and_salad_seasoned_Enjoy_Cafe_Tottenham_High_Road_Haringey_London_England_03_darker.jpg"
  },
  "bacalao-tomate": {
    archivo: "fotos-platos/bacalao-tomate.webp", tipo: "mismo",
    autor: "Jorge Díaz from Madrid, Spain", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Bacalao_a_la_riojana.jpg"
  },
  "pizza-casera": {
    archivo: "fotos-platos/pizza-casera.webp", tipo: "mismo",
    autor: "Gerda Arendt", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pizza_prosciutto_e_funghi,_Edingen.jpg"
  },
  "fajitas-pollo": {
    archivo: "fotos-platos/fajitas-pollo.webp", tipo: "mismo",
    autor: "Miansari66", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fajitas_Wraps.JPG"
  },
  "hamburguesa-casera": {
    archivo: "fotos-platos/hamburguesa-casera.webp", tipo: "mismo",
    autor: "Horacio Cambeiro", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Homemade_Argentine_hamburger_with_fried_potatoes.jpg"
  },
  "puerros-patatas": {
    archivo: "fotos-platos/puerros-patatas.webp", tipo: "mismo",
    autor: "Valdavia", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Cuisine_of_the_Basque_Country-Porrusalda_001.JPG"
  },
  "tortilla-calabacin-cebolla": {
    archivo: "fotos-platos/tortilla-calabacin-cebolla.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tortilla_de_calabac%C3%ADn.jpg"
  },
  "tortilla-espinacas-cabra": {
    archivo: "fotos-platos/tortilla-espinacas-cabra.webp", tipo: "parecida",
    autor: "Ewan Munro from London, UK", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Artillery_Arms,_St_Lukes,_London_(3599600661).jpg"
  },
  "frittata-verduras-feta": {
    archivo: "fotos-platos/frittata-verduras-feta.webp", tipo: "mismo",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Frittata_-_Bam%27s_Kitchen_2024-04-02.jpg"
  },
  "huevos-rotos-jamon": {
    archivo: "fotos-platos/huevos-rotos-jamon.webp", tipo: "mismo",
    autor: "Krista", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Huevos_rotos_-_skaredykat.jpg"
  },
  "crema-brocoli-queso": {
    archivo: "fotos-platos/crema-brocoli-queso.webp", tipo: "mismo",
    autor: "Alpha from Melbourne, Australia", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Cream_of_broccoli_soup.jpg"
  },
  "crema-tomate-asado": {
    archivo: "fotos-platos/crema-tomate-asado.webp", tipo: "mismo",
    autor: "E4024", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tomato_soup_in_Turkey.jpg"
  },
  "sopa-minestrone": {
    archivo: "fotos-platos/sopa-minestrone.webp", tipo: "mismo",
    autor: "Katrin Morenz from Aachen, Deutschland", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Minestrone_soup.jpg"
  },
  "sopa-ajo-huevo": {
    archivo: "fotos-platos/sopa-ajo-huevo.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Sopa_Castellana.jpg"
  },
  "gazpacho-casero": {
    archivo: "fotos-platos/gazpacho-casero.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Sopa_fr%C3%ADa_espa%C3%B1ola._Gazpacho_andaluz_con_su_guarnici%C3%B3n.jpg"
  },
  "salmorejo-huevo-jamon": {
    archivo: "fotos-platos/salmorejo-huevo-jamon.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Salmorejo.jpg"
  },
  "ensalada-cesar-pollo": {
    archivo: "fotos-platos/ensalada-cesar-pollo.webp", tipo: "mismo",
    autor: "pattyonflickr", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chicken_Caesar_Salad_at_French_Market_Restaurant.jpg"
  },
  "ensalada-garbanzos-feta": {
    archivo: "fotos-platos/ensalada-garbanzos-feta.webp", tipo: "mismo",
    autor: "FitTasteTic", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Colorful_healthy_Chickpea_Salad_-_49859083608.jpg"
  },
  "ensaladilla-rusa": {
    archivo: "fotos-platos/ensaladilla-rusa.webp", tipo: "mismo",
    autor: "Metukkalihis", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Ensaladilla_rusa_tapas.jpg"
  },
  "tacos-merluza-yogur": {
    archivo: "fotos-platos/tacos-merluza-yogur.webp", tipo: "mismo",
    autor: "Jon Sullivan", licencia: "Public domain", urlLicencia: "",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fish_tacos_food_cabbage_tortillas.jpg"
  },
  "hamburguesa-salmon": {
    archivo: "fotos-platos/hamburguesa-salmon.webp", tipo: "parecida",
    autor: "Buck", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Bulkie_roll_spicy_salmon_burger.jpg"
  },
  "gambas-ajillo-pan": {
    archivo: "fotos-platos/gambas-ajillo-pan.webp", tipo: "mismo",
    autor: "Javier Lastras from España/Spain", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Gambas_al_ajillo.jpg"
  },
  "almejas-marinera": {
    archivo: "fotos-platos/almejas-marinera.webp", tipo: "mismo",
    autor: "Tamorlan", licencia: "CC BY 3.0", urlLicencia: "https://creativecommons.org/licenses/by/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Almejas_a_la_marinera-2009.jpg"
  },
  "calamares-romana": {
    archivo: "fotos-platos/calamares-romana.webp", tipo: "mismo", titulo: "Fried Calamari at Kapp's Pizza Bar & Grill",
    autor: "pointnshoot", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/18244673@N00/464819704"
  },
  "croquetas-bacalao": {
    archivo: "fotos-platos/croquetas-bacalao.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Croquetas_de_bacalao,_patata_cocida,_huevo,_ajo_y_perejil_(Espa%C3%B1a).jpg"
  },
  "croquetas-jamon": {
    archivo: "fotos-platos/croquetas-jamon.webp", tipo: "mismo",
    autor: "deramaenrama", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Croquetas_caseras_de_jam%C3%B3n_en_Salamanca.jpg"
  },
  "pizza-atun-cebolla": {
    archivo: "fotos-platos/pizza-atun-cebolla.webp", tipo: "mismo",
    autor: "JIP", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pizza_Tonno_Cipolla.jpg"
  },
  "pizza-verduras-cabra": {
    archivo: "fotos-platos/pizza-verduras-cabra.webp", tipo: "parecida",
    autor: "Food Recipes", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Vegetarian_pizza.jpg"
  },
  "quesadillas-pollo": {
    archivo: "fotos-platos/quesadillas-pollo.webp", tipo: "mismo",
    autor: "Daderot", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chicken_quesadilla_-_Massachusetts.jpg"
  },
  "hamburguesa-pollo": {
    archivo: "fotos-platos/hamburguesa-pollo.webp", tipo: "parecida", titulo: "Grilled chicken burger topped with melted cheese, barbecue sauce, and sliced red onion, se",
    autor: "Swetha B Chandran", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/",
    urlPagina: "https://wordpress.org/photos/photo/1156ac4e93/"
  },
  "hamburguesas-lentejas": {
    archivo: "fotos-platos/hamburguesas-lentejas.webp", tipo: "parecida",
    autor: "Jennifer from Vancouver, Canada", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Lentil_Burger_at_Splitz_Grill_in_Vancouver_(4239047183).jpg"
  },
  "tacos-ternera": {
    archivo: "fotos-platos/tacos-ternera.webp", tipo: "mismo",
    autor: "jeffreyw", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Mmm..._Tacos.jpg"
  },
  "san-jacobos-caseros": {
    archivo: "fotos-platos/san-jacobos-caseros.webp", tipo: "parecida",
    autor: "bjacobdawson", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Cordon_Bleu_Mit_Kroketten.jpg"
  },
  "pinchos-pollo-yogur": {
    archivo: "fotos-platos/pinchos-pollo-yogur.webp", tipo: "mismo",
    autor: "Dalia fathallah", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:A_dish_of_Shish_taouk.jpg"
  },
  "berenjenas-parmesana": {
    archivo: "fotos-platos/berenjenas-parmesana.webp", tipo: "mismo",
    autor: "Francesc Fort", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Parmigiana_de_melanzale_-_Italiamos.jpg"
  },
  "champinones-rellenos-jamon": {
    archivo: "fotos-platos/champinones-rellenos-jamon.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Champi%C3%B1ones_rellenos.jpg"
  },
  "patatas-asadas-rellenas": {
    archivo: "fotos-platos/patatas-asadas-rellenas.webp", tipo: "mismo",
    autor: "Missvain", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Dinner_at_home_-_October_2023_-_Sarah_Stierch_02.jpg"
  },
  "falafel-horno": {
    archivo: "fotos-platos/falafel-horno.webp", tipo: "parecida",
    autor: "Bahnfrend", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:4pcs_Falafel,_Petra_Restaurant,_2026_(01).jpg"
  },
  "coliflor-gratinada": {
    archivo: "fotos-platos/coliflor-gratinada.webp", tipo: "mismo",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Roasted_truffle_cauliflower_cheese_(v)_-_Post_House_Cafe,_Brighton_2024-01-28.jpg"
  },
  "esparragos-huevo-escalfado": {
    archivo: "fotos-platos/esparragos-huevo-escalfado.webp", tipo: "mismo",
    autor: "Arnold Gatilao from Oakland, CA, USA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Grilled_asparagus,_prosciutto,_63-degree_egg_and_torn_croutons_(1).jpg"
  },
  "pimientos-rellenos-quinoa": {
    archivo: "fotos-platos/pimientos-rellenos-quinoa.webp", tipo: "mismo",
    autor: "Joey Doll", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Stuffed_peppers_(29307770978).jpg"
  },
  "tostas-salmon-queso": {
    archivo: "fotos-platos/tostas-salmon-queso.webp", tipo: "parecida",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:SMOKED_SALMON_TOAST_-_17_GRAMS_2025-09-20.jpg"
  },
  "sandwich-atun-caliente": {
    archivo: "fotos-platos/sandwich-atun-caliente.webp", tipo: "parecida",
    autor: "kweez mcG from London, UK", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tuna_melt_sandwich_with_fries.jpg"
  },
  "tostada-tomate": {
    archivo: "fotos-platos/tostada-tomate.webp", tipo: "mismo", titulo: "| pan con tomate |",
    autor: "arquera", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/34145688@N00/1393806364"
  },
  "gachas-avena-platano": {
    archivo: "fotos-platos/gachas-avena-platano.webp", tipo: "mismo",
    autor: "Shisma", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Banana_oatmeal_2.jpg"
  },
  "tostada-aguacate-huevo": {
    archivo: "fotos-platos/tostada-aguacate-huevo.webp", tipo: "parecida",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:NOT_avocado_on_toast_with_fried_egg_-_Black_Mocha_2025-08-12.jpg"
  },
  "tortitas-avena": {
    archivo: "fotos-platos/tortitas-avena.webp", tipo: "mismo",
    autor: "Brandon Martin-Anderson", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Banana_on_pancake.jpg"
  },
  "huevos-revueltos-tostadas": {
    archivo: "fotos-platos/huevos-revueltos-tostadas.webp", tipo: "parecida",
    autor: "No machine-readable author provided. NorwegianMarcus assumed (based on copyright claims).", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0/",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Egger%C3%B8re.jpg"
  },
  "batido-verde-kiwi": {
    archivo: "fotos-platos/batido-verde-kiwi.webp", tipo: "mismo",
    autor: "rawpixel.com", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Kiwi_Smoothie.jpg"
  },
  "tortitas-yogur": {
    archivo: "fotos-platos/tortitas-yogur.webp", tipo: "mismo",
    autor: "Diana Jurca", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pancakes_with_strawberries.jpg"
  },
  "granola-casera": {
    archivo: "fotos-platos/granola-casera.webp", tipo: "mismo",
    autor: "Karen and Brad Emerson", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Homemade_granola_(12272245254).jpg"
  },
  "mollete-huevo-bacon": {
    archivo: "fotos-platos/mollete-huevo-bacon.webp", tipo: "mismo",
    autor: "jeffreyw", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Bacon,_egg,_and_cheese_on_bread.jpg"
  },
  "plumcake-platano-avena": {
    archivo: "fotos-platos/plumcake-platano-avena.webp", tipo: "mismo",
    autor: "Shisma", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Banana_bread_slices.jpg"
  },
  "bocadillo-tortilla": {
    archivo: "fotos-platos/bocadillo-tortilla.webp", tipo: "mismo",
    autor: "Francesc Fort", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Entrepanet_de_truita_de_cre%C3%AFlla.jpg"
  },
  "batido-fresa": {
    archivo: "fotos-platos/batido-fresa.webp", tipo: "mismo",
    autor: "Mx. Granger", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Innocent_Smoothie.jpg"
  },
  "manzana-asada": {
    archivo: "fotos-platos/manzana-asada.webp", tipo: "mismo",
    autor: "Marco Antonio Correa Flores", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Manzana_asada_01.jpg"
  },
  "yogur-griego-nueces": {
    archivo: "fotos-platos/yogur-griego-nueces.webp", tipo: "mismo",
    autor: "cyclonebill", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Flickr_-_cyclonebill_-_Gr%C3%A6sk_yoghurt_med_honning_og_valn%C3%B8dder.jpg"
  },
  "torrijas": {
    archivo: "fotos-platos/torrijas.webp", tipo: "mismo",
    autor: "Javier Lastras from España/Spain", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Torrija_con_az%C3%BAcar.jpg"
  },
  "mousse-chocolate-yogur": {
    archivo: "fotos-platos/mousse-chocolate-yogur.webp", tipo: "parecida",
    autor: "Lu from Seattle, USA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Chocolate_coffee_mousse.jpg"
  },
  "galletas-avena-platano": {
    archivo: "fotos-platos/galletas-avena-platano.webp", tipo: "parecida",
    autor: "Keith McDuffee", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Banana_oatmeal_chocolate_chip_cookies.jpg"
  },
  "compota-pera-manzana": {
    archivo: "fotos-platos/compota-pera-manzana.webp", tipo: "mismo",
    autor: "Veganbaking.net from USA", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Apple_sauce_(6315193022).jpg"
  },
  "brownie-chocolate": {
    archivo: "fotos-platos/brownie-chocolate.webp", tipo: "mismo",
    autor: "Jade Wulfraat jadew", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fresh_Baked_Brownies_(Unsplash).jpg"
  },
  "helado-yogur-fresa": {
    archivo: "fotos-platos/helado-yogur-fresa.webp", tipo: "mismo",
    autor: "thebittenword.com", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Strawberry_Frozen_Yogurt_(2552806737).jpg"
  },
  "sandwich-mixto": {
    archivo: "fotos-platos/sandwich-mixto.webp", tipo: "mismo",
    autor: "Bahnfrend", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Ham_and_Cheese_Toastie,_Epoch_Cafe,_2026_(01).jpg"
  },
  "guacamole-totopos": {
    archivo: "fotos-platos/guacamole-totopos.webp", tipo: "mismo",
    autor: "Willis Lam", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Gordo%27s_Tortilla_Chips_and_Guacamole_(33572854746).jpg"
  },
  "arroz-con-leche": {
    archivo: "fotos-platos/arroz-con-leche.webp", tipo: "mismo",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz_con_leche,_postre.jpg"
  },
  "natillas-caseras": {
    archivo: "fotos-platos/natillas-caseras.webp", tipo: "mismo",
    autor: "Ixfd64", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Bowl_of_natillas_at_Madrid.jpg"
  },
  "arroz-integral-verduras": { archivo: "fotos-platos/arroz-integral-verduras.webp", tipo: "IA" },
  "espaguetis-bolonesa-lentejas": { archivo: "fotos-platos/espaguetis-bolonesa-lentejas.webp", tipo: "IA" },
  "chili-carne": { archivo: "fotos-platos/chili-carne.webp", tipo: "IA" },
  "garbanzos-curry-coco": { archivo: "fotos-platos/garbanzos-curry-coco.webp", tipo: "IA" },
  "lentejas-calabaza-curry": { archivo: "fotos-platos/lentejas-calabaza-curry.webp", tipo: "IA" },
  "pollo-salsa-champinones": { archivo: "fotos-platos/pollo-salsa-champinones.webp", tipo: "IA" },
  "milanesa-pollo-horno": { archivo: "fotos-platos/milanesa-pollo-horno.webp", tipo: "IA" },
  "solomillo-mostaza": { archivo: "fotos-platos/solomillo-mostaza.webp", tipo: "IA" },
  "solomillo-manzana": { archivo: "fotos-platos/solomillo-manzana.webp", tipo: "IA" },
  "albondigas-pollo-verduras": { archivo: "fotos-platos/albondigas-pollo-verduras.webp", tipo: "IA" },
  "ensalada-aguacate-pavo": { archivo: "fotos-platos/ensalada-aguacate-pavo.webp", tipo: "IA" },
  "merluza-papillote": { archivo: "fotos-platos/merluza-papillote.webp", tipo: "IA" },
  "mejillones-vinagreta": { archivo: "fotos-platos/mejillones-vinagreta.webp", tipo: "IA" },
  "sopa-pescado-fideos": { archivo: "fotos-platos/sopa-pescado-fideos.webp", tipo: "IA" },
  "merluza-ajo-gambas": { archivo: "fotos-platos/merluza-ajo-gambas.webp", tipo: "IA" },
  "pitas-pollo-especias": { archivo: "fotos-platos/pitas-pollo-especias.webp", tipo: "IA" },
  "tofu-curry-verduras": { archivo: "fotos-platos/tofu-curry-verduras.webp", tipo: "IA" },
  "calabacines-rellenos-requeson": { archivo: "fotos-platos/calabacines-rellenos-requeson.webp", tipo: "IA" },
  "crepes-espinacas-queso": { archivo: "fotos-platos/crepes-espinacas-queso.webp", tipo: "IA" },
  "tostada-requeson-fresas": { archivo: "fotos-platos/tostada-requeson-fresas.webp", tipo: "IA" },
  "crepes-fruta": { archivo: "fotos-platos/crepes-fruta.webp", tipo: "IA" },
  "hummus-crudites": { archivo: "fotos-platos/hummus-crudites.webp", tipo: "IA" },
  "bizcocho-yogur": { archivo: "fotos-platos/bizcocho-yogur.webp", tipo: "IA" },
  "arroz-marisco": { archivo: "fotos-platos/arroz-marisco.webp", tipo: "IA" },
  "arroz-cubana": { archivo: "fotos-platos/arroz-cubana.webp", tipo: "IA" },
  "merluza-salsa-verde": { archivo: "fotos-platos/merluza-salsa-verde.webp", tipo: "IA" },
  "crema-calabaza-garbanzos": { archivo: "fotos-platos/crema-calabaza-garbanzos.webp", tipo: "IA" },
  "canelones-espinacas-requeson": { archivo: "fotos-platos/canelones-espinacas-requeson.webp", tipo: "IA" },
  "espaguetis-gambas-ajillo": { archivo: "fotos-platos/espaguetis-gambas-ajillo.webp", tipo: "IA" },
  "pasta-salmon-espinacas": { archivo: "fotos-platos/pasta-salmon-espinacas.webp", tipo: "IA" },
  "pasta-pollo-champinones": { archivo: "fotos-platos/pasta-pollo-champinones.webp", tipo: "IA" },
  "pasta-pesto-judias": { archivo: "fotos-platos/pasta-pesto-judias.webp", tipo: "IA" },
  "arroz-calabaza-garbanzos": { archivo: "fotos-platos/arroz-calabaza-garbanzos.webp", tipo: "IA" },
  "lentejas-arroz-cebolla": { archivo: "fotos-platos/lentejas-arroz-cebolla.webp", tipo: "IA" },
  "ensalada-garbanzos-atun": { archivo: "fotos-platos/ensalada-garbanzos-atun.webp", tipo: "IA" },
  "pechuga-rellena-jamon-queso": { archivo: "fotos-platos/pechuga-rellena-jamon-queso.webp", tipo: "IA" },
  "merluza-horno-patatas": { archivo: "fotos-platos/merluza-horno-patatas.webp", tipo: "IA" },
  "bacalao-encebollado": { archivo: "fotos-platos/bacalao-encebollado.webp", tipo: "IA" },
  "ensalada-queso-fresco": { archivo: "fotos-platos/ensalada-queso-fresco.webp", tipo: "IA" },
  "champinones-ajillo-huevo": { archivo: "fotos-platos/champinones-ajillo-huevo.webp", tipo: "IA" },
  "tofu-salteado-verduras": { archivo: "fotos-platos/tofu-salteado-verduras.webp", tipo: "IA" },
  "revuelto-esparragos": { archivo: "fotos-platos/revuelto-esparragos.webp", tipo: "IA" },
  "ensalada-salmon-ahumado": { archivo: "fotos-platos/ensalada-salmon-ahumado.webp", tipo: "IA" },
  "quesadillas-champinon-espinaca": { archivo: "fotos-platos/quesadillas-champinon-espinaca.webp", tipo: "IA" },
  "pavo-limon-esparragos": { archivo: "fotos-platos/pavo-limon-esparragos.webp", tipo: "IA" },
  "bizcocho-zanahoria": { archivo: "fotos-platos/bizcocho-zanahoria.webp", tipo: "IA" },
  "lentejas-verduras": {
    archivo: "fotos-platos/lentejas-verduras.webp", tipo: "parecida",
    autor: "Whoisjohngalt", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Bowl_of_lentil_soup_with_green_and_red_lentils.jpg"
  },
  "garbanzos-espinacas": {
    archivo: "fotos-platos/garbanzos-espinacas.webp", tipo: "mismo", titulo: "Espinacas con garbanzos",
    autor: "Derek Peterson", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/9557380@N03/6917887603"
  },
  "cocido-sencillo": {
    archivo: "fotos-platos/cocido-sencillo.webp", tipo: "parecida", titulo: "Codido Madrileño para Tres del Restaurante Albahaca",
    autor: "jlastras", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/22662305@N04/3077335463"
  },
  "garbanzos-calamar": {
    archivo: "fotos-platos/garbanzos-calamar.webp", tipo: "mismo",
    autor: "Xemenendura", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Garbanzos_con_chocos.jpg"
  },
  "dorada-horno-limon": {
    archivo: "fotos-platos/dorada-horno-limon.webp", tipo: "mismo",
    autor: "DinaBenedettoFerrandina", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Orata_al_Forno_con_Patate.jpg"
  },
  "emperador-ajo-perejil": {
    archivo: "fotos-platos/emperador-ajo-perejil.webp", tipo: "parecida",
    autor: "Bernt Rostad from Oslo, Norway", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Swordfish_(3903214877).jpg"
  },
  "guiso-patatas-calamares": {
    archivo: "fotos-platos/guiso-patatas-calamares.webp", tipo: "parecida",
    autor: "Xemenendura", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Papas_con_chocos.jpg"
  },
  "piquillos-rellenos-merluza": {
    archivo: "fotos-platos/piquillos-rellenos-merluza.webp", tipo: "mismo",
    autor: "Juan Mejuto", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Pimientos_del_piquillo_rellenos_en_cazuela.jpg"
  },
  "salmon-plancha-brocoli": {
    archivo: "fotos-platos/salmon-plancha-brocoli.webp", tipo: "mismo",
    autor: "Famartin", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:2022-01-29_20_53_20_Blackened_Cajun_Salmon_(6_oz._blackened_and_grilled_salmon_fillet_with_garlic_mashed_potatoes_and_steamed_broccoli)_at_the_Applebee%27s_in_Fair_Lakes,_Fairfax_County,_Virginia.jpg"
  },
  "calamares-plancha": {
    archivo: "fotos-platos/calamares-plancha.webp", tipo: "parecida",
    autor: "Xemenendura", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Calamares_a_la_plancha.jpg"
  },
  "shakshuka-garbanzos": {
    archivo: "fotos-platos/shakshuka-garbanzos.webp", tipo: "parecida",
    autor: "Calliopejen1", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Shakshuka_by_Calliopejen1.jpg"
  },
  "salmon-teriyaki": {
    archivo: "fotos-platos/salmon-teriyaki.webp", tipo: "mismo",
    autor: "Arnold Gatilao from Oakland, CA, USA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:B-Dama%27s_Salmon_Teriyaki_Bowl._a.k.a._The_anti-sisig._-)_(14954283259).jpg"
  },
  "brochetas-salmon-calabacin": {
    archivo: "fotos-platos/brochetas-salmon-calabacin.webp", tipo: "mismo", titulo: "Salmon-Zucchini-Skewers",
    autor: "Scarygami", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/9294749@N03/5817640137"
  },
  "wrap-hummus-verduras": {
    archivo: "fotos-platos/wrap-hummus-verduras.webp", tipo: "parecida",
    autor: "Jennifer from Vancouver, Canada", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Vegetable_and_Basil-Garlic_Hummus_Wrap_(4800115998).jpg"
  },
  "yogur-fruta-avena": {
    archivo: "fotos-platos/yogur-fruta-avena.webp", tipo: "parecida", titulo: "Berries berry blackberries",
    autor: "homegets.com", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/141436406@N04/47134268492"
  },
  "tostada-queso-mermelada": {
    archivo: "fotos-platos/tostada-queso-mermelada.webp", tipo: "mismo", titulo: "| rebanada de domingo |",
    autor: "arquera", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/34145688@N00/245617970"
  },
  "avena-fria-kiwi": {
    archivo: "fotos-platos/avena-fria-kiwi.webp", tipo: "parecida",
    autor: "Kolforn (Wikimedia)", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:-2019-02-07_Overnight_Oats,_Cromer.JPG"
  },
  "tostada-cacahuete-platano": {
    archivo: "fotos-platos/tostada-cacahuete-platano.webp", tipo: "parecida",
    autor: "Tony Webster", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Avocado_Toast_and_Peanut_Butter_Toast_with_Strawberries_and_Bananas.jpg"
  },
  "sandwich-pavo-queso": {
    archivo: "fotos-platos/sandwich-pavo-queso.webp", tipo: "parecida", titulo: "Mesquite Turkey Sandwich - 1",
    autor: "The Marmot", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/38142119@N00/15046644535"
  },
  "wrap-desayuno-huevo-aguacate": {
    archivo: "fotos-platos/wrap-desayuno-huevo-aguacate.webp", tipo: "parecida", titulo: "The Feve Brunch - Breakfast Burrito",
    autor: "Edsel L", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/27119975@N00/3497736224"
  },
  "manzana-crema-cacahuete": {
    archivo: "fotos-platos/manzana-crema-cacahuete.webp", tipo: "parecida", titulo: "despite warning, eat peanut containing peanut butter (with honey crisp apple slices)",
    autor: "Crystl", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/10953991@N00/252041504"
  },
  "pollo-curry": {
    archivo: "fotos-platos/pollo-curry.webp", tipo: "parecida",
    autor: "Katrin Gilger", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Asian_Chicken_Curry_(4652719000).jpg"
  },
  "quinoa-garbanzos": {
    archivo: "fotos-platos/quinoa-garbanzos.webp", tipo: "parecida", titulo: "Quinoa with chick peas, chard and currants",
    autor: "Gudlyf", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/80093862@N00/3773566100"
  },
  "huevos-plato-guisantes": {
    archivo: "fotos-platos/huevos-plato-guisantes.webp", tipo: "parecida",
    autor: "Gini10", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Huevos_flamenquina_o_huevo_al_plato.jpg"
  },
  "ensalada-quinoa-gambas": {
    archivo: "fotos-platos/ensalada-quinoa-gambas.webp", tipo: "parecida", titulo: "Pesto quinoa with corn and baby spinach",
    autor: "Gudlyf", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/80093862@N00/4495099430"
  },
  "alcachofas-jamon": {
    archivo: "fotos-platos/alcachofas-jamon.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Alcachofas_cocidas_y_salteadas_con_jam%C3%B3n_curado.jpg"
  },
  "muffins-huevo-verduras": {
    archivo: "fotos-platos/muffins-huevo-verduras.webp", tipo: "parecida", titulo: "#frittata #muffins #breakfast #homecooking my brother hooking it up again",
    autor: "danielle_blue", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/82705783@N00/26021128876"
  },
  "tzatziki-crudites": {
    archivo: "fotos-platos/tzatziki-crudites.webp", tipo: "parecida",
    autor: "Nikodem Nijaki", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tzatziki_IMGP1480.jpg"
  },
  "estofado-cerdo-verduras": {
    archivo: "fotos-platos/estofado-cerdo-verduras.webp", tipo: "parecida", titulo: "Mmm... Irish stew",
    autor: "jeffreyw", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/7927684@N03/13393166514"
  },
  "cerdo-tomate-pimientos": {
    archivo: "fotos-platos/cerdo-tomate-pimientos.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Magro_de_cerdo_con_tomate.jpg"
  },
  "costillas-patatas-guisadas": {
    archivo: "fotos-platos/costillas-patatas-guisadas.webp", tipo: "mismo",
    autor: "Xemenendura", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Patatas_con_costilla.jpg"
  },
  "alubias-chorizo-verduras": {
    archivo: "fotos-platos/alubias-chorizo-verduras.webp", tipo: "mismo",
    autor: "Valdavia", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Cocina_Palentina_Alubias_de_Salda%C3%B1a_con_Chorizo_001.jpg"
  },
  "brochetas-solomillo-verduras": {
    archivo: "fotos-platos/brochetas-solomillo-verduras.webp", tipo: "parecida",
    autor: "PattayaPatrol", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:DFC_2246_Colorful_grilled_kabobs_juicy_chunks_of_pork_bell_peppers_onions_cherry_tomatoes_and_pineapple_roasting_on_skewers.jpg"
  },
  "pitas-lomo-yogur": {
    archivo: "fotos-platos/pitas-lomo-yogur.webp", tipo: "parecida",
    autor: "Kolforn (Wikimedia)", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:06-07-2017_Belly_pork_kebab_with_pita_bread,_Albufeira.JPG"
  },
  "ternera-encebollada": {
    archivo: "fotos-platos/ternera-encebollada.webp", tipo: "parecida",
    autor: "Luisatorres9604", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Carne_encebollada.jpg"
  },
  "salteado-ternera-brocoli": {
    archivo: "fotos-platos/salteado-ternera-brocoli.webp", tipo: "mismo",
    autor: "jeffreyw", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Broccoli_beef_(5457397534).jpg"
  },
  "ragu-ternera-pasta": {
    archivo: "fotos-platos/ragu-ternera-pasta.webp", tipo: "parecida",
    autor: "Chingon", licencia: "Public domain", urlLicencia: "",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spaghetti_Bolognese.jpg"
  },
  "ternera-guisada-champinones": {
    archivo: "fotos-platos/ternera-guisada-champinones.webp", tipo: "parecida",
    autor: "Prayitno / Thank you for (12 millions +) view from Los Angeles, USA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Goulash_~_Savory_beef_stew_with_mushrooms_and_carrots_(44301070064).jpg"
  },
  "albondigas-caldosas-patata": {
    archivo: "fotos-platos/albondigas-caldosas-patata.webp", tipo: "parecida",
    autor: "Silar", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:02023_0181_meatballs_and_potatoes_with_peas_and_carrots_stew.jpg"
  },
  "berenjenas-rellenas-ternera": {
    archivo: "fotos-platos/berenjenas-rellenas-ternera.webp", tipo: "parecida",
    autor: "Irada", licencia: "CC BY 3.0", urlLicencia: "https://creativecommons.org/licenses/by/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Azerbaijan_dolma_ubergine_pepper.jpg"
  },
  "tacos-filete-ternera": {
    archivo: "fotos-platos/tacos-filete-ternera.webp", tipo: "parecida",
    autor: "Akuma893", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Tacos_de_chorizo_con_bistec_y_salsa_verde.jpg"
  },
  "sopa-lentejas-limon": {
    archivo: "fotos-platos/sopa-lentejas-limon.webp", tipo: "mismo",
    autor: "E4024", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Filtered_lentil_soup.jpg"
  },
  "potaje-alubias-calabaza": {
    archivo: "fotos-platos/potaje-alubias-calabaza.webp", tipo: "parecida",
    autor: "Arnold Gatilao from Fremont, CA, USA", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Garbure_(1).jpg"
  },
  "arroz-caldoso-pollo": {
    archivo: "fotos-platos/arroz-caldoso-pollo.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz_caldoso_con_costilla_de_cerdo,_pollo,_alcachofas_y_borrachitos_(habas_tiernas_con_piel).jpg"
  },
  "crema-calabacin-puerro-queso": {
    archivo: "fotos-platos/crema-calabacin-puerro-queso.webp", tipo: "parecida",
    autor: "Lablascovegmenu from London", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Courgette_cream_(vegan)_-_Crema_vegana_de_calabac%C3%ADn_(5571107308).jpg"
  },
  "olla-garbanzos-calabaza": {
    archivo: "fotos-platos/olla-garbanzos-calabaza.webp", tipo: "parecida", titulo: "SoupToSimmer",
    autor: "YoAmes", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/24013072@N05/6670598575"
  },
  "huevos-patata-microondas": {
    archivo: "fotos-platos/huevos-patata-microondas.webp", tipo: "parecida",
    autor: "Hoyabird8 at English Wikipedia", licencia: "CC BY-SA 3.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/3.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Scrambled_Eggs.jpg"
  },
  "arroz-champinones-puerro": {
    archivo: "fotos-platos/arroz-champinones-puerro.webp", tipo: "parecida", titulo: "Mushroom Risotto",
    autor: "davegammon.media", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/35897104@N08/6386799545"
  },
  "croquetas-pollo-sobrante": {
    archivo: "fotos-platos/croquetas-pollo-sobrante.webp", tipo: "parecida",
    autor: "Jonathan Pincas from Leon, Spain", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Croquetas_Caseras_(7068664101).jpg"
  },
  "ropa-vieja-garbanzos": {
    archivo: "fotos-platos/ropa-vieja-garbanzos.webp", tipo: "mismo", titulo: "ropa vieja",
    autor: "stu_spivack", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/35034346243@N01/2483999232"
  },
  "arroz-salteado-sobras": {
    archivo: "fotos-platos/arroz-salteado-sobras.webp", tipo: "parecida", titulo: "Supper 09-11",
    autor: "gkdavie", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/16034871@N05/4980260401"
  },
  "sopa-tomate-pan-duro": {
    archivo: "fotos-platos/sopa-tomate-pan-duro.webp", tipo: "mismo", titulo: "Pappa al pomodoro",
    autor: "Mike65444", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/27684119@N03/8695992495"
  },
  "ensalada-pollo-asado-sobrante": {
    archivo: "fotos-platos/ensalada-pollo-asado-sobrante.webp", tipo: "parecida", titulo: "Black Bean & Roasted Corn Salsa Salad (1)",
    autor: "TheHungryDudes", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/47854142@N04/5183806698"
  },
  "frittata-verduras-nevera": {
    archivo: "fotos-platos/frittata-verduras-nevera.webp", tipo: "mismo", titulo: "Zucchini, leek and cheddar frittata",
    autor: "Burger Baroness", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/66787975@N00/3604346525"
  },
  "migas-pan-huevo": {
    archivo: "fotos-platos/migas-pan-huevo.webp", tipo: "parecida",
    autor: "Tnarik Innael", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Plato_de_migas_con_huevo.jpg"
  },
  "tostada-jamon-tomate": {
    archivo: "fotos-platos/tostada-jamon-tomate.webp", tipo: "mismo",
    autor: "Jose Antonio Galiano", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Jam%C3%B3n_con_tomate_(3220179364).jpg"
  },
  "tostada-champinones-queso-untar": {
    archivo: "fotos-platos/tostada-champinones-queso-untar.webp", tipo: "parecida",
    autor: "Andy Li", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Mushrooms_and_cheese_on_toast_-_Monty%27s_2026-02-19.jpg"
  },
  "garbanzos-crujientes-pimenton": {
    archivo: "fotos-platos/garbanzos-crujientes-pimenton.webp", tipo: "mismo",
    autor: "Physicistjedi", licencia: "Public domain", urlLicencia: "",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Leblebi.jpg"
  },
  "tortitas-calabacin-queso": {
    archivo: "fotos-platos/tortitas-calabacin-queso.webp", tipo: "mismo",
    autor: "Nicole Bratt from Seattle, WA, USA", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Zucchini_%26_feta_fritters_(7804257920).jpg"
  },
  "alubias-verduras": {
    archivo: "fotos-platos/alubias-verduras.webp", tipo: "parecida",
    autor: "E4024", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Kuru_fasulye,_Ispir_tipi.jpg"
  },
  "arroz-bacalao-coliflor": {
    archivo: "fotos-platos/arroz-bacalao-coliflor.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Arroz_caldoso_con_coliflor,_gastronom%C3%ADa_rural.jpg"
  },
  "alubias-costilla-repollo": {
    archivo: "fotos-platos/alubias-costilla-repollo.webp", tipo: "parecida",
    autor: "Ralff Nestor Nacor", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fabada_at_CEDM.jpg"
  },
  "bol-salmon-quinoa": {
    archivo: "fotos-platos/bol-salmon-quinoa.webp", tipo: "parecida", titulo: "Quinoa and Lentil Bowl - Seasonal Vegetables, Kale, Six Minute Egg, Avocado, Gremolata $15, smoked salmon +$8",
    autor: "loustejskal.com", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/63311602@N08/29628640177"
  },
  "coliflor-ajada": { archivo: "fotos-platos/coliflor-ajada.webp", tipo: "IA" },
  "lomo-cebolla-pochada": { archivo: "fotos-platos/lomo-cebolla-pochada.webp", tipo: "IA" },
  "cerdo-champinones-salsa": {
    archivo: "fotos-platos/cerdo-champinones-salsa.webp", tipo: "parecida",
    autor: "Lupus in Saxonia", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Geschnetzeltes_mit_buntem_Gem%C3%BCse_und_gemischten_Reis_-_Bild_001.jpg"
  },
  "macarrones-chorizo": { archivo: "fotos-platos/macarrones-chorizo.webp", tipo: "IA" },
  "cerdo-miel-soja-arroz": {
    archivo: "fotos-platos/cerdo-miel-soja-arroz.webp", tipo: "parecida", titulo: "Colorful stir-fry",
    autor: "WordRidden", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0/",
    urlPagina: "https://www.flickr.com/photos/97844767@N00/4510890024"
  },
  "sopa-ternera-fideos-verduras": {
    archivo: "fotos-platos/sopa-ternera-fideos-verduras.webp", tipo: "parecida",
    autor: "Apeach316", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Cart_noodle_soup_with_beef_jelly,_fish_dumplings,_pork_jelly_and_vegetables.jpg"
  },
  "jamoncitos-guisados-zanahoria": {
    archivo: "fotos-platos/jamoncitos-guisados-zanahoria.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Jamoncitos_de_pollo_guisados_al_lim%C3%B3n.jpg"
  },
  "cuscus-atun-pepino": {
    archivo: "fotos-platos/cuscus-atun-pepino.webp", tipo: "parecida",
    autor: "Karen and Brad Emerson", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Couscous_and_lentil_salad_(3658113458).jpg"
  },
  "garbanzos-espinacas-huevo-plancha": {
    archivo: "fotos-platos/garbanzos-espinacas-huevo-plancha.webp", tipo: "parecida",
    autor: "Miansari66", licencia: "CC0", urlLicencia: "https://creativecommons.org/publicdomain/zero/1.0/deed.en",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Nivik_(Chickpea_with_Spinach).JPG"
  },
  "quesadillas-alubias-tomate": {
    archivo: "fotos-platos/quesadillas-alubias-tomate.webp", tipo: "parecida",
    autor: "Cayobo", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Carnitas_and_Black_Bean_Quesadilla,_Key_West_Florida_2022.jpg"
  },
  "sopa-rapida-huevo-fideos": {
    archivo: "fotos-platos/sopa-rapida-huevo-fideos.webp", tipo: "parecida",
    autor: "Horacio Cambeiro", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Sopa_de_verduras_con_fideos_cabellos_de_%C3%A1ngel.jpg"
  },
  "tostas-caballa-piquillos": {
    archivo: "fotos-platos/tostas-caballa-piquillos.webp", tipo: "parecida",
    autor: "cyclonebill", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Flickr_-_cyclonebill_-_Rugbr%C3%B8d_med_r%C3%B8get_pebermakrel._agurk_og_r%C3%B8dl%C3%B8g.jpg"
  },
  "espaguetis-ajo-perejil-huevo": {
    archivo: "fotos-platos/espaguetis-ajo-perejil-huevo.webp", tipo: "parecida",
    autor: "Bairuilong", licencia: "CC BY-SA 4.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spaghetti_aglio_e_olio_KB.jpg"
  },
  "macarrones-atun-aceitunas": {
    archivo: "fotos-platos/macarrones-atun-aceitunas.webp", tipo: "parecida", titulo: "Pasta with Tuna",
    autor: "Katrin Gilger", licencia: "CC BY-SA 2.0", urlLicencia: "https://creativecommons.org/licenses/by-sa/2.0/",
    urlPagina: "https://www.flickr.com/photos/26242865@N04/4690353672"
  },
  "espaguetis-calabacin-limon": {
    archivo: "fotos-platos/espaguetis-calabacin-limon.webp", tipo: "parecida",
    autor: "naotakem", licencia: "CC BY 2.0", urlLicencia: "https://creativecommons.org/licenses/by/2.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Spaghetti_with_grilled_zucchini,_saut%C3%A9ed_kale,_garlic,_tomatoes,_and_herbs_%E3%82%B0%E3%83%AA%E3%83%AB%E3%81%97%E3%81%9F%E3%82%BA%E3%83%83%E3%82%AD%E3%83%BC%E3%83%8B%E3%81%A8%E3%82%B1%E3%83%BC%E3%83%AB%E3%80%81%E3%83%8B%E3%83%B3%E3%83%8B%E3%82%AF%E3%81%A8%E3%83%8F%E3%83%BC%E3%83%96%E3%81%AE%E3%82%B9%E3%83%91%E3%82%B2%E3%83%83%E3%83%86%E3%82%A3.jpg"
  },
  "fideos-cazuela-garbanzos": {
    archivo: "fotos-platos/fideos-cazuela-garbanzos.webp", tipo: "parecida",
    autor: "Juan Emilio Prades Bel", licencia: "CC BY 4.0", urlLicencia: "https://creativecommons.org/licenses/by/4.0",
    urlPagina: "https://commons.wikimedia.org/wiki/File:Fideus_%22eixuts%22,_Fideos_a_la_cazuela_con_costilla_y_verduras.jpg"
  },
  "huevo-taza-espinacas": { archivo: "fotos-platos/huevo-taza-espinacas.webp", tipo: "IA" },
  "tostada-hummus-pepino": { archivo: "fotos-platos/tostada-hummus-pepino.webp", tipo: "IA" },
  "bolitas-datil-cacao": { archivo: "fotos-platos/bolitas-datil-cacao.webp", tipo: "IA" },
  "lomo-ajo-limon": { archivo: "fotos-platos/lomo-ajo-limon.webp", tipo: "IA" },
  "solomillo-puerros-leche": { archivo: "fotos-platos/solomillo-puerros-leche.webp", tipo: "IA" },
  "arroz-cerdo-verduras": { archivo: "fotos-platos/arroz-cerdo-verduras.webp", tipo: "IA" },
  "filete-ternera-pimientos": { archivo: "fotos-platos/filete-ternera-pimientos.webp", tipo: "IA" },
  "arroz-picada-verduras": { archivo: "fotos-platos/arroz-picada-verduras.webp", tipo: "IA" },
  "guiso-garbanzos-pollo-patata": { archivo: "fotos-platos/guiso-garbanzos-pollo-patata.webp", tipo: "IA" },
  "sopa-alubias-rojas-maiz": { archivo: "fotos-platos/sopa-alubias-rojas-maiz.webp", tipo: "IA" },
  "tortilla-atun-ensalada": { archivo: "fotos-platos/tortilla-atun-ensalada.webp", tipo: "IA" },
  "pavo-champinones-ajillo": { archivo: "fotos-platos/pavo-champinones-ajillo.webp", tipo: "IA" },
  "arroz-rojo-atun-guisantes": { archivo: "fotos-platos/arroz-rojo-atun-guisantes.webp", tipo: "IA" },
  "tortilla-pasta-sobrante": { archivo: "fotos-platos/tortilla-pasta-sobrante.webp", tipo: "IA" },
  "rollitos-pavo-queso-pepino": { archivo: "fotos-platos/rollitos-pavo-queso-pepino.webp", tipo: "IA" },
  "minipizzas-pita-jamon": { archivo: "fotos-platos/minipizzas-pita-jamon.webp", tipo: "IA" },
  "patatas-guisantes-huevo": { archivo: "fotos-platos/patatas-guisantes-huevo.webp", tipo: "IA" },
  "ensalada-patata-caballa": { archivo: "fotos-platos/ensalada-patata-caballa.webp", tipo: "IA" },
  "ensalada-espinaca-cabra-pera": { archivo: "fotos-platos/ensalada-espinaca-cabra-pera.webp", tipo: "IA" }
};
