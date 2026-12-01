import { cn } from "@/lib/utils";

type MarkProps = { className?: string; title?: string };

/** Símbolo: um "O" que se abre num gráfico ascendente. Usa as cores do tema. */
export const LogoMark = ({ className, title = "OrganizeFácil" }: MarkProps) => (
  <svg viewBox="0 0 64 64" role="img" aria-label={title} className={cn("size-8 shrink-0", className)}>
    <path
      d="M53.25 26.31A22 22 0 1 1 37.69 10.75"
      fill="none"
      className="stroke-brand"
      strokeWidth={7}
      strokeLinecap="round"
    />
    <g fill="none" className="stroke-brand-ink" strokeWidth={5.5} strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 41 L28 31 L35 37 L50 20" />
      <path d="M42 18.5 H51.5 V28" />
    </g>
  </svg>
);

type LogoProps = { className?: string; markClassName?: string };

/** Versão completa: símbolo + nome. */
export const Logo = ({ className, markClassName }: LogoProps) => (
  <span className={cn("inline-flex items-center gap-2", className)}>
    <LogoMark className={markClassName} title="" />
    <span className="text-xl font-extrabold tracking-tight text-brand-ink">
      Organize<span className="text-brand">Fácil</span>
    </span>
    <span className="sr-only">OrganizeFácil</span>
  </span>
);
