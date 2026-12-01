import { describe, expect, it } from "vitest";
import { addMonths, monthRange, parseMonth, shiftMonth, todayISO } from "@/lib/dates";
import { buildSeries, defaultStatus, parseTags, splitInstallments } from "@/lib/transactions";
import { transactionSchema } from "@/lib/validation/transaction";

describe("splitInstallments", () => {
  it("divide sem perder centavos", () => {
    expect(splitInstallments(10000, 3)).toEqual([3334, 3333, 3333]);
    expect(splitInstallments(10000, 3).reduce((a, b) => a + b, 0)).toBe(10000);
    expect(splitInstallments(199990, 12).reduce((a, b) => a + b, 0)).toBe(199990);
  });

  it("recusa total ou parcelas inválidos", () => {
    expect(() => splitInstallments(0, 2)).toThrow();
    expect(() => splitInstallments(100.5, 2)).toThrow();
    expect(() => splitInstallments(100, 0)).toThrow();
  });
});

describe("datas", () => {
  it("soma meses usando o último dia quando necessário", () => {
    expect(addMonths("2026-01-31", 1)).toBe("2026-02-28");
    expect(addMonths("2028-01-31", 1)).toBe("2028-02-29");
    expect(addMonths("2026-11-15", 3)).toBe("2027-02-15");
  });

  it("calcula intervalo e navegação de mês", () => {
    expect(monthRange("2026-02")).toEqual({ first: "2026-02-01", last: "2026-02-28" });
    expect(shiftMonth("2026-12", 1)).toBe("2027-01");
    expect(shiftMonth("2026-01", -1)).toBe("2025-12");
  });

  it("usa o fuso de São Paulo para hoje", () => {
    expect(todayISO(new Date("2026-12-01T02:30:00Z"))).toBe("2026-11-30");
    expect(parseMonth("2026-13", new Date("2026-12-01T12:00:00Z"))).toBe("2026-12");
  });
});

describe("buildSeries", () => {
  it("parcelado divide o total em meses", () => {
    const series = buildSeries({ date: "2026-12-10", amountCents: 120000, repeat: "parcelado", count: 3, frequency: "mensal" });
    expect(series.map((s) => [s.date, s.amountCents, s.number])).toEqual([
      ["2026-12-10", 40000, 1],
      ["2027-01-10", 40000, 2],
      ["2027-02-10", 40000, 3],
    ]);
  });

  it("recorrente repete o valor", () => {
    const weekly = buildSeries({ date: "2026-12-01", amountCents: 5000, repeat: "recorrente", count: 3, frequency: "semanal" });
    expect(weekly.map((s) => s.date)).toEqual(["2026-12-01", "2026-12-08", "2026-12-15"]);
    expect(weekly.every((s) => s.amountCents === 5000)).toBe(true);
  });

  it("recorrente aceita uma única vez", () => {
    const once = buildSeries({ date: "2026-12-01", amountCents: 5000, repeat: "recorrente", count: 1, frequency: "mensal" });
    expect(once).toEqual([{ date: "2026-12-01", amountCents: 5000, number: 1, total: 1 }]);
  });

  it("único gera um lançamento", () => {
    expect(buildSeries({ date: "2026-12-01", amountCents: 1, repeat: "nao", count: 1, frequency: "mensal" })).toHaveLength(1);
  });
});

describe("status e tags", () => {
  it("futuro fica pendente", () => {
    expect(defaultStatus("2026-12-02", "2026-12-01")).toBe("pendente");
    expect(defaultStatus("2026-12-01", "2026-12-01")).toBe("pago");
  });

  it("limpa e remove tags repetidas", () => {
    expect(parseTags(" mercado, Viagem 2027 ,MERCADO,, ")).toEqual(["mercado", "Viagem 2027"]);
  });
});

describe("formulário de lançamento", () => {
  const base = {
    kind: "despesa",
    amount: "1.234,56",
    date: "2026-12-01",
    description: "Mercado",
    accountId: "10000000-0000-4000-8000-000000000001",
  };

  it("converte o valor para centavos", () => {
    expect(transactionSchema.parse(base).amount).toBe(123456);
  });

  it("recusa valor zero e data inválida", () => {
    expect(transactionSchema.safeParse({ ...base, amount: "0" }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...base, date: "2026-02-30" }).success).toBe(false);
  });

  it("transferência precisa de destino diferente", () => {
    expect(transactionSchema.safeParse({ ...base, kind: "transferencia" }).success).toBe(false);
    expect(
      transactionSchema.safeParse({ ...base, kind: "transferencia", toAccountId: base.accountId }).success,
    ).toBe(false);
  });

  it("parcelado exige de 2 a 72 parcelas", () => {
    expect(transactionSchema.safeParse({ ...base, repeat: "parcelado", count: "1" }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...base, repeat: "parcelado", count: "12" }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, repeat: "recorrente", count: "1" }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, repeat: "recorrente", count: "0" }).success).toBe(false);
    expect(transactionSchema.safeParse({ ...base, repeat: "recorrente", count: "60" }).success).toBe(true);
    expect(transactionSchema.safeParse({ ...base, repeat: "recorrente", count: "61" }).success).toBe(false);
  });
});
