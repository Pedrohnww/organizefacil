import { addDays, addMonths } from "@/lib/dates";

export type BillingCycle = "semanal" | "mensal" | "anual";

export const cycleLabels: Record<BillingCycle, string> = {
  semanal: "Semanal",
  mensal: "Mensal",
  anual: "Anual",
};

/** Custo equivalente por mês, em centavos inteiros. */
export const monthlyEquivalent = (amountCents: number, cycle: BillingCycle) => {
  if (cycle === "anual") return Math.round(amountCents / 12);
  if (cycle === "semanal") return Math.round((amountCents * 52) / 12);
  return amountCents;
};

/** Custo em 12 meses, em centavos inteiros. */
export const yearlyCost = (amountCents: number, cycle: BillingCycle) => {
  if (cycle === "anual") return amountCents;
  if (cycle === "semanal") return amountCents * 52;
  return amountCents * 12;
};

/** Próxima cobrança depois de uma cobrança feita em `dateISO`. */
export const nextChargeAfter = (dateISO: string, cycle: BillingCycle) => {
  if (cycle === "semanal") return addDays(dateISO, 7);
  if (cycle === "anual") return addMonths(dateISO, 12);
  return addMonths(dateISO, 1);
};
