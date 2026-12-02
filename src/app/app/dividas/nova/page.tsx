import type { Metadata } from "next";
import { Suspense } from "react";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { DebtForm } from "@/components/organizers/debt-form";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Nova dívida" };

const NewDebt = async () => {
  const session = await getSession();
  if (!session.access.canWrite) return <ReadOnlyNotice />;
  return <DebtForm values={{ name: "", creditor: "", balance: "", rate: "", minPayment: "", dueDay: "" }} />;
};

export default function NewDebtPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink href="/app/dividas">Dívidas</BackLink>
      <h1 className="text-2xl font-extrabold tracking-tight">Nova dívida</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <NewDebt />
        </Suspense>
      </Card>
    </div>
  );
}
