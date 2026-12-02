import {
  ArrowRight,
  BarChart3,
  CalendarClock,
  Check,
  CreditCard,
  FileSpreadsheet,
  Lock,
  PiggyBank,
  Repeat,
  ShieldCheck,
  Target,
  TrendingUp,
  Upload,
  Wallet,
} from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { AppPreview } from "@/components/landing/app-preview";
import { Faq } from "@/components/landing/faq";
import { TestimonialCard } from "@/components/testimonials/testimonial-card";
import { Button } from "@/components/ui/button";
import { getPublicTestimonials } from "@/lib/data/testimonials";
import { formatCents } from "@/lib/format";

export const metadata: Metadata = {
  title: { absolute: "OrganizeFácil: organize suas finanças pessoais" },
  description:
    "Veja para onde vai cada real, controle cartões, contas e metas, e acompanhe sua evolução mês a mês. Teste grátis por 7 dias, sem cartão.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "OrganizeFácil: pare de perder dinheiro sem perceber",
    description: "Organize suas finanças pessoais em minutos. Teste grátis por 7 dias, sem cartão.",
    type: "website",
    locale: "pt_BR",
    siteName: "OrganizeFácil",
  },
};

const price = formatCents(Number(process.env.NEXT_PUBLIC_PLAN_PRICE_CENTS ?? 3500));
const trialDays = Number(process.env.NEXT_PUBLIC_TRIAL_DAYS ?? 7);

const problems = [
  {
    pain: "O salário cai e some, e você não sabe para onde foi.",
    fix: "Cada gasto entra numa categoria e o painel mostra, no mesmo dia, para onde o dinheiro está indo.",
  },
  {
    pain: "A fatura do cartão chega maior do que você esperava.",
    fix: "As compras no cartão, inclusive as parceladas, já aparecem na fatura certa antes de ela fechar.",
  },
  {
    pain: "A conta vence e você só lembra depois.",
    fix: "A agenda junta contas a pagar, a receber e faturas, com aviso do que vence nos próximos dias.",
  },
];

const features = [
  { icon: Wallet, title: "Lançamentos e contas", text: "Receitas, despesas e transferências entre conta corrente, poupança e carteira, com parcelas e repetições." },
  { icon: CreditCard, title: "Cartões e faturas", text: "Cada compra cai na fatura do mês certo, pelo dia de fechamento e de vencimento do seu cartão." },
  { icon: PiggyBank, title: "Orçamento por categoria", text: "Defina quanto quer gastar em mercado, lazer ou transporte e veja o planejado contra o realizado." },
  { icon: CalendarClock, title: "Agenda de contas", text: "Contas a pagar e a receber num calendário, com o que está atrasado em destaque." },
  { icon: Target, title: "Metas e dívidas", text: "Acompanhe a reserva de emergência, a viagem ou a quitação de uma dívida, com o quanto falta." },
  { icon: Repeat, title: "Assinaturas", text: "Streaming, academia, aplicativos: veja quanto as assinaturas somam por mês e por ano." },
  { icon: Upload, title: "Importar extrato", text: "Traga o extrato do banco em OFX ou CSV, sem digitar um por um e sem dar senha do banco." },
  { icon: FileSpreadsheet, title: "Relatório do mês", text: "Todo mês, uma planilha completa e um resumo em PDF para baixar e guardar." },
  { icon: TrendingUp, title: "Minha evolução", text: "Seu patrimônio e sua economia mês a mês, com conquistas pelo caminho." },
];

const steps = [
  { title: "Crie sua conta", text: `Leva um minuto e não pede cartão. Você tem ${trialDays} dias com tudo liberado.` },
  { title: "Registre ou importe", text: "Cadastre suas contas e lance os gastos do mês, ou importe o extrato do banco." },
  { title: "Acompanhe e ajuste", text: "Veja onde cortar, defina orçamentos e metas, e acompanhe a evolução mês a mês." },
];

const included = [
  "Todos os recursos, sem plano limitado",
  "Lançamentos, contas e cartões sem limite",
  "Orçamento, metas, dívidas e assinaturas",
  "Importação de extrato OFX e CSV",
  "Relatório mensal em planilha e PDF",
  "Login com verificação em duas etapas",
];

const faq = [
  {
    q: "Preciso de cartão de crédito para testar?",
    a: `Não. O teste de ${trialDays} dias não pede cartão nem nenhum dado de pagamento. Você só informa o cartão se decidir assinar.`,
  },
  {
    q: "O que acontece quando o teste acaba?",
    a: "Nada é apagado. Se você não assinar, a conta fica em modo leitura: você continua vendo tudo o que registrou, mas não cria nem edita até assinar.",
  },
  {
    q: "Posso cancelar quando quiser?",
    a: "Sim, direto na página Assinatura, sem multa e sem precisar falar com ninguém. Você continua usando até o fim do período que já pagou.",
  },
  {
    q: "Como é feito o pagamento?",
    a: `A assinatura custa ${price} por mês, cobrada no cartão de crédito pelo Mercado Pago. Os dados do cartão ficam com o Mercado Pago; o OrganizeFácil não guarda número de cartão.`,
  },
  {
    q: "O OrganizeFácil acessa minha conta do banco?",
    a: "Não. O app nunca pede senha de banco. Você registra os gastos ou importa o arquivo de extrato (OFX ou CSV) que baixa no site ou app do seu banco.",
  },
  {
    q: "Meus dados estão seguros?",
    a: "Cada conta só enxerga os próprios dados, com regras de acesso no banco de dados, conexão criptografada e login com verificação em duas etapas opcional. Você pode baixar seus relatórios quando quiser.",
  },
  {
    q: "Funciona no celular?",
    a: "Sim. O OrganizeFácil funciona no navegador do celular, do tablet e do computador, sem instalar nada.",
  },
];

const SectionHeading = ({ id, eyebrow, title, text }: { id: string; eyebrow: string; title: string; text?: string }) => (
  <div className="mx-auto max-w-2xl space-y-3 text-center">
    <p className="text-sm font-semibold uppercase tracking-wider text-primary">{eyebrow}</p>
    <h2 id={id} className="text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">{title}</h2>
    {text && <p className="text-lg text-muted-foreground text-balance">{text}</p>}
  </div>
);

const TrialButton = ({ className }: { className?: string }) => (
  <Button asChild size="lg" className={className}>
    <Link href="/teste">
      Testar grátis por {trialDays} dias <ArrowRight aria-hidden />
    </Link>
  </Button>
);

// Só aparece quando há depoimentos aprovados; nunca mostramos depoimentos de exemplo.
const TestimonialsPreview = async () => {
  // Se o banco não responder, a landing continua no ar, só sem esta seção.
  const testimonials = await getPublicTestimonials(3).catch(() => []);
  if (testimonials.length === 0) return null;
  return (
    <section aria-labelledby="depoimentos" className="border-t bg-surface">
      <div className="mx-auto max-w-6xl space-y-10 px-5 py-20">
        <SectionHeading id="depoimentos" eyebrow="Depoimentos" title="Quem usa, conta" />
        <ul className="grid gap-5 md:grid-cols-3">
          {testimonials.map((t) => (
            <li key={t.id}>
              <TestimonialCard testimonial={t} />
            </li>
          ))}
        </ul>
        <p className="text-center">
          <Link href="/depoimentos" className="font-semibold text-primary hover:underline">
            Ver todos os depoimentos
          </Link>
        </p>
      </div>
    </section>
  );
};

export default function HomePage() {
  return (
    <>
      {/* Topo */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 -z-10 h-[36rem] bg-gradient-to-b from-primary-soft to-background" aria-hidden />
        <div className="mx-auto grid max-w-6xl items-center gap-12 px-5 pb-20 pt-14 sm:pt-20 lg:grid-cols-[1.1fr_1fr] lg:gap-16">
          <div className="space-y-6 text-center lg:text-left">
            <span className="inline-flex rounded-full border border-primary/20 bg-card px-3 py-1 text-sm font-semibold text-primary-soft-foreground">
              {trialDays} dias grátis, sem cartão
            </span>
            <h1 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-balance sm:text-6xl">
              Pare de perder dinheiro sem perceber
            </h1>
            <p className="mx-auto max-w-xl text-lg text-muted-foreground text-balance lg:mx-0">
              O OrganizeFácil mostra para onde vai cada real, organiza cartões, contas e metas, e acompanha sua evolução mês a mês. Simples para quem nunca conseguiu manter uma planilha.
            </p>
            <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
              <TrialButton />
              <Button asChild size="lg" variant="outline">
                <Link href="#recursos">Ver o que dá para fazer</Link>
              </Button>
            </div>
            <ul className="flex flex-wrap justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground lg:justify-start">
              {["Sem cartão para testar", "Cancele quando quiser", "Não pede senha do banco"].map((item) => (
                <li key={item} className="flex items-center gap-1.5">
                  <Check className="size-4 text-primary" aria-hidden /> {item}
                </li>
              ))}
            </ul>
          </div>
          <div className="mx-auto w-full max-w-md lg:max-w-none">
            <AppPreview />
          </div>
        </div>
      </section>

      {/* Problema e solução */}
      <section aria-labelledby="problema" className="border-t">
        <div className="mx-auto max-w-6xl space-y-12 px-5 py-20">
          <SectionHeading
            id="problema"
            eyebrow="Por que organizar"
            title="O dinheiro não some. Ele só vai para onde você não está olhando."
          />
          <ul className="grid gap-5 md:grid-cols-3">
            {problems.map((p) => (
              <li key={p.pain} className="flex flex-col rounded-2xl border bg-card p-6 shadow-sm">
                <p className="text-lg font-bold leading-snug">{p.pain}</p>
                <p className="mt-4 flex gap-2 border-t pt-4 text-muted-foreground">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden />
                  <span>{p.fix}</span>
                </p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Recursos */}
      <section id="recursos" aria-labelledby="recursos-titulo" className="scroll-mt-20 border-t bg-surface">
        <div className="mx-auto max-w-6xl space-y-12 px-5 py-20">
          <SectionHeading
            id="recursos-titulo"
            eyebrow="Recursos"
            title="Tudo o que você precisa num lugar só"
            text="Sem planilha, sem fórmula e sem papel. Do gasto do cafezinho ao patrimônio do ano."
          />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {features.map(({ icon: Icon, title, text }) => (
              <li key={title} className="rounded-2xl border bg-card p-6">
                <span className="grid size-11 place-items-center rounded-xl bg-primary-soft text-primary">
                  <Icon className="size-5" aria-hidden />
                </span>
                <h3 className="mt-4 font-bold">{title}</h3>
                <p className="mt-1.5 text-sm text-muted-foreground">{text}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Como funciona */}
      <section aria-labelledby="como-funciona" className="border-t">
        <div className="mx-auto max-w-6xl space-y-12 px-5 py-20">
          <SectionHeading id="como-funciona" eyebrow="Como funciona" title="Comece hoje em 3 passos" />
          <ol className="grid gap-5 md:grid-cols-3">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-2xl border bg-card p-6">
                <span className="grid size-10 place-items-center rounded-full bg-secondary text-base font-extrabold text-secondary-foreground" aria-hidden>
                  {i + 1}
                </span>
                <h3 className="mt-4 text-lg font-bold">
                  <span className="sr-only">Passo {i + 1}: </span>
                  {s.title}
                </h3>
                <p className="mt-1.5 text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Preço */}
      <section id="preco" aria-labelledby="preco-titulo" className="scroll-mt-20 border-t bg-surface">
        <div className="mx-auto max-w-6xl space-y-12 px-5 py-20">
          <SectionHeading
            id="preco-titulo"
            eyebrow="Preço"
            title="Um plano, tudo incluído"
            text="Sem versão limitada e sem surpresa na cobrança."
          />
          <div className="mx-auto max-w-md rounded-3xl border-2 border-primary bg-card p-8 shadow-lg">
            <p className="font-semibold text-primary">OrganizeFácil</p>
            <p className="mt-2 flex items-baseline gap-1">
              <span className="text-5xl font-extrabold tracking-tight tabular">{price}</span>
              <span className="text-muted-foreground">/mês</span>
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              Os primeiros {trialDays} dias são grátis e sem cartão. Depois, cobrança mensal no cartão de crédito.
            </p>
            <ul className="mt-6 space-y-3">
              {included.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <TrialButton className="mt-8 w-full" />
            <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-muted-foreground">
              <Lock className="size-3.5" aria-hidden /> Pagamento processado pelo Mercado Pago
            </p>
          </div>
        </div>
      </section>

      <Suspense fallback={null}>
        <TestimonialsPreview />
      </Suspense>

      {/* Perguntas */}
      <section id="perguntas" aria-labelledby="perguntas-titulo" className="scroll-mt-20 border-t">
        <div className="mx-auto max-w-3xl space-y-10 px-5 py-20">
          <SectionHeading id="perguntas-titulo" eyebrow="Perguntas frequentes" title="Ficou alguma dúvida?" />
          <Faq items={faq} />
        </div>
      </section>

      {/* Chamada final */}
      <section aria-labelledby="final" className="px-5 pb-20">
        <div className="mx-auto flex max-w-6xl flex-col items-center gap-6 rounded-3xl bg-secondary px-6 py-14 text-center text-secondary-foreground sm:px-12">
          <span className="grid size-12 place-items-center rounded-2xl bg-white/10" aria-hidden>
            <BarChart3 className="size-6" />
          </span>
          <h2 id="final" className="max-w-2xl text-3xl font-extrabold tracking-tight text-balance sm:text-4xl">
            Daqui a um mês, você vai saber exatamente para onde foi seu dinheiro
          </h2>
          <p className="max-w-xl opacity-85">Comece agora. São {trialDays} dias grátis, sem cartão e sem compromisso.</p>
          <TrialButton />
          <p className="flex items-center gap-1.5 text-sm opacity-80">
            <ShieldCheck className="size-4" aria-hidden /> Seus dados são só seus
          </p>
        </div>
      </section>
    </>
  );
}
