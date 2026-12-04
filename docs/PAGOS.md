# Pagos

Ninguna pasarela de las comparadas es gratis del todo. No tienen cuota mensual en su tarifa estándar y sí cobran por operación. Cifras leídas el 4 de diciembre de 2026. Stripe y PayPal pueden cambiarlas: manda su página.

## Stripe

Fuente: https://stripe.com/en-es/pricing

| Concepto | Importe |
| --- | --- |
| Alta y cuota mensual en la tarifa estándar | 0 € |
| Tarjeta estándar del Espacio Económico Europeo | 1,5 % + 0,25 € |
| Tarjeta premium del EEE | 2,8 % + 0,25 € |
| Tarjeta del Reino Unido | 2,5 % + 0,25 € |
| Tarjeta internacional | 3,15 % + 0,25 € |
| Conversión de divisa | + 2 % |
| Disputa recibida | 20 € |
| Liquidación estándar | sin coste en la página de precios |

El ejemplo de 100 € con tarjeta estándar del EEE son 1,75 € de comisión, antes del IVA que Stripe repercuta en su factura. La tienda cobra en EUR para no sumar el 2 % de conversión.

Se elige Stripe Checkout, no un Payment Link fijo. Un enlace de pago está atado a un importe creado en el panel y no representa una bolsa con varias líneas ni guarda el pedido antes de cobrar. Checkout se crea en el servidor con los precios del JSON, no con los que mande el navegador.

El pedido queda `unpaid` hasta el webhook `checkout.session.completed` o `checkout.session.async_payment_succeeded`, con `payment_status = paid`, divisa `eur` e importe idéntico. Si no coincide, no se marca pagado.

## PayPal

Fuente: https://www.paypal.com/es/business/paypal-business-fees (actualización indicada en la página: 4 de noviembre de 2026).

| Concepto | Importe |
| --- | --- |
| Cuota mensual de recibir un pago comercial | no figura una cuota fija en esa tabla |
| Transacción comercial nacional (resto de casos) | 2,90 % + 0,35 € |
| Pagador también en el EEE | sin recargo internacional |
| Pagador en el Reino Unido | + 1,29 % |
| Resto de mercados | + 1,99 % |

En 100 € nacionales, la comisión de la tabla es 3,25 €, más cara que la tarjeta estándar de Stripe. PayPal sirve como segunda vía, pero esta entrega no abre un botón de PayPal que capture el dinero en el navegador: eso marcaría el pago sin un webhook nuestro. Cuando haga falta, se añade una función equivalente a `create-checkout` y su webhook. La clave de cliente, si se pone en `data/config.json`, es pública; el secreto, no.

## Qué no se hace

- No se da el pago por confirmado al volver de la pasarela.
- No se ponen claves secretas en JavaScript.
- No se ofrece contrareembolso.
- El panel no puede cambiar `payment_status`: lo impide el disparador de Postgres.
