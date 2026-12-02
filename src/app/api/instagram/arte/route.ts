import { type NextRequest } from "next/server";
import { gerarStory, gerarTelaDoCarrossel } from "@/lib/instagram/artes";
import { DIAS, TELAS_DO_CARROSSEL, diaPorIndice } from "@/lib/instagram/conteudo";

/**
 * Arte do dia em JPEG. O Instagram baixa as imagens deste endereço na hora de publicar.
 * ?dia=N&tela=0..4 para o carrossel, ?dia=N&tipo=story para o story.
 */
export const GET = async (request: NextRequest) => {
  const params = request.nextUrl.searchParams;
  const indice = Number(params.get("dia"));
  if (!Number.isInteger(indice) || indice < 0 || indice > DIAS.length * 1000) {
    return new Response("dia inválido", { status: 400 });
  }
  const dia = diaPorIndice(indice);

  let imagem: Buffer;
  if (params.get("tipo") === "story") {
    imagem = await gerarStory(dia);
  } else {
    const tela = Number(params.get("tela"));
    if (!Number.isInteger(tela) || tela < 0 || tela >= TELAS_DO_CARROSSEL) return new Response("tela inválida", { status: 400 });
    imagem = await gerarTelaDoCarrossel(dia, tela);
  }

  return new Response(new Uint8Array(imagem), {
    headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=86400, immutable" },
  });
};
