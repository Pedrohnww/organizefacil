import { ArrowLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { AccountForm } from "@/components/finance/account-form";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Nova conta" };

export default function NewAccountPage() {
  return (
    <div className="mx-auto max-w-xl space-y-4">
      <Link href="/app/contas" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Contas
      </Link>
      <h1 className="text-2xl font-extrabold tracking-tight">Nova conta</h1>
      <Card>
        <AccountForm values={{ name: "", type: "corrente", initialBalance: "", color: "#059669", includeInTotal: true }} />
      </Card>
    </div>
  );
}
