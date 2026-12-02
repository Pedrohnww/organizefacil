import "server-only";
import type { AdminStatus } from "@/lib/admin";
import { createClient } from "@/lib/supabase/server";

// Todas as funções do banco recusam quem não é admin (ver a migração do painel).

export type AdminOverview = {
  users_total: number;
  users_7d: number;
  users_30d: number;
  active_users_7d: number;
  trialing: number;
  trials_ending_3d: number;
  expired: number;
  active: number;
  past_due: number;
  canceled: number;
  canceled_30d: number;
  mrr_cents: number;
  at_risk_cents: number;
  revenue_month_cents: number;
  revenue_prev_month_cents: number;
  revenue_total_cents: number;
  paying_ever: number;
  trials_finished: number;
  payments_failed_30d: number;
  webhook_errors_7d: number;
  testimonials_pending: number;
};

export type AdminUserRow = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  last_activity_at: string | null;
  is_admin: boolean;
  status: AdminStatus;
  trial_ends_at: string | null;
  current_period_end: string | null;
  paid_total_cents: number;
  total_count: number;
};

export type AdminUserDetail = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
  last_sign_in_at: string | null;
  is_admin: boolean;
  onboarding_done: boolean;
  subscription: {
    status: AdminStatus;
    raw_status: string;
    price_cents: number;
    trial_ends_at: string | null;
    current_period_end: string | null;
    payment_method: "card" | "pix" | null;
    card_brand: string | null;
    card_last4: string | null;
    cancel_at_period_end: boolean;
    canceled_at: string | null;
  } | null;
  payments: { id: string; amount_cents: number; status: string; status_detail: string | null; paid_at: string | null; created_at: string }[];
  usage: { transactions: number; transactions_30d: number; last_activity_at: string | null; accounts: number; goals: number };
  actions: { action: string; detail: Record<string, unknown>; created_at: string }[];
};

const toNumbers = <T extends Record<string, unknown>>(row: T) =>
  Object.fromEntries(Object.entries(row).map(([k, v]) => [k, typeof v === "string" && /^\d+$/.test(v) ? Number(v) : v])) as T;

export const getAdminOverview = async (): Promise<AdminOverview> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_overview");
  if (error) throw error;
  return toNumbers(data as Record<string, unknown>) as AdminOverview;
};

export const getSignupsDaily = async (days = 30) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_signups_daily", { p_days: days });
  if (error) throw error;
  return (data ?? []) as { day: string; signups: number }[];
};

export const getRevenueMonthly = async (months = 12) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_revenue_monthly", { p_months: months });
  if (error) throw error;
  return ((data ?? []) as { month: string; revenue_cents: number | string; payments: number }[]).map((r) => ({
    ...r,
    revenue_cents: Number(r.revenue_cents),
  }));
};

export const getAdminUsers = async (opts: { search?: string; status?: AdminStatus; limit: number; offset: number }) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_users", {
    p_search: opts.search || null,
    p_status: opts.status ?? null,
    p_limit: opts.limit,
    p_offset: opts.offset,
  });
  if (error) throw error;
  const rows = ((data ?? []) as AdminUserRow[]).map((r) => ({
    ...r,
    paid_total_cents: Number(r.paid_total_cents),
    total_count: Number(r.total_count),
  }));
  return { rows, total: rows[0]?.total_count ?? 0 };
};

export const getAdminUser = async (id: string): Promise<AdminUserDetail | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_user_detail", { p_user: id });
  if (error) throw error;
  return (data as AdminUserDetail | null) ?? null;
};

export const getWebhookIssues = async (limit = 10) => {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("admin_webhook_issues", { p_limit: limit });
  if (error) throw error;
  return (data ?? []) as { id: string; topic: string; resource_id: string; error: string; created_at: string }[];
};
