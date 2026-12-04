# Configuración

Orden recomendado. Nada de esto se puede terminar desde el repositorio: hacen falta tus cuentas.

## 1. GitHub Pages

El sitio ya está preparado para la raíz del repositorio.

1. En el repositorio, Settings → Pages → Deploy from branch → `main` → `/ (root)`.
2. La URL del proyecto es https://artegraestudio-beep.github.io/Brillea-beauty/
3. No añadas un secreto al repositorio. `.env` está en `.gitignore`. La plantilla es `.env.example`.
4. Un dominio propio es opcional y de pago en el registrador. Mientras no exista, la dirección gratuita es la de arriba. Si lo conectas, cambia `siteUrl` en `data/config.json` y regenera las páginas (`node scripts/render-pages.mjs`) para los canónicos y el sitemap.

## 2. Supabase

1. Crea una organización en el plan Free y un proyecto en una región de la UE (Fráncfort). https://supabase.com/pricing
2. Authentication → Providers → Email. Desactiva el alta pública. Si se queda abierta, cualquiera podría crear un usuario; aun así no vería pedidos sin el rol admin, pero no hace falta dejar la puerta.
3. SQL Editor: pega `supabase/migrations/20261204180000_orders.sql` y ejecútalo.
4. Crea tu usuario (Authentication → Add user) y, en el SQL Editor:

```sql
update auth.users
set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
where email = 'tu-correo-real';
```

5. Instala la CLI si quieres desplegar desde tu máquina: https://supabase.com/docs/guides/cli
6. `supabase login` y `supabase link --project-ref TU_REF`
7. Secretos, nunca en Git:

```bash
supabase secrets set \
  ALLOWED_ORIGIN=https://artegraestudio-beep.github.io \
  PUBLIC_STORE_URL=https://artegraestudio-beep.github.io/Brillea-beauty \
  STRIPE_SECRET_KEY=... \
  STRIPE_WEBHOOK_SECRET=... \
  SUPABASE_ANON_KEY=... \
  CJ_API_KEY=...
```

`SUPABASE_URL` y `SUPABASE_SERVICE_ROLE_KEY` los inyecta Supabase en las funciones. La clave anónima del secreto es la misma que verá el navegador.

8. Despliega:

```bash
supabase functions deploy create-checkout --no-verify-jwt
supabase functions deploy stripe-webhook --no-verify-jwt
supabase functions deploy track-order --no-verify-jwt
supabase functions deploy checkout-status --no-verify-jwt
supabase functions deploy transfer-order
```

`transfer-order` sí debe verificar el JWT.

9. En `data/config.json` (se puede commitear: no lleva secretos):

- `supabase.url` y `supabase.anonKey`
- `functions.createCheckout`, `trackOrder` y `checkoutStatus` con las URL `https://TU_REF.supabase.co/functions/v1/...`

El panel llama a `transfer-order` por el cliente de Supabase, no por una URL suelta.

10. Si el proyecto se pausa por inactividad, los webhooks fallan. Reactívalo desde el panel de Supabase. Avisan por correo antes, según su documentación.

## 3. Stripe

1. Alta en https://stripe.com (España, EUR). La tarifa estándar no tiene cuota mensual; las comisiones están en [PAGOS.md](PAGOS.md).
2. Modo prueba primero. La clave secreta va al secreto `STRIPE_SECRET_KEY`. La clave publicable, si la quieres anotar, va a `payments.stripePublishableKey`. El cobro redirige a Stripe y no necesita la clave publicable en el navegador.
3. Developers → Webhooks → endpoint `https://TU_REF.supabase.co/functions/v1/stripe-webhook`
4. Eventos: `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired`, `charge.refunded`.
5. El secreto de firma va a `STRIPE_WEBHOOK_SECRET`.
6. Prueba con la tarjeta `4242 4242 4242 4242` en modo test. El pedido debe seguir impagado hasta que el evento llegue. La página de vuelta no basta.
7. Cuando todo cuadre, repite las claves en modo live y revisa la activación legal. No pongas la tienda en live con `commerceEnabled` todavía en false.

## 4. Catálogo vendible

En `data/products.json`, solo después de ver etiqueta, CPNP o la documentación que te entregue el mayorista, y un porte real:

- `legalVerified: true`
- `purchasable: true`
- `pricing.salePriceInclVat` en euros, IVA incluido
- `pricing.shippingCost` sin IVA, o bien `shipping.flatRateInclVat` en `data/config.json`

Luego `node scripts/render-pages.mjs`. En `data/config.json`, `commerceEnabled: true` y `launchMode: false` solo si el aviso legal ya no dice PENDIENTE.

Sustituye los PENDIENTE de `data/legal.json` y de las páginas en `scripts/render-pages.mjs` (aviso, privacidad, condiciones, contacto) y vuelve a generar.

## 5. CJ, si lo usas

1. Cuenta en https://cjdropshipping.com
2. Clave de API según https://developers.cjdropshipping.com/en/api/start/apikey.html
3. Secreto `CJ_API_KEY`. Opcional: `CJ_LOGISTIC_NAME` y `CJ_FROM_COUNTRY_CODE`.
4. En el producto, `supplier.cj.vid` o `supplier.cj.sku`.
5. El botón crea el pedido sin pagar el saldo. El pago al proveedor lo haces tú en CJ, después de ver el coste.

## 6. Probar un pedido de punta a punta

1. Con un producto de prueba marcado vendible y un PVP de prueba claramente temporal.
2. Añadir a la bolsa, caja, Stripe en modo test.
3. Comprobar en Supabase que `payment_status` pasa a `paid` solo tras el webhook.
4. Entrar en `/admin`, abrir el pedido y pulsar transferir.
5. Sin CJ, debe quedar `ready_manual` y enseñar la hoja. Con CJ, `submitted` y un id, sin cargo automático.
6. Guardar un número de seguimiento y verlo en la página de seguimiento con el correo y la referencia.

## 7. Activar

Sigue [ACTIVACION.md](ACTIVACION.md). Hasta el último punto, deja `launchMode` en true.
