import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { corsHeaders, ipHash, json } from "../_shared/http.ts";

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== "POST") return json(request, 405, { error: "Método no admitido." });
  if (!corsHeaders(request).get("Access-Control-Allow-Origin")) return json(request, 403, { error: "Origen no permitido." });

  const body = await request.json().catch(() => ({}));
  const email = String(body.email || "").trim().toLowerCase();
  const publicRef = String(body.publicRef || "").trim().toUpperCase();
  if (!email || !publicRef) return json(request, 400, { error: "Faltan la referencia o el correo." });

  const admin = createClient(Deno.env.get("SUPABASE_URL") || "", Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "", { auth: { persistSession: false } });
  const hash = await ipHash(request);
  const hourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await admin.from("lookup_attempts").select("id", { count: "exact", head: true }).eq("ip_hash", hash).gte("created_at", hourAgo);
  if ((count || 0) >= 10) return json(request, 429, { error: "Demasiadas consultas. Espera un rato." });
  await admin.from("lookup_attempts").insert({ ip_hash: hash });

  const { data: order } = await admin.from("orders").select("public_ref, customer_email, payment_status, fulfillment_status, tracking_number, tracking_url").eq("public_ref", publicRef).maybeSingle();
  if (!order || order.customer_email !== email) {
    return json(request, 404, { error: "No hay un pedido con esos datos." });
  }
  return json(request, 200, {
    publicRef: order.public_ref,
    paymentStatus: order.payment_status,
    fulfillmentStatus: order.fulfillment_status,
    trackingNumber: order.tracking_number,
    trackingUrl: order.tracking_url
  });
});
