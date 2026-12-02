import { describe, expect, it } from "vitest";
import { statementDates, statementMonthFor, statementStatus } from "@/lib/cards";
import { monthlyInterest, simulatePayoff } from "@/lib/debts";
import { normalizeForRule, parseAmount, parseCSV, parseDate, parseOFX, parseStatement, ruleFromDescription, suggestCategory } from "@/lib/importers";
import { monthlyEquivalent, nextChargeAfter, yearlyCost } from "@/lib/service-subscriptions";

describe("cartões", () => {
  it("mês da fatura segue o fechamento (igual ao banco)", () => {
    expect(statementMonthFor("2026-12-05", 5, 12)).toBe("2026-12");
    expect(statementMonthFor("2026-12-06", 5, 12)).toBe("2027-01");
    expect(statementMonthFor("2026-12-20", 25, 5)).toBe("2027-01");
    expect(statementMonthFor("2026-12-26", 25, 5)).toBe("2027-02");
  });

  it("datas de fechamento e vencimento", () => {
    expect(statementDates("2027-01", 25, 5)).toEqual({ closing: "2026-12-25", due: "2027-01-05" });
    expect(statementDates("2026-12", 5, 12)).toEqual({ closing: "2026-12-05", due: "2026-12-12" });
  });

  it("situação da fatura", () => {
    const base = { month: "2026-12", closingDay: 5, dueDay: 12, totalCents: 10000, paidCents: 0 };
    expect(statementStatus({ ...base, today: "2026-12-04" })).toBe("aberta");
    expect(statementStatus({ ...base, today: "2026-12-08" })).toBe("fechada");
    expect(statementStatus({ ...base, today: "2026-12-13" })).toBe("vencida");
    expect(statementStatus({ ...base, paidCents: 10000, today: "2026-12-13" })).toBe("paga");
  });
});

describe("dívidas", () => {
  const debts = [
    { id: "a", name: "Cartão", balanceCents: 100000, rateBps: 1200, minPaymentCents: 5000 },
    { id: "b", name: "Loja", balanceCents: 80000, rateBps: 200, minPaymentCents: 5000 },
  ];

  it("juros em centavos inteiros", () => {
    expect(monthlyInterest(100000, 199)).toBe(1990);
    expect(monthlyInterest(333, 150)).toBe(5);
  });

  it("bola de neve quita a menor primeiro; avalanche, a de maior juros", () => {
    expect(simulatePayoff(debts, "bola_de_neve", 40000).order[0].id).toBe("b");
    expect(simulatePayoff(debts, "avalanche", 40000).order[0].id).toBe("a");
  });

  it("avalanche paga menos juros", () => {
    const snowball = simulatePayoff(debts, "bola_de_neve", 40000);
    const avalanche = simulatePayoff(debts, "avalanche", 40000);
    expect(avalanche.totalInterestCents).toBeLessThanOrEqual(snowball.totalInterestCents);
    expect(Number.isInteger(avalanche.totalPaidCents)).toBe(true);
  });

  it("avisa quando o pagamento não cobre os juros", () => {
    const result = simulatePayoff([{ id: "x", name: "X", balanceCents: 1000000, rateBps: 1000, minPaymentCents: 5000 }], "avalanche", 0);
    expect(result.neverEnds).toBe(true);
  });
});

describe("assinaturas", () => {
  it("custo mensal e anual", () => {
    expect(monthlyEquivalent(3990, "mensal")).toBe(3990);
    expect(monthlyEquivalent(11990, "anual")).toBe(999);
    expect(monthlyEquivalent(1000, "semanal")).toBe(4333);
    expect(yearlyCost(3990, "mensal")).toBe(47880);
  });

  it("próxima cobrança", () => {
    expect(nextChargeAfter("2026-01-31", "mensal")).toBe("2026-02-28");
    expect(nextChargeAfter("2026-12-28", "semanal")).toBe("2027-01-04");
    expect(nextChargeAfter("2026-12-01", "anual")).toBe("2027-12-01");
  });
});

describe("importação", () => {
  it("valores e datas em formatos comuns", () => {
    expect(parseAmount("1.234,56")).toBe(123456);
    expect(parseAmount("-1234.56")).toBe(-123456);
    expect(parseAmount("R$ 12,00")).toBe(1200);
    expect(parseAmount("abc")).toBeNull();
    expect(parseDate("05/12/2026")).toBe("2026-12-05");
    expect(parseDate("20261205120000[-3:BRT]")).toBe("2026-12-05");
    expect(parseDate("31/02/2026")).toBeNull();
  });

  it("lê OFX no formato SGML", () => {
    const ofx = `OFXHEADER:100
<OFX><BANKMSGSRSV1><STMTTRNRS><STMTRS><BANKTRANLIST>
<STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20261203100000[-3:BRT]<TRNAMT>-45.90<FITID>abc1<MEMO>DROGASIL 123
</STMTTRN>
<STMTTRN><TRNTYPE>CREDIT<DTPOSTED>20261205<TRNAMT>3500.00<FITID>abc2<NAME>Salario
</STMTTRN>
</BANKTRANLIST></STMTRS></STMTTRNRS></BANKMSGSRSV1></OFX>`;
    const result = parseOFX(ofx);
    expect(result.rows).toEqual([
      { externalId: "abc1", date: "2026-12-03", description: "DROGASIL 123", amountCents: -4590 },
      { externalId: "abc2", date: "2026-12-05", description: "Salario", amountCents: 350000 },
    ]);
  });

  it("lê CSV com ponto e vírgula e com vírgula", () => {
    const semicolon = parseCSV('Data;Descrição;Valor\n03/12/2026;"Mercado; Central";-120,50\n04/12/2026;Pix recebido;300,00\nlinha ruim;;');
    expect(semicolon.rows.map((r) => [r.date, r.description, r.amountCents])).toEqual([
      ["2026-12-03", "Mercado; Central", -12050],
      ["2026-12-04", "Pix recebido", 30000],
    ]);
    expect(semicolon.skipped).toBe(1);

    const nubank = parseStatement("fatura.csv", "date,title,amount\n2026-12-03,Uber *Trip,23.40\n2026-12-03,Uber *Trip,23.40");
    expect(nubank.rows).toHaveLength(2);
    expect(nubank.rows[0].externalId).not.toBe(nubank.rows[1].externalId);
    expect(nubank.rows[0].amountCents).toBe(2340);
  });

  it("CSV com colunas de entrada e saída", () => {
    const result = parseCSV("Data;Histórico;Entrada;Saída\n01/12/2026;Tarifa;;12,90\n02/12/2026;Depósito;100,00;");
    expect(result.rows.map((r) => r.amountCents)).toEqual([-1290, 10000]);
  });

  it("regras de categoria", () => {
    expect(normalizeForRule("Pagamento PIX - Drogasil Farmácia 123")).toBe("pagamento pix drogasil farmacia");
    expect(ruleFromDescription("PAG*Drogasil Farmácia 123")).toBe("drogasil farmacia");
    const rules = [
      { pattern: "drogasil", category_id: "farmacia" },
      { pattern: "uber eats", category_id: "delivery" },
      { pattern: "uber", category_id: "app" },
    ];
    expect(suggestCategory("UBER EATS *PEDIDO", rules)).toBe("delivery");
    expect(suggestCategory("Uber *Trip", rules)).toBe("app");
    expect(suggestCategory("Padaria", rules)).toBeUndefined();
  });
});

describe("metas", () => {
  it("calcula quanto guardar por mês até o prazo", async () => {
    const { goalPlan, monthsUntil } = await import("@/lib/goals");
    expect(monthsUntil("2026-12-01", "2026-12-20")).toBe(1);
    expect(monthsUntil("2026-12-01", "2027-05-31")).toBe(6);
    const plan = goalPlan({ target_cents: 600_000, saved_cents: 100_000, deadline: "2027-05-31" }, "2026-12-01");
    expect(plan).toMatchObject({ remaining: 500_000, percent: 16, perMonth: 83_334, late: false, done: false });
    expect(goalPlan({ target_cents: 1000, saved_cents: 1500, deadline: null }, "2026-12-01")).toMatchObject({ done: true, percent: 150, perMonth: null });
    expect(goalPlan({ target_cents: 1000, saved_cents: 0, deadline: "2026-11-01" }, "2026-12-01").late).toBe(true);
  });
});
