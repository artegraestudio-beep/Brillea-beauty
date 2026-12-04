// Reglas de pedido: sin pago confirmado no hay transferencia.
const RETRYABLE = new Set(["not_started", "failed", "ready_manual", "blocked"]);
const IN_PROGRESS = new Set(["submitting", "submitted", "confirmed", "confirmed_manual"]);

export function canTransfer(order) {
  if (!order || order.payment_status !== "paid") {
    return { ok: false, reason: "El pago no está confirmado por el webhook." };
  }
  if (IN_PROGRESS.has(order.supplier_status)) {
    return { ok: false, reason: "Este pedido ya está transferido o la transferencia está en curso." };
  }
  if (!RETRYABLE.has(order.supplier_status)) {
    return { ok: false, reason: "El estado logístico no permite una transferencia." };
  }
  return { ok: true };
}

export function paymentFromCheckoutSession(session, order) {
  if (!session || session.object !== "checkout.session") {
    return { ok: false, reason: "El evento no es una sesión de Checkout." };
  }
  if (session.payment_status !== "paid") {
    return { ok: false, reason: "Stripe todavía no marca la sesión como pagada.", status: session.payment_status };
  }
  if (String(session.currency || "").toLowerCase() !== "eur") {
    return { ok: false, reason: "La divisa no es EUR." };
  }
  if (Number(session.amount_total) !== Number(order.amount_total_cents)) {
    return { ok: false, reason: "El importe pagado no coincide con el pedido." };
  }
  if (session.client_reference_id && session.client_reference_id !== order.id) {
    return { ok: false, reason: "La referencia del pedido no coincide." };
  }
  return { ok: true, paymentStatus: "paid" };
}
