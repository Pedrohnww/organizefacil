import { Archive, Plus, RotateCcw } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { createCategory, setCategoryArchived, updateCategory } from "@/app/app/configuracoes/categorias/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getCategories, toCategoryTree, type Category } from "@/lib/data/finance";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Categorias" };

const notices: Record<string, string> = {
  criada: "Categoria criada.",
  salva: "Categoria salva.",
  arquivada: "Categoria arquivada. Os lançamentos antigos continuam com ela.",
  reativada: "Categoria reativada.",
};

const RenameForm = ({ category, canWrite }: { category: Category; canWrite: boolean }) => (
  <form action={updateCategory} className="flex min-w-0 flex-1 items-center gap-2">
    <input type="hidden" name="id" value={category.id} />
    <input type="hidden" name="kind" value={category.kind} />
    <label className="sr-only" htmlFor={`nome-${category.id}`}>Nome da categoria</label>
    <Input
      id={`nome-${category.id}`}
      name="name"
      defaultValue={category.name}
      maxLength={40}
      disabled={!canWrite}
      className="h-9 border-transparent bg-transparent px-2 hover:border-input focus:border-input"
    />
    {canWrite && <Button type="submit" size="sm" variant="ghost" className="shrink-0">Salvar</Button>}
  </form>
);

const ArchiveButton = ({ category, canWrite }: { category: Category; canWrite: boolean }) =>
  canWrite ? (
    <form action={setCategoryArchived}>
      <input type="hidden" name="id" value={category.id} />
      <input type="hidden" name="kind" value={category.kind} />
      <input type="hidden" name="archived" value={category.archived ? "false" : "true"} />
      <Button type="submit" size="icon" variant="ghost" aria-label={category.archived ? `Reativar ${category.name}` : `Arquivar ${category.name}`}>
        {category.archived ? <RotateCcw className="size-4" aria-hidden /> : <Archive className="size-4" aria-hidden />}
      </Button>
    </form>
  ) : null;

const CategoriesView = async ({ searchParams }: Pick<PageProps<"/app/configuracoes/categorias">, "searchParams">) => {
  const [params, categories, session] = await Promise.all([searchParams, getCategories(), getSession()]);
  const kind = params.tipo === "receita" ? "receita" : "despesa";
  const tree = toCategoryTree(categories, kind);
  const canWrite = session.access.canWrite;
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;
  const error = typeof params.erro === "string" ? params.erro : undefined;

  return (
    <div className="space-y-6">
      <PageHeader title="Categorias" description="Organize como seus lançamentos são agrupados nos gráficos e relatórios." />
      {notice && <Alert tone="success">{notice}</Alert>}
      {error && <Alert tone="error">{error}</Alert>}

      <div className="inline-flex rounded-xl border bg-card p-1" role="tablist">
        {(["despesa", "receita"] as const).map((k) => (
          <Link
            key={k}
            href={`/app/configuracoes/categorias?tipo=${k}`}
            role="tab"
            aria-selected={kind === k}
            className={cn("rounded-lg px-4 py-2 text-sm font-semibold", kind === k ? "bg-primary-soft text-primary-soft-foreground" : "text-muted-foreground hover:bg-muted")}
          >
            {k === "despesa" ? "Despesas" : "Receitas"}
          </Link>
        ))}
      </div>

      {canWrite && (
        <Card>
          <form action={createCategory} className="grid gap-2 sm:grid-cols-[1fr_1fr_auto]">
            <input type="hidden" name="kind" value={kind} />
            <div>
              <label htmlFor="nova-categoria" className="sr-only">Nome da nova categoria</label>
              <Input id="nova-categoria" name="name" placeholder="Nova categoria ou subcategoria" maxLength={40} required />
            </div>
            <div>
              <label htmlFor="categoria-mae" className="sr-only">Dentro de</label>
              <select id="categoria-mae" name="parentId" className="h-11 w-full rounded-xl border border-input bg-card px-3 text-sm">
                <option value="">Categoria principal</option>
                {tree.filter((c) => !c.archived).map((c) => (
                  <option key={c.id} value={c.id}>Dentro de {c.name}</option>
                ))}
              </select>
            </div>
            <Button type="submit"><Plus aria-hidden /> Adicionar</Button>
          </form>
        </Card>
      )}

      <div className="space-y-3">
        {tree.map((group) => (
          <Card key={group.id} className={cn("space-y-1 p-3", group.archived && "opacity-60")}>
            <div className="flex items-center gap-2">
              <span className="ml-2 size-3 shrink-0 rounded-full" style={{ background: group.color }} aria-hidden />
              <RenameForm category={group} canWrite={canWrite} />
              {group.archived && <span className="text-xs text-muted-foreground">Arquivada</span>}
              <ArchiveButton category={group} canWrite={canWrite} />
            </div>
            {group.children.length > 0 && (
              <ul className="ml-7 space-y-1 border-l pl-3">
                {group.children.map((child) => (
                  <li key={child.id} className={cn("flex items-center gap-2", child.archived && "opacity-60")}>
                    <RenameForm category={child} canWrite={canWrite} />
                    {child.archived && <span className="text-xs text-muted-foreground">Arquivada</span>}
                    <ArchiveButton category={child} canWrite={canWrite} />
                  </li>
                ))}
              </ul>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
};

export default function CategoriesPage({ searchParams }: PageProps<"/app/configuracoes/categorias">) {
  return (
    <div className="mx-auto max-w-3xl">
      <Suspense fallback={<div className="space-y-3" role="status" aria-label="Carregando"><Skeleton className="h-9 w-48" /><Skeleton className="h-40 w-full" /></div>}>
        <CategoriesView searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
