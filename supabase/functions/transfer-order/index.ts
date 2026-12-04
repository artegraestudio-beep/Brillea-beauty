import { createClient } from "https://esm.sh/@supabase/supabase-js@2.49.8";
import { corsHeaders, json } from "../_shared/http.ts";

const CJ_TOKEN = "https://developers.cjdropshipping.com/api2.0/v1/authentication/getAccessToken";
const CJ_FREIGHT = "https://developers.cjdropshipping.com/api2.0/v1/logistic/freightCalculate";
const CJ_ORDER = "https://developers.cjdropshipping.com/api2.0/v1/shopping/order/createOrderV2";
const LOCKED = new Set(["submitting", "submitted", "confirmed", "confirmed_manual"]);
const RETRYABLE = new Set(["not_started", "failed", "ready_manual", "blocked"]);

type Line = {
  name: string;
  qty: number;
  supplierProductId?: string;
  supplierUrl?: string;
  variantName?: string;
  cj?: { vid?: string | null; sku?: string | null };
};

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response(null, { headers: corsHeaders(request) });
  if (request.method !== "POST") return json(request, 405, { error: "Método no admitido." });

  const supabaseUrl = Deno.env.get("SUPABASE_URL") || "";
  const anon = Deno.env.get("SUPABASE_ANON_KEY") || "";
  const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") || "";
  const authHeader = request.headers.get("Authorization") || "";
  const userClient = createClient(supabaseUrl, anon, { global: { headers: { Authorization: authHeader } }, auth: { persistSession: false } });
  const { data: userData, error: userError } = await userClient.auth.getUser();
  const user = userData.user;
  if (userError || !user || user.app_metadata?.role !== "admin") {
    return json(request, 403, { error: "Hace falta una sesión de administrador." });
  }

  const body = await request.json().catch(() => ({}));
  const orderId = String(body.orderId || "");
  const action = String(body.action || "transfer");
  if (!orderId) return json(request, 400, { error: "Falta el pedido." });

  const admin = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false } });
  const { data: order } = await admin.from("orders").select("*").eq("id", orderId).maybeSingle();
  if (!order) return json(request, 404, { error: "No existe ese pedido." });

  if (action === "record_reference") {
    const reference = String(body.supplierReference || "").trim();
    if (order.supplier_status !== "ready_manual") {
      return json(request, 409, { error: "Solo se guarda la referencia cuando el pedido está preparado para el alta manual." });
    }
    if (reference.length < 2 || reference.length > 80) {
      return json(request, 400, { error: "La referencia del proveedor no es válida." });
    }
    await admin.from("orders").update({
      supplier_reference: reference,
      supplier_status: "confirmed_manual"
    }).eq("id", order.id).eq("supplier_status", "ready_manual");
    await admin.from("order_events").insert({
      order_id: order.id,
      actor: user.email || user.id,
      action: "supplier_reference_saved",
      detail: { reference }
    });
    return json(request, 200, { supplierStatus: "confirmed_manual", message: "Referencia guardada. El mayorista no ha sido llamado por API." });
  }

  if (order.payment_status !== "paid") {
    return json(request, 409, { error: "El pago no está confirmado por el webhook. No se transfiere." });
  }
  if (LOCKED.has(order.supplier_status)) {
    return json(request, 409, { error: "Este pedido ya se transfirió o la transferencia está en curso." });
  }
  if (!RETRYABLE.has(order.supplier_status)) {
    return json(request, 409, { error: "El estado no permite transferir." });
  }

  const { data: locked } = await admin.from("orders").update({ supplier_status: "submitting" }).eq("id", order.id).in("supplier_status", [...RETRYABLE]).select("*").maybeSingle();
  if (!locked) return json(request, 409, { error: "Otro intento está tratando este pedido." });

  const lines = (locked.items || []) as Line[];
  const worksheet = {
    supplier: "Coperma Boutique, salvo que cada línea tenga vid o sku de CJ",
    lines: lines.map((line) => ({
      name: line.name,
      variant: line.variantName,
      qty: line.qty,
      supplierProductId: line.supplierProductId,
      supplierUrl: line.supplierUrl
    })),
    shipTo: locked.shipping,
    customerName: locked.customer_name,
    phone: locked.customer_phone,
    email: locked.customer_email,
    warning: "Estos datos solo se muestran dentro del panel. No se han puesto en una URL."
  };

  const readyForCj = lines.length > 0 && lines.every((line) => line.cj?.vid || line.cj?.sku);
  const apiKey = Deno.env.get("CJ_API_KEY") || "";
  if (!readyForCj || !apiKey) {
    await admin.from("orders").update({
      supplier_status: "ready_manual",
      supplier_response: {
        mode: "manual_worksheet",
        reason: !apiKey ? "No hay CJ_API_KEY." : "El catálogo no tiene vid ni sku de CJ en todas las líneas.",
        worksheet
      }
    }).eq("id", locked.id);
    await admin.from("order_events").insert({
      order_id: locked.id,
      actor: user.email || user.id,
      action: "manual_worksheet_ready",
      detail: { mode: "manual_worksheet" }
    });
    return json(request, 200, {
      mode: "manual_worksheet",
      supplierStatus: "ready_manual",
      worksheet,
      publicUrls: [...new Set(lines.map((line) => line.supplierUrl).filter(Boolean))],
      message: "El pedido no se ha enviado a ningún proveedor. Revisa el coste y créalo en la cuenta del mayorista. Después guarda aquí su referencia."
    });
  }

  try {
    const tokenResponse = await fetch(CJ_TOKEN, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ apiKey })
    });
    const tokenJson = await tokenResponse.json();
    const token = tokenJson?.data?.accessToken;
    if (!token) throw new Error(tokenJson?.message || "CJ no ha devuelto token");

    let logisticName = Deno.env.get("CJ_LOGISTIC_NAME") || "";
    if (!logisticName) {
      const freightResponse = await fetch(CJ_FREIGHT, {
        method: "POST",
        headers: { "Content-Type": "application/json", "CJ-Access-Token": token },
        body: JSON.stringify({
          startCountryCode: Deno.env.get("CJ_FROM_COUNTRY_CODE") || "CN",
          endCountryCode: "ES",
          products: lines.map((line) => ({ vid: line.cj?.vid || undefined, sku: line.cj?.sku || undefined, quantity: line.qty }))
        })
      });
      const freightJson = await freightResponse.json();
      const options = Array.isArray(freightJson?.data) ? freightJson.data : [];
      const priced = options.filter((option: { logisticName?: string; logisticPrice?: number }) => option.logisticName && typeof option.logisticPrice === "number");
      priced.sort((a: { logisticPrice: number }, b: { logisticPrice: number }) => a.logisticPrice - b.logisticPrice);
      logisticName = priced[0]?.logisticName || "";
      if (!logisticName) throw new Error(freightJson?.message || "CJ no ha devuelto un transporte con precio");
    }

    const ship = locked.shipping || {};
    const orderResponse = await fetch(CJ_ORDER, {
      method: "POST",
      headers: { "Content-Type": "application/json", "CJ-Access-Token": token },
      body: JSON.stringify({
        orderNumber: locked.public_ref,
        shippingCountryCode: "ES",
        shippingCountry: "Spain",
        shippingProvince: ship.province,
        shippingCity: ship.city,
        shippingAddress: ship.address,
        shippingAddress2: ship.address2 || "",
        shippingZip: ship.postalCode,
        shippingCustomerName: locked.customer_name,
        shippingPhone: locked.customer_phone || "",
        email: locked.customer_email,
        payType: 3,
        logisticName,
        fromCountryCode: Deno.env.get("CJ_FROM_COUNTRY_CODE") || "CN",
        products: lines.map((line) => ({ vid: line.cj?.vid || undefined, sku: line.cj?.sku || undefined, quantity: line.qty }))
      })
    });
    const created = await orderResponse.json();
    if (!orderResponse.ok || created?.success === false || created?.result === false) {
      throw new Error(created?.message || "CJ ha rechazado el pedido");
    }
    const cjOrderId = created?.data?.orderId || created?.data?.cjOrderId || null;
    await admin.from("orders").update({
      supplier_status: "submitted",
      supplier_reference: cjOrderId,
      supplier_response: {
        mode: "cj_create_only",
        payType: 3,
        note: "Pedido creado en CJ sin pagar el saldo. Hay que confirmar el coste y pagar en CJ.",
        logisticName,
        cjOrderId,
        response: created?.data || { message: created?.message || "ok" }
      }
    }).eq("id", locked.id);
    await admin.from("order_events").insert({
      order_id: locked.id,
      actor: user.email || user.id,
      action: "cj_order_created_unpaid",
      detail: { cjOrderId, logisticName }
    });
    return json(request, 200, {
      mode: "cj_create_only",
      supplierStatus: "submitted",
      cjOrderId,
      message: "CJ ha creado el pedido sin cobrarlo (payType 3). Confirma el coste en CJ y págalo allí. BRILLÉA no ha pagado al proveedor."
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Error desconocido";
    await admin.from("orders").update({
      supplier_status: "failed",
      supplier_response: { mode: "cj_error", message, worksheet }
    }).eq("id", locked.id);
    await admin.from("order_events").insert({
      order_id: locked.id,
      actor: user.email || user.id,
      action: "supplier_transfer_failed",
      detail: { message }
    });
    return json(request, 502, {
      error: "No se ha creado el pedido en CJ. Puedes reintentar. El pago del cliente no se ha tocado.",
      detail: message
    });
  }
});
