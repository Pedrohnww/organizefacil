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
});
