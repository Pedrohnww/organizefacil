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
