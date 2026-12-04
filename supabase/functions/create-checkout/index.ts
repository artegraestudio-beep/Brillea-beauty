import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { cents, loadStore } from "../_shared/catalog.ts";
import { corsHeaders, ipHash, json } from "../_shared/http.ts";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const POSTAL = /^(?:0[1-9]|[1-4]\d|5[0-2])\d{3}$/;

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== "POST") return json(request, 405, { error: "Método no admitido." });
  if (!corsHeaders(request).get("Access-Control-Allow-Origin")) {
    return json(request, 403, { error: "Origen no permitido." });
  }

  const stripeKey = Deno.env.get("STRIPE_SECRET_KEY") || "";
  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  if (!stripeKey || !supabaseUrl || !serviceKey) {
    return json(request, 503, { error: "El cobro no está configurado. No se ha creado ningún pedido." });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return json(request, 400, { error: "El pedido no se entiende." });
  }
  if (body.honeypot) return json(request, 400, { error: "No se ha podido crear el pedido." });
  if (body.acceptTerms !== true) return json(request, 400, { error: "Hay que aceptar las condiciones." });

  const customer = body.customer as Record<string, string> | undefined;
  const items = Array.isArray(body.items) ? body.items : [];
  if (!customer || items.length === 0 || items.length > 8) {
    return json(request, 400, { error: "Faltan productos o hay demasiadas líneas." });
  }
  if (!EMAIL.test(customer.email || "") || !POSTAL.test(customer.postalCode || "") || customer.country !== "ES") {
    return json(request, 400, { error: "Revisa el correo, el código postal y el país. De momento solo España." });
  }
  for (const field of ["name", "phone", "address", "city", "province"]) {
    if (!customer[field] || String(customer[field]).length > 120) {
      return json(request, 400, { error: "Falta un dato de envío o es demasiado largo." });
    }
  }

  const idempotency = request.headers.get("Idempotency-Key") || "";
  if (!/^[0-9a-f-]{36}$/i.test(idempotency)) {
    return json(request, 400, { error: "Falta una clave de idempotencia." });
  }

  let store;
  try {
    store = await loadStore();
  } catch {
    return json(request, 503, { error: "No se ha podido leer el catálogo. No se ha creado el pedido." });
  }
  if (!store.config.commerceEnabled || store.config.launchMode) {
    return json(request, 409, { error: "La tienda sigue en lanzamiento controlado. No se cobra." });
  }

  const merged = new Map<string, { productId: string; variantId: string; qty: number }>();
  for (const raw of items) {
    const line = raw as { productId?: string; variantId?: string; qty?: number };
    const qty = Math.round(Number(line.qty));
    if (!line.productId || !line.variantId || qty < 1 || qty > 10) {
      return json(request, 400, { error: "Hay una línea de producto inválida." });
    }
    const key = `${line.productId}:${line.variantId}`;
    const current = merged.get(key);
    merged.set(key, { productId: line.productId, variantId: line.variantId, qty: (current?.qty || 0) + qty });
  }

  const priced = [];
  for (const line of merged.values()) {
    const product = store.catalog.products.find((item: { id: string }) => item.id === line.productId);
    const variant = product?.variants?.find((item: { id: string }) => item.id === line.variantId);
    if (!product || !variant || !product.purchasable || !product.legalVerified) {
      return json(request, 409, { error: "Un producto no está verificado para la venta." });
    }
    const unit = product.pricing?.salePriceInclVat;
    const shipping = product.pricing?.shippingCost;
    const flat = store.config.shipping?.flatRateInclVat;
    if (typeof unit !== "number" || (typeof shipping !== "number" && typeof flat !== "number")) {
      return json(request, 409, { error: "Falta el precio de venta o el envío. No se cobra un importe inventado." });
    }
    priced.push({
      productId: product.id,
      name: product.name,
      variantId: variant.id,
      variantName: variant.name,
      qty: line.qty,
      unitInclVat: unit,
      lineInclVat: Math.round(unit * line.qty * 100) / 100,
      purchaseExVat: product.pricing.purchaseCostExVat,
      shippingExVat: shipping,
      supplierProductId: product.supplier.productId,
      supplierUrl: product.supplier.url,
      cj: product.supplier.cj
    });
  }

  const goods = Math.round(priced.reduce((sum, line) => sum + line.lineInclVat, 0) * 100) / 100;
  const flatRate = store.config.shipping?.flatRateInclVat;
  const shippingInclVat = typeof flatRate === "number"
    ? flatRate
    : Math.round(priced.reduce((sum, line) => sum + Number(line.shippingExVat) * line.qty * 1.21, 0) * 100) / 100;
  const total = Math.round((goods + shippingInclVat) * 100) / 100;
  const amount = cents(total);
  if (amount < 50) return json(request, 400, { error: "El importe es demasiado bajo para cobrarlo." });

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const hash = await ipHash(request);
  const dayAgo = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const { count } = await admin.from("orders").select("id", { count: "exact", head: true }).eq("customer_email", customer.email.toLowerCase()).gte("created_at", dayAgo);
  if ((count || 0) >= 5) return json(request, 429, { error: "Hay demasiados intentos con este correo. Prueba más tarde." });

  const { data: existing } = await admin.from("orders").select("id, public_ref, stripe_checkout_url, payment_status").eq("idempotency_key", idempotency).maybeSingle();
  if (existing?.stripe_checkout_url && existing.payment_status !== "paid") {
    return json(request, 200, { url: existing.stripe_checkout_url, publicRef: existing.public_ref, reused: true });
  }

  const publicRef = `BB-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const orderId = crypto.randomUUID();
  const storeUrl = (Deno.env.get("PUBLIC_STORE_URL") || "").replace(/\/$/, "");
  const params = new URLSearchParams();
  params.set("mode", "payment");
  params.set("success_url", `${storeUrl}/pages/seguimiento.html?session_id={CHECKOUT_SESSION_ID}`);
  params.set("cancel_url", `${storeUrl}/pages/checkout.html?cancelado=1`);
  params.set("customer_email", customer.email);
  params.set("client_reference_id", orderId);
  params.set("metadata[order_id]", orderId);
  params.set("metadata[public_ref]", publicRef);
  priced.forEach((line, index) => {
    params.set(`line_items[${index}][quantity]`, String(line.qty));
    params.set(`line_items[${index}][price_data][currency]`, "eur");
    params.set(`line_items[${index}][price_data][unit_amount]`, String(cents(line.unitInclVat)));
    params.set(`line_items[${index}][price_data][product_data][name]`, line.name.slice(0, 120));
  });
  if (shippingInclVat > 0) {
    const index = priced.length;
    params.set(`line_items[${index}][quantity]`, "1");
    params.set(`line_items[${index}][price_data][currency]`, "eur");
    params.set(`line_items[${index}][price_data][unit_amount]`, String(cents(shippingInclVat)));
    params.set(`line_items[${index}][price_data][product_data][name]`, "Envío");
  }

  const stripeResponse = await fetch("https://api.stripe.com/v1/checkout/sessions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${stripeKey}`,
      "Content-Type": "application/x-www-form-urlencoded",
      "Idempotency-Key": idempotency,
      "Stripe-Version": "2024-11-20.acacia"
    },
    body: params
  });
  const session = await stripeResponse.json();
  if (!stripeResponse.ok || !session.url || !session.id) {
    return json(request, 502, { error: "Stripe no ha abierto la sesión de pago. No se da el pedido por pagado." });
  }

  const { error } = await admin.from("orders").insert({
    id: orderId,
    public_ref: publicRef,
    status: "pending_payment",
    payment_status: "unpaid",
    payment_provider: "stripe",
    stripe_session_id: session.id,
    stripe_checkout_url: session.url,
    amount_total_cents: amount,
    currency: "eur",
    customer_name: customer.name,
    customer_email: customer.email.toLowerCase(),
    customer_phone: customer.phone,
    shipping: {
      address: customer.address,
      address2: customer.address2 || "",
      postalCode: customer.postalCode,
      city: customer.city,
      province: customer.province,
      country: "ES"
    },
    items: priced,
    totals: { goodsInclVat: goods, shippingInclVat, totalInclVat: total },
    idempotency_key: idempotency,
    marketing_opt_in: body.marketing === true,
    ip_hash: hash
  });
  if (error) return json(request, 500, { error: "No se ha podido guardar el pedido. No vuelvas a pagar si Stripe ya mostró un importe: escribe a la tienda con la hora del intento." });

  await admin.from("order_events").insert({
    order_id: orderId,
    actor: "create-checkout",
    action: "checkout_created",
    detail: { publicRef, amount }
  });

  return json(request, 200, { url: session.url, publicRef });
});
