import assert from "node:assert/strict";
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { canTransfer, paymentFromCheckoutSession } from "../backend/orders/state.mjs";
import { signStripePayload, verifyStripeSignature } from "../backend/payments/stripe-signature.mjs";
import { grossMarginPercent, packQuote, stripeStandardEeaFee } from "../assets/js/pricing.js";

const root = new URL("..", import.meta.url).pathname;
const read = (path) => readFileSync(join(root, path), "utf8");
const catalog = JSON.parse(read("data/products.json"));
const config = JSON.parse(read("data/config.json"));

test("el margen bruto usa el precio sin IVA", () => {
  const margin = grossMarginPercent({
    saleInclVat: 12.1,
    vatRate: 0.21,
    purchaseExVat: 2,
    shippingExVat: 1,
    otherVariableExVat: 0
  });
  assert.equal(margin, 70);
  assert.equal(grossMarginPercent({ saleInclVat: 10, vatRate: 0.21, purchaseExVat: 1, shippingExVat: null }), null);
});

test("la comisión de ejemplo de Stripe no se presenta como cero", () => {
  assert.equal(stripeStandardEeaFee(100), 1.75);
});

test("la firma de Stripe acepta el propio hmac y rechaza otro", () => {
  const payload = JSON.stringify({ id: "evt_test" });
  const timestamp = 1_700_000_000;
  const signature = signStripePayload("secreto", payload, timestamp);
  const header = `t=${timestamp},v1=${signature}`;
  assert.equal(verifyStripeSignature(payload, header, "secreto", timestamp).ok, true);
  assert.equal(verifyStripeSignature(payload, header, "otro", timestamp).ok, false);
  assert.equal(verifyStripeSignature(payload, header, "secreto", timestamp + 301).ok, false);
});

test("no se transfiere un pedido sin pago confirmado ni dos veces", () => {
  assert.equal(canTransfer({ payment_status: "unpaid", supplier_status: "not_started" }).ok, false);
  assert.equal(canTransfer({ payment_status: "paid", supplier_status: "not_started" }).ok, true);
  assert.equal(canTransfer({ payment_status: "paid", supplier_status: "submitted" }).ok, false);
  assert.equal(canTransfer({ payment_status: "paid", supplier_status: "failed" }).ok, true);
});

test("un retorno del navegador no basta para marcar el pago", () => {
  const order = { id: "order-1", amount_total_cents: 1990 };
  assert.equal(paymentFromCheckoutSession({ object: "checkout.session", payment_status: "unpaid", currency: "eur", amount_total: 1990, client_reference_id: "order-1" }, order).ok, false);
  assert.equal(paymentFromCheckoutSession({ object: "checkout.session", payment_status: "paid", currency: "eur", amount_total: 1990, client_reference_id: "order-1" }, order).ok, true);
  assert.equal(paymentFromCheckoutSession({ object: "checkout.session", payment_status: "paid", currency: "eur", amount_total: 100, client_reference_id: "order-1" }, order).ok, false);
});

test("el catálogo no inventa venta, stock, reseñas ni margen", () => {
  assert.equal(catalog.products.length, 8);
  assert.equal(config.commerceEnabled, false);
  assert.equal(config.launchMode, true);
  for (const product of catalog.products) {
    assert.equal(product.purchasable, false);
    assert.equal(product.legalVerified, false);
    assert.equal(product.stock, null);
    assert.equal(product.pricing.salePriceInclVat, null);
    assert.equal(product.pricing.marginPercent, null);
    assert.equal(product.pricing.shippingCost, null);
    assert.equal(product.video, null);
    assert.equal(product.imageKind, "placeholder");
    assert.ok(product.supplier.url.startsWith("https://copermaboutique.es/"));
    assert.ok(product.sources.length > 0);
    assert.equal("reviews" in product, false);
    if (product.pricing.packPriceExVat != null && product.pricing.packPriceIsComputed === false) {
      const computed = Math.round(product.pricing.purchaseCostExVat * product.pricing.packSize * 100) / 100;
      assert.equal(computed, product.pricing.packPriceExVat);
    }
  }
});

test("un pack sin precios no se ofrece", () => {
  const packs = JSON.parse(read("data/packs.json"));
  for (const pack of packs.packs) {
    const quote = packQuote(pack, catalog.products, 0.21);
    assert.equal(quote.available, false);
  }
});

test("no hay claves secretas en el repositorio", () => {
  const forbidden = [/sk_live_[A-Za-z0-9]/, /sk_test_[A-Za-z0-9]{8,}/, /whsec_[A-Za-z0-9]/, /service_role["']?\s*[:=]\s*["']eyJ/];
  const files = walk(root).filter((file) => !file.includes(`${join(root, "legacy")}`));
  for (const file of files) {
    if (file.endsWith(".png")) continue;
    const text = readFileSync(file, "utf8");
    for (const pattern of forbidden) assert.equal(pattern.test(text), false, file);
  }
});

test("las páginas legales y la tienda existen", () => {
  for (const file of [
    "index.html",
    "pages/catalogo.html",
    "pages/aviso-legal.html",
    "pages/privacidad.html",
    "pages/cookies.html",
    "pages/terminos.html",
    "pages/devoluciones.html",
    "pages/envios.html",
    "pages/checkout.html",
    "admin/index.html",
    "sitemap.xml",
    "robots.txt",
    "manifest.webmanifest",
    "sw.js"
  ]) {
    const html = read(file);
    if (file.endsWith(".html") && file !== "admin/index.html") {
      assert.match(html, /lang="es"/);
      assert.match(html, /aviso-legal\.html/);
      assert.match(html, /<title>.+<\/title>/);
    }
  }
  assert.match(read("pages/devoluciones.html"), /14 días/);
  assert.match(read("pages/devoluciones.html"), /no quedan fuera por el mero hecho/);
  assert.match(read("pages/aviso-legal.html"), /PENDIENTE/);
  assert.match(read("pages/aviso-legal.html"), /data-legal="nif"/);
  assert.match(read("docs/EDITAR-CON-CHATGPT.md"), /products\.json/);
  assert.match(read("sitemap.xml"), /brillo-magic-kiss/);
});

function walk(dir, found = []) {
  for (const entry of readdirSync(dir)) {
    if (entry === ".git" || entry === "node_modules") continue;
    const path = join(dir, entry);
    if (statSync(path).isDirectory()) walk(path, found);
    else found.push(path);
  }
  return found;
}
