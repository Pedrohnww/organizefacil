const TZ = "America/Sao_Paulo";

const monthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "long", year: "numeric", timeZone: "UTC" });
const shortMonthFormatter = new Intl.DateTimeFormat("pt-BR", { month: "short", timeZone: "UTC" });
const weekdayFormatter = new Intl.DateTimeFormat("pt-BR", {
  weekday: "long",
  day: "2-digit",
  month: "long",
  timeZone: "UTC",
});

/** Data de hoje (aaaa-mm-dd) no fuso de São Paulo. */
export const todayISO = (now: Date = new Date()): string => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
  return parts; // en-CA já sai como aaaa-mm-dd
};

export const isISODate = (value: string): boolean => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
};

const toUTC = (iso: string) => new Date(`${iso}T00:00:00Z`);
const fromUTC = (date: Date) => date.toISOString().slice(0, 10);

/** Soma meses mantendo o dia; se o mês não tem esse dia, usa o último (31/01 + 1 mês = 28/02). */
export const addMonths = (iso: string, months: number): string => {
  const [year, month, day] = iso.split("-").map(Number);
  const target = new Date(Date.UTC(year, month - 1 + months, 1));
  const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
  target.setUTCDate(Math.min(day, lastDay));
  return fromUTC(target);
};

export const addDays = (iso: string, days: number): string => {
  const date = toUTC(iso);
  date.setUTCDate(date.getUTCDate() + days);
  return fromUTC(date);
};

/** "2026-12" a partir de uma data ou do texto da URL; inválido vira o mês atual. */
export const parseMonth = (value: string | undefined | null, now: Date = new Date()): string =>
  value && /^\d{4}-(0[1-9]|1[0-2])$/.test(value) ? value : todayISO(now).slice(0, 7);

export const monthRange = (month: string) => {
  const first = `${month}-01`;
  const last = addDays(addMonths(first, 1), -1);
  return { first, last };
};

export const shiftMonth = (month: string, delta: number) => addMonths(`${month}-01`, delta).slice(0, 7);

/** "dezembro de 2026" */
export const monthLabel = (month: string) => monthFormatter.format(toUTC(`${month}-01`));

/** "dez" */
export const shortMonthLabel = (iso: string) => shortMonthFormatter.format(toUTC(iso)).replace(".", "");

/** "terça-feira, 01 de dezembro" */
export const dayLabel = (iso: string) => weekdayFormatter.format(toUTC(iso));

/** Diferença em dias entre duas datas aaaa-mm-dd. */
export const daysBetween = (fromISO: string, toISO: string) =>
  Math.round((toUTC(toISO).getTime() - toUTC(fromISO).getTime()) / 86_400_000);
