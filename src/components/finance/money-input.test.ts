import { describe, expect, it } from "vitest";
import { maskBRL } from "@/components/finance/money-input";
import { parseBRLToCents } from "@/lib/format";

describe("maskBRL", () => {
  it.each([
    ["5", "0,05"],
    ["4990", "49,90"],
    ["123456", "1.234,56"],
    ["R$ 1.000,00", "1.000,00"],
    ["", ""],
  ])("%s vira %s", (input, output) => {
    expect(maskBRL(input)).toBe(output);
  });

  it("o texto mascarado volta para os mesmos centavos", () => {
    expect(parseBRLToCents(maskBRL("123456"))).toBe(123456);
  });
});
