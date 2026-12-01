import Link from "next/link";
import { Button } from "@/components/ui/button";
import { formatCents } from "@/lib/format";

// Landing provisória. A versão completa (seções, prints, FAQ, depoimentos) é a etapa (g).
export default function HomePage() {
  const price = formatCents(Number(process.env.NEXT_PUBLIC_PLAN_PRICE_CENTS ?? 3500));
  return (
    <section className="mx-auto flex max-w-3xl flex-col items-center px-5 py-24 text-center sm:py-32">
      <span className="mb-5 rounded-full bg-primary-soft px-3 py-1 text-sm font-semibold text-primary-soft-foreground">
        7 dias grátis, sem cartão
      </span>
      <h1 className="text-4xl font-extrabold leading-tight tracking-tight text-balance sm:text-6xl">
        Pare de perder dinheiro sem perceber
      </h1>
      <p className="mt-5 max-w-xl text-lg text-muted-foreground text-balance">
        Veja para onde vai cada real e acompanhe sua evolução mês a mês. Depois do teste, {price} por mês.
      </p>
      <div className="mt-8 flex flex-col gap-3 sm:flex-row">
        <Button asChild size="lg">
          <Link href="/teste">Testar grátis por 7 dias</Link>
        </Button>
        <Button asChild size="lg" variant="outline">
          <Link href="/login">Já tenho conta</Link>
        </Button>
      </div>
    </section>
  );
}
