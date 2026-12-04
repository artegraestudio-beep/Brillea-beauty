// Regenera fichas y sitemap desde data/products.json.
// Las páginas de texto (portada, legales, caja) solo se reescriben con --paginas.
// Si editas un HTML a mano, no ejecutes --paginas o perderás el cambio.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { layout, SITE } from "./layout.mjs";

const rootDir = new URL("..", import.meta.url).pathname;
const esc = (value) => String(value ?? "").replace(/[&<>"']/g, (char) => ({
  "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
}[char]));
const catalog = JSON.parse(readFileSync(join(rootDir, "data/products.json"), "utf8"));
const rewritePages = process.argv.includes("--paginas");

function write(file, html) {
  const always = file.startsWith("productos/") || file === "sitemap.xml";
  if (!rewritePages && !always) return;
  const target = join(rootDir, file);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, html);
}

function crumbs(_root, items) {
  const html = items.map((item, index) => {
    if (index === items.length - 1) return `<span>${esc(item.label)}</span>`;
    return `<a href="${esc(item.href)}">${esc(item.label)}</a>`;
  }).join(" / ");
  return `<p class="crumbs">${html}</p>`;
}

write("index.html", layout({
  title: "BRILLÉA BEAUTY | Tu belleza, tu luz",
  description: "BRILLÉA BEAUTY, maquillaje y cuidado en España. Tienda en lanzamiento controlado: catálogo investigado, sin cobro activo.",
  root: "./",
  path: "/",
  page: "inicio",
  scripts: ["home.js"],
  body: `<main id="contenido">
  <section class="hero" id="inicio">
    <div>
      <p class="eyebrow">Belleza que empieza contigo</p>
      <h1>Tu belleza.<br>Tu luz.</h1>
      <p>Descubre pequeños rituales, esenciales de maquillaje y cuidado personal para sentirte bien cada día.</p>
      <a class="button" href="./pages/catalogo.html">Descubrir colección</a>
    </div>
    <div class="hero-art" role="img" aria-label="Motivo floral de BRILLÉA"></div>
  </section>
  <div class="page">
    <p class="notice">Tienda en lanzamiento controlado. El catálogo reúne una investigación con fuentes reales del 4 de diciembre de 2026. No hay precio de venta, stock propio ni reseñas. La compra no está activada.</p>
    <section>
      <div class="section-head"><div><p class="eyebrow">Selección BRILLÉA</p><h2>Favoritos en estudio</h2></div></div>
      <div class="grid" data-featured></div>
    </section>
    <section>
      <div class="section-head"><div><p class="eyebrow">Nuestra promesa</p><h2>Un ritual para ti</h2></div></div>
      <div class="promise-grid">
        <article class="promise"><h3>Selección cuidada</h3><p>Productos elegidos por su utilidad, su ligereza y su encaje con la marca. Hoy son candidatos, no un surtido cerrado.</p></article>
        <article class="promise"><h3>Compra transparente</h3><p>Precio, envío, composición y devoluciones tienen que estar claros antes de cobrar. Mientras falte un dato, no se vende.</p></article>
        <article class="promise"><h3>Atención cercana</h3><p>Un espacio de belleza con una persona responsable identificada. El titular legal todavía es un marcador.</p></article>
      </div>
    </section>
    <section>
      <div class="section-head"><div><p class="eyebrow">Packs</p><h2>Ideas de conjunto</h2><p class="meta">Sin precio ni descuento hasta que el coste completo esté comprobado.</p></div></div>
      <div class="pack-grid" data-packs></div>
    </section>
    <p data-promo hidden></p>
  </div>
</main>
<script type="application/ld+json">
${JSON.stringify({
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      name: "BRILLÉA BEAUTY",
      url: `${SITE}/`,
      description: "Tienda de maquillaje en preparación para España. El cobro no está activo.",
      currenciesAccepted: "EUR",
      areaServed: "ES",
      inLanguage: "es-ES"
    },
    {
      "@type": "WebSite",
      name: "BRILLÉA BEAUTY",
      url: `${SITE}/`,
      potentialAction: {
        "@type": "SearchAction",
        target: `${SITE}/pages/catalogo.html?q={search_term_string}`,
        "query-input": "required name=search_term_string"
      }
    }
  ]
})}
</script>`
}));

write("pages/catalogo.html", layout({
  title: "Catálogo de maquillaje | BRILLÉA BEAUTY",
  description: "Catálogo de maquillaje, cuidado y accesorios en estudio para España. Precios de venta todavía no fijados.",
  root: "../",
  path: "/pages/catalogo.html",
  page: "catalogo",
  scripts: ["catalog-page.js"],
  body: `<main id="contenido" class="page">
  ${crumbs("../", [{ href: "../index.html", label: "Inicio" }, { label: "Catálogo" }])}
  <p class="eyebrow">Tienda</p>
  <h1>Catálogo</h1>
  <p class="lead">Ocho referencias investigadas en un mayorista de Málaga. Puedes buscar, filtrar y guardarlas en la bolsa. Ninguna está a la venta.</p>
  <div class="toolbar">
    <label>Buscar <input data-search type="search" name="q" placeholder="Brillo, colorete, esponja…"></label>
    <label>Orden
      <select data-sort>
        <option value="nombre">Nombre</option>
        <option value="coste-asc">Coste mayorista, de menor a mayor</option>
        <option value="coste-desc">Coste mayorista, de mayor a menor</option>
      </select>
    </label>
    <p data-result-count class="meta"></p>
  </div>
  <div class="filters" data-filters role="group" aria-label="Categorías"></div>
  <div class="grid" data-grid></div>
</main>`
}));

write("pages/categorias.html", layout({
  title: "Categorías de belleza | BRILLÉA BEAUTY",
  description: "Maquillaje, cuidado facial y accesorios en la selección de BRILLÉA BEAUTY.",
  root: "../",
  path: "/pages/categorias.html",
  page: "categorias",
  body: `<main id="contenido" class="page">
  ${crumbs("../", [{ href: "../index.html", label: "Inicio" }, { label: "Categorías" }])}
  <p class="eyebrow">Selección</p>
  <h1>Categorías</h1>
  <div class="promise-grid">
    <article class="promise"><h2>Maquillaje</h2><p>Labios, mejillas y ojos. Brillos, colorete, paleta y perfilador.</p><a class="button" href="./catalogo.html?categoria=Maquillaje">Ver maquillaje</a></article>
    <article class="promise"><h2>Cuidado facial</h2><p>Limpieza después del maquillaje: un desmaquillante líquido y unas toallitas, ambos sin expediente visto.</p><a class="button" href="./catalogo.html?categoria=Cuidado%20facial">Ver cuidado</a></article>
    <article class="promise"><h2>Accesorios</h2><p>Esponja y brocha. No son cosméticos, pero siguen sujetos a la seguridad general de los productos.</p><a class="button" href="./catalogo.html?categoria=Accesorios">Ver accesorios</a></article>
  </div>
</main>`
}));

write("pages/producto.html", layout({
  title: "Ficha de producto | BRILLÉA BEAUTY",
  description: "Ficha de un producto de BRILLÉA BEAUTY.",
  root: "../",
  path: "/pages/producto.html",
  page: "producto",
  robots: "noindex,follow",
  scripts: ["product-page.js"],
  body: `<main id="contenido" class="page"><div data-product></div></main>`
}));

write("pages/carrito.html", layout({
  title: "Tu bolsa | BRILLÉA BEAUTY",
  description: "Bolsa de BRILLÉA BEAUTY guardada en este navegador. No es un pedido.",
  root: "../",
  path: "/pages/carrito.html",
  page: "carrito",
  robots: "noindex,follow",
  scripts: ["cart-page.js"],
  body: `<main id="contenido" class="page">
  <p class="eyebrow">Bolsa</p>
  <h1>Tu bolsa</h1>
  <p class="lead">La bolsa se guarda en este navegador. Quitar un producto o cambiar la cantidad no avisa a ningún almacén.</p>
  <div data-cart></div>
</main>`
}));

write("pages/checkout.html", layout({
  title: "Caja | BRILLÉA BEAUTY",
  description: "Caja de BRILLÉA BEAUTY. El pago no está activo mientras la tienda siga en lanzamiento controlado.",
  root: "../",
  path: "/pages/checkout.html",
  page: "checkout",
  robots: "noindex,nofollow",
  scripts: ["checkout.js"],
  body: `<main id="contenido" class="page">
  <p class="eyebrow">Caja</p>
  <h1>Datos de envío</h1>
  <div class="callout" data-checkout-notice></div>
  <form class="form" data-checkout novalidate>
    <p class="hp"><label>Sitio web <input name="company_website" tabindex="-1" autocomplete="off"></label></p>
    <div class="form-grid">
      <label>Nombre y apellidos <input name="name" autocomplete="name" required maxlength="80"></label>
      <label>Correo <input name="email" type="email" autocomplete="email" required maxlength="80"></label>
      <label>Teléfono <input name="phone" type="tel" autocomplete="tel" required maxlength="20"></label>
      <label>Código postal <input name="postalCode" inputmode="numeric" autocomplete="postal-code" required pattern="^(?:0[1-9]|[1-4][0-9]|5[0-2])[0-9]{3}$" maxlength="5"></label>
      <label>Dirección <input name="address" autocomplete="address-line1" required maxlength="120"></label>
      <label>Piso, puerta (opcional) <input name="address2" autocomplete="address-line2" maxlength="120"></label>
      <label>Localidad <input name="city" autocomplete="address-level2" required maxlength="80"></label>
      <label>Provincia <input name="province" list="provincias" autocomplete="address-level1" required maxlength="40"></label>
    </div>
    <datalist id="provincias"></datalist>
    <label class="check"><input name="accept" type="checkbox" required> He leído las condiciones de venta, la información de desistimiento y que hoy la tienda no cobra este pedido.</label>
    <label class="check"><input name="marketing" type="checkbox"> Quiero novedades por correo cuando exista un envío con mi consentimiento. No está premarcado.</label>
    <button class="button" type="submit" data-pay disabled>Pagar de forma segura</button>
    <p data-checkout-status role="status"></p>
  </form>
</main>`
}));

write("pages/seguimiento.html", layout({
  title: "Seguimiento de pedido | BRILLÉA BEAUTY",
  description: "Consulta el estado de un pedido de BRILLÉA BEAUTY con la referencia y el correo.",
  root: "../",
  path: "/pages/seguimiento.html",
  page: "seguimiento",
  robots: "noindex,nofollow",
  scripts: ["tracking.js"],
  body: `<main id="contenido" class="page">
  <p class="eyebrow">Pedidos</p>
  <h1>Seguimiento</h1>
  <p class="lead">Hace falta la referencia del pedido y el mismo correo usado en la caja. No mostramos la dirección.</p>
  <p data-track-status role="status"></p>
  <form class="form" data-track>
    <label>Referencia <input name="ref" required maxlength="40" autocomplete="off"></label>
    <label>Correo <input name="email" type="email" required maxlength="80" autocomplete="email"></label>
    <button class="button" type="submit">Consultar</button>
  </form>
  <div data-track-result></div>
</main>`
}));

write("pages/sobre-nosotros.html", layout({
  title: "Sobre BRILLÉA BEAUTY",
  description: "Qué es BRILLÉA BEAUTY: una marca de maquillaje en preparación, con estética nude y lila, para España.",
  root: "../",
  path: "/pages/sobre-nosotros.html",
  page: "sobre",
  body: `<main id="contenido" class="page legal-copy">
  <p class="eyebrow">La marca</p>
  <h1>Sobre nosotros</h1>
  <p>BRILLÉA BEAUTY quiere ser una tienda de maquillaje con calma: tonos nude, lila claro y una selección corta. El eslogan sigue siendo el de la primera versión: tu belleza, tu luz.</p>
  <p>El titular, el NIF y el domicilio fiscal están pendientes. Hasta publicarlos, esto no es una tienda que venda. No inventamos una fundadora, un año de trayectoria ni un laboratorio propio.</p>
  <p>El modelo previsto es comprar a un mayorista o a un operador de dropshipping solo cuando cada producto tenga documentación para comercializarse en España y la Unión Europea. El catálogo actual es una investigación, no un almacén.</p>
  <p><a href="./contacto.html">Contacto</a> · <a href="./aviso-legal.html">Aviso legal</a></p>
</main>`
}));

write("pages/contacto.html", layout({
  title: "Contacto | BRILLÉA BEAUTY",
  description: "Contacto de BRILLÉA BEAUTY. El correo del titular todavía es un marcador.",
  root: "../",
  path: "/pages/contacto.html",
  page: "contacto",
  scripts: ["contact.js"],
  body: `<main id="contenido" class="page">
  <p class="eyebrow">Hablemos</p>
  <h1>Contacto</h1>
  <p class="lead">Correo publicado: <span class="placeholder" data-legal="email">PENDIENTE</span>. Teléfono: <span class="placeholder" data-legal="phone">PENDIENTE</span>. Dirección: <span class="placeholder" data-legal="address">PENDIENTE</span>.</p>
  <form class="form" data-contact>
    <label>Nombre <input name="name" required maxlength="80" autocomplete="name"></label>
    <label>Correo <input name="email" type="email" required maxlength="80" autocomplete="email"></label>
    <label>Mensaje <textarea name="message" required maxlength="2000"></textarea></label>
    <button class="button" type="submit">Escribir</button>
    <p data-contact-status role="status"></p>
  </form>
</main>`
}));

write("pages/faq.html", layout({
  title: "Preguntas frecuentes | BRILLÉA BEAUTY",
  description: "Preguntas sobre el lanzamiento, el pago, el envío y las devoluciones de BRILLÉA BEAUTY.",
  root: "../",
  path: "/pages/faq.html",
  page: "faq",
  body: `<main id="contenido" class="page legal-copy">
  <p class="eyebrow">Ayuda</p>
  <h1>Preguntas frecuentes</h1>
  <h2>¿Puedo comprar ya?</h2>
  <p>No. La tienda está en lanzamiento controlado. Guardar un producto en la bolsa no crea un pedido.</p>
  <h2>¿Los precios que se ven son de venta?</h2>
  <p>No. Cuando aparece un importe, es el coste mayorista publicado, sin IVA y sin envío. El precio de venta al público no está fijado.</p>
  <h2>¿Hay reseñas?</h2>
  <p>No. No publicamos opiniones, estrellas ni un contador de ventas hasta que existan compras reales.</p>
  <h2>¿Cuánto tarda el envío?</h2>
  <p>El mayorista consultado no publicó un plazo hasta el domicilio. No ponemos una cifra estimada.</p>
  <h2>¿Puedo devolver un cosmético?</h2>
  <p>El derecho de desistimiento de 14 días existe en las compras a distancia. Que un producto sea cosmético no lo excluye por sí solo. La excepción habitual exige que fuera precintado por higiene y que el precinto se haya quitado. Está explicado en devoluciones.</p>
  <h2>¿Dónde estáis?</h2>
  <p>El domicilio fiscal del vendedor es un marcador. El alojamiento de la web es GitHub Pages.</p>
</main>
<script type="application/ld+json">
${JSON.stringify({
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: [
    ["¿Puedo comprar ya?", "No. La tienda está en lanzamiento controlado."],
    ["¿Los importes visibles son precios de venta?", "No. Son costes mayoristas publicados, sin IVA y sin envío, cuando constan."],
    ["¿Hay reseñas?", "No hay reseñas ni contador de ventas."],
    ["¿Cuánto tarda el envío?", "El plazo no está publicado por el proveedor consultado."],
    ["¿Puedo devolver un cosmético?", "El desistimiento de 14 días no queda excluido solo por ser un cosmético. La excepción de higiene exige precinto retirado."]
  ].map(([name, text]) => ({
    "@type": "Question",
    name,
    acceptedAnswer: { "@type": "Answer", text }
  }))
})}
</script>`
}));

const legalPages = {
  "aviso-legal.html": {
    title: "Aviso legal | BRILLÉA BEAUTY",
    description: "Aviso legal de BRILLÉA BEAUTY conforme a la LSSI. Los datos del titular están pendientes.",
    body: `<h1>Aviso legal</h1>
<p>Este sitio se publica en cumplimiento de la Ley 34/2002, de servicios de la sociedad de la información y de comercio electrónico. Los datos que faltan se marcan como PENDIENTE y no son reales.</p>
<h2>Titular</h2>
<ul>
<li>Nombre comercial: BRILLÉA BEAUTY</li>
<li>Razón social: <span class="placeholder" data-legal="legalName">PENDIENTE</span></li>
<li>NIF: <span class="placeholder" data-legal="nif">PENDIENTE</span></li>
<li>Domicilio: <span class="placeholder" data-legal="address">PENDIENTE</span></li>
<li>Correo: <span class="placeholder" data-legal="email">PENDIENTE</span></li>
<li>Teléfono: <span class="placeholder" data-legal="phone">PENDIENTE</span></li>
<li>Datos registrales: <span class="placeholder" data-legal="registry">PENDIENTE</span></li>
</ul>
<h2>Objeto</h2>
<p>El sitio presenta una futura tienda de maquillaje y cuidado para España. Hoy no hay oferta contractual: los productos no están a la venta y el botón de pago permanece cerrado.</p>
<h2>Alojamiento</h2>
<p>La web estática se sirve con GitHub Pages, de GitHub, Inc. El repositorio público es artegraestudio-beep/Brillea-beauty. Un dominio propio, si se añade, se indicará aquí.</p>
<h2>Propiedad intelectual</h2>
<p>Los textos de la marca y el diseño de esta web son del proyecto. Las ilustraciones de producto son marcadores, no fotografías del fabricante. Las fichas citan textos públicos del mayorista y no conceden derechos sobre sus marcas.</p>
<h2>Responsabilidad</h2>
<p>Los costes mayoristas pueden cambiar y varios solo se vieron en extractos de buscador o en títulos de listado. No son una oferta. Los enlaces externos se abren bajo la responsabilidad de su titular.</p>`
  },
  "privacidad.html": {
    title: "Privacidad y RGPD | BRILLÉA BEAUTY",
    description: "Información sobre datos personales de BRILLÉA BEAUTY. El responsable todavía es un marcador.",
    body: `<h1>Privacidad</h1>
<p>Información del Reglamento (UE) 2016/679 y de la Ley Orgánica 3/2018. El responsable del tratamiento es <span class="placeholder" data-legal="legalName">PENDIENTE</span>, con correo <span class="placeholder" data-legal="email">PENDIENTE</span> y domicilio <span class="placeholder" data-legal="address">PENDIENTE</span>.</p>
<h2>Qué datos hay hoy</h2>
<p>La web estática no crea una cuenta de cliente. La bolsa y el borrador de la caja se guardan en tu navegador (localStorage y sessionStorage) y no salen del dispositivo. El aviso de cookies guarda solo que lo has leído.</p>
<p>El formulario de contacto no envía el mensaje a un servidor. Si el correo del titular siguiera en PENDIENTE, no se abre ningún envío.</p>
<h2>Qué datos habrá cuando la caja se active</h2>
<p>Nombre, correo, teléfono y dirección de envío, para crear el pedido, cobrarlo y entregarlo. La base jurídica prevista es la ejecución del contrato y, para la dirección fiscal de la factura, la obligación legal. El consentimiento del correo comercial es aparte y no viene marcado.</p>
<p>Esos datos los trataría Supabase, como encargado, en un proyecto que debe crearse en una región de la Unión Europea. Stripe trataría los datos del pago en su propia página, como encargado del cobro. No activamos esa cesión mientras las claves no estén configuradas.</p>
<h2>Plazos</h2>
<p>Los datos de facturación deben conservarse el tiempo que exija la normativa fiscal, normalmente cuatro años en España para obligaciones tributarias, y más si hay una reclamación abierta. El borrador local puedes borrarlo limpiando los datos del sitio en el navegador.</p>
<h2>Derechos</h2>
<p>Puedes pedir acceso, rectificación, supresión, oposición, limitación y portabilidad, y reclamar ante la Agencia Española de Protección de Datos (aepd.es). Mientras el correo sea PENDIENTE no hay un buzón real: no simules un envío.</p>
<h2>Menores</h2>
<p>La tienda no se dirige a menores. No recopilamos a sabiendas datos de menores de 14 años.</p>
<h2>Encargados previstos</h2>
<ul>
<li>GitHub Pages, para servir los archivos públicos. No recibe el formulario.</li>
<li>Supabase, solo cuando el proyecto exista, para pedidos y acceso del administrador.</li>
<li>Stripe, solo en el momento del pago, en su dominio.</li>
</ul>`
  },
  "cookies.html": {
    title: "Política de cookies | BRILLÉA BEAUTY",
    description: "Cookies y almacenamiento local de BRILLÉA BEAUTY. No hay analítica de terceros.",
    body: `<h1>Cookies</h1>
<p>Esta versión no instala cookies de analítica, publicidad ni redes sociales. No cargamos tipografías de Google.</p>
<h2>Almacenamiento técnico</h2>
<ul>
<li><strong>brillea.cart.v1</strong> en localStorage: productos guardados en la bolsa. Es necesario para la función que pides al pulsar «Guardar».</li>
<li><strong>brillea.checkout.draft</strong> en sessionStorage: borrador del formulario de la caja, para que no se pierda al recargar.</li>
<li><strong>brillea.cookie.ack</strong> en localStorage: que ya leíste este aviso.</li>
<li>Service worker: guarda en caché archivos públicos de la tienda para abrirla con menos espera. No guarda pedidos ni datos de pago.</li>
</ul>
<p>Cuando el pago esté activo, Stripe puede usar cookies en su propio dominio durante el cobro. No las controla esta web. PayPal, si algún día se usa, igual.</p>
<p>El panel de gestión, si se configura, usa la sesión de Supabase Auth en ese navegador. Hace falta haber iniciado sesión. No es una cookie pública de la tienda.</p>
<h2>Cómo borrarlo</h2>
<p>En el navegador, borra los datos del sitio. La bolsa local desaparecerá. No afecta a un pedido ya registrado en el servidor, porque hoy ese registro no existe.</p>`
  },
  "terminos.html": {
    title: "Condiciones de venta | BRILLÉA BEAUTY",
    description: "Condiciones de venta de BRILLÉA BEAUTY. La oferta no está activa.",
    body: `<h1>Condiciones de venta</h1>
<p>Estas condiciones preparan la futura venta a consumidores en España. <strong>Hoy no hay oferta.</strong> Un producto solo se podrá comprar cuando tenga precio con IVA incluido, envío, verificación legal y una pasarela configurada. Hasta entonces, guardar algo en la bolsa no es un contrato.</p>
<h2>Identidad del vendedor</h2>
<p>BRILLÉA BEAUTY. Razón social <span class="placeholder" data-legal="legalName">PENDIENTE</span>, NIF <span class="placeholder" data-legal="nif">PENDIENTE</span>, domicilio <span class="placeholder" data-legal="address">PENDIENTE</span>. Correo: <span class="placeholder" data-legal="email">PENDIENTE</span>.</p>
<h2>Precio e impuestos</h2>
<p>Los precios de venta, cuando existan, se mostrarán en euros e incluirán el IVA aplicable en España (tipo general del 21 % salvo que el producto tenga otro tipo). El coste mayorista que ahora se enseña en la ficha de investigación no es un precio de venta.</p>
<p>Si más adelante se vende a otros países de la Unión Europea por encima del umbral de ventas a distancia, habrá que dar de alta el régimen de la ventanilla única (OSS). No está hecho.</p>
<h2>Pago</h2>
<p>El cobro previsto es Stripe Checkout. El pedido no se marcará pagado por volver a esta web: solo cuando el webhook firmado de Stripe lo confirme. No hay contrareembolso ni transferencia publicados.</p>
<h2>Envío</h2>
<p>El plazo y el coste se indicarán antes de pagar. Hoy no constan, así que no se puede cerrar la compra. El riesgo y la entrega se detallarán en la página de envíos.</p>
<h2>Desistimiento y garantía</h2>
<p>Se aplica la página de devoluciones. Hay 14 días para desistir en las compras a distancia, con las excepciones legales, que no cubren automáticamente todos los cosméticos. La falta de conformidad tiene la garantía legal del texto refundido de la Ley General para la Defensa de los Consumidores y Usuarios.</p>
<h2>Idioma y ley</h2>
<p>El contrato, cuando exista, se celebrará en español. Para consumidores residentes en España se aplica la normativa española de consumo, sin perjuicio de las normas imperativas del país de residencia si la venta se abre a otro Estado miembro.</p>`
  },
  "devoluciones.html": {
    title: "Devoluciones y desistimiento | BRILLÉA BEAUTY",
    description: "Derecho de desistimiento de 14 días y excepciones de higiene en BRILLÉA BEAUTY.",
    body: `<h1>Devoluciones y desistimiento</h1>
<p>En las compras a distancia, el consumidor puede desistir en 14 días naturales sin dar una razón. El plazo corre, en los bienes, desde que la persona consumidora o un tercero indicado por ella adquiere la posesión material. La norma de referencia es el texto refundido de la Ley General para la Defensa de los Consumidores y Usuarios.</p>
<h2>Los cosméticos no quedan fuera por el mero hecho de serlo</h2>
<p>La excepción del artículo 103, letra e), se refiere a bienes precintados que no puedan devolverse por razones de salud o higiene cuando se han desprecintado después de la entrega. Un cosmético cerrado, con el precinto intacto, puede devolverse. Uno abierto, si la higiene lo justifica y así se informó antes del contrato, puede quedar fuera del desistimiento.</p>
<p>No aplicamos esa excepción a ciegas. Cada producto dirá, cuando se venda, si va precintado. Los accesorios que no sean de higiene siguen el régimen general.</p>
<h2>Cómo se ejercerá</h2>
<p>Habrá que escribir al correo del titular, hoy <span class="placeholder" data-legal="email">PENDIENTE</span>, con la referencia del pedido, dentro del plazo. Se puede usar una declaración inequívoca. No hace falta un motivo.</p>
<p>El reembolso incluirá el precio del producto y los gastos de envío estándar, si se hubieran cobrado, en un plazo de 14 días desde que se nos informe. Podemos retener el reembolso hasta recibir el bien o una prueba de su devolución. El coste de devolver el paquete corre a cargo de quien compra, porque así se informa aquí antes del contrato, salvo que el producto sea defectuoso o no conforme: en ese caso lo asume el vendedor.</p>
<h2>Producto defectuoso</h2>
<p>Si el bien no es conforme, se aplican las reglas de garantía legal (reparación, sustitución, rebaja o resolución, en los términos de la ley). No sustituyen al desistimiento: son otra vía.</p>
<h2>Hoy</h2>
<p>Como no hay ventas, no hay devoluciones que tramitar. El panel de gestión tendrá un estado de devolución pedida para cuando existan pedidos pagados.</p>`
  },
  "envios.html": {
    title: "Envíos | BRILLÉA BEAUTY",
    description: "Información de envíos de BRILLÉA BEAUTY. El plazo y el coste todavía no están publicados por el proveedor.",
    body: `<h1>Envíos</h1>
<p>El primer mercado es España. La Unión Europea queda para cuando el envío, el IVA intracomunitario y la documentación del producto estén resueltos.</p>
<h2>Lo que no vamos a inventar</h2>
<p>Coperma Boutique, el mayorista consultado, publica dirección en Málaga y no publicó en las fichas leídas un precio de porte ni un plazo hasta el domicilio del cliente. Por eso la tienda no promete «24/48 horas» ni un envío gratis.</p>
<p>CJdropshipping documenta almacenes en Europa y una API de pedidos, pero no hemos cotizado un flete real a España para estas referencias: no tienen identificador de CJ. Un artículo comercial de CJ habla de plazos orientativos de su red; no los copiamos como promesa de BRILLÉA.</p>
<h2>Cuando se active</h2>
<p>Antes de pagar verás el coste del envío en euros, IVA incluido, y un plazo máximo. El número de seguimiento se mostrará en la página de seguimiento cuando el proveedor lo facilite y el administrador lo registre. No hay seguimiento simulado.</p>
<p>No hay umbral de envío gratuito. Ponerlo sin conocer el porte sería asumir una pérdida desconocida.</p>`
  }
};

for (const [file, page] of Object.entries(legalPages)) {
  write(`pages/${file}`, layout({
    title: page.title,
    description: page.description,
    root: "../",
    path: `/pages/${file}`,
    page: file.replace(".html", ""),
    body: `<main id="contenido" class="page legal-copy">${page.body}</main>`
  }));
}

write("404.html", layout({
  title: "Página no encontrada | BRILLÉA BEAUTY",
  description: "Esa dirección no existe en BRILLÉA BEAUTY.",
  root: "./",
  path: "/404.html",
  robots: "noindex,nofollow",
  body: `<main id="contenido" class="page"><h1>No encontramos esa página</h1><p><a href="./index.html">Volver al inicio</a></p></main>`
}));

for (const product of catalog.products) {
  const cost = product.pricing.purchaseCostExVat != null
    ? `${product.pricing.purchaseCostExVat.toFixed(2).replace(".", ",")} € + IVA / ud`
    : "no confirmado";
  write(`productos/${product.slug}/index.html`, layout({
    title: `${product.name} | BRILLÉA BEAUTY`,
    description: product.shortDescription,
    root: "../../",
    path: `/productos/${product.slug}/`,
    page: "producto",
    product: product.slug,
    scripts: ["product-page.js"],
    body: `<main id="contenido" class="page">
    ${crumbs("../../", [
      { href: "../../index.html", label: "Inicio" },
      { href: "../../pages/catalogo.html", label: "Catálogo" },
      { label: product.name }
    ])}
    <div data-product>
      <article>
        <p class="eyebrow">${esc(product.category)}</p>
        <h1>${esc(product.name)}</h1>
        <p>${esc(product.description)}</p>
        <p class="status">No está a la venta. Precio de venta no fijado. Coste mayorista indexado: ${esc(cost)}. Envío no publicado.</p>
        <p>Nombre en el proveedor: ${esc(product.supplierProductName)}. Referencia: ${esc(product.supplier.productId)}.</p>
        <p><a href="${esc(product.supplier.url)}" rel="noopener noreferrer">Fuente del mayorista</a></p>
      </article>
    </div>
  </main>`
  }));
}

const urls = [
  "/",
  "/pages/catalogo.html",
  "/pages/categorias.html",
  "/pages/sobre-nosotros.html",
  "/pages/contacto.html",
  "/pages/faq.html",
  "/pages/envios.html",
  "/pages/devoluciones.html",
  "/pages/privacidad.html",
  "/pages/cookies.html",
  "/pages/terminos.html",
  "/pages/aviso-legal.html",
  ...catalog.products.map((product) => `/productos/${product.slug}/`)
];
const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((path) => `  <url><loc>${SITE}${path}</loc></url>`).join("\n")}
</urlset>
`;
write("sitemap.xml", sitemap);
console.log(`Páginas escritas: ${urls.length} URLs en el sitemap.`);
