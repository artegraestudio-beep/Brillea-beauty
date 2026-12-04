# Arquitectura

## Cómo se edita sin compilar

Los textos de producto, los packs, las promociones, el titular y la configuración pública están en `data/`. Las páginas legales son HTML que se puede abrir y pegar en un chat. Los colores están al principio de `assets/css/styles.css`. La guía paso a paso es [EDITAR-CON-CHATGPT.md](EDITAR-CON-CHATGPT.md).

`node scripts/render-pages.mjs` solo rehace las carpetas `productos/` y el sitemap. Con `--paginas` también reescribe la portada y las páginas de texto: no lo uses si acabas de editar esos HTML a mano.

No hay CDN de Tailwind. La hoja de estilos es el archivo que se edita. Un CDN avisaría a un tercero en cada visita, y una compilación obligaría a quien solo quiere cambiar una frase a instalar Node.

## Decisión de hosting

Se mantiene **GitHub Pages**, que ya sirve el repositorio y no tiene cuota mensual. El sitio es HTML, CSS y JavaScript estático, con enlaces relativos, así que funciona tanto en `https://artegraestudio-beep.github.io/Brillea-beauty/` como en un dominio propio apuntando a la raíz.

No se usa Next.js. Añadiría un paso de compilación y no aporta, en este caso, nada que el HTML estático no cubra. Netlify y Vercel también tienen planes gratuitos, pero obligarían a cambiar de host sin ganar un servidor propio: los webhooks seguirían necesitando otro servicio.

No hay Tailwind en el navegador. Un CDN de Tailwind pesa de más y llama a un tercero. El diseño está en `assets/css/styles.css`, con la misma paleta del prototipo. Tampoco se cargan fuentes de Google: en Europa eso es un envío de IP a un tercero, y la tipografía del sistema (Georgia / Palatino) ya era la de la marca.

## Qué puede recordar la web estática

| Dato | Dónde vive | Límite honesto |
| --- | --- | --- |
| Bolsa | `localStorage` de ese navegador | Se pierde al borrar datos del sitio. No hay stock reservado. |
| Borrador de la caja | `sessionStorage` | No sale del dispositivo. |
| Pedidos | Supabase, solo tras desplegar las funciones | Si el proyecto gratis lleva una semana sin uso, Supabase lo pausa. |
| Pagos | Stripe, vía webhook | Volver a la tienda no marca el pedido como pagado. |

## Datos y acceso

Supabase en el plan Free, proyecto en una región de la UE (Fráncfort). Límites publicados en https://supabase.com/pricing y en la guía de pausa (https://supabase.com/docs/guides/platform/free-project-pausing), leídos el 4 de diciembre de 2026:

- 0 USD al mes, máximo dos proyectos activos.
- 500 MB de base de datos, 1 GB de ficheros, 5 GB de egress, 50.000 usuarios activos al mes.
- 500.000 invocaciones de Edge Functions. Por encima del cupo, el plan Free no está pensado para seguir facturando uso: hay que subir de plan. Ver https://supabase.com/docs/guides/functions/pricing.
- El proyecto se pausa tras una semana con poca actividad. Un proyecto pausado no recibe webhooks: un pago podría cobrarse y no registrarse. Hay que reactivarlo o, cuando el volumen lo justifique, pasar al plan de pago, que sí tiene cuota mensual. Esa cuota no es obligatoria para empezar; sí lo es para evitar la pausa si la tienda no recibe visitas.

La clave anónima puede estar en `data/config.json`: es pública por diseño. La clave `service_role`, la clave secreta de Stripe y el secreto del webhook solo van a los secretos de Supabase. La migración `supabase/migrations/20261204180000_orders.sql` quita a `anon` el acceso a pedidos y exige `app_metadata.role = admin` para leerlos. Un disparador impide que el administrador marque un pago o una transferencia a mano.

## Funciones

| Función | Quién la llama | Qué hace |
| --- | --- | --- |
| `create-checkout` | La caja, sin usuario | Recalcula precios desde el JSON público, crea el pedido impagado y abre Stripe. |
| `stripe-webhook` | Stripe | Comprueba la firma y el importe. Solo entonces pone el pedido en pagado. |
| `checkout-status` | La vuelta de Stripe | Dice si el servidor ya tiene el pago. No lo da por bueno ella sola. |
| `track-order` | Seguimiento | Con referencia y correo, devuelve estado y tracking. No devuelve la dirección. |
| `transfer-order` | Admin con JWT | Si el pago está confirmado y no se transfirió antes, prepara el alta manual o llama a CJ con `payType` 3 (crear sin cobrar el saldo). |

## Estructura

```text
index.html, manifest, sw.js, robots, sitemap
assets/css, assets/js, assets/products, assets/icons
data/products.json y el resto de JSON
pages/          legales, catálogo, caja, seguimiento
productos/      una carpeta por ficha, generada
admin/          panel con otro CSS
supabase/       migración y funciones
backend/        reglas puras cubiertas por tests
docs/, launch/, legacy/
```

`node scripts/render-pages.mjs` regenera el HTML de las fichas y el sitemap a partir del JSON. El catálogo no se copia en otro fichero.
