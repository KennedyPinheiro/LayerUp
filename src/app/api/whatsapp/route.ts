import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { callWhatsappService } from "@/lib/whatsapp-service";

async function authorizedUserId() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const claims = data?.claims as (Record<string, unknown> & { app_metadata?: Record<string, unknown> }) | undefined;
  if (error || typeof claims?.sub !== "string" || !["admin", "vendedor"].includes(String(claims.app_metadata?.tipo_perfil))) return null;
  return claims.sub;
}

async function respond(action: "status" | "connect" | "disconnect") {
  const userId = await authorizedUserId();
  if (!userId) return NextResponse.json({ error: "A conexão do WhatsApp está disponível apenas para Admin e vendedores." }, { status: 403, headers: { "Cache-Control": "private, no-store" } });
  const result = await callWhatsappService(userId, action);
  return NextResponse.json(result.body, { status: result.status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  return respond("status");
}

export async function POST() {
  return respond("connect");
}

export async function DELETE() {
  return respond("disconnect");
}
