import ExcelJS from "exceljs";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import { buildMonthlyReport } from "@/lib/reports";

vi.mock("server-only", () => ({}));

const report = buildMonthlyReport({
  month: "2026-11",
  previousMonth: "2026-10",
  transactions: [
    { date: "2026-11-05", description: "Salário", kind: "receita", status: "pago", amount: 520000, category: "Salário", source: "Nubank" },
    { date: "2026-11-02", description: "Aluguel 🏠 apê", kind: "despesa", status: "pago", amount: 180000, category: "Moradia", source: "Nubank" },
    { date: "2026-11-12", description: "Mercado do mês", kind: "despesa", status: "pendente", amount: 64350, category: "Alimentação › Mercado", source: "Cartão Inter" },
    { date: "2026-11-15", description: "Guardar", kind: "transferencia", status: "pago", amount: 50000, category: "Transferência", source: "Nubank → Poupança" },
  ],
  previousTotals: { income: 500000, expense: 230000 },
  categories: [
    { id: "m", name: "Moradia", color: "#0ea5e9", total: 180000 },
    { id: "a", name: "Alimentação", color: "#f59e0b", total: 64350 },
  ],
  previousCategories: [
    { id: "m", name: "Moradia", color: "#0ea5e9", total: 180000 },
    { id: "a", name: "Alimentação", color: "#f59e0b", total: 50000 },
  ],
  goals: [{ name: "Reserva de emergência", target: 1000000, saved: 350000, monthContribution: 50000 }],
  budgets: [{ name: "Alimentação", planned: 60000, spent: 64350 }],
});

describe("arquivos do relatório", async () => {
  const { buildPdf, buildWorkbook } = await import("@/lib/report-files");

  it("planilha tem as 5 abas pedidas e todos os lançamentos", async () => {
    const buffer = await buildWorkbook(report);
    const wb = new ExcelJS.Workbook();
    await wb.xlsx.load(new Uint8Array(buffer).buffer);
    expect(wb.worksheets.map((s) => s.name)).toEqual(["Resumo", "Lançamentos", "Por categoria", "Metas", "Comparativo"]);
    const tx = wb.getWorksheet("Lançamentos")!;
    expect(tx.rowCount).toBe(5);
    // Despesa sai negativa, em reais.
    expect(tx.getRow(2).getCell(7).value).toBe(-1800);
    if (process.env.REPORT_OUT) await import("node:fs").then((fs) => fs.writeFileSync(`${process.env.REPORT_OUT}/teste.xlsx`, buffer));
  });

  it("resumo em PDF tem 1 página e aceita emoji no texto", async () => {
    const bytes = await buildPdf(report);
    const pdf = await PDFDocument.load(bytes);
    expect(pdf.getPageCount()).toBe(1);
    if (process.env.REPORT_OUT) await import("node:fs").then((fs) => fs.writeFileSync(`${process.env.REPORT_OUT}/teste.pdf`, bytes));
  });
});
