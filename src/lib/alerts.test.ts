import { describe, expect, it } from "vitest";
import { buildAlerts } from "@/lib/alerts";

const normalize = (s: string) => s.replace(/\s/g, " ");

describe("buildAlerts", () => {
  it("avisa contas que vencem em breve", () => {
    const alerts = buildAlerts({
      today: "2026-12-01",
      upcoming: [
        { id: "1", description: "Conta de luz", amount_cents: 18000, date: "2026-12-04" },
        { id: "2", description: "Internet", amount_cents: 9990, date: "2026-12-01" },
      ],
      overdueCount: 0,
      leftoverCents: 1000,
      isCurrentMonth: true,
    });
    expect(alerts.map((a) => normalize(a.text))).toEqual([
      "Conta de luz vence em 3 dias (R$ 180,00).",
      "Internet vence hoje (R$ 99,90).",
    ]);
  });

  it("avisa atrasos e saldo previsto negativo", () => {
    const alerts = buildAlerts({ today: "2026-12-01", upcoming: [], overdueCount: 2, leftoverCents: -5000, isCurrentMonth: true });
    expect(alerts.map((a) => a.id)).toEqual(["atrasadas", "previsao"]);
    expect(alerts[0].text).toContain("2 contas atrasadas");
  });

  it("não prevê saldo de outros meses", () => {
    expect(buildAlerts({ today: "2026-12-01", upcoming: [], overdueCount: 0, leftoverCents: -1, isCurrentMonth: false })).toEqual([]);
  });
  it("avisa orçamento estourado e fatura perto do vencimento", () => {
    const alerts = buildAlerts({
      today: "2026-12-10",
      upcoming: [],
      overdueCount: 0,
      leftoverCents: 0,
      isCurrentMonth: true,
      budgets: [
        { categoryId: "a", name: "Mercado", planned: 100000, spent: 85000, alertPercent: 80 },
        { categoryId: "b", name: "Lazer", planned: 20000, spent: 25000, alertPercent: 80 },
        { categoryId: "c", name: "Saúde", planned: 50000, spent: 1000, alertPercent: 80 },
      ],
      invoices: [
        { cardId: "x", cardName: "Nubank", due: "2026-12-12", remainingCents: 30000 },
        { cardId: "y", cardName: "Inter", due: "2026-12-30", remainingCents: 30000 },
        { cardId: "z", cardName: "Itaú", due: "2026-12-11", remainingCents: 0 },
      ],
    });
    expect(alerts.map((a) => normalize(a.text))).toEqual([
      "A fatura do Nubank vence em 2 dias (R$ 300,00).",
      "Você já usou 85% do orçamento de Mercado.",
      "Você passou do orçamento de Lazer em R$ 50,00.",
    ]);
  });
});
