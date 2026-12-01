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
  { href: "/app/lancamentos", label: "Lançamentos", icon: Receipt, ready: false },
  { href: "/app/contas", label: "Contas", icon: Wallet, ready: false },
  { href: "/app/cartoes", label: "Cartões", icon: CreditCard, ready: false },
  { href: "/app/orcamento", label: "Orçamento", icon: PiggyBank, ready: false },
  { href: "/app/agenda", label: "Contas a pagar", icon: CalendarClock, ready: false },
  { href: "/app/metas", label: "Metas", icon: Target, ready: false },
  { href: "/app/dividas", label: "Dívidas", icon: Landmark, ready: false },
  { href: "/app/assinaturas-servicos", label: "Assinaturas", icon: Repeat, ready: false },
  { href: "/app/relatorios", label: "Relatórios", icon: BarChart3, ready: false },
  { href: "/app/evolucao", label: "Minha evolução", icon: TrendingUp, ready: false },
];
