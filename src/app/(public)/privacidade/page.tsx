import type { Metadata } from "next";

export const metadata: Metadata = { title: "Política de privacidade" };

// Texto definitivo depende da razão social, do CNPJ e da revisão jurídica (ver plano).
export default function Page() {
  return (
    <article className="mx-auto max-w-3xl px-5 py-16">
      <h1 className="text-3xl font-extrabold tracking-tight">Política de privacidade</h1>
      <p className="mt-4 text-muted-foreground">
        Este documento está em revisão e será publicado antes do lançamento.
      </p>
    </article>
  );
}
