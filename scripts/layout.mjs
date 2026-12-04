// Plantilla HTML compartida. La guía de edición está en docs/EDITAR-CON-CHATGPT.md.
export const SITE = "https://artegraestudio-beep.github.io/Brillea-beauty";

function esc(value) {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

export function layout({
  title,
  description,
  root,
  path,
  body,
  scripts = [],
  page = "",
  product = "",
  robots = "index,follow"
}) {
  const canonical = `${SITE}${path}`;
  const home = `${root}index.html`;
  const p = (file) => `${root}pages/${file}`;
  return `<!-- BRILLÉA BEAUTY. Puedes editar este archivo y subirlo a GitHub.
     Guía: docs/EDITAR-CON-CHATGPT.md
     Productos, precios y variantes: data/products.json (el JavaScript los vuelve a pintar).
     Datos del titular: data/legal.json, en los textos marcados con data-legal.
     Colores: assets/css/styles.css, bloque :root. No hay que compilar. -->
<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta name="robots" content="${robots}">
<meta name="theme-color" content="#fbf7f4">
<meta property="og:locale" content="es_ES">
<meta property="og:site_name" content="BRILLÉA BEAUTY">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:url" content="${canonical}">
<meta property="og:type" content="website">
<meta property="og:image" content="${SITE}/assets/icons/og.png">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
<meta name="twitter:image" content="${SITE}/assets/icons/og.png">
<link rel="icon" href="${root}assets/icons/icon.svg" type="image/svg+xml">
<link rel="manifest" href="${root}manifest.webmanifest">
<link rel="stylesheet" href="${root}assets/css/styles.css">
</head>
<body data-root="${root}" data-page="${page}"${product ? ` data-product="${product}"` : ""}>
<a class="skip" href="#contenido">Saltar al contenido</a>
<header class="site-header">
  <div class="nav">
    <a class="logo" href="${home}">BRILLÉA<small>BEAUTY</small></a>
    <button class="nav-toggle" type="button" data-nav-toggle aria-expanded="false" aria-controls="site-nav">Menú</button>
    <nav id="site-nav" aria-label="Principal">
      <a href="${home}">Inicio</a>
      <a href="${p("catalogo.html")}">Catálogo</a>
      <a href="${p("categorias.html")}">Categorías</a>
      <a href="${p("sobre-nosotros.html")}">La marca</a>
      <a href="${p("faq.html")}">Ayuda</a>
    </nav>
    <a class="bag" href="${p("carrito.html")}">Bolsa <span data-cart-count>0</span></a>
  </div>
</header>
${body}
<footer class="site-footer">
  <div class="footer-grid">
    <div>
      <p class="logo">BRILLÉA<small>BEAUTY</small></p>
      <p>Tu belleza, tu luz.<br>España · después, la Unión Europea.<br>© <span data-year>2026</span> BRILLÉA BEAUTY · lanzamiento controlado</p>
    </div>
    <div>
      <p><a href="${p("envios.html")}">Envíos</a></p>
      <p><a href="${p("devoluciones.html")}">Devoluciones y desistimiento</a></p>
      <p><a href="${p("seguimiento.html")}">Seguimiento</a></p>
      <p><a href="${p("contacto.html")}">Contacto</a></p>
    </div>
    <div>
      <p><a href="${p("aviso-legal.html")}">Aviso legal</a></p>
      <p><a href="${p("privacidad.html")}">Privacidad</a></p>
      <p><a href="${p("cookies.html")}">Cookies</a></p>
      <p><a href="${p("terminos.html")}">Condiciones de venta</a></p>
      <p><a href="${root}admin/">Gestión</a></p>
    </div>
  </div>
</footer>
<div class="cookie" data-cookie hidden>
  <p>Guardamos la bolsa y la aceptación de este aviso en el almacenamiento de tu navegador. No hay cookies de analítica ni de publicidad. <a href="${p("cookies.html")}">Política de cookies</a>.</p>
  <button class="button" type="button" data-cookie-accept>Entendido</button>
</div>
<div class="drawer" data-drawer hidden>
  <div class="drawer-panel" role="dialog" aria-labelledby="bag-title">
    <div class="row">
      <h2 id="bag-title">Tu bolsa</h2>
      <button class="button button-quiet" type="button" data-close-bag>Cerrar</button>
    </div>
    <div data-drawer-items></div>
    <p class="fine">La bolsa vive solo en este navegador. Guardar un producto no reserva stock ni crea un pedido.</p>
    <a class="button" href="${p("carrito.html")}">Ver la bolsa</a>
  </div>
</div>
<p class="hp" data-live aria-live="polite"></p>
<script type="module" src="${root}assets/js/site.js"></script>
${scripts.map((src) => `<script type="module" src="${root}assets/js/${src}"></script>`).join("\n")}
</body>
</html>
`;
}
