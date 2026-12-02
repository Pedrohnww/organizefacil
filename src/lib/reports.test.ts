import { describe, expect, it } from "vitest";
import { buildAchievements, longestStreak, loggingStreak } from "@/lib/achievements";
import { activeHistory, buildMonthlyReport, buildTimeline, compareCategories, type HistoryMonth, type ReportTransaction } from "@/lib/reports";

const tx = (over: Partial<ReportTransaction>): ReportTransaction => ({
  date: "2026-11-10",
  description: "Item",
  kind: "despesa",
  status: "pago",
  amount: 1000,
  category: "Outros",
  source: "Banco",
  ...over,
});

describe("relatório mensal", () => {
  const report = buildMonthlyReport({
    month: "2026-11",
    previousMonth: "2026-10",
    transactions: [
      tx({ kind: "receita", amount: 500000, description: "Salário", date: "2026-11-05" }),
      tx({ amount: 120000, description: "Aluguel", category: "Moradia", date: "2026-11-02" }),
      tx({ amount: 45000, description: "Mercado", category: "Alimentação", status: "pendente" }),
      tx({ kind: "transferencia", amount: 999999, description: "Guardar" }),
    ],
    previousTotals: { income: 500000, expense: 200000 },
    categories: [
      { id: "mor", name: "Moradia", color: "#000000", total: 120000 },
      { id: "ali", name: "Alimentação", color: "#111111", total: 45000 },
    ],
    previousCategories: [
      { id: "mor", name: "Moradia", color: "#000000", total: 120000 },
      { id: "ali", name: "Alimentação", color: "#111111", total: 30000 },
      { id: "lazer", name: "Lazer", color: "#222222", total: 50000 },
    ],
    goals: [{ name: "Viagem", target: 100000, saved: 150000, monthContribution: 20000 }],
    budgets: [
      { name: "Moradia", planned: 120000, spent: 120000 },
      { name: "Alimentação", planned: 40000, spent: 45000 },
    ],
  });

  it("soma receitas e despesas sem contar transferências", () => {
    expect(report.income).toBe(500000);
    expect(report.expense).toBe(165000);
    expect(report.saved).toBe(335000);
    expect(report.savedPercent).toBe(67);
    expect(report.previous.saved).toBe(300000);
  });

  it("acha o maior gasto e a categoria que mais cresceu", () => {
    expect(report.biggestExpense?.description).toBe("Aluguel");
    expect(report.fastestGrowing?.name).toBe("Alimentação");
    expect(report.fastestGrowing?.delta).toBe(15000);
    expect(report.fastestGrowing?.deltaPercent).toBe(50);
  });

  it("mantém categorias que zeraram no comparativo", () => {
    const lazer = report.categories.find((c) => c.id === "lazer");
    expect(lazer).toMatchObject({ total: 0, previous: 50000, delta: -50000, deltaPercent: -100 });
  });

  it("limita metas a 100% e conta orçamentos estourados", () => {
    expect(report.goals[0].percent).toBe(100);
    expect(report.budgetsOver).toBe(1);
    expect(report.pendingCount).toBe(1);
    expect(report.transactions[0].description).toBe("Aluguel");
  });

  it("sem renda não calcula percentual e sem despesa não tem maior gasto", () => {
    const empty = buildMonthlyReport({
      month: "2026-11",
      previousMonth: "2026-10",
      transactions: [],
      previousTotals: { income: 0, expense: 0 },
      categories: [],
      previousCategories: [],
      goals: [],
      budgets: [],
    });
    expect(empty.savedPercent).toBeNull();
    expect(empty.biggestExpense).toBeNull();
    expect(empty.fastestGrowing).toBeNull();
  });

  it("categoria nova não conta como a que mais cresceu", () => {
    const rows = compareCategories([{ id: "a", name: "A", color: "#000000", total: 900 }], []);
    expect(rows[0].deltaPercent).toBeNull();
  });
});

const month = (m: string, income: number, expense: number, extra: Partial<HistoryMonth> = {}): HistoryMonth => ({
  month: m,
  income,
  expense,
  netWorth: 0,
  budgets: 0,
  budgetsOver: 0,
  ...extra,
});

describe("linha do tempo", () => {
  it("corta os meses vazios do começo e acumula a economia", () => {
    const history = [month("2026-08", 0, 0), month("2026-09", 1000, 400), month("2026-10", 1000, 1200), month("2026-11", 0, 0)];
    const active = activeHistory(history);
    expect(active.map((m) => m.month)).toEqual(["2026-09", "2026-10", "2026-11"]);
    expect(buildTimeline(active).map((m) => m.accumulated)).toEqual([600, 400, 400]);
  });

  it("sem dados mostra só o mês atual", () => {
    expect(activeHistory([month("2026-10", 0, 0), month("2026-11", 0, 0)]).map((m) => m.month)).toEqual(["2026-11"]);
  });
});

describe("conquistas", () => {
  it("conta sequências", () => {
    expect(longestStreak([1, 1, 0, 1, 1, 1, 0], Boolean)).toBe(3);
    expect(loggingStreak(["2026-12-02", "2026-12-01", "2026-11-30", "2026-11-28"], "2026-12-02")).toBe(3);
    // Hoje ainda sem lançamento não quebra a sequência de ontem.
    expect(loggingStreak(["2026-12-01", "2026-11-30"], "2026-12-02")).toBe(2);
    expect(loggingStreak(["2026-11-29"], "2026-12-02")).toBe(0);
  });

  it("só meses fechados contam para as sequências de meses", () => {
    const history = [
      month("2026-08", 1000, 500, { budgets: 2, netWorth: 100 }),
      month("2026-09", 1000, 500, { budgets: 2, netWorth: 200 }),
      month("2026-10", 1000, 500, { budgets: 2, netWorth: 300 }),
      month("2026-11", 1000, 500, { budgets: 2, budgetsOver: 1, netWorth: 400 }),
      month("2026-12", 5000, 0, { budgets: 2, netWorth: 900 }),
    ];
    const list = buildAchievements({
      history,
      currentMonth: "2026-12",
      goals: [{ saved: 100, target: 100 }],
      debts: [{ balance: 1000, current: 400 }],
      loggingDays: ["2026-12-02"],
      today: "2026-12-02",
    });
    const get = (id: string) => list.find((a) => a.id === id)!;
    expect(get("tres-azul").earned).toBe(true);
    expect(get("orcamento-3").earned).toBe(true);
    expect(get("patrimonio-3").earned).toBe(true);
    expect(get("meta").earned).toBe(true);
    expect(get("divida")).toMatchObject({ earned: false, progress: "0 de 1 dívida", percent: 0 });
    expect(get("registro-7")).toMatchObject({ earned: false, progress: "1 de 7 dias" });
  });

  it("orçamento sem limites definidos não conta", () => {
    const list = buildAchievements({
      history: [month("2026-09", 10, 5), month("2026-10", 10, 5), month("2026-11", 10, 5)],
      currentMonth: "2026-12",
      goals: [],
      debts: [],
      loggingDays: [],
      today: "2026-12-02",
    });
    expect(list.find((a) => a.id === "orcamento-3")?.earned).toBe(false);
  });
});
