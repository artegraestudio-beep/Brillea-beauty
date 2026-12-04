// Portada: destacados y packs leídos del JSON.
import { cardHtml, loadCatalog } from "./catalog.js";
import { esc, loadJson, qs, rootOf } from "./util.js";

const root = rootOf();

const catalog = await loadCatalog(root);
const featured = catalog.products.filter((product) => product.featured);
const grid = qs("[data-featured]");
if (grid) grid.innerHTML = featured.map((product) => cardHtml(product, root)).join("");

const packs = await loadJson(root, "data/packs.json");
const packHost = qs("[data-packs]");
if (packHost) {
  packHost.innerHTML = packs.packs.map((pack) => `<article class="promise">
    <h3>${esc(pack.name)}</h3>
    <p>${esc(pack.summary)}</p>
    <p class="meta">${esc(pack.reasonDisabled)}</p>
  </article>`).join("");
}
