import { isISODate } from "@/lib/dates";
import { parseBRLToCents } from "@/lib/format";

/** Uma linha do extrato: valor com sinal (negativo = saída da conta). */
export type ParsedRow = {
  externalId: string;
  date: string;
  description: string;
  amountCents: number;
};

export type ParseResult = { format: "ofx" | "csv"; rows: ParsedRow[]; skipped: number };

const MAX_ROWS = 1000;

const cleanText = (value: string) =>
  value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

/** Valor em centavos aceitando "1.234,56", "-1234.56", "1234,5" e "R$ 12,00". */
export const parseAmount = (raw: string): number | null => {
  const value = raw.replace(/[R$\s]/g, "").replace(/^\((.*)\)$/, "-$1");
  if (!value) return null;
  const lastComma = value.lastIndexOf(",");
  const lastDot = value.lastIndexOf(".");
  let normalized = value;
  if (lastDot > lastComma) {
    // Ponto como separador decimal (1,234.56 ou 1234.56)
    normalized = value.replace(/,/g, "").replace(".", ",");
  }
  const cents = parseBRLToCents(normalized);
  return cents === null ? null : cents;
};

/** Datas dd/mm/aaaa, dd-mm-aaaa, aaaa-mm-dd ou AAAAMMDD (OFX). */
export const parseDate = (raw: string): string | null => {
  const value = raw.trim();
  let iso: string | null = null;
  let m = value.match(/^(\d{4})(\d{2})(\d{2})/);
  if (m) iso = `${m[1]}-${m[2]}-${m[3]}`;
  m = value.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (m) iso = `${m[1]}-${m[2]}-${m[3]}`;
  m = value.match(/^(\d{1,2})[/.-](\d{1,2})[/.-](\d{2,4})$/);
  if (m) {
    const year = m[3].length === 2 ? `20${m[3]}` : m[3];
    iso = `${year}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`;
  }
  return iso && isISODate(iso) ? iso : null;
};

/** Hash curto e estável, para criar um id quando o arquivo não traz um. */
const hash = (text: string) => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(36);
};

const tagValue = (block: string, tag: string) => {
  const match = block.match(new RegExp(`<${tag}>([^<\\r\\n]*)`, "i"));
  return match ? match[1].trim() : "";
};

/** OFX 1.x (SGML) e 2.x (XML): lê cada <STMTTRN>. */
export const parseOFX = (text: string): ParseResult => {
  const blocks = text.split(/<STMTTRN>/i).slice(1);
  const rows: ParsedRow[] = [];
  let skipped = 0;
  for (const raw of blocks) {
    const block = raw.split(/<\/STMTTRN>/i)[0];
    const date = parseDate(tagValue(block, "DTPOSTED"));
    const amount = parseAmount(tagValue(block, "TRNAMT"));
    const description = cleanText(tagValue(block, "MEMO") || tagValue(block, "NAME") || "Sem descrição");
    if (!date || amount === null || amount === 0) {
      skipped++;
      continue;
    }
    const fitId = tagValue(block, "FITID");
    rows.push({
      externalId: (fitId || `h${hash(`${date}|${amount}|${description}`)}`).slice(0, 120),
      date,
      description,
      amountCents: amount,
    });
    if (rows.length >= MAX_ROWS) break;
  }
  return { format: "ofx", rows, skipped };
};

const splitCSVLine = (line: string, delimiter: string) => {
  const cells: string[] = [];
  let current = "";
  let quoted = false;
  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (char === '"') {
      if (quoted && line[i + 1] === '"') {
        current += '"';
        i++;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      cells.push(current);
      current = "";
    } else current += char;
  }
  cells.push(current);
  return cells.map((c) => c.trim());
};

const normalizeHeader = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim();

const findColumn = (headers: string[], names: string[]) => headers.findIndex((h) => names.some((n) => h.includes(n)));

/**
 * CSV com cabeçalho. Procura colunas de data, descrição e valor (ou entrada/saída).
 * Aceita ponto e vírgula ou vírgula como separador.
 */
export const parseCSV = (text: string): ParseResult => {
  const lines = text
    .replace(/^﻿/, "")
    .split(/\r?\n/)
    .filter((line) => line.trim());
  if (lines.length < 2) return { format: "csv", rows: [], skipped: 0 };

  const delimiter = (lines[0].match(/;/g)?.length ?? 0) >= (lines[0].match(/,/g)?.length ?? 0) ? ";" : ",";
  const headers = splitCSVLine(lines[0], delimiter).map(normalizeHeader);
  const dateCol = findColumn(headers, ["data", "date"]);
  const descCol = findColumn(headers, ["descri", "histor", "title", "titulo", "lancamento", "estabelecimento", "memo"]);
  const amountCol = findColumn(headers, ["valor", "amount", "quantia"]);
  const creditCol = findColumn(headers, ["entrada", "credito"]);
  const debitCol = findColumn(headers, ["saida", "debito"]);
  const idCol = headers.findIndex((h) => h === "id" || h.includes("identificador"));

  const rows: ParsedRow[] = [];
  let skipped = 0;
  if (dateCol < 0 || (amountCol < 0 && creditCol < 0 && debitCol < 0)) {
    return { format: "csv", rows, skipped: lines.length - 1 };
  }

  const seen = new Map<string, number>();
  for (const line of lines.slice(1)) {
    const cells = splitCSVLine(line, delimiter);
    const date = parseDate(cells[dateCol] ?? "");
    let amount: number | null = null;
    if (amountCol >= 0) amount = parseAmount(cells[amountCol] ?? "");
    else {
      const credit = parseAmount(cells[creditCol] ?? "") ?? 0;
      const debit = parseAmount(cells[debitCol] ?? "") ?? 0;
      amount = credit - Math.abs(debit);
    }
    const description = cleanText((descCol >= 0 ? cells[descCol] : "") || "Sem descrição");
    if (!date || amount === null || amount === 0) {
      skipped++;
      continue;
    }
    // Linhas iguais no mesmo arquivo ganham um sufixo para não virarem duplicadas.
    const base = idCol >= 0 && cells[idCol] ? cells[idCol] : `h${hash(`${date}|${amount}|${description}`)}`;
    const n = (seen.get(base) ?? 0) + 1;
    seen.set(base, n);
    rows.push({ externalId: (n > 1 ? `${base}-${n}` : base).slice(0, 120), date, description, amountCents: amount });
    if (rows.length >= MAX_ROWS) break;
  }
  return { format: "csv", rows, skipped };
};

export const parseStatement = (fileName: string, text: string): ParseResult =>
  /\.ofx$/i.test(fileName) || /<OFX>/i.test(text) ? parseOFX(text) : parseCSV(text);

/** Texto normalizado para as regras: minúsculas, sem acentos, números e símbolos. */
export const normalizeForRule = (description: string) =>
  description
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

/** Padrão que a regra aprende de uma descrição: as duas primeiras palavras significativas. */
export const ruleFromDescription = (description: string) => {
  const words = normalizeForRule(description)
    .split(" ")
    .filter((w) => w.length >= 3 && !["pag", "pagamento", "compra", "pix", "debito", "credito", "transf", "transferencia"].includes(w));
  const pattern = words.slice(0, 2).join(" ");
  return pattern.length >= 3 ? pattern.slice(0, 60) : null;
};

/** Categoria sugerida: a regra com o padrão mais longo contido na descrição. */
export const suggestCategory = (description: string, rules: { pattern: string; category_id: string }[]) => {
  const text = normalizeForRule(description);
  let best: { pattern: string; category_id: string } | undefined;
  for (const rule of rules) {
    if (text.includes(rule.pattern) && (!best || rule.pattern.length > best.pattern.length)) best = rule;
  }
  return best?.category_id;
};
