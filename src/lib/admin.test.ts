import { describe, expect, it } from "vitest";
import { change, churnRate, conversionRate, formatChange, isAdminStatus, parsePage, percent, relativeDays } from "@/lib/admin";

describe("painel do admin", () => {
  it("calcula porcentagens sem dividir por zero", () => {
    expect(percent(1, 4)).toBe(25);
    expect(percent(1, 0)).toBeNull();
    expect(conversionRate(3, 10)).toBe(30);
    expect(conversionRate(0, 0)).toBeNull();
  });

  it("churn usa a base de ativos mais quem saiu", () => {
    expect(churnRate(1, 9)).toBe(10);
    expect(churnRate(0, 0)).toBeNull();
  });

  it("variação contra o período anterior", () => {
    expect(change(150, 100)).toBe(50);
    expect(change(50, 100)).toBe(-50);
    expect(change(10, 0)).toBeNull();
    expect(formatChange(-50)).toBe("−50%");
    expect(formatChange(20)).toBe("+20%");
    expect(formatChange(null)).toBeNull();
  });

  it("aceita só situações conhecidas e páginas válidas", () => {
    expect(isAdminStatus("active")).toBe(true);
    expect(isAdminStatus("hacker")).toBe(false);
    expect(parsePage("3")).toBe(3);
    expect(parsePage("-1")).toBe(1);
    expect(parsePage("abc")).toBe(1);
    expect(parsePage(undefined)).toBe(1);
  });

  it("descreve há quanto tempo", () => {
    const now = new Date("2026-12-02T12:00:00Z");
    expect(relativeDays(null, now)).toBe("nunca");
    expect(relativeDays("2026-12-02T08:00:00Z", now)).toBe("hoje");
    expect(relativeDays("2026-12-01T08:00:00Z", now)).toBe("ontem");
    expect(relativeDays("2026-11-22T12:00:00Z", now)).toBe("há 10 dias");
    expect(relativeDays("2026-09-01T12:00:00Z", now)).toBe("há 3 meses");
  });
});
