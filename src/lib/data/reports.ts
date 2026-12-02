import "server-only";
import { cache } from "react";
import { getAccounts, getCategories, getTransactions } from "@/lib/data/finance";
import { getBudgetProgress, getCards, getGoals } from "@/lib/data/organizers";
import { addDays, monthRange, shiftMonth, todayISO } from "@/lib/dates";
import { buildMonthlyReport, type CategoryTotal, type HistoryMonth, type ReportTransaction } from "@/lib/reports";
import { createClient } from "@/lib/supabase/server";

const toNumber = (value: unknown) => Number(value ?? 0);

/** Últimos N meses até o atual: receitas, despesas, patrimônio e orçamentos estourados. */
export const getHistory = cache(async (months = 24): Promise<HistoryMonth[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("monthly_history", { p_months: months });
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    month: String(row.month).slice(0, 7),
    income: toNumber(row.income_cents),
    expense: toNumber(row.expense_cents),
    netWorth: toNumber(row.net_worth_cents),
    budgets: toNumber(row.budgets),
    budgetsOver: toNumber(row.budgets_over),
  }));
});

const spendingByCategory = async (month: string): Promise<CategoryTotal[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("spending_by_category", { p_month: `${month}-01` });
  if (error) throw error;
  return ((data ?? []) as { category_id: string | null; name: string; color: string; total_cents: unknown }[]).map((row) => ({
    id: row.category_id ?? "sem-categoria",
    name: row.name,
    color: row.color,
    total: toNumber(row.total_cents),
  }));
};

const goalProgress = async (month: string) => {
  const supabase = await createClient();
  const { first, last } = monthRange(month);
  const [goals, contributions] = await Promise.all([
    getGoals(),
    supabase.from("goal_contributions").select("goal_id, amount_cents, date").lte("date", last).limit(5000),
  ]);
  if (contributions.error) throw contributions.error;
  const rows = (contributions.data ?? []) as { goal_id: string; amount_cents: unknown; date: string }[];
  return goals
    .map((goal) => {
      const mine = rows.filter((c) => c.goal_id === goal.id);
      return {
        name: goal.name,
        target: goal.target_cents,
        saved: mine.reduce((s, c) => s + toNumber(c.amount_cents), 0),
        monthContribution: mine.filter((c) => c.date >= first).reduce((s, c) => s + toNumber(c.amount_cents), 0),
      };
    })
    .filter((g, i) => !goals[i].archived || g.monthContribution !== 0);
};

/** Tudo o que o relatório de um mês precisa, já calculado. */
export const getMonthlyReport = cache(async (month: string) => {
  const previousMonth = shiftMonth(month, -1);
  const supabase = await createClient();
  const [transactions, accounts, cards, categories, budgets, current, previous, goals, totals] = await Promise.all([
    getTransactions({ month }),
    getAccounts(),
    getCards(),
    getCategories(),
    getBudgetProgress(month),
    spendingByCategory(month),
    spendingByCategory(previousMonth),
    goalProgress(month),
    supabase.rpc("monthly_evolution", { p_month: `${month}-01`, p_months: 2 }),
  ]);
  if (totals.error) throw totals.error;

  const accountName = new Map(accounts.map((a) => [a.id, a.name]));
  const cardName = new Map(cards.map((c) => [c.id, c.name]));
  const categoryById = new Map(categories.map((c) => [c.id, c]));
  const categoryLabel = (id: string | null) => {
    const category = id ? categoryById.get(id) : undefined;
    if (!category) return "Sem categoria";
    const parent = category.parent_id ? categoryById.get(category.parent_id) : undefined;
    return parent ? `${parent.name} › ${category.name}` : category.name;
  };

  const rows: ReportTransaction[] = transactions.map((t) => ({
    date: t.date,
    description: t.description,
    kind: t.kind,
    status: t.status,
    amount: t.amount_cents,
    category: t.kind === "transferencia" ? (t.card_id ? "Pagamento de fatura" : "Transferência") : categoryLabel(t.category_id),
    source:
      t.kind === "transferencia" && t.to_account_id
        ? `${accountName.get(t.account_id ?? "") ?? "Conta"} → ${accountName.get(t.to_account_id) ?? "Conta"}`
        : t.card_id && t.kind !== "transferencia"
          ? `Cartão ${cardName.get(t.card_id) ?? ""}`.trim()
          : (accountName.get(t.account_id ?? "") ?? "Conta"),
  }));

  const prev = ((totals.data ?? []) as { month: string; income_cents: unknown; expense_cents: unknown }[]).find(
    (row) => String(row.month).slice(0, 7) === previousMonth,
  );

  return buildMonthlyReport({
    month,
    previousMonth,
    transactions: rows,
    previousTotals: { income: toNumber(prev?.income_cents), expense: toNumber(prev?.expense_cents) },
    categories: current,
    previousCategories: previous,
    goals,
    budgets: budgets.map((b) => ({ name: b.name, planned: b.planned, spent: b.spent })),
  });
});

/** Dias (aaaa-mm-dd, horário de Brasília) em que algum lançamento foi criado nos últimos 60 dias. */
export const getLoggingDays = async () => {
  const supabase = await createClient();
  const since = addDays(todayISO(), -60);
  const { data, error } = await supabase
    .from("transactions")
    .select("created_at")
    .gte("created_at", `${since}T00:00:00-03:00`)
    .eq("is_sample", false)
    .order("created_at", { ascending: false })
    .limit(3000);
  if (error) throw error;
  return [...new Set((data ?? []).map((row) => todayISO(new Date(row.created_at as string))))];
};
