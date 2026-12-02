import { BadgeCheck, Star } from "lucide-react";
import type { PublicTestimonial } from "@/lib/data/testimonials";
import { monthLabel } from "@/lib/dates";
import { cn } from "@/lib/utils";

export const Stars = ({ value, className }: { value: number; className?: string }) => (
  <span className={cn("inline-flex gap-0.5 text-amber-600 dark:text-amber-400", className)} role="img" aria-label={`Nota ${value} de 5`}>
    {[1, 2, 3, 4, 5].map((n) => (
      <Star key={n} className={cn("size-4", n <= value ? "fill-current" : "fill-none opacity-40")} aria-hidden />
    ))}
  </span>
);

export const TestimonialCard = ({ testimonial: t }: { testimonial: PublicTestimonial }) => (
  <figure className="flex h-full flex-col gap-4 rounded-2xl border bg-card p-6 shadow-sm">
    <Stars value={t.rating} />
    <blockquote className="flex-1 space-y-3 text-[15px] leading-relaxed">
      <p className="whitespace-pre-line">“{t.body}”</p>
      {t.life_change && (
        <p className="rounded-xl bg-primary-soft px-3.5 py-2.5 text-sm text-primary-soft-foreground">
          <span className="font-semibold">O que mudou: </span>
          {t.life_change}
        </p>
      )}
    </blockquote>
    <figcaption className="flex items-center gap-3 border-t pt-4">
      <span className="grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-sm font-bold text-secondary-foreground" aria-hidden>
        {t.display_name.trim()[0]?.toUpperCase()}
      </span>
      <span className="min-w-0">
        <span className="block truncate font-semibold">
          {t.display_name}
          {t.city && <span className="font-normal text-muted-foreground">, {t.city}</span>}
        </span>
        <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
          {t.verified && (
            <span className="inline-flex items-center gap-1 font-medium text-primary">
              <BadgeCheck className="size-3.5" aria-hidden /> Usuário verificado
            </span>
          )}
          {t.started_month && <span>Usa desde {monthLabel(t.started_month.slice(0, 7))}</span>}
        </span>
      </span>
    </figcaption>
  </figure>
);
