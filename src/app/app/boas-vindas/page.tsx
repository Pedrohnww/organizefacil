import { CheckCircle2 } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Boas-vindas" };

const WelcomeTitle = async () => {
  const firstName = (await getSession()).name.split(" ")[0];
  return (
    <h1 className="mt-4 text-2xl font-extrabold tracking-tight">
      {firstName ? `Conta criada, ${firstName}!` : "Conta criada!"}
    </h1>
  );
};

// O onboarding guiado (renda, contas fixas, metas, dados de exemplo) é construído na etapa (d).
export default function WelcomePage() {
  return (
    <Card className="mx-auto max-w-xl text-center">
      <div className="mx-auto grid size-14 place-items-center rounded-2xl bg-primary-soft text-primary">
        <CheckCircle2 className="size-7" aria-hidden />
      </div>
      <Suspense fallback={<Skeleton className="mx-auto mt-4 h-8 w-64" />}>
        <WelcomeTitle />
      </Suspense>
      <p className="mt-2 text-muted-foreground">Seu teste grátis de 7 dias começou agora, com acesso completo.</p>
      <Button asChild size="lg" className="mt-6">
        <Link href="/app">Ir para o painel</Link>
      </Button>
    </Card>
  );
}
