// Buscador, filtros y orden del catálogo.
import { cardHtml, categoriesOf, filterProducts, loadCatalog } from "./catalog.js";
import { esc, qs, qsa, rootOf } from "./util.js";

const root = rootOf();
const catalog = await loadCatalog(root);
const params = new URLSearchParams(location.search);
const state = {
  query: params.get("q") || "",
  category: params.get("categoria") || "Todas",
  sort: params.get("orden") || "nombre"
};

const search = qs("[data-search]");
const sort = qs("[data-sort]");
const grid = qs("[data-grid]");
const count = qs("[data-result-count]");
const filters = qs("[data-filters]");

if (search) search.value = state.query;
if (sort) sort.value = state.sort;

if (filters) {
  const categories = ["Todas", ...categoriesOf(catalog.products)];
  filters.innerHTML = categories.map((category) => {
    const pressed = category === state.category ? "true" : "false";
    return `<button class="filter${category === state.category ? " is-active" : ""}" type="button" data-category="${esc(category)}" aria-pressed="${pressed}">${esc(category)}</button>`;
  }).join("");
}

function render() {
  const list = filterProducts(catalog.products, state);
  if (count) {
    count.textContent = list.length === 1 ? "1 producto" : `${list.length} productos`;
  }
  if (!grid) return;
  grid.innerHTML = list.length
    ? list.map((product) => cardHtml(product, root)).join("")
    : "<p class=\"empty\">Ningún producto coincide con esa búsqueda.</p>";
  const url = new URL(location.href);
  if (state.query) url.searchParams.set("q", state.query);
  else url.searchParams.delete("q");
  if (state.category !== "Todas") url.searchParams.set("categoria", state.category);
  else url.searchParams.delete("categoria");
  if (state.sort !== "nombre") url.searchParams.set("orden", state.sort);
  else url.searchParams.delete("orden");
  history.replaceState(null, "", url);
}

search?.addEventListener("input", () => {
  state.query = search.value;
  render();
});
sort?.addEventListener("change", () => {
  state.sort = sort.value;
  render();
});
filters?.addEventListener("click", (event) => {
  const button = event.target.closest("[data-category]");
  if (!button) return;
  state.category = button.dataset.category;
  qsa("[data-category]", filters).forEach((item) => {
    const active = item === button;
    item.classList.toggle("is-active", active);
    item.setAttribute("aria-pressed", active ? "true" : "false");
  });
  render();
});

render();
