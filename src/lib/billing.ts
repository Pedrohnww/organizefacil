import { createHmac, timingSafeEqual } from "node:crypto";
import type { SubscriptionStatus } from "@/lib/subscription";

export type PreapprovalStatus = "pending" | "authorized" | "paused" | "cancelled";

/**
 * Confere a assinatura do webhook (header x-signature "ts=...,v1=...").
 * O texto assinado é "id:<data.id>;request-id:<x-request-id>;ts:<ts>;".
 */
export const verifyWebhookSignature = (input: {
  signature: string | null;
  requestId: string | null;
  dataId: string | null;
  secret: string;
  now?: number;
  toleranceSeconds?: number;
}) => {
  if (!input.signature || !input.dataId) return false;
  const parts = Object.fromEntries(
    input.signature.split(",").map((part) => {
      const [key, ...value] = part.trim().split("=");
      return [key, value.join("=")];
    }),
  );
  const ts = parts.ts;
  const v1 = parts.v1;
  if (!ts || !v1 || !/^[0-9a-f]{64}$/i.test(v1)) return false;

  // ts vem em milissegundos; recusamos avisos muito antigos para evitar reenvio.
  const tolerance = (input.toleranceSeconds ?? 600) * 1000;
  const sentAt = Number(ts) < 1e12 ? Number(ts) * 1000 : Number(ts);
  if (!Number.isFinite(sentAt) || Math.abs((input.now ?? Date.now()) - sentAt) > tolerance) return false;

  const id = /^[a-z0-9]+$/i.test(input.dataId) ? input.dataId.toLowerCase() : input.dataId;
  let manifest = `id:${id};`;
  if (input.requestId) manifest += `request-id:${input.requestId};`;
  manifest += `ts:${ts};`;
  const expected = createHmac("sha256", input.secret).update(manifest).digest("hex");
  return timingSafeEqual(Buffer.from(expected, "hex"), Buffer.from(v1.toLowerCase(), "hex"));
};

/** Como o estado da assinatura no Mercado Pago vira o nosso. */
export const statusFromPreapproval = (status: PreapprovalStatus): SubscriptionStatus | null => {
  if (status === "authorized") return "active";
  if (status === "paused") return "past_due";
  if (status === "cancelled") return "canceled";
  return null; // pending: a pessoa ainda não concluiu o checkout
};

/** Fim do período pago: a próxima cobrança do Mercado Pago, ou um mês a partir de agora. */
export const periodEndFrom = (nextPaymentDate: string | null | undefined, now: Date = new Date()) => {
  if (nextPaymentDate && !Number.isNaN(Date.parse(nextPaymentDate))) return new Date(nextPaymentDate).toISOString();
  const fallback = new Date(now);
  fallback.setUTCMonth(fallback.getUTCMonth() + 1);
  return fallback.toISOString();
};
