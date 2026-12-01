/** Rotas que exigem login. */
export const PROTECTED_PREFIXES = ["/app", "/admin"];

/** Rotas só para quem não está logado; quem já entrou vai direto para o app. */
export const GUEST_ONLY = ["/login", "/cadastro", "/teste"];

/** Garante que o redirecionamento depois do login fique dentro do site. */
export const safeNextPath = (next: string | null | undefined, fallback = "/app"): string => {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) {
    return fallback;
  }
  return next;
};
