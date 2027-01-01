import "server-only";

type WhatsappAction = "status" | "connect" | "disconnect";
type WhatsappStatus = "not_connected" | "connecting" | "waiting_qr" | "connected" | "logged_out";

const unavailable = { status: 503, body: { error: "Não foi possível consultar o serviço do WhatsApp." } };

export async function callWhatsappService(userId: string, action: WhatsappAction) {
  const baseUrl = process.env.WHATSAPP_SERVICE_URL?.replace(/\/$/, "");
  const token = process.env.WHATSAPP_SERVICE_TOKEN;
  if (!baseUrl || !token) {
    return { status: 503, body: { error: "O serviço WhatsApp ainda não está configurado no servidor." } };
  }

  try {
    const serviceUrl = new URL(baseUrl);
    const hostname = serviceUrl.hostname.replace(/^\[|\]$/g, "");
    const isLoopback = ["localhost", "127.0.0.1", "::1"].includes(hostname);
    if ((serviceUrl.protocol !== "https:" && !isLoopback) || serviceUrl.username || serviceUrl.password) return unavailable;

    const response = await fetch(`${baseUrl}/sessions/${encodeURIComponent(userId)}/${action}`, {
      method: action === "status" ? "GET" : "POST",
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
      signal: AbortSignal.timeout(7000),
    });
    if (!response.ok) return unavailable;

    const payload = await response.json() as Record<string, unknown>;
    const statuses: WhatsappStatus[] = ["not_connected", "connecting", "waiting_qr", "connected", "logged_out"];
    const status = statuses.includes(payload.status as WhatsappStatus) ? payload.status as WhatsappStatus : "not_connected";
    const qr = typeof payload.qr === "string"
      && payload.qr.length <= 180_000
      && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(payload.qr)
      ? payload.qr
      : null;
    const phone = typeof payload.phone === "string" && /^\+?[0-9]{5,20}$/.test(payload.phone)
      ? payload.phone
      : null;

    return { status: 200, body: { status, qr: status === "waiting_qr" ? qr : null, phone: status === "connected" ? phone : null } };
  } catch {
    return unavailable;
  }
}
