"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import AttachFileRounded from "@mui/icons-material/AttachFileRounded";
import SendRounded from "@mui/icons-material/SendRounded";
import ArrowBackRounded from "@mui/icons-material/ArrowBackRounded";
import Alert from "@mui/material/Alert";
import Avatar from "@mui/material/Avatar";
import Box from "@mui/material/Box";
import Button from "@mui/material/Button";
import Container from "@mui/material/Container";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogTitle from "@mui/material/DialogTitle";
import IconButton from "@mui/material/IconButton";
import Paper from "@mui/material/Paper";
import Stack from "@mui/material/Stack";
import TextField from "@mui/material/TextField";
import Typography from "@mui/material/Typography";
import { getSupabaseBrowserClient } from "@/lib/supabase";
import { useToast } from "@/components/ui/toast-provider";
import AuthDialog from "./auth-dialog";
import MarketplaceHeader from "./marketplace-header";
import MarketplaceFooter from "./marketplace-footer";
import SearchResultsView from "./search-results-view";

type RequestRow = { id: string; codigo: string; comprador_id: string; nome_peca: string; descricao: string; status: string; criado_em: string };
type MessageRow = { id: number; remetente_id: string; mensagem: string; criado_em: string };
type PrivateFile = { name: string; url: string };
const allowed = new Set(["image/jpeg", "image/png", "image/webp", "application/pdf", "text/plain", "application/octet-stream", "model/stl", "application/sla", "application/vnd.ms-pki.stl", "model/3mf", "application/vnd.ms-3mfdocument", "model/obj"]);
const validExtension = /\.(jpe?g|png|webp|pdf|stl|3mf|obj|txt)$/i;

export default function CustomOrdersView({ chatsOnly = false }: { chatsOnly?: boolean }) {
  const { showToast } = useToast();
  const [userId, setUserId] = useState("");
  const [nome, setNome] = useState("");
  const [telefone, setTelefone] = useState("");
  const [requests, setRequests] = useState<RequestRow[]>([]);
  const [active, setActive] = useState<RequestRow | null>(null);
  const [messages, setMessages] = useState<MessageRow[]>([]);
  const [privateFiles, setPrivateFiles] = useState<PrivateFile[]>([]);
  const [authOpen, setAuthOpen] = useState(false);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [peca, setPeca] = useState("");
  const [descricao, setDescricao] = useState("");
  const [medidas, setMedidas] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [reply, setReply] = useState("");
  const messagesEndRef = useRef<HTMLDivElement | null>(null);

  const loadRequests = async () => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);
    const { data: profile } = await supabase.from("perfis").select("nome,telefone").eq("id", user.id).maybeSingle();
    setNome(profile?.nome || String(user.user_metadata?.nome ?? user.user_metadata?.full_name ?? user.email ?? ""));
    setTelefone(profile?.telefone || String(user.user_metadata?.telefone ?? ""));
    const { data, error } = await supabase.from("encomendas_personalizadas").select("id,codigo,comprador_id,nome_peca,descricao,status,criado_em").order("criado_em", { ascending: false });
    if (!error) setRequests((data ?? []) as RequestRow[]);
  };
  useEffect(() => { void loadRequests(); }, []);
  useEffect(() => {
    if (!chatsOnly) return;
    const supabase = getSupabaseBrowserClient();
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => { if (!data.user) setAuthOpen(true); });
  }, [chatsOnly]);

  useEffect(() => {
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !active) { setMessages([]); setPrivateFiles([]); return; }
    let alive = true;
    const refresh = async () => {
      const { data } = await supabase.from("mensagens_encomendas").select("id,remetente_id,mensagem,criado_em").eq("encomenda_id", active.id).order("criado_em", { ascending: true });
      if (alive) setMessages((data ?? []) as MessageRow[]);
    };
    void refresh();
    void supabase.storage.from("arquivos-encomendas").list(`${active.comprador_id}/${active.id}`).then(async ({ data }) => {
      if (!alive || !data?.length) { if (alive) setPrivateFiles([]); return; }
      const results = await Promise.all(data.map(async (file) => {
        const path = `${active.comprador_id}/${active.id}/${file.name}`;
        const { data: signed } = await supabase.storage.from("arquivos-encomendas").createSignedUrl(path, 300);
        return signed?.signedUrl ? { name: file.name.replace(/^\d+-/, ""), url: signed.signedUrl } : null;
      }));
      if (alive) setPrivateFiles(results.filter((file): file is PrivateFile => Boolean(file)));
    });
    const channel = supabase.channel(`encomenda-chat-${active.id}`).on("postgres_changes", { event: "*", schema: "public", table: "mensagens_encomendas", filter: `encomenda_id=eq.${active.id}` }, () => void refresh()).subscribe();
    return () => { alive = false; void supabase.removeChannel(channel); };
  }, [active]);
  useEffect(() => { messagesEndRef.current?.scrollIntoView({ behavior: "smooth", block: "end" }); }, [messages]);

  const submitRequest = async (event: FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase) { showToast("error", "Configure o Supabase para enviar sua solicitação."); return; }
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) { setAuthOpen(true); return; }
    if (files.some((file) => !allowed.has(file.type) && !validExtension.test(file.name) || file.size > 15 * 1024 * 1024)) { showToast("error", "Use imagens, PDF ou arquivos STL, 3MF e OBJ de até 15 MB cada."); return; }
    if (files.length > 5) { showToast("error", "Anexe até 5 arquivos por solicitação."); return; }
    setSending(true);
    const { data: sellerId, error: sellerError } = await supabase.rpc("layerup_vendedor_principal_id");
    if (sellerError || !sellerId) { setSending(false); showToast("error", "A operação da loja ainda não está configurada."); return; }
    const { data: request, error } = await supabase.from("encomendas_personalizadas").insert({ codigo: `ENC-${crypto.randomUUID().slice(0, 8).toUpperCase()}`, comprador_id: user.id, vendedor_id: sellerId, nome_peca: peca.trim(), descricao: descricao.trim(), medidas_cm: medidas.trim() }).select("id,codigo,comprador_id,nome_peca,descricao,status,criado_em").single();
    if (error || !request) { setSending(false); showToast("error", `Não foi possível abrir a solicitação: ${error?.message ?? "erro desconhecido"}`); return; }
    const uploadErrors: string[] = [];
    for (const [index, file] of files.entries()) {
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${user.id}/${request.id}/${index}-${safeName}`;
      const { error: uploadError } = await supabase.storage.from("arquivos-encomendas").upload(path, file, { upsert: false, contentType: file.type || "application/octet-stream" });
      if (uploadError) uploadErrors.push(file.name);
    }
    const { error: chatError } = await supabase.from("mensagens_encomendas").insert({ encomenda_id: request.id, remetente_id: user.id, mensagem: `Solicitação aberta: ${peca.trim()}. ${descricao.trim()}${medidas.trim() ? ` Medidas: ${medidas.trim()}.` : ""}` });
    setPeca(""); setDescricao(""); setMedidas(""); setFiles([]); setSending(false);
    setDialogOpen(false);
    await loadRequests();
    setActive(request as RequestRow);
    if (uploadErrors.length) showToast("warning", `Solicitação criada, mas não foi possível enviar: ${uploadErrors.join(", ")}. Avise a equipe pela conversa.`);
    else if (chatError) showToast("warning", `Solicitação criada, mas a conversa não iniciou: ${chatError.message}`);
    else showToast("success", "Solicitação enviada. A conversa privada já está aberta.");
  };

  const sendReply = async (event: FormEvent) => {
    event.preventDefault();
    const supabase = getSupabaseBrowserClient();
    if (!supabase || !active || !reply.trim() || !userId) return;
    const { error } = await supabase.from("mensagens_encomendas").insert({ encomenda_id: active.id, remetente_id: userId, mensagem: reply.trim() });
    if (error) showToast("error", `Não foi possível enviar: ${error.message}`); else setReply("");
  };

  return <Box sx={{ height: chatsOnly ? "100dvh" : undefined, minHeight: chatsOnly ? 0 : "100vh", display: "flex", flexDirection: "column", overflow: chatsOnly ? "hidden" : undefined, bgcolor: "background.default" }}>
    <MarketplaceHeader busca="" onBuscaChange={() => undefined} />
    <Container maxWidth={false} sx={{ flex: chatsOnly ? 1 : undefined, minHeight: chatsOnly ? 0 : undefined, display: chatsOnly ? "flex" : undefined, flexDirection: chatsOnly ? "column" : undefined, width: "100%", px: chatsOnly ? 0 : { xs: 1.2, sm: 3, md: 4, lg: 5, xl: 7 }, py: chatsOnly ? 0 : { xs: 2, sm: 4 } }}>
      {chatsOnly && <Box component="section" sx={{ flex: 1, minHeight: 0, overflow: "hidden", display: "grid", gridTemplateColumns: { xs: "minmax(0, 1fr)", md: "minmax(280px, 31%) minmax(0, 1fr)" } }}>
        <Box sx={{ display: { xs: active ? "none" : "flex", md: "flex" }, flexDirection: "column", minWidth: 0, borderRight: { md: 1 }, borderColor: "divider", bgcolor: "background.paper" }}>
          <Box sx={{ px: 2, py: 1.8, borderBottom: 1, borderColor: "divider", bgcolor: "action.hover" }}><Typography variant="h6" sx={{ fontWeight: 800 }}>Conversas</Typography><Typography variant="caption" color="text.secondary">Solicitações e mensagens da sua conta</Typography></Box>
          <Stack sx={{ overflowY: "auto", flex: 1 }}>
            {requests.map((item) => <Button key={item.id} onClick={() => setActive(item)} color="inherit" sx={{ minHeight: 78, px: 1.6, py: 1.1, justifyContent: "flex-start", textAlign: "left", textTransform: "none", borderRadius: 0, borderBottom: 1, borderColor: "divider", borderLeft: 3, borderLeftColor: active?.id === item.id ? "primary.main" : "transparent", bgcolor: active?.id === item.id ? "action.selected" : "transparent", "&:hover": { bgcolor: "action.hover" } }}>
              <Avatar sx={{ width: 46, height: 46, mr: 1.3, bgcolor: "primary.main", color: "primary.contrastText", fontWeight: 750 }}>{item.nome_peca.slice(0, 1).toLocaleUpperCase("pt-BR")}</Avatar>
              <Box sx={{ minWidth: 0, flex: 1 }}><Stack direction="row" sx={{ justifyContent: "space-between", gap: .8, alignItems: "center" }}><Typography variant="body2" noWrap sx={{ fontWeight: 750 }}>{item.nome_peca}</Typography><Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0 }}>{new Date(item.criado_em).toLocaleDateString("pt-BR")}</Typography></Stack><Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", mt: .35 }}>{item.codigo} · {item.status.replaceAll("_", " ")}</Typography><Typography variant="caption" color="text.secondary" noWrap sx={{ display: "block", mt: .2 }}>{item.descricao}</Typography></Box>
            </Button>)}
            {requests.length === 0 && <Box sx={{ p: 2 }}><Alert severity="info">Quando você enviar uma solicitação, sua conversa aparecerá aqui.</Alert></Box>}
          </Stack>
        </Box>
        <Box sx={{ display: { xs: active ? "flex" : "none", md: "flex" }, flexDirection: "column", minWidth: 0, minHeight: 0, bgcolor: "background.default" }}>
          {active ? <>
            <Stack direction="row" spacing={1.1} sx={{ px: { xs: 1, sm: 2 }, py: 1.1, minHeight: 68, alignItems: "center", borderBottom: 1, borderColor: "divider", bgcolor: "background.paper" }}>
              <IconButton aria-label="Voltar para conversas" onClick={() => setActive(null)} sx={{ display: { xs: "inline-flex", md: "none" } }}><ArrowBackRounded /></IconButton>
              <Box sx={{ minWidth: 0, flex: 1 }}><Typography variant="subtitle2" noWrap sx={{ fontWeight: 800 }}>Equipe LayerUp</Typography><Typography variant="caption" color="text.secondary" noWrap>{active.nome_peca} · {active.codigo} · {active.status.replaceAll("_", " ")}</Typography></Box>
            </Stack>
            {privateFiles.length > 0 && <Stack direction="row" useFlexGap sx={{ px: 1.5, py: .8, gap: .7, flexWrap: "wrap", bgcolor: "background.paper", borderBottom: 1, borderColor: "divider" }}>{privateFiles.map((file) => <Button key={file.url} component="a" href={file.url} target="_blank" rel="noreferrer" size="small" variant="outlined">{file.name}</Button>)}</Stack>}
            <Stack spacing={1} sx={(theme) => ({ position: "relative", isolation: "isolate", flex: 1, minHeight: 0, overflowY: "auto", px: { xs: 1.3, sm: 2.5, lg: 4 }, py: 2, backgroundColor: theme.palette.mode === "light" ? "#f1edf7" : "#211d27", backgroundImage: theme.palette.mode === "light" ? "radial-gradient(rgba(76,55,108,.075) .8px, transparent .8px), radial-gradient(rgba(255,255,255,.38) .7px, transparent .7px)" : "radial-gradient(rgba(214,199,242,.075) .8px, transparent .8px), radial-gradient(rgba(255,255,255,.025) .7px, transparent .7px)", backgroundSize: "20px 20px, 11px 11px", backgroundPosition: "0 0, 6px 8px", "&::before": { content: '""', position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", opacity: .045, backgroundImage: `url(${theme.palette.mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"})`, backgroundRepeat: "no-repeat", backgroundPosition: "center", backgroundSize: "min(48%, 320px) auto" }, "& > *": { position: "relative", zIndex: 1 } })}>
              {messages.map((message) => { const mine = message.remetente_id === userId; return <Paper key={message.id} elevation={0} sx={{ p: "8px 10px 5px", alignSelf: mine ? "flex-end" : "flex-start", maxWidth: { xs: "88%", sm: "76%" }, borderRadius: mine ? "12px 4px 12px 12px" : "4px 12px 12px 12px", bgcolor: mine ? (theme) => theme.palette.mode === "light" ? "#dcf8c6" : "#31513d" : "background.paper", boxShadow: "0 1px 1px rgba(0,0,0,.08)" }}><Typography variant="body2" sx={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere", lineHeight: 1.5 }}>{message.mensagem}</Typography><Typography variant="caption" sx={{ display: "block", textAlign: "right", mt: .25, fontSize: ".66rem", color: "text.secondary" }}>{new Date(message.criado_em).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}</Typography></Paper>; })}
              <Box ref={messagesEndRef} />
            </Stack>
            <Box component="form" onSubmit={(event: FormEvent) => void sendReply(event)} sx={{ display: "flex", alignItems: "center", gap: 1, px: { xs: 1, sm: 1.5 }, py: 1.1, bgcolor: "action.hover", borderTop: 1, borderColor: "divider" }}><TextField size="small" fullWidth value={reply} onChange={(e) => setReply(e.target.value)} placeholder="Digite uma mensagem" inputProps={{ maxLength: 2000 }} sx={{ "& .MuiOutlinedInput-root": { borderRadius: 6, bgcolor: "background.paper" } }} /><IconButton type="submit" aria-label="Enviar mensagem" disabled={!reply.trim()} sx={{ width: 42, height: 42, color: "primary.contrastText", bgcolor: "primary.main", "&:hover": { bgcolor: "primary.dark" }, "&.Mui-disabled": { bgcolor: "action.disabledBackground" } }}><SendRounded fontSize="small" /></IconButton></Box>
          </> : <Box sx={(theme) => ({ position: "relative", isolation: "isolate", display: { xs: "none", md: "grid" }, flex: 1, placeItems: "center", p: 3, textAlign: "center", bgcolor: theme.palette.mode === "light" ? "#f1edf7" : "#211d27", backgroundImage: theme.palette.mode === "light" ? "radial-gradient(rgba(76,55,108,.075) .8px, transparent .8px)" : "radial-gradient(rgba(214,199,242,.075) .8px, transparent .8px)", backgroundSize: "20px 20px", "&::before": { content: '""', position: "absolute", inset: 0, zIndex: 0, pointerEvents: "none", opacity: .045, backgroundImage: `url(${theme.palette.mode === "light" ? "/LogoLayerUpPreta.png" : "/LogoLayerUp.png"})`, backgroundRepeat: "no-repeat", backgroundPosition: "center", backgroundSize: "min(48%, 320px) auto" }, "& > *": { position: "relative", zIndex: 1 } })}><Box><Typography variant="h6" sx={{ fontWeight: 800 }}>Suas conversas LayerUp</Typography><Typography variant="body2" color="text.secondary">Escolha uma solicitação para abrir o chat privado.</Typography></Box></Box>}
        </Box>
      </Box>}
    </Container>
    {!chatsOnly && <SearchResultsView initialQuery="" mode="custom" embedded onCustomRequest={() => setDialogOpen(true)} />}
    {!chatsOnly && <MarketplaceFooter />}
    <AuthDialog open={authOpen} onClose={() => setAuthOpen(false)} onAuthenticated={() => { setAuthOpen(false); void loadRequests(); }} description="Entre ou crie sua conta para solicitar uma peça personalizada." />
    <Dialog open={dialogOpen} onClose={() => { if (!sending) setDialogOpen(false); }} fullWidth maxWidth="sm" scroll="paper" slotProps={{ paper: { sx: { borderRadius: { xs: 2.5, sm: 3 } } } }}>
      <Box component="form" onSubmit={(event: FormEvent) => void submitRequest(event)}>
        <DialogTitle sx={{ fontWeight: 850, pb: .6 }}>Solicitar pedido personalizado</DialogTitle>
        <DialogContent><Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>Seus dados de comprador vêm do perfil. A conversa e os arquivos desta solicitação ficam visíveis às partes envolvidas.</Typography><Stack spacing={1.5}>
          <Stack direction={{ xs: "column", sm: "row" }} spacing={1.5}><TextField label="Comprador" value={nome} fullWidth slotProps={{ input: { readOnly: true } }} placeholder="Entre para carregar seu perfil" /><TextField label="Telefone" value={telefone} fullWidth slotProps={{ input: { readOnly: true } }} placeholder="Cadastre no seu perfil" /></Stack>
          <TextField required label="O que deseja criar?" value={peca} onChange={(e) => setPeca(e.target.value)} inputProps={{ maxLength: 120 }} />
          <TextField required label="Descrição e detalhes" value={descricao} onChange={(e) => setDescricao(e.target.value)} multiline minRows={3} inputProps={{ maxLength: 3000 }} />
          <TextField label="Medidas aproximadas" value={medidas} onChange={(e) => setMedidas(e.target.value)} placeholder="Largura × profundidade × altura" />
          <Button component="label" variant="outlined" startIcon={<AttachFileRounded />} sx={{ alignSelf: "flex-start" }}>Anexar imagens ou arquivos<input hidden multiple type="file" accept="image/jpeg,image/png,image/webp,application/pdf,.stl,.3mf,.obj,.txt" onChange={(e) => setFiles(Array.from(e.target.files ?? []))} /></Button>
          {files.length > 0 && <Typography variant="caption" color="text.secondary">{files.map((file) => file.name).join(" · ")} (até 5 arquivos, 15 MB cada)</Typography>}
        </Stack></DialogContent>
        <DialogActions sx={{ px: 3, pb: 2.5 }}><Button color="inherit" onClick={() => setDialogOpen(false)} disabled={sending}>Cancelar</Button><Button type="submit" variant="contained" disabled={sending || !peca.trim() || !descricao.trim()}>{sending ? "Enviando…" : "Enviar solicitação"}</Button></DialogActions>
      </Box>
    </Dialog>
  </Box>;
}
