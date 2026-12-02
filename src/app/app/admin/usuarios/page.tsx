import { Search } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/ui/page-header";
import { Select } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { ADMIN_STATUSES, PAGE_SIZE, isAdminStatus, parsePage, relativeDays, statusLabel } from "@/lib/admin";
import { getAdminUsers } from "@/lib/data/admin";
import { formatCents, formatDate } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Usuários" };

type Props = Pick<PageProps<"/app/admin/usuarios">, "searchParams">;

const pageHref = (q: string, status: string, page: number) => {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (status) params.set("situacao", status);
  if (page > 1) params.set("pagina", String(page));
  const s = params.toString();
  return `/app/admin/usuarios${s ? `?${s}` : ""}`;
};

const UserList = async ({ searchParams }: Props) => {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  if (!session.isAdmin) notFound();
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 100) : "";
  const status = isAdminStatus(params.situacao) ? params.situacao : undefined;
  const page = parsePage(params.pagina);
  const { rows, total } = await getAdminUsers({ search: q, status, limit: PAGE_SIZE, offset: (page - 1) * PAGE_SIZE });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      <form role="search" className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex-1 space-y-1.5">
          <Label htmlFor="q">Buscar por nome ou e-mail</Label>
          <Input id="q" name="q" type="search" defaultValue={q} placeholder="Ex.: maria ou @gmail.com" />
        </div>
        <div className="space-y-1.5 sm:w-56">
          <Label htmlFor="situacao">Situação</Label>
          <Select id="situacao" name="situacao" defaultValue={status ?? ""}>
            <option value="">Todas</option>
            {ADMIN_STATUSES.map((s) => (
              <option key={s} value={s}>{statusLabel[s]}</option>
            ))}
          </Select>
        </div>
        <Button type="submit"><Search aria-hidden /> Filtrar</Button>
      </form>

      <p className="text-sm text-muted-foreground" aria-live="polite">
        {total === 1 ? "1 usuário encontrado" : `${total} usuários encontrados`}
        {(q || status) && (
          <> · <Link href="/app/admin/usuarios" className="font-medium text-primary hover:underline">limpar filtros</Link></>
        )}
      </p>

      {rows.length === 0 ? (
        <Card className="text-center text-sm text-muted-foreground">Ninguém com esses filtros.</Card>
      ) : (
        <Card className="overflow-x-auto p-0">
          <table className="w-full text-sm">
            <caption className="sr-only">Usuários</caption>
            <thead>
              <tr className="border-b text-left text-muted-foreground">
                <th scope="col" className="px-4 py-3 font-medium">Pessoa</th>
                <th scope="col" className="px-4 py-3 font-medium">Situação</th>
                <th scope="col" className="hidden px-4 py-3 font-medium md:table-cell">Cadastro</th>
                <th scope="col" className="hidden px-4 py-3 font-medium lg:table-cell">Último lançamento</th>
                <th scope="col" className="hidden px-4 py-3 text-right font-medium sm:table-cell">Já pagou</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((u) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/40">
                  <th scope="row" className="max-w-[16rem] px-4 py-3 text-left font-normal">
                    <Link href={`/app/admin/usuarios/${u.id}`} className="block truncate font-semibold hover:underline">
                      {u.full_name || "Sem nome"}
                    </Link>
                    <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                    {u.is_admin && <span className="text-xs font-semibold text-primary">Admin</span>}
                  </th>
                  <td className="px-4 py-3">
                    <StatusBadge status={u.status} />
                    {u.status === "trialing" && u.trial_ends_at && (
                      <span className="mt-1 block text-xs text-muted-foreground">até {formatDate(u.trial_ends_at)}</span>
                    )}
                  </td>
                  <td className="hidden px-4 py-3 md:table-cell">{formatDate(u.created_at)}</td>
                  <td className="hidden px-4 py-3 text-muted-foreground lg:table-cell">{relativeDays(u.last_activity_at)}</td>
                  <td className="hidden px-4 py-3 text-right tabular sm:table-cell">{formatCents(u.paid_total_cents)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {pages > 1 && (
        <nav aria-label="Páginas" className="flex items-center justify-between gap-2">
          <Link
            href={pageHref(q, status ?? "", page - 1)}
            aria-disabled={page <= 1}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), page <= 1 && "pointer-events-none opacity-50")}
          >
            Anterior
          </Link>
          <span className="text-sm text-muted-foreground">Página {page} de {pages}</span>
          <Link
            href={pageHref(q, status ?? "", page + 1)}
            aria-disabled={page >= pages}
            className={cn(buttonVariants({ variant: "outline", size: "sm" }), page >= pages && "pointer-events-none opacity-50")}
          >
            Próxima
          </Link>
        </nav>
      )}
    </div>
  );
};

export default function UsersPage({ searchParams }: PageProps<"/app/admin/usuarios">) {
  return (
    <div className="space-y-6">
      <PageHeader title="Usuários" description="Todas as contas, com a situação da assinatura e o uso do app." />
      <AdminTabs current="/app/admin/usuarios" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <UserList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
