import { z } from "zod";

export const PLACEHOLDER_BODY = "[DEPOIMENTO REAL A SER ENVIADO PELA PESSOA]";

const optionalText = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((value) => (value ? value : null));

const base = {
  name: z.string().trim().min(1, "Informe como seu nome vai aparecer.").max(60, "Use até 60 caracteres."),
  city: optionalText(60, "Use até 60 caracteres."),
  body: z
    .string()
    .trim()
    .min(10, "Conte um pouco mais (pelo menos 10 caracteres).")
    .max(800, "Use até 800 caracteres."),
  lifeChange: optionalText(400, "Use até 400 caracteres."),
};

const rating = z.coerce
  .number({ message: "Escolha uma nota de 1 a 5." })
  .int("Escolha uma nota de 1 a 5.")
  .min(1, "Escolha uma nota de 1 a 5.")
  .max(5, "Escolha uma nota de 1 a 5.");

/** Depoimento enviado por quem usa o app. */
export const testimonialSchema = z.object({
  ...base,
  rating,
  consent: z.literal("on", { message: "Precisamos da sua autorização para mostrar o depoimento." }),
});

/** Edição pelo admin: pode salvar sem nota, mas não aprova sem nota, autorização e texto real. */
export const adminTestimonialSchema = z
  .object({
    ...base,
    rating: z
      .string()
      .optional()
      .transform((value) => (value ? Number(value) : undefined))
      .pipe(z.number().int().min(1, "Escolha uma nota de 1 a 5.").max(5, "Escolha uma nota de 1 a 5.").optional()),
    consent: z
      .string()
      .optional()
      .transform((value) => value === "on"),
    verified: z
      .string()
      .optional()
      .transform((value) => value === "on"),
    status: z.enum(["pendente", "aprovado", "recusado"], { message: "Situação inválida." }),
  })
  .superRefine((data, ctx) => {
    if (data.status !== "aprovado") return;
    if (data.body.startsWith("[DEPOIMENTO REAL"))
      ctx.addIssue({ code: "custom", path: ["body"], message: "Troque o texto provisório pelas palavras reais da pessoa antes de publicar." });
    if (!data.rating) ctx.addIssue({ code: "custom", path: ["rating"], message: "Informe a nota que a pessoa deu antes de publicar." });
    if (!data.consent) ctx.addIssue({ code: "custom", path: ["consent"], message: "Só publique com a autorização da pessoa." });
  });
