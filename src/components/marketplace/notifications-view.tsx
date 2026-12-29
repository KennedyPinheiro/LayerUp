"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import NotificationsNoneRounded from "@mui/icons-material/NotificationsNoneRounded";
import MarkEmailReadOutlined from "@mui/icons-material/MarkEmailReadOutlined";
import ArrowForwardRounded from "@mui/icons-material/ArrowForwardRounded";
import CloseRounded from "@mui/icons-material/CloseRounded";
import Alert from "@mui/material/Alert";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import Typography from "@mui/material/Typography";
import AuthDialog from "./auth-dialog";
import MarketplaceHeader from "./marketplace-header";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";

type Notification = { id: number; tipo: string; titulo: string; mensagem: string; link: string; criada_em: string; lida_em: string | null };

export default function NotificationsView() {
  const router = useRouter();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [userId, setUserId] = useState<string | null>(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const { showToast } = useToast();
  const fechar = () => {
    if (window.history.length > 1) router.back();
    else router.push("/");
  };

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) {
      setLoading(false);
      return;
    }
    let active = true;
    void supabase.auth.getUser().then(async ({ data }) => {
      if (!active) return;
      if (!data.user) {
        setAuthOpen(true);
        setLoading(false);
        return;
      }
      setUserId(data.user.id);
      const { data: rows, error } = await supabase.from("notificacoes").select("id,tipo,titulo,mensagem,link,criada_em,lida_em").eq("usuario_id", data.user.id).order("criada_em", { ascending: false }).limit(100);
      if (!active) return;
      if (error) showToast("error", `Não foi possível carregar as notificações: ${error.message}`);
      setNotifications((rows ?? []) as Notification[]);
      setLoading(false);
    });
    return () => { active = false; };
  }, [showToast]);

  const marcarComoLida = async (notification: Notification) => {
    if (notification.lida_em) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notificacoes").update({ lida_em: readAt }).eq("id", notification.id).eq("usuario_id", userId);
    if (error) {
      showToast("error", `Não foi possível atualizar a notificação: ${error.message}`);
      return;
    }
    setNotifications((current) => current.map((item) => item.id === notification.id ? { ...item, lida_em: readAt } : item));
  };

  const marcarTodasComoLidas = async () => {
    if (!userId) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const readAt = new Date().toISOString();
    const { error } = await supabase.from("notificacoes").update({ lida_em: readAt }).eq("usuario_id", userId).is("lida_em", null);
    if (error) {
      showToast("error", `Não foi possível atualizar as notificações: ${error.message}`);
      return;
    }
    setNotifications((current) => current.map((item) => ({ ...item, lida_em: item.lida_em ?? readAt })));
  };

  return <Box sx={{ minHeight: "100vh", bgcolor: "background.default", color: "text.primary" }}>
    <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
    <Dialog open onClose={fechar} fullWidth maxWidth={false} scroll="paper" aria-labelledby="notifications-dialog-title" slotProps={{ paper: { sx: { width: { xs: "calc(100% - 16px)", sm: "calc(100% - 48px)" }, maxWidth: 1320, height: { xs: "calc(100dvh - 16px)", sm: "min(88dvh, 900px)" }, maxHeight: "none", m: { xs: 1, sm: 3 }, borderRadius: { xs: 2.5, sm: 3 }, overflow: "hidden", bgcolor: "background.default" } } }}>
      <DialogTitle id="notifications-dialog-title" sx={{ px: { xs: 1.7, sm: 3 }, py: { xs: 1.5, sm: 2 }, borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
        <Stack direction="row" sx={{ alignItems: "center", justifyContent: "space-between", gap: 1.5 }}>
          <Box sx={{ minWidth: 0 }}><Typography variant="h5" sx={{ fontWeight: 850 }}>Notificações</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .25 }}>Atualizações dos seus pedidos e da sua conta.</Typography></Box>
          <Stack direction="row" sx={{ alignItems: "center", gap: { xs: .2, sm: .8 }, flexShrink: 0 }}>
            {notifications.some((item) => !item.lida_em) && <Button size="small" startIcon={<MarkEmailReadOutlined />} onClick={() => void marcarTodasComoLidas()} sx={{ display: { xs: "none", sm: "inline-flex" }, whiteSpace: "nowrap" }}>Marcar todas como lidas</Button>}
            <IconButton aria-label="Fechar notificações" onClick={fechar}><CloseRounded /></IconButton>
          </Stack>
        </Stack>
        {notifications.some((item) => !item.lida_em) && <Button size="small" startIcon={<MarkEmailReadOutlined />} onClick={() => void marcarTodasComoLidas()} sx={{ display: { xs: "inline-flex", sm: "none" }, mt: 1, px: 0 }}>Marcar todas como lidas</Button>}
      </DialogTitle>
      <DialogContent sx={{ px: { xs: 1.3, sm: 3 }, py: { xs: 1.5, sm: 2.5 }, overflowY: "auto" }}>
      {loading ? <Alert severity="info">Carregando suas notificações…</Alert> : !userId ? <Alert severity="info">Entre na sua conta para ver as notificações.</Alert> : notifications.length ? <Stack spacing={1.2}>
        {notifications.map((notification) => <Paper key={notification.id} variant="outlined" sx={{ p: { xs: 1.5, sm: 2 }, borderRadius: 2.5, borderColor: notification.lida_em ? "divider" : "primary.light", bgcolor: notification.lida_em ? "background.paper" : "action.hover" }}>
          <Stack direction="row" sx={{ gap: 1.2, alignItems: "flex-start" }}>
            <NotificationsNoneRounded color={notification.lida_em ? "disabled" : "primary"} sx={{ mt: .2 }} />
            <Box sx={{ minWidth: 0, flex: 1 }}>
              <Typography variant="subtitle1" sx={{ fontWeight: 800 }}>{notification.titulo}</Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: .4, overflowWrap: "anywhere" }}>{notification.mensagem}</Typography>
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: .7 }}>{new Date(notification.criada_em).toLocaleString("pt-BR")}{notification.lida_em ? " · Lida" : " · Não lida"}</Typography>
              <Button component={Link} href={notification.link || "/minhas-compras"} onClick={() => void marcarComoLida(notification)} size="small" endIcon={<ArrowForwardRounded />} sx={{ mt: .7, px: 0 }}>Ver detalhes</Button>
            </Box>
          </Stack>
        </Paper>)}
      </Stack> : <Paper variant="outlined" sx={{ py: 6, px: 2, textAlign: "center", borderStyle: "dashed", borderRadius: 2.75 }}><NotificationsNoneRounded sx={{ color: "primary.main", fontSize: 42, mb: 1 }} /><Typography variant="h6" sx={{ fontWeight: 800 }}>Você está em dia</Typography><Typography variant="body2" color="text.secondary" sx={{ mt: .5 }}>Quando houver atualizações, elas aparecerão aqui.</Typography></Paper>}
      </DialogContent>
    </Dialog>
    <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} description="Entre para acessar sua central de notificações." />
  </Box>;
}
