import "server-only";
import type { PreapprovalStatus } from "@/lib/billing";

const API = "https://api.mercadopago.com";

/** Só liga o botão de assinar quando checkout e webhook estão configurados. */
export const mercadoPagoEnabled = () =>
  Boolean(process.env.MERCADOPAGO_ACCESS_TOKEN && process.env.MERCADOPAGO_WEBHOOK_SECRET && process.env.SUPABASE_SECRET_KEY);

const mp = async <T>(path: string, init: RequestInit & { idempotencyKey?: string } = {}): Promise<T> => {
  const { idempotencyKey, ...rest } = init;
  const response = await fetch(`${API}${path}`, {
    ...rest,
    headers: {
      Authorization: `Bearer ${process.env.MERCADOPAGO_ACCESS_TOKEN}`,
      "Content-Type": "application/json",
      ...(idempotencyKey ? { "X-Idempotency-Key": idempotencyKey } : {}),
      ...rest.headers,
    },
    cache: "no-store",
  });
  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Mercado Pago ${response.status} em ${path}: ${body.slice(0, 300)}`);
  }
  return (await response.json()) as T;
};

export type Preapproval = {
  id: string;
  status: PreapprovalStatus;
  external_reference: string | null;
  init_point?: string;
  next_payment_date?: string | null;
  payment_method_id?: string | null;
};

export type AuthorizedPayment = {
  id: number | string;
  preapproval_id: string;
  status: string;
  transaction_amount: number;
  debit_date?: string | null;
  date_created?: string | null;
  external_reference?: string | null;
  payment?: { id: number | string; status: string; status_detail?: string } | null;
};

/** Cria a assinatura mensal e devolve o link do checkout do Mercado Pago. */
export const createPreapproval = (input: {
  userId: string;
  email: string;
  amountCents: number;
  backUrl: string;
  startDate?: string;
}) =>
  mp<Preapproval>("/preapproval", {
    method: "POST",
    idempotencyKey: `preapproval-${input.userId}-${new Date().toISOString().slice(0, 13)}`,
    body: JSON.stringify({
      reason: "OrganizeFácil: assinatura mensal",
      external_reference: input.userId,
      payer_email: input.email,
      back_url: input.backUrl,
      status: "pending",
      auto_recurring: {
        frequency: 1,
        frequency_type: "months",
        transaction_amount: input.amountCents / 100,
        currency_id: "BRL",
        ...(input.startDate ? { start_date: input.startDate } : {}),
      },
    }),
  });

export const getPreapproval = (id: string) => mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`);

export const getAuthorizedPayment = (id: string) => mp<AuthorizedPayment>(`/authorized_payments/${encodeURIComponent(id)}`);

export const cancelPreapproval = (id: string) =>
  mp<Preapproval>(`/preapproval/${encodeURIComponent(id)}`, { method: "PUT", body: JSON.stringify({ status: "cancelled" }) });

