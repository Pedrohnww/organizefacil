import { NextResponse, type NextRequest } from "next/server";
import { verifyWebhookSignature } from "@/lib/billing";
import { syncAuthorizedPayment, syncPreapproval } from "@/lib/billing-sync";
import { createAdminClient } from "@/lib/supabase/admin";

const handlers: Record<string, (id: string) => Promise<string>> = {
  subscription_preapproval: syncPreapproval,
  subscription_authorized_payment: syncAuthorizedPayment,
};

/** Avisos do Mercado Pago sobre a assinatura e as cobranças mensais. */
export const POST = async (request: NextRequest) => {
  const secret = process.env.MERCADOPAGO_WEBHOOK_SECRET;
  if (!secret || !process.env.MERCADOPAGO_ACCESS_TOKEN || !process.env.SUPABASE_SECRET_KEY) {
    return NextResponse.json({ error: "pagamentos não configurados" }, { status: 503 });
  }

  const body = (await request.json().catch(() => ({}))) as { type?: string; topic?: string; data?: { id?: string | number } };
  const params = request.nextUrl.searchParams;
  const topic = params.get("type") ?? params.get("topic") ?? body.type ?? body.topic ?? "";
  const resourceId = params.get("data.id") ?? params.get("id") ?? (body.data?.id != null ? String(body.data.id) : "");

  const valid = verifyWebhookSignature({
    signature: request.headers.get("x-signature"),
    requestId: request.headers.get("x-request-id"),
    dataId: resourceId,
    secret,
  });
  if (!valid) return NextResponse.json({ error: "assinatura inválida" }, { status: 401 });

  const handler = handlers[topic];
  if (!handler || !resourceId) return NextResponse.json({ ok: true, ignored: topic });

  const admin = createAdminClient();
  const eventKey = `${topic}:${resourceId}:${request.headers.get("x-request-id") ?? Date.now()}`;
  const { data: existing } = await admin.from("webhook_events").select("id, processed_at").eq("event_key", eventKey).maybeSingle();
  if (existing?.processed_at) return NextResponse.json({ ok: true, duplicate: true });
  let eventId = existing?.id as string | undefined;
  if (!eventId) {
    const { data: created, error: insertError } = await admin
      .from("webhook_events")
      .insert({ event_key: eventKey, topic, resource_id: resourceId, payload: body })
      .select("id")
      .single();
    // Outro envio igual chegou ao mesmo tempo: ele processa.
    if (insertError?.code === "23505") return NextResponse.json({ ok: true, duplicate: true });
    if (insertError || !created) return NextResponse.json({ error: "falha ao registrar" }, { status: 500 });
    eventId = created.id as string;
  }

  try {
    const result = await handler(resourceId);
    await admin.from("webhook_events").update({ processed_at: new Date().toISOString(), error: null }).eq("id", eventId);
    return NextResponse.json({ ok: true, result });
  } catch (error) {
    const message = error instanceof Error ? error.message.slice(0, 500) : "erro";
    await admin.from("webhook_events").update({ error: message }).eq("id", eventId);
    // 500 faz o Mercado Pago tentar de novo mais tarde.
    return NextResponse.json({ error: "falha ao processar" }, { status: 500 });
  }
};
