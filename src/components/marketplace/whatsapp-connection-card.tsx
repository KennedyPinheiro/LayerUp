"use client";

import { useCallback, useEffect, useState } from "react";
import WhatsApp from "@mui/icons-material/WhatsApp";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Chip from "@mui/material/Chip";
import CircularProgress from "@mui/material/CircularProgress";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";

type ConnectionStatus = "not_connected" | "connecting" | "waiting_qr" | "connected" | "logged_out" | "unavailable";
type ConnectionResponse = { status?: ConnectionStatus; qr?: string | null; phone?: string | null; error?: string };

export default function WhatsappConnectionCard() {
  const [status, setStatus] = useState<ConnectionStatus>("not_connected");
  const [qr, setQr] = useState<string | null>(null);
  const [phone, setPhone] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [working, setWorking] = useState(false);

  const refresh = useCallback(async () => {
    try {
      const response = await fetch("/api/whatsapp", { cache: "no-store" });
      const result = await response.json() as ConnectionResponse;
      if (!response.ok) {
        setStatus("unavailable");
        setQr(null);
        setError(result.error ?? "Não foi possível consultar o WhatsApp.");
        return;
      }
      setStatus(result.status ?? "not_connected");
      setQr(result.qr ?? null);
      setPhone(result.phone ?? null);
      setError("");
    } catch {
      setStatus("unavailable");
      setQr(null);
      setError("Não foi possível consultar o serviço do WhatsApp.");
    }
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);
  useEffect(() => {
    if (status !== "connecting" && status !== "waiting_qr") return;
    const timer = window.setInterval(() => void refresh(), 1800);
    return () => window.clearInterval(timer);
  }, [refresh, status]);

  const connect = async () => {
    setWorking(true);
    setError("");
    try {
      const response = await fetch("/api/whatsapp", { method: "POST" });
      const result = await response.json() as ConnectionResponse;
      if (!response.ok) throw new Error(result.error ?? "Não foi possível iniciar a conexão.");
      setStatus(result.status ?? "connecting");
      setQr(result.qr ?? null);
      setPhone(result.phone ?? null);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível iniciar a conexão.");
      setStatus("unavailable");
    } finally {
      setWorking(false);
    }
  };

  const disconnect = async () => {
    setWorking(true);
    try {
      const response = await fetch("/api/whatsapp", { method: "DELETE" });
      const result = await response.json() as ConnectionResponse;
      if (!response.ok) throw new Error(result.error ?? "Não foi possível desvincular o WhatsApp.");
      setStatus("not_connected");
      setQr(null);
      setPhone(null);
      setError("");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Não foi possível desvincular o WhatsApp.");
    } finally {
      setWorking(false);
    }
  };

  const connected = status === "connected";
  const statusLabel = connected ? "Conectado" : status === "waiting_qr" ? "Aguardando leitura do QR" : status === "connecting" ? "Iniciando conexão" : status === "logged_out" ? "Sessão encerrada" : status === "unavailable" ? "Serviço indisponível" : "Não conectado";

  return (
    <Paper variant="outlined" sx={{ p: { xs: 2, sm: 2.5 }, borderRadius: { xs: 3, sm: 3.5 }, display: "grid", gridTemplateColumns: { xs: "1fr", sm: "minmax(0, 1fr) auto" }, alignItems: "center", gap: 2, overflow: "hidden" }}>
      <Stack direction="row" spacing={1.4} sx={{ alignItems: "flex-start", minWidth: 0 }}>
        <Box sx={{ width: 42, height: 42, borderRadius: 2.5, display: "grid", placeItems: "center", flexShrink: 0, color: "success.main", bgcolor: "success.main", "& svg": { color: "common.white" } }}><WhatsApp /></Box>
        <Box sx={{ minWidth: 0 }}>
          <Stack direction="row" spacing={1} sx={{ alignItems: "center", flexWrap: "wrap" }}>
            <Typography variant="h6" sx={{ fontWeight: 800 }}>WhatsApp da conta</Typography>
            <Chip size="small" color={connected ? "success" : status === "unavailable" ? "warning" : "default"} label={statusLabel} />
          </Stack>
          <Typography variant="body2" color="text.secondary" sx={{ mt: .4 }}>
            {connected ? `Este WhatsApp está vinculado${phone ? ` · +${phone}` : ""}. As notificações serão associadas à sua conta.` : "Vincule seu número lendo o QR pelo WhatsApp no celular."}
          </Typography>
          {error && <Alert severity="warning" sx={{ mt: 1.5, borderRadius: 2.5 }}>{error}</Alert>}
          {status === "waiting_qr" && qr && <Box sx={{ mt: 2, p: 1.2, width: "fit-content", maxWidth: "100%", border: 1, borderColor: "divider", borderRadius: 3, bgcolor: "#fff" }}><Box component="img" src={qr} alt="QR para vincular o WhatsApp desta conta" sx={{ display: "block", width: { xs: 220, sm: 250 }, maxWidth: "100%", height: "auto" }} /><Typography variant="caption" color="text.secondary" sx={{ display: "block", textAlign: "center", mt: .5 }}>WhatsApp → Aparelhos conectados → Conectar aparelho</Typography></Box>}
          {status === "connecting" && <Stack direction="row" spacing={1} sx={{ alignItems: "center", mt: 1.5 }}><CircularProgress size={18} /><Typography variant="body2" color="text.secondary">Preparando o QR de conexão…</Typography></Stack>}
        </Box>
      </Stack>
      <Button onClick={() => connected ? void disconnect() : void connect()} disabled={working || status === "connecting" || status === "waiting_qr"} variant={connected ? "outlined" : "contained"} color={connected ? "inherit" : "success"} sx={{ borderRadius: 2.5, minHeight: 44, whiteSpace: "nowrap", justifySelf: { sm: "end" } }}>
        {working ? "Aguarde…" : connected ? "Desvincular" : "Gerar QR"}
      </Button>
    </Paper>
  );
}
