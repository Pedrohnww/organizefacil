import { addDays, addMonths } from "@/lib/dates";

export type TransactionKind = "receita" | "despesa" | "transferencia";
export type RepeatMode = "nao" | "parcelado" | "recorrente";
export type Frequency = "mensal" | "semanal" | "anual";

export const kindLabels: Record<TransactionKind, string> = {
  despesa: "Despesa",
  receita: "Receita",
  transferencia: "Transferência",
};

/**
 * Divide um total em parcelas inteiras de centavos.
 * A diferença dos arredondamentos vai para as primeiras parcelas: R$ 100,00 em 3 = 33,34 + 33,33 + 33,33.
 */
export const splitInstallments = (totalCents: number, count: number): number[] => {
  if (!Number.isInteger(totalCents) || totalCents <= 0) throw new Error("Total inválido.");
  if (!Number.isInteger(count) || count < 1) throw new Error("Número de parcelas inválido.");
  const base = Math.floor(totalCents / count);
  const remainder = totalCents - base * count;
  return Array.from({ length: count }, (_, index) => base + (index < remainder ? 1 : 0));
};

const stepDate = (startISO: string, index: number, frequency: Frequency) => {
  if (frequency === "semanal") return addDays(startISO, index * 7);
  if (frequency === "anual") return addMonths(startISO, index * 12);
  return addMonths(startISO, index);
};

export type SeriesItem = {
  date: string;
  amountCents: number;
  number: number;
  total: number;
};

/**
 * Gera as ocorrências de um lançamento.
 * - "parcelado": o valor informado é o TOTAL da compra, dividido em parcelas mensais.
 * - "recorrente": o valor informado se repete a cada ocorrência.
 */
export const buildSeries = (input: {
  date: string;
  amountCents: number;
  repeat: RepeatMode;
  count: number;
  frequency: Frequency;
}): SeriesItem[] => {
  if (input.repeat === "nao") {
    return [{ date: input.date, amountCents: input.amountCents, number: 1, total: 1 }];
  }
  if (input.repeat === "parcelado") {
    return splitInstallments(input.amountCents, input.count).map((amountCents, index) => ({
      date: addMonths(input.date, index),
      amountCents,
      number: index + 1,
      total: input.count,
    }));
  }
  return Array.from({ length: input.count }, (_, index) => ({
    date: stepDate(input.date, index, input.frequency),
    amountCents: input.amountCents,
    number: index + 1,
    total: input.count,
  }));
};

/** Status padrão: o que já aconteceu está pago; o que vence depois de hoje fica pendente. */
export const defaultStatus = (dateISO: string, todayISO: string): "pago" | "pendente" =>
  dateISO > todayISO ? "pendente" : "pago";

/** Separa "mercado, Viagem 2027 ,  mercado" em nomes únicos. */
export const parseTags = (input: string | undefined | null): string[] => {
  const seen = new Set<string>();
  const tags: string[] = [];
  for (const raw of (input ?? "").split(",")) {
    const name = raw.trim().replace(/\s+/g, " ").slice(0, 30);
    const key = name.toLocaleLowerCase("pt-BR");
    if (name && !seen.has(key)) {
      seen.add(key);
      tags.push(name);
    }
  }
  return tags.slice(0, 10);
};
