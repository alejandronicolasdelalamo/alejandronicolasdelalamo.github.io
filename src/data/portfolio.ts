import { conBase } from "@/lib/ruta";
// Todos los datos del portfolio viven aquí. Para añadir un proyecto, copia uno de PROYECTOS y cambia sus campos:
// las tarjetas, la sección "Qué domino" y la lista de enlaces se actualizan solas.

export type SuitName = "heart" | "diamond" | "spade" | "club";
export type PaloId = "android" | "backend" | "web" | "juegos";

/** publico: repositorio abierto en GitHub. privado: existe pero no se puede ver. local: aún no está en GitHub. */
export type Visibilidad = "publico" | "privado" | "local";
export type Estado = "Publicado" | "En desarrollo" | "Uso privado";

export interface Proyecto {
  id: string;
  titulo: string;
  corto: string; // nombre abreviado para listas estrechas
  palo: PaloId;
  estado: Estado;
  resumen: string; // una frase: qué es
  logros: string[]; // dos o tres hechos concretos y comprobables
  tecnologias: string[];
  visibilidad: Visibilidad;
  repo: string | null; // nombre del repositorio en GitHub
  rutaCodigo?: string; // carpeta del repositorio que abre "Ver código" (por defecto, la raíz)
  demo?: string; // dirección donde se puede usar la app en línea
  textoDemo?: string; // texto del botón de la demo (por defecto, "Abrir la app")
  imagen: { src: string; ancho: number; alto: number; ajuste: "cover" | "contain"; posicion: "arriba" | "centro" } | null;
  // Si la imagen junta varias capturas, el recuadro de cada una (x, y, ancho y alto, de 0 a 1 sobre la imagen).
  // Al apuntar con el ratón a una, esa captura salta en grande. Se comprueban en este orden.
  partes?: { x: number; y: number; w: number; h: number }[];
  fondo: string; // color de fondo del hueco de la imagen
  destacado: boolean; // sale en el abanico de la portada
  estilo?: "cartas"; // solo Barajados, que es un juego de cartas: lleva los palos como adorno
}

const USUARIO = "alejandronicolasdelalamo";

/** Dirección del código en GitHub, o null si no es público. */
export function urlCodigo(p: Proyecto): string | null {
  if (p.visibilidad !== "publico" || !p.repo) return null;
  return `https://github.com/${USUARIO}/${p.repo}${p.rutaCodigo ? `/${p.rutaCodigo}` : ""}`;
}

export const SITIO = {
  url: "https://alejandronicolasdelalamo.github.io",
  titulo: "Alejandro Nicolás, desarrollador multiplataforma",
  descripcion:
    "Portfolio de Alejandro Nicolás, desarrollador multiplataforma en formación en Madrid. Apps Android con Kotlin, backends con Java y Spring Boot y webs con React.",
};

export const PERFIL = {
  nombre: "Alejandro Nicolás",
  nombreCompleto: "Alejandro Nicolás del Álamo",
  rol: "Desarrollador multiplataforma en formación",
  usuarioGithub: USUARIO,
  email: "alejandronicolasdelalamo@gmail.com",
  github: `https://github.com/${USUARIO}`,
  linkedin: "https://www.linkedin.com/in/alejandro-nicolas-del-alamo/",
  certificado4Geeks: "https://certificate.4geeks.com/f5d4e1b48e48de30a06580e04fce24cdd0f20010",
  cv: conBase("/CV_Alejandro_Nicolas_del_Alamo.pdf"),
  // Ruta de tu foto dentro de public/. Con null se ve un hueco con tus iniciales.
  foto: conBase("/yo.webp") as string | null,
  fotoAlt: "Retrato de Alejandro Nicolás",
  // Tu historia, un párrafo por elemento. El primero se muestra más grande.
  historia: [
    "Soy desarrollador multiplataforma en formación. Me gusta construir aplicaciones completas, del backend a la interfaz.",
    "Empecé en 2024 con el bootcamp Full Stack de 4Geeks Academy mientras terminaba el Bachillerato de Ciencias. Entre 2025 y 2026 compaginé los estudios con un trabajo en tienda, en Supeco/Carrefour y Grupo Dia, donde aprendí a organizarme y a responder cuando hay prisa.",
    "Ahora curso segundo de DAM en Ilerna y aprendo construyendo proyectos de verdad. Fuera del código me encontrarás en el gimnasio o jugando al fútbol y al baloncesto.",
  ],
  // Datos clave para quien te quiera contratar.
  datos: [
    { etiqueta: "Ubicación", valor: "Madrid" },
    { etiqueta: "Estudios", valor: "2.º de DAM en Ilerna" },
    { etiqueta: "Idiomas", valor: "Español nativo, inglés avanzado" },
  ],
  habilidades: ["Resolución de problemas", "Trabajo en equipo", "Aprendizaje rápido", "Comunicación", "Adaptabilidad"],
} as const;

export const PALOS: Record<PaloId, { nombre: string }> = {
  android: { nombre: "Android" },
  backend: { nombre: "Backend" },
  web: { nombre: "Web" },
  juegos: { nombre: "Juegos" },
};

// Orden: de más completo a más sencillo. Los cuatro primeros con destacado salen en la portada.
export const PROYECTOS: Proyecto[] = [
  {
    id: "onmi",
    titulo: "ONMi",
    corto: "ONMi",
    palo: "web",
    estado: "Publicado",
    resumen: "App de productividad que reúne hábitos, notas, proyectos, metas, ánimo y tiempo de enfoque, con web instalable y app móvil.",
    logros: [
      "Frontend en React y TypeScript sobre una API en Flask con PostgreSQL",
      "146 tests de backend con un 95 % de cobertura y 39 pruebas E2E con Playwright",
      "Acceso con passkeys, Docker e integración continua con GitHub Actions",
    ],
    tecnologias: ["React", "TypeScript", "Tailwind", "Flask", "Python", "PostgreSQL", "React Native", "Docker", "GitHub Actions", "Playwright", "Git y GitHub"],
    visibilidad: "publico",
    repo: "onmi",
    demo: "https://onmi-z9vl.onrender.com/",
    imagen: { src: conBase("/projects/onmi-dark.webp"), ancho: 1100, alto: 688, ajuste: "cover", posicion: "arriba" },
    fondo: "#1b2433",
    destacado: true,
  },
  {
    id: "lista-compra",
    titulo: "Lista de la compra familiar",
    corto: "La compra",
    palo: "web",
    estado: "Uso privado",
    resumen: "App para iPhone con la que mi familia comparte la compra, controla lo que queda en casa y decide qué cocinar.",
    logros: [
      "260 recetas por apartados, más las de casa: recomiendan según lo que hay y la época del año",
      "Compara supermercados por kilo o litro, lee códigos de barras y reconoce tiques por foto con IA",
      "API en Cloudflare Workers y D1: sincroniza datos y fotos entre móviles, con avisos push y 544 pruebas",
    ],
    tecnologias: ["JavaScript", "HTML y CSS", "PWA", "Cloudflare Workers", "SQLite"],
    visibilidad: "local",
    repo: null,
    // Copia con datos inventados y servidor simulado: no se conecta a la app de la familia
    demo: "https://alejandronicolasdelalamo.github.io/demo-compra/",
    textoDemo: "Probar la demo",
    imagen: { src: conBase("/projects/lista-compra.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    partes: [{ x: 0.02, y: 0.16, w: 0.38, h: 0.75 }, { x: 0.34, y: 0.11, w: 0.32, h: 0.74 }, { x: 0.61, y: 0.16, w: 0.37, h: 0.76 }],
    fondo: "#1d1a38",
    destacado: true,
  },
  {
    id: "devspace",
    titulo: "DevSpace",
    corto: "DevSpace",
    palo: "web",
    estado: "En desarrollo",
    resumen: "Red social y bolsa de empleo para developers junior, con perfil y CV, ofertas, eventos en un mapa y mensajes. Es mi proyecto de fin de grado.",
    logros: [
      "API REST con Spring Boot, JWT y roles para developers, empresas y administración",
      "167 pruebas de integración que pasan contra el servidor real",
      "App Android en Kotlin con Jetpack Compose y un servicio en Python que sincroniza eventos",
    ],
    tecnologias: ["Java", "Spring Boot", "MySQL", "JavaScript", "HTML y CSS", "Kotlin", "Jetpack Compose", "Python", "Git y GitHub"],
    visibilidad: "local",
    repo: null,
    imagen: { src: conBase("/projects/devspace.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    partes: [{ x: 0.02, y: 0.59, w: 0.52, h: 0.39 }, { x: 0.55, y: 0.52, w: 0.44, h: 0.38 }, { x: 0.09, y: 0.03, w: 0.83, h: 0.57 }],
    fondo: "#1d1a38",
    destacado: true,
  },
  {
    id: "sopaventura",
    titulo: "SopaVentura",
    corto: "SopaVentura",
    palo: "juegos",
    estado: "Publicado",
    resumen: "Sopa de letras en pixel art con mapa de islas, cinco modos de juego y partidas para dos jugadores en directo.",
    logros: [
      "Se instala como app y funciona sin conexión, con sincronización en Supabase",
      "Arte y sonido generados por código, sin archivos con copyright",
      "76 tests con Vitest y pruebas en navegador con Puppeteer",
    ],
    tecnologias: ["TypeScript", "PWA", "Supabase", "PostgreSQL", "Vitest", "Python", "Git y GitHub"],
    visibilidad: "privado",
    repo: "sopaventura",
    // Copia sin cuenta ni datos personales; el juego real no se enlaza
    demo: "https://alejandronicolasdelalamo.github.io/demo-sopa/",
    textoDemo: "Probar la demo",
    imagen: { src: conBase("/projects/sopaventura.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    partes: [{ x: 0.06, y: 0.13, w: 0.34, h: 0.7 }, { x: 0.35, y: 0.11, w: 0.31, h: 0.69 }, { x: 0.62, y: 0.13, w: 0.33, h: 0.7 }],
    fondo: "#1d1a38",
    destacado: true,
  },
  {
    id: "barajados",
    titulo: "Barajados",
    corto: "Barajados",
    palo: "juegos",
    estado: "En desarrollo",
    resumen: "Roguelite de cartas en pixel art: juegas al Punto Banco contra metas cada vez más altas.",
    logros: [
      "8 mesas con jefes que cambian las reglas y 44 reliquias que modifican los pagos",
      "Tienda entre rondas con tres opciones, inspirada en Balatro",
      "Partidas reproducibles a partir de una semilla",
    ],
    tecnologias: ["Lua", "LÖVE2D"],
    visibilidad: "local",
    repo: null,
    imagen: { src: conBase("/projects/barajados.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    estilo: "cartas",
    partes: [{ x: 0.02, y: 0.59, w: 0.52, h: 0.38 }, { x: 0.55, y: 0.47, w: 0.42, h: 0.37 }, { x: 0.1, y: 0.07, w: 0.8, h: 0.6 }],
    fondo: "#1d1a38",
    destacado: true,
  },
  {
    id: "universo",
    titulo: "Flores amarillas 21 de septiembre",
    corto: "Flores amarillas",
    palo: "web",
    estado: "Publicado",
    resumen: "Universo 3D con fotos para regalar el 21 de septiembre: más de 20 000 estrellas forman un girasol gigante y los recuerdos flotan a su alrededor en polaroids.",
    logros: [
      "Sombreadores GLSL propios: la animación de entrada y el centelleo se calculan en la GPU",
      "Cámara orbital hecha a mano con ratón, táctil, rueda y teclado, sin OrbitControls",
      "Calidad adaptativa por fps y galería accesible si no hay WebGL o JavaScript",
    ],
    tecnologias: ["JavaScript", "Three.js", "WebGL", "HTML y CSS", "Git y GitHub"],
    visibilidad: "publico",
    repo: "21-de-septiembre",
    rutaCodigo: "tree/main/demo",
    demo: "https://alejandronicolasdelalamo.github.io/21-de-septiembre/demo/",
    imagen: { src: conBase("/projects/girasol-galaxia.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    fondo: "#120b3a",
    destacado: false,
  },
  {
    id: "san-valentin",
    titulo: "Carta de amor",
    corto: "Carta de amor",
    palo: "web",
    estado: "Publicado",
    resumen: "Carta de San Valentín animada: un corazón cae como una semilla, crece un árbol de corazones y aparece un contador en vivo de los días de relación.",
    logros: [
      "Árbol procedural dibujado en Canvas 2D a partir de un generador aleatorio con semilla",
      "Cientos de hojas con viento, caída y rebrote, y ráfagas al mover el ratón",
      "Cero dependencias y sin paso de compilación",
    ],
    tecnologias: ["JavaScript", "Canvas", "HTML y CSS", "Git y GitHub"],
    visibilidad: "publico",
    repo: "Para-Ti-Mi-Amor",
    demo: "https://alejandronicolasdelalamo.github.io/Para-Ti-Mi-Amor/",
    imagen: { src: conBase("/projects/arbol-corazones.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    fondo: "#2a0f22",
    destacado: false,
  },
  {
    id: "login",
    titulo: "Login con Compose",
    corto: "Login",
    palo: "android",
    estado: "Publicado",
    resumen: "Pantallas de acceso y bienvenida para Android con Jetpack Compose y Material 3.",
    logros: [
      "Transición animada entre pantallas con AnimatedContent",
      "Validación del correo al escribir y bloqueo temporal tras varios fallos",
      "Se adapta a móvil y tablet, en modo claro y oscuro",
    ],
    tecnologias: ["Kotlin", "Jetpack Compose", "Material 3", "Git y GitHub"],
    visibilidad: "publico",
    repo: "Login_compose",
    imagen: { src: conBase("/projects/login-compose.webp"), ancho: 1000, alto: 880, ajuste: "cover", posicion: "centro" },
    partes: [{ x: 0.01, y: 0.16, w: 0.5, h: 0.62 }, { x: 0.5, y: 0.12, w: 0.48, h: 0.72 }],
    fondo: "#1d1a38",
    destacado: false,
  },
  {
    id: "tres-ds",
    titulo: "Nintendo 3DS en Compose",
    corto: "3DS",
    palo: "android",
    estado: "Publicado",
    resumen: "Una consola Nintendo 3DS dibujada solo con código en Jetpack Compose, sin una sola imagen.",
    logros: [
      "Diseño previo en Figma traducido a componentes reutilizables",
      "Escala propia que adapta la consola a cualquier pantalla sin deformarla",
    ],
    tecnologias: ["Kotlin", "Jetpack Compose", "Material 3", "Figma", "Git y GitHub"],
    visibilidad: "publico",
    repo: "3DS",
    imagen: { src: conBase("/projects/3ds.webp"), ancho: 801, alto: 756, ajuste: "contain", posicion: "centro" },
    fondo: "#1c1c1e",
    destacado: false,
  },
];

// El nombre de cada tecnología debe coincidir con el que usan los proyectos de arriba.
export const STACK: { grupo: string; items: string[] }[] = [
  { grupo: "Backend", items: ["Java", "Spring Boot", "Python", "Flask", "MySQL", "PostgreSQL", "SQLite", "Supabase", "Cloudflare Workers"] },
  { grupo: "Web", items: ["TypeScript", "JavaScript", "React", "Tailwind", "HTML y CSS", "PWA", "Three.js", "WebGL", "Canvas"] },
  { grupo: "Móvil", items: ["Kotlin", "Jetpack Compose", "Material 3", "React Native"] },
  { grupo: "Calidad y despliegue", items: ["Git y GitHub", "GitHub Actions", "Docker", "Vitest", "Playwright"] },
  { grupo: "Diseño y juegos", items: ["Figma", "Lua", "LÖVE2D"] },
];

export type EstadoTray = "hecho" | "ahora" | "luego";
export const ESTADOS_TRAY: Record<EstadoTray, string> = { hecho: "Hecho", ahora: "En curso", luego: "Próximo" };

// Fechas tomadas de mi CV.
export const TRAYECTORIA: { estado: EstadoTray; fecha: string; titulo: string; lugar: string; texto?: string }[] = [
  {
    estado: "luego",
    fecha: "Primavera de 2027",
    titulo: "Prácticas en empresa",
    lugar: "Formación en Centros de Trabajo (FCT)",
    texto: "500 horas en empresa dentro del ciclo de DAM.",
  },
  {
    estado: "ahora",
    fecha: "2026",
    titulo: "DevSpace, proyecto de fin de grado",
    lugar: "Proyecto propio",
    texto: "Red social y bolsa de empleo para developers junior, con API en Spring Boot, web y app Android.",
  },
  {
    estado: "ahora",
    fecha: "2025 hasta hoy",
    titulo: "Desarrollo de Aplicaciones Multiplataforma (DAM)",
    lugar: "Ilerna",
    texto: "Java, bases de datos con MySQL, Spring Boot, apps Android con Kotlin y Python.",
  },
  {
    estado: "hecho",
    fecha: "Mayo de 2025 a julio de 2026",
    titulo: "Cajero y reponedor",
    lugar: "Supeco/Carrefour y Grupo Dia",
    texto: "Caja, reposición y rotación, apertura y cierre de tienda. Compaginado con los estudios.",
  },
  {
    estado: "hecho",
    fecha: "2024 a 2025",
    titulo: "Full Stack Software Developer",
    lugar: "4Geeks Academy, Madrid",
    texto: "Formación intensiva en desarrollo web con JavaScript, React y Python. Certificado verificable en línea.",
  },
  {
    estado: "hecho",
    fecha: "2023 a 2025",
    titulo: "Bachillerato de Ciencias",
    lugar: "IES Rey Pastor",
  },
];
