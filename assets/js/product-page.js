// Ficha. El texto sale de data/products.json.
import { findProduct, loadCatalog, priceCaption, productUrl } from "./catalog.js";
import { esc, formatMoney, qs, rootOf } from "./util.js";

const root = rootOf();
const catalog = await loadCatalog(root);
const fromDom = document.body.dataset.product;
const fromQuery = new URLSearchParams(location.search).get("slug");
const product = findProduct(catalog, fromDom || fromQuery || "");
const host = qs("[data-product]");
if (!host) {
  /* La página no es una ficha. */
} else if (!product) {
  host.innerHTML = `<p class="empty">No encontramos ese producto en el catálogo. <a href="${esc(root)}pages/catalogo.html">Volver al catálogo</a>.</p>`;
} else {
  const variantOptions = product.variants.map((variant) => `<option value="${esc(variant.id)}">${esc(variant.name)}</option>`).join("");
  const related = product.related
    .map((id) => catalog.products.find((item) => item.id === id))
    .filter(Boolean)
    .map((item) => `<a href="${esc(productUrl(root, item))}">${esc(item.name)}</a>`)
    .join("");
  const cost = typeof product.pricing.purchaseCostExVat === "number" ? formatMoney(product.pricing.purchaseCostExVat) : "no confirmado";
  host.innerHTML = `<article class="product-layout">
    <div class="product-gallery">
      <img src="${esc(root + product.images[0])}" alt="Ilustración de marcador de ${esc(product.name)}. No es una fotografía del producto." width="800" height="1000">
      <p class="meta">Imagen de marcador. No hay fotografía autorizada del producto.</p>
      <p class="meta">${product.video ? "" : "No hay vídeo real de este producto."}</p>
    </div>
    <div>
      <p class="eyebrow">${esc(product.category)} · ${esc(product.subcategory)}</p>
      <h1>${esc(product.name)}</h1>
      <p class="lead">${esc(product.description)}</p>
      <p class="price">${esc(priceCaption(product))}</p>
      <p class="status">No está a la venta. Verificación legal: pendiente. Stock de la tienda: no disponible.</p>
      <form class="buy-box" data-buy>
        <label>Variante
          <select name="variant">${variantOptions}</select>
        </label>
        <button class="button" type="submit" data-add="${esc(product.id)}">Guardar en la bolsa</button>
      </form>
      <p class="meta" data-live></p>
      <h2>Qué se sabe</h2>
      <ul>${product.features.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
      <h2>Uso</h2>
      <p>${esc(product.howToUse)}</p>
      <h2>Relacionados</h2>
      <p class="related">${related || "Sin relacionados."}</p>
      <details class="research">
        <summary>Datos de la investigación</summary>
        <p>Nombre en el proveedor: ${esc(product.supplierProductName)}</p>
        <p>Coste indexado sin IVA: ${esc(cost)}. Envío: no publicado. Margen: no calculado.</p>
        <p>${esc(product.pricing.priceSource)}</p>
        ${product.pricing.priceConflicts ? `<p>${esc(product.pricing.priceConflicts)}</p>` : ""}
        <p><a href="${esc(product.supplier.url)}" rel="noopener noreferrer">Fuente del mayorista</a></p>
      </details>
    </div>
  </article>`;
  const form = qs("[data-buy]", host);
  const select = form?.querySelector("select");
  const button = form?.querySelector("[data-add]");
  select?.addEventListener("change", () => {
    if (button) button.dataset.variant = select.value;
  });
}
