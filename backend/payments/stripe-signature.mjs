// Comprueba la firma del webhook de Stripe. La usa el test.
import { createHmac, timingSafeEqual } from "node:crypto";

const TOLERANCE_SECONDS = 300;

export function signStripePayload(secret, payload, timestamp) {
  return createHmac("sha256", secret).update(`${timestamp}.${payload}`, "utf8").digest("hex");
}

export function verifyStripeSignature(payload, header, secret, nowSeconds = Math.floor(Date.now() / 1000)) {
  if (!payload || !header || !secret) {
    return { ok: false, reason: "faltan datos de la firma" };
  }
  const parts = String(header).split(",").map((part) => part.trim());
  const timestampPart = parts.find((part) => part.startsWith("t="));
  const signatures = parts.filter((part) => part.startsWith("v1=")).map((part) => part.slice(3));
  if (!timestampPart || signatures.length === 0) {
    return { ok: false, reason: "cabecera de firma incompleta" };
  }
  const timestamp = Number(timestampPart.slice(2));
  if (!Number.isFinite(timestamp)) return { ok: false, reason: "marca de tiempo inválida" };
  if (Math.abs(nowSeconds - timestamp) > TOLERANCE_SECONDS) {
    return { ok: false, reason: "firma fuera de plazo" };
  }
  const expected = signStripePayload(secret, payload, timestamp);
  const expectedBuffer = Buffer.from(expected, "utf8");
  const match = signatures.some((signature) => {
    const got = Buffer.from(signature, "utf8");
    return got.length === expectedBuffer.length && timingSafeEqual(got, expectedBuffer);
  });
  return match ? { ok: true } : { ok: false, reason: "firma no coincide" };
}
