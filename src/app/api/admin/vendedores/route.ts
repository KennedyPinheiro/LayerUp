import { NextResponse, type NextRequest } from "next/server";
import type { User } from "@supabase/supabase-js";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

async function verificarAdmin() {
  const sessionClient = await createSessionClient();
  const { data, error } = await sessionClient.auth.getClaims();
  const claims = data?.claims as (Record<string, unknown> & { app_metadata?: Record<string, unknown> }) | undefined;
  if (error || claims?.app_metadata?.tipo_perfil !== "admin" || typeof claims.sub !== "string") return null;
  return claims.sub;
}

async function listarUsuarios() {
  const admin = createSupabaseAdminClient();
  const users: User[] = [];
  for (let page = 1; ; page += 1) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 1000 });
    if (error) throw error;
    users.push(...data.users);
    if (data.users.length < 1000) break;
  }
  return { admin, users };
}

function normalizarEmail(email: string) {
  return email.trim().toLocaleLowerCase("en-US");
}

function usuarioTemEmail(user: User, email: string) {
  const procurado = normalizarEmail(email);
  return [user.email, ...(user.identities ?? []).map((identity) => identity.identity_data?.email)]
    .some((candidato) => typeof candidato === "string" && normalizarEmail(candidato) === procurado);
}

function encontrarUsuario(users: User[], email: string) {
  const procurado = normalizarEmail(email);
  return users.find((user) => typeof user.email === "string" && normalizarEmail(user.email) === procurado)
    ?? users.find((user) => usuarioTemEmail(user, email));
}

function jsonPrivado(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function GET() {
  if (!await verificarAdmin()) return jsonPrivado({ error: "Acesso restrito ao Admin LayerUp." }, 403);
  try {
    const { users } = await listarUsuarios();
    const vendedores = users
      .filter((user) => user.app_metadata?.tipo_perfil === "vendedor")
      .map((user) => ({
        email: user.email ?? "",
        nome: String(user.user_metadata?.nome ?? user.user_metadata?.full_name ?? user.user_metadata?.name ?? "Vendedor"),
        criadoEm: user.created_at,
      }))
      .sort((a, b) => a.email.localeCompare(b.email, "pt-BR"));
    return jsonPrivado({ vendedores });
  } catch {
    return jsonPrivado({ error: "Não foi possível carregar os vendedores." }, 500);
  }
}

export async function POST(request: NextRequest) {
  if (!await verificarAdmin()) return jsonPrivado({ error: "Acesso restrito ao Admin LayerUp." }, 403);
  try {
    const body = await request.json() as { email?: unknown };
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return jsonPrivado({ error: "Informe um e-mail válido." }, 400);
    }
    const { admin, users } = await listarUsuarios();
    const target = encontrarUsuario(users, email);
    if (!target) return jsonPrivado({ error: "Não encontramos uma conta elegível para esse e-mail." }, 404);
    if (target.app_metadata?.tipo_perfil === "admin") {
      return jsonPrivado({ error: "Uma conta Admin não pode ser cadastrada como vendedor." }, 409);
    }

    const { error } = await admin.auth.admin.updateUserById(target.id, {
      app_metadata: { ...target.app_metadata, tipo_perfil: "vendedor" },
    });
    if (error) throw error;
    return jsonPrivado({ ok: true, email: target.email ?? email, mensagem: "Acesso de vendedor concedido. A pessoa deve sair e entrar novamente para atualizar a sessão." });
  } catch {
    return jsonPrivado({ error: "Não foi possível conceder o acesso de vendedor." }, 500);
  }
}

export async function DELETE(request: NextRequest) {
  if (!await verificarAdmin()) return jsonPrivado({ error: "Acesso restrito ao Admin LayerUp." }, 403);
  try {
    const body = await request.json() as { email?: unknown };
    const email = typeof body.email === "string" ? body.email.trim() : "";
    if (!email) return jsonPrivado({ error: "Informe o e-mail do vendedor." }, 400);
    const { admin, users } = await listarUsuarios();
    const target = encontrarUsuario(users, email);
    if (!target || target.app_metadata?.tipo_perfil !== "vendedor") {
      return jsonPrivado({ error: "Não encontramos esse vendedor." }, 404);
    }
    const { error } = await admin.auth.admin.updateUserById(target.id, {
      app_metadata: { ...target.app_metadata, tipo_perfil: "comprador" },
    });
    if (error) throw error;
    return jsonPrivado({ ok: true, mensagem: "Acesso de vendedor removido. Os produtos continuam na loja e podem ser gerenciados por outro vendedor autorizado. A pessoa deve entrar novamente para atualizar a sessão." });
  } catch {
    return jsonPrivado({ error: "Não foi possível remover o acesso de vendedor." }, 500);
  }
}
