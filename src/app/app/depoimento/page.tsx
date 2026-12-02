import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { deleteMyTestimonial } from "@/app/app/depoimento/actions";
import { TestimonialForm } from "@/components/testimonials/testimonial-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getMyTestimonial } from "@/lib/data/testimonials";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Meu depoimento" };

const statusText = {
  pendente: { tone: "info", text: "Recebemos seu depoimento. Ele aparece na página pública assim que for conferido." },
  aprovado: { tone: "success", text: "Seu depoimento está publicado na página de depoimentos. Obrigado!" },
  recusado: { tone: "error", text: "Seu depoimento não foi publicado. Você pode ajustar o texto e enviar de novo." },
} as const;

const notices: Record<string, string> = {
  enviado: "Depoimento enviado para conferência. Obrigado!",
  excluido: "Depoimento apagado.",
};

const MyTestimonial = async ({ searchParams }: Pick<PageProps<"/app/depoimento">, "searchParams">) => {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  const mine = await getMyTestimonial(session.userId);
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;
  const status = mine ? statusText[mine.status] : null;

  return (
    <div className="space-y-6">
      {notice && <Alert tone="success">{notice}</Alert>}
      {status && <Alert tone={status.tone}>{status.text}</Alert>}
      {!session.access.canWrite && !mine ? (
        <Alert>
          Para enviar um depoimento, sua conta precisa estar no período de teste ou com a assinatura em dia.{" "}
          <Link href="/app/assinatura" className="font-semibold underline">Ver assinatura</Link>
        </Alert>
      ) : (
        <Card>
          <TestimonialForm
            values={{
              id: mine?.id,
              name: mine?.display_name ?? session.name.split(" ")[0] ?? "",
              city: mine?.city ?? "",
              rating: mine?.rating ?? null,
              body: mine?.body ?? "",
              lifeChange: mine?.life_change ?? "",
              consent: mine?.consent ?? false,
            }}
          />
        </Card>
      )}
      {mine && (
        <form action={deleteMyTestimonial}>
          <Button type="submit" variant="ghost" className="text-destructive">
            <Trash2 aria-hidden /> Apagar meu depoimento
          </Button>
        </form>
      )}
    </div>
  );
};

export default function MyTestimonialPage({ searchParams }: PageProps<"/app/depoimento">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <PageHeader
        title="Meu depoimento"
        description={
          <>
            Conte como o OrganizeFácil ajudou você. Depois de conferido, ele aparece em{" "}
            <Link href="/depoimentos" className="font-medium text-primary hover:underline">Depoimentos</Link>, onde qualquer pessoa pode ler.
          </>
        }
      />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <MyTestimonial searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
