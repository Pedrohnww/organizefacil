import { addMonths } from "@/lib/dates";

/**
 * Mês da fatura (aaaa-mm) em que cai uma compra. Mesma regra de public.statement_month_for:
 * compra depois do fechamento vai para a fatura seguinte; se o vencimento é antes do
 * fechamento, a fatura vence no mês seguinte ao fechamento.
 */
export const statementMonthFor = (dateISO: string, closingDay: number, dueDay: number): string => {
  const day = Number(dateISO.slice(8, 10));
  const shift = (day > closingDay ? 1 : 0) + (dueDay <= closingDay ? 1 : 0);
  return addMonths(`${dateISO.slice(0, 7)}-01`, shift).slice(0, 7);
};

const pad = (n: number) => String(n).padStart(2, "0");

/** Datas de fechamento e vencimento da fatura do mês (aaaa-mm). */
export const statementDates = (month: string, closingDay: number, dueDay: number) => {
  const due = `${month}-${pad(dueDay)}`;
  const closingMonth = dueDay <= closingDay ? addMonths(`${month}-01`, -1).slice(0, 7) : month;
  return { closing: `${closingMonth}-${pad(closingDay)}`, due };
};

export type StatementStatus = "aberta" | "fechada" | "paga" | "vencida";

export const statementStatus = (input: {
  month: string;
  closingDay: number;
  dueDay: number;
  totalCents: number;
  paidCents: number;
  today: string;
}): StatementStatus => {
  const { closing, due } = statementDates(input.month, input.closingDay, input.dueDay);
  if (input.today <= closing) return "aberta";
  if (input.paidCents >= input.totalCents) return "paga";
  return input.today > due ? "vencida" : "fechada";
};

export const statementStatusLabels: Record<StatementStatus, string> = {
  aberta: "Aberta",
  fechada: "Fechada",
  paga: "Paga",
  vencida: "Vencida",
};

/** Fatura atual do cartão: a do mês em que cairia uma compra feita hoje. */
export const currentStatementMonth = (today: string, closingDay: number, dueDay: number) =>
  statementMonthFor(today, closingDay, dueDay);
