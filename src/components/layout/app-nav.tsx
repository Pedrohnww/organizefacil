"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { appNav } from "@/lib/navigation";
import { cn } from "@/lib/utils";

export const AppNav = ({ onNavigate }: { onNavigate?: () => void }) => (
  <AppNavList pathname={usePathname()} onNavigate={onNavigate} />
);

/** Lista do menu; sem pathname (durante o carregamento) nenhum item fica ativo. */
export const AppNavList = ({ pathname, onNavigate }: { pathname: string; onNavigate?: () => void }) => {
  return (
    <nav aria-label="Menu do app" className="space-y-0.5">
      {appNav.map(({ href, label, icon: Icon, ready }) => {
        const active = href === "/app" ? pathname === "/app" : pathname.startsWith(href);
        if (!ready) {
          return (
            <span
              key={href}
              className="flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-muted-foreground/70"
              aria-disabled
            >
              <Icon className="size-[18px]" aria-hidden />
              {label}
              <span className="ml-auto rounded-md bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide">
                Em breve
              </span>
            </span>
          );
        }
        return (
          <Link
            key={href}
            href={href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
              active ? "bg-primary-soft text-primary-soft-foreground" : "text-foreground hover:bg-muted",
            )}
          >
            <Icon className="size-[18px]" aria-hidden />
            {label}
          </Link>
        );
      })}
    </nav>
  );
};
