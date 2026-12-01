import { Clock, Lock } from "lucide-react";
import Link from "next/link";
import type { AccessState } from "@/lib/subscription";

/** Contador do teste e aviso de modo leitura, no topo de todo o app. */
export const AccessBanner = ({ access }: { access: AccessState }) => {
  if (access.reason === "trial") {
    const days = access.trialDaysLeft ?? 0;
    return (
      <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-primary-soft px-4 py-2 text-center text-sm text-primary-soft-foreground">
        <span className="inline-flex items-center gap-1.5 font-medium">
          <Clock className="size-4" aria-hidden />
          {days === 1 ? "Último dia do seu teste grátis" : `Faltam ${days} dias do seu teste grátis`}
        </span>
        <Link href="/assinar" className="font-semibold underline underline-offset-4">
          Assinar agora
        </Link>
      </div>
    );
  }

  if (access.reason === "grace") {
    return (
      <div role="status" className="bg-warning-soft px-4 py-2 text-center text-sm font-medium text-warning">
        Não conseguimos processar seu último pagamento.{" "}
        <Link href="/app/configuracoes/assinatura" className="font-semibold underline underline-offset-4">
          Atualize a forma de pagamento
        </Link>{" "}
        para não perder o acesso de edição.
      </div>
    );
  }

  if (!access.canWrite) {
    const text =
      access.reason === "trial_ended"
        ? "Seu teste grátis terminou. Seus dados estão salvos e você pode consultá-los."
        : "Sua conta está em modo leitura. Seus dados estão salvos e você pode consultá-los.";
    return (
      <div role="status" className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 bg-secondary px-4 py-2.5 text-center text-sm text-secondary-foreground">
        <span className="inline-flex items-center gap-1.5">
          <Lock className="size-4" aria-hidden />
          {text}
        </span>
        <Link href="/assinar" className="font-semibold text-emerald-300 underline underline-offset-4">
          Assine para continuar editando
        </Link>
      </div>
    );
  }

  return null;
};
