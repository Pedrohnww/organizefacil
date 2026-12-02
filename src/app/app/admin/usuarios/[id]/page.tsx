import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { z } from "zod";
import { extendTrial } from "@/app/app/admin/usuarios/actions";
import { StatusBadge } from "@/components/admin/status-badge";
import { Alert } from "@/components/ui/alert";
import { BackLink } from "@/components/ui/back-link";
import { Card, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { SubmitButton } from "@/components/ui/submit-button";
import { formatDateTime, relativeDays } from "@/lib/admin";
import { getAdminUser } from "@/lib/data/admin";
import { formatCents, formatDate } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Usuário" };

const notices = {
  estendido: { tone: "success" as const, text: "Teste estendido. A pessoa já pode voltar a usar o app." },
  erro: { tone: "error" as const, text: "Não deu para estender. Só funciona para quem está em teste ou com o teste vencido." },
};

const paymentTone: Record<string, string> = {
  aprovado: "text-income",
  recusado: "text-expense",
  estornado: "text-expense",
  pendente: "text-muted-foreground",
};

const Row = ({ label, children }: { label: string; children: React.ReactNode }) => (
  <div className="flex flex-col gap-0.5 py-2 sm:flex-row sm:justify-between sm:gap-4">
    <dt className="text-muted-foreground">{label}</dt>
    <dd className="font-medium sm:text-right">{children}</dd>
  </div>
);

const Detail = async ({ params, searchParams }: PageProps<"/app/admin/usuarios/[id]">) => {
  const [{ id }, query, session] = await Promise.all([params, searchParams, getSession()]);
  if (!session.isAdmin || !z.uuid().safeParse(id).success) notFound();
  const u = await getAdminUser(id);
  if (!u) notFound();
  const s = u.subscription;
  const notice = query.aviso === "estendido" || query.aviso === "erro" ? notices[query.aviso] : undefined;
  const canExtend = s && (s.status === "trialing" || s.status === "expired");

  return (
    <div className="space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl font-extrabold tracking-tight">{u.full_name || "Sem nome"}</h1>
        <p className="text-muted-foreground">{u.email}</p>
      </div>
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-2">
          <CardTitle className="text-base">Conta</CardTitle>
          <dl className="divide-y text-sm">
            <Row label="Cadastro">{formatDateTime(u.created_at)}</Row>
            <Row label="Último acesso">{formatDateTime(u.last_sign_in_at)}</Row>
            <Row label="Último lançamento">{relativeDays(u.usage.last_activity_at)}</Row>
            <Row label="Lançamentos">{u.usage.transactions} no total · {u.usage.transactions_30d} em 30 dias</Row>
            <Row label="Contas e metas">{u.usage.accounts} contas · {u.usage.goals} metas</Row>
            <Row label="Configuração inicial">{u.onboarding_done ? "Concluída" : "Não terminou"}</Row>
            {u.is_admin && <Row label="Permissão">Admin</Row>}
          </dl>
        </Card>

        <Card className="space-y-2">
          <CardTitle className="text-base">Assinatura</CardTitle>
          {s ? (
            <dl className="divide-y text-sm">
              <Row label="Situação"><StatusBadge status={s.status} /></Row>
              <Row label="Valor">{formatCents(s.price_cents)} por mês</Row>
              {s.trial_ends_at && <Row label="Teste até">{formatDateTime(s.trial_ends_at)}</Row>}
              {s.current_period_end && <Row label="Pago até">{formatDate(s.current_period_end)}</Row>}
              {s.card_last4 && <Row label="Cartão">{s.card_brand ?? "Cartão"} final {s.card_last4}</Row>}
              {s.cancel_at_period_end && <Row label="Renovação">Cancelada, termina no fim do período</Row>}
              {s.canceled_at && <Row label="Cancelou em">{formatDate(s.canceled_at)}</Row>}
            </dl>
          ) : (
            <p className="text-sm text-muted-foreground">Esta conta não tem assinatura registrada.</p>
          )}
          {canExtend && (
            <form action={extendTrial} className="flex flex-col gap-3 border-t pt-4 sm:flex-row sm:items-end">
              <input type="hidden" name="id" value={u.id} />
              <div className="flex-1 space-y-1.5">
                <Label htmlFor="days">Dar mais dias de teste</Label>
                <Select id="days" name="days" defaultValue="7">
                  {[3, 7, 14, 30].map((d) => (
                    <option key={d} value={d}>{d} dias</option>
                  ))}
                </Select>
              </div>
              <SubmitButton variant="outline" pendingText="Estendendo…">Estender teste</SubmitButton>
            </form>
          )}
        </Card>
      </div>

      <Card className="space-y-3">
        <CardTitle className="text-base">Cobranças</CardTitle>
        {u.payments.length === 0 ? (
          <p className="text-sm text-muted-foreground">Nenhuma cobrança ainda.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <caption className="sr-only">Cobranças</caption>
              <thead>
                <tr className="border-b text-left text-muted-foreground">
                  <th scope="col" className="py-2 font-medium">Data</th>
                  <th scope="col" className="py-2 font-medium">Situação</th>
                  <th scope="col" className="py-2 text-right font-medium">Valor</th>
                </tr>
              </thead>
              <tbody>
                {u.payments.map((p) => (
                  <tr key={p.id} className="border-b last:border-0">
                    <td className="py-2">{formatDateTime(p.paid_at ?? p.created_at)}</td>
                    <td className={cn("py-2 capitalize", paymentTone[p.status])}>
                      {p.status}
                      {p.status_detail && p.status !== "aprovado" && <span className="block text-xs normal-case text-muted-foreground">{p.status_detail}</span>}
                    </td>
                    <td className="py-2 text-right tabular">{formatCents(p.amount_cents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {u.actions.length > 0 && (
        <Card className="space-y-3">
          <CardTitle className="text-base">O que o admin já fez nesta conta</CardTitle>
          <ul className="space-y-1 text-sm">
            {u.actions.map((a, i) => (
              <li key={i}>
                {formatDateTime(a.created_at)}: {a.action === "estender_teste" ? `teste estendido em ${String(a.detail.dias)} dias` : a.action}
              </li>
            ))}
          </ul>
        </Card>
      )}
    </div>
  );
};

export default function UserPage(props: PageProps<"/app/admin/usuarios/[id]">) {
  return (
    <div className="space-y-6">
      <BackLink href="/app/admin/usuarios">Usuários</BackLink>
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Detail {...props} />
      </Suspense>
    </div>
  );
}
