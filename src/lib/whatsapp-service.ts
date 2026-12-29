import "server-only";

type WhatsappAction = "status" | "connect" | "disconnect";

export async function callWhatsappService(userId: string, action: WhatsappAction) {
  const baseUrl = process.env.WHATSAPP_SERVICE_URL?.replace(/\/$/, "");
  const token = process.env.WHATSAPP_SERVICE_TOKEN;
  if (!baseUrl || !token) {
    return { status: 503, body: { error: "O serviço WhatsApp ainda não está configurado no servidor." } };
  }

  try {
    const response = await fetch(`${baseUrl}/sessions/${encodeURIComponent(userId)}/${action}`, {
      method: action === "status" ? "GET" : "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    const body = await response.json() as Record<string, unknown>;
    return { status: response.status, body };
  } catch {
    return { status: 503, body: { error: "Não foi possível alcançar o serviço persistente do WhatsApp." } };
  }
}
