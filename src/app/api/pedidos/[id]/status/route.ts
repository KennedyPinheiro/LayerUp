import { NextResponse, type NextRequest } from "next/server";
import { createClient as createSessionClient } from "@/lib/supabase/server";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

const nomesStatus: Record<string, string> = {
  aceito: "Pedido aceito",
  em_producao: "Pedido em produção",
  concluido: "Pedido concluído",
  cancelado: "Pedido cancelado",
};
const rotulosStatus: Record<string, string> = {
  aceito: "aceito",
  em_producao: "em produção",
  concluido: "concluído",
  cancelado: "cancelado",
};

const transicoes: Record<string, string[]> = {
  aguardando_confirmacao: ["aceito", "cancelado"],
  aceito: ["em_producao", "cancelado"],
  em_producao: ["concluido"],
  concluido: [],
  cancelado: [],
};

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function jsonPrivado(body: unknown, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "private, no-store" } });
}

export async function PATCH(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const supabase = await createSessionClient();
  const { data: claimsData, error: claimsError } = await supabase.auth.getClaims();
  const claims = claimsData?.claims as (Record<string, unknown> & { app_metadata?: Record<string, unknown> }) | undefined;
  if (claimsError || typeof claims?.sub !== "string" || !["admin", "vendedor"].includes(String(claims.app_metadata?.tipo_perfil))) {
    return jsonPrivado({ error: "Acesso restrito à equipe da loja." }, 403);
  }

  const body = await request.json().catch(() => null) as { status?: unknown } | null;
  const status = typeof body?.status === "string" ? body.status : "";
  if (!Object.hasOwn(nomesStatus, status)) return jsonPrivado({ error: "Estado de pedido inválido." }, 400);

  const { id } = await context.params;
  const { data: order, error: orderError } = await supabase
    .from("pedidos")
    .select("id,codigo,comprador_id,status")
    .eq("id", id)
    .maybeSingle();
  if (orderError || !order) return jsonPrivado({ error: "Pedido não encontrado ou sem acesso." }, 404);
  if (!transicoes[order.status]?.includes(status)) {
    return jsonPrivado({ error: "Esta mudança de estado não está disponível para o pedido." }, 409);
  }

  const { data: updatedOrder, error: updateError } = await supabase.from("pedidos").update({ status }).eq("id", id).eq("status", order.status).select("id").maybeSingle();
  if (updateError) return jsonPrivado({ error: "Não foi possível atualizar o pedido." }, 500);
  if (!updatedOrder) return jsonPrivado({ error: "O pedido mudou de estado em outra sessão. Atualize a lista e tente novamente." }, 409);

  try {
    const admin = createSupabaseAdminClient();
    const title = nomesStatus[status];
    const message = "O pedido " + order.codigo + " agora está " + rotulosStatus[status] + ".";
    const { error: notificationError } = await admin.from("notificacoes").insert({
      usuario_id: order.comprador_id,
      tipo: "estado_pedido",
      titulo: title,
      mensagem: message,
      link: "/minhas-compras",
    });
    if (notificationError) throw notificationError;

    let emailEnviado = false;
    let erroEmail: string | null = null;
    const apiKey = process.env.RESEND_API_KEY;
    const from = process.env.RESEND_FROM_EMAIL;
    if (apiKey && from) {
      const { data: buyerData, error: buyerError } = await admin.auth.admin.getUserById(order.comprador_id);
      if (buyerError) throw buyerError;
      if (buyerData.user.email) {
        const safeTitle = escapeHtml(title);
        const safeMessage = escapeHtml(message);
        const baseUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "https://layer-up-gamma.vercel.app";
        const emailResponse = await fetch("https://api.resend.com/emails", {
          method: "POST",
          headers: { Authorization: "Bearer " + apiKey, "Content-Type": "application/json" },
          body: JSON.stringify({
            from,
            to: [buyerData.user.email],
            subject: title + " · " + order.codigo,
            text: title + "\n\n" + message + "\n\nAcompanhe em " + baseUrl + "/minhas-compras",
            html: '<main style="font-family:Arial,sans-serif;max-width:560px;margin:auto;color:#302443"><h1 style="font-size:22px">' + safeTitle + '</h1><p>' + safeMessage + '</p><p><a href="' + escapeHtml(baseUrl) + '/minhas-compras" style="display:inline-block;background:#6d4caf;color:white;padding:12px 18px;border-radius:8px;text-decoration:none">Acompanhar pedido</a></p></main>',
          }),
        });
        if (emailResponse.ok) emailEnviado = true;
        else erroEmail = "O provedor de e-mail não confirmou o envio.";
      } else {
        erroEmail = "A conta do comprador não tem endereço de e-mail.";
      }
    }

    return jsonPrivado({ ok: true, notificacaoSalva: true, emailConfigurado: Boolean(apiKey && from), emailEnviado, erroEmail });
  } catch {
    return jsonPrivado({ ok: true, notificacaoSalva: false, emailConfigurado: Boolean(process.env.RESEND_API_KEY && process.env.RESEND_FROM_EMAIL), emailEnviado: false, erroEmail: "Não foi possível confirmar o envio das notificações." });
  }
}
