import { createServer } from "node:http";
import { timingSafeEqual } from "node:crypto";
import { access, chmod, mkdir, rm } from "node:fs/promises";
import { existsSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import makeWASocket, { DisconnectReason, useMultiFileAuthState } from "@whiskeysockets/baileys";
import pino from "pino";
import QRCode from "qrcode";

for (const filename of [".env.local", ".env"]) {
  if (!existsSync(filename)) continue;
  for (const rawLine of readFileSync(filename, "utf8").split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const match = line.match(/^(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)$/);
    if (!match || process.env[match[1]]) continue;
    let value = match[2].trim();
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) value = value.slice(1, -1);
    process.env[match[1]] = value;
  }
}

const host = process.env.WHATSAPP_SERVICE_HOST ?? "127.0.0.1";
const port = Number(process.env.WHATSAPP_SERVICE_PORT ?? 4010);
const token = process.env.WHATSAPP_SERVICE_TOKEN;
const sessionRoot = resolve(process.env.WHATSAPP_SESSION_DIR ?? ".whatsapp-sessions");
const sessions = new Map();

if (!token || token.length < 32) {
  throw new Error("Defina WHATSAPP_SERVICE_TOKEN com um valor aleatório de pelo menos 32 caracteres.");
}
process.umask(0o077);
await mkdir(sessionRoot, { recursive: true, mode: 0o700 });
await chmod(sessionRoot, 0o700);

function authorized(request) {
  const supplied = request.headers.authorization?.replace(/^Bearer\s+/i, "") ?? "";
  const expectedBytes = Buffer.from(token);
  const suppliedBytes = Buffer.from(supplied);
  return expectedBytes.length === suppliedBytes.length && timingSafeEqual(expectedBytes, suppliedBytes);
}

function json(response, status, body) {
  response.writeHead(status, { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" });
  response.end(JSON.stringify(body));
}

function publicState(session) {
  return { status: session.status, qr: session.qr, phone: session.phone };
}

async function startSession(userId) {
  const previous = sessions.get(userId);
  if (previous?.socket || previous?.starting) return previous;

  const session = previous ?? { id: userId, status: "connecting", qr: null, phone: null, socket: null, starting: null };
  session.status = "connecting";
  session.qr = null;
  sessions.set(userId, session);
  session.starting = (async () => {
    const authFolder = join(sessionRoot, userId);
    await mkdir(authFolder, { recursive: true, mode: 0o700 });
    const { state, saveCreds } = await useMultiFileAuthState(authFolder);
    const socket = makeWASocket({ auth: state, logger: pino({ level: "silent" }), browser: ["LayerUp", "Chrome", "1.0.0"] });
    session.socket = socket;
    socket.ev.on("creds.update", saveCreds);
    socket.ev.on("connection.update", async ({ connection, qr, lastDisconnect }) => {
      if (qr) {
        try {
          session.qr = await QRCode.toDataURL(qr, { width: 300, margin: 2 });
          session.status = "waiting_qr";
        } catch {
          session.status = "connecting";
        }
      }
      if (connection === "open") {
        session.status = "connected";
        session.qr = null;
        session.phone = socket.user?.id?.split(":")[0] ?? null;
      }
      if (connection === "close") {
        session.socket = null;
        session.qr = null;
        const reason = lastDisconnect?.error?.output?.statusCode;
        if (reason === DisconnectReason.loggedOut) {
          session.status = "logged_out";
          session.phone = null;
          await rm(authFolder, { recursive: true, force: true });
          return;
        }
        session.status = "connecting";
        setTimeout(() => {
          if (sessions.get(userId) === session && !session.socket) void startSession(userId);
        }, reason === DisconnectReason.restartRequired ? 250 : 2000).unref();
      }
    });
  })().finally(() => { session.starting = null; });
  await session.starting;
  return session;
}

const server = createServer(async (request, response) => {
  if (!authorized(request)) return json(response, 401, { error: "Não autorizado." });
  const url = new URL(request.url ?? "/", `http://${host}:${port}`);
  const match = url.pathname.match(/^\/sessions\/([0-9a-f-]{36})\/(status|connect|disconnect)$/i);
  if (!match) return json(response, 404, { error: "Rota do serviço não encontrada." });
  const [, userId, action] = match;

  try {
    if (action === "connect") {
      const session = await startSession(userId);
      return json(response, 200, publicState(session));
    }
    const session = sessions.get(userId);
    if (action === "status") {
      if (session) return json(response, 200, publicState(session));
      try {
        await access(join(sessionRoot, userId));
        return json(response, 200, publicState(await startSession(userId)));
      } catch {
        return json(response, 200, { status: "not_connected", qr: null, phone: null });
      }
    }
    if (session?.socket) await session.socket.logout();
    sessions.delete(userId);
    await rm(join(sessionRoot, userId), { recursive: true, force: true });
    return json(response, 200, { status: "not_connected", qr: null, phone: null });
  } catch (error) {
    console.error("Falha no serviço WhatsApp:", error instanceof Error ? error.message : "erro desconhecido");
    return json(response, 500, { error: "Falha ao iniciar ou encerrar a sessão do WhatsApp." });
  }
});

server.listen(port, host, () => console.log(`Serviço WhatsApp LayerUp ativo em ${host}:${port}`));

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, async () => {
    for (const session of sessions.values()) session.socket?.end(new Error("Serviço encerrando"));
    server.close(() => process.exit(0));
  });
}
