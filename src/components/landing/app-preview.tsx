import { ArrowDownRight, ArrowUpRight, CalendarClock, Target } from "lucide-react";
import { formatCents } from "@/lib/format";

// Prévia ilustrativa do painel, feita em HTML (não é print nem dado de cliente).
const categories = [
  { name: "Moradia", value: 140000, color: "#2563eb" },
  { name: "Mercado", value: 86000, color: "#059669" },
  { name: "Transporte", value: 42000, color: "#d97706" },
  { name: "Lazer", value: 31000, color: "#7c3aed" },
];
const max = Math.max(...categories.map((c) => c.value));

export const AppPreview = () => (
  <figure className="relative">
    <div className="absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-primary/25 via-primary/5 to-secondary/20 blur-2xl" aria-hidden />
    <div className="overflow-hidden rounded-3xl border bg-card shadow-xl" aria-hidden>
      <div className="flex items-center gap-1.5 border-b bg-surface px-4 py-3">
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="size-2.5 rounded-full bg-border" />
        <span className="ml-3 text-xs font-medium text-muted-foreground">Painel · dezembro</span>
      </div>
      <div className="space-y-4 p-5">
        <div className="grid grid-cols-2 gap-3">
          <div className="rounded-2xl bg-primary-soft p-3.5">
            <p className="flex items-center gap-1 text-xs text-primary-soft-foreground"><ArrowUpRight className="size-3.5" /> Receitas</p>
            <p className="mt-1 text-lg font-bold tabular text-income">{formatCents(520000)}</p>
          </div>
          <div className="rounded-2xl bg-destructive-soft p-3.5">
            <p className="flex items-center gap-1 text-xs text-expense"><ArrowDownRight className="size-3.5" /> Despesas</p>
            <p className="mt-1 text-lg font-bold tabular text-expense">{formatCents(381000)}</p>
          </div>
        </div>
        <div className="rounded-2xl border p-4">
          <p className="text-sm font-semibold">Para onde foi o dinheiro</p>
          <ul className="mt-3 space-y-2.5">
            {categories.map((c) => (
              <li key={c.name} className="grid grid-cols-[5.5rem_1fr_auto] items-center gap-2 text-xs">
                <span className="truncate text-muted-foreground">{c.name}</span>
                <span className="h-2 rounded-full bg-muted">
                  <span className="block h-2 rounded-full" style={{ width: `${(c.value / max) * 100}%`, background: c.color }} />
                </span>
                <span className="font-semibold tabular">{formatCents(c.value)}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div className="rounded-2xl border p-3.5">
            <p className="flex items-center gap-1.5 font-semibold"><Target className="size-3.5 text-primary" /> Reserva de emergência</p>
            <span className="mt-2.5 block h-2 rounded-full bg-muted"><span className="block h-2 w-[62%] rounded-full bg-primary" /></span>
            <p className="mt-1.5 text-muted-foreground">62% da meta</p>
          </div>
          <div className="rounded-2xl border p-3.5">
            <p className="flex items-center gap-1.5 font-semibold"><CalendarClock className="size-3.5 text-warning" /> Vence em 3 dias</p>
            <p className="mt-2 text-muted-foreground">Fatura do cartão</p>
            <p className="font-semibold tabular">{formatCents(124590)}</p>
          </div>
        </div>
      </div>
    </div>
    <figcaption className="mt-3 text-center text-xs text-muted-foreground">
      Exemplo ilustrativo do painel. Os valores são fictícios.
    </figcaption>
  </figure>
);
