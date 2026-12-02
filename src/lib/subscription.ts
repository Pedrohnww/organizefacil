export type SubscriptionStatus = "trialing" | "active" | "past_due" | "canceled" | "expired";

export type SubscriptionSnapshot = {
  status: SubscriptionStatus;
  trialEndsAt: string | null;
  currentPeriodEnd: string | null;
};

export type AccessState = {
  canWrite: boolean;
  isTrial: boolean;
  trialDaysLeft: number | null;
  /** "ending": cancelou, mas ainda está no período que já pagou. */
  reason: "trial" | "active" | "grace" | "ending" | "trial_ended" | "payment_overdue" | "canceled";
  /** Até quando o acesso pago vale (assinatura ativa ou cancelada no fim do período). */
  periodEnd?: string | null;
};

const DAY_MS = 24 * 60 * 60 * 1000;

/** Acesso do admin: completo, sem depender de teste ou assinatura. */
export const ADMIN_ACCESS: AccessState = { canWrite: true, isTrial: false, trialDaysLeft: null, reason: "active", periodEnd: null };

const graceDays = () => Number(process.env.PAST_DUE_GRACE_DAYS ?? 5);

/**
 * Mesma regra da função can_write() no Postgres: o banco é quem garante,
 * esta versão serve para a interface mostrar o modo leitura e os avisos.
 */
export const getAccessState = (
  subscription: SubscriptionSnapshot | null,
  now: Date = new Date(),
): AccessState => {
  if (!subscription) {
    return { canWrite: false, isTrial: false, trialDaysLeft: null, reason: "canceled" };
  }

  const { status, trialEndsAt, currentPeriodEnd } = subscription;

  if (status === "trialing") {
    const msLeft = trialEndsAt ? new Date(trialEndsAt).getTime() - now.getTime() : 0;
    const daysLeft = Math.max(0, Math.ceil(msLeft / DAY_MS));
    const active = msLeft > 0;
    return {
      canWrite: active,
      isTrial: true,
      trialDaysLeft: daysLeft,
      reason: active ? "trial" : "trial_ended",
    };
  }

  if (status === "active") {
    return { canWrite: true, isTrial: false, trialDaysLeft: null, reason: "active", periodEnd: currentPeriodEnd };
  }

  if (status === "past_due") {
    const periodEnd = currentPeriodEnd ? new Date(currentPeriodEnd).getTime() : 0;
    const inGrace = now.getTime() < periodEnd + graceDays() * DAY_MS;
    return {
      canWrite: inGrace,
      isTrial: false,
      trialDaysLeft: null,
      reason: inGrace ? "grace" : "payment_overdue",
    };
  }

  if (status === "canceled" && currentPeriodEnd && new Date(currentPeriodEnd).getTime() > now.getTime()) {
    return { canWrite: true, isTrial: false, trialDaysLeft: null, reason: "ending", periodEnd: currentPeriodEnd };
  }

  return { canWrite: false, isTrial: false, trialDaysLeft: null, reason: "canceled" };
};
