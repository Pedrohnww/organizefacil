import { describe, expect, it } from "vitest";
import { formatCents, formatDate, parseBRLToCents } from "@/lib/format";

const normalize = (s: string) => s.replace(/\s/g, " ");

describe("formatCents", () => {
  it("formata centavos em reais", () => {
    expect(normalize(formatCents(3500))).toBe("R$ 35,00");
    expect(normalize(formatCents(123456))).toBe("R$ 1.234,56");
    expect(normalize(formatCents(-990))).toBe("-R$ 9,90");
  });

  it("recusa valores que não são centavos inteiros", () => {
    expect(() => formatCents(19.9)).toThrow();
  });
});

describe("parseBRLToCents", () => {
  it.each([
    ["35", 3500],
    ["35,9", 3590],
    ["1.234,56", 123456],
    ["R$ 0,99", 99],
    ["-12,30", -1230],
  ])("%s vira %i centavos", (input, cents) => {
    expect(parseBRLToCents(input)).toBe(cents);
  });

  it.each(["", "abc", "1,234", "12,345"])("rejeita %s", (input) => {
    expect(parseBRLToCents(input)).toBeNull();
  });
});

describe("formatDate", () => {
  it("usa dd/mm/aaaa no fuso de São Paulo", () => {
    expect(formatDate("2026-12-01T02:00:00Z")).toBe("30/11/2026");
    expect(formatDate(new Date("2026-01-05T15:00:00Z"))).toBe("05/01/2026");
  });
});
