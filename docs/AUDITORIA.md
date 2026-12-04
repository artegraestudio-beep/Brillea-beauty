# Auditoría inicial

Fecha: 4 de diciembre de 2026. Rama publicada: `main`, commit `ca9592f`. URL: https://artegraestudio-beep.github.io/Brillea-beauty/

La rama `Dev` no tenía cambios respecto a `main`.

## Qué había

Un único `index.html` con CSS y JavaScript incrustados, más `README.md` y `README.txt`.

Funcionaba de verdad:

- Marca BRILLÉA BEAUTY, eslogan «Tu belleza, tu luz» y cierre «España · Unión Europea».
- Paleta crema, nude y lila, títulos en Georgia.
- Portada con hero, filtros (Todos, Maquillaje, Cuidado facial, Accesorios), ocho tarjetas y tres promesas: selección cuidada, compra transparente, atención cercana.
- Bolsa lateral con contador, alta, borrado y total.
- Aviso honesto de que era una demostración y de que la compra no estaba activada.
- Maquetación que se apila en móvil. El menú, en cambio, desaparecía por debajo de 850 px y no había otra forma de llegar a las secciones.

No había, y el propio README lo decía: pagos, pedidos, proveedores, páginas legales, PWA ni panel.

Los ocho productos y sus precios (8,90 €, 14,90 €, etc.) eran ejemplos. No se han reutilizado como precios de venta.

## Qué se ha conservado

- El eslogan, el hero y las tres promesas, con un texto que ya no promete una compra abierta.
- Las tres categorías, ahora alimentadas por el JSON.
- La palabra «bolsa» y el contador.
- El aviso de que todavía no se vende, más explícito.
- La copia del prototipo en `legacy/index-prototipo.html`.

## Qué se ha sustituido

El catálogo ficticio. En su lugar hay ocho referencias de Coperma Boutique con la fuente, el grado de evidencia y el coste solo cuando el texto publicado lo permite. El botón ya no dice que la compra se activará en abstracto: explica qué falta.
