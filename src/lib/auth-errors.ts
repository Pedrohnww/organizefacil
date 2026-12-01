const messages: Record<string, string> = {
  invalid_credentials: "E-mail ou senha incorretos.",
  email_not_confirmed: "Confirme seu e-mail antes de entrar. Enviamos um link para sua caixa de entrada.",
  user_already_exists: "Já existe uma conta com esse e-mail. Tente entrar ou recuperar a senha.",
  email_exists: "Já existe uma conta com esse e-mail. Tente entrar ou recuperar a senha.",
  weak_password: "Essa senha é fraca. Use pelo menos 8 caracteres com letras e números.",
  over_email_send_rate_limit: "Muitos e-mails enviados em pouco tempo. Aguarde um minuto e tente de novo.",
  over_request_rate_limit: "Muitas tentativas. Aguarde um pouco e tente de novo.",
  same_password: "A nova senha precisa ser diferente da atual.",
  mfa_verification_failed: "Código incorreto ou expirado. Confira o app autenticador.",
  session_not_found: "Sua sessão expirou. Entre novamente.",
};

export const friendlyAuthError = (error: { code?: string; message?: string } | null): string => {
  if (!error) return "";
  if (error.code && messages[error.code]) return messages[error.code];
  return "Algo deu errado. Tente de novo em instantes.";
};
