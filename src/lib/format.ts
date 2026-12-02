const brl = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

const dateFormatter = new Intl.DateTimeFormat("pt-BR", {
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  timeZone: "America/Sao_Paulo",
});

/** Formata centavos (inteiro) como moeda brasileira. Ex.: 3500 -> "R$ 35,00". */
export const formatCents = (cents: number): string => {
  if (!Number.isInteger(cents)) {
    throw new Error("Valores monetários devem ser inteiros em centavos.");
  }
  return brl.format(cents / 100);
};

/** Converte texto digitado ("1.234,56", "35", "R$ 0,99") em centavos, sem usar float na soma. */
export const parseBRLToCents = (input: string): number | null => {
  const cleaned = input.replace(/[R$\s]/g, "").replace(/\./g, "");
  if (!/^-?\d+(,\d{1,2})?$/.test(cleaned)) return null;
  const negative = cleaned.startsWith("-");
  const [reais, centavos = ""] = cleaned.replace("-", "").split(",");
  const cents = Number(reais) * 100 + Number(centavos.padEnd(2, "0"));
  return negative ? -cents : cents;
};

/** Data no formato dd/mm/aaaa, no fuso de São Paulo. */
export const formatDate = (date: Date | string): string =>
  dateFormatter.format(typeof date === "string" ? new Date(date) : date);

/** Centavos no formato do campo de valor ("1.234,56"), sem o "R$". */
export const centsToInput = (cents: number): string =>
  formatCents(Math.abs(cents)).replace(/^R\$\s?/, "").replace(/\s/g, "");

/** Pontos-base no formato "1,99" (percentual com duas casas). */
export const bpsToInput = (bps: number): string => `${Math.floor(bps / 100)},${String(bps % 100).padStart(2, "0")}`;

/** "2026-12-05" -> "05/12/2026", sem passar por fuso horário. */
export const formatISODate = (iso: string): string => `${iso.slice(8, 10)}/${iso.slice(5, 7)}/${iso.slice(0, 4)}`;
