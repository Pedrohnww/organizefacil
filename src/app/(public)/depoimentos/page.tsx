import { MessageSquareQuote } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Stars, TestimonialCard } from "@/components/testimonials/testimonial-card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { getPublicTestimonials } from "@/lib/data/testimonials";

export const metadata: Metadata = {
  title: "Depoimentos",
  description: "O que dizem as pessoas que organizam as finanças com o OrganizeFácil.",
};

const TestimonialsList = async () => {
  const testimonials = await getPublicTestimonials();
  if (testimonials.length === 0) {
    return (
      <div className="flex flex-col items-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
        <div className="grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
          <MessageSquareQuote className="size-7" aria-hidden />
        </div>
        <h2 className="mt-4 text-lg font-bold">Os primeiros depoimentos estão chegando</h2>
        <p className="mt-1 max-w-md text-sm text-muted-foreground">
          Cada depoimento é escrito por quem usa o OrganizeFácil e só aparece aqui depois de conferido.
        </p>
      </div>
    );
  }
  const average = testimonials.reduce((sum, t) => sum + t.rating, 0) / testimonials.length;
  return (
    <div className="space-y-6">
      <p className="flex flex-wrap items-center justify-center gap-2 text-sm text-muted-foreground">
        <Stars value={Math.round(average)} />
        <span>
          Nota média <strong className="text-foreground">{average.toFixed(1).replace(".", ",")}</strong> em{" "}
          {testimonials.length} {testimonials.length === 1 ? "depoimento" : "depoimentos"}
        </span>
      </p>
      <ul className="columns-1 gap-5 md:columns-2 lg:columns-3 [&>li]:mb-5 [&>li]:break-inside-avoid">
        {testimonials.map((t) => (
          <li key={t.id}>
            <TestimonialCard testimonial={t} />
          </li>
        ))}
      </ul>
    </div>
  );
};

export default function TestimonialsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-10 px-5 py-14 sm:py-20">
      <header className="mx-auto max-w-2xl space-y-3 text-center">
        <h1 className="text-3xl font-extrabold tracking-tight text-balance sm:text-5xl">Quem usa, conta</h1>
        <p className="text-lg text-muted-foreground text-balance">
          Depoimentos de pessoas que colocaram as finanças em ordem com o OrganizeFácil. Todos são reais e passam por
          conferência antes de aparecer.
        </p>
      </header>

      <Suspense
        fallback={
          <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3" role="status" aria-label="Carregando depoimentos">
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
            <Skeleton className="h-56" />
          </div>
        }
      >
        <TestimonialsList />
      </Suspense>

      <section aria-labelledby="deixe" className="mx-auto max-w-3xl rounded-2xl bg-secondary px-6 py-10 text-center text-secondary-foreground">
        <h2 id="deixe" className="text-2xl font-bold">Já usa o OrganizeFácil? Conte como foi</h2>
        <p className="mt-2 opacity-85">Seu depoimento ajuda quem está chegando agora a dar o primeiro passo.</p>
        <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
          <Button asChild size="lg">
            <Link href="/app/depoimento">Deixar meu depoimento</Link>
          </Button>
          <Button asChild size="lg" variant="outline" className="border-white/30 bg-transparent text-secondary-foreground hover:bg-white/10">
            <Link href="/teste">Testar grátis por 7 dias</Link>
          </Button>
        </div>
      </section>
    </div>
  );
}
