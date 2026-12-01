import type { Metadata } from "next";
import { TwoFactorSettings } from "@/components/settings/two-factor";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardTitle } from "@/components/ui/card";
import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { getSession } from "@/lib/session";

export const metadata: Metadata = { title: "Segurança e acesso" };

const AccountInfo = async ({ searchParams }: Pick<PageProps<"/app/configuracoes/seguranca">, "searchParams">) => {
  const [session, params] = await Promise.all([getSession(), searchParams]);
  return (
    <>
      <p className="text-muted-foreground">Conta: {session.email}</p>
      {params.aviso === "sessoes-encerradas" && (
        <Alert tone="success" className="mt-4">
          Pronto. As sessões nos outros dispositivos foram encerradas.
        </Alert>
      )}
    </>
  );
};

export default function SecurityPage({ searchParams }: PageProps<"/app/configuracoes/seguranca">) {
  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div>
        <h1 className="text-2xl font-extrabold tracking-tight">Segurança e acesso</h1>
        <Suspense fallback={<Skeleton className="mt-1 h-5 w-64" />}>
          <AccountInfo searchParams={searchParams} />
        </Suspense>
      </div>

      <Card className="space-y-4">
        <div className="space-y-1">
          <CardTitle>Verificação em duas etapas</CardTitle>
          <CardDescription>
            Opcional. Além da senha, pedimos um código do seu celular sempre que você entrar.
          </CardDescription>
        </div>
        <TwoFactorSettings />
      </Card>

      <Card className="space-y-4">
        <div className="space-y-1">
          <CardTitle>Sessões ativas</CardTitle>
          <CardDescription>
            Esqueceu a conta aberta em outro computador ou celular? Encerre todas as outras sessões e
            continue conectado só aqui.
          </CardDescription>
        </div>
        <form action="/auth/sair" method="post">
          <input type="hidden" name="scope" value="others" />
          <Button type="submit" variant="outline">
            Sair de todos os outros dispositivos
          </Button>
        </form>
      </Card>
    </div>
  );
}
