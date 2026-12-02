import {
  BarChart3,
  CalendarClock,
  CreditCard,
  Landmark,
  LayoutDashboard,
  PiggyBank,
  Receipt,
  Repeat,
  Target,
  TrendingUp,
  Wallet,
  type LucideIcon,
} from "lucide-react";

export type NavItem = { href: string; label: string; icon: LucideIcon; ready: boolean };

/** `ready: false` aparece como "em breve" até a etapa correspondente. */
export const appNav: NavItem[] = [
  { href: "/app", label: "Painel", icon: LayoutDashboard, ready: true },
  { href: "/app/lancamentos", label: "Lançamentos", icon: Receipt, ready: true },
  { href: "/app/contas", label: "Contas", icon: Wallet, ready: true },
  { href: "/app/cartoes", label: "Cartões", icon: CreditCard, ready: true },
  { href: "/app/orcamento", label: "Orçamento", icon: PiggyBank, ready: true },
  { href: "/app/agenda", label: "Contas a pagar", icon: CalendarClock, ready: true },
  { href: "/app/metas", label: "Metas", icon: Target, ready: true },
  { href: "/app/dividas", label: "Dívidas", icon: Landmark, ready: true },
  { href: "/app/assinaturas-servicos", label: "Assinaturas", icon: Repeat, ready: true },
  { href: "/app/relatorios", label: "Relatórios", icon: BarChart3, ready: false },
  { href: "/app/evolucao", label: "Minha evolução", icon: TrendingUp, ready: false },
];
