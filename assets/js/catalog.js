// Lee data/products.json y pinta las tarjetas. Un producto nuevo solo necesita el JSON.
import { esc, formatMoney, loadJson, rootOf } from "./util.js";

let catalogPromise;

export function loadCatalog(root = rootOf()) {
  if (!catalogPromise) catalogPromise = loadJson(root, "data/products.json");
  return catalogPromise;
}

export function categoriesOf(products) {
  return [...new Set(products.map((product) => product.category))];
}

export function priceCaption(product) {
  if (typeof product.pricing.salePriceInclVat === "number") {
    return `${formatMoney(product.pricing.salePriceInclVat)} IVA incluido`;
  }
  return "PVP no fijado";
}

export function costCaption(product) {
  const cost = product.pricing.purchaseCostExVat;
  if (typeof cost !== "number") return "Coste mayorista no confirmado";
  const pack = product.pricing.packSize ? ` · pack de ${product.pricing.packSize}` : "";
  return `Coste mayorista indexado: ${formatMoney(cost)} + IVA / ud${pack}`;
}

export function productUrl(root, product) {
  return `${root}pages/producto.html?slug=${encodeURIComponent(product.slug)}`;
}

export function cardHtml(product, root) {
  const alt = `Ilustración de marcador de ${product.name}. No es una fotografía del producto.`;
  return `<article class="card">
    <a class="card-media" href="${esc(productUrl(root, product))}">
      <img src="${esc(root + product.images[0])}" alt="${esc(alt)}" width="640" height="800" loading="lazy">
    </a>
    <div class="card-body">
      <p class="tag">${esc(product.category)}</p>
      <h3><a href="${esc(productUrl(root, product))}">${esc(product.name)}</a></h3>
      <p class="desc">${esc(product.shortDescription)}</p>
      <p class="price">${esc(priceCaption(product))}</p>
      <p class="meta">${esc(costCaption(product))}</p>
      <div class="card-actions">
        <a class="button button-quiet" href="${esc(productUrl(root, product))}">Ver ficha</a>
        <button class="button button-soft" type="button" data-add="${esc(product.id)}" data-variant="${esc(product.variants[0]?.id || "unica")}">Guardar en la bolsa</button>
      </div>
    </div>
  </article>`;
}

export function filterProducts(products, { query = "", category = "Todas", sort = "nombre" } = {}) {
  const needle = query.trim().toLowerCase();
  let list = products.filter((product) => {
    const haystack = `${product.name} ${product.category} ${product.shortDescription} ${product.supplierProductName}`.toLowerCase();
    const categoryOk = category === "Todas" || product.category === category;
    return categoryOk && (!needle || haystack.includes(needle));
  });
  list = [...list].sort((a, b) => {
    if (sort === "coste-asc" || sort === "coste-desc") {
      const av = a.pricing.purchaseCostExVat;
      const bv = b.pricing.purchaseCostExVat;
      if (av == null && bv == null) return a.name.localeCompare(b.name, "es");
      if (av == null) return 1;
      if (bv == null) return -1;
      return sort === "coste-asc" ? av - bv : bv - av;
    }
    return a.name.localeCompare(b.name, "es");
  });
  return list;
}

export function findProduct(catalog, idOrSlug) {
  return catalog.products.find((product) => product.id === idOrSlug || product.slug === idOrSlug) || null;
}
