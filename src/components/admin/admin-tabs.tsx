import Link from "next/link";
import { cn } from "@/lib/utils";

const tabs = [
  { href: "/app/admin", label: "Visão geral" },
  { href: "/app/admin/usuarios", label: "Usuários" },
  { href: "/app/admin/depoimentos", label: "Depoimentos" },
] as const;

/** Abas do painel do admin. */
export const AdminTabs = ({ current }: { current: (typeof tabs)[number]["href"] }) => (
  <nav aria-label="Painel admin" className="-mx-1 flex gap-1 overflow-x-auto border-b pb-px">
    {tabs.map((tab) => (
      <Link
        key={tab.href}
        href={tab.href}
        aria-current={tab.href === current ? "page" : undefined}
        className={cn(
          "whitespace-nowrap rounded-t-lg border-b-2 px-3 py-2 text-sm font-semibold transition-colors",
          tab.href === current ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
        )}
      >
        {tab.label}
      </Link>
    ))}
  </nav>
);
