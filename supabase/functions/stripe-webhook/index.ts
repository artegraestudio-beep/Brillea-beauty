import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { verifyStripeSignature } from "../_shared/stripe.ts";

Deno.serve(async (request) => {
  if (request.method !== "POST") return new Response("Método no admitido", { status: 405 });
  const secret = Deno.env.get("STRIPE_WEBHOOK_SECRET") || "";
  const payload = await request.text();
  const header = request.headers.get("stripe-signature") || "";
  const verified = await verifyStripeSignature(payload, header, secret);
  if (!verified.ok) return new Response(verified.reason, { status: 400 });

  const event = JSON.parse(payload);
  const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", {
    auth: { persistSession: false }
  });
  const session = event.data?.object;
  if (!session?.id) return new Response("sin objeto", { status: 400 });

  const { data: order } = await admin.from("orders").select("*").eq("stripe_session_id", session.id).maybeSingle();
  if (!order && event.type !== "charge.refunded") return new Response("pedido no encontrado", { status: 404 });

  if (event.type === "checkout.session.completed" || event.type === "checkout.session.async_payment_succeeded") {
    if (session.client_reference_id && session.client_reference_id !== order.id) {
      return new Response("referencia no coincide", { status: 400 });
    }
    if (session.payment_status !== "paid") {
      await admin.from("order_events").insert({ order_id: order.id, actor: "stripe-webhook", action: "payment_pending", detail: { type: event.type } });
      return new Response("pendiente", { status: 200 });
    }
    if (String(session.currency || "").toLowerCase() !== "eur" || Number(session.amount_total) !== Number(order.amount_total_cents)) {
      await admin.from("orders").update({ payment_status: "failed", status: "cancelled" }).eq("id", order.id).eq("payment_status", "unpaid");
      await admin.from("order_events").insert({
        order_id: order.id,
        actor: "stripe-webhook",
        action: "amount_mismatch",
        detail: { amount: session.amount_total, expected: order.amount_total_cents }
      });
      return new Response("importe no coincide", { status: 200 });
    }
    if (order.payment_status === "paid") return new Response("ya pagado", { status: 200 });
    await admin.from("orders").update({
      payment_status: "paid",
      status: "paid",
      paid_at: new Date().toISOString(),
      stripe_payment_intent: typeof session.payment_intent === "string" ? session.payment_intent : null
    }).eq("id", order.id);
    await admin.from("order_events").insert({ order_id: order.id, actor: "stripe-webhook", action: "payment_confirmed", detail: { type: event.type } });
    return new Response("ok", { status: 200 });
  }

  if (event.type === "checkout.session.expired" || event.type === "checkout.session.async_payment_failed") {
    if (order.payment_status === "unpaid") {
      await admin.from("orders").update({ payment_status: "failed", status: "cancelled" }).eq("id", order.id);
      await admin.from("order_events").insert({ order_id: order.id, actor: "stripe-webhook", action: event.type, detail: {} });
    }
    return new Response("ok", { status: 200 });
  }

  if (event.type === "charge.refunded") {
    const intent = session.payment_intent;
    const { data: paid } = await admin.from("orders").select("*").eq("stripe_payment_intent", intent).maybeSingle();
    if (!paid) return new Response("sin pedido", { status: 200 });
    const full = Number(session.amount_refunded) >= Number(session.amount);
    await admin.from("orders").update({
      payment_status: full ? "refunded" : "partially_refunded",
      status: full ? "refunded" : paid.status
    }).eq("id", paid.id);
    await admin.from("order_events").insert({
      order_id: paid.id,
      actor: "stripe-webhook",
      action: "refund",
      detail: { amountRefunded: session.amount_refunded, full }
    });
    return new Response("ok", { status: 200 });
  }

  return new Response("ignorado", { status: 200 });
});
