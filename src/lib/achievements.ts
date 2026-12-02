import { addDays } from "@/lib/dates";
import type { HistoryMonth } from "@/lib/reports";

export type Achievement = {
  id: string;
  title: string;
  description: string;
  earned: boolean;
  /** Ex.: "2 de 3 meses". */
  progress: string;
  /** 0 a 100, para a barra. */
  percent: number;
};

/** Maior sequência de itens seguidos que atendem à condição. */
export const longestStreak = <T,>(items: T[], test: (item: T) => boolean) => {
  let best = 0;
  let run = 0;
  for (const item of items) {
    run = test(item) ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
};

/** Dias seguidos com algum lançamento registrado, terminando hoje (ou ontem, se hoje ainda não teve). */
export const loggingStreak = (days: string[], today: string) => {
  const set = new Set(days);
  let cursor = set.has(today) ? today : addDays(today, -1);
  let streak = 0;
  while (set.has(cursor)) {
    streak += 1;
    cursor = addDays(cursor, -1);
  }
  return streak;
};

const step = (id: string, title: string, description: string, value: number, target: number, unit: [string, string]): Achievement => ({
  id,
  title,
  description,
  earned: value >= target,
  progress: `${Math.min(value, target)} de ${target} ${target === 1 ? unit[0] : unit[1]}`,
  percent: Math.min(100, Math.floor((value * 100) / target)),
});

/**
 * Conquistas calculadas a partir do histórico. Só os meses já fechados contam
 * para as sequências de meses, porque o mês atual ainda pode mudar.
 */
export const buildAchievements = (input: {
  history: HistoryMonth[];
  currentMonth: string;
  goals: { saved: number; target: number }[];
  debts: { balance: number; current: number }[];
  loggingDays: string[];
  today: string;
}): Achievement[] => {
  const closed = input.history.filter((m) => m.month < input.currentMonth && m.income + m.expense > 0);
  const positive = longestStreak(closed, (m) => m.income > m.expense);
  const onBudget = longestStreak(closed, (m) => m.budgets > 0 && m.budgetsOver === 0);
  const growth = longestStreak(
    closed.map((m, i) => (i === 0 ? false : m.netWorth > closed[i - 1].netWorth)),
    Boolean,
  );
  const goalsDone = input.goals.filter((g) => g.target > 0 && g.saved >= g.target).length;
  const debtsPaid = input.debts.filter((d) => d.balance > 0 && d.current === 0).length;
  const streak = loggingStreak(input.loggingDays, input.today);
  const months: [string, string] = ["mês", "meses"];

  return [
    step("primeiro-azul", "Primeiro mês no azul", "Feche um mês gastando menos do que ganhou.", Math.min(positive, 1), 1, months),
    step("tres-azul", "3 meses seguidos no azul", "Três meses fechados seguidos com sobra.", positive, 3, months),
    step("orcamento-3", "3 meses seguidos dentro do orçamento", "Três meses fechados sem estourar nenhum orçamento.", onBudget, 3, months),
    step("patrimonio-3", "Patrimônio subindo", "O saldo das contas cresceu três meses seguidos.", growth, 3, months),
    step("registro-7", "7 dias registrando", "Lance algo todos os dias por uma semana.", streak, 7, ["dia", "dias"]),
    step("meta", "Primeira meta concluída", "Junte todo o valor de uma meta.", goalsDone, 1, ["meta", "metas"]),
    step("divida", "Dívida quitada", "Pague uma dívida até o fim.", debtsPaid, 1, ["dívida", "dívidas"]),
  ];
};
