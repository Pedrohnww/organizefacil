import { describe, expect, it } from "vitest";
import { safeNextPath } from "@/lib/routes";

describe("safeNextPath", () => {
  it("mantém caminhos internos", () => {
    expect(safeNextPath("/app/metas?x=1")).toBe("/app/metas?x=1");
  });

  it.each(["https://site-malicioso.com", "//site-malicioso.com", "/\\site-malicioso.com", "", null, undefined])(
    "bloqueia redirecionamento externo: %s",
    (value) => {
      expect(safeNextPath(value)).toBe("/app");
    },
  );
});
