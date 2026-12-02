import { describe, expect, it } from "vitest";
import { getAccessState } from "@/lib/subscription";

const now = new Date("2026-12-10T12:00:00Z");
const days = (n: number) => new Date(now.getTime() + n * 86_400_000).toISOString();

describe("getAccessState", () => {
  it("teste dentro do prazo: pode editar e mostra dias restantes", () => {
    const state = getAccessState({ status: "trialing", trialEndsAt: days(6.5), currentPeriodEnd: null }, now);
    expect(state).toMatchObject({ canWrite: true, isTrial: true, trialDaysLeft: 7, reason: "trial" });
  });

  it("último dia do teste conta como 1 dia", () => {
    const state = getAccessState({ status: "trialing", trialEndsAt: days(0.2), currentPeriodEnd: null }, now);
    expect(state.trialDaysLeft).toBe(1);
  });

  it("teste vencido: modo leitura, sem apagar nada", () => {
    const state = getAccessState({ status: "trialing", trialEndsAt: days(-1), currentPeriodEnd: null }, now);
    expect(state).toMatchObject({ canWrite: false, reason: "trial_ended", trialDaysLeft: 0 });
  });

  it("assinatura ativa pode editar", () => {
    expect(getAccessState({ status: "active", trialEndsAt: null, currentPeriodEnd: days(20) }, now).canWrite).toBe(true);
  });

  it("pagamento atrasado: 5 dias de carência depois do fim do período", () => {
    const inGrace = getAccessState({ status: "past_due", trialEndsAt: null, currentPeriodEnd: days(-4) }, now);
    expect(inGrace).toMatchObject({ canWrite: true, reason: "grace" });

    const afterGrace = getAccessState({ status: "past_due", trialEndsAt: null, currentPeriodEnd: days(-6) }, now);
    expect(afterGrace).toMatchObject({ canWrite: false, reason: "payment_overdue" });
  });

  it("cancelada, expirada ou sem assinatura: modo leitura", () => {
    expect(getAccessState({ status: "canceled", trialEndsAt: null, currentPeriodEnd: null }, now).canWrite).toBe(false);
    expect(getAccessState({ status: "expired", trialEndsAt: null, currentPeriodEnd: null }, now).canWrite).toBe(false);
    expect(getAccessState(null, now).canWrite).toBe(false);
  });
});

describe("assinatura cancelada", () => {
  it("continua editando até o fim do período pago", () => {
    const state = getAccessState({ status: "canceled", trialEndsAt: null, currentPeriodEnd: days(10) }, now);
    expect(state).toMatchObject({ canWrite: true, reason: "ending" });
    expect(getAccessState({ status: "canceled", trialEndsAt: null, currentPeriodEnd: days(-1) }, now).canWrite).toBe(false);
  });
});
