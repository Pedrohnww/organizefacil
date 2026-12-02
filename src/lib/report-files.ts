import "server-only";
import ExcelJS from "exceljs";
import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib";
import { monthLabel, todayISO } from "@/lib/dates";
import { formatCents, formatISODate } from "@/lib/format";
import { kindLabels } from "@/lib/transactions";
import type { MonthlyReport } from "@/lib/reports";

const BRAND = "OrganizeFácil";
const money = '"R$" #,##0.00;[Red]-"R$" #,##0.00';
const percentFmt = "0%";
const toReais = (cents: number) => cents / 100;
const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

export const reportFileName = (month: string, ext: "xlsx" | "pdf") => `organizefacil-relatorio-${month}.${ext}`;

// ---------------------------------------------------------------------------
// Planilha (.xlsx)
// ---------------------------------------------------------------------------

const styleHeader = (sheet: ExcelJS.Worksheet) => {
  const row = sheet.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF047857" } };
  row.alignment = { vertical: "middle" };
  row.height = 20;
  sheet.views = [{ state: "frozen", ySplit: 1 }];
};

export const buildWorkbook = async (report: MonthlyReport): Promise<Buffer> => {
  const wb = new ExcelJS.Workbook();
  wb.creator = BRAND;
  wb.created = new Date();
  const label = capitalize(monthLabel(report.month));
  const prevLabel = capitalize(monthLabel(report.previous.month));

  // Resumo
  const summary = wb.addWorksheet("Resumo");
  summary.columns = [{ width: 34 }, { width: 44 }];
  summary.addRow([`${BRAND}: relatório de ${label}`]).font = { bold: true, size: 14 };
  summary.addRow([]);
  const add = (name: string, value: string | number, fmt?: string) => {
    const row = summary.addRow([name, value]);
    row.getCell(1).font = { bold: true };
    if (fmt) row.getCell(2).numFmt = fmt;
  };
  add("Receitas", toReais(report.income), money);
  add("Despesas", toReais(report.expense), money);
  add("Economia (receitas − despesas)", toReais(report.saved), money);
  if (report.savedPercent !== null) add("Parte da renda que sobrou", report.savedPercent / 100, percentFmt);
  add(`Economia em ${prevLabel}`, toReais(report.previous.saved), money);
  add(
    "Maior gasto",
    report.biggestExpense
      ? `${report.biggestExpense.description} (${formatCents(report.biggestExpense.amount)} em ${formatISODate(report.biggestExpense.date)})`
      : "Nenhuma despesa",
  );
  add(
    "Categoria que mais cresceu",
    report.fastestGrowing
      ? `${report.fastestGrowing.name} (+${formatCents(report.fastestGrowing.delta)} sobre ${prevLabel})`
      : "Nenhuma categoria cresceu",
  );
  if (report.budgets.length) add("Orçamentos dentro do limite", `${report.budgets.length - report.budgetsOver} de ${report.budgets.length}`);
  if (report.pendingCount) add("Lançamentos ainda pendentes", report.pendingCount);
  summary.addRow([]);
  summary.addRow(["Os valores incluem lançamentos pagos e pendentes do mês. Transferências não contam como receita nem despesa."]).font = {
    italic: true,
    color: { argb: "FF64748B" },
  };

  // Lançamentos
  const tx = wb.addWorksheet("Lançamentos");
  tx.columns = [
    { header: "Data", key: "date", width: 12, style: { numFmt: "dd/mm/yyyy" } },
    { header: "Descrição", key: "description", width: 36 },
    { header: "Tipo", key: "kind", width: 14 },
    { header: "Categoria", key: "category", width: 28 },
    { header: "Conta ou cartão", key: "source", width: 26 },
    { header: "Situação", key: "status", width: 11 },
    { header: "Valor", key: "amount", width: 16, style: { numFmt: money } },
  ];
  for (const t of report.transactions) {
    tx.addRow({
      date: new Date(`${t.date}T00:00:00Z`),
      description: t.description,
      kind: kindLabels[t.kind],
      category: t.category,
      source: t.source,
      status: t.status === "pago" ? "Pago" : "Pendente",
      amount: toReais(t.kind === "despesa" ? -t.amount : t.amount),
    });
  }
  styleHeader(tx);
  if (report.transactions.length) tx.autoFilter = { from: "A1", to: "G1" };

  // Por categoria
  const cat = wb.addWorksheet("Por categoria");
  cat.columns = [
    { header: "Categoria", key: "name", width: 30 },
    { header: "Gasto no mês", key: "total", width: 16, style: { numFmt: money } },
    { header: "% das despesas", key: "share", width: 16, style: { numFmt: percentFmt } },
  ];
  for (const c of report.categories.filter((c) => c.total > 0)) {
    cat.addRow({ name: c.name, total: toReais(c.total), share: report.expense ? c.total / report.expense : 0 });
  }
  styleHeader(cat);

  // Metas
  const goals = wb.addWorksheet("Metas");
  goals.columns = [
    { header: "Meta", key: "name", width: 30 },
    { header: "Objetivo", key: "target", width: 16, style: { numFmt: money } },
    { header: "Guardado até o fim do mês", key: "saved", width: 26, style: { numFmt: money } },
    { header: "Guardado neste mês", key: "month", width: 20, style: { numFmt: money } },
    { header: "Progresso", key: "percent", width: 12, style: { numFmt: percentFmt } },
  ];
  for (const g of report.goals) {
    goals.addRow({ name: g.name, target: toReais(g.target), saved: toReais(g.saved), month: toReais(g.monthContribution), percent: g.percent / 100 });
  }
  styleHeader(goals);

  // Comparativo com o mês anterior
  const cmp = wb.addWorksheet("Comparativo");
  cmp.columns = [
    { header: "Item", key: "name", width: 30 },
    { header: prevLabel, key: "previous", width: 18, style: { numFmt: money } },
    { header: label, key: "current", width: 18, style: { numFmt: money } },
    { header: "Diferença", key: "delta", width: 16, style: { numFmt: money } },
    { header: "Variação", key: "pct", width: 12, style: { numFmt: "+0%;-0%;0%" } },
  ];
  const pct = (current: number, previous: number) => (previous ? (current - previous) / Math.abs(previous) : null);
  const totals: [string, number, number][] = [
    ["Receitas", report.previous.income, report.income],
    ["Despesas", report.previous.expense, report.expense],
    ["Economia", report.previous.saved, report.saved],
  ];
  for (const [name, previous, current] of totals) {
    const row = cmp.addRow({ name, previous: toReais(previous), current: toReais(current), delta: toReais(current - previous), pct: pct(current, previous) });
    row.font = { bold: true };
  }
  cmp.addRow([]);
  cmp.addRow(["Despesas por categoria"]).font = { bold: true, color: { argb: "FF047857" } };
  for (const c of report.categories) {
    cmp.addRow({ name: c.name, previous: toReais(c.previous), current: toReais(c.total), delta: toReais(c.delta), pct: pct(c.total, c.previous) });
  }
  styleHeader(cmp);

  return Buffer.from(await wb.xlsx.writeBuffer());
};

// ---------------------------------------------------------------------------
// Resumo em PDF (1 página A4)
// ---------------------------------------------------------------------------

const GREEN = rgb(0.016, 0.471, 0.341);
const INK = rgb(0.06, 0.09, 0.16);
const MUTED = rgb(0.39, 0.45, 0.55);
const LINE = rgb(0.89, 0.91, 0.94);
const RED = rgb(0.75, 0.11, 0.17);

const hexToRgb = (hex: string) => {
  const match = /^#?([0-9a-f]{6})$/i.exec(hex);
  if (!match) return GREEN;
  const n = parseInt(match[1], 16);
  return rgb(((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255);
};

/** As fontes padrão do PDF não têm emoji e alguns símbolos: troca o que não dá para desenhar. */
const safeText = (font: PDFFont, text: string) => {
  const supported = new Set(font.getCharacterSet());
  return [...text.replace(/[−–]/g, "-").replace(/→/g, ">")]
    .map((ch) => (supported.has(ch.codePointAt(0) ?? 0) ? ch : ""))
    .join("")
    .replace(/\s{2,}/g, " ")
    .trim();
};

const fit = (font: PDFFont, text: string, size: number, maxWidth: number) => {
  let value = safeText(font, text);
  if (font.widthOfTextAtSize(value, size) <= maxWidth) return value;
  while (value.length > 1 && font.widthOfTextAtSize(`${value}…`, size) > maxWidth) value = value.slice(0, -1);
  return `${value.trimEnd()}…`;
};

export const buildPdf = async (report: MonthlyReport): Promise<Uint8Array> => {
  const doc = await PDFDocument.create();
  const label = monthLabel(report.month);
  doc.setTitle(`${BRAND}: resumo de ${label}`);
  doc.setAuthor(BRAND);
  doc.setLanguage("pt-BR");
  const page: PDFPage = doc.addPage([595.28, 841.89]);
  const regular = await doc.embedFont(StandardFonts.Helvetica);
  const bold = await doc.embedFont(StandardFonts.HelveticaBold);
  const left = 48;
  const width = page.getWidth() - left * 2;
  let y = page.getHeight() - 56;

  const text = (value: string, x: number, size: number, options: { font?: PDFFont; color?: ReturnType<typeof rgb>; maxWidth?: number } = {}) => {
    const font = options.font ?? regular;
    page.drawText(options.maxWidth ? fit(font, value, size, options.maxWidth) : safeText(font, value), {
      x,
      y,
      size,
      font,
      color: options.color ?? INK,
    });
  };
  const rightText = (value: string, xRight: number, size: number, font = regular, color = INK) => {
    const v = safeText(font, value);
    page.drawText(v, { x: xRight - font.widthOfTextAtSize(v, size), y, size, font, color });
  };
  const section = (title: string) => {
    y -= 30;
    text(title, left, 12, { font: bold, color: GREEN });
    y -= 6;
    page.drawLine({ start: { x: left, y }, end: { x: left + width, y }, thickness: 0.8, color: LINE });
    y -= 16;
  };

  // Cabeçalho
  text(BRAND, left, 11, { font: bold, color: GREEN });
  y -= 26;
  text(`Resumo de ${label}`, left, 22, { font: bold });
  y -= 18;
  text(`Comparado com ${monthLabel(report.previous.month)}. Valores incluem lançamentos pendentes do mês.`, left, 9.5, { color: MUTED });

  // Três números
  y -= 24;
  const boxW = (width - 24) / 3;
  const boxes: [string, number, ReturnType<typeof rgb>][] = [
    ["Receitas", report.income, GREEN],
    ["Despesas", report.expense, RED],
    ["Economia", report.saved, report.saved < 0 ? RED : INK],
  ];
  boxes.forEach(([name, value, color], i) => {
    const x = left + i * (boxW + 12);
    page.drawRectangle({ x, y: y - 50, width: boxW, height: 62, borderColor: LINE, borderWidth: 1, color: rgb(0.98, 0.99, 0.99) });
    page.drawText(name, { x: x + 12, y: y - 6, size: 9.5, font: regular, color: MUTED });
    page.drawText(safeText(bold, formatCents(value)), { x: x + 12, y: y - 30, size: 16, font: bold, color });
  });
  y -= 62;

  // Destaques
  section("Destaques do mês");
  const highlights: [string, string][] = [];
  const diff = report.saved - report.previous.saved;
  highlights.push([
    "Quanto economizou",
    report.saved >= 0
      ? `${formatCents(report.saved)}${report.savedPercent !== null ? ` (${report.savedPercent}% da renda)` : ""}. ${
          diff >= 0 ? `${formatCents(diff)} a mais` : `${formatCents(-diff)} a menos`
        } que no mês anterior.`
      : `Gastou ${formatCents(-report.saved)} a mais do que recebeu.`,
  ]);
  highlights.push([
    "Maior gasto",
    report.biggestExpense
      ? `${report.biggestExpense.description}: ${formatCents(report.biggestExpense.amount)} em ${formatISODate(report.biggestExpense.date)} (${report.biggestExpense.category}).`
      : "Nenhuma despesa registrada.",
  ]);
  highlights.push([
    "Categoria que mais cresceu",
    report.fastestGrowing
      ? `${report.fastestGrowing.name}: +${formatCents(report.fastestGrowing.delta)}${
          report.fastestGrowing.deltaPercent !== null ? ` (+${report.fastestGrowing.deltaPercent}%)` : ""
        } em relação ao mês anterior.`
      : "Nenhuma categoria gastou mais que no mês anterior.",
  ]);
  if (report.budgets.length) {
    highlights.push([
      "Orçamento",
      report.budgetsOver === 0
        ? `Todos os ${report.budgets.length} limites respeitados.`
        : `${report.budgets.length - report.budgetsOver} de ${report.budgets.length} categorias dentro do limite.`,
    ]);
  }
  for (const [title, body] of highlights) {
    text(title, left, 10, { font: bold });
    text(body, left + 165, 10, { maxWidth: width - 165 });
    y -= 18;
  }

  // Gastos por categoria
  const spent = report.categories.filter((c) => c.total > 0).slice(0, 8);
  section("Gastos por categoria");
  if (!spent.length) {
    text("Sem despesas neste mês.", left, 10, { color: MUTED });
    y -= 16;
  }
  const max = Math.max(1, ...spent.map((c) => c.total));
  for (const c of spent) {
    text(c.name, left, 10, { maxWidth: 140 });
    const barX = left + 150;
    const barMax = width - 150 - 110;
    page.drawRectangle({ x: barX, y: y - 1, width: barMax, height: 9, color: rgb(0.95, 0.96, 0.97) });
    page.drawRectangle({ x: barX, y: y - 1, width: Math.max(2, (barMax * c.total) / max), height: 9, color: hexToRgb(c.color) });
    rightText(formatCents(c.total), left + width, 10, bold);
    y -= 18;
  }

  // Metas
  section("Progresso das metas");
  const goals = report.goals.slice(0, 5);
  if (!goals.length) {
    text("Nenhuma meta criada ainda.", left, 10, { color: MUTED });
    y -= 16;
  }
  for (const g of goals) {
    text(g.name, left, 10, { maxWidth: 140 });
    const barX = left + 150;
    const barMax = width - 150 - 170;
    page.drawRectangle({ x: barX, y: y - 1, width: barMax, height: 9, color: rgb(0.95, 0.96, 0.97) });
    page.drawRectangle({ x: barX, y: y - 1, width: Math.max(2, (barMax * g.percent) / 100), height: 9, color: GREEN });
    rightText(`${g.percent}% · ${formatCents(g.saved)} de ${formatCents(g.target)}`, left + width, 9.5, regular, MUTED);
    y -= 18;
  }

  // Rodapé
  page.drawText(safeText(regular, `Gerado pelo ${BRAND} em ${formatISODate(todayISO())}. A planilha do mês traz todos os lançamentos.`), {
    x: left,
    y: 36,
    size: 8.5,
    font: regular,
    color: MUTED,
  });

  return doc.save();
};
