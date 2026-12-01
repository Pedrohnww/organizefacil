import type { FieldErrors } from "@/lib/validation/auth";

export type ActionState = {
  error?: string;
  success?: string;
  fieldErrors?: FieldErrors;
};

/** Mensagem amigável para erros do banco (RLS, restrições, modo leitura). */
export const friendlyDbError = (error: { code?: string; message?: string } | null): string => {
  if (!error) return "";
  if (error.code === "42501") return "Sua conta está em modo leitura. Assine para voltar a editar.";
  if (error.code === "23503") return "Esse item está em uso por outros registros e não pode ser apagado.";
  if (error.code === "23505") return "Já existe um item com esse nome.";
  if (error.code === "23514" && error.message && !error.message.includes("violates")) return error.message;
  return "Não foi possível salvar agora. Tente de novo em instantes.";
};
