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
  budgets?: { categoryId: string; name: string; planned: number; spent: number; alertPercent: number }[];
  invoices?: { cardId: string; cardName: string; due: string; remainingCents: number }[];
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

  for (const invoice of input.invoices ?? []) {
    const days = daysBetween(input.today, invoice.due);
    if (invoice.remainingCents <= 0 || days > 5) continue;
    alerts.push({
      id: `fatura-${invoice.cardId}`,
      tone: days < 0 ? "danger" : "warning",
      text:
        days < 0
          ? `A fatura do ${invoice.cardName} venceu e faltam ${formatCents(invoice.remainingCents)}.`
          : `A fatura do ${invoice.cardName} ${dueText(days)} (${formatCents(invoice.remainingCents)}).`,
      href: `/app/cartoes/${invoice.cardId}`,
    });
  }

  if (input.isCurrentMonth) {
    for (const budget of input.budgets ?? []) {
      if (budget.planned <= 0) continue;
      const percent = Math.floor((budget.spent * 100) / budget.planned);
      if (percent < budget.alertPercent) continue;
      alerts.push({
        id: `orcamento-${budget.categoryId}`,
        tone: percent >= 100 ? "danger" : "warning",
        text:
          percent >= 100
            ? `Você passou do orçamento de ${budget.name} em ${formatCents(budget.spent - budget.planned)}.`
            : `Você já usou ${percent}% do orçamento de ${budget.name}.`,
        href: "/app/orcamento",
      });
    }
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
