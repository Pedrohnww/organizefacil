import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { GUEST_ONLY, PROTECTED_PREFIXES } from "@/lib/routes";
import { getAccessState } from "@/lib/subscription";

export const updateSession = async (request: NextRequest) => {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => request.cookies.getAll(),
        setAll: (cookiesToSet) => {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  // Valida o JWT e renova a sessão. Não coloque código entre a criação do cliente e esta chamada.
  const { data } = await supabase.auth.getClaims();
  const isLoggedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const url = request.nextUrl.clone();
    const [pathOnly, query] = path.split("?");
    url.pathname = pathOnly;
    url.search = query ? `?${query}` : "";
    const redirect = NextResponse.redirect(url);
    response.cookies.getAll().forEach((cookie) => redirect.cookies.set(cookie));
    return redirect;
  };

  const isProtected = PROTECTED_PREFIXES.some((p) => pathname === p || pathname.startsWith(`${p}/`));
  if (isProtected && !isLoggedIn) {
    return redirectTo(`/login?next=${encodeURIComponent(pathname + search)}`);
  }

  // Quem ativou 2FA precisa concluir o código antes de entrar no app.
  if (isProtected && data?.claims?.aal === "aal1") {
    const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
    if (aal?.nextLevel === "aal2") {
      return redirectTo(`/login/2fa?next=${encodeURIComponent(pathname + search)}`);
    }
  }

  // Modo leitura: escrita (Server Actions são POST) no app só com teste ou assinatura válidos.
  // O banco repete essa regra com can_write() nas políticas de RLS.
  const isWrite = !["GET", "HEAD", "OPTIONS"].includes(request.method);
  if (isWrite && isLoggedIn && (pathname === "/app" || pathname.startsWith("/app/"))) {
    const { data: subscription } = await supabase
      .from("subscriptions")
      .select("status, trial_ends_at, current_period_end")
      .maybeSingle();
    const access = getAccessState(
      subscription
        ? {
            status: subscription.status,
            trialEndsAt: subscription.trial_ends_at,
            currentPeriodEnd: subscription.current_period_end,
          }
        : null,
    );
    // O admin modera depoimentos mesmo sem assinatura própria.
    const isAdminArea = pathname.startsWith("/app/admin/");
    const isAdmin =
      !access.canWrite && isAdminArea && (await supabase.rpc("is_admin")).data === true;
    if (!access.canWrite && !isAdmin) {
      return NextResponse.json(
        { error: "Sua conta está em modo leitura. Assine para voltar a editar seus dados." },
        { status: 403 },
      );
    }
  }

  if (GUEST_ONLY.includes(pathname) && isLoggedIn) {
    return redirectTo("/app");
  }

  return response;
};
