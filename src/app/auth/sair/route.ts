import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

/** Sair. scope=others encerra as sessões nos outros dispositivos e mantém esta. */
export const POST = async (request: NextRequest) => {
  const form = await request.formData();
  const scope = form.get("scope") === "others" ? "others" : "local";
  const supabase = await createClient();
  await supabase.auth.signOut({ scope });

  const target = scope === "others" ? "/app/configuracoes/seguranca?aviso=sessoes-encerradas" : "/login";
  return NextResponse.redirect(new URL(target, request.url), { status: 303 });
};
