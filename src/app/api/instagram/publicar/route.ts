import { NextResponse, type NextRequest } from "next/server";
import { buscarUsuario, ehTokenDoFacebook } from "@/lib/instagram/api";
import { publicacaoLigada, publicarDoDia } from "@/lib/instagram/publicar";
import { publicSiteUrl } from "@/lib/public-site-url";
import { createAdminClient } from "@/lib/supabase/admin";

// Criar o carrossel, esperar o Instagram processar e publicar leva cerca de um minuto.
export const maxDuration = 300;

/** Rotina diária (Vercel Cron, 12h de Brasília): publica o carrossel e o story do dia. */
export const GET = async (request: NextRequest) => {
  const segredo = process.env.CRON_SECRET;
  // A Vercel manda o segredo no cabeçalho; para disparar à mão, dá para passar ?segredo=.
  const enviado = request.headers.get("authorization") ?? `Bearer ${request.nextUrl.searchParams.get("segredo") ?? ""}`;
  if (!segredo || enviado !== `Bearer ${segredo}`) {
    return NextResponse.json({ error: "não autorizado" }, { status: 401 });
  }
  // ?verificar=1 só confere se o token funciona e qual conta ele acessa. Não publica nada.
  if (request.nextUrl.searchParams.get("verificar") === "1") {
    const token = process.env.INSTAGRAM_ACCESS_TOKEN;
    if (!token) return NextResponse.json({ ok: false, error: "falta INSTAGRAM_ACCESS_TOKEN" }, { status: 503 });
    try {
      const { username } = await buscarUsuario(token);
      return NextResponse.json({ ok: true, conta: username, tipoDeToken: ehTokenDoFacebook(token) ? "facebook" : "instagram", publicacao: publicacaoLigada() ? "ligada" : "desligada" });
    } catch (erro) {
      return NextResponse.json(
        { ok: false, tipoDeToken: ehTokenDoFacebook(token) ? "facebook" : "instagram", error: erro instanceof Error ? erro.message : "erro" },
        { status: 502 },
      );
    }
  }
  if (!publicacaoLigada()) return NextResponse.json({ ok: true, publicacao: "desligada" });
  if (!process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ error: "banco não configurado" }, { status: 503 });

  try {
    const resultados = await publicarDoDia(createAdminClient(), publicSiteUrl());
    const falhou = resultados.some((r) => r.situacao === "erro");
    if (falhou) console.error("instagram: publicação com erro", JSON.stringify(resultados));
    return NextResponse.json({ ok: !falhou, resultados }, { status: falhou ? 502 : 200 });
  } catch (erro) {
    const mensagem = erro instanceof Error ? erro.message : "erro";
    console.error("instagram: publicação falhou", mensagem);
    return NextResponse.json({ error: mensagem }, { status: 500 });
  }
};
