// Bolsa en localStorage. No crea pedidos ni reserva stock.
const KEY = "brillea.cart.v1";

function empty() {
  return { version: 1, items: [] };
}

export function readCart() {
  try {
    const parsed = JSON.parse(localStorage.getItem(KEY) || "");
    if (!parsed || !Array.isArray(parsed.items)) return empty();
    return {
      version: 1,
      items: parsed.items
        .filter((item) => item && typeof item.productId === "string" && typeof item.variantId === "string")
        .map((item) => ({
          productId: item.productId,
          variantId: item.variantId,
          qty: clampQty(item.qty)
        }))
    };
  } catch {
    return empty();
  }
}

function clampQty(qty) {
  const number = Number(qty);
  if (!Number.isFinite(number)) return 1;
  return Math.min(10, Math.max(1, Math.round(number)));
}

export function writeCart(cart) {
  localStorage.setItem(KEY, JSON.stringify(cart));
  document.dispatchEvent(new CustomEvent("brillea:cart", { detail: cart }));
}

export function cartCount(cart = readCart()) {
  return cart.items.reduce((sum, item) => sum + item.qty, 0);
}

export function addItem(productId, variantId) {
  const cart = readCart();
  const found = cart.items.find((item) => item.productId === productId && item.variantId === variantId);
  if (found) found.qty = clampQty(found.qty + 1);
  else cart.items.push({ productId, variantId, qty: 1 });
  writeCart(cart);
  return cart;
}

export function setQty(productId, variantId, qty) {
  const cart = readCart();
  const found = cart.items.find((item) => item.productId === productId && item.variantId === variantId);
  if (!found) return cart;
  found.qty = clampQty(qty);
  writeCart(cart);
  return cart;
}

export function removeItem(productId, variantId) {
  const cart = readCart();
  cart.items = cart.items.filter((item) => !(item.productId === productId && item.variantId === variantId));
  writeCart(cart);
  return cart;
}

export function clearCart() {
  const cart = empty();
  writeCart(cart);
  return cart;
}
