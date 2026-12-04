// Panel privado. Sin Supabase solo explica cómo configurarlo: no inventa pedidos.
import { grossMarginPercent, paypalDomesticCommercialFee, stripeStandardEeaFee } from "../assets/js/pricing.js";

const root = "../";
const config = await fetch(`${root}data/config.json`).then((response) => response.json());
const setup = document.querySelector("#setup");
const login = document.querySelector("#login");
const app = document.querySelector("#app");
const loginStatus = document.querySelector("#login-status");

function money(value) {
  if (typeof value !== "number" || !Number.isFinite(value)) return "No calculable";
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(value);
}

function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[char]));
}

if (!config.supabase?.url || !config.supabase?.anonKey) {
  setup.hidden = false;
  setup.innerHTML = `<p>Supabase no está configurado. Este panel no muestra pedidos de ejemplo.</p>
  <p>Rellena <code>data/config.json</code> con la URL y la clave anónima, aplica la migración y despliega las funciones. La guía está en <code>docs/CONFIGURACION.md</code>.</p>`;
} else {
  const { createClient } = await import("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.49.8/+esm");
  const client = createClient(config.supabase.url, config.supabase.anonKey);
  const { data: sessionData } = await client.auth.getSession();
  if (sessionData.session) await openApp(client, sessionData.session);
  else login.hidden = false;

  document.querySelector("#login-form").addEventListener("submit", async (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    loginStatus.textContent = "Comprobando…";
    const { data: signed, error } = await client.auth.signInWithPassword({ email: data.email, password: data.password });
    if (error || signed.user?.app_metadata?.role !== "admin") {
      if (signed?.session) await client.auth.signOut();
      loginStatus.textContent = "Correo, contraseña o permiso de administrador incorrectos. No se abre el panel.";
      return;
    }
    login.hidden = true;
    await openApp(client, signed.session);
  });

  document.querySelector("#logout").addEventListener("click", async () => {
    await client.auth.signOut();
    location.reload();
  });
}

async function openApp(client, session) {
  if (session.user.app_metadata?.role !== "admin") {
    setup.hidden = false;
    setup.textContent = "La cuenta no tiene el rol admin en app_metadata. No se cargan pedidos.";
    await client.auth.signOut();
    return;
  }
  app.hidden = false;
  document.querySelector("#logout").hidden = false;
  const [{ data: orders, error }, catalog, promotions] = await Promise.all([
    client.from("orders").select("*").order("created_at", { ascending: false }),
    fetch(`${root}data/products.json`).then((response) => response.json()),
    fetch(`${root}data/promotions.json`).then((response) => response.json())
  ]);
  if (error) {
    setup.hidden = false;
    setup.textContent = "No se han podido leer los pedidos. Revisa la política de seguridad y el rol admin.";
    return;
  }
  const list = orders || [];
  renderSummary(list);
  renderOrders(list, client);
  renderProducts(catalog);
  renderCustomers(list);
  renderSuppliers(catalog);
  renderPromos(promotions);
  renderMargin();
  renderConfig();
  document.querySelectorAll("[data-tab]").forEach((button) => {
    button.addEventListener("click", () => {
      document.querySelectorAll("[data-tab]").forEach((item) => item.setAttribute("aria-selected", item === button ? "true" : "false"));
      document.querySelectorAll("[data-panel]").forEach((panel) => {
        panel.hidden = panel.dataset.panel !== button.dataset.tab;
      });
    });
  });
}

function renderSummary(orders) {
  const paid = orders.filter((order) => order.payment_status === "paid" || order.payment_status === "partially_refunded");
  const revenue = paid.reduce((sum, order) => sum + order.amount_total_cents, 0) / 100;
  const pending = orders.filter((order) => order.payment_status === "unpaid").length;
  const ticket = paid.length ? revenue / paid.length : null;
  let purchase = 0;
  let purchaseKnown = true;
  let shipping = 0;
  for (const order of paid) {
    for (const item of order.items || []) {
      if (typeof item.purchaseExVat !== "number" || typeof item.shippingExVat !== "number") purchaseKnown = false;
      else {
        purchase += item.purchaseExVat * item.qty;
        shipping += item.shippingExVat * item.qty;
      }
    }
  }
  const fee = paid.length ? stripeStandardEeaFee(revenue) : null;
  const net = revenue / 1.21;
  const margin = purchaseKnown && fee != null && paid.length
    ? grossMarginPercent({ saleInclVat: revenue, vatRate: 0.21, purchaseExVat: purchase, shippingExVat: shipping, otherVariableExVat: fee })
    : null;
  document.querySelector('[data-panel="resumen"]').innerHTML = `<div class="metrics">
    <article class="panel"><span>Facturación cobrada, IVA incluido</span><b>${esc(money(paid.length ? revenue : 0))}</b></article>
    <article class="panel"><span>Pedidos pagados</span><b>${paid.length}</b></article>
    <article class="panel"><span>Ticket medio cobrado</span><b>${esc(paid.length ? money(ticket) : "Sin pedidos")}</b></article>
    <article class="panel"><span>Cajas sin pagar</span><b>${pending}</b></article>
    <article class="panel"><span>Coste de producto (sin IVA)</span><b>${purchaseKnown ? esc(money(purchase)) : "Incompleto"}</b></article>
    <article class="panel"><span>Envío de proveedor (sin IVA)</span><b>${purchaseKnown ? esc(money(shipping)) : "Incompleto"}</b></article>
    <article class="panel"><span>Comisión Stripe estimada, tarjeta estándar EEE</span><b>${esc(fee == null ? "Sin pedidos" : money(fee))}</b></article>
    <article class="panel"><span>Margen bruto estimado</span><b>${margin == null ? "No calculable" : `${margin} %`}</b></article>
  </div>
  <p>La facturación no es beneficio. El margen usa la base sin IVA (${esc(money(paid.length ? net : 0))} en estos pedidos) menos producto, envío y la comisión estimada de 1,5 % + 0,25 €. La comisión real está en Stripe, no aquí. No hay visitas, así que no hay tasa de conversión de la tienda: solo pedidos iniciados frente a pagados (${orders.length ? Math.round((paid.length / orders.length) * 100) : 0} % de los pedidos creados).</p>`;
}

function renderOrders(orders, client) {
  const host = document.querySelector('[data-panel="pedidos"]');
  if (!orders.length) {
    host.innerHTML = "<p>No hay pedidos. Una lista vacía es el estado real, no un fallo de la pantalla.</p>";
    return;
  }
  host.innerHTML = `<label>Estado de pago
    <select id="filter-pay"><option value="">Todos</option><option>unpaid</option><option>paid</option><option>failed</option><option>refunded</option><option>partially_refunded</option></select>
  </label>
  <label>Logística
    <select id="filter-ship"><option value="">Todas</option><option>unfulfilled</option><option>processing</option><option>shipped</option><option>cancelled</option><option>return_requested</option><option>returned</option></select>
  </label>
  <div id="order-table"></div><div id="order-detail"></div>`;
  const draw = () => {
    const filter = document.querySelector("#filter-pay").value;
    const shipFilter = document.querySelector("#filter-ship").value;
    const rows = orders.filter((order) => (!filter || order.payment_status === filter) && (!shipFilter || order.fulfillment_status === shipFilter));
    document.querySelector("#order-table").innerHTML = `<table>
      <thead><tr><th>Referencia</th><th>Fecha</th><th>Cliente</th><th>Total</th><th>Pago</th><th>Logística</th><th>Proveedor</th></tr></thead>
      <tbody>${rows.map((order) => `<tr>
        <td><button class="quiet" type="button" data-order="${esc(order.id)}">${esc(order.public_ref)}</button></td>
        <td>${esc(new Date(order.created_at).toLocaleString("es-ES"))}</td>
        <td>${esc(order.customer_name)}</td>
        <td>${esc(money(order.amount_total_cents / 100))}</td>
        <td>${esc(order.payment_status)}</td>
        <td>${esc(order.fulfillment_status)}</td>
        <td>${esc(order.supplier_status)}</td>
      </tr>`).join("")}</tbody></table>`;
  };
  host.addEventListener("change", draw);
  host.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-order]");
    if (!button) return;
    const order = orders.find((item) => item.id === button.dataset.order);
    const { data: events } = await client.from("order_events").select("*").eq("order_id", order.id).order("created_at", { ascending: false });
    document.querySelector("#order-detail").innerHTML = detailHtml(order, events || []);
  });
  host.addEventListener("click", async (event) => {
    const transfer = event.target.closest("[data-transfer]");
    const saveRef = event.target.closest("[data-save-ref]");
    const saveShip = event.target.closest("[data-save-ship]");
    const detail = document.querySelector("#order-detail");
    if (transfer) {
      transfer.disabled = true;
      const { data, error } = await client.functions.invoke("transfer-order", { body: { orderId: transfer.dataset.transfer, action: "transfer" } });
      detail.insertAdjacentHTML("afterbegin", `<p>${esc(error?.message || data?.message || data?.error || "Sin respuesta")}</p>`);
      if (data?.publicUrls) {
        detail.insertAdjacentHTML("beforeend", data.publicUrls.map((url) => `<p><a href="${esc(url)}" rel="noopener noreferrer">Abrir ficha del proveedor</a></p>`).join(""));
      }
    }
    if (saveRef) {
      const reference = document.querySelector("#supplier-ref").value;
      const { data, error } = await client.functions.invoke("transfer-order", { body: { orderId: saveRef.dataset.saveRef, action: "record_reference", supplierReference: reference } });
      detail.insertAdjacentHTML("afterbegin", `<p>${esc(error?.message || data?.message || data?.error || "Sin respuesta")}</p>`);
    }
    if (saveShip) {
      const { error } = await client.from("orders").update({
        tracking_number: document.querySelector("#tracking-number").value,
        tracking_url: document.querySelector("#tracking-url").value,
        fulfillment_status: document.querySelector("#fulfillment").value,
        admin_note: document.querySelector("#admin-note").value
      }).eq("id", saveShip.dataset.saveShip);
      detail.insertAdjacentHTML("afterbegin", `<p>${esc(error ? error.message : "Seguimiento guardado. El pago no se ha modificado.")}</p>`);
    }
  });
  draw();
}

function detailHtml(order, events) {
  const items = (order.items || []).map((item) => `<li>${esc(item.qty)} × ${esc(item.name)} (${esc(item.variantName || "")})</li>`).join("");
  const ship = order.shipping || {};
  return `<article class="panel">
    <h2>${esc(order.public_ref)}</h2>
    <p>${esc(order.customer_name)} · ${esc(order.customer_email)} · ${esc(order.customer_phone || "")}</p>
    <p>${esc(ship.address || "")} ${esc(ship.address2 || "")}, ${esc(ship.postalCode || "")} ${esc(ship.city || "")}, ${esc(ship.province || "")}</p>
    <ul>${items}</ul>
    <p>Pago: ${esc(order.payment_status)}. Proveedor: ${esc(order.supplier_status)}. Referencia proveedor: ${esc(order.supplier_reference || "—")}</p>
    <button type="button" data-transfer="${esc(order.id)}" ${order.payment_status === "paid" ? "" : "disabled"}>Transferir pedido al proveedor</button>
    <label>Referencia que te dé el mayorista <input id="supplier-ref" maxlength="80"></label>
    <button type="button" data-save-ref="${esc(order.id)}">Guardar referencia manual</button>
    <div class="grid-2">
      <label>Número de seguimiento <input id="tracking-number" value="${esc(order.tracking_number || "")}"></label>
      <label>URL de seguimiento <input id="tracking-url" value="${esc(order.tracking_url || "")}"></label>
      <label>Estado logístico
        <select id="fulfillment">
          ${["unfulfilled", "processing", "shipped", "cancelled", "return_requested", "returned"].map((status) => `<option ${status === order.fulfillment_status ? "selected" : ""}>${status}</option>`).join("")}
        </select>
      </label>
      <label>Nota interna <textarea id="admin-note">${esc(order.admin_note || "")}</textarea></label>
    </div>
    <button type="button" data-save-ship="${esc(order.id)}">Guardar seguimiento</button>
    <h3>Historial</h3>
    <ul>${events.map((event) => `<li>${esc(new Date(event.created_at).toLocaleString("es-ES"))} · ${esc(event.actor)} · ${esc(event.action)}</li>`).join("") || "<li>Sin eventos.</li>"}</ul>
  </article>`;
}

function renderProducts(catalog) {
  document.querySelector('[data-panel="productos"]').innerHTML = `<p>El catálogo vive en <code>data/products.json</code>. Esta pantalla no lo modifica: en una web estática un cambio de producto es un cambio en el repositorio.</p>
  <table><thead><tr><th>Id</th><th>Nombre</th><th>A la venta</th><th>Legal</th><th>Coste</th><th>PVP</th><th>CJ</th></tr></thead>
  <tbody>${catalog.products.map((product) => `<tr>
    <td>${esc(product.id)}</td><td>${esc(product.name)}</td>
    <td>${product.purchasable ? "sí" : "no"}</td>
    <td>${product.legalVerified ? "sí" : "no"}</td>
    <td>${esc(money(product.pricing.purchaseCostExVat))}</td>
    <td>${esc(money(product.pricing.salePriceInclVat))}</td>
    <td>${product.supplier.cj?.vid || product.supplier.cj?.sku ? "sí" : "no"}</td>
  </tr>`).join("")}</tbody></table>`;
}

function renderCustomers(orders) {
  const byEmail = new Map();
  for (const order of orders) {
    const current = byEmail.get(order.customer_email) || { email: order.customer_email, name: order.customer_name, count: 0 };
    current.count += 1;
    byEmail.set(order.customer_email, current);
  }
  const rows = [...byEmail.values()];
  document.querySelector('[data-panel="clientes"]').innerHTML = rows.length
    ? `<table><thead><tr><th>Nombre</th><th>Correo</th><th>Pedidos</th></tr></thead><tbody>${rows.map((row) => `<tr><td>${esc(row.name)}</td><td>${esc(row.email)}</td><td>${row.count}</td></tr>`).join("")}</tbody></table>`
    : "<p>No hay clientes. Salen de los pedidos reales, no de una lista de ejemplo.</p>";
}

function renderSuppliers(catalog) {
  const supplier = catalog.supplierSummary || {};
  document.querySelector('[data-panel="proveedores"]').innerHTML = `<p>${esc(supplier.name || "Sin ficha")}. ${esc(supplier.model || "")}</p>
  <p>${esc(supplier.addressPublished || "")} · ${esc(supplier.phonePublished || "")}</p>
  <p><a href="${esc(supplier.url || "#")}" rel="noopener noreferrer">Ficha pública del mayorista</a></p>
  <p>La transferencia automática a CJ solo ocurre si cada línea del pedido tiene vid o sku y existe la clave en Supabase. Si no, el botón deja la hoja de pedido y no llama a nadie.</p>`;
}

function renderPromos(promotions) {
  const list = promotions.promotions || [];
  document.querySelector('[data-panel="promos"]').innerHTML = `<p>${esc(promotions.note || "")}</p>
  <ul>${list.map((promo) => `<li>${esc(promo.name)} · ${promo.enabled ? "activa" : "apagada"} · acaba ${esc(promo.endsAt)} · ${esc(promo.reasonDisabled || "")}</li>`).join("")}</ul>
  <p>Para cambiar una promoción edita data/promotions.json. No se enciende sola al recargar la página.</p>`;
}

function renderMargin() {
  const host = document.querySelector('[data-panel="margen"]');
  host.innerHTML = `<p>La fórmula es ((precio sin IVA − producto − envío − otros costes) / precio sin IVA) × 100. El objetivo del 65 % no se da por cumplido: falta el envío.</p>
  <form id="margin-form" class="grid-2">
    <label>PVP con IVA <input name="sale" type="number" min="0" step="0.01" required></label>
    <label>Producto sin IVA <input name="purchase" type="number" min="0" step="0.01" required></label>
    <label>Envío sin IVA <input name="shipping" type="number" min="0" step="0.01" required></label>
    <label>Otros costes sin IVA <input name="other" type="number" min="0" step="0.01" value="0"></label>
    <button type="submit">Calcular</button>
  </form>
  <p id="margin-result"></p>`;
  host.querySelector("#margin-form").addEventListener("submit", (event) => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(event.currentTarget).entries());
    const sale = Number(data.sale);
    const margin = grossMarginPercent({
      saleInclVat: sale,
      vatRate: 0.21,
      purchaseExVat: Number(data.purchase),
      shippingExVat: Number(data.shipping),
      otherVariableExVat: Number(data.other)
    });
    const stripe = stripeStandardEeaFee(sale);
    const paypal = paypalDomesticCommercialFee(sale);
    host.querySelector("#margin-result").textContent = margin == null
      ? "No se puede calcular."
      : `Margen bruto ${margin} %. Comisión estimada si el PVP se cobra con tarjeta estándar del EEE: ${money(stripe)} (Stripe) o ${money(paypal)} (PayPal nacional). No está restada salvo que la pongas en otros costes.`;
  });
}

function renderConfig() {
  document.querySelector('[data-panel="config"]').innerHTML = `<ul>
    <li>Comercio activo: ${config.commerceEnabled ? "sí" : "no"}</li>
    <li>Lanzamiento controlado: ${config.launchMode ? "sí" : "no"}</li>
    <li>Pago configurado en el navegador: ${config.payments.stripePublishableKey ? "hay clave publicable" : "no"}</li>
    <li>Función de cobro: ${config.functions.createCheckout ? "URL puesta" : "vacía"}</li>
    <li>Las claves secretas no se leen aquí. Viven en Supabase, no en este repositorio.</li>
  </ul>`;
}
