import "server-only";
import { getAccounts, getCategories, getTags, toCategoryTree } from "@/lib/data/finance";
import { getCards } from "@/lib/data/organizers";

/** Opções dos selects do formulário de lançamento. */
export const getTransactionFormOptions = async () => {
  const [accounts, categories, tags, cards] = await Promise.all([getAccounts(), getCategories(), getTags(), getCards()]);
  const active = categories.filter((c) => !c.archived);
  return {
    accounts: accounts.filter((a) => !a.archived).map((a) => ({ id: a.id, name: a.name })),
    cards: cards.filter((c) => !c.archived).map((c) => ({ id: c.id, name: c.name })),
    categories: toCategoryTree(active).map((group) => ({
      id: group.id,
      name: group.name,
      kind: group.kind,
      children: group.children.map((c) => ({ id: c.id, name: c.name })),
    })),
    tags: tags.map((t) => t.name),
  };
};
