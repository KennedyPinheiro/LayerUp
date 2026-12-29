import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedPath = requestUrl.searchParams.get("next") ?? "/";
  const nextPath = requestedPath.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/";
  const acceptedVersion = requestUrl.searchParams.get("aceite");
  const providerError = requestUrl.searchParams.get("error");

  if (providerError) {
    console.error("[auth/callback] Google/Supabase recusou o login OAuth", {
      error: providerError,
      description: requestUrl.searchParams.get("error_description"),
    });
    const errorUrl = new URL("/", requestUrl.origin);
    errorUrl.searchParams.set("login", "erro");
    return NextResponse.redirect(errorUrl);
  }

  if (!code) {
    console.error("[auth/callback] Callback recebido sem código OAuth", {
      parameters: [...requestUrl.searchParams.keys()],
    });
    const errorUrl = new URL("/", requestUrl.origin);
    errorUrl.searchParams.set("login", "erro");
    return NextResponse.redirect(errorUrl);
  }

  {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      console.error("[auth/callback] Falha ao trocar código OAuth por sessão", {
        code: exchangeError.code,
        message: exchangeError.message,
        status: exchangeError.status,
      });
      const errorUrl = new URL("/", requestUrl.origin);
      errorUrl.searchParams.set("login", "erro");
      return NextResponse.redirect(errorUrl);
    }
    if (acceptedVersion === "2026-12-29:2026-12-29") {
      const { error } = await supabase.rpc("layerup_registrar_aceite_legal", {
        p_versao_termos: "2026-12-29",
        p_versao_privacidade: "2026-12-29",
        p_origem: "oauth_google",
      });
      if (error) {
        await supabase.auth.signOut();
        return NextResponse.redirect(new URL("/?consentimento=erro", requestUrl.origin));
      }
    }
  }

  return NextResponse.redirect(new URL(nextPath, requestUrl.origin));
}
