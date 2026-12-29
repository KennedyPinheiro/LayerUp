import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const requestUrl = new URL(request.url);
  const code = requestUrl.searchParams.get("code");
  const requestedPath = requestUrl.searchParams.get("next") ?? "/";
  const nextPath = requestedPath.startsWith("/") && !requestedPath.startsWith("//") ? requestedPath : "/";
  const acceptedVersion = requestUrl.searchParams.get("aceite");

  if (code) {
    const supabase = await createClient();
    const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);
    if (exchangeError) return NextResponse.redirect(new URL("/?login=erro", requestUrl.origin));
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
