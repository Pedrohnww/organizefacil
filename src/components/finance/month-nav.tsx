import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { monthLabel, shiftMonth } from "@/lib/dates";

/** Navegação ‹ mês › preservando os outros filtros da URL. */
export const MonthNav = ({ month, basePath, params = {} }: { month: string; basePath: string; params?: Record<string, string> }) => {
  const href = (target: string) => `${basePath}?${new URLSearchParams({ ...params, mes: target }).toString()}`;
  return (
    <div className="inline-flex items-center gap-1 rounded-xl border bg-card p-1">
      <Link
        href={href(shiftMonth(month, -1))}
        className="grid size-9 place-items-center rounded-lg hover:bg-muted"
        aria-label="Mês anterior"
      >
        <ChevronLeft className="size-4" aria-hidden />
      </Link>
      <span className="min-w-40 text-center text-sm font-semibold capitalize" aria-live="polite">
        {monthLabel(month)}
      </span>
      <Link
        href={href(shiftMonth(month, 1))}
        className="grid size-9 place-items-center rounded-lg hover:bg-muted"
        aria-label="Próximo mês"
      >
        <ChevronRight className="size-4" aria-hidden />
      </Link>
    </div>
  );
};
