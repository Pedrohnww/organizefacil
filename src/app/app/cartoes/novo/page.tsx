import type { Metadata } from "next";
import { Suspense } from "react";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { CardForm } from "@/components/organizers/card-form";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getAccounts } from "@/lib/data/finance";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Novo cartão" };

const NewCard = async () => {
  const [session, accounts] = await Promise.all([getSession(), getAccounts()]);
  if (!session.access.canWrite) return <ReadOnlyNotice />;
  const active = accounts.filter((a) => !a.archived);
  return (
    <CardForm
      values={{ name: "", limit: "", closingDay: "", dueDay: "", paymentAccountId: active[0]?.id ?? "", color: "#8b5cf6" }}
      accounts={active.map((a) => ({ id: a.id, name: a.name }))}
    />
  );
};

export default function NewCardPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink href="/app/cartoes">Cartões</BackLink>
      <h1 className="text-2xl font-extrabold tracking-tight">Novo cartão</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <NewCard />
        </Suspense>
      </Card>
    </div>
  );
}
