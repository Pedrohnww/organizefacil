/** Meses inteiros entre hoje e o prazo, contando o mês atual (mínimo 1). */
export const monthsUntil = (todayISO: string, deadlineISO: string) => {
  const [ty, tm] = todayISO.split("-").map(Number);
  const [dy, dm] = deadlineISO.split("-").map(Number);
  return Math.max(1, (dy - ty) * 12 + (dm - tm) + 1);
};

/** Situação da meta: percentual, quanto falta e quanto guardar por mês até o prazo. */
export const goalPlan = (goal: { target_cents: number; saved_cents: number; deadline: string | null }, today: string) => {
  const remaining = Math.max(0, goal.target_cents - goal.saved_cents);
  const percent = goal.target_cents > 0 ? Math.floor((Math.max(0, goal.saved_cents) * 100) / goal.target_cents) : 0;
  const done = remaining === 0;
  const late = Boolean(goal.deadline && goal.deadline < today && !done);
  const months = goal.deadline && !late ? monthsUntil(today, goal.deadline) : null;
  const perMonth = months && !done ? Math.ceil(remaining / months) : null;
  return { remaining, percent, done, late, months, perMonth };
};
