// Márgenes, comisiones de ejemplo y promociones con fecha real.
import { roundMoney } from "./util.js";

/** Margen bruto sobre el precio sin IVA. Devuelve null si falta un dato. */
export function grossMarginPercent({
  saleInclVat,
  vatRate,
  purchaseExVat,
  shippingExVat,
  otherVariableExVat = 0
}) {
  const values = [saleInclVat, vatRate, purchaseExVat, shippingExVat, otherVariableExVat];
  if (values.some((value) => typeof value !== "number" || !Number.isFinite(value))) return null;
  if (vatRate < 0 || vatRate > 1 || saleInclVat <= 0) return null;
  const net = saleInclVat / (1 + vatRate);
  if (net <= 0) return null;
  const margin = ((net - purchaseExVat - shippingExVat - otherVariableExVat) / net) * 100;
  return roundMoney(margin);
}

export function netOfVat(saleInclVat, vatRate) {
  if (typeof saleInclVat !== "number" || typeof vatRate !== "number") return null;
  return roundMoney(saleInclVat / (1 + vatRate));
}

/** Estimación publicada por Stripe España para tarjeta estándar del EEE: 1,5 % + 0,25 €. No es la comisión real del cobro. */
export function stripeStandardEeaFee(amountInclVat) {
  if (typeof amountInclVat !== "number" || !Number.isFinite(amountInclVat) || amountInclVat < 0) return null;
  return roundMoney(amountInclVat * 0.015 + 0.25);
}

export function paypalDomesticCommercialFee(amountInclVat) {
  if (typeof amountInclVat !== "number" || !Number.isFinite(amountInclVat) || amountInclVat < 0) return null;
  return roundMoney(amountInclVat * 0.029 + 0.35);
}

export function activePromotion(promotions, now = new Date()) {
  const list = promotions?.promotions || [];
  const current = now.getTime();
  return list.find((promo) => {
    if (!promo.enabled) return false;
    const start = Date.parse(promo.startsAt);
    const end = Date.parse(promo.endsAt);
    return Number.isFinite(start) && Number.isFinite(end) && start <= current && current < end;
  }) || null;
}

export function lineSaleInclVat(product, quantity, promotion) {
  if (!product?.purchasable) return { amount: null, reason: "no disponible para la venta" };
  const unit = product.pricing?.salePriceInclVat;
  if (typeof unit !== "number") return { amount: null, reason: "sin precio de venta" };
  const discount = promotion?.discountPercent;
  const rate = typeof discount === "number" && discount > 0 && discount < 100 ? discount : 0;
  const amount = roundMoney(unit * quantity * (1 - rate / 100));
  return { amount, unit, discountPercent: rate, reason: null };
}

export function cartTotals(lines, catalog, promotion = null, shippingFlatInclVat = null) {
  const details = lines.map((line) => {
    const product = catalog.find((item) => item.id === line.productId);
    const priced = product ? lineSaleInclVat(product, line.qty, promotion) : { amount: null, reason: "producto desconocido" };
    return { ...line, product, ...priced };
  });
  const incomplete = details.some((line) => line.amount == null);
  const goods = incomplete ? null : roundMoney(details.reduce((sum, line) => sum + line.amount, 0));
  let shipping = null;
  if (!incomplete && goods != null) {
    shipping = typeof shippingFlatInclVat === "number" ? shippingFlatInclVat : null;
  }
  const total = goods != null && shipping != null ? roundMoney(goods + shipping) : null;
  return { details, goodsInclVat: goods, shippingInclVat: shipping, totalInclVat: total, incomplete };
}

export function packQuote(pack, catalog, vatRate, minMargin = 65) {
  if (!pack?.enabled) {
    return { available: false, reason: pack?.reasonDisabled || "Pack desactivado." };
  }
  const products = pack.productIds.map((id) => catalog.find((item) => item.id === id));
  if (products.some((item) => !item)) return { available: false, reason: "Falta un producto del pack." };
  if (products.some((item) => item.pricing.salePriceInclVat == null || item.pricing.purchaseCostExVat == null || item.pricing.shippingCost == null || !item.purchasable || !item.legalVerified)) {
    return { available: false, reason: "Algún componente no tiene precio completo o no está verificado." };
  }
  const sale = roundMoney(products.reduce((sum, item) => sum + item.pricing.salePriceInclVat, 0));
  const discounted = roundMoney(sale * (1 - (pack.discountPercent || 0) / 100));
  const purchase = products.reduce((sum, item) => sum + item.pricing.purchaseCostExVat, 0);
  const shipping = products.reduce((sum, item) => sum + item.pricing.shippingCost, 0);
  const margin = grossMarginPercent({
    saleInclVat: discounted,
    vatRate,
    purchaseExVat: purchase,
    shippingExVat: shipping,
    otherVariableExVat: 0
  });
  if (margin == null || margin < minMargin) {
    return { available: false, reason: "El descuento no alcanza el margen mínimo con los costes conocidos.", margin, saleInclVat: discounted };
  }
  return { available: true, saleInclVat: discounted, margin, reason: null };
}
