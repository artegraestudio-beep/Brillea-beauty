# Informe final — BRILLÉA BEAUTY

4 de diciembre de 2026. La tienda queda en el repositorio, lista para GitHub Pages. El cobro sigue apagado a propósito: faltan el titular y las cuentas, no un trozo de programa.

## Qué se ha conservado de la primera versión

La portada publicada en https://artegraestudio-beep.github.io/Brillea-beauty/ era un solo `index.html`. Se queda copiada en `legacy/index-prototipo.html`.

Siguen el nombre, el eslogan «Tu belleza, tu luz», la paleta crema, nude y lila, los títulos con serifa, las tres promesas (selección cuidada, compra transparente, atención cercana), las categorías Maquillaje, Cuidado facial y Accesorios, y la palabra «bolsa». El aviso de que todavía no se vende también sigue, ahora con el motivo concreto.

Se han retirado los ocho productos de ejemplo (8,90 €, 14,90 € y el resto) y el botón que solo mostraba una alerta. Esos precios no tenían fuente.

En el móvil, el menú ya no desaparece: hay un botón Menú. Eso se ha comprobado a 390 px.

## Qué está construido

La entrega del encargo, de la A a la N:

| | Dónde está |
| --- | --- |
| A. Auditoría | `docs/AUDITORIA.md` |
| B. Arquitectura | `docs/ARQUITECTURA.md` |
| C. Productos y proveedores | `docs/PRODUCTOS.md`, `docs/PROVEEDORES.md` |
| D. Catálogo | `data/products.json` |
| E. Tienda | `index.html`, `pages/`, `assets/` |
| F. Panel | `admin/` |
| G. Pagos | `supabase/functions/create-checkout`, `stripe-webhook`, `docs/PAGOS.md` |
| H. Pedidos | migración SQL, seguimiento, estados |
| I. Logística | `supabase/functions/transfer-order` |
| J. SEO | canónicos, sitemap, robots, fichas, FAQ schema, sin ofertas falsas |
| K. Lanzamiento | `launch/` |
| L. Documentación | `docs/`, incluido cómo editar con ChatGPT |
| M. Pruebas | `docs/PRUEBAS.md` y `test/store.test.mjs` |
| N. Activación | `docs/ACTIVACION.md` |

El catálogo tiene ocho referencias de Coperma Boutique (Málaga), con el coste solo cuando el texto publicado lo permite y con la fuente en cada ficha. No hay precio de venta, stock propio, reseñas ni margen: falta el porte y no se ha visto la etiqueta ni el CPNP. Por eso `purchasable` es false en todas. El objetivo del 65 % no se da por cumplido.

La caja no cobra. El botón está desactivado y el texto dice que un formulario no es un pedido. Cuando haya claves, Stripe Checkout se crea en el servidor con los precios del JSON, y el pedido solo pasa a pagado si el webhook firmado confirma importe y divisa. Volver del navegador no basta: esa regla está en el código y en un test.

El panel, sin Supabase, explica la configuración y no enseña ventas ficticias. Con la cuenta creada según `docs/CONFIGURACION.md` hay resumen (facturación separada del margen), pedidos, clientes sacados de esos pedidos, productos, proveedores, promociones, calculadora de margen y seguimiento. El botón «Transferir pedido al proveedor» exige pago confirmado y no repite un envío ya hecho. Sin clave de CJ deja la hoja de pedido dentro del panel y abre la ficha pública del mayorista, sin poner el nombre del cliente en la URL. Con clave y con `vid` o `sku`, llama a la API de CJ con `payType` 3: crea el pedido y no cobra el saldo. El pago al proveedor lo confirmas tú.

Los packs Glow, Essential y Full Makeup están definidos y apagados, sin un descuento inventado. La promoción de diciembre de 2026 tiene fecha real y está apagada. No hay temporizador que se reinicie ni opiniones fabricadas.

## Qué tienes que hacer tú

Nadie más puede crear estas cuentas. El orden está en `docs/CONFIGURACION.md` y la lista, en `docs/ACTIVACION.md`.

1. Poner en `data/legal.json` la razón social, el NIF, el domicilio y un correo que leas. Hoy dicen PENDIENTE.
2. Decidir el alta fiscal. Coperma pide Modelo 036 o 037. La cuota de autónomos o de una sociedad no es cero; no la cifra este informe.
3. Pedir a Coperma etiqueta, INCI, lote, persona responsable y CPNP, y una muestra. Reconfirmar el precio de BB001: el extracto dice 0,58 € y también 0,56 €.
4. Conseguir el porte por escrito. Sin eso no hay PVP honesto ni el 65 %.
5. Crear Supabase en una región de la UE, aplicar la migración, crear tu usuario con rol admin y desplegar las cinco funciones.
6. Crear Stripe en modo prueba, el webhook, y solo después las claves live. Van a los secretos de Supabase, nunca al repositorio.
7. Si usas CJ, la clave de API es otro secreto. Hasta entonces el botón no llama a CJ.
8. Cuando todo lo anterior esté, `commerceEnabled: true` y `launchMode: false` en `data/config.json`.

Para cambiar un texto después, sin programar: `docs/EDITAR-CON-CHATGPT.md`. Se pega el archivo, se sustituye y se sube a `main`. GitHub Pages republica solo.

## Qué no se ha fingido

- No hay pedidos guardados en el navegador haciéndose pasar por pedidos de la tienda.
- No hay API de proveedor inventada. Coperma no publica una. CJ está escrita según su documentación y no se ha ejecutado aquí.
- No hay reseñas, stock ni plazos de entrega.
- Las comisiones de Stripe (1,5 % + 0,25 € la tarjeta estándar del EEE, sin cuota mensual en la tarifa estándar) y de PayPal (2,90 % + 0,35 € el pago comercial nacional) salen de sus páginas de precios, leídas en diciembre de 2026. No son cero.
- Supabase Free se pausa tras una semana de poco uso. Un proyecto pausado no recibe el webhook. Está escrito en la arquitectura para que no te pille.

## Pruebas de esta entrega

Nueve pruebas automáticas en verde (`node --test test/*.test.mjs`): margen, firma de Stripe, estados de transferencia, catálogo sin datos inventados y páginas legales.

Chrome en local: portada, búsqueda, filtro, ficha, bolsa, caja cerrada, aviso legal, devoluciones, panel sin datos falsos y menú móvil. El detalle está en `docs/PRUEBAS.md`.

No se ha podido ejecutar un pago ni un alta de proveedor: en este entorno no están las claves, y no deben estar.
