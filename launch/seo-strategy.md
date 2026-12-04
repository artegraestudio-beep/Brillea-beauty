# SEO

Hecho en el sitio, sin trucos:

- Título y descripción propios en cada página.
- Canónicos hacia `https://artegraestudio-beep.github.io/Brillea-beauty/...`.
- Open Graph y Twitter Card con una imagen generada, no una foto de producto ajena.
- `sitemap.xml` con la portada, las páginas públicas y las ocho fichas. La caja, la bolsa, el seguimiento y el panel no se indexan.
- `robots.txt` señala el sitemap y cierra `/admin/`.
- Una ficha por carpeta (`/productos/brillo-magic-kiss/`), además de la búsqueda `?q=` en el catálogo.
- Imágenes con `alt` que dice que son un marcador, `loading="lazy"` en las tarjetas, ancho y alto declarados.
- Encabezados en orden, migas de pan, enlaces entre ficha, catálogo y legales.
- `OnlineStore` y `WebSite` con `SearchAction` en la portada. `FAQPage` en las preguntas.
- No hay `Product` ni `Offer` ni `AggregateRating`: no hay PVP, disponibilidad ni reseñas reales. Ponerlos sería un rich result falso.

Búsquedas a las que el texto responde sin rellenar de palabras clave: maquillaje online, comprar maquillaje, cosmética online, productos de belleza, maquillaje tendencia. «Maquillaje barato» y «maquillaje viral» aparecen solo si el texto lo puede sostener. Hoy no decimos que seamos baratos ni virales.

Cuando haya PVP, se añade `Offer` con el mismo importe que ve la persona, `priceCurrency: EUR` y disponibilidad acorde al stock real. Si el stock sigue siendo desconocido, no se pone `InStock`.

Search Console: da de alta la propiedad de la URL de GitHub Pages y envía el sitemap el día del despliegue. Es gratis.

Pinterest puede guardar las fichas. El texto alternativo ya explica que la imagen no es el producto; no hace falta otro archivo.
