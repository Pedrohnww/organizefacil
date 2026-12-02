import { Trash2 } from "lucide-react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { deleteServiceSubscription } from "@/app/app/assinaturas-servicos/actions";
import { getTransactionFormOptions } from "@/app/app/lancamentos/form-data";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { ServiceSubscriptionForm } from "@/components/organizers/service-subscription-form";
import { BackLink } from "@/components/ui/back-link";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getServiceSubscriptions } from "@/lib/data/organizers";
import { centsToInput } from "@/lib/format";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Editar assinatura" };

const EditSubscription = async ({ params }: Pick<PageProps<"/app/assinaturas-servicos/[id]">, "params">) => {
  const { id } = await params;
  if (!z.uuid().safeParse(id).success) notFound();
  const [subs, options, session] = await Promise.all([getServiceSubscriptions(), getTransactionFormOptions(), getSession()]);
  const sub = subs.find((s) => s.id === id);
  if (!sub) notFound();
  if (!session.access.canWrite) return <ReadOnlyNotice />;

  const source = sub.card_id ? `card:${sub.card_id}` : (sub.account_id ?? "");
  return (
    <div className="space-y-6">
      <ServiceSubscriptionForm
        values={{
          id: sub.id,
          name: sub.name,
          amount: centsToInput(sub.amount_cents),
          cycle: sub.cycle,
          nextCharge: sub.next_charge,
          categoryId: sub.category_id ?? "",
          source,
          active: sub.active,
        }}
        accounts={options.accounts}
        cards={options.cards}
        categories={options.categories.filter((c) => c.kind === "despesa")}
      />
      <form action={deleteServiceSubscription} className="border-t pt-4">
        <input type="hidden" name="id" value={sub.id} />
        <Button type="submit" variant="ghost" className="text-destructive">
          <Trash2 aria-hidden /> Excluir assinatura
        </Button>
      </form>
    </div>
  );
};

export default function EditSubscriptionPage({ params }: PageProps<"/app/assinaturas-servicos/[id]">) {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink href="/app/assinaturas-servicos">Assinaturas</BackLink>
      <h1 className="text-2xl font-extrabold tracking-tight">Editar assinatura</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <EditSubscription params={params} />
        </Suspense>
      </Card>
    </div>
  );
}
