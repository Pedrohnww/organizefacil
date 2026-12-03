import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { todayISO } from "@/lib/dates";
import { buscarUsuario, comentar, publicarCarrossel, publicarStory, renovarToken } from "./api";
import { TELAS_DO_CARROSSEL, diaPorIndice, legendaDoDia } from "./conteudo";

type Tipo = "carrossel" | "story";
type Resultado = { tipo: Tipo; situacao: "publicado" | "já publicado" | "erro"; tema?: string; erro?: string };

const RENOVAR_A_CADA_DIAS = 7;

/** A publicação só acontece com INSTAGRAM_PUBLICACAO=ligada na Vercel. */
export const publicacaoLigada = () => process.env.INSTAGRAM_PUBLICACAO === "ligada";

/**
 * Escolhe o token que funciona: o renovado (salvo no banco) ou o da Vercel.
 * Se o Pedro trocar o token na Vercel, o salvo deixa de valer e o novo assume.
 * Renova a cada 7 dias.
 */
const obterToken = async (admin: SupabaseClient) => {
  const { data: salvo } = await admin.from("instagram_credenciais").select("access_token, renovado_em").eq("id", 1).maybeSingle();
  const daVercel = process.env.INSTAGRAM_ACCESS_TOKEN;
  const candidatos = [salvo?.access_token as string | undefined, daVercel].filter((t): t is string => Boolean(t));
  if (!candidatos.length) throw new Error("Falta o INSTAGRAM_ACCESS_TOKEN na Vercel");

  let atual: string | undefined;
  let usuario: Awaited<ReturnType<typeof buscarUsuario>> | undefined;
  let ultimoErro: unknown;
  for (const candidato of candidatos) {
    try {
      usuario = await buscarUsuario(candidato);
      atual = candidato;
      break;
    } catch (erro) {
      ultimoErro = erro;
    }
  }
  if (!atual || !usuario) throw ultimoErro instanceof Error ? ultimoErro : new Error("Token do Instagram inválido");

  const ehOSalvo = atual === salvo?.access_token;
  const idadeEmDias = ehOSalvo ? (Date.now() - new Date(salvo!.renovado_em as string).getTime()) / 86_400_000 : Infinity;
  if (idadeEmDias < RENOVAR_A_CADA_DIAS) return { token: atual, usuario };
  try {
    const novo = await renovarToken(atual);
    await admin.from("instagram_credenciais").upsert({ id: 1, access_token: novo, renovado_em: new Date().toISOString() });
    return { token: novo, usuario };
  } catch (erro) {
    // Token com menos de 24 horas não pode ser renovado; segue com o atual e tenta amanhã.
    console.warn("instagram: renovação do token falhou", erro instanceof Error ? erro.message : erro);
    return { token: atual, usuario };
  }
};

/** Marca o tipo como "publicando" hoje. Devolve false se já foi (ou está sendo) publicado. */
const reservar = async (admin: SupabaseClient, dia: string, tipo: Tipo, indice: number, tema: string) => {
  const { error } = await admin.from("instagram_publicacoes").insert({ dia, tipo, indice_conteudo: indice, tema });
  if (!error) return true;
  if (error.code !== "23505") throw new Error(`Falha ao registrar a publicação: ${error.message}`);
  // Já existe registro hoje: só tenta de novo se a tentativa anterior deu erro.
  const { data } = await admin
    .from("instagram_publicacoes")
    .update({ status: "publicando", erro: null, updated_at: new Date().toISOString() })
    .eq("dia", dia)
    .eq("tipo", tipo)
    .eq("status", "erro")
    .select("id");
  return Boolean(data?.length);
};

const concluir = (admin: SupabaseClient, dia: string, tipo: Tipo, campos: Record<string, unknown>) =>
  admin
    .from("instagram_publicacoes")
    .update({ ...campos, updated_at: new Date().toISOString() })
    .eq("dia", dia)
    .eq("tipo", tipo);

/** Qual dia do calendário de conteúdo vem agora: o número de carrosséis já publicados. */
const proximoIndice = async (admin: SupabaseClient, dia: string) => {
  const { count } = await admin
    .from("instagram_publicacoes")
    .select("id", { count: "exact", head: true })
    .eq("tipo", "carrossel")
    .eq("status", "publicado")
    .lt("dia", dia);
  return count ?? 0;
};

export const urlDaArte = (site: string, indice: number, tela: number | "story", versao: string) =>
  `${site}/api/instagram/arte?dia=${indice}&${tela === "story" ? "tipo=story" : `tela=${tela}`}&v=${versao}`;

export const publicarDoDia = async (admin: SupabaseClient, site: string, agora = new Date()): Promise<Resultado[]> => {
  const dia = todayISO(agora);
  const { token, usuario } = await obterToken(admin);
  const indice = await proximoIndice(admin, dia);
  const conteudo = diaPorIndice(indice);
  const resultados: Resultado[] = [];

  if (await reservar(admin, dia, "carrossel", indice, conteudo.tema)) {
    try {
      const imagens = Array.from({ length: TELAS_DO_CARROSSEL }, (_, tela) => urlDaArte(site, indice, tela, dia));
      const mediaId = await publicarCarrossel(usuario.id, token, imagens, legendaDoDia(conteudo));
      await concluir(admin, dia, "carrossel", { status: "publicado", media_id: mediaId });
      // O comentário é um extra: se falhar, o post continua publicado.
      try {
        const comentarioId = await comentar(mediaId, token, conteudo.comentario);
        await concluir(admin, dia, "carrossel", { comentario_id: comentarioId });
      } catch (erro) {
        await concluir(admin, dia, "carrossel", { erro: `comentário: ${erro instanceof Error ? erro.message : "erro"}`.slice(0, 500) });
      }
      resultados.push({ tipo: "carrossel", situacao: "publicado", tema: conteudo.tema });
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message.slice(0, 500) : "erro";
      await concluir(admin, dia, "carrossel", { status: "erro", erro: mensagem });
      resultados.push({ tipo: "carrossel", situacao: "erro", tema: conteudo.tema, erro: mensagem });
    }
  } else {
    resultados.push({ tipo: "carrossel", situacao: "já publicado" });
  }

  if (await reservar(admin, dia, "story", indice, conteudo.story.titulo)) {
    try {
      const mediaId = await publicarStory(usuario.id, token, urlDaArte(site, indice, "story", dia));
      await concluir(admin, dia, "story", { status: "publicado", media_id: mediaId });
      resultados.push({ tipo: "story", situacao: "publicado", tema: conteudo.story.titulo });
    } catch (erro) {
      const mensagem = erro instanceof Error ? erro.message.slice(0, 500) : "erro";
      await concluir(admin, dia, "story", { status: "erro", erro: mensagem });
      resultados.push({ tipo: "story", situacao: "erro", tema: conteudo.story.titulo, erro: mensagem });
    }
  } else {
    resultados.push({ tipo: "story", situacao: "já publicado" });
  }

  return resultados;
};
