// Arranque común: menú, bolsa, aviso de cookies y datos del titular.
import { addItem, cartCount, readCart } from "./cart.js";
import { loadCatalog } from "./catalog.js";
import { esc, loadJson, qs, rootOf } from "./util.js";
import { activePromotion } from "./pricing.js";

const root = rootOf();

loadJson(root, "data/legal.json").then((legal) => {
  document.querySelectorAll("[data-legal]").forEach((node) => {
    const value = legal[node.dataset.legal];
    if (typeof value === "string" && value.length) node.textContent = value;
  });
}).catch(() => {
  /* Si falta el JSON, se queda el texto PENDIENTE del HTML. */
});

function paintCount() {
  const count = cartCount();
  document.querySelectorAll("[data-cart-count]").forEach((node) => {
    node.textContent = String(count);
  });
}

function setupNav() {
  const button = qs("[data-nav-toggle]");
  const nav = qs("#site-nav");
  if (!button || !nav) return;
  button.addEventListener("click", () => {
    const open = nav.classList.toggle("is-open");
    button.setAttribute("aria-expanded", open ? "true" : "false");
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      nav.classList.remove("is-open");
      button.setAttribute("aria-expanded", "false");
    }
  });
}

function setupCookie() {
  const bar = qs("[data-cookie]");
  if (!bar) return;
  if (localStorage.getItem("brillea.cookie.ack") === "1") {
    bar.hidden = true;
    return;
  }
  bar.hidden = false;
  qs("[data-cookie-accept]", bar)?.addEventListener("click", () => {
    localStorage.setItem("brillea.cookie.ack", "1");
    bar.hidden = true;
  });
}

function setupDrawer() {
  const drawer = qs("[data-drawer]");
  if (!drawer) return;
  document.querySelectorAll("[data-open-bag]").forEach((button) => {
    button.addEventListener("click", async () => {
      await renderDrawer();
      drawer.hidden = false;
      qs("[data-close-bag]", drawer)?.focus();
    });
  });
  drawer.addEventListener("click", (event) => {
    if (event.target === drawer || event.target.closest("[data-close-bag]")) drawer.hidden = true;
  });
}

async function renderDrawer() {
  const target = qs("[data-drawer-items]");
  if (!target) return;
  const catalog = await loadCatalog(root);
  const cart = readCart();
  if (!cart.items.length) {
    target.innerHTML = "<p>Tu bolsa está vacía.</p>";
    return;
  }
  target.innerHTML = cart.items.map((item) => {
    const product = catalog.products.find((entry) => entry.id === item.productId);
    const name = product ? product.name : "Producto no encontrado";
    return `<p class="cart-line"><span>${esc(name)} × ${item.qty}</span><span>Sin PVP</span></p>`;
  }).join("");
}

function setupAddButtons() {
  document.body.addEventListener("click", async (event) => {
    const button = event.target.closest("[data-add]");
    if (!button) return;
    if (button.type === "submit") event.preventDefault();
    addItem(button.dataset.add, button.dataset.variant || "unica");
    paintCount();
    const status = qs("[data-live]");
    if (status) status.textContent = "Guardado en la bolsa de este navegador. No es un pedido.";
    const drawer = qs("[data-drawer]");
    if (drawer) {
      await renderDrawer();
      drawer.hidden = false;
    }
  });
}

async function setupPromotion() {
  const slot = qs("[data-promo]");
  if (!slot) return;
  const promotions = await loadJson(root, "data/promotions.json");
  const promo = activePromotion(promotions);
  if (!promo) {
    slot.hidden = true;
    return;
  }
  slot.hidden = false;
  slot.textContent = `${promo.name}. Termina el ${new Date(promo.endsAt).toLocaleString("es-ES")}.`;
}

function registerWorker() {
  if (!("serviceWorker" in navigator)) return;
  if (location.protocol === "file:") return;
  navigator.serviceWorker.register(`${root}sw.js`).catch(() => {
    /* Un fallo del service worker no debe romper la tienda. */
  });
}

paintCount();
setupNav();
setupCookie();
setupDrawer();
setupAddButtons();
setupPromotion();
registerWorker();
document.addEventListener("brillea:cart", paintCount);

const year = qs("[data-year]");
if (year) year.textContent = String(new Date().getFullYear());
