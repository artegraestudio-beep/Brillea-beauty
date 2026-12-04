// Seguimiento por referencia y correo. No inventa estados.
import { esc, loadJson, qs, rootOf } from "./util.js";

const root = rootOf();
const config = await loadJson(root, "data/config.json");
const form = qs("[data-track]");
const status = qs("[data-track-status]");

const params = new URLSearchParams(location.search);
const sessionId = params.get("session_id");
if (sessionId && config.functions.checkoutStatus && status) {
  status.textContent = "Consultando el estado del pago. Esta página no da el pago por confirmado solo por haber vuelto de la pasarela.";
  try {
    const response = await fetch(config.functions.checkoutStatus, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId })
    });
    const payload = await response.json();
    if (!response.ok) {
      status.textContent = payload.error || "No se ha podido consultar el pago.";
    } else {
      status.textContent = payload.paymentStatus === "paid"
        ? `Pago confirmado por el servidor. Referencia ${payload.publicRef}.`
        : `El servidor todavía no tiene el pago como confirmado (${payload.paymentStatus || "pendiente"}). Si acabas de pagar, espera a que Stripe avise al webhook.`;
    }
  } catch {
    status.textContent = "No se ha podido consultar el estado. No asumimos que el pago se haya realizado.";
  }
} else if (sessionId && status) {
  status.textContent = "Has vuelto desde la pasarela, pero la consulta de estado no está configurada. Esto no significa que el pago esté hecho.";
}

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(form).entries());
  if (!config.functions.trackOrder) {
    if (status) status.textContent = "El seguimiento todavía no está conectado a la base de datos. No hay un estado que mostrar.";
    return;
  }
  if (status) status.textContent = "Buscando…";
  try {
    const response = await fetch(config.functions.trackOrder, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: data.email, publicRef: data.ref })
    });
    const payload = await response.json();
    if (!response.ok) {
      if (status) status.textContent = payload.error || "No se ha encontrado un pedido con esos datos.";
      return;
    }
    const box = qs("[data-track-result]");
    if (box) {
      box.innerHTML = `<dl class="facts">
        <div><dt>Referencia</dt><dd>${esc(payload.publicRef)}</dd></div>
        <div><dt>Pago</dt><dd>${esc(payload.paymentStatus)}</dd></div>
        <div><dt>Preparación</dt><dd>${esc(payload.fulfillmentStatus)}</dd></div>
        <div><dt>Seguimiento</dt><dd>${payload.trackingNumber ? esc(payload.trackingNumber) : "Todavía no hay número."}</dd></div>
      </dl>`;
    }
    if (status) status.textContent = "Estado leído del servidor.";
  } catch {
    if (status) status.textContent = "No hay conexión con el servidor de pedidos.";
  }
});
