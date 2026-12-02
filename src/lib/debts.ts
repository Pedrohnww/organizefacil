export type DebtStrategy = "bola_de_neve" | "avalanche";

export const strategyLabels: Record<DebtStrategy, string> = {
  bola_de_neve: "Bola de neve",
  avalanche: "Avalanche",
};

export const strategyDescriptions: Record<DebtStrategy, string> = {
  bola_de_neve: "Quita primeiro a menor dívida. Dá vitórias rápidas e motivação.",
  avalanche: "Quita primeiro a dívida com os maiores juros. Paga menos juros no total.",
};

export type DebtInput = {
  id: string;
  name: string;
  balanceCents: number;
  /** Juros ao mês em pontos-base: 199 = 1,99% a.m. */
  rateBps: number;
  minPaymentCents: number;
};

export type PayoffResult = {
  /** Dívidas na ordem em que são quitadas, com o mês (1 = próximo mês) de quitação. */
  order: { id: string; name: string; month: number }[];
  months: number;
  totalInterestCents: number;
  totalPaidCents: number;
  /** Verdadeiro quando o valor mensal não cobre nem os juros e a dívida não acaba. */
  neverEnds: boolean;
};

const MAX_MONTHS = 600;

/** Juros do mês em centavos inteiros (arredondamento comercial). */
export const monthlyInterest = (balanceCents: number, rateBps: number) => Math.round((balanceCents * rateBps) / 10_000);

/**
 * Simula a quitação mês a mês. Todo mês: aplica juros, paga o mínimo de cada dívida e
 * direciona o que sobra do orçamento (extra + mínimos já liberados) para a dívida da vez.
 */
export const simulatePayoff = (debts: DebtInput[], strategy: DebtStrategy, extraCents: number): PayoffResult => {
  const active = debts.filter((d) => d.balanceCents > 0).map((d) => ({ ...d, balance: d.balanceCents }));
  const budget = active.reduce((sum, d) => sum + d.minPaymentCents, 0) + Math.max(0, extraCents);
  const order: PayoffResult["order"] = [];
  let totalInterest = 0;
  let totalPaid = 0;
  let month = 0;
  if (budget === 0 && active.length > 0) {
    return { order, months: 0, totalInterestCents: 0, totalPaidCents: 0, neverEnds: true };
  }

  const priority = (a: (typeof active)[number], b: (typeof active)[number]) =>
    strategy === "bola_de_neve"
      ? a.balance - b.balance || b.rateBps - a.rateBps
      : b.rateBps - a.rateBps || a.balance - b.balance;

  while (active.some((d) => d.balance > 0) && month < MAX_MONTHS) {
    month += 1;
    for (const debt of active) {
      if (debt.balance <= 0) continue;
      const interest = monthlyInterest(debt.balance, debt.rateBps);
      debt.balance += interest;
      totalInterest += interest;
    }

    let available = budget;
    for (const debt of active) {
      if (debt.balance <= 0) continue;
      const pay = Math.min(debt.minPaymentCents, debt.balance, available);
      debt.balance -= pay;
      available -= pay;
      totalPaid += pay;
    }

    for (const debt of [...active].filter((d) => d.balance > 0).sort(priority)) {
      if (available <= 0) break;
      const pay = Math.min(debt.balance, available);
      debt.balance -= pay;
      available -= pay;
      totalPaid += pay;
    }

    for (const debt of active) {
      if (debt.balance <= 0 && !order.some((o) => o.id === debt.id)) order.push({ id: debt.id, name: debt.name, month });
    }
  }

  const neverEnds = active.some((d) => d.balance > 0);
  return { order, months: neverEnds ? 0 : month, totalInterestCents: totalInterest, totalPaidCents: totalPaid, neverEnds };
};
