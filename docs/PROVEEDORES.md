# Proveedores

Comparación para España, con lo que cada uno publica. Un alta gratuita no es lo mismo que una automatización gratuita.

## Coperma Boutique (el de los costes de esta investigación)

- Mayorista en Málaga, no un dropship de una pieza.
- Hay que ser profesional (Modelo 036 o 037). Eso implica un alta fiscal. La cuota de autónomos o el coste de una sociedad no es cero; consúltala en la Seguridad Social o en Hacienda. No la invento aquí.
- El pack se paga antes de vender, así que hace falta tesorería. Choca con la idea de no comprar stock.
- No se ha visto API pública para crear pedidos.
- A favor: operador en España y marca que ellos presentan como española (D'Donna). La documentación cosmética hay que pedirla igual.

Encaje: compras de prueba y, si el expediente es válido, reposición por packs. El botón del panel, con estas referencias, prepara la hoja de pedido y abre la ficha pública. No llama a Coperma.

## CJdropshipping (la vía de automatización sin cuota mensual)

Fuentes: documentación de API https://developers.cjdropshipping.com/en/api/api2/api/auth.html y https://developers.cjdropshipping.com/en/api/api2/api/shopping.html ; artículo propio sobre almacenes europeos https://cjdropshipping.com/blogs/dropshipping-knowledge/European-Dropshipping-Supplier (3 de junio de 2025 en otro texto de nichos). Es material del propio proveedor.

- Alta sin cuota mensual publicada en ese artículo. Se paga producto y envío por pedido.
- API v2: token con la clave de API, crear pedido en `createOrderV2`.
- `payType` 3 crea el pedido y no cobra el saldo. `payType` 2 lo cobraría solo. Esta tienda usa 3, para que puedas ver el coste antes de pagar a CJ. El antiguo `cjPayUrl` está marcado como obsoleto en la misma página.
- Hace falta `logisticName`. Si no está en los secretos, la función intenta `freightCalculate`. Si CJ no devuelve un transporte con precio, no crea el pedido.
- Almacenes que ellos citan en Europa (Alemania, Reino Unido, Países Bajos, Polonia, entre otros). Un plazo de «3-7 días» de su blog no se copia a la ficha: no hemos cotizado estas referencias, que ni siquiera tienen `vid`.
- Cosméticos: su propia guía dice que la documentación depende de cada producto. Sin CPNP y persona responsable, no se venden.

Encaje: cuando elijas un SKU de CJ con expediente, pones `supplier.cj.vid` o `sku` en el JSON. El botón entonces puede crear el pedido impagado en CJ. Hasta ese día, el botón no finge haberlo hecho.

La clave se crea en https://www.cjdropshipping.com/my.html#/authorize/API y se guarda como secreto `CJ_API_KEY`.

## Zendrop

Página de precios https://www.zendrop.com/pricing/ (contrastada con reseñas de noviembre de 2026 que citan la misma página).

- Plan Free a 0 USD: catálogo y soporte. El propio FAQ indica que la preparación automática de pedidos está en los planes de pago.
- Pro 49 USD al mes (399 USD al año). Plus 79 USD al mes (549 USD al año).
- Orientado a tiendas Shopify, Wix, TikTok Shop o ClickFunnels, no a esta web estática.

No encaja con «sin cuota mensual» si lo que se quiere es que el pedido salga solo.

## AliExpress

Sirve para mirar, no para este catálogo. No hay un SKU con precio, plazo y expediente comprobados en esta pasada. El riesgo de producto sin responsable europeo o de imitación es el motivo para dejarlo fuera.

## Qué queda automatizado de verdad

1. Con `vid`/`sku` y `CJ_API_KEY`: alta en CJ sin cargo al saldo, y registro de la respuesta.
2. Sin eso: hoja de pedido en el panel, enlace a la ficha del mayorista sin datos del cliente en la URL, y un campo para guardar la referencia cuando tú hagas el pedido.
3. No hay nivel intermedio inventado. No se abre una URL con el nombre o la dirección del cliente.
