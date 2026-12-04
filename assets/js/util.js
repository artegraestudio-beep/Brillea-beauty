// Funciones pequeñas: escapar HTML, euros y leer JSON.
export function esc(value) {
  return String(value ?? "").replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  }[char]));
}

export function rootOf(documentRef = document) {
  const root = documentRef.body?.dataset.root || "./";
  return root.endsWith("/") ? root : `${root}/`;
}

export async function loadJson(root, path) {
  const response = await fetch(`${root}${path}`, { headers: { Accept: "application/json" } });
  if (!response.ok) {
    throw new Error(`No se ha podido leer ${path} (${response.status}).`);
  }
  return response.json();
}

export function formatMoney(amount) {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return null;
  return new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR" }).format(amount);
}

export function roundMoney(amount) {
  return Math.round(amount * 100) / 100;
}

export function qs(selector, parent = document) {
  return parent.querySelector(selector);
}

export function qsa(selector, parent = document) {
  return [...parent.querySelectorAll(selector)];
}

export function setText(selector, text, parent = document) {
  const node = qs(selector, parent);
  if (node) node.textContent = text;
}
