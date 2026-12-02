import type { Metadata } from "next";
import { Suspense } from "react";
import { getTransactionFormOptions } from "@/app/app/lancamentos/form-data";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { ServiceSubscriptionForm } from "@/components/organizers/service-subscription-form";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { todayISO } from "@/lib/dates";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Nova assinatura" };

const NewSubscription = async () => {
  const [session, options] = await Promise.all([getSession(), getTransactionFormOptions()]);
  if (!session.access.canWrite) return <ReadOnlyNotice />;
  return (
    <ServiceSubscriptionForm
      values={{ name: "", amount: "", cycle: "mensal", nextCharge: todayISO(), categoryId: "", source: options.accounts[0]?.id ?? "", active: true }}
      accounts={options.accounts}
      cards={options.cards}
      categories={options.categories.filter((c) => c.kind === "despesa")}
    />
  );
};

export default function NewSubscriptionPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink href="/app/assinaturas-servicos">Assinaturas</BackLink>
      <h1 className="text-2xl font-extrabold tracking-tight">Nova assinatura</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <NewSubscription />
        </Suspense>
      </Card>
    </div>
  );
}
