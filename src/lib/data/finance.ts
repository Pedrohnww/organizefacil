import "server-only";
import { cache } from "react";
import { monthRange } from "@/lib/dates";
import { createClient } from "@/lib/supabase/server";
import type { TransactionKind } from "@/lib/transactions";

export type AccountType = "corrente" | "poupanca" | "dinheiro" | "investimento" | "outro";

export const accountTypeLabels: Record<AccountType, string> = {
  corrente: "Conta corrente",
  poupanca: "Poupança",
  dinheiro: "Dinheiro",
  investimento: "Investimentos",
  outro: "Outra",
};

export type Account = {
  id: string;
  name: string;
  type: AccountType;
  color: string;
  include_in_total: boolean;
  archived: boolean;
  initial_balance_cents: number;
  balance_cents: number;
};

export type Category = {
  id: string;
  parent_id: string | null;
  name: string;
  kind: "receita" | "despesa";
  color: string;
  archived: boolean;
};

export type CategoryNode = Category & { children: Category[] };

export type Transaction = {
  id: string;
  kind: TransactionKind;
  amount_cents: number;
  date: string;
  description: string;
  notes: string | null;
  status: "pago" | "pendente";
  account_id: string | null;
  card_id: string | null;
  statement_month: string | null;
  to_account_id: string | null;
  category_id: string | null;
  installment_group_id: string | null;
  installment_number: number | null;
  installment_total: number | null;
  recurrence_group_id: string | null;
  attachment_path: string | null;
  tags: { id: string; name: string }[];
};

const toNumber = (value: unknown) => Number(value ?? 0);

export const getAccounts = cache(async (): Promise<Account[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("account_balances")
    .select("id, name, type, color, include_in_total, archived, initial_balance_cents, balance_cents")
    .order("archived")
    .order("name");
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    initial_balance_cents: toNumber(row.initial_balance_cents),
    balance_cents: toNumber(row.balance_cents),
  })) as Account[];
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, parent_id, name, kind, color, archived")
    .order("name");
  if (error) throw error;
  return (data ?? []) as Category[];
});

/** Categorias principais com as subcategorias dentro, por tipo. */
export const toCategoryTree = (categories: Category[], kind?: Category["kind"]): CategoryNode[] => {
  const roots = categories.filter((c) => !c.parent_id && (!kind || c.kind === kind));
  return roots.map((root) => ({
    ...root,
    children: categories.filter((c) => c.parent_id === root.id),
  }));
};

export const getTags = cache(async () => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("tags").select("id, name").order("name");
  if (error) throw error;
  return (data ?? []) as { id: string; name: string }[];
});

export type TransactionFilters = {
  month: string;
  kind?: TransactionKind;
  accountId?: string;
  cardId?: string;
  categoryId?: string;
  tagId?: string;
  search?: string;
  status?: "pago" | "pendente";
};

const transactionColumns =
  "id, kind, amount_cents, date, description, notes, status, account_id, card_id, statement_month, to_account_id, category_id, installment_group_id, installment_number, installment_total, recurrence_group_id, attachment_path, transaction_tags(tags(id, name))";

type RawTransaction = Omit<Transaction, "tags"> & {
  transaction_tags: { tags: { id: string; name: string } | null }[] | null;
};

const normalize = (row: RawTransaction): Transaction => {
  const { transaction_tags, ...rest } = row;
  return {
    ...rest,
    amount_cents: toNumber(rest.amount_cents),
    tags: (transaction_tags ?? []).flatMap((link) => (link.tags ? [link.tags] : [])),
  };
};

export const getTransactions = async (filters: TransactionFilters): Promise<Transaction[]> => {
  const supabase = await createClient();
  const { first, last } = monthRange(filters.month);
  const categories = filters.categoryId ? await getCategories() : [];

  let query = supabase
    .from("transactions")
    .select(filters.tagId ? transactionColumns.replace("transaction_tags(", "transaction_tags!inner(") : transactionColumns)
    .gte("date", first)
    .lte("date", last)
    .order("date", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(1000);

  if (filters.kind) query = query.eq("kind", filters.kind);
  if (filters.status) query = query.eq("status", filters.status);
  if (filters.accountId) query = query.or(`account_id.eq.${filters.accountId},to_account_id.eq.${filters.accountId}`);
  if (filters.cardId) query = query.eq("card_id", filters.cardId);
  if (filters.categoryId) {
    // Filtrar por uma categoria principal inclui as subcategorias.
    const ids = [filters.categoryId, ...categories.filter((c) => c.parent_id === filters.categoryId).map((c) => c.id)];
    query = query.in("category_id", ids);
  }
  if (filters.tagId) query = query.eq("transaction_tags.tag_id", filters.tagId);
  if (filters.search) {
    const term = filters.search.replace(/[%,()]/g, " ").trim();
    if (term) query = query.or(`description.ilike.%${term}%,notes.ilike.%${term}%`);
  }

  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as unknown as RawTransaction[]).map(normalize);
};

export const getTransaction = async (id: string): Promise<Transaction | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.from("transactions").select(transactionColumns).eq("id", id).maybeSingle();
  if (error) throw error;
  return data ? normalize(data as unknown as RawTransaction) : null;
};

export type DashboardSummary = {
  balance: number;
  incomePaid: number;
  expensePaid: number;
  incomePending: number;
  expensePending: number;
  leftover: number;
};

export const getDashboard = async (month: string) => {
  const supabase = await createClient();
  const day = `${month}-01`;
  const [summary, byCategory, evolution] = await Promise.all([
    supabase.rpc("dashboard_summary", { p_month: day }).maybeSingle(),
    supabase.rpc("spending_by_category", { p_month: day }),
    supabase.rpc("monthly_evolution", { p_month: day, p_months: 6 }),
  ]);
  if (summary.error) throw summary.error;
  if (byCategory.error) throw byCategory.error;
  if (evolution.error) throw evolution.error;

  const s = (summary.data ?? {}) as Record<string, unknown>;
  return {
    summary: {
      balance: toNumber(s.balance_cents),
      incomePaid: toNumber(s.income_paid_cents),
      expensePaid: toNumber(s.expense_paid_cents),
      incomePending: toNumber(s.income_pending_cents),
      expensePending: toNumber(s.expense_pending_cents),
      leftover: toNumber(s.leftover_cents),
    } satisfies DashboardSummary,
    byCategory: ((byCategory.data ?? []) as { category_id: string | null; name: string; color: string; total_cents: unknown }[]).map(
      (row) => ({ id: row.category_id ?? "sem-categoria", name: row.name, color: row.color, total: toNumber(row.total_cents) }),
    ),
    evolution: ((evolution.data ?? []) as { month: string; income_cents: unknown; expense_cents: unknown }[]).map((row) => ({
      month: row.month.slice(0, 10),
      income: toNumber(row.income_cents),
      expense: toNumber(row.expense_cents),
    })),
  };
};

/** Despesas pendentes que vencem entre hoje e daqui a N dias (para os alertas). */
export const getUpcomingBills = async (fromISO: string, toISO: string) => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("transactions")
    .select("id, description, amount_cents, date")
    .eq("kind", "despesa")
    .eq("status", "pendente")
    .is("card_id", null)
    .gte("date", fromISO)
    .lte("date", toISO)
    .order("date")
    .limit(5);
  if (error) throw error;
  return (data ?? []).map((row) => ({ ...row, amount_cents: toNumber(row.amount_cents) })) as {
    id: string;
    description: string;
    amount_cents: number;
    date: string;
  }[];
};

/** Pendências vencidas (antes de hoje) ainda não pagas. */
export const getOverdueCount = async (todayISO: string) => {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("transactions")
    .select("id", { count: "exact", head: true })
    .eq("kind", "despesa")
    .eq("status", "pendente")
    .is("card_id", null)
    .lt("date", todayISO);
  if (error) throw error;
  return count ?? 0;
};
