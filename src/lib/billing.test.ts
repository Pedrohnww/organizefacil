import { createHmac } from "node:crypto";
import { describe, expect, it } from "vitest";
import { periodEndFrom, statusFromPreapproval, verifyWebhookSignature } from "@/lib/billing";

const secret = "segredo-de-teste";
const sign = (manifest: string) => createHmac("sha256", secret).update(manifest).digest("hex");

describe("verifyWebhookSignature", () => {
  const ts = "1796216500000";
  const now = 1796216500000 + 5_000;

  it("aceita a assinatura correta do Mercado Pago", () => {
    const v1 = sign(`id:abc123;request-id:req-1;ts:${ts};`);
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "ABC123", secret, now })).toBe(true);
  });

  it("recusa assinatura errada, sem dados ou antiga", () => {
    const v1 = sign(`id:abc123;request-id:req-1;ts:${ts};`);
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-2", dataId: "abc123", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature: null, requestId: "req-1", dataId: "abc123", secret, now })).toBe(false);
    expect(verifyWebhookSignature({ signature: `ts=${ts},v1=zz`, requestId: "req-1", dataId: "abc123", secret, now })).toBe(false);
    expect(
      verifyWebhookSignature({ signature: `ts=${ts},v1=${v1}`, requestId: "req-1", dataId: "abc123", secret, now: now + 3_600_000 }),
    ).toBe(false);
  });
});

describe("statusFromPreapproval", () => {
  it("traduz os estados do Mercado Pago", () => {
    expect(statusFromPreapproval("authorized")).toBe("active");
    expect(statusFromPreapproval("paused")).toBe("past_due");
    expect(statusFromPreapproval("cancelled")).toBe("canceled");
    expect(statusFromPreapproval("pending")).toBeNull();
  });
});

describe("periodEndFrom", () => {
  it("usa a próxima cobrança ou um mês depois", () => {
    expect(periodEndFrom("2027-01-09T10:00:00.000-03:00")).toBe("2027-01-09T13:00:00.000Z");
    expect(periodEndFrom(null, new Date("2026-12-02T00:00:00Z"))).toBe("2027-01-02T00:00:00.000Z");
  });
});
