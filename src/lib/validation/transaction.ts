import { z } from "zod";
import { isISODate } from "@/lib/dates";
import { parseBRLToCents } from "@/lib/format";

const optionalUuid = z
  .string()
  .optional()
  .transform((value) => (value ? value : undefined))
  .pipe(z.uuid("Opção inválida.").optional());

export const transactionSchema = z
  .object({
    kind: z.enum(["despesa", "receita", "transferencia"], { message: "Escolha o tipo." }),
    amount: z
      .string()
      .trim()
      .min(1, "Informe o valor.")
      .transform((value, ctx) => {
        const cents = parseBRLToCents(value);
        if (cents === null || cents <= 0) {
          ctx.addIssue({ code: "custom", message: "Informe um valor maior que zero, como 49,90." });
          return z.NEVER;
        }
        if (cents > 99_999_999_99) {
          ctx.addIssue({ code: "custom", message: "Valor muito alto." });
          return z.NEVER;
        }
        return cents;
      }),
    date: z.string().refine(isISODate, "Informe uma data válida."),
    description: z.string().trim().min(1, "Descreva o lançamento.").max(120, "Use até 120 caracteres."),
    /** Id da conta, ou "card:<id>" para compras no cartão de crédito. */
    accountId: z.string().min(1, "Escolha a conta."),
    toAccountId: optionalUuid,
    categoryId: optionalUuid,
    paid: z
      .string()
      .optional()
      .transform((value) => value === "on"),
    notes: z
      .string()
      .trim()
      .max(1000, "Use até 1000 caracteres.")
      .optional()
      .transform((value) => value || undefined),
    tags: z.string().optional(),
    repeat: z.enum(["nao", "parcelado", "recorrente"]).default("nao"),
    count: z.coerce.number().int().default(1),
    frequency: z.enum(["mensal", "semanal", "anual"]).default("mensal"),
  })
  .superRefine((data, ctx) => {
    const isCard = data.accountId.startsWith("card:");
    if (!z.uuid().safeParse(isCard ? data.accountId.slice(5) : data.accountId).success) {
      ctx.addIssue({ code: "custom", path: ["accountId"], message: "Escolha a conta." });
    } else if (isCard && data.kind === "transferencia") {
      ctx.addIssue({ code: "custom", path: ["accountId"], message: "Transferências saem de uma conta, não do cartão." });
    }
    if (data.kind === "transferencia") {
      if (!data.toAccountId) ctx.addIssue({ code: "custom", path: ["toAccountId"], message: "Escolha a conta de destino." });
      else if (data.toAccountId === data.accountId)
        ctx.addIssue({ code: "custom", path: ["toAccountId"], message: "Escolha uma conta diferente da de origem." });
    }
    if (data.repeat === "parcelado" && (data.count < 2 || data.count > 72))
      ctx.addIssue({ code: "custom", path: ["count"], message: "De 2 a 72 parcelas." });
    if (data.repeat === "recorrente" && (data.count < 1 || data.count > 60))
      ctx.addIssue({ code: "custom", path: ["count"], message: "De 1 a 60 vezes." });
  });

export type TransactionInput = z.infer<typeof transactionSchema>;

/** Separa o valor do campo "Conta" em conta ou cartão. */
export const splitSource = (value: string) =>
  value.startsWith("card:") ? { accountId: null, cardId: value.slice(5) } : { accountId: value, cardId: null };

export const accountSchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a conta.").max(60, "Use até 60 caracteres."),
  type: z.enum(["corrente", "poupanca", "dinheiro", "investimento", "outro"], { message: "Escolha o tipo." }),
  initialBalance: z
    .string()
    .trim()
    .optional()
    .transform((value, ctx) => {
      if (!value) return 0;
      const cents = parseBRLToCents(value);
      if (cents === null) {
        ctx.addIssue({ code: "custom", message: "Valor inválido. Use o formato 1.234,56." });
        return z.NEVER;
      }
      return cents;
    }),
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
    .default("#059669"),
  includeInTotal: z
    .string()
    .optional()
    .transform((value) => value === "on"),
});

export const categorySchema = z.object({
  name: z.string().trim().min(1, "Dê um nome para a categoria.").max(40, "Use até 40 caracteres."),
  kind: z.enum(["despesa", "receita"]),
  parentId: optionalUuid,
  color: z
    .string()
    .regex(/^#[0-9a-fA-F]{6}$/, "Cor inválida.")
    .default("#64748b"),
});
