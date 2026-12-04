# BRILLÉA BEAUTY

Tienda de maquillaje para España, en español y en euros, preparada para publicarse en GitHub Pages sin cuota mensual. El cobro sigue cerrado: faltan el titular legal, la verificación cosmética y las cuentas de Stripe y Supabase.

La primera versión, un escaparate de una sola página, se conserva en [`legacy/index-prototipo.html`](legacy/index-prototipo.html). La identidad (nombre, «Tu belleza, tu luz», paleta nude y lila, promesa de selección, transparencia y cercanía) sigue en la portada.

## Qué hay ahora

- Catálogo leído de [`data/products.json`](data/products.json). Ocho referencias con fuente, coste mayorista cuando consta, y sin precio de venta, stock ni reseñas.
- Fichas, búsqueda, filtros, bolsa en el navegador, caja y seguimiento.
- Páginas legales de España: aviso legal, privacidad, cookies, condiciones, devoluciones (14 días) y envíos.
- PWA, sitemap, robots y datos estructurados sin ofertas falsas.
- Cobro con Stripe Checkout y webhook firmado, en funciones de Supabase que hay que desplegar.
- Panel en `/admin` con Supabase Auth y políticas de fila. No tiene contraseña en el código.
- Botón «Transferir pedido al proveedor»: si no hay API de CJ, prepara el pedido y no simula el envío.

## Arranque local

Hace falta un servidor estático. Abrir el HTML como archivo local rompe los módulos y el catálogo.

```bash
python3 -m http.server 4173
```

Abre `http://127.0.0.1:4173/`. En GitHub Pages la ruta del proyecto ya funciona con enlaces relativos: `https://artegraestudio-beep.github.io/Brillea-beauty/`.

Pruebas:

```bash
node --test test/*.test.mjs
```

## Documentación

| Documento | Para qué |
| --- | --- |
| [docs/AUDITORIA.md](docs/AUDITORIA.md) | Qué había y qué se ha conservado |
| [docs/ARQUITECTURA.md](docs/ARQUITECTURA.md) | Hosting, datos y límites del plan gratis |
| [docs/PRODUCTOS.md](docs/PRODUCTOS.md) | Investigación y por qué no se vende todavía |
| [docs/PROVEEDORES.md](docs/PROVEEDORES.md) | Coperma, CJ, Zendrop y AliExpress |
| [docs/PAGOS.md](docs/PAGOS.md) | Comisiones de Stripe y PayPal |
| [docs/CONFIGURACION.md](docs/CONFIGURACION.md) | Alta de cada servicio |
| [docs/ACTIVACION.md](docs/ACTIVACION.md) | Lista para poder cobrar |
| [docs/PRUEBAS.md](docs/PRUEBAS.md) | Qué se ha probado y qué no |
| [docs/INFORME-FINAL.md](docs/INFORME-FINAL.md) | Informe de esta entrega |
| [docs/EDITAR-CON-CHATGPT.md](docs/EDITAR-CON-CHATGPT.md) | Qué archivo pegar en ChatGPT para cada cambio |
| [launch/](launch/) | Guiones, calendario y SEO |

Los datos del vendedor marcados como `PENDIENTE` no son reales. No los sustituyas por inventados.
