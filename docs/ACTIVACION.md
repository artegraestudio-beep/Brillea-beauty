# Activación comercial

No cobres mientras quede una casilla abierta. El software no sustituye el alta fiscal ni el expediente del cosmético.

## Identidad

- [ ] Razón social real en el aviso legal, la privacidad y las condiciones
- [ ] NIF
- [ ] Domicilio
- [ ] Correo que alguien lee
- [ ] Teléfono
- [ ] Datos registrales, si la forma jurídica lo exige
- [ ] Alta censal (036/037) antes de comprar en Coperma
- [ ] Decisión consciente sobre autónomos o sociedad y su coste, que no es el de esta web

## Producto

- [ ] Persona responsable en la UE por cada cosmético
- [ ] CPNP antes de la puesta en el mercado
- [ ] Etiqueta INCI, lote, función, precauciones y texto en español
- [ ] Muestra recibida y comparada con la ficha
- [ ] Coste de producto reconfirmado dentro de la cuenta mayorista (el de BB001 tiene un conflicto 0,56 / 0,58)
- [ ] Porte unitario por escrito
- [ ] Plazo máximo que estés dispuesto a prometer
- [ ] `legalVerified` y `purchasable` solo en lo que cumpla lo anterior
- [ ] PVP con IVA incluido, con el margen calculado en el panel (objetivo interno 65 % sobre base sin IVA, después de producto, envío y comisión)
- [ ] Fotos propias o licencia de uso. Los SVG actuales son marcadores

## Dinero

- [ ] Stripe en modo prueba, webhook firmado, pedido que pasa a pagado solo con el evento
- [ ] Un reembolso de prueba reflejado en `charge.refunded`
- [ ] Claves live solo al final, fuera del repositorio
- [ ] `commerceEnabled: true` y `launchMode: false` en `data/config.json`
- [ ] Páginas regeneradas y desplegadas

## Operación

- [ ] Usuario admin con `app_metadata.role = admin` y altas públicas desactivadas
- [ ] Proyecto Supabase en la UE y alguien atento a los avisos de pausa
- [ ] Un pedido de prueba transferido: hoja manual guardada, o alta CJ sin cargo y pagada por ti a conciencia
- [ ] Seguimiento visible para el cliente con referencia y correo
- [ ] Política de desistimiento leída: el precinto intacto se puede devolver; no excluyas todos los cosméticos

## Lo que esta entrega no cierra

- [ ] OSS si vendes a otros países de la UE por encima del umbral
- [ ] Factura electrónica y serie de facturas
- [ ] Seguro y canal de retirada de producto
- [ ] Muestras pagadas al mayorista
