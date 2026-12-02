import { describe, expect, it } from "vitest";
import { adminTestimonialSchema, PLACEHOLDER_BODY, testimonialSchema } from "@/lib/validation/testimonials";

const user = { name: "Ana", city: "", rating: "5", body: "Parei de entrar no cheque especial.", lifeChange: "", consent: "on" };

describe("depoimento enviado pelo app", () => {
  it("aceita o básico e limpa campos opcionais vazios", () => {
    const parsed = testimonialSchema.parse(user);
    expect(parsed).toMatchObject({ rating: 5, city: null, lifeChange: null });
  });

  it("exige nota, autorização e texto mínimo", () => {
    const result = testimonialSchema.safeParse({ ...user, rating: "", consent: undefined, body: "curto" });
    expect(result.success).toBe(false);
    const fields = result.error!.issues.map((i) => i.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["rating", "consent", "body"]));
  });
});

describe("edição pelo admin", () => {
  const seed = { name: "Daniela", city: "", rating: "", body: PLACEHOLDER_BODY, lifeChange: "", status: "pendente" };

  it("salva o card inicial pendente sem nota", () => {
    expect(adminTestimonialSchema.safeParse(seed).success).toBe(true);
  });

  it("não publica com texto provisório, sem nota ou sem autorização", () => {
    const result = adminTestimonialSchema.safeParse({ ...seed, status: "aprovado" });
    expect(result.success).toBe(false);
    expect(result.error!.issues.map((i) => i.path[0]).sort()).toEqual(["body", "consent", "rating"]);
  });

  it("publica com as palavras reais, nota e autorização", () => {
    const parsed = adminTestimonialSchema.parse({ ...seed, body: "Texto real da Daniela sobre o app.", rating: "4", consent: "on", status: "aprovado" });
    expect(parsed).toMatchObject({ rating: 4, consent: true, verified: false, status: "aprovado" });
  });
});
