import { Check, Pencil, Plus, X } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { setTestimonialStatus } from "@/app/app/admin/depoimentos/actions";
import { AdminTabs } from "@/components/admin/admin-tabs";
import { Stars } from "@/components/testimonials/testimonial-card";
import { Alert } from "@/components/ui/alert";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/ui/page-header";
import { Skeleton } from "@/components/ui/skeleton";
import { getAllTestimonials, type Testimonial } from "@/lib/data/testimonials";
import { formatDate } from "@/lib/format";
import { getSession } from "@/lib/session";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Moderar depoimentos" };

const notices: Record<string, { tone: "success" | "error"; text: string }> = {
  publicado: { tone: "success", text: "Depoimento publicado na página pública." },
  salvo: { tone: "success", text: "Depoimento salvo." },
  excluido: { tone: "success", text: "Depoimento apagado." },
  incompleto: { tone: "error", text: "Para publicar, o depoimento precisa do texto real, da nota e da autorização. Abra em Editar." },
};

const statusBadge: Record<Testimonial["status"], string> = {
  pendente: "bg-warning-soft text-warning",
  aprovado: "bg-primary-soft text-primary-soft-foreground",
  recusado: "bg-muted text-muted-foreground",
};
const statusLabel = { pendente: "Pendente", aprovado: "Publicado", recusado: "Recusado" };

const Row = ({ t }: { t: Testimonial }) => {
  const placeholder = t.body.startsWith("[DEPOIMENTO REAL");
  const canPublish = !placeholder && t.rating !== null && t.consent;
  return (
    <Card className="space-y-3 p-5">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-semibold">{t.display_name}</span>
        {t.city && <span className="text-sm text-muted-foreground">{t.city}</span>}
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", statusBadge[t.status])}>{statusLabel[t.status]}</span>
        {t.is_seed && <span className="rounded-full bg-muted px-2 py-0.5 text-xs text-muted-foreground">Card inicial</span>}
        {t.rating !== null && <Stars value={t.rating} className="ml-auto" />}
      </div>
      <p className={cn("whitespace-pre-line text-sm", placeholder && "italic text-muted-foreground")}>{t.body}</p>
      {t.life_change && <p className="text-sm text-muted-foreground">O que mudou: {t.life_change}</p>}
      <p className="text-xs text-muted-foreground">
        {t.user_id ? "Enviado pelo app" : "Cadastrado pelo admin"} em {formatDate(t.created_at)}
        {!t.consent && " · sem autorização marcada"}
      </p>
      <div className="flex flex-wrap gap-2">
        <Link href={`/app/admin/depoimentos/${t.id}`} className={buttonVariants({ variant: "outline", size: "sm" })}>
          <Pencil aria-hidden /> {placeholder ? "Colar texto real" : "Editar"}
        </Link>
        {t.status !== "aprovado" && canPublish && (
          <form action={setTestimonialStatus}>
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="status" value="aprovado" />
            <Button type="submit" size="sm"><Check aria-hidden /> Publicar</Button>
          </form>
        )}
        {t.status !== "recusado" && (
          <form action={setTestimonialStatus}>
            <input type="hidden" name="id" value={t.id} />
            <input type="hidden" name="status" value={t.status === "aprovado" ? "pendente" : "recusado"} />
            <Button type="submit" size="sm" variant="ghost">
              <X aria-hidden /> {t.status === "aprovado" ? "Tirar do ar" : "Recusar"}
            </Button>
          </form>
        )}
      </div>
    </Card>
  );
};

const Moderation = async ({ searchParams }: Pick<PageProps<"/app/admin/depoimentos">, "searchParams">) => {
  const [params, session] = await Promise.all([searchParams, getSession()]);
  if (!session.isAdmin) notFound();
  const all = await getAllTestimonials();
  const notice = typeof params.aviso === "string" ? notices[params.aviso] : undefined;
  const groups: [string, Testimonial[]][] = [
    ["Aguardando", all.filter((t) => t.status === "pendente")],
    ["Publicados", all.filter((t) => t.status === "aprovado")],
    ["Recusados", all.filter((t) => t.status === "recusado")],
  ];
  return (
    <div className="space-y-6">
      {notice && <Alert tone={notice.tone}>{notice.text}</Alert>}
      {groups.map(([title, list]) =>
        list.length === 0 && title !== "Aguardando" ? null : (
          <section key={title} className="space-y-3" aria-labelledby={`g-${title}`}>
            <h2 id={`g-${title}`} className="text-sm font-semibold text-muted-foreground">
              {title} ({list.length})
            </h2>
            {list.length === 0 ? (
              <p className="text-sm text-muted-foreground">Nada esperando conferência.</p>
            ) : (
              <div className="grid gap-3 lg:grid-cols-2">{list.map((t) => <Row key={t.id} t={t} />)}</div>
            )}
          </section>
        ),
      )}
    </div>
  );
};

export default function ModerationPage({ searchParams }: PageProps<"/app/admin/depoimentos">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Moderar depoimentos"
        description={
          <>
            Só os publicados aparecem em <Link href="/depoimentos" className="font-medium text-primary hover:underline">/depoimentos</Link>.
            Um depoimento só pode ser publicado com o texto real da pessoa, a nota e a autorização dela.
          </>
        }
        actions={
          <Link href="/app/admin/depoimentos/novo" className={buttonVariants({ variant: "outline" })}>
            <Plus aria-hidden /> Cadastrar recebido por fora
          </Link>
        }
      />
      <AdminTabs current="/app/admin/depoimentos" />
      <Suspense fallback={<Skeleton className="h-96" />}>
        <Moderation searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
