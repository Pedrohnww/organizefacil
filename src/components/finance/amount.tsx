import { formatCents } from "@/lib/format";
import type { TransactionKind } from "@/lib/transactions";
import { cn } from "@/lib/utils";

/** Valor com sinal e cor: verde para receita, vermelho para despesa, neutro para transferência. */
export const Amount = ({ cents, kind, className }: { cents: number; kind: TransactionKind; className?: string }) => {
  const sign = kind === "receita" ? "+ " : kind === "despesa" ? "− " : "";
  return (
    <span
      className={cn(
        "whitespace-nowrap font-semibold tabular",
        kind === "receita" && "text-income",
        kind === "despesa" && "text-expense",
        className,
      )}
    >
      {sign}
      {formatCents(cents)}
    </span>
  );
};
