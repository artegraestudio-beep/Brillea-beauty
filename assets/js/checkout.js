// Caja. No marca un pago; solo llama al servidor si está configurado.
import { readCart } from "./cart.js";
import { loadCatalog } from "./catalog.js";
import { cartTotals } from "./pricing.js";
import { esc, loadJson, qs, rootOf } from "./util.js";

const root = rootOf();
const form = qs("[data-checkout]");
const notice = qs("[data-checkout-notice]");
const [catalog, config, provinces] = await Promise.all([
  loadCatalog(root),
  loadJson(root, "data/config.json"),
  loadJson(root, "data/provinces.json")
]);

const provinceList = qs("#provincias");
if (provinceList) {
  provinceList.innerHTML = provinces.map((name) => `<option value="${esc(name)}"></option>`).join("");
}

const cart = readCart();
const totals = cartTotals(cart.items, catalog.products, null, config.shipping.flatRateInclVat);
const blockers = [];
if (!cart.items.length) blockers.push("La bolsa está vacía.");
if (cart.items.some((item) => catalog.products.find((product) => product.id === item.productId)?.purchasable !== true)) {
  blockers.push("Hay productos que todavía no se pueden vender. La investigación no basta para cobrarlos.");
}
if (!config.commerceEnabled || config.launchMode) blockers.push(config.launchModeReason);
if (!config.functions.createCheckout) blockers.push("Falta la URL de la función que crea el cobro. Sin ella no hay pedido ni pago.");
if (config.shipping.flatRateInclVat == null && catalog.products.some((product) => product.pricing.shippingCost == null)) {
  blockers.push("No hay una tarifa de envío verificada. No cobramos un porte inventado.");
}

if (notice) {
  notice.innerHTML = `<ul>${blockers.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
    <p>Rellenar este formulario no crea un pedido. El pedido solo existe cuando la función de servidor lo registra y Stripe confirma el pago con un webhook firmado.</p>`;
}

if (new URLSearchParams(location.search).get("cancelado") === "1" && notice) {
  notice.insertAdjacentHTML("afterbegin", "<p>Has vuelto sin completar el pago. El pedido, si se había creado, sigue impagado hasta que Stripe lo confirme.</p>");
}

const submit = qs("[data-pay]");
if (submit) submit.disabled = blockers.length > 0;

const draftKey = "brillea.checkout.draft";
try {
  const draft = JSON.parse(sessionStorage.getItem(draftKey) || "null");
  if (draft && form) {
    Object.entries(draft).forEach(([key, value]) => {
      const field = form.elements.namedItem(key);
      if (field && "value" in field && key !== "company_website") field.value = value;
    });
  }
} catch {
  /* El borrador es solo una ayuda local. */
}

form?.addEventListener("input", () => {
  const data = Object.fromEntries(new FormData(form).entries());
  delete data.company_website;
  sessionStorage.setItem(draftKey, JSON.stringify(data));
});

form?.addEventListener("submit", async (event) => {
  event.preventDefault();
  const status = qs("[data-checkout-status]");
  if (blockers.length) {
    if (status) status.textContent = "La caja está cerrada. No se ha enviado ningún pedido.";
    return;
  }
  const data = Object.fromEntries(new FormData(form).entries());
  if (data.company_website) return;
  if (!form.reportValidity()) return;
  if (status) status.textContent = "Conectando con el servidor de pedidos…";
  submit.disabled = true;
  try {
    const response = await fetch(config.functions.createCheckout, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Idempotency-Key": crypto.randomUUID()
      },
      body: JSON.stringify({
        items: cart.items,
        customer: {
          name: data.name,
          email: data.email,
          phone: data.phone,
          address: data.address,
          address2: data.address2,
          postalCode: data.postalCode,
          city: data.city,
          province: data.province,
          country: "ES"
        },
        acceptTerms: data.accept === "on",
        marketing: data.marketing === "on",
        honeypot: data.company_website || ""
      })
    });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok || !payload.url) {
      if (status) status.textContent = payload.error || "El servidor no ha creado el pedido. No se ha marcado ningún pago.";
      submit.disabled = false;
      return;
    }
    sessionStorage.removeItem(draftKey);
    location.href = payload.url;
  } catch {
    if (status) status.textContent = "No hay conexión con el servidor de pedidos. El pedido no se ha registrado.";
    submit.disabled = false;
  }
});
