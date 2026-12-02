import { Lock } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

export const ReadOnlyNotice = () => (
  <EmptyState
    icon={Lock}
    title="Sua conta está em modo leitura"
    description="Seus dados continuam salvos. Assine para voltar a criar e editar."
    action={<Button asChild><Link href="/app/assinatura">Assinar</Link></Button>}
  />
);
