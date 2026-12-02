import { ChevronDown } from "lucide-react";
import type { ReactNode } from "react";

export const Faq = ({ items }: { items: { q: string; a: ReactNode }[] }) => (
  <div className="divide-y rounded-2xl border bg-card">
    {items.map((item) => (
      <details key={item.q} className="group px-5 [&_summary::-webkit-details-marker]:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-lg py-4 font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
          {item.q}
          <ChevronDown className="size-5 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" aria-hidden />
        </summary>
        <div className="pb-5 text-muted-foreground">{item.a}</div>
      </details>
    ))}
  </div>
);
