import type { Metadata } from "next";
import { Suspense } from "react";
import { ReadOnlyNotice } from "@/components/layout/read-only-notice";
import { GoalForm } from "@/components/organizers/goal-form";
import { BackLink } from "@/components/ui/back-link";
import { Card } from "@/components/ui/card";
import { FormSkeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Nova meta" };

const NewGoal = async () => {
  const session = await getSession();
  if (!session.access.canWrite) return <ReadOnlyNotice />;
  return <GoalForm values={{ name: "", target: "", deadline: "", color: "#059669" }} />;
};

export default function NewGoalPage() {
  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <BackLink href="/app/metas">Metas</BackLink>
      <h1 className="text-2xl font-extrabold tracking-tight">Nova meta</h1>
      <Card>
        <Suspense fallback={<FormSkeleton />}>
          <NewGoal />
        </Suspense>
      </Card>
    </div>
  );
}
