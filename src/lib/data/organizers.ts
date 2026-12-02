import "server-only";
import { cache } from "react";
import { currentStatementMonth } from "@/lib/cards";
import { monthRange, todayISO } from "@/lib/dates";
import type { BillingCycle } from "@/lib/service-subscriptions";
import { createClient } from "@/lib/supabase/server";

const toNumber = (value: unknown) => Number(value ?? 0);

// ---------------------------------------------------------------------------
// Cartões
// ---------------------------------------------------------------------------

export type CreditCard = {
  id: string;
  name: string;
  limit_cents: number;
  closing_day: number;
  due_day: number;
  payment_account_id: string | null;
  color: string;
  archived: boolean;
};

export type CardStatement = {
  card_id: string;
  month: string;
  total_cents: number;
  paid_cents: number;
  purchases: number;
};

export const getCards = cache(async (): Promise<CreditCard[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("credit_cards")
    .select("id, name, limit_cents, closing_day, due_day, payment_account_id, color, archived")
    .order("archived")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, limit_cents: toNumber(row.limit_cents) })) as CreditCard[];
});

export const getCard = async (id: string) => (await getCards()).find((card) => card.id === id) ?? null;

export const getCardStatements = cache(async (): Promise<CardStatement[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("card_statements")
    .select("card_id, statement_month, total_cents, paid_cents, purchases")
    .order("statement_month");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    card_id: row.card_id as string,
    month: String(row.statement_month).slice(0, 7),
    total_cents: toNumber(row.total_cents),
    paid_cents: toNumber(row.paid_cents),
    purchases: toNumber(row.purchases),
  }));
});

/** Limite usado: tudo o que foi comprado e ainda não foi pago, em todas as faturas. */
export const cardUsage = (card: CreditCard, statements: CardStatement[], today = todayISO()) => {
  const mine = statements.filter((s) => s.card_id === card.id);
  const used = Math.max(0, mine.reduce((sum, s) => sum + s.total_cents - s.paid_cents, 0));
  const currentMonth = currentStatementMonth(today, card.closing_day, card.due_day);
  const current = mine.find((s) => s.month === currentMonth) ?? {
    card_id: card.id,
    month: currentMonth,
    total_cents: 0,
    paid_cents: 0,
    purchases: 0,
  };
  return { used, available: card.limit_cents - used, current };
};

// ---------------------------------------------------------------------------
// Orçamento
// ---------------------------------------------------------------------------

export type BudgetProgress = {
  budgetId: string;
  categoryId: string;
  name: string;
  color: string;
  planned: number;
  spent: number;
  alertPercent: number;
};

export const getBudgetProgress = cache(async (month: string): Promise<BudgetProgress[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("budget_progress", { p_month: `${month}-01` });
  if (error) throw error;
  return ((data ?? []) as Record<string, unknown>[]).map((row) => ({
    budgetId: row.budget_id as string,
    categoryId: row.category_id as string,
    name: row.name as string,
    color: row.color as string,
    planned: toNumber(row.planned_cents),
    spent: toNumber(row.spent_cents),
    alertPercent: toNumber(row.alert_percent),
  }));
});

/** Percentual inteiro gasto do orçamento (pode passar de 100). */
export const budgetPercent = (budget: Pick<BudgetProgress, "planned" | "spent">) =>
  budget.planned > 0 ? Math.floor((budget.spent * 100) / budget.planned) : 0;

// ---------------------------------------------------------------------------
// Agenda: contas a pagar e a receber
// ---------------------------------------------------------------------------

export type AgendaItem = {
  id: string;
  kind: "receita" | "despesa";
  description: string;
  amount_cents: number;
  date: string;
  status: "pago" | "pendente";
  account_id: string | null;
};

export const getAgenda = async (month: string) => {
  const supabase = await createClient();
  const { first, last } = monthRange(month);
  const today = todayISO();
  const [inMonth, overdue] = await Promise.all([
    supabase
      .from("transactions")
      .select("id, kind, description, amount_cents, date, status, account_id")
      .in("kind", ["receita", "despesa"])
      .is("card_id", null)
      .gte("date", first)
      .lte("date", last)
      .order("date")
      .limit(500),
    supabase
      .from("transactions")
      .select("id, kind, description, amount_cents, date, status, account_id")
      .in("kind", ["receita", "despesa"])
      .is("card_id", null)
      .eq("status", "pendente")
      .lt("date", first < today ? first : today)
      .order("date")
      .limit(100),
  ]);
  if (inMonth.error) throw inMonth.error;
  if (overdue.error) throw overdue.error;
  const normalize = (rows: unknown[] | null) =>
    ((rows ?? []) as AgendaItem[]).map((row) => ({ ...row, amount_cents: toNumber(row.amount_cents) }));
  return { items: normalize(inMonth.data), overdue: normalize(overdue.data) };
};

// ---------------------------------------------------------------------------
// Metas
// ---------------------------------------------------------------------------

export type Goal = {
  id: string;
  name: string;
  target_cents: number;
  deadline: string | null;
  color: string;
  archived: boolean;
  saved_cents: number;
};

export const getGoals = cache(async (): Promise<Goal[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goals")
    .select("id, name, target_cents, deadline, color, archived, goal_contributions(amount_cents)")
    .order("archived")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((row) => {
    const { goal_contributions, ...goal } = row as typeof row & { goal_contributions: { amount_cents: unknown }[] };
    return {
      ...goal,
      target_cents: toNumber(goal.target_cents),
      saved_cents: (goal_contributions ?? []).reduce((sum, c) => sum + toNumber(c.amount_cents), 0),
    } as Goal;
  });
});

export const getGoalContributions = async (goalId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("goal_contributions")
    .select("id, amount_cents, date, note")
    .eq("goal_id", goalId)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, amount_cents: toNumber(row.amount_cents) })) as {
    id: string;
    amount_cents: number;
    date: string;
    note: string | null;
  }[];
};

// ---------------------------------------------------------------------------
// Dívidas
// ---------------------------------------------------------------------------

export type Debt = {
  id: string;
  name: string;
  creditor: string | null;
  balance_cents: number;
  interest_rate_bps: number;
  min_payment_cents: number;
  due_day: number | null;
  archived: boolean;
  paid_cents: number;
  /** Saldo devedor depois dos pagamentos registrados. */
  current_cents: number;
};

export const getDebts = cache(async (): Promise<Debt[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debts")
    .select("id, name, creditor, balance_cents, interest_rate_bps, min_payment_cents, due_day, archived, debt_payments(amount_cents)")
    .order("archived")
    .order("created_at");
  if (error) throw error;
  return (data ?? []).map((row) => {
    const { debt_payments, ...debt } = row as typeof row & { debt_payments: { amount_cents: unknown }[] };
    const paid = (debt_payments ?? []).reduce((sum, p) => sum + toNumber(p.amount_cents), 0);
    const balance = toNumber(debt.balance_cents);
    return {
      ...debt,
      balance_cents: balance,
      min_payment_cents: toNumber(debt.min_payment_cents),
      paid_cents: paid,
      current_cents: Math.max(0, balance - paid),
    } as Debt;
  });
});

export const getDebtPayments = async (debtId: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("debt_payments")
    .select("id, amount_cents, date, note")
    .eq("debt_id", debtId)
    .order("date", { ascending: false })
    .limit(200);
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, amount_cents: toNumber(row.amount_cents) })) as {
    id: string;
    amount_cents: number;
    date: string;
    note: string | null;
  }[];
};

// ---------------------------------------------------------------------------
// Assinaturas de serviços
// ---------------------------------------------------------------------------

export type ServiceSubscription = {
  id: string;
  name: string;
  amount_cents: number;
  cycle: BillingCycle;
  next_charge: string;
  category_id: string | null;
  account_id: string | null;
  card_id: string | null;
  active: boolean;
};

export const getServiceSubscriptions = cache(async (): Promise<ServiceSubscription[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("service_subscriptions")
    .select("id, name, amount_cents, cycle, next_charge, category_id, account_id, card_id, active")
    .order("active", { ascending: false })
    .order("next_charge");
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, amount_cents: toNumber(row.amount_cents) })) as ServiceSubscription[];
});

// ---------------------------------------------------------------------------
// Importação
// ---------------------------------------------------------------------------

export const getImportRules = async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("import_rules").select("id, pattern, category_id").order("pattern");
  if (error) throw error;
  return (data ?? []) as { id: string; pattern: string; category_id: string }[];
};

export const getImportBatches = async () => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("import_batches")
    .select("id, file_name, format, created_count, created_at, account_id, card_id")
    .order("created_at", { ascending: false })
    .limit(10);
  if (error) throw error;
  return (data ?? []) as {
    id: string;
    file_name: string;
    format: "ofx" | "csv";
    created_count: number;
    created_at: string;
    account_id: string | null;
    card_id: string | null;
  }[];
};
