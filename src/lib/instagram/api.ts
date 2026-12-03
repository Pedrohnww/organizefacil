import "server-only";

/**
 * Cliente mínimo da API do Instagram. Aceita os dois tipos de token da Meta:
 * - "IG..." (login do Instagram): graph.instagram.com, permissões instagram_business_*.
 * - "EAA..." (login do Facebook, conta ligada a uma Página): graph.facebook.com,
 *   permissões instagram_basic, instagram_content_publish, instagram_manage_comments,
 *   pages_show_list e pages_read_engagement.
 */

const VERSAO = process.env.INSTAGRAM_API_VERSION ?? "v24.0";

export const ehTokenDoFacebook = (token: string) => token.startsWith("EAA");

const base = (token: string) =>
  ehTokenDoFacebook(token) ? `https://graph.facebook.com/${VERSAO}` : `https://graph.instagram.com/${VERSAO}`;

type Resposta = Record<string, unknown> & { id?: string; error?: { message?: string; code?: number } };

const chamar = async (metodo: "GET" | "POST", caminho: string, token: string, parametros: Record<string, string> = {}) => {
  const url = new URL(`${base(token)}/${caminho}`);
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
  if (ehTokenDoFacebook(token)) {
    // Token do Facebook: a conta do Instagram vem da Página a que ela está ligada.
    const { data } = await chamar("GET", "me/accounts", token, { fields: "instagram_business_account{id,username}" });
    const paginas = (data ?? []) as { instagram_business_account?: { id?: string; username?: string } }[];
    const conta = paginas.find((pagina) => pagina.instagram_business_account?.id)?.instagram_business_account;
    if (!conta?.id) throw new Error("Nenhuma Página do Facebook com conta do Instagram ligada a este token");
    return { id: conta.id, username: conta.username ?? "" };
  }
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
  let url: URL;
  if (ehTokenDoFacebook(token)) {
    const appId = process.env.META_APP_ID;
    const appSecret = process.env.META_APP_SECRET;
    if (!appId || !appSecret) throw new Error("Para renovar token do Facebook, falta META_APP_ID e META_APP_SECRET");
    url = new URL(`https://graph.facebook.com/${VERSAO}/oauth/access_token`);
    url.searchParams.set("grant_type", "fb_exchange_token");
    url.searchParams.set("client_id", appId);
    url.searchParams.set("client_secret", appSecret);
    url.searchParams.set("fb_exchange_token", token);
  } else {
    url = new URL("https://graph.instagram.com/refresh_access_token");
    url.searchParams.set("grant_type", "ig_refresh_token");
    url.searchParams.set("access_token", token);
  }
  const resposta = await fetch(url, { cache: "no-store" });
  const dados = (await resposta.json().catch(() => ({}))) as { access_token?: string; error?: { message?: string } };
  if (!resposta.ok || !dados.access_token) throw new Error(`Meta não renovou o token: ${dados.error?.message ?? resposta.status}`);
  return dados.access_token;
};
