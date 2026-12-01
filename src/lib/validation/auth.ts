import { z } from "zod";

const email = z
  .string()
  .trim()
  .min(1, "Informe seu e-mail.")
  .email("Esse e-mail não parece válido.")
  .transform((value) => value.toLowerCase());

const password = z
  .string()
  .min(8, "A senha precisa ter pelo menos 8 caracteres.")
  .max(72, "A senha pode ter no máximo 72 caracteres.")
  .regex(/[A-Za-z]/, "Use pelo menos uma letra.")
  .regex(/\d/, "Use pelo menos um número.");

export const signUpSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(2, "Informe seu nome.")
    .max(80, "Nome muito longo."),
  email,
  password,
  acceptTerms: z.literal("on", { message: "Você precisa aceitar os termos para continuar." }),
});

export const signInSchema = z.object({
  email,
  password: z.string().min(1, "Informe sua senha."),
});

export const recoverSchema = z.object({ email });

export const resetPasswordSchema = z
  .object({ password, confirmPassword: z.string() })
  .refine((data) => data.password === data.confirmPassword, {
    message: "As senhas não são iguais.",
    path: ["confirmPassword"],
  });

export const totpSchema = z.object({
  code: z.string().trim().regex(/^\d{6}$/, "Digite os 6 números do app autenticador."),
});

export type FieldErrors = Partial<Record<string, string>>;

/** Primeiro erro de cada campo, pronto para exibir abaixo do input. */
export const toFieldErrors = (error: z.ZodError): FieldErrors => {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const key = String(issue.path[0] ?? "form");
    errors[key] ??= issue.message;
  }
  return errors;
};
