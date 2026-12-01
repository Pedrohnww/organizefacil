import { CheckCircle2 } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/brand/logo";
import { ThemeToggle } from "@/components/theme-toggle";

const benefits = [
  "Veja para onde vai cada real, por categoria",
  "Orçamento do mês com alerta antes de estourar",
  "Relatório mensal em planilha e PDF, automático",
];

export default function AuthLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="grid min-h-dvh lg:grid-cols-[1fr_1.1fr]">
      <aside className="relative hidden overflow-hidden bg-[#0b2545] p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <Link href="/" className="w-fit rounded-xl">
          <span className="inline-flex items-center gap-2 text-xl font-extrabold tracking-tight text-white">
            <svg viewBox="0 0 64 64" className="size-8" aria-hidden>
              <path d="M53.25 26.31A22 22 0 1 1 37.69 10.75" fill="none" stroke="#34d399" strokeWidth={7} strokeLinecap="round" />
              <g fill="none" stroke="#ffffff" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 41 L28 31 L35 37 L50 20" />
                <path d="M42 18.5 H51.5 V28" />
              </g>
            </svg>
            <span>
              Organize<span className="text-emerald-300">Fácil</span>
            </span>
          </span>
        </Link>
        <div className="max-w-md space-y-6">
          <h2 className="text-4xl font-extrabold leading-tight tracking-tight">
            Pare de perder dinheiro sem perceber.
          </h2>
          <p className="text-lg text-slate-300">E veja sua evolução mês a mês.</p>
          <ul className="space-y-3">
            {benefits.map((benefit) => (
              <li key={benefit} className="flex items-start gap-3 text-slate-200">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-300" aria-hidden />
                {benefit}
              </li>
            ))}
          </ul>
        </div>
        <p className="text-sm text-slate-400">Seus dados protegidos, sem anúncios e sem venda de informações.</p>
        <div className="pointer-events-none absolute -right-24 -bottom-24 size-96 rounded-full border-[40px] border-emerald-400/10" aria-hidden />
      </aside>

      <div className="flex flex-col">
        <header className="flex items-center justify-between px-5 py-4 sm:px-8">
          <Link href="/" className="rounded-xl lg:invisible">
            <Logo />
          </Link>
          <ThemeToggle />
        </header>
        <main className="flex flex-1 items-start justify-center px-5 pb-12 pt-4 sm:items-center sm:px-8">
          <div className="w-full max-w-md">{children}</div>
        </main>
      </div>
    </div>
  );
}
