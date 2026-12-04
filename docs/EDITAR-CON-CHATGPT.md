# Editar BRILLÉA con ChatGPT

La tienda es HTML, CSS y JavaScript normal. No hay que instalar nada para cambiar un texto, un precio o un color. GitHub Pages vuelve a publicar solo cuando subes el archivo a la rama `main`.

No pegues claves secretas en el chat. Las de Stripe, el webhook y la clave `service_role` de Supabase no van en ningún archivo del repositorio. La guía de esas cuentas es [CONFIGURACION.md](CONFIGURACION.md).

## Qué archivo se toca

| Quieres | Archivo | Qué más |
| --- | --- | --- |
| Añadir, quitar o reescribir un producto | `data/products.json` | Nada más. El catálogo y la ficha leen ese archivo. |
| Cambiar un coste o dejar un PVP | El objeto `pricing` de ese producto, en el mismo JSON | Si pones `salePriceInclVat`, es el precio con IVA. No lo inventes si no conoces el envío. |
| Datos del titular (nombre, NIF, correo, domicilio) | `data/legal.json` | La web los coloca donde el HTML dice `data-legal`. Sustituye la palabra PENDIENTE. |
| Encender o apagar la venta | `data/config.json` | `commerceEnabled` y `launchMode`. Solo cuando el checklist de activación esté cubierto. |
| URL de Supabase y clave anónima | `data/config.json`, bloques `supabase` y `functions` | La clave anónima es pública. La otra, no. |
| Un pack | `data/packs.json` | Siguen apagados mientras falten precios. |
| Una promoción con fecha | `data/promotions.json` | `enabled: true` solo con fecha real. No se reinicia al entrar. |
| Un texto de portada, legales, envíos o ayuda | El HTML de esa página (`index.html`, `pages/aviso-legal.html`, etc.) | Edita ese HTML. No hace falta el script. |
| Un color, una letra, un margen | `assets/css/styles.css`, el bloque `:root` del principio | Ejemplo: `--lilac` es el lila. |
| El panel de gestión | `admin/index.html` y `admin/admin.js` | No guardes ahí una contraseña. |

Las fotos de producto son dibujos en `assets/products/BB001.svg` y siguientes. Puedes sustituir el archivo por un SVG o un WebP con el mismo nombre y la misma ruta en el JSON. No subas una foto que no tengas derecho a usar.

## Por qué no hay un compilador de Tailwind

El encargo citaba Tailwind. Aquí los estilos están en `assets/css/styles.css`, con clases legibles (`.hero`, `.card`, `.button`). Así puedes pegar la hoja en ChatGPT y ver el cambio sin instalar Node ni llamar a un CDN en cada visita. Un CDN de Tailwind enviaría la IP del visitante a un tercero, y una hoja compilada se queda corta en cuanto añades una clase nueva. Si quieres una clase concreta, pídesela a ChatGPT dentro de `styles.css`.

## Añadir un producto

1. Abre `data/products.json`.
2. Copia un producto entero, desde su `{` hasta el `}` anterior a la coma.
3. Cámbiale `id` (BB009, sin repetir), `slug` (sin espacios ni tildes: `brillo-nuevo`), `name` y los textos.
4. Deja `purchasable` en false, `legalVerified` en false, `stock` en null y `salePriceInclVat` en null hasta que tengas etiqueta, porte y precio de verdad.
5. No añadas `reviews` ni un número de ventas.
6. Sube el archivo como se indica abajo.

La ficha se abre en `pages/producto.html?slug=brillo-nuevo`. Las carpetas `productos/nombre/` son copias para buscadores de los ocho primeros. Si quieres una igual para el nuevo, copia la carpeta de otro producto y cambia el `data-product="slug"` y el texto visible, o en tu ordenador ejecuta `node scripts/render-pages.mjs` (sin `--paginas`: así no machaca las páginas que hayas editado a mano).

## Cómo pegarlo en ChatGPT

1. Abre el archivo en GitHub o en tu editor y copia todo el contenido.
2. En el chat, escribe qué quieres y pega el archivo. Ejemplo: «En este products.json cambia el nombre comercial de BB003 a Colorete rosa y no toques los precios ni las fuentes. Devuélveme el archivo completo.»
3. Pide el archivo entero, no un trozo. Si ChatGPT resume con «el resto igual», no lo subas: se pierde el catálogo.
4. Sustituye el archivo local por la respuesta. Comprueba que el JSON sigue abriendo (una coma de más lo rompe) y que no han aparecido reseñas, stock o una clave secreta.
5. Si el cambio es de varios archivos, hazlo de uno en uno.

## Cómo se vuelve a publicar

1. Entra en https://github.com/artegraestudio-beep/Brillea-beauty
2. Abre el archivo, pulsa el lápiz, pega el contenido nuevo y confirma en la rama `main`.
3. O, si usas el escritorio de GitHub o git: guarda el archivo, haz commit y `git push` a `main`.
4. Settings → Pages debe seguir en «Deploy from a branch», rama `main`, carpeta `/ (root)`.
5. Espera un minuto y recarga https://artegraestudio-beep.github.io/Brillea-beauty/ con el caché limpio (Ctrl+F5). El service worker a veces enseña la versión anterior un momento.

No subas `.env`. No marques `commerceEnabled: true` en el mismo cambio en el que todavía pone PENDIENTE el NIF.
