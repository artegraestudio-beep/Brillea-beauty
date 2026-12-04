# Pruebas

Fecha: 4 de diciembre de 2026.

Leyenda: implementado, configurado, pendiente de credenciales, pendiente de verificación, probado.

| Prueba | Estado |
| --- | --- |
| Portada, catálogo, ficha, filtros, búsqueda y orden | Implementado. Probado en local con Chrome (ver más abajo) y con el test de que las páginas existen. |
| Variantes | Implementado. Los tonos no publicados no se inventan. Probado que el selector existe en la ficha generada. |
| Bolsa: alta, cantidad, quitar, total | Implementado. El total sale «no calculable» porque no hay PVP. Probado en el navegador. |
| Caja | Implementado. El botón de pago queda desactivado y el aviso lista los motivos. Probado: no se envía ningún pedido. |
| Pago Stripe y webhook | Implementado en `supabase/functions`. La firma HMAC está probada en `test/store.test.mjs`. El cobro real está pendiente de credenciales. No se ha marcado ningún pedido como pagado. |
| Registro de pedidos y panel | Implementado (SQL, RLS, `/admin`). Pendiente de credenciales: no hay proyecto Supabase en esta entrega, así que el panel se ha probado solo en el estado «sin configurar», sin pedidos de mentira. |
| Autenticación | Implementado con Supabase Auth. No hay contraseña en el repositorio. Pendiente de credenciales. La fuerza bruta la limita Supabase, no un hash en el navegador. |
| Transferencia y duplicados | Implementado. La regla `canTransfer` está probada: sin pago no sale, y un pedido ya enviado no se repite. La llamada a CJ no se ha ejecutado (no hay clave). |
| Seguimiento | Implementado. Sin URL de función, la página dice que no hay estado. Probado ese mensaje. |
| SEO | Implementado: canónicos, sitemap, robots, FAQ schema, sin Offer. Probado por el test que exige título y el sitemap de la ficha. |
| Responsive | Implementado con CSS mobile-first. Revisado a 390 px y a 1280 px en Chrome. |
| Legales | Implementado y leído en el navegador: aviso, privacidad, cookies, condiciones, devoluciones (14 días y la excepción del precinto), envíos. Los datos del titular siguen en PENDIENTE. |
| Seguridad del repositorio | Probado: el test recorre los archivos y no encuentra claves con forma de secreto. |
| GitHub Pages | Compatible (HTML estático y enlaces relativos). El despliegue de esta rama queda pendiente de merge. No se ha podido comprobar la URL pública de la rama. |
| Accesibilidad | Skip link, etiquetas, foco visible, contraste de texto sobre crema, `prefers-reduced-motion`. No hay una auditoría WCAG con herramienta de terceros en esta pasada: queda pendiente de verificación formal. |

## Automáticas

`node --test test/*.test.mjs` — 9 pruebas, todas en verde en esta máquina (Node 22). Cubren margen, comisión de ejemplo, firma de Stripe, estados de transferencia, catálogo sin datos inventados, packs cerrados, ausencia de secretos y existencia de las páginas legales.

## Navegador local

Servidor estático en el puerto 4173. Recorrido automático con Chrome el 4 de diciembre de 2026, escritorio 1280 px y móvil 390 px. Sin errores de JavaScript en ese recorrido.

- Portada: eslogan «Tu belleza. Tu luz.», aviso de lanzamiento controlado y tarjetas salidas del JSON.
- Catálogo: la búsqueda «brillo» deja 2 productos. El filtro Maquillaje reduce la lista.
- Ficha `producto.html?slug=brillo-magic-kiss`: título, texto «No está a la venta» y alta en la bolsa (contador a 1).
- Bolsa: la línea tiene cantidad. El total dice que no es calculable. Al quitar el producto, la bolsa queda vacía.
- Caja: el botón de pago está desactivado. El aviso dice que la bolsa está vacía, que faltan titular, verificación, envío y credenciales, y que rellenar el formulario no crea un pedido.
- Aviso legal: sigue la palabra PENDIENTE. Devoluciones: se lee el plazo de 14 días.
- `/admin`: el recuadro dice que Supabase no está configurado. No hay pedidos de ejemplo.
- Móvil: el botón Menú abre Catálogo y el resto de enlaces. En el prototipo esos enlaces desaparecían.

No se ha hecho un cobro real, ni un webhook contra Stripe, ni un alta en Supabase o en CJ. Esas piezas están escritas y su firma o sus reglas están en los tests, pero no hay credenciales en este entorno.
