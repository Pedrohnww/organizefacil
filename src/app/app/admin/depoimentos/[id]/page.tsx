import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteTestimonial } from "@/app/app/admin/depoimentos/actions";
import { TestimonialForm } from "@/components/testimonials/testimonial-form";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getTestimonial } from "@/lib/data/testimonials";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Editar depoimento" };

const Editor = async ({ params }: Pick<PageProps<"/app/admin/depoimentos/[id]">, "params">) => {
  const [{ id }, session] = await Promise.all([params, getSession()]);
  if (!session.isAdmin) notFound();
  const isNew = id === "novo";
  if (!isNew && !z.uuid().safeParse(id).success) notFound();
  const t = isNew ? null : await getTestimonial(id);
  if (!isNew && !t) notFound();

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{isNew ? "Cadastrar depoimento" : `Depoimento de ${t!.display_name}`}</h1>
      {isNew && (
        <p className="text-sm text-muted-foreground">
          Use para um depoimento que a pessoa mandou por WhatsApp ou e-mail. Cole exatamente as palavras dela e só publique com a autorização.
        </p>
      )}
      <Card>
        <TestimonialForm
          admin
          values={{
            id: t?.id,
            name: t?.display_name ?? "",
            city: t?.city ?? "",
            rating: t?.rating ?? null,
            body: t?.body ?? "",
            lifeChange: t?.life_change ?? "",
            consent: t?.consent ?? false,
            verified: t?.verified ?? false,
            status: t?.status ?? "pendente",
          }}
        />
      </Card>
      {t && (
        <form action={deleteTestimonial}>
          <input type="hidden" name="id" value={t.id} />
          <Button type="submit" variant="ghost" className="text-destructive">
            <Trash2 aria-hidden /> Apagar depoimento
          </Button>
        </form>
      )}
    </div>
  );
};

export default function EditTestimonialPage({ params }: PageProps<"/app/admin/depoimentos/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <BackLink href="/app/admin/depoimentos">Moderar depoimentos</BackLink>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Editor params={params} />
      </Suspense>
    </div>
  );
}
