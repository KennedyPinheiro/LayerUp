import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

function redirectSemCache(url: URL) {
  return NextResponse.redirect(url, { headers: { "Cache-Control": "no-store", "Referrer-Policy": "no-referrer" } });
}

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedPath = requestUrl.searchParams.get("next") ?? "/";
  let nextUrl = new URL("/", requestUrl.origin);
  if (requestedPath.startsWith("/")) {
    try {
      const candidateNextUrl = new URL(requestedPath, requestUrl.origin);
      if (candidateNextUrl.origin === requestUrl.origin) nextUrl = candidateNextUrl;
    } catch {
      // Entradas de retorno inválidas sempre voltam para a origem da aplicação.
    }
  }
  const acceptedVersion = requestUrl.searchParams.get("aceite");
  const providerError = requestUrl.searchParams.get("error");

  if (providerError) {
    const errorUrl = new URL("/", requestUrl.origin);
    errorUrl.searchParams.set("login", "erro");
    return redirectSemCache(errorUrl);
  }

  if (!code) {
    const errorUrl = new URL("/", requestUrl.origin);
    errorUrl.searchParams.set("login", "erro");
    return redirectSemCache(errorUrl);
  }

  {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) {
      const errorUrl = new URL("/", requestUrl.origin);
      errorUrl.searchParams.set("login", "erro");
      return redirectSemCache(errorUrl);
    }
    if (acceptedVersion === "2027-01-01:2027-01-01") {
      const { error } = await supabase.rpc("layerup_registrar_aceite_legal", {
        p_versao_termos: "2027-01-01",
        p_versao_privacidade: "2027-01-01",
        p_origem: "oauth_google",
      });
      if (error) {
        await supabase.auth.signOut();
        return redirectSemCache(new URL("/?consentimento=erro", requestUrl.origin));
      }
    }
  }

  return redirectSemCache(nextUrl);
}
