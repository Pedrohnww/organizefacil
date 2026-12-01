import { daysBetween } from "@/lib/dates";
import { formatCents } from "@/lib/format";

export type SmartAlert = { id: string; tone: "warning" | "danger" | "info"; text: string; href?: string };

const dueText = (days: number) => (days === 0 ? "vence hoje" : days === 1 ? "vence amanhã" : `vence em ${days} dias`);

/** Alertas do painel a partir de contas a vencer, atrasadas e da previsão do mês. */
export const buildAlerts = (input: {
  today: string;
  upcoming: { id: string; description: string; amount_cents: number; date: string }[];
  overdueCount: number;
  leftoverCents: number;
  isCurrentMonth: boolean;
}): SmartAlert[] => {
  const alerts: SmartAlert[] = [];

  if (input.overdueCount > 0) {
    alerts.push({
      id: "atrasadas",
      tone: "danger",
      text:
        input.overdueCount === 1
          ? "Você tem 1 conta atrasada ainda marcada como pendente."
          : `Você tem ${input.overdueCount} contas atrasadas ainda marcadas como pendentes.`,
      href: "/app/lancamentos?status=pendente",
    });
  }

  for (const bill of input.upcoming) {
    alerts.push({
      id: bill.id,
      tone: "warning",
      text: `${bill.description} ${dueText(daysBetween(input.today, bill.date))} (${formatCents(bill.amount_cents)}).`,
      href: `/app/lancamentos/${bill.id}`,
    });
  }

  if (input.isCurrentMonth && input.leftoverCents < 0) {
    alerts.push({
      id: "previsao",
      tone: "danger",
      text: `Com as contas pendentes do mês, seu saldo fica negativo em ${formatCents(-input.leftoverCents)}.`,
    });
  }

  return alerts;
};
