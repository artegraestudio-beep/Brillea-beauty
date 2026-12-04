// Página de la bolsa: cantidades y total, si hay precio.
import { readCart, removeItem, setQty } from "./cart.js";
import { loadCatalog } from "./catalog.js";
import { cartTotals } from "./pricing.js";
import { esc, formatMoney, loadJson, qs, rootOf } from "./util.js";

const root = rootOf();
const catalog = await loadCatalog(root);
const config = await loadJson(root, "data/config.json");
const host = qs("[data-cart]");

function render() {
  const cart = readCart();
  if (!host) return;
  if (!cart.items.length) {
    host.innerHTML = `<p class="empty">Tu bolsa está vacía. <a href="${esc(root)}pages/catalogo.html">Ver el catálogo</a>.</p>`;
    return;
  }
  const totals = cartTotals(cart.items, catalog.products, null, config.shipping.flatRateInclVat);
  host.innerHTML = `<div class="stack">
    ${totals.details.map((line) => {
      const name = line.product ? line.product.name : "Producto no encontrado";
      const variant = line.product?.variants.find((item) => item.id === line.variantId);
      return `<article class="cart-row">
        <div>
          <h2>${esc(name)}</h2>
          <p class="meta">${esc(variant?.name || line.variantId)} · ${esc(line.reason || "precio no fijado")}</p>
        </div>
        <label>Cantidad
          <input data-qty type="number" min="1" max="10" value="${line.qty}" data-id="${esc(line.productId)}" data-variant="${esc(line.variantId)}">
        </label>
        <button class="button button-quiet" type="button" data-remove data-id="${esc(line.productId)}" data-variant="${esc(line.variantId)}">Quitar</button>
      </article>`;
    }).join("")}
    <p class="total">${totals.totalInclVat == null ? "Total no calculable: no hay precio de venta verificado ni tarifa de envío." : `Total ${formatMoney(totals.totalInclVat)} IVA incluido`}</p>
    <a class="button" href="${esc(root)}pages/checkout.html">Ir a la caja</a>
  </div>`;
}

host?.addEventListener("change", (event) => {
  const input = event.target.closest("[data-qty]");
  if (!input) return;
  setQty(input.dataset.id, input.dataset.variant, input.value);
  render();
});
host?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-remove]");
  if (!button) return;
  removeItem(button.dataset.id, button.dataset.variant);
  render();
});
render();
