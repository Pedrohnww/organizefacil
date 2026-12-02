/** Contas do painel do admin. Funções puras, testadas em admin.test.ts. */

export type AdminStatus = "trialing" | "active" | "past_due" | "canceled" | "expired" | "sem_assinatura";

export const ADMIN_STATUSES = ["trialing", "active", "past_due", "canceled", "expired"] as const;

export const statusLabel: Record<AdminStatus, string> = {
  trialing: "Em teste",
  active: "Assinante",
  past_due: "Pagamento atrasado",
  canceled: "Cancelou",
  expired: "Teste acabou",
  sem_assinatura: "Sem assinatura",
};

export const isAdminStatus = (value: unknown): value is AdminStatus =>
  typeof value === "string" && value in statusLabel;

/** Porcentagem inteira (0 a 100) ou null quando não há base para comparar. */
export const percent = (part: number, whole: number): number | null =>
  whole > 0 ? Math.round((part / whole) * 100) : null;

/** Quem pagou pelo menos uma vez, dentre quem já terminou o teste. */
export const conversionRate = (payingEver: number, trialsFinished: number) => percent(payingEver, trialsFinished);

/** Cancelamentos dos últimos 30 dias sobre a base que existia (ativos de hoje + quem saiu). */
export const churnRate = (canceled30d: number, active: number) => percent(canceled30d, active + canceled30d);

/** Variação em relação ao período anterior, em %. null quando o anterior é zero. */
export const change = (current: number, previous: number): number | null =>
  previous > 0 ? Math.round(((current - previous) / previous) * 100) : null;

export const formatPercent = (value: number | null) => (value === null ? "—" : `${value}%`);

export const formatChange = (value: number | null) =>
  value === null ? null : `${value > 0 ? "+" : value < 0 ? "−" : ""}${Math.abs(value)}%`;

/** Data e hora no fuso de São Paulo, ou "—". */
const dateTime = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});
export const formatDateTime = (value: string | null | undefined) => (value ? dateTime.format(new Date(value)) : "—");

/** "há 3 dias", "hoje", "nunca". */
export const relativeDays = (value: string | null | undefined, now: Date = new Date()) => {
  if (!value) return "nunca";
  const days = Math.floor((now.getTime() - new Date(value).getTime()) / 86_400_000);
  if (days <= 0) return "hoje";
  if (days === 1) return "ontem";
  if (days < 30) return `há ${days} dias`;
  const months = Math.floor(days / 30);
  return months === 1 ? "há 1 mês" : `há ${months} meses`;
};

export const PAGE_SIZE = 25;

export const parsePage = (value: unknown) => {
  const n = Number(typeof value === "string" ? value : 1);
  return Number.isInteger(n) && n >= 1 && n <= 10_000 ? n : 1;
};
