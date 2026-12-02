import "server-only";

/**
 * Cliente mínimo da API do Instagram (login do Instagram, graph.instagram.com).
 * Permissões usadas: instagram_business_basic, instagram_business_content_publish
 * e instagram_business_manage_comments.
 */

const VERSAO = process.env.INSTAGRAM_API_VERSION ?? "v24.0";
const BASE = `https://graph.instagram.com/${VERSAO}`;

type Resposta = Record<string, unknown> & { id?: string; error?: { message?: string; code?: number } };

const chamar = async (metodo: "GET" | "POST", caminho: string, token: string, parametros: Record<string, string> = {}) => {
  const url = new URL(`${BASE}/${caminho}`);
  const corpo = new URLSearchParams({ ...parametros, access_token: token });
  let resposta: Response;
  if (metodo === "GET") {
    corpo.forEach((valor, chave) => url.searchParams.set(chave, valor));
    resposta = await fetch(url, { cache: "no-store" });
  } else {
    resposta = await fetch(url, { method: "POST", body: corpo, cache: "no-store" });
  }
  const dados = (await resposta.json().catch(() => ({}))) as Resposta;
  if (!resposta.ok || dados.error) {
    // A mensagem do Instagram nunca inclui o token, então pode ir para o log.
    throw new Error(`Instagram ${caminho}: ${dados.error?.message ?? resposta.status}`);
  }
  return dados;
};

const esperar = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** O Instagram baixa a imagem em segundo plano; só dá para publicar quando o status é FINISHED. */
const aguardarProcessamento = async (containerId: string, token: string) => {
  for (let tentativa = 0; tentativa < 20; tentativa++) {
    const { status_code: status } = await chamar("GET", containerId, token, { fields: "status_code" });
    if (status === "FINISHED") return;
    if (status === "ERROR" || status === "EXPIRED") throw new Error(`Instagram recusou a mídia (${String(status)})`);
    await esperar(3000);
  }
  throw new Error("Instagram demorou demais para processar a mídia");
};

const publicarContainer = async (usuarioId: string, containerId: string, token: string) => {
  await aguardarProcessamento(containerId, token);
  const { id } = await chamar("POST", `${usuarioId}/media_publish`, token, { creation_id: containerId });
  if (!id) throw new Error("Instagram não devolveu o id da publicação");
  return id;
};

export const buscarUsuario = async (token: string) => {
  const dados = await chamar("GET", "me", token, { fields: "user_id,username" });
  const id = String(dados.user_id ?? dados.id ?? "");
  if (!id) throw new Error("Instagram não devolveu o id da conta");
  return { id, username: String(dados.username ?? "") };
};

export const publicarCarrossel = async (usuarioId: string, token: string, imagens: string[], legenda: string) => {
  const filhos: string[] = [];
  for (const imagem of imagens) {
    const { id } = await chamar("POST", `${usuarioId}/media`, token, { image_url: imagem, is_carousel_item: "true" });
    if (!id) throw new Error("Instagram não criou a tela do carrossel");
    filhos.push(id);
  }
  for (const filho of filhos) await aguardarProcessamento(filho, token);
  const { id: carrossel } = await chamar("POST", `${usuarioId}/media`, token, {
    media_type: "CAROUSEL",
    children: filhos.join(","),
    caption: legenda,
  });
  if (!carrossel) throw new Error("Instagram não criou o carrossel");
  return publicarContainer(usuarioId, carrossel, token);
};

export const publicarStory = async (usuarioId: string, token: string, imagem: string) => {
  const { id } = await chamar("POST", `${usuarioId}/media`, token, { media_type: "STORIES", image_url: imagem });
  if (!id) throw new Error("Instagram não criou o story");
  return publicarContainer(usuarioId, id, token);
};

export const comentar = async (mediaId: string, token: string, mensagem: string) => {
  const { id } = await chamar("POST", `${mediaId}/comments`, token, { message: mensagem });
  return id ?? null;
};

/** Troca o token de longa duração por um novo, válido por mais 60 dias. */
export const renovarToken = async (token: string) => {
  const url = new URL("https://graph.instagram.com/refresh_access_token");
  url.searchParams.set("grant_type", "ig_refresh_token");
  url.searchParams.set("access_token", token);
  const resposta = await fetch(url, { cache: "no-store" });
  const dados = (await resposta.json().catch(() => ({}))) as { access_token?: string; error?: { message?: string } };
  if (!resposta.ok || !dados.access_token) throw new Error(`Instagram não renovou o token: ${dados.error?.message ?? resposta.status}`);
  return dados.access_token;
};
