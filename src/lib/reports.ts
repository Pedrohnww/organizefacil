/**
 * Cálculos do relatório mensal e da linha do tempo (sem acesso ao banco, para testar).
 * Todos os valores em centavos inteiros.
 */

export type HistoryMonth = {
  /** "2026-11" */
  month: string;
  income: number;
  expense: number;
  /** Soma das contas no fim do mês (ou hoje, no mês atual). */
  netWorth: number;
  budgets: number;
  budgetsOver: number;
};

export type ReportTransaction = {
  date: string;
  description: string;
  kind: "receita" | "despesa" | "transferencia";
  status: "pago" | "pendente";
  amount: number;
  category: string;
  source: string;
};

export type CategoryTotal = { id: string; name: string; color: string; total: number };

export type ReportGoal = {
  name: string;
  target: number;
  /** Guardado até o fim do mês do relatório. */
  saved: number;
  /** Guardado (ou retirado) dentro do mês. */
  monthContribution: number;
};

export type ReportBudget = { name: string; planned: number; spent: number };

export type CategoryComparison = CategoryTotal & {
  previous: number;
  delta: number;
  /** null quando não houve gasto no mês anterior. */
  deltaPercent: number | null;
};

export type MonthlyReport = {
  month: string;
  income: number;
  expense: number;
  saved: number;
  /** Percentual da renda que sobrou (null sem renda). */
  savedPercent: number | null;
  previous: { month: string; income: number; expense: number; saved: number };
  biggestExpense: ReportTransaction | null;
  categories: CategoryComparison[];
  /** Categoria cujo gasto mais subiu em reais em relação ao mês anterior. */
  fastestGrowing: CategoryComparison | null;
  goals: (ReportGoal & { percent: number })[];
  budgets: (ReportBudget & { percent: number })[];
  budgetsOver: number;
  transactions: ReportTransaction[];
  pendingCount: number;
};

/** Percentual inteiro, arredondado para baixo, limitado entre 0 e 100. */
export const clampPercent = (part: number, whole: number) =>
  whole > 0 ? Math.max(0, Math.min(100, Math.floor((part * 100) / whole))) : 0;

export const compareCategories = (current: CategoryTotal[], previous: CategoryTotal[]): CategoryComparison[] => {
  const before = new Map(previous.map((c) => [c.id, c.total]));
  const rows = current.map((c) => {
    const prev = before.get(c.id) ?? 0;
    return {
      ...c,
      previous: prev,
      delta: c.total - prev,
      deltaPercent: prev > 0 ? Math.round(((c.total - prev) * 100) / prev) : null,
    };
  });
  // Categorias que tiveram gasto no mês anterior e zeraram agora também entram na comparação.
  for (const p of previous) {
    if (!current.some((c) => c.id === p.id)) {
      rows.push({ ...p, total: 0, previous: p.total, delta: -p.total, deltaPercent: -100 });
    }
  }
  return rows.sort((a, b) => b.total - a.total || b.previous - a.previous);
};

export const buildMonthlyReport = (input: {
  month: string;
  previousMonth: string;
  transactions: ReportTransaction[];
  previousTotals: { income: number; expense: number };
  categories: CategoryTotal[];
  previousCategories: CategoryTotal[];
  goals: ReportGoal[];
  budgets: ReportBudget[];
}): MonthlyReport => {
  const flows = input.transactions.filter((t) => t.kind !== "transferencia");
  const income = flows.filter((t) => t.kind === "receita").reduce((s, t) => s + t.amount, 0);
  const expense = flows.filter((t) => t.kind === "despesa").reduce((s, t) => s + t.amount, 0);
  const saved = income - expense;

  const biggestExpense = flows
    .filter((t) => t.kind === "despesa")
    .reduce<ReportTransaction | null>((max, t) => (!max || t.amount > max.amount ? t : max), null);

  const categories = compareCategories(input.categories, input.previousCategories);
  const growing = categories.filter((c) => c.delta > 0 && c.previous > 0);
  const fastestGrowing = growing.reduce<CategoryComparison | null>((max, c) => (!max || c.delta > max.delta ? c : max), null);

  const budgets = input.budgets.map((b) => ({ ...b, percent: b.planned > 0 ? Math.floor((b.spent * 100) / b.planned) : 0 }));

  return {
    month: input.month,
    income,
    expense,
    saved,
    savedPercent: income > 0 ? Math.round((saved * 100) / income) : null,
    previous: {
      month: input.previousMonth,
      income: input.previousTotals.income,
      expense: input.previousTotals.expense,
      saved: input.previousTotals.income - input.previousTotals.expense,
    },
    biggestExpense,
    categories,
    fastestGrowing,
    goals: input.goals.map((g) => ({ ...g, percent: clampPercent(g.saved, g.target) })),
    budgets,
    budgetsOver: budgets.filter((b) => b.spent > b.planned).length,
    transactions: [...input.transactions].sort((a, b) => a.date.localeCompare(b.date)),
    pendingCount: input.transactions.filter((t) => t.status === "pendente").length,
  };
};

/** Meses com movimento, do primeiro até o atual (o mês atual sempre aparece). */
export const activeHistory = (history: HistoryMonth[]): HistoryMonth[] => {
  const first = history.findIndex((m) => m.income + m.expense > 0 || m.budgets > 0);
  return first === -1 ? history.slice(-1) : history.slice(first);
};

export type TimelinePoint = HistoryMonth & { saved: number; accumulated: number };

/** Economia do mês (receitas − despesas) e economia acumulada desde o primeiro mês. */
export const buildTimeline = (history: HistoryMonth[]): TimelinePoint[] => {
  let accumulated = 0;
  return history.map((m) => {
    const saved = m.income - m.expense;
    accumulated += saved;
    return { ...m, saved, accumulated };
  });
};
