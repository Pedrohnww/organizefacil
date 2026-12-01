import { describe, expect, it } from "vitest";
import { resetPasswordSchema, signUpSchema, toFieldErrors, totpSchema } from "@/lib/validation/auth";

const valid = { fullName: "Maria Souza", email: " Maria@Email.com ", password: "senha1234", acceptTerms: "on" };

describe("cadastro", () => {
  it("aceita dados válidos e normaliza o e-mail", () => {
    const result = signUpSchema.parse(valid);
    expect(result.email).toBe("maria@email.com");
  });

  it("exige aceite dos termos", () => {
    const result = signUpSchema.safeParse({ ...valid, acceptTerms: undefined });
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error).acceptTerms).toMatch(/termos/);
  });

  it.each([
    ["curta", "abc123"],
    ["sem número", "senhasemnumero"],
    ["sem letra", "12345678"],
  ])("recusa senha %s", (_, password) => {
    expect(signUpSchema.safeParse({ ...valid, password }).success).toBe(false);
  });

  it("mostra mensagens em português", () => {
    const result = signUpSchema.safeParse({ ...valid, email: "nao-e-email" });
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error).email).toBe("Esse e-mail não parece válido.");
  });
});

it("mostra o primeiro erro de cada campo", () => {
  const result = signUpSchema.safeParse({ ...valid, password: "" });
  expect(result.success).toBe(false);
  if (!result.success) expect(toFieldErrors(result.error).password).toMatch(/8 caracteres/);
});

describe("nova senha", () => {
  it("exige confirmação igual", () => {
    const result = resetPasswordSchema.safeParse({ password: "senha1234", confirmPassword: "senha12345" });
    expect(result.success).toBe(false);
    if (!result.success) expect(toFieldErrors(result.error).confirmPassword).toBe("As senhas não são iguais.");
  });
});

describe("2FA", () => {
  it("aceita só 6 dígitos", () => {
    expect(totpSchema.safeParse({ code: "123456" }).success).toBe(true);
    expect(totpSchema.safeParse({ code: "12345a" }).success).toBe(false);
  });
});
