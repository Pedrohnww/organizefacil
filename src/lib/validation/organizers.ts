import { z } from "zod";
import { isISODate } from "@/lib/dates";
import { parseBRLToCents } from "@/lib/format";

/** Valor em reais digitado ("1.234,56") convertido para centavos. */
export const money = (options: { required?: string; allowZero?: boolean } = {}) =>
  z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) {
        if (options.allowZero) return 0;
        ctx.addIssue({ code: "custom", message: options.required ?? "Informe o valor." });
        return z.NEVER;
      }
      const cents = parseBRLToCents(value);
      if (cents === null || cents < 0 || (!options.allowZero && cents === 0)) {
        ctx.addIssue({ code: "custom", message: "Informe um valor válido, como 49,90." });
        return z.NEVER;
      }
      if (cents > 99_999_999_99) {
        ctx.addIssue({ code: "custom", message: "Valor muito alto." });
        return z.NEVER;
      }
      return cents;
    });

const optionalUuid = z
  .string()
  .optional()
  .transform((value) => (value ? value : undefined))
  .pipe(z.uuid("Opção inválida.").optional());

const isoDate = (message = "Informe uma data válida.") => z.string().refine(isISODate, message);

const optionalDate = z
  .string()
  .optional()
  .transform((value) => (value ? value : undefined))
  .refine((value) => !value || isISODate(value), "Informe uma data válida.");

const color = z
  .string()
  .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
  .default("#059669");

const day = (label: string) =>
  z.coerce
    .number({ message: `Informe o dia de ${label}.` })
    .int(`Informe o dia de ${label}.`)
    .min(1, "Use um dia de 1 a 28.")
    .max(28, "Use um dia de 1 a 28.");

const checkbox = z
  .string()
  .optional()
  .transform((value) => value === "on");

export const cardSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para o cartão.").max(40, "Use até 40 caracteres."),
  limit: money({ allowZero: true }),
  closingDay: day("fechamento"),
  dueDay: day("vencimento"),
  paymentAccountId: optionalUuid,
  color: color.default("#8b5cf6"),
});

export const payStatementSchema = z.object({
  cardId: z.uuid(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  accountId: z.uuid("Escolha a conta de onde sai o pagamento."),
  amount: money({ required: "Informe quanto foi pago." }),
  date: isoDate(),
});

export const budgetSchema = z.object({
  categoryId: z.uuid("Escolha a categoria."),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  amount: money({ required: "Informe o limite do mês." }),
  alertPercent: z.coerce.number().int().min(1, "Use de 1% a 100%.").max(100, "Use de 1% a 100%.").default(80),
});

export const goalSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a meta.").max(60, "Use até 60 caracteres."),
  target: money({ required: "Informe quanto quer juntar." }),
  deadline: optionalDate,
  color,
});

export const contributionSchema = z.object({
  goalId: z.uuid(),
  amount: money({ required: "Informe o valor." }),
  direction: z.enum(["aporte", "retirada"]).default("aporte"),
  date: isoDate(),
  note: z
    .string()
    .trim()
    .max(120, "Use até 120 caracteres.")
    .optional()
    .transform((value) => value || undefined),
});

/** "1,99" (% ao mês) em pontos-base, sem float. */
const rateBps = z
  .string()
  .trim()
  .optional()
  .transform((value, ctx) => {
    if (!value) return 0;
    const cents = parseBRLToCents(value);
    if (cents === null || cents < 0 || cents > 5000) {
      ctx.addIssue({ code: "custom", message: "Informe os juros ao mês, de 0 a 50, como 1,99." });
      return z.NEVER;
    }
    return cents;
  });

export const debtSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a dívida.").max(60, "Use até 60 caracteres."),
  creditor: z
    .string()
    .trim()
    .max(60, "Use até 60 caracteres.")
    .optional()
    .transform((value) => value || undefined),
  balance: money({ required: "Informe quanto você deve hoje." }),
  rate: rateBps,
  minPayment: money({ allowZero: true }),
  dueDay: z
    .string()
    .optional()
    .transform((value) => (value ? Number(value) : undefined))
    .refine((value) => value === undefined || (Number.isInteger(value) && value >= 1 && value <= 31), "Use um dia de 1 a 31."),
});

export const debtPaymentSchema = z.object({
  debtId: z.uuid(),
  accountId: optionalUuid,
  amount: money({ required: "Informe o valor pago." }),
  date: isoDate(),
  note: z
    .string()
    .trim()
    .max(120, "Use até 120 caracteres.")
    .optional()
    .transform((value) => value || undefined),
});

/** "card:<id>" ou o id de uma conta. */
export const paymentSource = z
  .string()
  .optional()
  .transform((value, ctx) => {
    if (!value) return { accountId: undefined, cardId: undefined };
    const [prefix, id] = value.startsWith("card:") ? ["card", value.slice(5)] : ["account", value];
    if (!z.uuid().safeParse(id).success) {
      ctx.addIssue({ code: "custom", message: "Opção inválida." });
      return z.NEVER;
    }
    return prefix === "card" ? { accountId: undefined, cardId: id } : { accountId: id, cardId: undefined };
  });

export const serviceSubscriptionSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a assinatura.").max(60, "Use até 60 caracteres."),
  amount: money({ required: "Informe o valor cobrado." }),
  cycle: z.enum(["semanal", "mensal", "anual"], { message: "Escolha a frequência." }),
  nextCharge: isoDate("Informe a data da próxima cobrança."),
  categoryId: optionalUuid,
  source: paymentSource,
  active: checkbox,
});
